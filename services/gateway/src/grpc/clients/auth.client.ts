import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import path from 'path';
import { config } from '../../config';
import { logger } from '../../utils/logger';

const PROTO_PATH = path.resolve(__dirname, '../../../../../proto/auth.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: false,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const authProto = grpc.loadPackageDefinition(packageDefinition) as any;

const address = `${config.grpc.auth.host}:${config.grpc.auth.port}`;
const authClient = new authProto.auth.AuthService(
  address,
  grpc.credentials.createInsecure()
);

logger.info(`Auth gRPC client connected to ${address}`);

function promisify<T>(method: Function): (request: any) => Promise<T> {
  return (request: any) =>
    new Promise((resolve, reject) => {
      method.call(authClient, request, (err: grpc.ServiceError, response: T) => {
        if (err) reject(err);
        else resolve(response);
      });
    });
}

export const authGrpcClient = {
  login: promisify<any>(authClient.Login),
  validateToken: promisify<any>(authClient.ValidateToken),
  refreshToken: promisify<any>(authClient.RefreshToken),
  logout: promisify<any>(authClient.Logout),
};
