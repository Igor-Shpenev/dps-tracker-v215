const io = require('socket.io-client');

// Подключаемся к WebSocket серверу
const socket = io('http://localhost:3001', {
  transports: ['websocket', 'polling']
});

console.log('🔌 Подключение к WebSocket серверу...');

// Обработка подключения
socket.on('connect', () => {
  console.log('✅ Подключено! Socket ID:', socket.id);

  // Аутентифицируемся
  socket.emit('authenticate', {
    userId: 'test-user-1',
    userName: 'Тестовый пользователь'
  });

  // Подписываемся на город
  socket.emit('subscribe:city', 'Москва');

  // Запрашиваем статистику
  socket.emit('stats:request');

  // Симулируем создание новой метки через 2 секунды
  setTimeout(() => {
    console.log('\n📍 Отправляем тестовую метку...');
    socket.emit('marker:create', {
      id: `marker-${Date.now()}`,
      type: 'dps',
      subtype: 'patrol',
      lat: 55.7558 + Math.random() * 0.01,
      lng: 37.6173 + Math.random() * 0.01,
      description: 'Тестовая метка ДПС',
      city: 'Москва',
      reliability: 85,
      timestamp: Date.now(),
      createdBy: {
        id: 'test-user-1',
        name: 'Тестовый пользователь'
      }
    });
  }, 2000);

  // Симулируем подтверждение метки через 4 секунды
  setTimeout(() => {
    console.log('\n✅ Отправляем подтверждение метки...');
    socket.emit('marker:confirm', {
      markerId: 'test-marker-123',
      action: 'confirm',
      reliabilityScore: 90,
      userId: 'test-user-2',
      userName: 'Другой пользователь'
    });
  }, 4000);
});

// Обработка отключения
socket.on('disconnect', (reason) => {
  console.log('❌ Отключено:', reason);
});

// Обработка ошибок
socket.on('connect_error', (error) => {
  console.error('❌ Ошибка подключения:', error.message);
});

// === Слушаем события от сервера ===

socket.on('marker:created', (marker) => {
  console.log('\n🆕 Получена новая метка:');
  console.log('  Тип:', marker.type);
  console.log('  Описание:', marker.description);
  console.log('  Город:', marker.city);
  console.log('  Надежность:', marker.reliability);
});

socket.on('marker:updated', (data) => {
  console.log('\n✏️ Метка обновлена:', data);
});

socket.on('marker:deleted', (data) => {
  console.log('\n🗑️ Метка удалена:', data.id);
});

socket.on('marker:confirmation', (data) => {
  console.log('\n✅ Подтверждение метки:');
  console.log('  Метка ID:', data.markerId);
  console.log('  Действие:', data.action);
  console.log('  Надежность:', data.reliabilityScore);
  console.log('  Пользователь:', data.userName);
});

socket.on('stats:response', (stats) => {
  console.log('\n📊 Статистика:');
  console.log('  Всего меток:', stats.totalMarkers);
  console.log('  Всего пользователей:', stats.totalUsers);
  console.log('  Активных пользователей:', stats.activeUsers);
  console.log('  Недавних меток:', stats.recentMarkers);
});

socket.on('stats:update', (stats) => {
  console.log('\n📊 Обновление статистики:');
  console.log('  Активных пользователей:', stats.activeUsers);
  if (stats.totalMarkers) {
    console.log('  Всего меток:', stats.totalMarkers);
  }
});

socket.on('notification:receive', (notification) => {
  console.log('\n🔔 Уведомление:', notification);
});

socket.on('user:offline', (userData) => {
  console.log('\n👋 Пользователь отключился:', userData.userName);
});

socket.on('server:shutdown', (data) => {
  console.log('\n⚠️ Сервер закрывается:', data.message);
});

socket.on('error', (error) => {
  console.error('\n❌ Ошибка:', error);
});

// Обработка выхода
process.on('SIGINT', () => {
  console.log('\n\n👋 Закрываем подключение...');
  socket.disconnect();
  process.exit(0);
});

console.log('🎯 Тестовый клиент запущен. Нажмите Ctrl+C для выхода.');
