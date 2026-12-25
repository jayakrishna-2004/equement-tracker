import type { Server as HttpServer } from 'http';
import type { Equipment } from '@prisma/client';
import { Server } from 'socket.io';
import { env } from '../config/env';
import { verifyAuthToken } from './jwt';

export interface ServerToClientEvents {
  'equipment:created': (item: Equipment) => void;
  'equipment:updated': (item: Equipment) => void;
  'equipment:deleted': (payload: { id: string }) => void;
}

let ioInstance: Server<Record<string, never>, ServerToClientEvents> | null = null;

function extractSocketToken(
  authToken: unknown,
  authHeader: string | string[] | undefined,
): string | null {
  if (typeof authToken === 'string' && authToken.trim()) {
    return authToken.trim();
  }
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    return token || null;
  }
  return null;
}

export function initSocket(httpServer: HttpServer) {
  const io = new Server<Record<string, never>, ServerToClientEvents>(httpServer, {
    cors: {
      origin: env.clientOrigin,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = extractSocketToken(
      socket.handshake.auth?.token,
      socket.handshake.headers.authorization,
    );

    if (!token) {
      next(new Error('UNAUTHORIZED'));
      return;
    }

    try {
      const payload = verifyAuthToken(token);
      socket.data.user = payload;
      next();
    } catch {
      next(new Error('UNAUTHORIZED'));
    }
  });

  io.on('connection', (socket) => {
    const username = (socket.data.user as { username?: string } | undefined)?.username ?? 'unknown';
    console.log(`Socket connected: ${socket.id} (${username})`);
    socket.on('disconnect', (reason) => {
      console.log(`Socket disconnected: ${socket.id} (${reason})`);
    });
  });

  ioInstance = io;
  return io;
}

export function emitEquipmentCreated(item: Equipment): void {
  ioInstance?.emit('equipment:created', item);
}

export function emitEquipmentUpdated(item: Equipment): void {
  ioInstance?.emit('equipment:updated', item);
}

export function emitEquipmentDeleted(id: string): void {
  ioInstance?.emit('equipment:deleted', { id });
}
