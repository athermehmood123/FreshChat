import { Response } from 'express';
import { clientGrpcClient } from '../grpc/clients/client.client';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { logger } from '../utils/logger';
import { config } from '../config';

const WORKSPACE_COOKIE = {
  httpOnly: true,
  secure: config.cookie.secure,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

type ResolveResult =
  | { ok: true; workspaceId: string }
  | { ok: false; status: number; message: string };

function normalizeParamId(id: string | string[] | undefined): string | undefined {
  if (id === undefined) return undefined;
  return Array.isArray(id) ? id[0] : id;
}

function resolveWorkspaceId(req: AuthenticatedRequest, paramWorkspaceId?: string): ResolveResult {
  const allowed = req.user!.workspaceIds || [];
  if (allowed.length === 0) {
    return { ok: false, status: 400, message: 'No workspace assigned' };
  }

  if (paramWorkspaceId && allowed.includes(paramWorkspaceId)) {
    return { ok: true, workspaceId: paramWorkspaceId };
  }

  const cookieId = req.cookies?.[config.cookie.selectedWorkspaceName] as string | undefined;
  if (cookieId && allowed.includes(cookieId)) {
    return { ok: true, workspaceId: cookieId };
  }

  if (allowed.length === 1) {
    return { ok: true, workspaceId: allowed[0] };
  }

  return { ok: false, status: 400, message: 'Select a workspace' };
}

export class ClientController {
  async getMyWorkspaces(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const result = await clientGrpcClient.getMyWorkspaces({ userId: req.user!.id });
      const selected = req.cookies?.[config.cookie.selectedWorkspaceName] as string | undefined;
      const allowed = req.user!.workspaceIds || [];
      const selectedWorkspaceId =
        selected && allowed.includes(selected) ? selected : null;

      res.json({
        success: result.success,
        message: result.message,
        workspaces: result.workspaces || [],
        selectedWorkspaceId,
      });
    } catch (error) {
      logger.error('GetMyWorkspaces error:', error);
      res.status(500).json({ success: false, message: 'Failed to list workspaces' });
    }
  }

  async selectWorkspace(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const workspaceId = req.body?.workspaceId as string | undefined;
      if (!workspaceId) {
        res.status(400).json({ success: false, message: 'workspaceId is required' });
        return;
      }

      const allowed = req.user!.workspaceIds || [];
      if (!allowed.includes(workspaceId)) {
        res.status(403).json({ success: false, message: 'Access denied to this workspace' });
        return;
      }

      res.cookie(config.cookie.selectedWorkspaceName, workspaceId, WORKSPACE_COOKIE);
      res.json({ success: true, message: 'Workspace selected', selectedWorkspaceId: workspaceId });
    } catch (error) {
      logger.error('SelectWorkspace error:', error);
      res.status(500).json({ success: false, message: 'Failed to select workspace' });
    }
  }

  async getWorkspace(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const resolved = resolveWorkspaceId(req, normalizeParamId(req.params.workspaceId));
      if (!resolved.ok) {
        res.status(resolved.status).json({ success: false, message: resolved.message });
        return;
      }

      const result = await clientGrpcClient.getWorkspace({
        workspaceId: resolved.workspaceId,
        userId: req.user!.id,
      });

      if (!result.success) {
        res.status(403).json(result);
        return;
      }

      res.json(result);
    } catch (error) {
      logger.error('GetWorkspace error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch workspace' });
    }
  }

  async getWorkspaceData(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const resolved = resolveWorkspaceId(req, normalizeParamId(req.params.workspaceId));
      if (!resolved.ok) {
        res.status(resolved.status).json({ success: false, message: resolved.message });
        return;
      }

      const result = await clientGrpcClient.getWorkspaceData({
        workspaceId: resolved.workspaceId,
        userId: req.user!.id,
      });

      if (!result.success) {
        res.status(403).json(result);
        return;
      }

      res.json(result);
    } catch (error) {
      logger.error('GetWorkspaceData error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch workspace data' });
    }
  }
}
