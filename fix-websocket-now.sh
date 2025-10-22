#!/bin/bash

echo "🔧 Быстрое исправление WebSocket"
echo "=================================="
echo ""

# Цвета
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Проверка, что скрипт запущен в правильной директории
if [ ! -f "ecosystem.config.js" ]; then
    echo -e "${RED}❌ Ошибка: ecosystem.config.js не найден${NC}"
    echo "Запустите скрипт из директории проекта: /var/www/dps_user/data/www/dpstracker.ru"
    exit 1
fi

echo -e "${BLUE}1️⃣ Перезапуск WebSocket сервера...${NC}"
pm2 restart dps-tracker-websocket
sleep 2

echo -e "${BLUE}2️⃣ Проверка статуса...${NC}"
pm2 status | grep dps-tracker

echo ""
echo -e "${BLUE}3️⃣ Проверка порта 3002...${NC}"
if netstat -tlnp 2>/dev/null | grep -q ":3002"; then
    echo -e "${GREEN}✅ Порт 3002 слушает${NC}"
    netstat -tlnp 2>/dev/null | grep ":3002"
else
    echo -e "${RED}❌ Порт 3002 НЕ слушает - проверьте логи${NC}"
    pm2 logs dps-tracker-websocket --lines 20 --nostream
    exit 1
fi

echo ""
echo -e "${BLUE}4️⃣ Тест подключения...${NC}"
RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3002/ws/socket.io/)
if [ "$RESPONSE" == "200" ] || [ "$RESPONSE" == "400" ]; then
    echo -e "${GREEN}✅ WebSocket сервер отвечает (код: $RESPONSE)${NC}"
else
    echo -e "${RED}❌ WebSocket сервер не отвечает (код: $RESPONSE)${NC}"
    exit 1
fi

echo ""
echo -e "${BLUE}5️⃣ Перезагрузка Nginx...${NC}"
if nginx -t 2>&1 | grep -q "successful"; then
    echo -e "${GREEN}✅ Конфигурация Nginx валидна${NC}"
    systemctl reload nginx || service nginx reload
    echo -e "${GREEN}✅ Nginx перезагружен${NC}"
else
    echo -e "${RED}❌ Ошибка в конфигурации Nginx${NC}"
    nginx -t
    exit 1
fi

echo ""
echo -e "${BLUE}6️⃣ Перезапуск основного приложения...${NC}"
pm2 restart dps-tracker-app
sleep 2

echo ""
echo "=================================="
echo -e "${GREEN}✅ Исправление завершено!${NC}"
echo "=================================="
echo ""
echo "📋 Статус сервисов:"
pm2 status

echo ""
echo "📝 Последние логи WebSocket:"
pm2 logs dps-tracker-websocket --lines 10 --nostream

echo ""
echo "🌐 Откройте в браузере: https://dpstracker.ru"
echo "🔍 Откройте консоль (F12) и проверьте сообщения о подключении"
echo ""
echo "Ожидаемое сообщение: '✅ WebSocket подключен'"
