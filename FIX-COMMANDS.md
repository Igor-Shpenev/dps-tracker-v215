# 🔧 Команды для исправления ошибок установки

## Проблема

При установке возникли две ошибки:
1. **Prisma schema validation error** - в схеме указан SQLite, а в .env.production — MySQL
2. **Next.js build missing** - отсутствует production build

---

## ✅ РЕШЕНИЕ (выполните на сервере)

### Способ 1: Автоматическое исправление (РЕКОМЕНДУЕТСЯ)

```bash
cd /var/www/dps_user/data/www/dpstracker.ru
chmod +x fix-schema.sh
./fix-schema.sh
```

### Способ 2: Ручное исправление

```bash
cd /var/www/dps_user/data/www/dpstracker.ru

# Остановить PM2
pm2 stop all
pm2 delete all

# Исправить schema
sed -i 's/provider = "sqlite"/provider = "mysql"/' prisma/schema.prisma

# Настроить окружение
cp .env.production .env

# Очистить старые сборки
rm -rf .next node_modules/.prisma node_modules/@prisma/client

# Сгенерировать Prisma Client
npx prisma generate

# Синхронизировать БД
npx prisma db push --accept-data-loss

# Собрать приложение
npm run build

# Запустить PM2
pm2 start ecosystem.config.js
pm2 save
```

---

## 📋 Проверка

```bash
pm2 status
pm2 logs
curl -I http://localhost:10000
```

Откройте: **https://dpstracker.ru**
