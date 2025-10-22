# Исправление проблем с WebSocket

## Проблема
Ошибка `EADDRINUSE` означает, что порт 3001 уже занят другим процессом.

## Решение

### Вариант 1: Быстрый перезапуск (РЕКОМЕНДУЕТСЯ)

Выполните на вашем сервере:

```bash
cd /var/www/dps_user/data/www/dpstracker.ru
chmod +x restart-all.sh
./restart-all.sh
```

Этот скрипт:
- ✅ Остановит все процессы PM2
- ✅ Освободит порты 10000 и 3001
- ✅ Запустит приложение заново
- ✅ Покажет статус и логи

### Вариант 2: Только WebSocket

Если нужно перезапустить только WebSocket сервер:

```bash
cd /var/www/dps_user/data/www/dpstracker.ru
chmod +x fix-websocket.sh
./fix-websocket.sh
```

### Вариант 3: Ручной перезапуск

```bash
# 1. Остановить все процессы
pm2 delete all

# 2. Найти и убить процессы на портах
lsof -ti:3001 | xargs kill -9
lsof -ti:10000 | xargs kill -9

# 3. Запустить заново
cd /var/www/dps_user/data/www/dpstracker.ru
pm2 start ecosystem.config.js --env production

# 4. Проверить статус
pm2 status
pm2 logs
```

## Проверка работы

### 1. Проверить запущенные процессы
```bash
pm2 list
```

Должно быть 2 процесса:
- `dps-tracker-app` (порт 10000)
- `dps-tracker-websocket` (порт 3001)

### 2. Проверить порты
```bash
lsof -i:10000
lsof -i:3001
```

### 3. Проверить логи
```bash
# WebSocket логи
pm2 logs dps-tracker-websocket

# Приложение логи
pm2 logs dps-tracker-app

# Все логи
pm2 logs
```

### 4. Проверить подключение
```bash
# WebSocket
curl -I http://dpstracker.ru:3001

# Next.js приложение
curl -I http://dpstracker.ru:10000
```

## Исправленные файлы

### ecosystem.config.js
Изменена переменная окружения с `WS_PORT` на `SOCKET_PORT` для соответствия коду WebSocket сервера.

## Частые проблемы

### Порт занят
```bash
# Найти процесс
lsof -i:3001

# Убить процесс
kill -9 <PID>
```

### PM2 не запускается
```bash
# Переустановить PM2
npm install -g pm2

# Обновить PM2
pm2 update
```

### Проблемы с правами
```bash
# Дать права на выполнение скриптов
chmod +x restart-all.sh
chmod +x fix-websocket.sh
```

## Мониторинг

### Автоматический перезапуск при падении
PM2 автоматически перезапустит процессы при сбое (настроено в ecosystem.config.js)

### Логи в реальном времени
```bash
pm2 logs --lines 100
```

### Статистика процессов
```bash
pm2 monit
```

## Nginx конфигурация для WebSocket

Если используется Nginx, убедитесь что в конфигурации есть:

```nginx
# WebSocket proxy
location /socket.io/ {
    proxy_pass http://localhost:3001;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

## Поддержка

Если проблема не решена:
1. Проверьте логи: `tail -f logs/*.log`
2. Проверьте переменные окружения: `.env` и `.env.production`
3. Убедитесь что все зависимости установлены: `npm install`
4. Проверьте, что база данных доступна
