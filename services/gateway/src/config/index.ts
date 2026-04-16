import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../../../../.env") });

export const config = {
  port: parseInt(process.env.GATEWAY_PORT || "4000", 10),
  grpc: {
    auth: {
      host: process.env.AUTH_GRPC_HOST || "localhost",
      port: parseInt(process.env.AUTH_SERVICE_PORT || "4001", 10),
    },
    admin: {
      host: process.env.ADMIN_GRPC_HOST || "localhost",
      port: parseInt(process.env.ADMIN_SERVICE_PORT || "4002", 10),
    },
    client: {
      host: process.env.CLIENT_GRPC_HOST || "localhost",
      port: parseInt(process.env.CLIENT_SERVICE_PORT || "4003", 10),
    },
  },
  cookie: {
    domain: process.env.COOKIE_DOMAIN || "localhost",
    secure: process.env.COOKIE_SECURE === "true",
    accessTokenName: "fc_access_token",
    refreshTokenName: "fc_refresh_token",
    selectedWorkspaceName: "fc_selected_workspace",
  },
  meta: {
    appId: process.env.META_APP_ID || "",
    appSecret: process.env.META_APP_SECRET || "",
    webhookVerifyToken:
      process.env.META_WEBHOOK_VERIFY_TOKEN || "freshchat_verify_token",
    graphApiVersion: "v21.0",
    // callbackUrl: process.env.META_CALLBACK_URL || 'http://localhost:3000/workspace/integrations/callback',
    callbackUrl:
      process.env.META_CALLBACK_URL ||
      "https://3d24-59-103-127-89.ngrok-free.app/workspace/integrations/callback",
  },
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:3000",
} as const;
