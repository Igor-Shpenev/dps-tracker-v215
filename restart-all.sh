#!/bin/bash

echo "🔄 Перезапуск DPS Tracker..."
echo "================================"

# Переходим в директорию проекта
cd /var/www/dps_user/data/www/dpstracker.ru

echo ""
echo "1️⃣ Остановка всех процессов PM2..."
pm2 delete all 2>/dev/null || true
sleep 2

echo ""
echo "2️⃣ Проверка и освобождение портов..."

# Убиваем процессы на портах 10000 и 3001
for PORT in 10000 3001; do
    PID=$(lsof -ti:$PORT 2>/dev/null)
    if [ ! -z "$PID" ]; then
        echo "   Убиваем процесс на порту $PORT (PID: $PID)"
        kill -9 $PID
    else
        echo "   ✅ Порт $PORT свободен"
    fi
done

sleep 2

echo ""
echo "3️⃣ Запуск приложения через PM2..."
pm2 start ecosystem.config.js --env production

echo ""
echo "4️⃣ Статус приложения:"
pm2 list

echo ""
echo "5️⃣ Логи приложения (последние 20 строк):"
echo "--- WebSocket Server ---"
tail -n 20 logs/ws-out.log 2>/dev/null || echo "Нет логов"

echo ""
echo "--- Next.js App ---"
tail -n 20 logs/app-out.log 2>/dev/null || echo "Нет логов"

echo ""
echo "================================"
echo "✅ Перезапуск завершен!"
echo ""
echo "Проверьте приложение:"
echo "  - Next.js: http://dpstracker.ru:10000"
echo "  - WebSocket: ws://dpstracker.ru:3001"
echo ""
echo "Команды для мониторинга:"
echo "  pm2 logs              - смотреть все логи"
echo "  pm2 logs dps-tracker-app - логи Next.js"
echo "  pm2 logs dps-tracker-websocket - логи WebSocket"
echo "  pm2 status            - статус процессов"
