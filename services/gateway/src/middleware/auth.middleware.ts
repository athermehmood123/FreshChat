import { Request, Response, NextFunction } from 'express';
import { authGrpcClient } from '../grpc/clients/auth.client';
import { config } from '../config';
import { logger } from '../utils/logger';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    username: string;
    role: string;
    workspaceIds: string[];
  };
}

export async function authMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const accessToken = req.cookies?.[config.cookie.accessTokenName];

    if (!accessToken) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const result = await authGrpcClient.validateToken({ accessToken });

    if (!result.valid || !result.user) {
      res.status(401).json({ success: false, message: 'Invalid or expired token' });
      return;
    }

    req.user = {
      id: result.user.id,
      username: result.user.username,
      role: result.user.role,
      workspaceIds: result.user.workspaceIds || [],
    };

    next();
  } catch (error) {
    logger.error('Auth middleware error:', error);
    res.status(401).json({ success: false, message: 'Authentication failed' });
  }
}
