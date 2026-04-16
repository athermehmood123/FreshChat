import * as grpc from '@grpc/grpc-js';
import { AuthService } from '../../services/auth.service';
import { logger } from '../../utils/logger';

const authService = new AuthService();

export const authHandlers = {
  Login: async (
    call: grpc.ServerUnaryCall<any, any>,
    callback: grpc.sendUnaryData<any>
  ) => {
    try {
      const { username, password } = call.request;
      const result = await authService.login(username, password);

      callback(null, {
        success: result.success,
        message: result.message,
        accessToken: result.accessToken || '',
        refreshToken: result.refreshToken || '',
        user: result.user
          ? {
              id: result.user.id,
              username: result.user.username,
              role: result.user.role,
              workspaceIds: result.user.workspaceIds,
            }
          : null,
      });
    } catch (error) {
      logger.error('gRPC Login error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Internal server error',
      });
    }
  },

  ValidateToken: async (
    call: grpc.ServerUnaryCall<any, any>,
    callback: grpc.sendUnaryData<any>
  ) => {
    try {
      const { accessToken } = call.request;
      const result = await authService.validateToken(accessToken);

      callback(null, {
        valid: result.valid,
        message: result.message,
        user: result.user
          ? {
              id: result.user.id,
              username: result.user.username,
              role: result.user.role,
              workspaceIds: result.user.workspaceIds,
            }
          : null,
      });
    } catch (error) {
      logger.error('gRPC ValidateToken error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Internal server error',
      });
    }
  },

  RefreshToken: async (
    call: grpc.ServerUnaryCall<any, any>,
    callback: grpc.sendUnaryData<any>
  ) => {
    try {
      const { refreshToken } = call.request;
      const result = await authService.refreshToken(refreshToken);

      callback(null, {
        success: result.success,
        message: result.message,
        accessToken: result.accessToken || '',
        refreshToken: result.refreshToken || '',
      });
    } catch (error) {
      logger.error('gRPC RefreshToken error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Internal server error',
      });
    }
  },

  Logout: async (
    call: grpc.ServerUnaryCall<any, any>,
    callback: grpc.sendUnaryData<any>
  ) => {
    try {
      const { refreshToken } = call.request;
      const result = await authService.logout(refreshToken);

      callback(null, {
        success: result.success,
        message: result.message,
      });
    } catch (error) {
      logger.error('gRPC Logout error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Internal server error',
      });
    }
  },
};
