# 🚀 Быстрый старт с MySQL

## Вариант 1: Автоматическая настройка (Рекомендуется)

```bash
# 1. Убедитесь, что MySQL запущен
sudo systemctl start mysql

# 2. Создайте базу данных вручную (один раз)
sudo mysql -u root -p
```

```sql
CREATE DATABASE dps_bd CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'dps_bd_user'@'localhost' IDENTIFIED BY 'uC4rZ1tY7dTyG235S';
GRANT ALL PRIVILEGES ON dps_bd.* TO 'dps_bd_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

```bash
# 3. Запустите автоматическую настройку
./setup-mysql.sh

# 4. Запустите приложение
npm run dev
```

✅ **Готово!** Откройте http://localhost:3000

---

## Вариант 2: Ручная настройка

### Шаг 1: Подготовка базы данных

```bash
# Создайте базу данных (если еще не создана)
sudo mysql -u root -p
```

```sql
CREATE DATABASE dps_bd CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'dps_bd_user'@'localhost' IDENTIFIED BY 'uC4rZ1tY7dTyG235S';
GRANT ALL PRIVILEGES ON dps_bd.* TO 'dps_bd_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

### Шаг 2: Установка зависимостей

```bash
npm install
```

### Шаг 3: Настройка базы данных

```bash
# Вариант A: Одной командой (быстро)
npm run db:setup

# Вариант B: Пошагово
npx prisma generate          # Генерация Prisma Client
npx prisma migrate deploy    # Применение миграций
npm run db:init              # Инициализация данных
```

### Шаг 4: Запуск приложения

```bash
# Только Next.js
npm run dev

# С WebSocket сервером
npm run dev:all
```

---

## Полезные команды

### База данных

```bash
npm run db:studio      # Открыть Prisma Studio
npm run db:migrate     # Применить миграции
npm run db:generate    # Сгенерировать Prisma Client
npm run db:reset       # Сбросить базу (ОСТОРОЖНО!)
```

### Проверка базы

```bash
# Войти в MySQL
mysql -u dps_bd_user -p dps_bd
# Пароль: uC4rZ1tY7dTyG235S

# Показать таблицы
SHOW TABLES;

# Посмотреть пользователей
SELECT * FROM users;

# Выйти
EXIT;
```

### Приложение

```bash
npm run dev              # Режим разработки
npm run build            # Сборка production
npm run start            # Запуск production
npm run dev:all          # Dev + WebSocket
```

---

## Проверка установки

### 1. Проверить MySQL

```bash
systemctl status mysql
```

### 2. Проверить подключение

```bash
mysql -u dps_bd_user -p dps_bd
```

### 3. Проверить таблицы

```sql
SHOW TABLES;
```

Должны быть таблицы:
- users
- markers
- marker_confirmations
- achievements
- user_achievements
- daily_quests
- routes
- push_subscriptions
- city_stats
- notifications
- user_notification_settings

### 4. Проверить достижения

```sql
SELECT COUNT(*) FROM achievements;
```

Должно быть 10 достижений.

---

## Что делает каждая команда

| Команда | Описание |
|---------|----------|
| `npx prisma generate` | Создает TypeScript клиент для работы с БД |
| `npx prisma migrate deploy` | Применяет миграции к базе данных |
| `npm run db:init` | Добавляет начальные данные (достижения) |
| `npm run db:studio` | Открывает веб-интерфейс для работы с БД |
| `./setup-mysql.sh` | Автоматически выполняет все шаги настройки |

---

## Структура базы данных

```
dps_bd (база данных)
├── users (пользователи)
├── markers (метки на карте)
├── marker_confirmations (подтверждения меток)
├── achievements (достижения)
├── user_achievements (достижения пользователей)
├── daily_quests (ежедневные квесты)
├── routes (маршруты)
├── push_subscriptions (push уведомления)
├── city_stats (статистика городов)
├── notifications (история уведомлений)
└── user_notification_settings (настройки уведомлений)
```

---

## Решение проблем

### MySQL не запускается

```bash
sudo systemctl start mysql
sudo systemctl enable mysql
```

### Ошибка подключения

```bash
# Проверить пользователя
sudo mysql -u root -p
```

```sql
SELECT user, host FROM mysql.user WHERE user = 'dps_bd_user';
SHOW GRANTS FOR 'dps_bd_user'@'localhost';
```

### Ошибка миграции

```bash
# Посмотреть статус
npx prisma migrate status

# Создать новую миграцию
npx prisma migrate dev --name init_mysql

# Сбросить и заново
npx prisma migrate reset
```

### Таблицы не создались

```bash
# Применить миграции заново
npx prisma migrate deploy

# Или создать новую
npx prisma migrate dev
```

---

## Первый запуск

После настройки:

1. **Откройте приложение**: http://localhost:3000
2. **Выберите город**: Москва (по умолчанию)
3. **Войдите через Telegram**: Кнопка "Войти" в настройках
4. **Добавьте первую метку**: Нажмите на карту

---

## Полная документация

📚 **MYSQL-SETUP.md** - подробная документация по настройке и использованию MySQL

---

## Поддержка

Если что-то не работает:

1. Проверьте логи MySQL: `sudo tail -f /var/log/mysql/error.log`
2. Проверьте статус миграций: `npx prisma migrate status`
3. Используйте Prisma Studio: `npm run db:studio`
4. Проверьте .env файл: должен содержать правильный DATABASE_URL
