#!/bin/bash

echo "🔧 Исправление WebSocket подключения (порт 3002)..."
echo ""

# Переход в рабочую директорию
cd /var/www/dps_user/data/www/dpstracker.ru

# Проверка и освобождение порта 3002
echo "🔍 Проверка порта 3002..."
PORT_PROCESS=$(lsof -ti:3002)
if [ ! -z "$PORT_PROCESS" ]; then
  echo "⚠️  Порт 3002 занят процессом(ами): $PORT_PROCESS"
  echo "🔪 Убиваем процессы на порту 3002..."
  lsof -ti:3002 | xargs kill -9 2>/dev/null || true
  sleep 2
  echo "✅ Порт 3002 освобожден"
else
  echo "✅ Порт 3002 свободен"
fi

# Обновление .env.production
echo ""
echo "📝 Обновление .env.production..."
cat > .env.production << 'EOF'
# Database Configuration
DATABASE_URL="mysql://dps_bd_user:uC4rZ1tY7dTyG235S@localhost:3306/dps_bd"

# Application Configuration
NODE_ENV=production
PORT=10000
NEXT_PUBLIC_APP_URL=https://dpstracker.ru

# Telegram Bot Configuration
TELEGRAM_BOT_TOKEN=8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY
NEXT_PUBLIC_TELEGRAM_BOT_USERNAME=YourDPSBot
TELEGRAM_WEBHOOK_URL=https://dpstracker.ru/api/telegram-auth

# WebSocket Configuration
WS_PORT=3002
SOCKET_PORT=3002
NEXT_PUBLIC_SOCKET_URL=wss://dpstracker.ru/ws

# Admin Configuration
NEXT_PUBLIC_ADMIN_PASSWORD=dps_admin_2025_secure

# JWT Configuration
JWT_SECRET=dps_tracker_jwt_secret_production_key_2025

# Map Configuration
NEXT_PUBLIC_MAP_DEFAULT_LAT=55.751244
NEXT_PUBLIC_MAP_DEFAULT_LNG=37.618423
NEXT_PUBLIC_MAP_DEFAULT_CITY=Москва

# Push Notifications
NEXT_PUBLIC_VAPID_PUBLIC_KEY=BKd0F7XLEkkGMN1g0n_H2GbpSGF0LpqRNGCr0bwCBxKmFZMuWqPe5iyBt1eB_EJXR3kNHrQHKVhXfKYhTNQJFf8
VAPID_PRIVATE_KEY=your_vapid_private_key_here

# Logging
LOG_LEVEL=info
EOF

echo "✅ .env.production обновлен"

# Остановка процессов PM2
echo ""
echo "🛑 Остановка процессов PM2..."
pm2 delete all 2>/dev/null || true
sleep 2

# Финальная проверка порта 3002
echo ""
echo "🔍 Финальная проверка порта 3002..."
lsof -ti:3002 | xargs kill -9 2>/dev/null || true
sleep 1

# Очистка кеша Next.js
echo ""
echo "🧹 Очистка кеша Next.js..."
rm -rf .next
rm -rf node_modules/.cache

# Пересборка проекта
echo ""
echo "🔨 Пересборка проекта..."
npm run build

# Запуск процессов
echo ""
echo "🚀 Запуск процессов..."
pm2 start ecosystem.config.js

# Сохранение конфигурации PM2
echo ""
echo "💾 Сохранение конфигурации PM2..."
pm2 save

# Ожидание запуска
sleep 3

# Проверка статуса
echo ""
echo "📊 Статус процессов:"
pm2 status

# Проверка порта 3002
echo ""
echo "🔍 Проверка порта 3002:"
lsof -i :3002 || echo "⚠️  Порт 3002 не прослушивается"

# Проверка логов websocket
echo ""
echo "📋 Последние логи WebSocket сервера:"
pm2 logs dps-tracker-websocket --lines 20 --nostream

echo ""
echo "✅ Исправление завершено!"
echo ""
echo "🔍 Проверьте статус в браузере:"
echo "   - Основной сайт: https://dpstracker.ru"
echo "   - WebSocket должен подключиться автоматически на порту 3002"
echo ""
echo "📝 Для просмотра логов:"
echo "   pm2 logs dps-tracker-websocket"
echo "   pm2 logs dps-tracker-app"
