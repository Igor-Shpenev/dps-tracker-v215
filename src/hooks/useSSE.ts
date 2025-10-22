import { useEffect, useState, useCallback, useRef } from 'react';
import { toast } from 'sonner';

interface SSEConfig {
  city?: string;
  userId?: string | null;
  onMessage?: (data: any) => void;
  onMarkerUpdate?: (marker: any) => void;
  onUserUpdate?: (users: any) => void;
  onConnectionChange?: (connected: boolean) => void;
}

export function useSSE(config: SSEConfig) {
  const [isConnected, setIsConnected] = useState(false);
  const [connectionId, setConnectionId] = useState<string | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef(0);

  const connect = useCallback(() => {
    // Очищаем предыдущее соединение
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    const params = new URLSearchParams();
    if (config.city) params.append('city', config.city);
    if (config.userId) params.append('userId', config.userId);

    const url = `/api/sse?${params.toString()}`;

    try {
      const eventSource = new EventSource(url);
      eventSourceRef.current = eventSource;

      eventSource.onopen = () => {
        console.log('✅ SSE подключено');
        setIsConnected(true);
        reconnectAttemptsRef.current = 0;
        config.onConnectionChange?.(true);
      };

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          switch (data.type) {
            case 'connected':
              setConnectionId(data.connectionId);
              console.log('🔗 SSE ID:', data.connectionId);
              break;

            case 'heartbeat':
              // Просто поддерживаем соединение активным
              break;

            case 'marker:new':
            case 'marker:update':
            case 'marker:delete':
              config.onMarkerUpdate?.(data.data);
              break;

            case 'users:online':
              config.onUserUpdate?.(data.data);
              break;

            default:
              config.onMessage?.(data);
          }
        } catch (error) {
          console.error('Ошибка парсинга SSE сообщения:', error);
        }
      };

      eventSource.onerror = (error) => {
        console.error('❌ SSE ошибка:', error);
        setIsConnected(false);
        config.onConnectionChange?.(false);
        eventSource.close();

        // Автоматическое переподключение с экспоненциальной задержкой
        reconnectAttemptsRef.current++;
        const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);

        console.log(`🔄 Переподключение через ${delay / 1000} сек...`);

        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
        }

        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, delay);
      };
    } catch (error) {
      console.error('Ошибка создания SSE соединения:', error);
      setIsConnected(false);
      config.onConnectionChange?.(false);
    }
  }, [config.city, config.userId]);

  const disconnect = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    setIsConnected(false);
    setConnectionId(null);
    config.onConnectionChange?.(false);
  }, []);

  // Функция для отправки данных на сервер (через обычный API)
  const sendUpdate = useCallback(async (type: string, data: any) => {
    try {
      const response = await fetch('/api/updates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type,
          data,
          connectionId
        })
      });

      if (!response.ok) {
        throw new Error('Ошибка отправки обновления');
      }
    } catch (error) {
      console.error('Ошибка отправки обновления:', error);
      toast.error('Не удалось отправить обновление');
    }
  }, [connectionId]);

  useEffect(() => {
    connect();

    // Переподключение при потере фокуса/возвращении
    const handleVisibilityChange = () => {
      if (document.hidden) {
        disconnect();
      } else {
        connect();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [connect, disconnect]);

  return {
    isConnected,
    connectionId,
    sendUpdate,
    reconnect: connect
  };
}
