# 🗄️ Настройка MySQL для DPS Tracker

## Предварительные требования

- MySQL Server 5.7+ или 8.0+
- Node.js 18+
- Установленный npm/bun

## Шаг 1: Подготовка MySQL

### 1.1 Проверка статуса MySQL

```bash
# Проверить, запущен ли MySQL
sudo systemctl status mysql

# Если не запущен, запустить
sudo systemctl start mysql
```

### 1.2 Создание базы данных и пользователя (если еще не создано)

```bash
# Войти в MySQL
sudo mysql -u root -p
```

```sql
-- Создать базу данных
CREATE DATABASE dps_bd CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Создать пользователя
CREATE USER 'dps_bd_user'@'localhost' IDENTIFIED BY 'uC4rZ1tY7dTyG235S';

-- Выдать права
GRANT ALL PRIVILEGES ON dps_bd.* TO 'dps_bd_user'@'localhost';

-- Применить изменения
FLUSH PRIVILEGES;

-- Выйти
EXIT;
```

### 1.3 Проверка подключения

```bash
# Проверить подключение
mysql -u dps_bd_user -p dps_bd
# Введите пароль: uC4rZ1tY7dTyG235S
```

## Шаг 2: Конфигурация проекта

### 2.1 Файл .env уже настроен с:

```env
DATABASE_URL="mysql://dps_bd_user:uC4rZ1tY7dTyG235S@localhost:3306/dps_bd"
```

### 2.2 Проверка schema.prisma

Файл `prisma/schema.prisma` уже настроен на MySQL:

```prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
  relationMode = "prisma"
}
```

## Шаг 3: Применение миграций

### 3.1 Создание миграции (первый раз)

```bash
# Создать новую миграцию для MySQL
npx prisma migrate dev --name init_mysql

# Или сразу применить существующие миграции
npx prisma migrate deploy
```

### 3.2 Генерация Prisma Client

```bash
npx prisma generate
```

## Шаг 4: Инициализация начальных данных

```bash
# Запустить скрипт инициализации
node scripts/init-mysql-db.js
```

Этот скрипт:
- Проверит подключение к MySQL
- Добавит начальные достижения
- Подготовит базу к работе

## Шаг 5: Проверка базы данных

### Через MySQL CLI:

```bash
mysql -u dps_bd_user -p dps_bd
```

```sql
-- Показать все таблицы
SHOW TABLES;

-- Проверить достижения
SELECT * FROM achievements;

-- Выйти
EXIT;
```

### Через Prisma Studio (рекомендуется):

```bash
npx prisma studio
```

Откроется веб-интерфейс на `http://localhost:5555`

## Шаг 6: Запуск приложения

```bash
# Установить зависимости (если еще не установлены)
npm install
# или
bun install

# Запустить в режиме разработки
npm run dev
# или
bun dev
```

## Структура базы данных

После успешной миграции будут созданы следующие таблицы:

### Основные таблицы:
- **users** - пользователи
- **markers** - метки на карте
- **marker_confirmations** - подтверждения меток
- **achievements** - достижения
- **user_achievements** - достижения пользователей
- **daily_quests** - ежедневные квесты
- **routes** - маршруты пользователей
- **push_subscriptions** - push-подписки

### Новые таблицы:
- **city_stats** - статистика выбора городов
- **notifications** - история уведомлений
- **user_notification_settings** - настройки уведомлений пользователей

## Полезные команды

### Миграции:

```bash
# Создать новую миграцию
npx prisma migrate dev --name migration_name

# Применить миграции в production
npx prisma migrate deploy

# Сбросить базу данных (ОСТОРОЖНО!)
npx prisma migrate reset

# Проверить статус миграций
npx prisma migrate status
```

### Работа с данными:

```bash
# Открыть Prisma Studio
npx prisma studio

# Форматировать schema.prisma
npx prisma format

# Валидация schema
npx prisma validate
```

### Резервное копирование:

```bash
# Создать дамп базы данных
mysqldump -u dps_bd_user -p dps_bd > backup_$(date +%Y%m%d_%H%M%S).sql

# Восстановить из дампа
mysql -u dps_bd_user -p dps_bd < backup_file.sql
```

## Решение проблем

### Ошибка подключения к MySQL

```bash
# Проверить, запущен ли MySQL
sudo systemctl status mysql

# Перезапустить MySQL
sudo systemctl restart mysql

# Проверить порт
sudo netstat -tlnp | grep mysql
```

### Ошибка прав доступа

```sql
-- Войти в MySQL как root
sudo mysql -u root -p

-- Переустановить права
GRANT ALL PRIVILEGES ON dps_bd.* TO 'dps_bd_user'@'localhost';
FLUSH PRIVILEGES;
```

### Ошибка миграции

```bash
# Посмотреть статус
npx prisma migrate status

# Пометить миграцию как примененную (если таблицы уже существуют)
npx prisma migrate resolve --applied migration_name

# Сбросить и заново создать базу
npx prisma migrate reset
```

### Проблемы с кодировкой

```sql
-- Проверить кодировку базы данных
SHOW CREATE DATABASE dps_bd;

-- Изменить кодировку (если нужно)
ALTER DATABASE dps_bd CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

## Безопасность

⚠️ **Важно для production:**

1. Измените пароль базы данных
2. Используйте переменные окружения
3. Настройте SSL для MySQL
4. Ограничьте доступ по IP
5. Регулярно делайте резервные копии

```sql
-- Изменить пароль
ALTER USER 'dps_bd_user'@'localhost' IDENTIFIED BY 'новый_надежный_пароль';
FLUSH PRIVILEGES;
```

Затем обновите `.env`:

```env
DATABASE_URL="mysql://dps_bd_user:новый_надежный_пароль@localhost:3306/dps_bd"
```

## Мониторинг

### Проверка размера базы данных:

```sql
SELECT
  table_schema AS 'Database',
  ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS 'Size (MB)'
FROM information_schema.tables
WHERE table_schema = 'dps_bd'
GROUP BY table_schema;
```

### Проверка количества записей:

```sql
SELECT
  table_name AS 'Table',
  table_rows AS 'Rows'
FROM information_schema.tables
WHERE table_schema = 'dps_bd'
ORDER BY table_rows DESC;
```

## Поддержка

Если возникли проблемы:
1. Проверьте логи MySQL: `sudo tail -f /var/log/mysql/error.log`
2. Проверьте подключение: `mysql -u dps_bd_user -p dps_bd`
3. Проверьте миграции: `npx prisma migrate status`
4. Используйте Prisma Studio для визуальной проверки данных
