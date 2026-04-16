import http from 'http';
import app from './app';
import { config } from './config';
import { logger } from './utils/logger';
import { initializeSocket } from './socket';

const server = http.createServer(app);

initializeSocket(server);

server.listen(config.port, () => {
  logger.info(`Gateway running on http://localhost:${config.port}`);
  logger.info(`API Docs: http://localhost:${config.port}/api/docs`);
  logger.info(`Socket.IO ready on port ${config.port}`);
});
