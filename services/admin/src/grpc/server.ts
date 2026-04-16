import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import path from 'path';
import { workspaceHandlers } from './handlers/workspace.handler';
import { userHandlers } from './handlers/user.handler';
import { logger } from '../utils/logger';

const PROTO_PATH = path.resolve(__dirname, '../../../../proto/admin.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: false,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const adminProto = grpc.loadPackageDefinition(packageDefinition) as any;

export function createGrpcServer(): grpc.Server {
  const server = new grpc.Server();

  server.addService(adminProto.admin.AdminService.service, {
    ...workspaceHandlers,
    ...userHandlers,
  });

  logger.info('Admin gRPC service registered');
  return server;
}

export function startGrpcServer(server: grpc.Server, port: number): Promise<void> {
  return new Promise((resolve, reject) => {
    server.bindAsync(
      `0.0.0.0:${port}`,
      grpc.ServerCredentials.createInsecure(),
      (err) => {
        if (err) {
          reject(err);
          return;
        }
        logger.info(`Admin gRPC server running on port ${port}`);
        resolve();
      }
    );
  });
}
