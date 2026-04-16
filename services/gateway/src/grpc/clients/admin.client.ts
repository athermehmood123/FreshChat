import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import path from 'path';
import { config } from '../../config';
import { logger } from '../../utils/logger';

const PROTO_PATH = path.resolve(__dirname, '../../../../../proto/admin.proto');

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: false,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const adminProto = grpc.loadPackageDefinition(packageDefinition) as any;

const address = `${config.grpc.admin.host}:${config.grpc.admin.port}`;
const adminClient = new adminProto.admin.AdminService(
  address,
  grpc.credentials.createInsecure()
);

logger.info(`Admin gRPC client connected to ${address}`);

function promisify<T>(method: Function): (request: any) => Promise<T> {
  return (request: any) =>
    new Promise((resolve, reject) => {
      method.call(adminClient, request, (err: grpc.ServiceError, response: T) => {
        if (err) reject(err);
        else resolve(response);
      });
    });
}

export const adminGrpcClient = {
  createWorkspace: promisify<any>(adminClient.CreateWorkspace),
  getWorkspaces: promisify<any>(adminClient.GetWorkspaces),
  getWorkspace: promisify<any>(adminClient.GetWorkspace),
  updateWorkspace: promisify<any>(adminClient.UpdateWorkspace),
  deleteWorkspace: promisify<any>(adminClient.DeleteWorkspace),
  createUser: promisify<any>(adminClient.CreateUser),
  updateUser: promisify<any>(adminClient.UpdateUser),
  getUsers: promisify<any>(adminClient.GetUsers),
  deleteUser: promisify<any>(adminClient.DeleteUser),
  getDashboardStats: promisify<any>(adminClient.GetDashboardStats),
};
