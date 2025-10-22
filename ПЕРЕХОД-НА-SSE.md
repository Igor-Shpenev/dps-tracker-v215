# 🚀 Переход с WebSocket на Server-Sent Events (SSE)

## ✅ Что это даёт?

**SSE (Server-Sent Events)** - это альтернатива WebSocket для real-time обновлений, которая:
- ✅ Работает через обычный HTTP (не нужны особые настройки nginx)
- ✅ Автоматически переподключается при обрыве связи
- ✅ Проще в настройке и отладке
- ✅ Не требует отдельного сервера на порту 3002

## 📦 Что изменилось в коде?

1. **Добавлены новые файлы:**
   - `/src/app/api/sse/route.ts` - SSE endpoint
   - `/src/app/api/updates/route.ts` - API для отправки обновлений
   - `/src/hooks/useSSE.ts` - React хук для SSE
   - `/src/components/SSEStatus.tsx` - компонент статуса

2. **Обновлены файлы:**
   - `/src/app/api/markers/route.ts` - теперь отправляет SSE обновления
   - `/src/components/MapComponent.tsx` - использует useSSE вместо useWebSocket
   - `/src/components/SettingsPanel.tsx` - использует SSE статус

## 🔧 Настройка nginx

Добавьте в ваш конфиг nginx (в блок server с listen 443):

```nginx
# SSE endpoint
location /api/sse {
    proxy_pass http://127.0.0.1:10000;
    proxy_http_version 1.1;

    # ВАЖНО для SSE!
    proxy_set_header X-Accel-Buffering "no";
    proxy_buffering off;
    proxy_cache off;

    # Стандартные заголовки
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # Длительное соединение
    proxy_read_timeout 86400s;
}
```

## 🚀 Команды для применения

```bash
# 1. Остановите WebSocket сервер (больше не нужен!)
pm2 stop websocket-server
pm2 delete websocket-server

# 2. Пересоберите Next.js приложение
cd /путь/к/dps-tracker
npm run build

# 3. Перезапустите приложение
pm2 restart dps-tracker

# 4. Проверьте конфигурацию nginx
sudo nginx -t

# 5. Перезагрузите nginx
sudo systemctl reload nginx
```

## ✅ Проверка работы

### Быстрая проверка через curl:
```bash
curl -N https://dpstracker.ru/api/sse
```

Должны увидеть:
```
data: {"type":"connected","connectionId":"...","timestamp":"..."}
```

### Проверка в браузере:
1. Откройте https://dpstracker.ru
2. Откройте консоль (F12)
3. Вы должны увидеть: "✅ SSE подключено"
4. Статус должен показывать "Real-time ON"

### Тест real-time:
1. Откройте сайт в двух браузерах
2. Создайте маркер в одном
3. Он должен появиться во втором автоматически

## 🔍 Если не работает

### Проверьте логи:
```bash
pm2 logs dps-tracker --lines 50
```

### Проверьте, что нет ошибок 504:
```bash
sudo tail -f /var/log/nginx/error.log
```

### Убедитесь, что добавили в nginx:
- `proxy_buffering off;`
- `proxy_set_header X-Accel-Buffering "no";`

## 🎯 Результат

После этих изменений у вас будет:
- ✅ Real-time обновления маркеров
- ✅ Автоматическое переподключение
- ✅ Никаких проблем с nginx и портами
- ✅ Проще отладка и мониторинг

## 📝 Тестовая страница

Откройте в браузере:
```
https://dpstracker.ru/test-sse.html
```

Эта страница покажет:
- Статус подключения
- Все входящие события
- Возможность отправить тестовое событие

---

**Вопросы?** Проверьте файл `SSE-DEPLOYMENT.md` для подробной документации.
