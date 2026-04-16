import { Response } from "express";
import { clientGrpcClient } from "../grpc/clients/client.client";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { logger } from "../utils/logger";
import { config } from "../config";

const META_GRAPH_BASE = `https://graph.facebook.com/${config.meta.graphApiVersion}`;

// const META_PERMISSIONS = [
//   'pages_messaging',
//   'pages_manage_metadata',
//   'pages_read_engagement',
//   'pages_show_list',
//   'instagram_business_basic',
//   'instagram_business_manage_messages',
//   'instagram_business_manage_comments',
// ].join(',');

const META_PERMISSIONS = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_metadata",
  "pages_messaging",
].join(",");
function resolveWorkspaceId(req: AuthenticatedRequest): string | null {
  return req.cookies?.[config.cookie.selectedWorkspaceName] || null;
}

export class IntegrationController {
  async getAuthUrl(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const workspaceId = resolveWorkspaceId(req);
      if (!workspaceId) {
        res
          .status(400)
          .json({ success: false, message: "No workspace selected" });
        return;
      }

      const state = Buffer.from(JSON.stringify({ workspaceId })).toString(
        "base64"
      );

      const authUrl =
        `https://www.facebook.com/${config.meta.graphApiVersion}/dialog/oauth` +
        `?client_id=${config.meta.appId}` +
        `&redirect_uri=${encodeURIComponent(config.meta.callbackUrl)}` +
        `&scope=${encodeURIComponent(META_PERMISSIONS)}` +
        `&state=${encodeURIComponent(state)}` +
        `&response_type=code`;

      res.json({ success: true, authUrl });
    } catch (error) {
      logger.error("GetAuthUrl error:", error);
      res
        .status(500)
        .json({ success: false, message: "Failed to generate auth URL" });
    }
  }

  async handleCallback(
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> {
    try {
      const { code, state } = req.query;
      logger.info(
        "Meta callback received, code present:",
        !!code,
        "state present:",
        !!state
      );

      if (!code || !state) {
        res
          .status(400)
          .json({ success: false, message: "Missing code or state" });
        return;
      }

      let workspaceId: string;
      try {
        const decoded = JSON.parse(
          Buffer.from(state as string, "base64").toString()
        );
        workspaceId = decoded.workspaceId;
        logger.info("Decoded workspaceId from state:", workspaceId);
      } catch {
        res
          .status(400)
          .json({ success: false, message: "Invalid state parameter" });
        return;
      }

      const allowed = req.user!.workspaceIds || [];
      if (!allowed.includes(workspaceId)) {
        logger.warn(
          "Workspace access denied. allowed:",
          allowed,
          "requested:",
          workspaceId
        );
        res
          .status(403)
          .json({ success: false, message: "Access denied to this workspace" });
        return;
      }

      logger.info("Exchanging code for token...");
      const tokenResponse = await fetch(
        `${META_GRAPH_BASE}/oauth/access_token` +
          `?client_id=${config.meta.appId}` +
          `&client_secret=${config.meta.appSecret}` +
          `&redirect_uri=${encodeURIComponent(config.meta.callbackUrl)}` +
          `&code=${code}`
      );
      const tokenData = (await tokenResponse.json()) as any;

      if (tokenData.error) {
        logger.error("Meta token exchange error:", tokenData.error);
        res.status(400).json({
          success: false,
          message: tokenData.error.message || "Token exchange failed",
        });
        return;
      }

      logger.info("Token exchange successful, getting long-lived token...");

      const shortLivedToken = tokenData.access_token;

      const longTokenResponse = await fetch(
        `${META_GRAPH_BASE}/oauth/access_token` +
          `?grant_type=fb_exchange_token` +
          `&client_id=${config.meta.appId}` +
          `&client_secret=${config.meta.appSecret}` +
          `&fb_exchange_token=${shortLivedToken}`
      );
      const longTokenData = (await longTokenResponse.json()) as any;
      const longLivedUserToken = longTokenData.access_token || shortLivedToken;

      const profileResponse = await fetch(
        `${META_GRAPH_BASE}/me?fields=id,name&access_token=${longLivedUserToken}`
      );
      const profileData = (await profileResponse.json()) as any;

      const pagesResponse = await fetch(
        `${META_GRAPH_BASE}/me/accounts?fields=id,name,access_token,instagram_business_account&access_token=${longLivedUserToken}`
      );
      const pagesData = (await pagesResponse.json()) as any;

      logger.info("Profile:", profileData.id, profileData.name);
      logger.info("Pages found:", pagesData.data?.length || 0);

      if (!pagesData.data || pagesData.data.length === 0) {
        res.json({
          success: true,
          message: "No pages found",
          integrations: [],
        });
        return;
      }

      const createdIntegrations: any[] = [];

      for (const page of pagesData.data) {
        logger.info("Creating integration for page:", page.id, page.name);
        const fbResult = await clientGrpcClient.createIntegration({
          workspaceId,
          platform: "facebook",
          pageId: page.id,
          pageName: page.name,
          pageAccessToken: page.access_token,
          profileId: profileData.id,
          profileName: profileData.name || "",
        });

        if (fbResult.success) {
          createdIntegrations.push(fbResult.integration);
        }

        await this.subscribePageToWebhook(page.id, page.access_token);

        if (page.instagram_business_account) {
          const igId = page.instagram_business_account.id;
          const igResponse = await fetch(
            `${META_GRAPH_BASE}/${igId}?fields=id,name,username&access_token=${page.access_token}`
          );
          const igData = (await igResponse.json()) as any;

          const igResult = await clientGrpcClient.createIntegration({
            workspaceId,
            platform: "instagram",
            pageId: igId,
            pageName: igData.username || igData.name || page.name,
            pageAccessToken: page.access_token,
            profileId: profileData.id,
            profileName: profileData.name || "",
          });

          if (igResult.success) {
            createdIntegrations.push(igResult.integration);
          }
        }
      }

      logger.info(
        `Successfully connected ${createdIntegrations.length} page(s)`
      );
      res.json({
        success: true,
        message: `Connected ${createdIntegrations.length} page(s)`,
        integrations: createdIntegrations,
      });
    } catch (error) {
      logger.error("HandleCallback error:", error);
      res
        .status(500)
        .json({ success: false, message: "OAuth callback failed" });
    }
  }

  async getIntegrations(
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> {
    try {
      const workspaceId = resolveWorkspaceId(req);
      if (!workspaceId) {
        res
          .status(400)
          .json({ success: false, message: "No workspace selected" });
        return;
      }

      const result = await clientGrpcClient.getIntegrations({ workspaceId });
      res.json(result);
    } catch (error) {
      logger.error("GetIntegrations error:", error);
      res
        .status(500)
        .json({ success: false, message: "Failed to fetch integrations" });
    }
  }

  async deleteIntegration(
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> {
    try {
      const workspaceId = resolveWorkspaceId(req);
      if (!workspaceId) {
        res
          .status(400)
          .json({ success: false, message: "No workspace selected" });
        return;
      }

      const { id } = req.params;
      const result = await clientGrpcClient.deleteIntegration({
        integrationId: id,
        workspaceId,
      });
      res.json(result);
    } catch (error) {
      logger.error("DeleteIntegration error:", error);
      res
        .status(500)
        .json({ success: false, message: "Failed to delete integration" });
    }
  }

  // private async subscribePageToWebhook(
  //   pageId: string,
  //   pageAccessToken: string,
  // ): Promise<void> {
  //   try {
  //     const response = await fetch(
  //       `${META_GRAPH_BASE}/${pageId}/subscribed_apps`,
  //       {
  //         method: "POST",
  //         headers: { "Content-Type": "application/json" },
  //         body: JSON.stringify({
  //           access_token: pageAccessToken,
  //           subscribed_fields: ["messages", "messaging_postbacks", "feed"],
  //         }),
  //       },
  //     );
  //     const data = (await response.json()) as any;
  //     if (!data.success) {
  //       logger.warn(`Failed to subscribe page ${pageId} to webhook:`, data);
  //     } else {
  //       logger.info(`Page ${pageId} subscribed to webhook`);
  //     }
  //   } catch (error) {
  //     logger.error(`Error subscribing page ${pageId}:`, error);
  //   }
  // }
  private async subscribePageToWebhook(
    pageId: string,
    pageAccessToken: string
  ): Promise<void> {
    try {
      const subscribedFields = [
        "messages",
        "messaging_postbacks",
        "message_deliveries",
        "message_reads",
      ].join(",");

      const url =
        `${META_GRAPH_BASE}/${pageId}/subscribed_apps` +
        `?subscribed_fields=${encodeURIComponent(subscribedFields)}` +
        `&access_token=${encodeURIComponent(pageAccessToken)}`;

      const response = await fetch(url, { method: "POST" });
      const data = await response.json();

      if (!response.ok || data?.error) {
        logger.error(`Failed to subscribe page ${pageId} to webhook:`, data);
        return;
      }

      logger.info(`Page ${pageId} subscribed to webhook:`, data);
    } catch (error) {
      logger.error(`Error subscribing page ${pageId}:`, error);
    }
  }
}
