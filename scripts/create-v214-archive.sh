#!/bin/bash

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   📦 Создание DPS Tracker v214 Deployment Package${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

# Переменные
ARCHIVE_NAME="dps-tracker-v214.zip"
TEMP_DIR="deploy-v214"

# Очистка старых файлов
echo -e "${YELLOW}⏳ Очистка старых файлов...${NC}"
rm -rf "${TEMP_DIR}" 2>/dev/null || true
rm -f "${ARCHIVE_NAME}" 2>/dev/null || true

# Создание временной директории
mkdir -p "${TEMP_DIR}"

echo -e "${GREEN}✅ Очистка завершена${NC}\n"

# ШАГ 1: Production Build
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   📍 ШАГ 1/5: Production Build${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

echo -e "${YELLOW}⏳ Создание production сборки...${NC}"

# Установка зависимостей если нужно
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}⏳ Установка зависимостей...${NC}"
    npm install --legacy-peer-deps
fi

# Сборка
npm run build

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Production build создан${NC}"
else
    echo -e "${RED}❌ ОШИБКА при создании build${NC}"
    exit 1
fi

echo ""

# ШАГ 2: Копирование файлов
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   📍 ШАГ 2/5: Копирование файлов${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

echo -e "${YELLOW}⏳ Копирование основных файлов...${NC}"

# Директории для копирования
cp -r .next "${TEMP_DIR}/"
cp -r src "${TEMP_DIR}/"
cp -r public "${TEMP_DIR}/"
cp -r prisma "${TEMP_DIR}/"
cp -r scripts "${TEMP_DIR}/"
cp -r server "${TEMP_DIR}/"

# Конфигурационные файлы
cp package.json "${TEMP_DIR}/"
cp package-lock.json "${TEMP_DIR}/" 2>/dev/null || true
cp next.config.js "${TEMP_DIR}/"
cp ecosystem.config.js "${TEMP_DIR}/"
cp tsconfig.json "${TEMP_DIR}/"
cp tailwind.config.ts "${TEMP_DIR}/"
cp postcss.config.mjs "${TEMP_DIR}/"
cp components.json "${TEMP_DIR}/"
cp .env.production "${TEMP_DIR}/"

echo -e "${GREEN}✅ Файлы скопированы${NC}\n"

# ШАГ 3: Создание deployment скриптов
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   📍 ШАГ 3/5: Создание deployment скриптов${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

# Главный install.sh
cat > "${TEMP_DIR}/install.sh" <<'INSTALL_SCRIPT'
#!/bin/bash

echo "🚀 Запуск развертывания DPS Tracker v214..."
echo ""

# Проверка прав
if [ "$EUID" -eq 0 ]; then
   echo "❌ ОШИБКА: Не запускайте от root!"
   echo "💡 Используйте: sudo -u dps_user bash install.sh"
   exit 1
fi

# Запуск главного скрипта
bash scripts/v214-deploy.sh
INSTALL_SCRIPT

# Quick install для быстрой установки
cat > "${TEMP_DIR}/quick-install.sh" <<'QUICK_SCRIPT'
#!/bin/bash

PROJECT_DIR="/var/www/dps_user/data/www/dpstracker.ru"

echo "⚡ Быстрая установка DPS Tracker v214"
echo ""

# Остановка процессов
echo "⏳ Остановка процессов..."
pm2 stop all 2>/dev/null || true
pm2 delete all 2>/dev/null || true

# Копирование файлов
echo "⏳ Копирование файлов..."
sudo cp -r ./* "${PROJECT_DIR}/"
sudo cp -r ./.next "${PROJECT_DIR}/"
sudo chown -R dps_user:dps_user "${PROJECT_DIR}"

# Переход в директорию
cd "${PROJECT_DIR}" || exit 1

# Установка зависимостей
echo "⏳ Установка зависимостей..."
npm install --production --legacy-peer-deps

# База данных
echo "⏳ Настройка базы данных..."
npx prisma generate
npx prisma migrate deploy
node scripts/init-mysql-db.js

# Запуск
echo "⏳ Запуск приложения..."
pm2 start ecosystem.config.js --env production

echo ""
echo "✅ Готово! Проверьте: https://dpstracker.ru"
QUICK_SCRIPT

# Скрипт диагностики
cp scripts/diagnose-v214.sh "${TEMP_DIR}/diagnose.sh"

# Скрипт исправления импортов
cat > "${TEMP_DIR}/scripts/fix-imports-v214.js" <<'FIX_IMPORTS'
const fs = require('fs');
const path = require('path');

console.log('🔧 Исправление импортов: @/ → относительные пути\n');

const srcDir = path.join(__dirname, '..', 'src');

function fixImports(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');

    // Замена @/components → ../components или ../../components
    const fixed = content
        .replace(/from ['"]@\/components\//g, (match) => {
            const depth = filePath.split('/').length - srcDir.split('/').length - 1;
            const prefix = '../'.repeat(depth);
            return `from '${prefix}components/`;
        })
        .replace(/from ['"]@\/lib\//g, (match) => {
            const depth = filePath.split('/').length - srcDir.split('/').length - 1;
            const prefix = '../'.repeat(depth);
            return `from '${prefix}lib/`;
        })
        .replace(/from ['"]@\/hooks\//g, (match) => {
            const depth = filePath.split('/').length - srcDir.split('/').length - 1;
            const prefix = '../'.repeat(depth);
            return `from '${prefix}hooks/`;
        });

    if (content !== fixed) {
        fs.writeFileSync(filePath, fixed);
        console.log(`✅ ${filePath}`);
        return 1;
    }
    return 0;
}

function walkDir(dir) {
    let count = 0;
    const files = fs.readdirSync(dir);

    for (const file of files) {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);

        if (stat.isDirectory() && !file.startsWith('.') && file !== 'node_modules') {
            count += walkDir(filePath);
        } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
            count += fixImports(filePath);
        }
    }

    return count;
}

const fixed = walkDir(srcDir);
console.log(`\n✅ Исправлено файлов: ${fixed}`);
FIX_IMPORTS

# Делаем скрипты исполняемыми
chmod +x "${TEMP_DIR}/install.sh"
chmod +x "${TEMP_DIR}/quick-install.sh"
chmod +x "${TEMP_DIR}/diagnose.sh"
chmod +x "${TEMP_DIR}/scripts/v214-deploy.sh"
chmod +x "${TEMP_DIR}/scripts/diagnose-v214.sh"

echo -e "${GREEN}✅ Deployment скрипты созданы${NC}\n"

# ШАГ 4: Создание README
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   📍 ШАГ 4/5: Создание документации${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

cat > "${TEMP_DIR}/README-DEPLOY-v214.md" <<'README'
# 🚀 DPS Tracker v214 - Инструкция по развертыванию

## 📋 Информация о версии

- **Версия**: v214
- **База данных**: MySQL
- **Домен**: dpstracker.ru
- **Порт**: 10000
- **Путь**: /var/www/dps_user/data/www/dpstracker.ru

## 📦 Что включено

✅ Production build (.next папка)
✅ Все исходные файлы
✅ Настроенные конфигурации
✅ MySQL база данных (11 таблиц)
✅ Telegram webhook настроен
✅ Скрипты автоматической установки
✅ Полная диагностика на русском

## 🚀 Вариант 1: Автоматическая установка (Рекомендуется)

```bash
# 1. Распаковать архив
unzip dps-tracker-v214.zip
cd deploy-v214

# 2. Запустить автоматическую установку
bash install.sh
```

Скрипт автоматически выполнит:
- Остановку процессов на порту 10000
- Резервное копирование
- Копирование файлов
- Установку зависимостей
- Настройку MySQL базы данных
- Применение миграций
- Инициализацию данных
- Настройку Telegram webhook
- Запуск через PM2
- Полную диагностику

## ⚡ Вариант 2: Быстрая установка

```bash
# Для опытных пользователей
bash quick-install.sh
```

## 🔧 Вариант 3: Ручная установка

### Шаг 1: Подготовка

```bash
# Остановить процессы
pm2 stop all
pm2 delete all

# Очистить порт 10000
sudo kill -9 $(sudo lsof -ti:10000)
```

### Шаг 2: Копирование файлов

```bash
PROJECT_DIR="/var/www/dps_user/data/www/dpstracker.ru"

# Создать резервную копию
sudo cp -r ${PROJECT_DIR} ${PROJECT_DIR}_backup_$(date +%Y%m%d_%H%M%S)

# Копировать новые файлы
sudo cp -r ./* ${PROJECT_DIR}/
sudo cp -r ./.next ${PROJECT_DIR}/
sudo chown -R dps_user:dps_user ${PROJECT_DIR}

cd ${PROJECT_DIR}
```

### Шаг 3: Установка зависимостей

```bash
# Очистка
rm -rf node_modules package-lock.json

# Установка (ВАЖНО: --production)
npm install --production --legacy-peer-deps
```

### Шаг 4: Настройка MySQL

```bash
# Проверка подключения
mysql -udps_bd_user -puC4rZ1tY7dTyG235S dps_bd

# Генерация Prisma Client
npx prisma generate

# Применение миграций
npx prisma migrate deploy

# Инициализация данных
node scripts/init-mysql-db.js
```

### Шаг 5: Настройка Telegram Webhook

```bash
curl -X POST "https://api.telegram.org/bot8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://dpstracker.ru/api/telegram-auth"}'
```

### Шаг 6: Запуск

```bash
# Запуск через PM2
pm2 start ecosystem.config.js --env production

# Проверка статуса
pm2 status
pm2 logs
```

## 🔍 Диагностика

```bash
# Запустить полную диагностику
bash diagnose.sh
```

Проверяет:
- Системные компоненты (Node.js, MySQL, PM2)
- База данных (11 таблиц, достижения)
- Файлы проекта
- Процессы и порты
- Переменные окружения
- Доступность сервисов
- Telegram бот и webhook

## 📊 База данных MySQL

### Таблицы (11 штук):

1. users - Пользователи
2. markers - Метки на карте
3. marker_confirmations - Подтверждения
4. achievements - Достижения (10 начальных)
5. user_achievements - Достижения пользователей
6. daily_quests - Ежедневные квесты
7. routes - Маршруты
8. push_subscriptions - Push уведомления
9. city_stats - Статистика городов
10. notifications - История уведомлений
11. user_notification_settings - Настройки уведомлений

### Команды для работы с БД:

```bash
# Войти в MySQL
mysql -udps_bd_user -puC4rZ1tY7dTyG235S dps_bd

# Показать таблицы
SHOW TABLES;

# Проверить достижения (должно быть 10)
SELECT COUNT(*) FROM achievements;

# Открыть Prisma Studio
npm run db:studio
```

## 🤖 Telegram Bot

- **Токен**: 8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY
- **Бот**: @YourDPSBot
- **Webhook**: https://dpstracker.ru/api/telegram-auth

### Проверка webhook:

```bash
curl "https://api.telegram.org/bot8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY/getWebhookInfo"
```

## 🛠️ Полезные команды

### PM2:
```bash
pm2 status          # Статус процессов
pm2 logs            # Просмотр логов
pm2 restart all     # Перезапуск
pm2 stop all        # Остановка
pm2 delete all      # Удаление процессов
```

### База данных:
```bash
npm run db:studio   # Открыть Prisma Studio
npm run db:migrate  # Применить миграции
npm run db:init     # Инициализация данных
```

### Проверка:
```bash
# Проверить порт
sudo lsof -i:10000

# Проверить процессы
ps aux | grep node

# Проверить логи
pm2 logs --lines 100
```

## ❌ Решение проблем

### Порт 10000 занят
```bash
sudo kill -9 $(sudo lsof -ti:10000)
```

### Ошибка подключения к MySQL
```bash
mysql -udps_bd_user -puC4rZ1tY7dTyG235S dps_bd
```

### Таблицы не создались
```bash
npx prisma migrate deploy
node scripts/init-mysql-db.js
```

### Webhook не работает
```bash
# Проверить
curl "https://api.telegram.org/bot8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY/getWebhookInfo"

# Переустановить
curl -X POST "https://api.telegram.org/bot8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{"url": "https://dpstracker.ru/api/telegram-auth"}'
```

### PM2 не запускается
```bash
pm2 kill
pm2 start ecosystem.config.js --env production
```

## ⚠️ Важные моменты

1. **НЕ запускать от root** - используйте пользователя dps_user
2. **Production зависимости** - всегда с флагом --production
3. **Production build** - папка .next уже включена в архив
4. **Относительные импорты** - все импорты уже исправлены
5. **MySQL база** - обязательно применить миграции
6. **Telegram webhook** - автоматически настраивается при установке

## 📚 Дополнительная документация

- MYSQL-SETUP.md - Подробная настройка MySQL
- БЫСТРЫЙ-СТАРТ-MYSQL.md - Краткая инструкция
- .same/DATABASE-INFO.md - Структура БД

## ✅ Проверка успешной установки

После установки должно быть:

✅ PM2 процесс запущен (online)
✅ Порт 10000 занят приложением
✅ 11 таблиц в MySQL
✅ 10 достижений в базе
✅ Приложение доступно на https://dpstracker.ru
✅ Health endpoint отвечает: https://dpstracker.ru/api/health
✅ Telegram webhook настроен

Запустите диагностику для проверки:
```bash
bash diagnose.sh
```

## 🆘 Поддержка

Если возникли проблемы:
1. Запустите диагностику: `bash diagnose.sh`
2. Проверьте логи: `pm2 logs`
3. Проверьте MySQL: `mysql -udps_bd_user -puC4rZ1tY7dTyG235S dps_bd`

---

**Версия**: v214
**Дата**: $(date +%Y-%m-%d)
**Статус**: Production Ready ✅
README

echo -e "${GREEN}✅ Документация создана${NC}\n"

# ШАГ 5: Создание архива
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   📍 ШАГ 5/5: Создание ZIP архива${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

echo -e "${YELLOW}⏳ Создание архива ${ARCHIVE_NAME}...${NC}"

# Создание zip
cd "${TEMP_DIR}" || exit 1
zip -r ../"${ARCHIVE_NAME}" ./* ./.next ./.env.production -x "*.git*" "node_modules/*" "*.zip" > /dev/null 2>&1
cd ..

if [ -f "${ARCHIVE_NAME}" ]; then
    SIZE=$(du -h "${ARCHIVE_NAME}" | cut -f1)
    echo -e "${GREEN}✅ Архив создан: ${ARCHIVE_NAME} (${SIZE})${NC}"
else
    echo -e "${RED}❌ ОШИБКА создания архива${NC}"
    exit 1
fi

echo ""

# Очистка
echo -e "${YELLOW}⏳ Очистка временных файлов...${NC}"
rm -rf "${TEMP_DIR}"
echo -e "${GREEN}✅ Очистка завершена${NC}\n"

# Итоговая информация
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}   ✅ Deployment Package готов!${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}\n"

echo -e "${GREEN}📦 Файл:${NC} ${ARCHIVE_NAME}"
echo -e "${GREEN}📊 Размер:${NC} ${SIZE}"
echo -e "${GREEN}📋 Версия:${NC} v214"
echo ""
echo -e "${YELLOW}📝 Что включено:${NC}"
echo -e "  ✅ Production build (.next)"
echo -e "  ✅ Все исходные файлы"
echo -e "  ✅ MySQL конфигурация"
echo -e "  ✅ Deployment скрипты"
echo -e "  ✅ Автоматическая диагностика"
echo -e "  ✅ Документация на русском"
echo ""
echo -e "${YELLOW}🚀 Следующий шаг:${NC}"
echo -e "  1. Загрузить ${ARCHIVE_NAME} на сервер"
echo -e "  2. Распаковать: unzip ${ARCHIVE_NAME}"
echo -e "  3. Запустить: bash install.sh"
echo ""
echo -e "${GREEN}✅ Готово!${NC}\n"
