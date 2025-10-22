# 🚀 DPS Tracker - Быстрое развертывание

## 📦 Архив готов к развертыванию!

**Файл**: `dps-tracker-deploy.zip` (264KB)

---

## 🔧 Конфигурация

### База данных MySQL
```
Имя БД: dps_bd
Пользователь: dps_bd_user
Пароль: uC4rZ1tY7dTyG235S
Хост: localhost
Порт: 3306
```

### Telegram Bot
```
Токен: 8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY
Username: @YourDPSBot
Webhook: https://dpstracker.ru/api/telegram-auth
```

### Сервер
```
Домен: dpstracker.ru
Порт приложения: 10000
Порт WebSocket: 3001
Путь: /var/www/dps_user/data/www/dpstracker.ru
Пользователь: dps_user
```

---

## 📤 Шаг 1: Загрузка на сервер

```bash
# Локально
scp dps-tracker-deploy.zip dps_user@dpstracker.ru:/var/www/dps_user/data/www/dpstracker.ru/
```

## 📥 Шаг 2: Распаковка

```bash
# На сервере
cd /var/www/dps_user/data/www/dpstracker.ru
unzip -o dps-tracker-deploy.zip
```

## 🚀 Шаг 3: Установка

**⚠️ ВАЖНО: Не запускайте от root!**

```bash
# Переключитесь на пользователя dps_user
su - dps_user

# Перейдите в директорию
cd /var/www/dps_user/data/www/dpstracker.ru

# Запустите установку
chmod +x install.sh
./install.sh
```

### Альтернатива: Быстрая установка

```bash
chmod +x quick-install.sh
./quick-install.sh
```

---

## ✅ Проверка установки

```bash
# Статус процессов
pm2 status

# Логи
pm2 logs

# Проверка портов
lsof -i:10000  # Приложение
lsof -i:3001   # WebSocket

# Проверка сайта
curl http://localhost:10000
```

---

## 🔧 Решение проблем

### Порт 10000 занят

```bash
sudo lsof -ti:10000 | xargs -r sudo kill -9
```

### Приложение не запускается

```bash
./fix-server.sh
```

### База данных не подключается

```bash
# Проверка MySQL
sudo systemctl status mysql

# Проверка подключения
mysql -u dps_bd_user -puC4rZ1tY7dTyG235S dps_bd -e "SELECT 1"
```

### Telegram webhook не работает

```bash
curl -X POST "https://api.telegram.org/bot8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://dpstracker.ru/api/telegram-auth"}'
```

---

## 📊 Управление через PM2

```bash
pm2 status          # Статус процессов
pm2 logs            # Просмотр логов
pm2 restart all     # Перезапуск
pm2 stop all        # Остановка
pm2 delete all      # Удаление процессов
pm2 save            # Сохранение конфигурации
```

---

## 📝 Что включено в архив

✅ Исходный код (src/)
✅ Конфигурации (package.json, tsconfig.json, etc.)
✅ Prisma схема и миграции
✅ WebSocket сервер
✅ Скрипты деплоя и установки
✅ PM2 конфигурация
✅ Production окружение (.env.production)
✅ Документация (DEPLOYMENT.md)

---

## ⚠️ Важные замечания

1. **Не запускайте скрипты от root** - используйте пользователя `dps_user`
2. **Порт 10000 должен быть свободен** - скрипт автоматически убивает процессы
3. **MySQL должен быть запущен** - проверьте перед установкой
4. **Node.js 18+** требуется для работы приложения
5. **PM2 должен быть установлен** глобально

---

## 🆘 Поддержка

Полная документация: `DEPLOYMENT.md`

### Команды для диагностики

```bash
# Проверка окружения
node -v
npm -v
pm2 -v

# Проверка портов
netstat -tulpn | grep :10000
netstat -tulpn | grep :3001

# Проверка процессов
ps aux | grep node
ps aux | grep next

# Логи приложения
tail -f logs/app-combined.log
tail -f logs/ws-combined.log
```

---

## 🎯 Следующие шаги после установки

1. ✅ Проверьте доступность сайта: https://dpstracker.ru
2. ✅ Протестируйте авторизацию через Telegram
3. ✅ Проверьте WebSocket соединение
4. ✅ Создайте тестовую метку
5. ✅ Проверьте уведомления бота

---

**Версия**: v188
**Дата**: Октябрь 2025
**Автор**: Same.new
