#!/bin/bash

# Скрипт для исправления проблем с авторизацией через Telegram
# Путь к проекту
PROJECT_DIR="/var/www/dps_user/data/www/dpstracker.ru"

echo "🔧 Начинаем исправление авторизации..."
cd $PROJECT_DIR

# 1. Останавливаем приложение
echo "📦 Останавливаем приложение..."
pm2 stop dps-tracker 2>/dev/null || true
pm2 delete dps-tracker 2>/dev/null || true

# 2. Очищаем кэш Next.js
echo "🧹 Очищаем кэш..."
rm -rf .next/cache 2>/dev/null || true

# 3. Пересобираем приложение
echo "🔨 Пересобираем приложение..."
npm run build

# 4. Проверяем переменные окружения
echo "🔐 Проверяем переменные окружения..."
if [ ! -f .env.production ]; then
    echo "❌ Файл .env.production не найден!"
    exit 1
fi

# Проверяем наличие необходимых переменных
if ! grep -q "JWT_SECRET" .env.production; then
    echo "⚠️ JWT_SECRET не найден в .env.production. Добавляем..."
    echo "JWT_SECRET=$(openssl rand -hex 32)" >> .env.production
fi

# 5. Запускаем приложение
echo "🚀 Запускаем приложение..."
pm2 start ecosystem.config.js

# 6. Проверяем статус
echo "✅ Проверяем статус..."
pm2 status

# 7. Показываем логи
echo "📋 Последние логи:"
pm2 logs dps-tracker --lines 20 --nostream

echo ""
echo "✅ Исправление завершено!"
echo ""
echo "🔍 Тестирование авторизации:"
echo "1. Откройте бота @YourDPSBot"
echo "2. Нажмите кнопку 'Войти в DPS трекер'"
echo "3. Проверьте, что авторизация сохраняется после перенаправления"
echo ""
echo "📝 Для просмотра логов используйте: pm2 logs dps-tracker"
echo "📝 Для перезапуска используйте: pm2 restart dps-tracker"
