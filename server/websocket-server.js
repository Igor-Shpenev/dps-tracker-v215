const { createServer } = require('http');
const { Server } = require('socket.io');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const PORT = process.env.SOCKET_PORT || 3002;

// Создаем HTTP сервер
const httpServer = createServer();

// Настраиваем Socket.io сервер
const io = new Server(httpServer, {
  cors: {
    origin: process.env.NODE_ENV === 'production'
      ? ['https://dpstracker.ru', 'http://dpstracker.ru', 'https://www.dpstracker.ru', 'http://www.dpstracker.ru']
      : ['http://localhost:3000', 'http://localhost:10000'],
    methods: ['GET', 'POST'],
    credentials: true
  },
  path: '/ws/socket.io',
  transports: ['websocket', 'polling'],
  allowEIO3: true
});

// Хранение активных соединений
const activeConnections = new Map();

// Обработка подключений
io.on('connection', (socket) => {
  console.log(`✅ Новое подключение: ${socket.id}`);

  // Сохраняем информацию о подключении
  activeConnections.set(socket.id, {
    connectedAt: new Date(),
    userId: null,
    city: null
  });

  // Аутентификация пользователя
  socket.on('authenticate', (userData) => {
    const connection = activeConnections.get(socket.id);
    if (connection) {
      connection.userId = userData.userId;
      connection.userName = userData.userName;
      console.log(`👤 Пользователь ${userData.userName} аутентифицирован`);
    }
  });

  // Подписка на обновления города
  socket.on('subscribe:city', (city) => {
    if (city) {
      socket.join(`city:${city}`);
      const connection = activeConnections.get(socket.id);
      if (connection) {
        connection.city = city;
      }
      console.log(`🏙️ ${socket.id} подписался на город: ${city}`);
    }
  });

  // Отписка от города
  socket.on('unsubscribe:city', (city) => {
    if (city) {
      socket.leave(`city:${city}`);
      console.log(`🏙️ ${socket.id} отписался от города: ${city}`);
    }
  });

  // === СОБЫТИЯ МЕТОК ===

  // Новая метка
  socket.on('marker:create', async (markerData) => {
    try {
      console.log(`📍 Новая метка от ${socket.id}:`, markerData.type);

      // Отправляем всем подключенным клиентам
      io.emit('marker:created', markerData);

      // Отправляем в комнату города, если указан
      if (markerData.city) {
        io.to(`city:${markerData.city}`).emit('marker:created', markerData);
      }

      // Обновляем статистику
      io.emit('stats:update', {
        totalMarkers: await prisma.marker.count(),
        activeUsers: activeConnections.size
      });

    } catch (error) {
      console.error('❌ Ошибка создания метки:', error);
      socket.emit('error', { message: 'Не удалось создать метку' });
    }
  });

  // Обновление метки
  socket.on('marker:update', async (updateData) => {
    try {
      console.log(`✏️ Обновление метки ${updateData.id}`);

      // Отправляем всем обновление
      io.emit('marker:updated', updateData);

      // Если есть город, отправляем в комнату города
      if (updateData.city) {
        io.to(`city:${updateData.city}`).emit('marker:updated', updateData);
      }

    } catch (error) {
      console.error('❌ Ошибка обновления метки:', error);
      socket.emit('error', { message: 'Не удалось обновить метку' });
    }
  });

  // Удаление метки
  socket.on('marker:delete', async (markerId) => {
    try {
      console.log(`🗑️ Удаление метки ${markerId}`);

      // Отправляем всем событие удаления
      io.emit('marker:deleted', { id: markerId });

    } catch (error) {
      console.error('❌ Ошибка удаления метки:', error);
      socket.emit('error', { message: 'Не удалось удалить метку' });
    }
  });

  // Подтверждение метки
  socket.on('marker:confirm', async (confirmData) => {
    try {
      console.log(`✅ Подтверждение метки ${confirmData.markerId}`);

      // Отправляем всем обновление подтверждений
      io.emit('marker:confirmation', confirmData);

      // Обновляем надежность метки
      if (confirmData.reliabilityScore !== undefined) {
        io.emit('marker:reliability', {
          markerId: confirmData.markerId,
          reliability: confirmData.reliabilityScore
        });
      }

    } catch (error) {
      console.error('❌ Ошибка подтверждения метки:', error);
      socket.emit('error', { message: 'Не удалось подтвердить метку' });
    }
  });

  // === СОБЫТИЯ МАРШРУТОВ ===

  // Активация маршрута
  socket.on('route:activate', (routeData) => {
    console.log(`🛣️ Активация маршрута для ${socket.id}`);
    socket.broadcast.emit('route:active', {
      userId: activeConnections.get(socket.id)?.userId,
      route: routeData
    });
  });

  // Обновление местоположения
  socket.on('location:update', (locationData) => {
    const connection = activeConnections.get(socket.id);
    if (connection?.userId) {
      // Отправляем обновление местоположения другим пользователям
      socket.broadcast.emit('user:location', {
        userId: connection.userId,
        ...locationData
      });
    }
  });

  // === УВЕДОМЛЕНИЯ ===

  // Отправка уведомления конкретному пользователю
  socket.on('notification:send', (notificationData) => {
    const targetSocket = Array.from(activeConnections.entries())
      .find(([_, conn]) => conn.userId === notificationData.targetUserId);

    if (targetSocket) {
      io.to(targetSocket[0]).emit('notification:receive', notificationData);
    }
  });

  // === СТАТИСТИКА ===

  // Запрос статистики
  socket.on('stats:request', async () => {
    try {
      const stats = {
        totalMarkers: await prisma.marker.count(),
        totalUsers: await prisma.user.count(),
        activeUsers: activeConnections.size,
        recentMarkers: await prisma.marker.count({
          where: {
            createdAt: {
              gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // За последние 24 часа
            }
          }
        })
      };

      socket.emit('stats:response', stats);
    } catch (error) {
      console.error('❌ Ошибка получения статистики:', error);
    }
  });

  // === ОТКЛЮЧЕНИЕ ===

  socket.on('disconnect', () => {
    const connection = activeConnections.get(socket.id);
    if (connection) {
      console.log(`👋 Отключение: ${connection.userName || socket.id}`);
      activeConnections.delete(socket.id);

      // Уведомляем остальных об отключении пользователя
      if (connection.userId) {
        io.emit('user:offline', {
          userId: connection.userId,
          userName: connection.userName
        });
      }
    }

    // Обновляем статистику активных пользователей
    io.emit('stats:update', {
      activeUsers: activeConnections.size
    });
  });

  // Обработка ошибок
  socket.on('error', (error) => {
    console.error(`❌ Ошибка сокета ${socket.id}:`, error);
  });
});

// Периодическая очистка неактивных подключений
setInterval(() => {
  const now = Date.now();
  const timeout = 5 * 60 * 1000; // 5 минут

  activeConnections.forEach((connection, socketId) => {
    if (now - connection.connectedAt.getTime() > timeout && !io.sockets.sockets.get(socketId)) {
      activeConnections.delete(socketId);
      console.log(`🧹 Удалено неактивное подключение: ${socketId}`);
    }
  });
}, 60000); // Каждую минуту

// Запуск сервера
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`
╔═══════════════════════════════════════════╗
║                                           ║
║   🚀 WebSocket Server запущен             ║
║   📡 Порт: ${PORT}                         ║
║   🌐 CORS: ${process.env.NODE_ENV === 'production' ? 'Production' : 'Development'}              ║
║   ⚡ Транспорт: WebSocket, Polling        ║
║                                           ║
╚═══════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('📛 SIGTERM получен, закрываем подключения...');

  // Уведомляем всех клиентов о закрытии сервера
  io.emit('server:shutdown', {
    message: 'Сервер перезагружается, подключение будет восстановлено'
  });

  // Закрываем все подключения
  io.close(() => {
    console.log('✅ WebSocket сервер остановлен');
  });

  // Закрываем подключение к БД
  await prisma.$disconnect();

  process.exit(0);
});

module.exports = { io };
