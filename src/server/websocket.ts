import { Server as SocketIOServer } from 'socket.io';
import http from 'http';
import { logger } from '../utils/logger';

let io: SocketIOServer;

export function initWebSocket(server: http.Server): SocketIOServer {
  io = new SocketIOServer(server, {
    cors: { origin: '*' },
  });

  const agents = io.of('/agents');

  agents.on('connection', (socket) => {
    logger.info(`Agent connected: ${socket.id}`);

    socket.on('disconnect', () => {
      logger.info(`Agent disconnected: ${socket.id}`);
    });
  });

  return io;
}

export function emitToAgents(event: string, data: unknown): void {
  if (!io) return;
  io.of('/agents').emit(event, data);
}
