import * as grpc from '@grpc/grpc-js';
import { IntegrationService } from '../../services/integration.service';
import { logger } from '../../utils/logger';

const integrationService = new IntegrationService();

function formatIntegration(i: any) {
  return {
    id: i._id.toString(),
    workspaceId: i.workspaceId.toString(),
    platform: i.platform,
    pageId: i.pageId,
    pageName: i.pageName,
    profileId: i.profileId,
    profileName: i.profileName || '',
    isActive: i.isActive,
    connectedAt: i.connectedAt?.toISOString() || '',
  };
}

export const integrationHandlers = {
  CreateIntegration: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const result = await integrationService.create(call.request);
      callback(null, {
        success: result.success,
        message: result.message,
        integration: result.data ? formatIntegration(result.data) : null,
      });
    } catch (error) {
      logger.error('gRPC CreateIntegration error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  GetIntegrations: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const { workspaceId } = call.request;
      const result = await integrationService.getByWorkspace(workspaceId);
      callback(null, {
        success: result.success,
        message: result.message,
        integrations: (result.data || []).map(formatIntegration),
      });
    } catch (error) {
      logger.error('gRPC GetIntegrations error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  DeleteIntegration: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const { integrationId, workspaceId } = call.request;
      const result = await integrationService.delete(integrationId, workspaceId);
      callback(null, { success: result.success, message: result.message });
    } catch (error) {
      logger.error('gRPC DeleteIntegration error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  GetIntegrationByPageId: async (call: grpc.ServerUnaryCall<any, any>, callback: grpc.sendUnaryData<any>) => {
    try {
      const { pageId } = call.request;
      const result = await integrationService.getByPageId(pageId);
      callback(null, {
        success: result.success,
        message: result.message,
        integration: result.data ? formatIntegration(result.data) : null,
      });
    } catch (error) {
      logger.error('gRPC GetIntegrationByPageId error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },
};
