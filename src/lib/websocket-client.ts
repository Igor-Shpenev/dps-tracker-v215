import io, { Socket } from 'socket.io-client';

let apiSocket: Socket | null = null;

/**
 * Получить или создать подключение к WebSocket серверу для API
 */
export function getApiSocket(): Socket {
  if (!apiSocket || !apiSocket.connected) {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'ws://localhost:3002';

    apiSocket = io(socketUrl, {
      path: '/ws/socket.io',
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 3,
      timeout: 5000,
      autoConnect: true
    });

    apiSocket.on('connect', () => {
      console.log('✅ API WebSocket подключен');
    });

    apiSocket.on('disconnect', () => {
      console.log('❌ API WebSocket отключен');
    });

    apiSocket.on('error', (error) => {
      console.error('❌ API WebSocket ошибка:', error);
    });
  }

  return apiSocket;
}

/**
 * Отправить событие через WebSocket из API route
 */
export function emitFromApi(event: string, data: any) {
  try {
    const socket = getApiSocket();
    if (socket.connected) {
      socket.emit(event, data);
      return true;
    } else {
      console.warn('⚠️ WebSocket не подключен, событие не отправлено:', event);
      return false;
    }
  } catch (error) {
    console.error('❌ Ошибка отправки WebSocket события:', error);
    return false;
  }
}

/**
 * Закрыть подключение API WebSocket
 */
export function closeApiSocket() {
  if (apiSocket) {
    apiSocket.disconnect();
    apiSocket = null;
  }
}
