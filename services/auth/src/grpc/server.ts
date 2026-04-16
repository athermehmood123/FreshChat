import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import path from 'path';
import { authHandlers } from './handlers/auth.handler';
import { logger } from '../utils/logger';

const PROTO_PATH = path.resolve(__dirname, '../../../../proto/auth.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: false,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const authProto = grpc.loadPackageDefinition(packageDefinition) as any;

export function createGrpcServer(): grpc.Server {
  const server = new grpc.Server();

  server.addService(authProto.auth.AuthService.service, authHandlers);

  logger.info('Auth gRPC service registered');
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
        logger.info(`Auth gRPC server running on port ${port}`);
        resolve();
      }
    );
  });
}
