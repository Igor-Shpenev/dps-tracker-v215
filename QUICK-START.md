# 🚀 Быстрый старт - DPS Tracker

## ⚡ Перезапуск всего (ИСПОЛЬЗУЙТЕ ЭТО)

```bash
cd /var/www/dps_user/data/www/dpstracker.ru
chmod +x restart-all.sh
./restart-all.sh
```

**Готово!** Приложение запущено.

---

## 📋 Проверка статуса

```bash
pm2 status
```

Должно быть:
- ✅ `dps-tracker-app` - онлайн
- ✅ `dps-tracker-websocket` - онлайн

---

## 📝 Смотреть логи

```bash
# Все логи в реальном времени
pm2 logs

# Только WebSocket
pm2 logs dps-tracker-websocket

# Только приложение
pm2 logs dps-tracker-app

# Последние 50 строк
pm2 logs --lines 50
```

---

## 🔧 Если что-то не работает

### 1. Перезапустить все
```bash
./restart-all.sh
```

### 2. Проверить порты
```bash
# Должны быть свободны или заняты вашим приложением
lsof -i:10000
lsof -i:3001
```

### 3. Убить зависшие процессы
```bash
# Убить процесс на порту 10000
lsof -ti:10000 | xargs kill -9

# Убить процесс на порту 3001
lsof -ti:3001 | xargs kill -9

# Запустить заново
pm2 start ecosystem.config.js --env production
```

---

## 🌐 Проверка работы

- **Сайт**: http://dpstracker.ru:10000
- **WebSocket**: ws://dpstracker.ru:3001

```bash
# Проверить HTTP
curl http://dpstracker.ru:10000

# Проверить WebSocket порт
curl http://dpstracker.ru:3001
```

---

## ⚙️ Полезные команды PM2

```bash
pm2 list              # Список процессов
pm2 logs              # Логи
pm2 monit             # Мониторинг в реальном времени
pm2 restart all       # Перезапустить все
pm2 stop all          # Остановить все
pm2 delete all        # Удалить все процессы
pm2 save              # Сохранить список процессов
pm2 startup           # Автозапуск при старте сервера
```

---

## 🆘 Экстренная помощь

Если ничего не помогает:

```bash
# 1. Остановить все
pm2 delete all

# 2. Убить все Node процессы
pkill -9 node

# 3. Убить процессы на портах
lsof -ti:10000 | xargs kill -9
lsof -ti:3001 | xargs kill -9

# 4. Подождать 5 секунд
sleep 5

# 5. Запустить заново
cd /var/www/dps_user/data/www/dpstracker.ru
pm2 start ecosystem.config.js --env production

# 6. Проверить
pm2 list
pm2 logs --lines 20
```

---

## 📁 Важные файлы

- `ecosystem.config.js` - конфигурация PM2
- `server/websocket-server.js` - WebSocket сервер
- `.env.production` - переменные окружения
- `logs/` - директория с логами

---

## 💾 Сохранить процессы PM2

Чтобы приложение автоматически запускалось после перезагрузки сервера:

```bash
pm2 save
pm2 startup
```

Затем выполните команду, которую покажет PM2.
