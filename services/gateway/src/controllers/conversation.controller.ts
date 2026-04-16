import { Response } from 'express';
import { clientGrpcClient } from '../grpc/clients/client.client';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { logger } from '../utils/logger';
import { config } from '../config';

function resolveWorkspaceId(req: AuthenticatedRequest): string | null {
  return req.cookies?.[config.cookie.selectedWorkspaceName] || null;
}

export class ConversationController {
  async getConversations(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const workspaceId = resolveWorkspaceId(req);
      if (!workspaceId) {
        res.status(400).json({ success: false, message: 'No workspace selected' });
        return;
      }

      const platform = (req.query.platform as string) || '';
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;

      const result = await clientGrpcClient.getConversations({
        workspaceId,
        platform,
        page,
        limit,
      });

      res.json(result);
    } catch (error) {
      logger.error('GetConversations error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch conversations' });
    }
  }

  async getMessages(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { conversationId } = req.params;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;

      const result = await clientGrpcClient.getMessages({
        conversationId,
        page,
        limit,
      });

      res.json(result);
    } catch (error) {
      logger.error('GetMessages error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch messages' });
    }
  }

  async markConversationRead(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const workspaceId = resolveWorkspaceId(req);
      if (!workspaceId) {
        res.status(400).json({ success: false, message: 'No workspace selected' });
        return;
      }

      const { conversationId } = req.params;
      const result = await clientGrpcClient.markConversationRead({
        conversationId,
        workspaceId,
      });

      res.json(result);
    } catch (error) {
      logger.error('MarkConversationRead error:', error);
      res.status(500).json({ success: false, message: 'Failed to mark as read' });
    }
  }
}
