import { Request, Response } from 'express';
import { authGrpcClient } from '../grpc/clients/auth.client';
import { config } from '../config';
import { logger } from '../utils/logger';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: config.cookie.secure,
  sameSite: 'lax' as const,
  path: '/',
};

export class AuthController {
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        res.status(400).json({ success: false, message: 'Username and password are required' });
        return;
      }

      const result = await authGrpcClient.login({ username, password });

      if (!result.success) {
        res.status(401).json({ success: false, message: result.message });
        return;
      }

      res.cookie(config.cookie.accessTokenName, result.accessToken, {
        ...COOKIE_OPTIONS,
        maxAge: 15 * 60 * 1000,
      });

      res.cookie(config.cookie.refreshTokenName, result.refreshToken, {
        ...COOKIE_OPTIONS,
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.clearCookie(config.cookie.selectedWorkspaceName, {
        ...COOKIE_OPTIONS,
      });

      res.json({
        success: true,
        message: 'Login successful',
        user: result.user,
      });
    } catch (error) {
      logger.error('Login error:', error);
      res.status(500).json({ success: false, message: 'Login failed' });
    }
  }

  async refresh(req: Request, res: Response): Promise<void> {
    try {
      const refreshToken = req.cookies?.[config.cookie.refreshTokenName];

      if (!refreshToken) {
        res.status(401).json({ success: false, message: 'Refresh token not found' });
        return;
      }

      const result = await authGrpcClient.refreshToken({ refreshToken });

      if (!result.success) {
        res.clearCookie(config.cookie.accessTokenName);
        res.clearCookie(config.cookie.refreshTokenName);
        res.status(401).json({ success: false, message: result.message });
        return;
      }

      res.cookie(config.cookie.accessTokenName, result.accessToken, {
        ...COOKIE_OPTIONS,
        maxAge: 15 * 60 * 1000,
      });

      res.cookie(config.cookie.refreshTokenName, result.refreshToken, {
        ...COOKIE_OPTIONS,
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.json({ success: true, message: 'Token refreshed' });
    } catch (error) {
      logger.error('Refresh error:', error);
      res.status(500).json({ success: false, message: 'Token refresh failed' });
    }
  }

  async logout(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const refreshToken = req.cookies?.[config.cookie.refreshTokenName];

      if (refreshToken) {
        await authGrpcClient.logout({ refreshToken });
      }

      res.clearCookie(config.cookie.accessTokenName);
      res.clearCookie(config.cookie.refreshTokenName);
      res.clearCookie(config.cookie.selectedWorkspaceName, {
        httpOnly: true,
        secure: config.cookie.secure,
        sameSite: 'lax',
        path: '/',
      });

      res.json({ success: true, message: 'Logged out successfully' });
    } catch (error) {
      logger.error('Logout error:', error);
      res.clearCookie(config.cookie.accessTokenName);
      res.clearCookie(config.cookie.refreshTokenName);
      res.clearCookie(config.cookie.selectedWorkspaceName, {
        httpOnly: true,
        secure: config.cookie.secure,
        sameSite: 'lax',
        path: '/',
      });
      res.json({ success: true, message: 'Logged out' });
    }
  }

  async me(req: AuthenticatedRequest, res: Response): Promise<void> {
    res.json({ success: true, user: req.user });
  }
}
