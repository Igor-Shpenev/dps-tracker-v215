#!/bin/bash

# Цвета для вывода
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   🗄️  Настройка MySQL для DPS Tracker${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

# Проверка MySQL
echo -e "${YELLOW}⏳ Проверка MySQL...${NC}"
if ! command -v mysql &> /dev/null; then
    echo -e "${RED}❌ MySQL не установлен!${NC}"
    echo -e "${YELLOW}Установите MySQL и запустите скрипт снова.${NC}"
    exit 1
fi

if ! systemctl is-active --quiet mysql; then
    echo -e "${RED}❌ MySQL не запущен!${NC}"
    echo -e "${YELLOW}Запускаю MySQL...${NC}"
    sudo systemctl start mysql
    sleep 2
fi

echo -e "${GREEN}✅ MySQL работает${NC}\n"

# Проверка подключения к базе данных
echo -e "${YELLOW}⏳ Проверка подключения к базе данных...${NC}"
if mysql -u dps_bd_user -puC4rZ1tY7dTyG235S -e "USE dps_bd" 2>/dev/null; then
    echo -e "${GREEN}✅ База данных существует и доступна${NC}\n"
else
    echo -e "${RED}❌ Не удается подключиться к базе данных${NC}"
    echo -e "${YELLOW}💡 Создайте базу данных вручную:${NC}"
    echo -e "   sudo mysql -u root -p"
    echo -e "   CREATE DATABASE dps_bd CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
    echo -e "   CREATE USER 'dps_bd_user'@'localhost' IDENTIFIED BY 'uC4rZ1tY7dTyG235S';"
    echo -e "   GRANT ALL PRIVILEGES ON dps_bd.* TO 'dps_bd_user'@'localhost';"
    echo -e "   FLUSH PRIVILEGES;"
    echo -e "   EXIT;\n"
    exit 1
fi

# Установка зависимостей
echo -e "${YELLOW}⏳ Проверка зависимостей Node.js...${NC}"
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}📦 Установка зависимостей...${NC}"
    npm install
else
    echo -e "${GREEN}✅ Зависимости уже установлены${NC}"
fi

# Генерация Prisma Client
echo -e "\n${YELLOW}⏳ Генерация Prisma Client...${NC}"
npx prisma generate

# Применение миграций
echo -e "\n${YELLOW}⏳ Применение миграций базы данных...${NC}"
npx prisma migrate deploy

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Миграции применены успешно${NC}\n"
else
    echo -e "${RED}❌ Ошибка применения миграций${NC}"
    echo -e "${YELLOW}Попробуйте создать новую миграцию:${NC}"
    echo -e "   npx prisma migrate dev --name init_mysql\n"
    exit 1
fi

# Инициализация начальных данных
echo -e "${YELLOW}⏳ Инициализация начальных данных...${NC}"
node scripts/init-mysql-db.js

if [ $? -eq 0 ]; then
    echo -e "\n${GREEN}✅ База данных успешно настроена!${NC}\n"
else
    echo -e "\n${YELLOW}⚠️  Проверьте вывод выше на наличие ошибок${NC}\n"
fi

# Проверка таблиц
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   📊 Проверка таблиц${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

mysql -u dps_bd_user -puC4rZ1tY7dTyG235S dps_bd -e "SHOW TABLES;" 2>/dev/null

echo -e "\n${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   ✨ Готово! Следующие шаги:${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

echo -e "${GREEN}1.${NC} Запустите приложение:"
echo -e "   ${YELLOW}npm run dev${NC}\n"

echo -e "${GREEN}2.${NC} Или запустите с WebSocket сервером:"
echo -e "   ${YELLOW}npm run dev:all${NC}\n"

echo -e "${GREEN}3.${NC} Откройте Prisma Studio для управления данными:"
echo -e "   ${YELLOW}npm run db:studio${NC}\n"

echo -e "${GREEN}4.${NC} Откройте в браузере:"
echo -e "   ${YELLOW}http://localhost:3000${NC}\n"

echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

echo -e "${YELLOW}📚 Полная документация: MYSQL-SETUP.md${NC}\n"
