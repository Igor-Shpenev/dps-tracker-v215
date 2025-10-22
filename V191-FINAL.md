# 🚀 DPS Tracker v191 - Финальная версия с исправлениями

## ✅ Что исправлено в v191

### 1. **Админ-панель**
- Исправлен вход в админку
- Пароль: `dps_admin_2025_secure`
- Добавлена обработка Enter для быстрого входа

### 2. **WebSocket подключение**
- Исправлено подключение для продакшена (WSS)
- WebSocket теперь работает для всех пользователей
- Улучшена обработка переподключений

### 3. **Переводы аналитики**
- Добавлены переводы для:
  - "Почасовая статистика"
  - "Ежедневная статистика"
  - "По типам меток"

## 📥 Установка на сервер

### Шаг 1: Загрузите архив

```bash
# На локальной машине
scp dps-tracker-v191-fixed.zip dps_user@ваш-сервер:/var/www/dps_user/data/www/dpstracker.ru/
```

### Шаг 2: Подключитесь к серверу

```bash
ssh dps_user@ваш-сервер
cd /var/www/dps_user/data/www/dpstracker.ru
```

### Шаг 3: Распакуйте архив

```bash
# Сохраните старую версию (опционально)
cp -r . ../backup-v190

# Распакуйте новую версию
unzip -o dps-tracker-v191-fixed.zip
```

### Шаг 4: Запустите скрипт исправлений

```bash
chmod +x fix-v191-issues.sh
./fix-v191-issues.sh
```

## 🔧 Настройка WebSocket (ВАЖНО!)

Для работы WebSocket необходимо настроить nginx:

### Вариант 1: Через Nginx (рекомендуется)

Отредактируйте конфигурацию nginx:

```bash
sudo nano /etc/nginx/sites-available/dpstracker.ru
```

Добавьте в блок `server`:

```nginx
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
    proxy_buffering off;
}
```

Перезагрузите nginx:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

### Вариант 2: Прямое подключение

Откройте порт 3001:

```bash
sudo ufw allow 3001
```

## 🧪 Проверка работы

### 1. Проверьте PM2 процессы

```bash
pm2 status
```

Должны быть запущены:
- `dps-tracker-app` - статус `online`
- `dps-tracker-websocket` - статус `online`

### 2. Проверьте логи

```bash
pm2 logs --lines 50
```

### 3. Тестирование функций

1. **Админка**:
   - Перейдите на https://dpstracker.ru/admin
   - Введите пароль: `dps_admin_2025_secure`
   - Нажмите Enter или кнопку "Войти"

2. **WebSocket**:
   - Откройте настройки на сайте
   - Проверьте раздел "WebSocket Real-time статус"
   - Должно быть: ✅ Подключен

3. **Переводы**:
   - В настройках откройте статистику уведомлений
   - Проверьте, что все заголовки на русском языке

## 🐛 Решение проблем

### Если админка не открывается

```bash
# Проверьте логи
pm2 logs dps-tracker-app | grep -i admin

# Перезапустите приложение
pm2 restart dps-tracker-app
```

### Если WebSocket оффлайн

```bash
# Проверьте, запущен ли WebSocket сервер
pm2 status dps-tracker-websocket

# Проверьте порт
sudo lsof -i:3001

# Перезапустите WebSocket
pm2 restart dps-tracker-websocket

# Проверьте логи
pm2 logs dps-tracker-websocket --lines 100
```

### Если нет переводов

```bash
# Пересоберите приложение
npm run build
pm2 restart dps-tracker-app
```

## 📊 Мониторинг

### Команды для мониторинга

```bash
# Общий статус
pm2 status

# Мониторинг в реальном времени
pm2 monit

# Логи в реальном времени
pm2 logs --lines 100

# Информация о процессах
pm2 info dps-tracker-app
pm2 info dps-tracker-websocket
```

## ✅ Чек-лист после установки

- [ ] Сайт открывается: https://dpstracker.ru
- [ ] Можно войти в админку с паролем `dps_admin_2025_secure`
- [ ] WebSocket показывает статус "Подключен" в настройках
- [ ] Переводы отображаются корректно на русском языке
- [ ] Настройки открываются без белого экрана
- [ ] Подсказки на метках не мигают при наведении
- [ ] Telegram бот отправляет только одно уведомление на событие
- [ ] Авторизация сохраняется после входа

## 🆘 Поддержка

Если остались проблемы:

1. Сохраните логи:
```bash
pm2 logs --lines 500 > debug-logs.txt
```

2. Проверьте конфигурацию nginx:
```bash
nginx -T > nginx-config.txt
```

3. Обратитесь в поддержку с этими файлами: support@same.new

---

**Версия**: v191
**Дата**: Октябрь 2025
**Статус**: Production Ready

🎉 **Все критические проблемы исправлены!**
