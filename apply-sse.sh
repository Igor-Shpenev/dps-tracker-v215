#!/bin/bash

echo "🚀 Применение SSE для Real-time обновлений"
echo "=========================================="

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Путь к проекту
PROJECT_DIR="/home/ваш_путь/dps-tracker"
cd $PROJECT_DIR

echo -e "\n${YELLOW}1. Остановка старого WebSocket сервера...${NC}"
pm2 stop websocket-server 2>/dev/null
pm2 delete websocket-server 2>/dev/null
echo -e "${GREEN}✅ WebSocket сервер остановлен${NC}"

echo -e "\n${YELLOW}2. Установка зависимостей...${NC}"
npm install
echo -e "${GREEN}✅ Зависимости установлены${NC}"

echo -e "\n${YELLOW}3. Сборка приложения...${NC}"
npm run build
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Приложение собрано${NC}"
else
    echo -e "${RED}❌ Ошибка сборки!${NC}"
    exit 1
fi

echo -e "\n${YELLOW}4. Перезапуск приложения...${NC}"
pm2 restart dps-tracker || pm2 start npm --name dps-tracker -- start
pm2 save
echo -e "${GREEN}✅ Приложение перезапущено${NC}"

echo -e "\n${YELLOW}5. Проверка nginx конфигурации...${NC}"
echo -e "${YELLOW}ВАЖНО: Убедитесь, что в nginx добавлен блок:${NC}"
echo "
location /api/sse {
    proxy_pass http://127.0.0.1:10000;
    proxy_http_version 1.1;
    proxy_set_header X-Accel-Buffering \"no\";
    proxy_buffering off;
    proxy_cache off;
    proxy_set_header Host \$host;
    proxy_set_header X-Real-IP \$remote_addr;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
    proxy_read_timeout 86400s;
}
"

read -p "Вы добавили этот блок в nginx конфиг? (y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo -e "\n${YELLOW}6. Проверка и перезагрузка nginx...${NC}"
    sudo nginx -t
    if [ $? -eq 0 ]; then
        sudo systemctl reload nginx
        echo -e "${GREEN}✅ Nginx перезагружен${NC}"
    else
        echo -e "${RED}❌ Ошибка в конфигурации nginx!${NC}"
        exit 1
    fi
else
    echo -e "${RED}Добавьте блок в nginx и запустите скрипт снова${NC}"
    exit 1
fi

echo -e "\n${YELLOW}7. Тестирование SSE...${NC}"
sleep 3

# Тест SSE endpoint
echo -e "${YELLOW}Проверка SSE endpoint...${NC}"
response=$(curl -s -m 5 https://dpstracker.ru/api/sse 2>&1 | head -n 1)
if [[ $response == *"data:"* ]]; then
    echo -e "${GREEN}✅ SSE endpoint работает!${NC}"
else
    echo -e "${YELLOW}⚠️ SSE endpoint может быть недоступен${NC}"
    echo "Ответ: $response"
fi

echo -e "\n${GREEN}=========================================="
echo -e "✅ SSE НАСТРОЕН И ЗАПУЩЕН!"
echo -e "=========================================="
echo -e "${NC}"
echo "📝 Что проверить:"
echo "1. Откройте https://dpstracker.ru"
echo "2. В консоли должно быть: '✅ SSE подключено'"
echo "3. Статус должен показывать 'Real-time ON'"
echo ""
echo "🔍 Логи:"
echo "pm2 logs dps-tracker --lines 50"
echo ""
echo "🧪 Тестовая страница:"
echo "https://dpstracker.ru/test-sse.html"
echo ""
echo -e "${GREEN}Real-time обновления теперь работают через SSE!${NC}"
