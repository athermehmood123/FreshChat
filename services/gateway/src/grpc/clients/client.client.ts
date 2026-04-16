import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import path from 'path';
import { config } from '../../config';
import { logger } from '../../utils/logger';

const PROTO_PATH = path.resolve(__dirname, '../../../../../proto/client.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: false,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const clientProto = grpc.loadPackageDefinition(packageDefinition) as any;

const address = `${config.grpc.client.host}:${config.grpc.client.port}`;
const clientServiceClient = new clientProto.client.ClientService(
  address,
  grpc.credentials.createInsecure()
);

logger.info(`Client gRPC client connected to ${address}`);

function promisify<T>(method: Function): (request: any) => Promise<T> {
  return (request: any) =>
    new Promise((resolve, reject) => {
      method.call(clientServiceClient, request, (err: grpc.ServiceError, response: T) => {
        if (err) reject(err);
        else resolve(response);
      });
    });
}

export const clientGrpcClient = {
  getWorkspace: promisify<any>(clientServiceClient.GetWorkspace),
  getWorkspaceData: promisify<any>(clientServiceClient.GetWorkspaceData),
  getMyWorkspaces: promisify<any>(clientServiceClient.GetMyWorkspaces),

  createIntegration: promisify<any>(clientServiceClient.CreateIntegration),
  getIntegrations: promisify<any>(clientServiceClient.GetIntegrations),
  deleteIntegration: promisify<any>(clientServiceClient.DeleteIntegration),
  getIntegrationByPageId: promisify<any>(clientServiceClient.GetIntegrationByPageId),

  getConversations: promisify<any>(clientServiceClient.GetConversations),
  getMessages: promisify<any>(clientServiceClient.GetMessages),
  upsertConversationAndMessage: promisify<any>(clientServiceClient.UpsertConversationAndMessage),
  markConversationRead: promisify<any>(clientServiceClient.MarkConversationRead),
};
