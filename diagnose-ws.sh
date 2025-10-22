#!/bin/bash

echo "🔍 Диагностика WebSocket для DPS Tracker"
echo "=========================================="
echo ""

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 1. Проверка процессов PM2
echo "1️⃣ Проверка процессов PM2..."
if command -v pm2 &> /dev/null; then
    pm2 status | grep dps-tracker

    WS_STATUS=$(pm2 jlist | grep -A 10 '"name":"dps-tracker-websocket"' | grep '"status"' | cut -d'"' -f4)

    if [ "$WS_STATUS" == "online" ]; then
        echo -e "${GREEN}✅ WebSocket процесс запущен${NC}"
    else
        echo -e "${RED}❌ WebSocket процесс НЕ запущен (статус: $WS_STATUS)${NC}"
    fi
else
    echo -e "${RED}❌ PM2 не установлен${NC}"
fi
echo ""

# 2. Проверка порта 3002
echo "2️⃣ Проверка порта 3002..."
if netstat -tlnp 2>/dev/null | grep -q ":3002"; then
    echo -e "${GREEN}✅ Порт 3002 слушает${NC}"
    netstat -tlnp 2>/dev/null | grep ":3002"
elif lsof -i :3002 2>/dev/null; then
    echo -e "${GREEN}✅ Порт 3002 слушает${NC}"
    lsof -i :3002 2>/dev/null
else
    echo -e "${RED}❌ Порт 3002 НЕ слушает${NC}"
fi
echo ""

# 3. Проверка переменных окружения
echo "3️⃣ Проверка .env.production..."
if [ -f ".env.production" ]; then
    echo -e "${GREEN}✅ Файл .env.production найден${NC}"

    SOCKET_URL=$(grep "NEXT_PUBLIC_SOCKET_URL" .env.production | cut -d'=' -f2)
    SOCKET_PORT=$(grep "SOCKET_PORT" .env.production | cut -d'=' -f2)

    echo "   NEXT_PUBLIC_SOCKET_URL=$SOCKET_URL"
    echo "   SOCKET_PORT=$SOCKET_PORT"

    if [ "$SOCKET_URL" == "wss://dpstracker.ru/ws" ]; then
        echo -e "   ${GREEN}✅ URL правильный${NC}"
    else
        echo -e "   ${YELLOW}⚠️  URL не совпадает с ожидаемым (wss://dpstracker.ru/ws)${NC}"
    fi
else
    echo -e "${RED}❌ Файл .env.production не найден${NC}"
fi
echo ""

# 4. Проверка логов WebSocket
echo "4️⃣ Последние логи WebSocket (20 строк)..."
if command -v pm2 &> /dev/null; then
    pm2 logs dps-tracker-websocket --lines 20 --nostream
else
    echo -e "${YELLOW}⚠️  PM2 не доступен${NC}"
fi
echo ""

# 5. Тест подключения к локальному серверу
echo "5️⃣ Тест локального подключения к порту 3002..."
if command -v curl &> /dev/null; then
    RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3002/ws/socket.io/ 2>&1)

    if [ "$RESPONSE" == "200" ] || [ "$RESPONSE" == "400" ]; then
        echo -e "${GREEN}✅ Сервер отвечает (код: $RESPONSE)${NC}"
    else
        echo -e "${RED}❌ Сервер не отвечает или ошибка (код: $RESPONSE)${NC}"
    fi
else
    echo -e "${YELLOW}⚠️  curl не установлен${NC}"
fi
echo ""

# 6. Проверка Nginx
echo "6️⃣ Проверка Nginx..."
if command -v nginx &> /dev/null; then
    if systemctl is-active --quiet nginx; then
        echo -e "${GREEN}✅ Nginx запущен${NC}"
    else
        echo -e "${RED}❌ Nginx НЕ запущен${NC}"
    fi

    # Проверка конфигурации
    if nginx -t 2>&1 | grep -q "successful"; then
        echo -e "${GREEN}✅ Конфигурация Nginx валидна${NC}"
    else
        echo -e "${RED}❌ Ошибка в конфигурации Nginx${NC}"
        nginx -t
    fi
else
    echo -e "${YELLOW}⚠️  Nginx не найден${NC}"
fi
echo ""

# 7. Поиск конфигурации WebSocket в Nginx
echo "7️⃣ Поиск конфигурации WebSocket в Nginx..."
NGINX_CONFIGS="/etc/nginx/sites-available/* /etc/nginx/conf.d/*"
WS_CONFIG_FOUND=false

for config in $NGINX_CONFIGS; do
    if [ -f "$config" ]; then
        if grep -q "location /ws/" "$config" 2>/dev/null; then
            echo -e "${GREEN}✅ Найдена конфигурация WebSocket в: $config${NC}"
            echo "   Содержимое location /ws/:"
            grep -A 10 "location /ws/" "$config"
            WS_CONFIG_FOUND=true
            break
        fi
    fi
done

if [ "$WS_CONFIG_FOUND" = false ]; then
    echo -e "${RED}❌ Конфигурация WebSocket НЕ найдена в Nginx${NC}"
    echo -e "${YELLOW}   Добавьте конфигурацию из файла nginx-websocket-config.conf${NC}"
fi
echo ""

# 8. Финальная сводка
echo "=========================================="
echo "📋 СВОДКА"
echo "=========================================="

ISSUES=0

if [ "$WS_STATUS" != "online" ]; then
    echo -e "${RED}❌ WebSocket процесс не работает${NC}"
    ((ISSUES++))
fi

if ! netstat -tlnp 2>/dev/null | grep -q ":3002" && ! lsof -i :3002 2>/dev/null; then
    echo -e "${RED}❌ Порт 3002 не слушает${NC}"
    ((ISSUES++))
fi

if [ "$WS_CONFIG_FOUND" = false ]; then
    echo -e "${RED}❌ Нет конфигурации WebSocket в Nginx${NC}"
    ((ISSUES++))
fi

if [ $ISSUES -eq 0 ]; then
    echo -e "${GREEN}✅ Все проверки пройдены!${NC}"
    echo ""
    echo "Если WebSocket все еще не работает:"
    echo "1. Проверьте консоль браузера (F12)"
    echo "2. Проверьте файрвол: iptables -L -n"
    echo "3. Проверьте SSL сертификат"
else
    echo -e "${RED}Найдено проблем: $ISSUES${NC}"
    echo ""
    echo "Рекомендации:"
    if [ "$WS_STATUS" != "online" ]; then
        echo "- Запустите: pm2 restart dps-tracker-websocket"
    fi
    if [ "$WS_CONFIG_FOUND" = false ]; then
        echo "- Добавьте конфигурацию Nginx из nginx-websocket-config.conf"
        echo "- Выполните: nginx -t && systemctl reload nginx"
    fi
fi

echo ""
echo "📖 Подробная инструкция: ДИАГНОСТИКА-ВЕБСОКЕТА.md"
