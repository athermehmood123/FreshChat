import { connectDatabase } from './config/database';
import { createGrpcServer, startGrpcServer } from './grpc/server';
import { config } from './config';
import { logger } from './utils/logger';

async function bootstrap(): Promise<void> {
  await connectDatabase();

  const grpcServer = createGrpcServer();
  await startGrpcServer(grpcServer, config.service.port);

  logger.info(`Client service started on port ${config.service.port}`);
}

bootstrap().catch((error) => {
  logger.error('Client service failed to start:', error);
  process.exit(1);
});
