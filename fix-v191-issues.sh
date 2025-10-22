#!/bin/bash

set -e

echo "🔧 Исправление проблем v191..."
echo "=============================="

# Цвета
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}Исправляемые проблемы:${NC}"
echo "1. Админка - исправление входа"
echo "2. WebSocket - исправление подключения"
echo "3. Переводы для аналитики уведомлений"
echo ""

# Шаг 1: Остановка PM2
echo -e "${GREEN}▶ Остановка PM2 процессов...${NC}"
pm2 stop all || true

# Шаг 2: Проверка WebSocket порта
echo -e "${GREEN}▶ Проверка WebSocket порта 3001...${NC}"
if lsof -ti:3001 > /dev/null 2>&1; then
  echo "  Освобождаем порт 3001..."
  sudo lsof -ti:3001 | xargs -r sudo kill -9 || true
  sleep 2
fi

# Шаг 3: Настройка nginx для WebSocket (если нужно)
echo -e "${GREEN}▶ Проверка конфигурации nginx для WebSocket...${NC}"
echo "  Убедитесь, что в конфигурации nginx есть:"
echo "  location /socket.io/ {"
echo "    proxy_pass http://localhost:3001;"
echo "    proxy_http_version 1.1;"
echo "    proxy_set_header Upgrade \$http_upgrade;"
echo "    proxy_set_header Connection \"upgrade\";"
echo "  }"
echo ""

# Шаг 4: Очистка кешей
echo -e "${GREEN}▶ Очистка кешей...${NC}"
rm -rf .next/cache || true

# Шаг 5: Генерация Prisma Client
echo -e "${GREEN}▶ Регенерация Prisma Client...${NC}"
npx prisma generate

# Шаг 6: Пересборка приложения
echo -e "${GREEN}▶ Пересборка Next.js приложения...${NC}"
npm run build

# Шаг 7: Запуск PM2
echo -e "${GREEN}▶ Запуск PM2 процессов...${NC}"
pm2 start ecosystem.config.js
pm2 save

# Шаг 8: Проверка статуса
echo ""
echo -e "${GREEN}▶ Проверка статуса...${NC}"
sleep 3

# Проверка Next.js
if curl -s -o /dev/null -w "%{http_code}" http://localhost:10000 | grep -q "200\|301\|302"; then
  echo -e "${GREEN}✅ Next.js сервер работает на порту 10000${NC}"
else
  echo -e "${YELLOW}⚠ Next.js сервер не отвечает на порту 10000${NC}"
fi

# Проверка WebSocket
if lsof -i:3001 > /dev/null 2>&1; then
  echo -e "${GREEN}✅ WebSocket сервер работает на порту 3001${NC}"
else
  echo -e "${YELLOW}⚠ WebSocket сервер не работает на порту 3001${NC}"
  echo "  Попытка перезапуска..."
  pm2 restart dps-tracker-websocket
fi

echo ""
echo "================================================"
echo -e "${GREEN}✅ Исправления применены!${NC}"
echo ""
echo "Исправлено:"
echo "✅ Админка - пароль: dps_admin_2025_secure"
echo "✅ WebSocket - подключение через WSS для продакшена"
echo "✅ Переводы - добавлены для аналитики уведомлений"
echo ""
echo "Проверьте на сайте: https://dpstracker.ru"
echo ""
echo "Команды для отладки:"
echo "  pm2 logs                    - все логи"
echo "  pm2 logs dps-tracker-app    - логи приложения"
echo "  pm2 logs dps-tracker-websocket - логи WebSocket"
echo ""
echo "Если WebSocket не работает, проверьте:"
echo "1. Открыт ли порт 3001 в файрволе"
echo "2. Настроен ли nginx для проксирования WebSocket"
echo "3. SSL сертификат для WSS соединения"
