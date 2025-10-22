#!/usr/bin/env node

const io = require('socket.io-client');

console.log('🔍 Тестирование WebSocket соединения к dpstracker.ru');
console.log('='.repeat(50));

// Тестовые URL
const urls = [
  {
    name: 'Локальный сервер',
    url: 'http://127.0.0.1:3002',
    path: '/socket.io'
  },
  {
    name: 'Через nginx (ws path)',
    url: 'https://dpstracker.ru',
    path: '/ws/socket.io'
  },
  {
    name: 'Через nginx (socket.io path)',
    url: 'https://dpstracker.ru',
    path: '/socket.io'
  }
];

let testsCompleted = 0;
const totalTests = urls.length;

// Функция тестирования одного URL
function testConnection(config) {
  console.log(`\n📡 Тестируем: ${config.name}`);
  console.log(`   URL: ${config.url}`);
  console.log(`   Path: ${config.path}`);

  const socket = io(config.url, {
    path: config.path,
    transports: ['websocket', 'polling'],
    reconnection: false,
    timeout: 5000
  });

  const timeout = setTimeout(() => {
    console.log(`❌ ${config.name}: Таймаут подключения (5 сек)`);
    socket.disconnect();
    checkComplete();
  }, 5000);

  socket.on('connect', () => {
    clearTimeout(timeout);
    console.log(`✅ ${config.name}: ПОДКЛЮЧЕНО!`);
    console.log(`   Socket ID: ${socket.id}`);
    console.log(`   Transport: ${socket.io.engine.transport.name}`);

    // Отправляем тестовое сообщение
    socket.emit('test', { message: 'Hello from test script' });

    // Подписываемся на город для теста
    socket.emit('subscribe:city', 'Moscow');

    setTimeout(() => {
      socket.disconnect();
      checkComplete();
    }, 1000);
  });

  socket.on('connect_error', (error) => {
    clearTimeout(timeout);
    console.log(`❌ ${config.name}: Ошибка подключения`);
    console.log(`   Причина: ${error.message}`);
    socket.disconnect();
    checkComplete();
  });

  socket.on('message', (data) => {
    console.log(`📨 ${config.name}: Получено сообщение:`, data);
  });
}

function checkComplete() {
  testsCompleted++;
  if (testsCompleted === totalTests) {
    console.log('\n' + '='.repeat(50));
    console.log('✅ Тестирование завершено!');
    console.log('='.repeat(50));
    console.log('\n💡 Рекомендации:');
    console.log('1. Если локальный сервер работает, но nginx не работает - проблема в конфигурации nginx');
    console.log('2. Если ничего не работает - проверьте, запущен ли WebSocket сервер (pm2 list)');
    console.log('3. Если работает только polling - проверьте WebSocket заголовки в nginx');
    process.exit(0);
  }
}

// Запускаем тесты последовательно
console.log('\n🚀 Начинаем тестирование...\n');

urls.forEach((config, index) => {
  setTimeout(() => {
    testConnection(config);
  }, index * 6000); // Задержка 6 секунд между тестами
});

// Завершаем процесс через 20 секунд в любом случае
setTimeout(() => {
  console.log('\n⏱️ Превышено время ожидания общего теста');
  process.exit(1);
}, 20000);
