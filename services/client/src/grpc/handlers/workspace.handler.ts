import * as grpc from '@grpc/grpc-js';
import { ClientWorkspaceService } from '../../services/workspace.service';
import { logger } from '../../utils/logger';

const workspaceService = new ClientWorkspaceService();

function formatWorkspace(ws: any) {
  return {
    id: ws._id.toString(),
    name: ws.name,
    description: ws.description || '',
    isActive: ws.isActive,
    createdAt: ws.createdAt?.toISOString() || '',
  };
}

export const workspaceHandlers = {
  GetWorkspace: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const { workspaceId, userId } = call.request;
      const result = await workspaceService.getWorkspace(workspaceId, userId);

      callback(null, {
        success: result.success,
        message: result.message,
        workspace: result.data ? formatWorkspace(result.data) : null,
      });
    } catch (error) {
      logger.error('gRPC GetWorkspace error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  GetWorkspaceData: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const { workspaceId, userId } = call.request;
      const result = await workspaceService.getWorkspaceData(workspaceId, userId);

      callback(null, {
        success: result.success,
        message: result.message,
        workspace: result.data?.workspace ? formatWorkspace(result.data.workspace) : null,
        totalMembers: result.data?.totalMembers || 0,
      });
    } catch (error) {
      logger.error('gRPC GetWorkspaceData error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  GetMyWorkspaces: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const { userId } = call.request;
      const result = await workspaceService.getMyWorkspaces(userId);

      callback(null, {
        success: result.success,
        message: result.message,
        workspaces: (result.data || []).map((w) => ({
          id: w.id,
          name: w.name,
          description: w.description,
        })),
      });
    } catch (error) {
      logger.error('gRPC GetMyWorkspaces error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },
};
