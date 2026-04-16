import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { authGrpcClient } from '../grpc/clients/auth.client';
import { config } from '../config';
import { logger } from '../utils/logger';
import cookie from 'cookie';

let io: Server;

export function initializeSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: [config.frontendUrl],
      credentials: true,
    },
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  io.use(async (socket: Socket, next) => {
    try {
      const rawCookie = socket.handshake.headers.cookie;
      if (!rawCookie) {
        return next(new Error('Authentication required'));
      }

      const cookies = cookie.parse(rawCookie);
      const accessToken = cookies[config.cookie.accessTokenName];
      if (!accessToken) {
        return next(new Error('Authentication required'));
      }

      const result = await authGrpcClient.validateToken({ accessToken });
      if (!result.valid || !result.user) {
        return next(new Error('Invalid token'));
      }

      const workspaceId = cookies[config.cookie.selectedWorkspaceName];

      socket.data.user = {
        id: result.user.id,
        username: result.user.username,
        role: result.user.role,
        workspaceIds: result.user.workspaceIds || [],
      };
      socket.data.workspaceId = workspaceId || null;

      next();
    } catch (error) {
      logger.error('Socket auth error:', error);
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = socket.data.user;
    const workspaceId = socket.data.workspaceId;

    logger.info(`Socket connected: user=${user.id}, workspace=${workspaceId}`);

    if (workspaceId && user.workspaceIds.includes(workspaceId)) {
      socket.join(`workspace:${workspaceId}`);
      logger.info(`User ${user.id} joined room workspace:${workspaceId}`);
    }

    socket.on('join_workspace', (requestedWorkspaceId: string) => {
      if (user.workspaceIds.includes(requestedWorkspaceId)) {
        if (workspaceId) {
          socket.leave(`workspace:${workspaceId}`);
        }
        socket.join(`workspace:${requestedWorkspaceId}`);
        socket.data.workspaceId = requestedWorkspaceId;
        logger.info(`User ${user.id} switched to workspace:${requestedWorkspaceId}`);
      }
    });

    socket.on('disconnect', (reason) => {
      logger.info(`Socket disconnected: user=${user.id}, reason=${reason}`);
    });
  });

  logger.info('Socket.IO initialized');
  return io;
}

export function getIO(): Server {
  if (!io) {
    throw new Error('Socket.IO not initialized');
  }
  return io;
}
