#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('📦 Создание архива для развертывания...\n');

const VERSION = '133';
const ARCHIVE_NAME = `dps-tracker-v${VERSION}-deployment.zip`;

// Проверка что .next существует
if (!fs.existsSync('.next')) {
  console.log('⚠️  Папка .next не найдена. Запуск сборки...');
  execSync('npm run build', { stdio: 'inherit' });
}

// Список файлов и папок для включения в архив
const filesToInclude = [
  // Исходный код
  'src/',
  'public/',

  // Production сборка
  '.next/',

  // Конфигурации
  'package.json',
  'package-lock.json',
  'next.config.js',
  'tsconfig.json',
  'ecosystem.config.js',
  'server.js',

  // Скрипты
  'scripts/',
  'install.sh',
  'quick-install.sh',
  'fix-server.sh',

  // Environment примеры
  '.env.example',
  '.env.production',

  // Документация
  'README.md',
  'DEPLOYMENT.md',
  'DEPLOYMENT-GUIDE.md',
  'QUICK-START.md'
];

// Проверка существования файлов
console.log('📋 Проверка файлов для архива:');
const existingFiles = [];

filesToInclude.forEach(file => {
  if (fs.existsSync(file)) {
    existingFiles.push(file);
    console.log(`  ✅ ${file}`);
  } else {
    console.log(`  ⚠️  ${file} - не найден, пропускаем`);
  }
});

console.log('');

// Создание архива
console.log(`🗜️  Создание архива ${ARCHIVE_NAME}...`);

try {
  // Удаляем старый архив если существует
  if (fs.existsSync(ARCHIVE_NAME)) {
    fs.unlinkSync(ARCHIVE_NAME);
  }

  // Создаем zip архив
  const filesString = existingFiles.join(' ');
  execSync(`zip -r ${ARCHIVE_NAME} ${filesString} -x "*.git*" "*node_modules*" "*.DS_Store"`, {
    stdio: 'inherit'
  });

  // Проверка размера архива
  const stats = fs.statSync(ARCHIVE_NAME);
  const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);

  console.log('');
  console.log('✅ Архив создан успешно!');
  console.log(`📊 Размер: ${sizeMB} MB`);
  console.log(`📍 Файл: ${ARCHIVE_NAME}`);
  console.log('');
  console.log('📤 Инструкции по развертыванию:');
  console.log('  1. Загрузите архив на сервер');
  console.log('  2. Разархивируйте: unzip ' + ARCHIVE_NAME);
  console.log('  3. Запустите: chmod +x install.sh && ./install.sh');
  console.log('');

} catch (error) {
  console.error('❌ Ошибка создания архива:', error.message);
  process.exit(1);
}
