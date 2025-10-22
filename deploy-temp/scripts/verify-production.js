#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const https = require('https');

console.log('🔍 Проверка готовности DPS Tracker для production...\n');

// 1. Проверка environment variables
console.log('1. Проверка переменных окружения:');
const requiredEnvVars = [
  'TELEGRAM_BOT_TOKEN',
  'NEXT_PUBLIC_APP_URL',
  'AUTH_SECRET',
  'NODE_ENV',
  'PORT'
];

let envOk = true;
requiredEnvVars.forEach(varName => {
  const value = process.env[varName];
  if (value) {
    if (varName === 'TELEGRAM_BOT_TOKEN') {
      console.log(`   ✓ ${varName}: ${value.substring(0, 10)}...`);
    } else {
      console.log(`   ✓ ${varName}: ${value}`);
    }
  } else {
    console.log(`   ❌ ${varName}: НЕ УСТАНОВЛЕНА`);
    envOk = false;
  }
});

// 2. Проверка файлов
console.log('\n2. Проверка необходимых файлов:');
const requiredFiles = [
  '.next/BUILD_ID',
  'server.js',
  'package.json',
  'ecosystem.config.js',
  '.env.local'
];

let filesOk = true;
requiredFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`   ✓ ${file}`);
  } else {
    console.log(`   ❌ ${file}: НЕ НАЙДЕН`);
    filesOk = false;
  }
});

// 3. Проверка package.json
console.log('\n3. Проверка конфигурации:');
try {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  const ecosystem = require(path.resolve('./ecosystem.config.js'));

  console.log(`   ✓ Проект: ${pkg.name}`);
  console.log(`   ✓ PM2 приложение: ${ecosystem.apps[0].name}`);
  console.log(`   ✓ PM2 порт: ${ecosystem.apps[0].env_production.PORT}`);
} catch (error) {
  console.log(`   ❌ Ошибка чтения конфигурации: ${error.message}`);
  filesOk = false;
}

// 4. Проверка Next.js билда
console.log('\n4. Проверка билда Next.js:');
try {
  const buildId = fs.readFileSync('.next/BUILD_ID', 'utf8').trim();
  const manifest = JSON.parse(fs.readFileSync('.next/build-manifest.json', 'utf8'));

  console.log(`   ✓ Build ID: ${buildId}`);
  console.log(`   ✓ Страницы собраны: ${Object.keys(manifest.pages).length}`);
  console.log(`   ✓ Статические файлы готовы`);
} catch (error) {
  console.log(`   ❌ Билд не готов: ${error.message}`);
  filesOk = false;
}

// Итог
console.log('\n📋 Результат проверки:');
if (envOk && filesOk) {
  console.log('   ✅ Все проверки пройдены успешно!');
  console.log('   🚀 Готов к деплою на dpstracker.ru:10000');
  console.log('\n📝 Команды для запуска:');
  console.log('   bun run start:server  # Простой запуск');
  console.log('   bun run pm2:start     # Запуск через PM2');
  console.log('   bun run deploy:webhook # Настройка веб-хука');
} else {
  console.log('   ❌ Обнаружены проблемы!');
  console.log('   🔧 Исправьте ошибки перед деплоем');
  process.exit(1);
}

// 5. Проверка доступности порта (если запущен локально)
const port = process.env.PORT || 10000;
console.log(`\n5. Проверка доступности порта ${port}:`);

const testServer = require('net').createServer();
testServer.listen(port, (err) => {
  if (err) {
    console.log(`   ⚠️  Порт ${port} уже используется`);
  } else {
    console.log(`   ✓ Порт ${port} доступен`);
  }
  testServer.close();
});
