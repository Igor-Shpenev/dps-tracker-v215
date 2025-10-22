#!/bin/bash

echo "🔄 Перезапуск DPS Tracker в production режиме..."

# Переход в рабочую директорию
cd /var/www/dps_user/data/www/dpstracker.ru || exit 1

echo "📦 Установка зависимостей..."
npm install --production

echo "🏗️ Сборка приложения..."
npm run build

echo "🛑 Остановка PM2 процессов..."
pm2 stop all

echo "🧹 Очистка PM2..."
pm2 delete all

echo "🚀 Запуск приложения..."
pm2 start ecosystem.config.js --env production

echo "📊 Статус процессов:"
pm2 status

echo "✅ Готово! Проверьте логи:"
echo "   pm2 logs dps-tracker-app"
echo "   pm2 logs dps-tracker-websocket"
