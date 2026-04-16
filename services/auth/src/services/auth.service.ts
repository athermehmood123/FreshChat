import { User, IUser, UserRole } from '../models/user.model';
import { TokenService } from './token.service';
import { hashPassword, comparePassword, validatePasswordStrength } from '../utils/password';
import { signAccessToken, verifyAccessToken, TokenPayload } from '../utils/jwt';
import { loginSchema } from '../validators/auth.validator';
import { logger } from '../utils/logger';

interface AuthResult {
  success: boolean;
  message: string;
  accessToken?: string;
  refreshToken?: string;
  user?: TokenPayload;
}

interface ValidationResult {
  valid: boolean;
  message: string;
  user?: TokenPayload;
}

export class AuthService {
  private tokenService: TokenService;

  constructor() {
    this.tokenService = new TokenService();
  }

  async login(username: string, password: string): Promise<AuthResult> {
    const validation = loginSchema.safeParse({ username, password });
    if (!validation.success) {
      return { success: false, message: validation.error.errors[0].message };
    }

    const user = await User.findOne({
      username: validation.data.username,
      isActive: true,
    });

    if (!user) {
      return { success: false, message: 'Invalid credentials' };
    }

    const passwordMatch = await comparePassword(password, user.password);
    if (!passwordMatch) {
      return { success: false, message: 'Invalid credentials' };
    }

    const payload: TokenPayload = {
      id: user._id.toString(),
      username: user.username,
      role: user.role,
      workspaceIds: user.workspaceIds.map((id) => id.toString()),
    };

    const accessToken = signAccessToken(payload);
    const refreshToken = await this.tokenService.createRefreshToken(user._id.toString());

    logger.info(`User ${user.username} logged in`);

    return {
      success: true,
      message: 'Login successful',
      accessToken,
      refreshToken,
      user: payload,
    };
  }

  async validateToken(accessToken: string): Promise<ValidationResult> {
    try {
      const decoded = verifyAccessToken(accessToken);
      return { valid: true, message: 'Token is valid', user: decoded };
    } catch {
      return { valid: false, message: 'Invalid or expired token' };
    }
  }

  async refreshToken(token: string): Promise<AuthResult> {
    const result = await this.tokenService.validateRefreshToken(token);

    if (!result.valid || !result.userId) {
      return { success: false, message: 'Invalid or expired refresh token' };
    }

    const user = await User.findById(result.userId);
    if (!user || !user.isActive) {
      return { success: false, message: 'User not found or inactive' };
    }

    const payload: TokenPayload = {
      id: user._id.toString(),
      username: user.username,
      role: user.role,
      workspaceIds: user.workspaceIds.map((id) => id.toString()),
    };

    const accessToken = signAccessToken(payload);
    const newRefreshToken = await this.tokenService.rotateRefreshToken(token, user._id.toString());

    return {
      success: true,
      message: 'Token refreshed',
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  async logout(refreshToken: string): Promise<{ success: boolean; message: string }> {
    const revoked = await this.tokenService.revokeRefreshToken(refreshToken);
    if (!revoked) {
      return { success: false, message: 'Token not found or already revoked' };
    }
    return { success: true, message: 'Logged out successfully' };
  }

  async createUser(
    username: string,
    password: string,
    role: UserRole,
    workspaceId?: string
  ): Promise<{ success: boolean; message: string; user?: IUser }> {
    const passwordCheck = validatePasswordStrength(password);
    if (!passwordCheck.valid) {
      return { success: false, message: passwordCheck.message };
    }

    const existing = await User.findOne({ username: username.toLowerCase() });
    if (existing) {
      return { success: false, message: 'Username already exists' };
    }

    const hashedPassword = await hashPassword(password);
    const user = await User.create({
      username: username.toLowerCase(),
      password: hashedPassword,
      role,
      workspaceIds: workspaceId ? [workspaceId] : [],
    });

    logger.info(`User ${username} created with role ${role}`);
    return { success: true, message: 'User created', user };
  }
}
