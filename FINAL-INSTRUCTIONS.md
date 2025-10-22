# 🎉 DPS Tracker - Архив для деплоя готов!

## 📦 Созданные файлы

### Основной архив
- **dps-tracker-deploy.zip** (264KB) - Готовый к развертыванию архив

### Документация
- **README-DEPLOY.md** - Краткое руководство по развертыванию
- **DEPLOYMENT.md** - Полная документация по установке

### Скрипты установки
- **install.sh** - Полная автоматическая установка
- **quick-install.sh** - Быстрая переустановка
- **fix-server.sh** - Исправление проблем с сервером

### Конфигурация
- **.env.production** - Production окружение с MySQL
- **ecosystem.config.js** - PM2 конфигурация

---

## 🚀 Быстрый старт

### 1. Загрузите архив на сервер

```bash
scp dps-tracker-deploy.zip dps_user@dpstracker.ru:/var/www/dps_user/data/www/dpstracker.ru/
```

### 2. Подключитесь к серверу

```bash
ssh dps_user@dpstracker.ru
cd /var/www/dps_user/data/www/dpstracker.ru
```

### 3. Распакуйте архив

```bash
unzip -o dps-tracker-deploy.zip
```

### 4. Запустите установку

```bash
chmod +x install.sh
./install.sh
```

---

## ✅ Что сделано

### ✔️ Исправлены все прошлые ошибки:
- Относительные импорты вместо @/ алиасов
- Скрипт fix-imports.js для автоматического исправления
- Не требуется root доступ
- Автоматическое освобождение порта 10000
- Production сборка не включена (будет собрана на сервере)

### ✔️ Конфигурация MySQL:
- База данных: dps_bd
- Пользователь: dps_bd_user
- Пароль: uC4rZ1tY7dTyG235S

### ✔️ Telegram Bot:
- Токен: 8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY
- Webhook: https://dpstracker.ru/api/telegram-auth
- Автоматическая настройка в install.sh

### ✔️ PM2 конфигурация:
- dps-tracker-app (порт 10000)
- dps-tracker-websocket (порт 3001)
- Автоматический restart
- Логирование в ./logs/

---

## 📋 Что делает install.sh

1. ✅ Проверяет пользователя (не root)
2. ✅ Убивает все процессы на порту 10000
3. ✅ Останавливает PM2 процессы
4. ✅ Создает необходимые директории
5. ✅ Устанавливает production зависимости
6. ✅ Исправляет импорты на относительные
7. ✅ Настраивает environment (.env)
8. ✅ Генерирует Prisma Client
9. ✅ Выполняет миграции БД
10. ✅ Собирает Next.js приложение
11. ✅ Настраивает права доступа
12. ✅ Конфигурирует Telegram webhook
13. ✅ Запускает PM2 процессы
14. ✅ Проверяет статус приложения

---

## 🔧 Решение проблем

### Порт 10000 занят
```bash
sudo lsof -ti:10000 | xargs -r sudo kill -9
```

### Запустить fix-server.sh
```bash
./fix-server.sh
```

### Быстрая переустановка
```bash
./quick-install.sh
```

---

## 📞 После установки

### Проверка статуса
```bash
pm2 status
pm2 logs
```

### Проверка сайта
```bash
curl http://localhost:10000
# или
curl https://dpstracker.ru
```

### Проверка webhook
```bash
curl "https://api.telegram.org/bot8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY/getWebhookInfo"
```

---

## 🎯 Итоговая структура архива

```
dps-tracker-deploy.zip
 src/                      # Исходный код приложения
 public/                   # Статические файлы
 prisma/                   # Схема БД и миграции
 server/                   # WebSocket сервер
 scripts/                  # Утилиты и скрипты
 package.json              # Зависимости
 tsconfig.json             # TypeScript конфигурация
 next.config.js            # Next.js конфигурация
 .env.production           # Production окружение
 ecosystem.config.js       # PM2 конфигурация
 install.sh                # Скрипт полной установки
 quick-install.sh          # Скрипт быстрой установки
 fix-server.sh             # Скрипт исправления проблем
 DEPLOYMENT.md             # Полная документация
 README-DEPLOY.md          # Краткое руководство
```

---

## ⚠️ Важно!

1. **НЕ запускайте от root!** Используйте пользователя dps_user
2. **MySQL должен быть запущен** перед установкой
3. **Node.js 18+** требуется
4. **Порты 10000 и 3001** должны быть доступны
5. **PM2 должен быть установлен** глобально

---

## 🎉 Готово!


**Размер**: 264KB
**Версия**: v189
**Дата**: Октябрь 2025

---

**Следующие шаги**:
1. Загрузите архив на сервер
2. Распакуйте
3. Запустите ./install.sh
4. Проверьте https://dpstracker.ru
5. Протестируйте Telegram бота

**Удачного деплоя! 🚀**
