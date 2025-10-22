# 🚨 ВЕБСОКЕТ ОФФЛАЙН - КАК ИСПРАВИТЬ

## 📁 Скачайте эти файлы на сервер:

Я создал 5 файлов для диагностики и исправления:

1. **БЫСТРОЕ-ИСПРАВЛЕНИЕ-WS-v2.md** - краткая инструкция
2. **ДИАГНОСТИКА-ВЕБСОКЕТА.md** - подробная инструкция
3. **diagnose-ws.sh** - скрипт диагностики
4. **fix-websocket-now.sh** - скрипт автоматического исправления
5. **test-ws-connection.js** - скрипт тестирования подключения

## ⚡ САМОЕ БЫСТРОЕ РЕШЕНИЕ

На вашем сервере выполните:

```bash
# Перейдите в директорию проекта
cd /var/www/dps_user/data/www/dpstracker.ru

# Сделайте скрипты исполняемыми
chmod +x diagnose-ws.sh fix-websocket-now.sh

# Запустите диагностику
bash diagnose-ws.sh

# Если нашлись проблемы, запустите исправление
bash fix-websocket-now.sh
```

## 🎯 ОСНОВНАЯ ПРИЧИНА

**99% проблем с WebSocket - это неправильная конфигурация Nginx!**

Проверьте файл конфигурации Nginx:

```bash
# Откройте конфигурацию (обычно один из этих файлов):
nano /etc/nginx/sites-available/dpstracker.ru
# или
nano /etc/nginx/conf.d/dpstracker.ru.conf
```

Убедитесь что есть блок для WebSocket **ПЕРЕД** `location /`:

```nginx
location /ws/ {
    proxy_pass http://127.0.0.1:3002;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    # ... остальные настройки
}
```

После изменений:
```bash
nginx -t              # Проверка
systemctl reload nginx # Перезагрузка
```

## 📊 КАК ПРОВЕРИТЬ ЧТО ВСЕ РАБОТАЕТ

### Способ 1: Автоматический тест
```bash
node test-ws-connection.js
```

Должно вывести:
```
✅ Локальное подключение успешно!
✅ Production подключение успешно!
✅ Все тесты пройдены!
```

### Способ 2: Через браузер
1. Откройте https://dpstracker.ru
2. Нажмите F12 (откроется консоль)
3. Ищите сообщение: `✅ WebSocket подключен`

## 🔧 ЧТО ПРОВЕРИТЬ ВРУЧНУЮ

1. **PM2 процессы работают?**
   ```bash
   pm2 status
   ```
   Оба должны быть `online`

2. **Порт 3002 слушает?**
   ```bash
   netstat -tlnp | grep 3002
   ```
   Должна быть строка с `:3002`

3. **WebSocket сервер отвечает?**
   ```bash
   curl http://localhost:3002/ws/socket.io/
   ```
   Не должно быть "Connection refused"

4. **Nginx запущен?**
   ```bash
   systemctl status nginx
   ```
   Должен быть `active (running)`

## 🆘 ЕСЛИ НИЧЕГО НЕ ПОМОГАЕТ

Пришлите мне результаты этих команд:

```bash
# 1. Статус процессов
pm2 status

# 2. Логи WebSocket
pm2 logs dps-tracker-websocket --lines 30 --nostream

# 3. Проверка порта
netstat -tlnp | grep 3002

# 4. Статус Nginx
systemctl status nginx

# 5. Полная диагностика
bash diagnose-ws.sh
```

## 💡 ЧАСТЫЕ ОШИБКИ

| Ошибка | Причина | Решение |
|--------|---------|---------|
| `Connection refused` | WebSocket сервер не запущен | `pm2 restart dps-tracker-websocket` |
| `400 Bad Request` | Nginx не передает WebSocket заголовки | Исправьте конфигурацию Nginx |
| `net::ERR_SSL_PROTOCOL_ERROR` | Проблема с SSL | Проверьте сертификат |
| `Timeout` | Firewall блокирует | Проверьте `iptables -L -n` |

## 📞 НУЖНА ПОМОЩЬ?

1. Запустите полную диагностику:
   ```bash
   bash diagnose-ws.sh > diagnose.txt
   ```

2. Отправьте мне файл `diagnose.txt`

3. Или покажите скриншот вывода команды `pm2 logs dps-tracker-websocket`

---

**После исправления обязательно протестируйте:**
```bash
node test-ws-connection.js
```
