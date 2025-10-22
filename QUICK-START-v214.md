# ⚡ DPS Tracker v214 - Быстрый старт

## 📦 1. Распаковка

```bash
unzip dps-tracker-v214.zip
cd deploy-v214
```

## 🚀 2. Автоматическая установка

```bash
bash install.sh
```

**Скрипт автоматически выполнит:**
- ✅ Остановку процессов на порту 10000
- ✅ Резервное копирование
- ✅ Копирование файлов
- ✅ Установку зависимостей (production)
- ✅ Настройку MySQL базы данных
- ✅ Применение миграций (11 таблиц)
- ✅ Инициализацию данных (10 достижений)
- ✅ Настройку Telegram webhook
- ✅ Запуск через PM2
- ✅ Полную диагностику

## ⚡ Альтернатива: Быстрая установка

```bash
bash quick-install.sh
```

## 🔍 3. Проверка

```bash
# Полная диагностика
bash diagnose.sh

# Статус PM2
pm2 status

# Логи
pm2 logs

# Проверить сайт
curl https://dpstracker.ru/api/health
```

## 📊 4. База данных MySQL

**Параметры:**
- База: `dps_bd`
- Пользователь: `dps_bd_user`
- Пароль: `uC4rZ1tY7dTyG235S`
- Таблиц: 11
- Достижений: 10

**Проверка:**
```bash
mysql -udps_bd_user -puC4rZ1tY7dTyG235S dps_bd

# В MySQL:
SHOW TABLES;
SELECT COUNT(*) FROM achievements;
EXIT;
```

## 🤖 5. Telegram Bot

**Проверка webhook:**
```bash
curl "https://api.telegram.org/bot8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY/getWebhookInfo"
```

## 🛠️ Полезные команды

```bash
pm2 status          # Статус
pm2 logs            # Логи
pm2 restart all     # Перезапуск
npm run db:studio   # Открыть Prisma Studio
```

## ❌ Проблемы?

1. **Порт занят:**
   ```bash
   sudo kill -9 $(sudo lsof -ti:10000)
   pm2 delete all
   bash install.sh
   ```

2. **База не подключается:**
   ```bash
   mysql -udps_bd_user -puC4rZ1tY7dTyG235S dps_bd
   ```

3. **PM2 не запускается:**
   ```bash
   pm2 kill
   pm2 start ecosystem.config.js --env production
   ```

## ✅ Готово!

Приложение должно быть доступно:
- **URL:** https://dpstracker.ru
- **Health:** https://dpstracker.ru/api/health
- **Порт:** 10000

---

**Версия:** v214
**MySQL:** ✅
**Telegram:** ✅
**Production Build:** ✅
