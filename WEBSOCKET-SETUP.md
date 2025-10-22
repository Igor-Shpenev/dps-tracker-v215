# 🔌 Настройка WebSocket сервера для DPS Tracker

## ✅ Что настроено:

### Порты:
- **Next.js приложение**: порт `10000` ✅
- **WebSocket сервер**: порт `3001` ✅ (новый)

Порты **НЕ конфликтуют** - работают параллельно!

---

## 🚀 Как обновить на сервере:

### 1️⃣ Загрузите обновленный проект на сервер

### 2️⃣ Перезапустите PM2:
```bash
cd /var/www/dps_user/data/www/dpstracker.ru
pm2 delete all
pm2 start ecosystem.config.js
pm2 save
```

### 3️⃣ Проверьте что оба процесса запущены:
```bash
pm2 list
```

Должно быть:
```
┌─────┬──────────────────┬─────────┬─────────┬──────────┐
│ id  │ name             │ status  │ cpu     │ memory   │
├─────┼──────────────────┼─────────┼─────────┼──────────┤
│ 0   │ dps-tracker      │ online  │ 0%      │ 45.2mb   │
│ 1   │ dps-websocket    │ online  │ 0%      │ 12.5mb   │
└─────┴──────────────────┴─────────┴─────────┴──────────┘
```

### 4️⃣ ВАЖНО! Откройте порт 3001 в фаерволе:

**Если используете UFW:**
```bash
sudo ufw allow 3001/tcp
sudo ufw reload
```

**Или в ISPmanager:**
- Перейдите в раздел "Фаервол" или "Firewall"
- Добавьте правило: Разрешить TCP порт 3001

---

## 🔍 Проверка работы:

### 1. Проверьте логи WebSocket:
```bash
pm2 logs dps-websocket
```

Должно быть:
```
✅ WebSocket сервер запущен на порту 3001
```

### 2. На сайте должно появиться:
```
🟢 Online | Real-time
```

Вместо:
```
🔴 Offline | websocket error
```

---

## 🎯 Что дает WebSocket:

✅ **Real-time обновления** - новые метки появляются сразу у всех
✅ **Счетчик онлайн** - видно сколько людей на карте
✅ **Без обновления страницы** - все работает автоматически

---

## ❓ Если WebSocket не работает:

### Проверка 1: Порт открыт?
```bash
sudo netstat -tulpn | grep 3001
```

### Проверка 2: Процесс запущен?
```bash
pm2 list | grep websocket
```

### Проверка 3: Ошибки в логах?
```bash
pm2 logs dps-websocket --err
```

---

## 💡 Опционально (но не обязательно):

Если у вас есть Nginx - можно настроить проксирование WebSocket через основной порт 10000:

```nginx
# В конфигурации Nginx для dpstracker.ru
location /socket.io/ {
    proxy_pass http://localhost:3001;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
}
```

Тогда URL WebSocket будет: `wss://dpstracker.ru/socket.io`
(но текущая настройка с портом 3001 тоже отлично работает!)
