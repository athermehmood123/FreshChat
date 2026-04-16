import { RefreshToken } from '../models/refreshToken.model';
import { signRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { config } from '../config';
import { logger } from '../utils/logger';

export class TokenService {
  async createRefreshToken(userId: string): Promise<string> {
    const token = signRefreshToken({ id: userId });
    const expiresAt = new Date(Date.now() + config.jwt.refreshExpiresInMs);

    await RefreshToken.create({ token, userId, expiresAt });
    logger.info(`Refresh token created for user ${userId}`);
    return token;
  }

  async validateRefreshToken(token: string): Promise<{ valid: boolean; userId?: string }> {
    try {
      const decoded = verifyRefreshToken(token);
      const stored = await RefreshToken.findOne({
        token,
        userId: decoded.id,
        isRevoked: false,
      });

      if (!stored || stored.expiresAt < new Date()) {
        return { valid: false };
      }

      return { valid: true, userId: decoded.id };
    } catch {
      return { valid: false };
    }
  }

  async revokeRefreshToken(token: string): Promise<boolean> {
    const result = await RefreshToken.updateOne(
      { token },
      { $set: { isRevoked: true } }
    );
    return result.modifiedCount > 0;
  }

  async revokeAllUserTokens(userId: string): Promise<void> {
    await RefreshToken.updateMany(
      { userId, isRevoked: false },
      { $set: { isRevoked: true } }
    );
    logger.info(`All refresh tokens revoked for user ${userId}`);
  }

  async rotateRefreshToken(oldToken: string, userId: string): Promise<string> {
    await this.revokeRefreshToken(oldToken);
    return this.createRefreshToken(userId);
  }
}
