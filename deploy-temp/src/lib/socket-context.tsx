"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import { toast } from 'sonner';
import { useNotifications } from './notification-context';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  onlineUsers: number;

  // Методы для отправки событий
  sendMarkerCreate: (markerData: any) => void;
  sendMarkerUpdate: (markerData: any) => void;
  sendMarkerDelete: (markerId: string) => void;
  sendMarkerConfirm: (data: any) => void;
  sendMarkerCancel: (data: any) => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export function SocketProvider({ children }: { children: ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(0);
  const { user } = useNotifications();

  useEffect(() => {
    // Подключаемся только если есть пользователь
    if (!user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    // Создаем подключение
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'ws://localhost:3001';
    const newSocket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    // Обработчики событий подключения
    newSocket.on('connect', () => {
      console.log('✅ WebSocket connected');
      setIsConnected(true);

      // Отправляем информацию о пользователе
      newSocket.emit('user:join', {
        userId: user.userId,
        userName: user.username || user.firstName
      });

      toast.success('Подключено к real-time обновлениям', {
        duration: 2000
      });
    });

    newSocket.on('disconnect', () => {
      console.log('❌ WebSocket disconnected');
      setIsConnected(false);
      toast.warning('Отключено от real-time обновлений', {
        duration: 2000
      });
    });

    newSocket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
    });

    // Обработчики событий пользователей
    newSocket.on('user:online', (data) => {
      setOnlineUsers(data.totalOnline);
      if (data.userId !== user.userId) {
        toast.info(`${data.userName} подключился`, {
          duration: 2000,
          position: 'bottom-right'
        });
      }
    });

    newSocket.on('user:offline', (data) => {
      setOnlineUsers(data.totalOnline);
      if (data.userId !== user.userId) {
        toast.info(`${data.userName} отключился`, {
          duration: 2000,
          position: 'bottom-right'
        });
      }
    });

    newSocket.on('users:online', (data) => {
      setOnlineUsers(data.total);
    });

    // Обработчики событий меток
    newSocket.on('marker:new', (markerData) => {
      console.log('📍 New marker received:', markerData);

      // Обновляем локальное хранилище
      const markers = JSON.parse(localStorage.getItem('markers') || '[]');
      markers.push(markerData);
      localStorage.setItem('markers', JSON.stringify(markers));

      // Отправляем событие для обновления UI
      window.dispatchEvent(new CustomEvent('markerAdded', { detail: markerData }));

      // Показываем уведомление
      toast.info(`Новая метка: ${markerData.type}`, {
        description: markerData.description || 'Добавлена новая метка на карту',
        duration: 3000,
        position: 'top-center'
      });
    });

    newSocket.on('marker:updated', (markerData) => {
      console.log('🔄 Marker updated:', markerData);

      // Обновляем локальное хранилище
      const markers = JSON.parse(localStorage.getItem('markers') || '[]');
      const index = markers.findIndex((m: any) => m.id === markerData.id);
      if (index !== -1) {
        markers[index] = markerData;
        localStorage.setItem('markers', JSON.stringify(markers));
      }

      // Отправляем событие для обновления UI
      window.dispatchEvent(new CustomEvent('markerUpdated', { detail: markerData }));
    });

    newSocket.on('marker:deleted', (markerId) => {
      console.log('🗑️ Marker deleted:', markerId);

      // Обновляем локальное хранилище
      const markers = JSON.parse(localStorage.getItem('markers') || '[]');
      const filtered = markers.filter((m: any) => m.id !== markerId);
      localStorage.setItem('markers', JSON.stringify(filtered));

      // Отправляем событие для обновления UI
      window.dispatchEvent(new CustomEvent('markerDeleted', { detail: markerId }));
    });

    newSocket.on('marker:confirmed', (data) => {
      console.log('✅ Marker confirmed:', data);

      // Отправляем событие для обновления UI
      window.dispatchEvent(new CustomEvent('markerConfirmed', { detail: data }));
    });

    newSocket.on('marker:cancelled', (data) => {
      console.log('❌ Marker cancelled:', data);

      // Отправляем событие для обновления UI
      window.dispatchEvent(new CustomEvent('markerCancelled', { detail: data }));
    });

    setSocket(newSocket);

    // Cleanup
    return () => {
      newSocket.disconnect();
    };
  }, [user]);

  // Методы для отправки событий
  const sendMarkerCreate = (markerData: any) => {
    if (socket && isConnected) {
      socket.emit('marker:create', markerData);
    }
  };

  const sendMarkerUpdate = (markerData: any) => {
    if (socket && isConnected) {
      socket.emit('marker:update', markerData);
    }
  };

  const sendMarkerDelete = (markerId: string) => {
    if (socket && isConnected) {
      socket.emit('marker:delete', markerId);
    }
  };

  const sendMarkerConfirm = (data: any) => {
    if (socket && isConnected) {
      socket.emit('marker:confirm', data);
    }
  };

  const sendMarkerCancel = (data: any) => {
    if (socket && isConnected) {
      socket.emit('marker:cancel', data);
    }
  };

  const value: SocketContextType = {
    socket,
    isConnected,
    onlineUsers,
    sendMarkerCreate,
    sendMarkerUpdate,
    sendMarkerDelete,
    sendMarkerConfirm,
    sendMarkerCancel
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
}
