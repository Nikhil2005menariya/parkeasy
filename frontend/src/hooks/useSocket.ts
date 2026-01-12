import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

interface SlotUpdate {
  slotId: string;
  status: 'OCCUPIED' | 'AVAILABLE';
  availableSlots: number;
}

export function useSocket(locationId: string | null, onSlotUpdate: (update: SlotUpdate) => void) {
  const socketRef = useRef<Socket | null>(null);

  const connect = useCallback(() => {
    if (!locationId) return;

    socketRef.current = io(SOCKET_URL, {
      transports: ['websocket'],
      autoConnect: true,
    });

    socketRef.current.on('connect', () => {
      console.log('Socket connected');
      socketRef.current?.emit('joinLocation', locationId);
    });

    socketRef.current.on('slotUpdate', (update: SlotUpdate) => {
      onSlotUpdate(update);
    });

    socketRef.current.on('disconnect', () => {
      console.log('Socket disconnected');
    });
  }, [locationId, onSlotUpdate]);

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  }, []);

  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  return { disconnect };
}
