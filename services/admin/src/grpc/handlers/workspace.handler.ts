import * as grpc from '@grpc/grpc-js';
import { WorkspaceService } from '../../services/workspace.service';
import { logger } from '../../utils/logger';

const workspaceService = new WorkspaceService();

function formatWorkspace(ws: any) {
  return {
    id: ws._id.toString(),
    name: ws.name,
    description: ws.description || '',
    createdBy: ws.createdBy?.toString() || '',
    isActive: ws.isActive,
    createdAt: ws.createdAt?.toISOString() || '',
    updatedAt: ws.updatedAt?.toISOString() || '',
  };
}

export const workspaceHandlers = {
  CreateWorkspace: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const { name, description, createdBy } = call.request;
      const result = await workspaceService.create(name, description, createdBy);

      callback(null, {
        success: result.success,
        message: result.message,
        workspace: result.data ? formatWorkspace(result.data) : null,
      });
    } catch (error) {
      logger.error('gRPC CreateWorkspace error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  GetWorkspaces: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const result = await workspaceService.getAll();
      callback(null, {
        success: true,
        workspaces: (result.data || []).map(formatWorkspace),
      });
    } catch (error) {
      logger.error('gRPC GetWorkspaces error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  GetWorkspace: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const { id } = call.request;
      const result = await workspaceService.getById(id);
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

  UpdateWorkspace: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const { id, name, description } = call.request;
      const result = await workspaceService.update(id, name, description);
      callback(null, {
        success: result.success,
        message: result.message,
        workspace: result.data ? formatWorkspace(result.data) : null,
      });
    } catch (error) {
      logger.error('gRPC UpdateWorkspace error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  DeleteWorkspace: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const { id } = call.request;
      const result = await workspaceService.delete(id);
      callback(null, { success: result.success, message: result.message });
    } catch (error) {
      logger.error('gRPC DeleteWorkspace error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },
};
