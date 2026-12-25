import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { ConnectionStatus } from '../components/ConnectionIndicator';
import type { Equipment } from '../types/equipment';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

interface UseEquipmentSocketOptions {
  token: string | null;
  onCreated: (item: Equipment) => void;
  onUpdated: (item: Equipment) => void;
  onDeleted: (id: string) => void;
  onReconnect: () => void;
  onUnauthorized?: () => void;
}

export function useEquipmentSocket({
  token,
  onCreated,
  onUpdated,
  onDeleted,
  onReconnect,
  onUnauthorized,
}: UseEquipmentSocketOptions): ConnectionStatus {
  const [status, setStatus] = useState<ConnectionStatus>(token ? 'connecting' : 'disconnected');
  const hasConnectedRef = useRef(false);

  const callbacksRef = useRef({ onCreated, onUpdated, onDeleted, onReconnect, onUnauthorized });
  callbacksRef.current = { onCreated, onUpdated, onDeleted, onReconnect, onUnauthorized };

  useEffect(() => {
    if (!token) {
      setStatus('disconnected');
      return;
    }

    setStatus('connecting');
    hasConnectedRef.current = false;

    const socket: Socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    socket.on('connect', () => {
      setStatus('connected');
      if (hasConnectedRef.current) {
        callbacksRef.current.onReconnect();
      } else {
        hasConnectedRef.current = true;
      }
    });

    socket.on('disconnect', () => {
      setStatus('disconnected');
    });

    socket.on('connect_error', (err) => {
      if (err.message === 'UNAUTHORIZED') {
        setStatus('disconnected');
        socket.disconnect();
        callbacksRef.current.onUnauthorized?.();
        return;
      }
      setStatus(hasConnectedRef.current ? 'reconnecting' : 'disconnected');
    });

    socket.io.on('reconnect_attempt', () => {
      setStatus('reconnecting');
    });

    socket.on('equipment:created', (item: Equipment) => {
      callbacksRef.current.onCreated(item);
    });

    socket.on('equipment:updated', (item: Equipment) => {
      callbacksRef.current.onUpdated(item);
    });

    socket.on('equipment:deleted', (payload: { id: string }) => {
      callbacksRef.current.onDeleted(payload.id);
    });

    return () => {
      socket.disconnect();
    };
  }, [token]);

  return status;
}
