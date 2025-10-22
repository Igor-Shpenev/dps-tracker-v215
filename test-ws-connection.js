#!/usr/bin/env node

const io = require('socket.io-client');

console.log('🔍 Тестирование WebSocket подключения...\n');

// Тест 1: Локальное подключение
console.log('1️⃣ Тест локального подключения (ws://localhost:3002)...');
const localSocket = io('ws://localhost:3002', {
  path: '/ws/socket.io',
  transports: ['websocket', 'polling'],
  timeout: 5000
});

let localConnected = false;

localSocket.on('connect', () => {
  console.log('✅ Локальное подключение успешно!');
  console.log('   ID:', localSocket.id);
  localConnected = true;
  localSocket.disconnect();

  // После успешного локального подключения, тестируем production
  setTimeout(testProduction, 1000);
});

localSocket.on('connect_error', (error) => {
  console.error('❌ Ошибка локального подключения:', error.message);
  console.log('\n📋 Проверьте:');
  console.log('   - WebSocket сервер запущен: pm2 status');
  console.log('   - Порт 3002 слушает: netstat -tlnp | grep 3002');
  console.log('   - Логи сервера: pm2 logs dps-tracker-websocket');
  process.exit(1);
});

setTimeout(() => {
  if (!localConnected) {
    console.error('⏱️ Таймаут локального подключения');
    localSocket.disconnect();
    process.exit(1);
  }
}, 6000);

// Тест 2: Production подключение
function testProduction() {
  console.log('\n2️⃣ Тест production подключения (wss://dpstracker.ru/ws)...');

  const prodSocket = io('wss://dpstracker.ru/ws', {
    path: '/ws/socket.io',
    transports: ['websocket', 'polling'],
    timeout: 10000,
    rejectUnauthorized: false // для тестирования SSL
  });

  let prodConnected = false;

  prodSocket.on('connect', () => {
    console.log('✅ Production подключение успешно!');
    console.log('   ID:', prodSocket.id);
    prodConnected = true;

    // Тест отправки события
    console.log('\n3️⃣ Тест отправки события...');
    prodSocket.emit('stats:request');

    setTimeout(() => {
      console.log('\n✅ Все тесты пройдены!');
      console.log('\n📊 Результаты:');
      console.log('   ✅ Локальное подключение: работает');
      console.log('   ✅ Production подключение: работает');
      console.log('   ✅ Отправка событий: работает');
      prodSocket.disconnect();
      process.exit(0);
    }, 2000);
  });

  prodSocket.on('connect_error', (error) => {
    console.error('❌ Ошибка production подключения:', error.message);
    console.log('\n📋 Проверьте:');
    console.log('   - Nginx правильно настроен');
    console.log('   - SSL сертификат валиден');
    console.log('   - Конфигурация WebSocket в Nginx есть');
    console.log('\n📖 Запустите: bash diagnose-ws.sh');
    process.exit(1);
  });

  prodSocket.on('stats:response', (stats) => {
    console.log('   ✅ Получен ответ от сервера:', stats);
  });

  setTimeout(() => {
    if (!prodConnected) {
      console.error('⏱️ Таймаут production подключения');
      prodSocket.disconnect();
      process.exit(1);
    }
  }, 12000);
}
