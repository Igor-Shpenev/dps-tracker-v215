# 🚀 SSE Real-time - Быстрый старт

## ✨ Что это решает?

**Вместо WebSocket используем SSE (Server-Sent Events)** - это решает все проблемы с nginx 504 Gateway Timeout!

- ✅ Работает через обычный HTTP
- ✅ Не нужен порт 3002
- ✅ Не нужен отдельный WebSocket сервер
- ✅ Проще настройка nginx

## 📋 Быстрая установка (5 минут)

### Шаг 1: Добавьте в nginx конфиг

Откройте ваш nginx конфиг:
```bash
sudo nano /etc/nginx/vhosts/dps_user/dpstracker.ru.conf
```

Найдите блок `server { listen 443 ssl; ... }` и добавьте ПЕРЕД `location /`:

```nginx
# SSE для real-time обновлений
location /api/sse {
    proxy_pass http://127.0.0.1:10000;
    proxy_http_version 1.1;
    proxy_set_header X-Accel-Buffering "no";
    proxy_buffering off;
    proxy_cache off;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_read_timeout 86400s;
}
```

Сохраните (Ctrl+O, Enter, Ctrl+X)

### Шаг 2: Примените изменения

```bash
# Перейдите в папку проекта
cd /путь/к/dps-tracker

# Остановите старый WebSocket сервер
pm2 stop websocket-server
pm2 delete websocket-server

# Пересоберите приложение
npm run build

# Перезапустите
pm2 restart dps-tracker

# Перезагрузите nginx
sudo nginx -t && sudo systemctl reload nginx
```

### Шаг 3: Проверьте

```bash
# Тест SSE
curl -N https://dpstracker.ru/api/sse
```

Если видите `data: {"type":"connected"...}` - всё работает! 🎉

## ✅ Готово!

Теперь у вас:
- Real-time обновления маркеров
- Никаких 504 ошибок
- Автоматическое переподключение
- Проще отладка

## 🔍 Проверка в браузере

1. Откройте https://dpstracker.ru
2. Откройте консоль (F12)
3. Должно быть: "✅ SSE подключено"
4. Статус: "Real-time ON"

## 📝 Одной командой

Или просто запустите:
```bash
cd /путь/к/dps-tracker
./apply-sse.sh
```

---

**Проблемы?** Проверьте `ПЕРЕХОД-НА-SSE.md` для подробностей.
