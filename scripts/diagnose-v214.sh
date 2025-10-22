#!/bin/bash

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   🔍 Полная диагностика DPS Tracker v214${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

# Конфигурация
PORT=10000
DB_NAME="dps_bd"
DB_USER="dps_bd_user"
DB_PASS="uC4rZ1tY7dTyG235S"
DOMAIN="dpstracker.ru"

# Счетчики
TOTAL_CHECKS=0
PASSED_CHECKS=0
FAILED_CHECKS=0

check_item() {
    TOTAL_CHECKS=$((TOTAL_CHECKS + 1))
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✅${NC} $2"
        PASSED_CHECKS=$((PASSED_CHECKS + 1))
    else
        echo -e "${RED}❌${NC} $2"
        FAILED_CHECKS=$((FAILED_CHECKS + 1))
    fi
}

# 1. ПРОВЕРКА СИСТЕМНЫХ КОМПОНЕНТОВ
echo -e "${CYAN}═══════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}   1️⃣  СИСТЕМНЫЕ КОМПОНЕНТЫ${NC}"
echo -e "${CYAN}═══════════════════════════════════════════════════════${NC}\n"

# Node.js
if command -v node &> /dev/null; then
    NODE_VERSION=$(node -v)
    check_item 0 "Node.js установлен: ${NODE_VERSION}"

    NODE_MAJOR=$(echo $NODE_VERSION | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_MAJOR" -ge 18 ]; then
        check_item 0 "Node.js версия >= 18 (требование выполнено)"
    else
        check_item 1 "Node.js версия >= 18 (требование НЕ выполнено)"
    fi
else
    check_item 1 "Node.js НЕ установлен"
fi

# npm
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm -v)
    check_item 0 "npm установлен: ${NPM_VERSION}"
else
    check_item 1 "npm НЕ установлен"
fi

# MySQL
if command -v mysql &> /dev/null; then
    MYSQL_VERSION=$(mysql -V | awk '{print $5}' | cut -d',' -f1)
    check_item 0 "MySQL установлен: ${MYSQL_VERSION}"
else
    check_item 1 "MySQL НЕ установлен"
fi

# PM2
if command -v pm2 &> /dev/null; then
    PM2_VERSION=$(pm2 -v)
    check_item 0 "PM2 установлен: ${PM2_VERSION}"
else
    check_item 1 "PM2 НЕ установлен"
fi

echo ""

# 2. ПРОВЕРКА БАЗЫ ДАННЫХ
echo -e "${CYAN}═══════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}   2️⃣  БАЗА ДАННЫХ MYSQL${NC}"
echo -e "${CYAN}═══════════════════════════════════════════════════════${NC}\n"

# Подключение к MySQL
if mysql -u${DB_USER} -p${DB_PASS} -e "SELECT 1" &>/dev/null; then
    check_item 0 "Подключение к MySQL успешно (пользователь: ${DB_USER})"
else
    check_item 1 "Подключение к MySQL НЕУДАЧНО"
fi

# База данных существует
if mysql -u${DB_USER} -p${DB_PASS} -e "USE ${DB_NAME}" &>/dev/null; then
    check_item 0 "База данных '${DB_NAME}' существует"

    # Подсчет таблиц
    TABLE_COUNT=$(mysql -u${DB_USER} -p${DB_PASS} ${DB_NAME} -sN -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = '${DB_NAME}';" 2>/dev/null)
    if [ "$TABLE_COUNT" -ge 11 ]; then
        check_item 0 "Таблиц в базе данных: ${TABLE_COUNT} (ожидается >= 11)"
    else
        check_item 1 "Таблиц в базе данных: ${TABLE_COUNT} (ожидается >= 11)"
    fi

    # Проверка конкретных таблиц
    TABLES=("users" "markers" "marker_confirmations" "achievements" "user_achievements" "daily_quests" "routes" "push_subscriptions" "city_stats" "notifications" "user_notification_settings")

    echo -e "\n${YELLOW}Проверка таблиц:${NC}"
    for TABLE in "${TABLES[@]}"; do
        if mysql -u${DB_USER} -p${DB_PASS} ${DB_NAME} -e "DESCRIBE ${TABLE}" &>/dev/null; then
            ROW_COUNT=$(mysql -u${DB_USER} -p${DB_PASS} ${DB_NAME} -sN -e "SELECT COUNT(*) FROM ${TABLE}" 2>/dev/null)
            check_item 0 "Таблица '${TABLE}' существует (записей: ${ROW_COUNT})"
        else
            check_item 1 "Таблица '${TABLE}' НЕ НАЙДЕНА"
        fi
    done

    # Проверка достижений
    echo ""
    ACHIEVEMENT_COUNT=$(mysql -u${DB_USER} -p${DB_PASS} ${DB_NAME} -sN -e "SELECT COUNT(*) FROM achievements" 2>/dev/null)
    if [ "$ACHIEVEMENT_COUNT" -ge 10 ]; then
        check_item 0 "Начальные достижения загружены: ${ACHIEVEMENT_COUNT}"
    else
        check_item 1 "Начальные достижения НЕ загружены (найдено: ${ACHIEVEMENT_COUNT}, ожидается >= 10)"
    fi

else
    check_item 1 "База данных '${DB_NAME}' НЕ СУЩЕСТВУЕТ"
fi

echo ""

# 3. ПРОВЕРКА ФАЙЛОВ ПРОЕКТА
echo -e "${CYAN}═══════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}   3️⃣  ФАЙЛЫ ПРОЕКТА${NC}"
echo -e "${CYAN}═══════════════════════════════════════════════════════${NC}\n"

# Проверка важных файлов
[ -f "package.json" ] && check_item 0 "package.json" || check_item 1 "package.json ОТСУТСТВУЕТ"
[ -f "next.config.js" ] && check_item 0 "next.config.js" || check_item 1 "next.config.js ОТСУТСТВУЕТ"
[ -f "ecosystem.config.js" ] && check_item 0 "ecosystem.config.js" || check_item 1 "ecosystem.config.js ОТСУТСТВУЕТ"
[ -f ".env.production" ] && check_item 0 ".env.production" || check_item 1 ".env.production ОТСУТСТВУЕТ"
[ -d "node_modules" ] && check_item 0 "node_modules/" || check_item 1 "node_modules/ ОТСУТСТВУЕТ"
[ -d ".next" ] && check_item 0 ".next/ (production build)" || check_item 1 ".next/ ОТСУТСТВУЕТ (требуется сборка)"
[ -d "prisma" ] && check_item 0 "prisma/" || check_item 1 "prisma/ ОТСУТСТВУЕТ"
[ -f "prisma/schema.prisma" ] && check_item 0 "prisma/schema.prisma" || check_item 1 "prisma/schema.prisma ОТСУТСТВУЕТ"

# Проверка src структуры
[ -d "src/app" ] && check_item 0 "src/app/" || check_item 1 "src/app/ ОТСУТСТВУЕТ"
[ -d "src/components" ] && check_item 0 "src/components/" || check_item 1 "src/components/ ОТСУТСТВУЕТ"
[ -d "src/lib" ] && check_item 0 "src/lib/" || check_item 1 "src/lib/ ОТСУТСТВУЕТ"

echo ""

# 4. ПРОВЕРКА ПРОЦЕССОВ
echo -e "${CYAN}═══════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}   4️⃣  ПРОЦЕССЫ И ПОРТЫ${NC}"
echo -e "${CYAN}═══════════════════════════════════════════════════════${NC}\n"

# PM2 процессы
PM2_RUNNING=$(pm2 list | grep -c "online" || echo "0")
if [ "$PM2_RUNNING" -gt 0 ]; then
    check_item 0 "PM2 процессов запущено: ${PM2_RUNNING}"
    echo -e "${YELLOW}PM2 процессы:${NC}"
    pm2 list
else
    check_item 1 "PM2 процессы НЕ ЗАПУЩЕНЫ"
fi

echo ""

# Проверка портов
PORT_PROCESS=$(sudo lsof -ti:${PORT} 2>/dev/null)
if [ ! -z "$PORT_PROCESS" ]; then
    check_item 0 "Порт ${PORT} занят процессом (PID: ${PORT_PROCESS})"
else
    check_item 1 "Порт ${PORT} свободен (приложение не запущено?)"
fi

echo ""

# 5. ПРОВЕРКА ОКРУЖЕНИЯ
echo -e "${CYAN}═══════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}   5️⃣  ПЕРЕМЕННЫЕ ОКРУЖЕНИЯ${NC}"
echo -e "${CYAN}═══════════════════════════════════════════════════════${NC}\n"

if [ -f ".env.production" ]; then
    # Проверка DATABASE_URL
    if grep -q "DATABASE_URL" .env.production; then
        DB_URL=$(grep "DATABASE_URL" .env.production | cut -d'=' -f2 | tr -d '"')
        if [[ $DB_URL == *"mysql://"* ]] && [[ $DB_URL == *"${DB_NAME}"* ]]; then
            check_item 0 "DATABASE_URL настроен правильно (MySQL)"
        else
            check_item 1 "DATABASE_URL настроен неправильно"
        fi
    else
        check_item 1 "DATABASE_URL отсутствует в .env.production"
    fi

    # Проверка TELEGRAM_BOT_TOKEN
    if grep -q "TELEGRAM_BOT_TOKEN" .env.production; then
        check_item 0 "TELEGRAM_BOT_TOKEN присутствует"
    else
        check_item 1 "TELEGRAM_BOT_TOKEN отсутствует"
    fi

    # Проверка TELEGRAM_WEBHOOK_URL
    if grep -q "TELEGRAM_WEBHOOK_URL" .env.production; then
        WEBHOOK=$(grep "TELEGRAM_WEBHOOK_URL" .env.production | cut -d'=' -f2 | tr -d '"')
        if [[ $WEBHOOK == *"${DOMAIN}"* ]]; then
            check_item 0 "TELEGRAM_WEBHOOK_URL настроен правильно (${DOMAIN})"
        else
            check_item 1 "TELEGRAM_WEBHOOK_URL настроен неправильно"
        fi
    else
        check_item 1 "TELEGRAM_WEBHOOK_URL отсутствует"
    fi

    # Проверка NODE_ENV
    if grep -q "NODE_ENV=production" .env.production; then
        check_item 0 "NODE_ENV=production"
    else
        check_item 1 "NODE_ENV != production"
    fi

else
    check_item 1 ".env.production файл отсутствует"
fi

echo ""

# 6. ПРОВЕРКА ДОСТУПНОСТИ
echo -e "${CYAN}═══════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}   6️⃣  ДОСТУПНОСТЬ СЕРВИСОВ${NC}"
echo -e "${CYAN}═══════════════════════════════════════════════════════${NC}\n"

# Проверка локального сервера
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:${PORT} 2>/dev/null || echo "000")
if [ "$HTTP_CODE" == "200" ] || [ "$HTTP_CODE" == "304" ]; then
    check_item 0 "Локальный сервер доступен (HTTP ${HTTP_CODE})"
else
    check_item 1 "Локальный сервер НЕ доступен (HTTP ${HTTP_CODE})"
fi

# Проверка health endpoint
HEALTH_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:${PORT}/api/health 2>/dev/null || echo "000")
if [ "$HEALTH_CODE" == "200" ]; then
    HEALTH_RESPONSE=$(curl -s http://localhost:${PORT}/api/health 2>/dev/null)
    check_item 0 "Health endpoint работает (HTTP 200)"
    echo -e "${YELLOW}Ответ:${NC} ${HEALTH_RESPONSE}"
else
    check_item 1 "Health endpoint НЕ работает (HTTP ${HEALTH_CODE})"
fi

echo ""

# Проверка домена (если доступен)
DOMAIN_CODE=$(curl -s -o /dev/null -w "%{http_code}" https://${DOMAIN} 2>/dev/null || echo "000")
if [ "$DOMAIN_CODE" == "200" ] || [ "$DOMAIN_CODE" == "304" ]; then
    check_item 0 "Домен ${DOMAIN} доступен (HTTPS ${DOMAIN_CODE})"
else
    check_item 1 "Домен ${DOMAIN} НЕ доступен (HTTPS ${DOMAIN_CODE})"
fi

echo ""

# 7. ПРОВЕРКА TELEGRAM BOT
echo -e "${CYAN}═══════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}   7️⃣  TELEGRAM BOT${NC}"
echo -e "${CYAN}═══════════════════════════════════════════════════════${NC}\n"

if [ -f ".env.production" ]; then
    BOT_TOKEN=$(grep "TELEGRAM_BOT_TOKEN" .env.production | cut -d'=' -f2 | tr -d '"')

    if [ ! -z "$BOT_TOKEN" ]; then
        # Проверка бота
        BOT_INFO=$(curl -s "https://api.telegram.org/bot${BOT_TOKEN}/getMe" 2>/dev/null)
        if echo "$BOT_INFO" | grep -q '"ok":true'; then
            BOT_USERNAME=$(echo "$BOT_INFO" | grep -o '"username":"[^"]*"' | cut -d'"' -f4)
            check_item 0 "Telegram бот доступен (@${BOT_USERNAME})"
        else
            check_item 1 "Telegram бот НЕ доступен (неверный токен?)"
        fi

        # Проверка webhook
        WEBHOOK_INFO=$(curl -s "https://api.telegram.org/bot${BOT_TOKEN}/getWebhookInfo" 2>/dev/null)
        WEBHOOK_URL=$(echo "$WEBHOOK_INFO" | grep -o '"url":"[^"]*"' | cut -d'"' -f4)

        if [ ! -z "$WEBHOOK_URL" ]; then
            if [[ $WEBHOOK_URL == *"${DOMAIN}"* ]]; then
                check_item 0 "Webhook настроен правильно"
                echo -e "${YELLOW}URL:${NC} ${WEBHOOK_URL}"
            else
                check_item 1 "Webhook настроен на неправильный домен"
                echo -e "${YELLOW}URL:${NC} ${WEBHOOK_URL}"
            fi
        else
            check_item 1 "Webhook НЕ настроен"
        fi
    else
        check_item 1 "TELEGRAM_BOT_TOKEN пустой"
    fi
fi

echo ""

# 8. ИТОГОВАЯ СТАТИСТИКА
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   📊 ИТОГОВАЯ СТАТИСТИКА${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

SUCCESS_RATE=$(awk "BEGIN {printf \"%.1f\", ($PASSED_CHECKS/$TOTAL_CHECKS)*100}")

echo -e "Всего проверок:      ${TOTAL_CHECKS}"
echo -e "${GREEN}Успешно:             ${PASSED_CHECKS}${NC}"
echo -e "${RED}Провалено:           ${FAILED_CHECKS}${NC}"
echo -e "Успешность:          ${SUCCESS_RATE}%"

echo ""

if [ "$FAILED_CHECKS" -eq 0 ]; then
    echo -e "${GREEN}╔═══════════════════════════════════════════════════════╗${NC}"
    echo -e "${GREEN}║                                                       ║${NC}"
    echo -e "${GREEN}║        ✅ ВСЕ ПРОВЕРКИ ПРОЙДЕНЫ УСПЕШНО! ✅         ║${NC}"
    echo -e "${GREEN}║                                                       ║${NC}"
    echo -e "${GREEN}║     Приложение готово к работе на 100%!              ║${NC}"
    echo -e "${GREEN}║                                                       ║${NC}"
    echo -e "${GREEN}╚═══════════════════════════════════════════════════════╝${NC}"
elif [ "$FAILED_CHECKS" -le 3 ]; then
    echo -e "${YELLOW}╔═══════════════════════════════════════════════════════╗${NC}"
    echo -e "${YELLOW}║                                                       ║${NC}"
    echo -e "${YELLOW}║     ⚠️  ОБНАРУЖЕНЫ НЕЗНАЧИТЕЛЬНЫЕ ПРОБЛЕМЫ ⚠️       ║${NC}"
    echo -e "${YELLOW}║                                                       ║${NC}"
    echo -e "${YELLOW}║  Приложение работает, но требуется внимание          ║${NC}"
    echo -e "${YELLOW}║                                                       ║${NC}"
    echo -e "${YELLOW}╚═══════════════════════════════════════════════════════╝${NC}"
else
    echo -e "${RED}╔═══════════════════════════════════════════════════════╗${NC}"
    echo -e "${RED}║                                                       ║${NC}"
    echo -e "${RED}║        ❌ ОБНАРУЖЕНЫ КРИТИЧЕСКИЕ ОШИБКИ! ❌          ║${NC}"
    echo -e "${RED}║                                                       ║${NC}"
    echo -e "${RED}║   Требуется немедленное исправление проблем           ║${NC}"
    echo -e "${RED}║                                                       ║${NC}"
    echo -e "${RED}╚═══════════════════════════════════════════════════════╝${NC}"
fi

echo ""

# Рекомендации
echo -e "${YELLOW}💡 РЕКОМЕНДАЦИИ:${NC}"
echo ""

if [ "$PM2_RUNNING" -eq 0 ]; then
    echo -e "  1. Запустить приложение:"
    echo -e "     ${CYAN}pm2 start ecosystem.config.js --env production${NC}"
    echo ""
fi

if [ ! -d ".next" ]; then
    echo -e "  2. Создать production build:"
    echo -e "     ${CYAN}npm run build${NC}"
    echo ""
fi

echo -e "  3. Просмотр логов:"
echo -e "     ${CYAN}pm2 logs${NC}"
echo ""

echo -e "  4. Проверка базы данных:"
echo -e "     ${CYAN}npm run db:studio${NC}"
echo ""

echo -e "  5. Перезапуск приложения:"
echo -e "     ${CYAN}pm2 restart all${NC}"
echo ""

echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"
