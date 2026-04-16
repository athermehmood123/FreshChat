import * as grpc from '@grpc/grpc-js';
import { UserService } from '../../services/user.service';
import { logger } from '../../utils/logger';

const userService = new UserService();

function formatUser(u: any) {
  const workspaceIds =
    u.workspaceIds?.map((id: any) => id._id?.toString() || id.toString()) || [];
  const workspaceNames =
    u.workspaceIds
      ?.map((id: any) => (typeof id === 'object' && id?.name ? String(id.name) : null))
      .filter(Boolean) || [];

  return {
    id: u._id.toString(),
    username: u.username,
    role: u.role,
    workspaceIds,
    workspaceNames,
    isActive: u.isActive,
    createdAt: u.createdAt?.toISOString() || '',
  };
}

export const userHandlers = {
  CreateUser: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const { username, password, workspaceIds } = call.request;
      const ids = Array.isArray(workspaceIds) ? workspaceIds : [];
      const result = await userService.createUser(username, password, ids);

      callback(null, {
        success: result.success,
        message: result.message,
        user: result.data ? formatUser(result.data) : null,
      });
    } catch (error) {
      logger.error('gRPC CreateUser error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  UpdateUser: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const { id, username, password, workspaceIds } = call.request;
      const ids = Array.isArray(workspaceIds) ? workspaceIds : [];
      const result = await userService.update(
        id,
        username || undefined,
        password || undefined,
        ids.length > 0 ? ids : undefined
      );

      callback(null, {
        success: result.success,
        message: result.message,
        user: result.data ? formatUser(result.data) : null,
      });
    } catch (error) {
      logger.error('gRPC UpdateUser error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  GetUsers: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const result = await userService.getAll();
      callback(null, {
        success: true,
        users: (result.data || []).map(formatUser),
      });
    } catch (error) {
      logger.error('gRPC GetUsers error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  DeleteUser: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const { id } = call.request;
      const result = await userService.delete(id);
      callback(null, { success: result.success, message: result.message });
    } catch (error) {
      logger.error('gRPC DeleteUser error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  GetDashboardStats: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const stats = await userService.getStats();
      callback(null, { success: true, ...stats });
    } catch (error) {
      logger.error('gRPC GetDashboardStats error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },
};
