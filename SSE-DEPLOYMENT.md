# 🚀 Развертывание DPS Tracker с Server-Sent Events (SSE)

## 📋 Преимущества SSE над WebSocket

- ✅ **Проще настройка nginx** - работает через обычный HTTP
- ✅ **Нет проблем с proxy** - использует стандартные HTTP заголовки
- ✅ **Автоматическое переподключение** - встроено в браузер
- ✅ **Меньше ресурсов** - один порт, один процесс
- ✅ **Лучше совместимость** - работает везде где есть HTTP

## 🔧 Настройка nginx для SSE

Добавьте в ваш конфиг nginx (в блок `server` с `listen 443`):

```nginx
# SSE endpoint - работает через обычный HTTP!
location /api/sse {
    proxy_pass http://127.0.0.1:10000;
    proxy_http_version 1.1;

    # Важные заголовки для SSE
    proxy_set_header Connection "";
    proxy_set_header X-Accel-Buffering "no";

    # Стандартные proxy заголовки
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # Таймаут для длительных соединений
    proxy_read_timeout 86400s;

    # Отключаем буферизацию
    proxy_buffering off;
    proxy_cache off;

    # Chunked transfer для потоковой передачи
    chunked_transfer_encoding on;
}

# Основное приложение Next.js
location / {
    proxy_pass http://127.0.0.1:10000;
    proxy_http_version 1.1;

    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

## 🚀 Команды для запуска

### 1. Установка зависимостей
```bash
cd /путь/к/dps-tracker
npm install
```

### 2. Сборка приложения
```bash
npm run build
```

### 3. Запуск через PM2
```bash
# Запуск Next.js приложения
pm2 start npm --name "dps-tracker" -- start

# Сохранение конфигурации PM2
pm2 save
pm2 startup
```

### 4. Проверка и перезагрузка nginx
```bash
# Проверка конфигурации
sudo nginx -t

# Перезагрузка
sudo systemctl reload nginx
```

## ✅ Проверка работы

### 1. Проверка SSE endpoint
```bash
curl -N https://dpstracker.ru/api/sse
```

Должны увидеть:
```
data: {"type":"connected","connectionId":"...","timestamp":"..."}
```

### 2. Проверка в браузере

1. Откройте https://dpstracker.ru
2. Откройте консоль разработчика (F12)
3. Перейдите на вкладку Network
4. Найдите запрос к `/api/sse`
5. Статус должен быть `200 OK`
6. Type должен быть `eventsource`

### 3. Проверка real-time обновлений

1. Откройте сайт в двух браузерах
2. Создайте маркер в одном браузере
3. Маркер должен появиться во втором браузере автоматически

## 🔍 Отладка

### Логи PM2
```bash
pm2 logs dps-tracker --lines 100
```

### Логи nginx
```bash
sudo tail -f /var/log/nginx/error.log
```

### Проверка процессов
```bash
pm2 status
```

## 🆘 Решение проблем

### SSE не работает
1. Проверьте заголовок `X-Accel-Buffering: no` в nginx
2. Убедитесь что `proxy_buffering off`
3. Проверьте что нет кеширования CloudFlare или другого CDN

### Соединение обрывается
1. Увеличьте `proxy_read_timeout` в nginx
2. Проверьте настройки firewall
3. Убедитесь что PM2 не перезапускает приложение

### Нет real-time обновлений
1. Проверьте консоль браузера на ошибки
2. Убедитесь что SSE endpoint доступен
3. Проверьте что API `/api/updates` работает

## 📝 Преимущества этого решения

1. **Не нужен отдельный WebSocket сервер** - всё работает через Next.js
2. **Проще настройка** - стандартный HTTP, никаких особых портов
3. **Надёжнее** - автоматическое переподключение из коробки
4. **Экономичнее** - меньше ресурсов сервера
5. **Совместимость** - работает с любым прокси и CDN

## 🎉 Готово!

Теперь ваш DPS Tracker работает с real-time обновлениями через SSE без сложностей WebSocket!
