# Решение проблемы WebSocket

## ⚡ ВАЖНО: Порт изменен на 3002
Для избежания конфликта портов, WebSocket сервер теперь работает на порту **3002** вместо 3001.
Скрипт деплоя автоматически проверяет и освобождает порт 3002 перед сборкой.

## 🔍 Найденная проблема

### Основная проблема
WebSocket не мог подключиться из-за **несоответствия имени переменной окружения**:

- В коде использовалось: `NEXT_PUBLIC_SOCKET_URL`
- В `.env.production` было: `NEXT_PUBLIC_WS_URL`

### Дополнительные проблемы
1. **Неправильный путь**: URL не включал путь `/ws`, который настроен в Nginx
2. **Неправильная конфигурация Socket.IO**: клиент и сервер использовали разные пути

## ✅ Что было исправлено

### 1. Переменные окружения (`.env.production`)
```bash
# Было:
NEXT_PUBLIC_WS_URL=wss://dpstracker.ru
WS_PORT=3001

# Стало:
NEXT_PUBLIC_SOCKET_URL=wss://dpstracker.ru/ws
SOCKET_PORT=3002
WS_PORT=3002
```

### 2. WebSocket сервер (`server/websocket-server.js`)
```javascript
// Добавлен правильный путь для Socket.IO
const io = new Server(httpServer, {
  path: '/ws/socket.io',  // ← ВАЖНО!
  cors: {
    origin: ['https://dpstracker.ru', ...],
    // ...
  },
  transports: ['websocket', 'polling'],
  allowEIO3: true
});

// Сервер слушает на 0.0.0.0:3002
httpServer.listen(PORT, '0.0.0.0', () => {
  // ...
});
```

### 3. WebSocket клиент (`src/hooks/useWebSocket.ts`)
```typescript
// Добавлен правильный путь для подключения
socketRef.current = io(socketUrl, {
  path: '/ws/socket.io',  // ← ВАЖНО!
  transports: ['websocket', 'polling'],
  // ...
});
```

### 4. API WebSocket клиент (`src/lib/websocket-client.ts`)
```typescript
apiSocket = io(socketUrl, {
  path: '/ws/socket.io',  // ← ВАЖНО!
  transports: ['websocket'],
  // ...
});
```

## 📋 Инструкции для деплоя

### Быстрый способ
```bash
# На сервере выполните:
cd /var/www/dps_user/data/www/dpstracker.ru
chmod +x fix-websocket-final.sh
./fix-websocket-final.sh
```

### Пошаговый способ

1. **Скопируйте обновленные файлы на сервер**:
   ```bash
   # Локально создайте архив
   cd dps-tracker
   tar -czf websocket-fix.tar.gz \
     .env.production \
     server/websocket-server.js \
     src/hooks/useWebSocket.ts \
     src/lib/websocket-client.ts

   # Загрузите на сервер
   scp websocket-fix.tar.gz dps_user@your-server:/var/www/dps_user/data/www/dpstracker.ru/
   ```

2. **На сервере распакуйте и примените**:
   ```bash
   cd /var/www/dps_user/data/www/dpstracker.ru
   tar -xzf websocket-fix.tar.gz
   ```

3. **Пересоберите проект**:
   ```bash
   rm -rf .next
   npm run build
   ```

4. **Перезапустите PM2 процессы**:
   ```bash
   pm2 delete all
   pm2 start ecosystem.config.js
   pm2 save
   ```

## 🔧 Проверка работы

### 1. Проверьте статус процессов
```bash
pm2 status
```
Должны быть запущены:
- `dps-tracker-app` (порт 10000)
- `dps-tracker-websocket` (порт 3001)

### 2. Проверьте логи WebSocket
```bash
pm2 logs dps-tracker-websocket --lines 50
```

Должны видеть:
```
╔═══════════════════════════════════════════╗
║   🚀 WebSocket Server запущен             ║
║   📡 Порт: 3002                           ║
╚═══════════════════════════════════════════╝
```

### 3. Проверьте в браузере
1. Откройте https://dpstracker.ru
2. Откройте консоль разработчика (F12)
3. Должны увидеть:
   ```
   🔌 Подключение к WebSocket серверу: wss://dpstracker.ru/ws
   ✅ WebSocket подключен
   ```

### 4. Проверьте WebSocket подключение напрямую
```bash
# На сервере
curl -i -N -H "Connection: Upgrade" \
  -H "Upgrade: websocket" \
  -H "Sec-WebSocket-Key: SGVsbG8sIHdvcmxkIQ==" \
  -H "Sec-WebSocket-Version: 13" \
  http://localhost:3002/ws/socket.io/
```

## 🌐 Как это работает

```
Браузер (клиент)
    ↓
    wss://dpstracker.ru/ws
    ↓
Nginx (порт 443)
    ↓
    proxy_pass http://127.0.0.1:3002/ws
    ↓
WebSocket Server (порт 3002)
    ↓
    Socket.IO с path: '/ws/socket.io'
```

## ⚙️ Конфигурация Nginx

Убедитесь, что в Nginx есть правильная конфигурация:

```nginx
# WebSocket proxy
location /ws/ {
    proxy_pass http://127.0.0.1:3002/ws/;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_read_timeout 86400;
}
```

## 🐛 Решение проблем

### WebSocket все еще не подключается

1. **Проверьте переменные окружения**:
   ```bash
   pm2 env 2  # где 2 - ID процесса dps-tracker-websocket
   ```
   Должно быть: `SOCKET_PORT=3002`

2. **Проверьте, что процесс слушает на правильном порту**:
   ```bash
   netstat -tulpn | grep 3002
   ```
   Должно быть: `0.0.0.0:3002`

3. **Проверьте логи Nginx**:
   ```bash
   tail -f /var/log/nginx/error.log
   tail -f /var/log/nginx/dpstracker.ru-error.log
   ```

4. **Проверьте firewall**:
   ```bash
   sudo ufw status
   # Порт 3002 НЕ должен быть открыт извне (только для localhost)
   ```

5. **Освободите порт 3002 если занят**:
   ```bash
   lsof -ti:3002 | xargs kill -9
   ```

### Ошибка CORS

Если видите ошибки CORS в браузере:
1. Убедитесь, что домен добавлен в список разрешенных в `server/websocket-server.js`
2. Перезапустите WebSocket сервер: `pm2 restart dps-tracker-websocket`

### Подключение обрывается

1. Увеличьте timeout в Nginx:
   ```nginx
   proxy_read_timeout 86400;
   ```

2. Проверьте настройки reconnection в клиенте:
   ```typescript
   reconnection: true,
   reconnectionAttempts: 5,
   reconnectionDelay: 1000,
   ```

## 📞 Поддержка

Если проблема сохраняется:
1. Соберите логи: `pm2 logs --lines 100 > logs.txt`
2. Проверьте консоль браузера (F12 → Console)
3. Проверьте сетевой трафик (F12 → Network → WS)
