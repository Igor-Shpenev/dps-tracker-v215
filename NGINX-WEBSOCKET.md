# 🔧 Настройка Nginx для WebSocket

## Проблема
WebSocket показывает статус "Оффлайн" на продакшене, хотя сервер запущен.

## Решение - Настройка Nginx

Добавьте в конфигурацию вашего сайта в nginx следующие настройки:

### 1. Откройте конфигурацию сайта

```bash
sudo nano /etc/nginx/sites-available/dpstracker.ru
```

### 2. Добавьте проксирование WebSocket

В блок `server` добавьте:

```nginx
server {
    listen 443 ssl http2;
    server_name dpstracker.ru;

    # ... ваши SSL настройки ...

    # Основное приложение
    location / {
        proxy_pass http://localhost:10000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket прокси
    location /socket.io/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Таймауты для WebSocket
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;

        # Отключаем буферизацию для WebSocket
        proxy_buffering off;
    }
}
```

### 3. Проверьте конфигурацию

```bash
sudo nginx -t
```

### 4. Перезагрузите Nginx

```bash
sudo systemctl reload nginx
```

## Альтернативный вариант - прямое подключение

Если не хотите настраивать nginx, можно открыть порт 3001 напрямую:

### 1. Откройте порт в файрволе

```bash
# Для ufw
sudo ufw allow 3001

# Для iptables
sudo iptables -A INPUT -p tcp --dport 3001 -j ACCEPT
```

### 2. Измените подключение в коде

В файле `src/lib/socket-context.tsx`:

```javascript
const socketUrl = isProduction
  ? 'wss://dpstracker.ru:3001'  // Прямое подключение
  : 'ws://localhost:3001';
```

⚠️ **Важно**: Для прямого подключения нужен SSL сертификат для WebSocket сервера.

## Проверка работы WebSocket

### 1. Проверьте, что сервер запущен

```bash
pm2 status dps-tracker-websocket
```

### 2. Проверьте, что порт открыт

```bash
sudo lsof -i:3001
```

### 3. Проверьте логи

```bash
pm2 logs dps-tracker-websocket --lines 50
```

### 4. Тест подключения

Откройте консоль браузера на сайте и выполните:

```javascript
// Проверка WebSocket
const ws = new WebSocket('wss://dpstracker.ru/socket.io/');
ws.onopen = () => console.log('WebSocket connected!');
ws.onerror = (e) => console.error('WebSocket error:', e);
```

## Типичные проблемы

### 1. Mixed Content Error
Если сайт на HTTPS, а WebSocket на WS (не WSS) - браузер блокирует.
**Решение**: Используйте WSS через nginx прокси.

### 2. CORS Error
WebSocket сервер не разрешает подключение с домена.
**Решение**: Проверьте CORS настройки в `server/websocket-server.js`.

### 3. Connection Timeout
Файрволл блокирует порт.
**Решение**: Откройте порт или используйте nginx прокси.

## Финальная проверка

После настройки:

1. Откройте сайт https://dpstracker.ru
2. Откройте настройки
3. В разделе "WebSocket Real-time статус" должно быть:
   - ✅ Статус: Подключен
   - Зеленый индикатор

Если всё работает - WebSocket успешно настроен! 🎉
