#!/bin/bash

echo "🔍 Поиск процесса на порту 3001..."

# Находим PID процесса на порту 3001
PID=$(lsof -ti:3001)

if [ -z "$PID" ]; then
    echo "✅ Порт 3001 свободен"
else
    echo "⚠️  Найден процесс на порту 3001: PID $PID"
    echo "🔪 Убиваем процесс..."
    kill -9 $PID
    sleep 2
    echo "✅ Процесс остановлен"
fi

echo ""
echo "🚀 Запуск WebSocket сервера..."

# Переходим в директорию проекта
cd /var/www/dps_user/data/www/dpstracker.ru

# Запускаем WebSocket сервер через PM2
pm2 delete dps-websocket 2>/dev/null || true
pm2 start server/websocket-server.js --name dps-websocket --env production

echo ""
echo "✅ WebSocket сервер запущен!"
echo ""
pm2 list
