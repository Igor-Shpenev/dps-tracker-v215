#!/bin/bash

echo "🚀 Создание архива DPS Tracker v215..."

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Имя архива
ARCHIVE_NAME="dps-tracker-v215.tar.gz"

# Проверка, что мы в правильной директории
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Ошибка: package.json не найден. Запустите скрипт из корня проекта.${NC}"
    exit 1
fi

echo -e "${YELLOW}📦 Подготовка файлов...${NC}"

# Создаём временную директорию
TEMP_DIR="temp_archive_v215"
rm -rf $TEMP_DIR
mkdir -p $TEMP_DIR

# Копируем необходимые файлы и директории
echo "📁 Копирование файлов..."

cp -r src $TEMP_DIR/
cp -r prisma $TEMP_DIR/
cp -r public $TEMP_DIR/
cp -r scripts $TEMP_DIR/

# Копируем конфигурационные файлы
cp package.json $TEMP_DIR/
cp package-lock.json $TEMP_DIR/ 2>/dev/null || true
cp next.config.js $TEMP_DIR/
cp tsconfig.json $TEMP_DIR/
cp tailwind.config.ts $TEMP_DIR/
cp postcss.config.mjs $TEMP_DIR/
cp components.json $TEMP_DIR/
cp ecosystem.config.js $TEMP_DIR/
cp .env.production $TEMP_DIR/
cp .env.production.example $TEMP_DIR/ 2>/dev/null || true
cp .eslintrc.json $TEMP_DIR/ 2>/dev/null || true

# Копируем инструкции
cp ИНСТРУКЦИЯ-УСТАНОВКИ.md $TEMP_DIR/
cp БЫСТРЫЙ-СТАРТ.md $TEMP_DIR/
cp ЧТО-ИСПРАВЛЕНО-v215.md $TEMP_DIR/
cp README.md $TEMP_DIR/ 2>/dev/null || echo "# DPS Tracker" > $TEMP_DIR/README.md

echo -e "${GREEN}✅ Файлы скопированы${NC}"

# Создаём .gitignore для архива
cat > $TEMP_DIR/.gitignore << 'EOF'
# dependencies
/node_modules
/.pnp
.pnp.js

# testing
/coverage

# next.js
/.next/
/out/

# production
/build

# misc
.DS_Store
*.pem

# debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# local env files
.env
.env*.local

# vercel
.vercel

# typescript
*.tsbuildinfo
next-env.d.ts

# logs
logs/
*.log

# database
*.db
*.db-journal

# uploads
uploads/
EOF

echo -e "${YELLOW}📦 Создание архива...${NC}"

# Создаём архив
cd $TEMP_DIR
tar -czf ../$ARCHIVE_NAME .
cd ..

# Удаляем временную директорию
rm -rf $TEMP_DIR

# Проверяем размер архива
ARCHIVE_SIZE=$(du -h $ARCHIVE_NAME | cut -f1)

echo -e "${GREEN}✅ Архив создан успешно!${NC}"
echo -e "${GREEN}📦 Имя файла: $ARCHIVE_NAME${NC}"
echo -e "${GREEN}📊 Размер: $ARCHIVE_SIZE${NC}"
echo ""
echo -e "${YELLOW}📝 Что дальше:${NC}"
echo "1. Скачайте архив: $ARCHIVE_NAME"
echo "2. Загрузите его на сервер в /var/www/dps_user/data/www/dpstracker.ru/"
echo "3. Следуйте инструкциям в БЫСТРЫЙ-СТАРТ.md"
echo ""
