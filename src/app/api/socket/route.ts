import { Server } from 'socket.io';
import { NextRequest } from 'next/server';

// Хранилище для активных соединений
const activeConnections = new Map<string, any>();
const onlineUsers = new Set<string>();

// Глобальная переменная для Socket.io сервера
let io: Server | null = null;

export async function GET(request: NextRequest) {
  // WebSocket endpoints работают по-другому в Next.js App Router
  // Для полноценной работы нужен отдельный сервер или использование Vercel/Pusher

  return new Response(JSON.stringify({
    message: 'WebSocket endpoint. Use a WebSocket client to connect.',
    onlineUsers: onlineUsers.size
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

// Функция для инициализации Socket.io (вызывается из middleware или custom server)
export function initSocketServer(server: any) {
  if (io) return io;

  io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket) => {
    console.log('🔌 New WebSocket connection:', socket.id);

    // Обработка входа пользователя
    socket.on('user:join', (userData) => {
      const { userId, userName } = userData;

      activeConnections.set(socket.id, { userId, userName });
      onlineUsers.add(userId);

      // Уведомляем всех о новом пользователе
      io?.emit('user:online', {
        userId,
        userName,
        totalOnline: onlineUsers.size
      });

      console.log(`👤 User joined: ${userName} (${userId})`);
    });

    // Обработка новой метки
    socket.on('marker:create', (markerData) => {
      // Отправляем всем кроме отправителя
      socket.broadcast.emit('marker:new', markerData);
      console.log('📍 New marker broadcasted:', markerData.type);
    });

    // Обработка обновления метки
    socket.on('marker:update', (markerData) => {
      socket.broadcast.emit('marker:updated', markerData);
      console.log('🔄 Marker updated:', markerData.id);
    });

    // Обработка удаления метки
    socket.on('marker:delete', (markerId) => {
      socket.broadcast.emit('marker:deleted', markerId);
      console.log('🗑️ Marker deleted:', markerId);
    });

    // Обработка подтверждения/отмены метки
    socket.on('marker:confirm', (data) => {
      socket.broadcast.emit('marker:confirmed', data);
      console.log('✅ Marker confirmed:', data.markerId);
    });

    socket.on('marker:cancel', (data) => {
      socket.broadcast.emit('marker:cancelled', data);
      console.log('❌ Marker cancelled:', data.markerId);
    });

    // Обработка отключения
    socket.on('disconnect', () => {
      const user = activeConnections.get(socket.id);

      if (user) {
        onlineUsers.delete(user.userId);
        activeConnections.delete(socket.id);

        // Уведомляем всех об уходе пользователя
        io?.emit('user:offline', {
          userId: user.userId,
          userName: user.userName,
          totalOnline: onlineUsers.size
        });

        console.log(`👋 User left: ${user.userName}`);
      }
    });

    // Отправляем список онлайн пользователей новому подключению
    socket.emit('users:online', {
      users: Array.from(onlineUsers),
      total: onlineUsers.size
    });
  });

  return io;
}

// Функция для отправки обновлений всем подключенным клиентам
export function broadcastUpdate(event: string, data: any) {
  if (io) {
    io.emit(event, data);
  }
}
