import { useEffect, useRef, useCallback, useState } from 'react';
import io, { Socket } from 'socket.io-client';

interface UseWebSocketOptions {
  userId?: string;
  userName?: string;
  city?: string;
  onMarkerCreated?: (marker: any) => void;
  onMarkerUpdated?: (data: any) => void;
  onMarkerDeleted?: (data: { id: string }) => void;
  onMarkerConfirmation?: (data: any) => void;
  onStatsUpdate?: (stats: any) => void;
  onNotification?: (notification: any) => void;
  onError?: (error: any) => void;
}

export function useWebSocket(options: UseWebSocketOptions) {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();
  const reconnectAttemptsRef = useRef(0);

  // Инициализация подключения
  const connect = useCallback(() => {
    if (socketRef.current?.connected) {
      return;
    }

    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'ws://localhost:3002';
    console.log('🔌 Подключение к WebSocket серверу:', socketUrl);

    socketRef.current = io(socketUrl, {
      path: '/ws/socket.io',
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000,
      autoConnect: true
    });

    const socket = socketRef.current;

    // === События подключения ===
    socket.on('connect', () => {
      console.log('✅ WebSocket подключен');
      setIsConnected(true);
      setConnectionError(null);
      reconnectAttemptsRef.current = 0;

      // Аутентификация
      if (options.userId) {
        socket.emit('authenticate', {
          userId: options.userId,
          userName: options.userName
        });
      }

      // Подписка на город
      if (options.city) {
        socket.emit('subscribe:city', options.city);
      }
    });

    socket.on('disconnect', (reason) => {
      console.log('❌ WebSocket отключен:', reason);
      setIsConnected(false);

      // Автоматическое переподключение при непредвиденном отключении
      if (reason === 'io server disconnect') {
        socket.connect();
      }
    });

    socket.on('connect_error', (error) => {
      console.error('❌ Ошибка подключения:', error.message);
      setConnectionError(error.message);
      reconnectAttemptsRef.current++;

      // Ограничиваем количество попыток переподключения
      if (reconnectAttemptsRef.current >= 5) {
        socket.disconnect();
        setConnectionError('Не удалось подключиться к серверу. Проверьте соединение.');
      }
    });

    // === События меток ===
    socket.on('marker:created', (marker) => {
      console.log('📍 Новая метка получена:', marker);
      options.onMarkerCreated?.(marker);
    });

    socket.on('marker:updated', (data) => {
      console.log('✏️ Метка обновлена:', data);
      options.onMarkerUpdated?.(data);
    });

    socket.on('marker:deleted', (data) => {
      console.log('🗑️ Метка удалена:', data.id);
      options.onMarkerDeleted?.(data);
    });

    socket.on('marker:confirmation', (data) => {
      console.log('✅ Подтверждение метки:', data);
      options.onMarkerConfirmation?.(data);
    });

    socket.on('marker:reliability', (data) => {
      console.log('🎯 Обновление надежности:', data);
      options.onMarkerUpdated?.({
        id: data.markerId,
        reliability: data.reliability
      });
    });

    // === События статистики ===
    socket.on('stats:update', (stats) => {
      console.log('📊 Обновление статистики:', stats);
      options.onStatsUpdate?.(stats);
    });

    socket.on('stats:response', (stats) => {
      console.log('📊 Статистика получена:', stats);
      options.onStatsUpdate?.(stats);
    });

    // === Уведомления ===
    socket.on('notification:receive', (notification) => {
      console.log('🔔 Получено уведомление:', notification);
      options.onNotification?.(notification);
    });

    // === События пользователей ===
    socket.on('user:location', (locationData) => {
      console.log('📍 Обновление местоположения пользователя:', locationData);
      // Можно добавить обработку местоположения других пользователей
    });

    socket.on('user:offline', (userData) => {
      console.log('👋 Пользователь отключился:', userData);
    });

    // === Системные события ===
    socket.on('server:shutdown', (data) => {
      console.warn('⚠️ Сервер перезагружается:', data.message);
      setConnectionError(data.message);
    });

    socket.on('error', (error) => {
      console.error('❌ Ошибка WebSocket:', error);
      options.onError?.(error);
    });

  }, [options]);

  // Отправка события создания метки
  const emitMarkerCreate = useCallback((markerData: any) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('marker:create', markerData);
    }
  }, []);

  // Отправка события обновления метки
  const emitMarkerUpdate = useCallback((updateData: any) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('marker:update', updateData);
    }
  }, []);

  // Отправка события удаления метки
  const emitMarkerDelete = useCallback((markerId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('marker:delete', markerId);
    }
  }, []);

  // Отправка подтверждения метки
  const emitMarkerConfirm = useCallback((confirmData: any) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('marker:confirm', confirmData);
    }
  }, []);

  // Запрос статистики
  const requestStats = useCallback(() => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('stats:request');
    }
  }, []);

  // Подписка на город
  const subscribeToCity = useCallback((city: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('subscribe:city', city);
    }
  }, []);

  // Отписка от города
  const unsubscribeFromCity = useCallback((city: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('unsubscribe:city', city);
    }
  }, []);

  // Обновление местоположения
  const updateLocation = useCallback((lat: number, lng: number) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('location:update', { lat, lng, timestamp: Date.now() });
    }
  }, []);

  // Отключение от сервера
  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
      setIsConnected(false);
    }
  }, []);

  // Переподключение
  const reconnect = useCallback(() => {
    disconnect();
    setTimeout(() => {
      connect();
    }, 1000);
  }, [connect, disconnect]);

  // Автоматическое подключение при монтировании
  useEffect(() => {
    connect();

    // Очистка при размонтировании
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      disconnect();
    };
  }, [connect, disconnect]);

  // Обновление подписки на город при изменении
  useEffect(() => {
    if (isConnected && options.city) {
      subscribeToCity(options.city);
    }
  }, [options.city, isConnected, subscribeToCity]);

  return {
    isConnected,
    connectionError,
    socket: socketRef.current,
    // Методы отправки событий
    emitMarkerCreate,
    emitMarkerUpdate,
    emitMarkerDelete,
    emitMarkerConfirm,
    requestStats,
    subscribeToCity,
    unsubscribeFromCity,
    updateLocation,
    // Управление подключением
    connect,
    disconnect,
    reconnect
  };
}

// Экспорт типов для использования в компонентах
export type WebSocketHook = ReturnType<typeof useWebSocket>;
