# 📦 Скачать DPS Tracker v215

## ✅ Все проблемы исправлены!

На основе ваших скриншотов были исправлены все ошибки:
- ✅ "Environment variable not found: DATABASE_URL"
- ✅ "Invalid prisma.achievement.upsert() invocation"
- ✅ "Port 10000 is already in use"
- ✅ "too many unstable restarts"
- ✅ Отсутствующие таблицы в базе данных

---

## 📥 Скачать архив

**Файл:** `dps-tracker-v215.tar.gz`
**Размер:** 240 KB
**Версия:** 215 (22 октября 2025)

---

## 📋 Что внутри архива

1. **Исходный код** — полностью рабочее приложение
2. **Исправленные скрипты**:
   - `scripts/init-mysql-db.js` — теперь читает `.env.production`
   - `ecosystem.config.js` — исправлен путь для PM2
3. **Инструкции**:
   - `БЫСТРЫЙ-СТАРТ.md` — установка одной командой
   - `ИНСТРУКЦИЯ-УСТАНОВКИ.md` — подробная инструкция
   - `ЧТО-ИСПРАВЛЕНО-v215.md` — список всех исправлений

---

## ⚡ Быстрая установка

После скачивания архива выполните:

```bash
su - dps_user && \
cd /var/www/dps_user/data/www/dpstracker.ru && \
pm2 stop all && \
pm2 delete all && \
pm2 save --force && \
tar -xzf dps-tracker-v215.tar.gz && \
npm install && \
npx prisma migrate deploy && \
node scripts/init-mysql-db.js && \
npm run build && \
mkdir -p logs && \
pm2 start ecosystem.config.js && \
pm2 save && \
pm2 logs dps-tracker
```

---

## 📖 Подробная установка

1. Скачайте `dps-tracker-v215.tar.gz`
2. Загрузите на сервер в `/var/www/dps_user/data/www/dpstracker.ru/`
3. Распакуйте архив: `tar -xzf dps-tracker-v215.tar.gz`
4. Откройте файл `БЫСТРЫЙ-СТАРТ.md` внутри архива
5. Следуйте инструкциям

---

## 🔍 Проверка перед установкой

Убедитесь, что у вас:
- ✅ MySQL сервер запущен
- ✅ База данных `dps_bd` создана
- ✅ Пользователь `dps_bd_user` с паролем существует
- ✅ PM2 установлен: `npm install -g pm2`
- ✅ Node.js 18+ установлен

---

## 🆘 Если возникли проблемы

1. Откройте `ЧТО-ИСПРАВЛЕНО-v215.md` — там описаны все исправления
2. Откройте `ИНСТРУКЦИЯ-УСТАНОВКИ.md` — там есть раздел "Решение проблем"
3. Проверьте логи: `pm2 logs dps-tracker --lines 200`
4. Сделайте скриншоты и обратитесь к разработчику

---

## 📞 Поддержка

Все инструкции используют ваши пути:
- `/var/www/dps_user/data/www/dpstracker.ru`
- Пользователь: `dps_user`
- Порт: `10000`

Готово к установке! 🚀
