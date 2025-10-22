#!/bin/bash

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   🚀 DPS Tracker v214 - Автоматическое развертывание${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

# Конфигурация
PROJECT_DIR="/var/www/dps_user/data/www/dpstracker.ru"
PORT=10000
DB_NAME="dps_bd"
DB_USER="dps_bd_user"
DB_PASS="uC4rZ1tY7dTyG235S"
DOMAIN="dpstracker.ru"
BOT_TOKEN="8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY"

echo -e "${YELLOW}📋 Конфигурация:${NC}"
echo -e "  Путь: ${PROJECT_DIR}"
echo -e "  Порт: ${PORT}"
echo -e "  База данных: ${DB_NAME}"
echo -e "  Домен: ${DOMAIN}\n"

# Проверка прав пользователя
if [ "$EUID" -eq 0 ]; then
   echo -e "${RED}❌ ОШИБКА: Скрипт не должен запускаться от root!${NC}"
   echo -e "${YELLOW}💡 Запустите: sudo -u dps_user bash v214-deploy.sh${NC}\n"
   exit 1
fi

echo -e "${GREEN}✅ Запуск от пользователя: $(whoami)${NC}\n"

# ШАГ 1: Остановка процессов на порту 10000
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   📍 ШАГ 1/8: Остановка процессов на порту ${PORT}${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

echo -e "${YELLOW}⏳ Поиск процессов на порту ${PORT}...${NC}"
PIDS=$(sudo lsof -ti:${PORT} 2>/dev/null)

if [ ! -z "$PIDS" ]; then
    echo -e "${YELLOW}Найдены процессы: ${PIDS}${NC}"
    echo -e "${YELLOW}⏳ Остановка PM2 процессов...${NC}"
    pm2 stop all 2>/dev/null || true
    pm2 delete all 2>/dev/null || true
    sleep 2

    # Убить оставшиеся процессы
    PIDS=$(sudo lsof -ti:${PORT} 2>/dev/null)
    if [ ! -z "$PIDS" ]; then
        echo -e "${YELLOW}⏳ Принудительная остановка процессов...${NC}"
        sudo kill -9 $PIDS 2>/dev/null || true
        sleep 1
    fi

    echo -e "${GREEN}✅ Порт ${PORT} освобожден${NC}"
else
    echo -e "${GREEN}✅ Порт ${PORT} свободен${NC}"
fi

# Проверка
PIDS=$(sudo lsof -ti:${PORT} 2>/dev/null)
if [ ! -z "$PIDS" ]; then
    echo -e "${RED}❌ ОШИБКА: Не удалось освободить порт ${PORT}${NC}"
    exit 1
fi

echo ""

# ШАГ 2: Резервное копирование (если существует)
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   📍 ШАГ 2/8: Резервное копирование${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

if [ -d "${PROJECT_DIR}" ]; then
    BACKUP_DIR="${PROJECT_DIR}_backup_$(date +%Y%m%d_%H%M%S)"
    echo -e "${YELLOW}⏳ Создание резервной копии: ${BACKUP_DIR}${NC}"
    sudo cp -r "${PROJECT_DIR}" "${BACKUP_DIR}"
    echo -e "${GREEN}✅ Резервная копия создана${NC}"
else
    echo -e "${YELLOW}⚠️  Папка не существует, создаем новую${NC}"
    sudo mkdir -p "${PROJECT_DIR}"
    sudo chown -R dps_user:dps_user "${PROJECT_DIR}"
fi

echo ""

# ШАГ 3: Установка зависимостей системы
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   📍 ШАГ 3/8: Проверка системных зависимостей${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

# Проверка Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js не установлен!${NC}"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}❌ Требуется Node.js 18+, установлено: $(node -v)${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Node.js: $(node -v)${NC}"

# Проверка npm
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm не установлен!${NC}"
    exit 1
fi

echo -e "${GREEN}✅ npm: $(npm -v)${NC}"

# Проверка MySQL
if ! command -v mysql &> /dev/null; then
    echo -e "${RED}❌ MySQL не установлен!${NC}"
    exit 1
fi

echo -e "${GREEN}✅ MySQL установлен${NC}"

# Проверка PM2
if ! command -v pm2 &> /dev/null; then
    echo -e "${YELLOW}⚠️  PM2 не установлен, устанавливаем...${NC}"
    sudo npm install -g pm2
fi

echo -e "${GREEN}✅ PM2: $(pm2 -v)${NC}\n"

# ШАГ 4: Копирование файлов
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   📍 ШАГ 4/8: Копирование файлов${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

echo -e "${YELLOW}⏳ Копирование файлов проекта...${NC}"
sudo cp -r ./* "${PROJECT_DIR}/" 2>/dev/null || true
sudo cp -r ./.next "${PROJECT_DIR}/" 2>/dev/null || true
sudo chown -R dps_user:dps_user "${PROJECT_DIR}"
echo -e "${GREEN}✅ Файлы скопированы${NC}\n"

# Переход в директорию проекта
cd "${PROJECT_DIR}" || exit 1

# ШАГ 5: Настройка MySQL базы данных
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   📍 ШАГ 5/8: Настройка MySQL базы данных${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

# Проверка подключения к MySQL
echo -e "${YELLOW}⏳ Проверка подключения к MySQL...${NC}"
if mysql -u${DB_USER} -p${DB_PASS} -e "USE ${DB_NAME}" 2>/dev/null; then
    echo -e "${GREEN}✅ База данных ${DB_NAME} существует и доступна${NC}"
else
    echo -e "${YELLOW}⚠️  База данных не найдена, создаем...${NC}"
    mysql -uroot -p <<EOF
CREATE DATABASE IF NOT EXISTS ${DB_NAME} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '${DB_USER}'@'localhost' IDENTIFIED BY '${DB_PASS}';
GRANT ALL PRIVILEGES ON ${DB_NAME}.* TO '${DB_USER}'@'localhost';
FLUSH PRIVILEGES;
EOF

    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ База данных создана${NC}"
    else
        echo -e "${RED}❌ ОШИБКА создания базы данных${NC}"
        exit 1
    fi
fi

echo ""

# ШАГ 6: Установка npm зависимостей
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   📍 ШАГ 6/8: Установка зависимостей${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

echo -e "${YELLOW}⏳ Очистка старых зависимостей...${NC}"
rm -rf node_modules package-lock.json 2>/dev/null || true

echo -e "${YELLOW}⏳ Установка production зависимостей...${NC}"
npm install --production --legacy-peer-deps

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Зависимости установлены${NC}"
else
    echo -e "${RED}❌ ОШИБКА установки зависимостей${NC}"
    exit 1
fi

echo ""

# ШАГ 7: Настройка базы данных Prisma
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   📍 ШАГ 7/8: Инициализация базы данных${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

echo -e "${YELLOW}⏳ Генерация Prisma Client...${NC}"
npx prisma generate

echo -e "${YELLOW}⏳ Применение миграций...${NC}"
npx prisma migrate deploy

echo -e "${YELLOW}⏳ Инициализация начальных данных...${NC}"
node scripts/init-mysql-db.js

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ База данных инициализирована${NC}"
else
    echo -e "${YELLOW}⚠️  Возможны проблемы с инициализацией${NC}"
fi

echo ""

# ШАГ 8: Настройка Telegram Webhook
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   📍 ШАГ 8/8: Настройка Telegram Webhook${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

echo -e "${YELLOW}⏳ Установка webhook...${NC}"

# Создание скрипта установки webhook
cat > /tmp/setup-webhook.sh <<'WEBHOOK_SCRIPT'
#!/bin/bash
BOT_TOKEN="8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY"
WEBHOOK_URL="https://dpstracker.ru/api/telegram-auth"

# Установка webhook
RESPONSE=$(curl -s -X POST "https://api.telegram.org/bot${BOT_TOKEN}/setWebhook" \
  -H "Content-Type: application/json" \
  -d "{\"url\": \"${WEBHOOK_URL}\"}")

if echo "$RESPONSE" | grep -q '"ok":true'; then
    echo "✅ Webhook установлен успешно"
else
    echo "❌ Ошибка установки webhook: $RESPONSE"
fi

# Проверка webhook
WEBHOOK_INFO=$(curl -s "https://api.telegram.org/bot${BOT_TOKEN}/getWebhookInfo")
echo "📋 Информация о webhook:"
echo "$WEBHOOK_INFO" | python3 -m json.tool 2>/dev/null || echo "$WEBHOOK_INFO"
WEBHOOK_SCRIPT

chmod +x /tmp/setup-webhook.sh
bash /tmp/setup-webhook.sh

echo ""

# Запуск PM2
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   🚀 Запуск приложения${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

echo -e "${YELLOW}⏳ Запуск через PM2...${NC}"
pm2 start ecosystem.config.js --env production

sleep 3

# Проверка статуса
pm2 status

echo ""
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   ✅ Развертывание завершено!${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

echo -e "${GREEN}📊 Статус приложения:${NC}"
echo -e "  URL: https://${DOMAIN}"
echo -e "  Порт: ${PORT}"
echo -e "  База данных: ${DB_NAME}"
echo -e ""
echo -e "${GREEN}🔧 Полезные команды:${NC}"
echo -e "  pm2 logs       - Просмотр логов"
echo -e "  pm2 restart all - Перезапуск"
echo -e "  pm2 stop all    - Остановка"
echo -e "  npm run db:studio - Открыть Prisma Studio"
echo -e ""

# Запуск диагностики
echo -e "${YELLOW}⏳ Запуск диагностики...${NC}"
echo ""
bash scripts/diagnose-v214.sh

echo -e "${GREEN}✅ Готово!${NC}\n"
