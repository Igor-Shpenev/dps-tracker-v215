# 🚨 DPS Tracker - Interactive Real-time Traffic Map

![Version](https://img.shields.io/badge/version-1.78-blue)
![Next.js](https://img.shields.io/badge/Next.js-15.5.6-black)
![License](https://img.shields.io/badge/license-MIT-green)

**DPS Tracker** - интерактивная карта с метками ДПС, ДТП и других дорожных событий в реальном времени.

[🌐 Live Demo](https://dpstracker.ru) | [📱 Telegram Bot](https://t.me/YourDPSBot) | [📖 Documentation](./docs)

---

## ✨ Возможности

### 🗺️ Интерактивная карта
- **Real-time обновления** через WebSocket
- **Различные типы меток:** ДПС, ДТП, SOS, Другие события
- **Подтипы ДПС:** Посты, патрули, камеры, радары, блокпосты
- **Красивые анимированные маркеры** с плавной пульсацией
- **Множество стилей карт:** стандарт, спутник, темная, улицы

### 🔔 Уведомления
- **Telegram бот** с уведомлениями на маршрутах
- **Push-уведомления** в браузере
- **Мультиязычность:** Русский и Английский
- **Геокодинг адресов:** "на перекрёстке ул. Кирова и Ленина"
- **Настройка фильтров** по типам событий
- **Тихие часы** и расписание уведомлений

### 🎯 Геймификация
- **Система уровней** и опыта
- **Достижения** и награды
- **Рейтинг надежности** пользователей
- **Ежедневные квесты**
- **Таблица лидеров**

### 🛣️ Маршруты
- **Создание маршрутов** с точками
- **Мониторинг событий** на маршруте
- **Уведомления** о ДПС и ДТП
- **Визуализация** на карте

### 🔐 Авторизация
- **Telegram OAuth** для входа
- **Система разрешений** для действий
- **Профили пользователей** со статистикой

---

## 🚀 Технологии

### Frontend
- **Next.js 15.5.6** - React фреймворк
- **TypeScript** - типизация
- **Tailwind CSS** - стилизация
- **shadcn/ui** - UI компоненты
- **MapLibre GL** - интерактивные карты
- **Socket.io Client** - WebSocket клиент
- **Framer Motion** - анимации

### Backend
- **Next.js API Routes** - REST API
- **Prisma ORM** - работа с БД
- **MySQL / SQLite** - база данных
- **Socket.io** - WebSocket сервер
- **Telegram Bot API** - интеграция бота
- **Nominatim API** - reverse geocoding

### Инфраструктура
- **PM2** - управление процессами
- **Node.js 18+** - runtime
- **Bun** - package manager

---

## 📦 Установка

### Предварительные требования
- Node.js 18+
- MySQL или SQLite
- Telegram Bot Token

### Быстрая установка (Production)

```bash
# 1. Клонировать репозиторий
git clone https://github.com/Igor-Shpenev/dps-tracker-v178.git
cd dps-tracker-v178

# 2. Настроить переменные окружения
cp .env.production.example .env.production
# Отредактируйте .env.production с вашими данными

# 3. Запустить установку
chmod +x install.sh
./install.sh
```

### Разработка (Development)

```bash
# 1. Установить зависимости
bun install

# 2. Настроить .env файл
cp .env.example .env
# Добавьте DATABASE_URL и другие параметры

# 3. Инициализировать базу данных
bunx prisma migrate dev

# 4. Запустить dev сервер
bun run dev
```

---

## ⚙️ Конфигурация

### Переменные окружения

```env
# Приложение
NODE_ENV=production
PORT=10000
NEXT_PUBLIC_SITE_URL=https://your-domain.com

# База данных
DATABASE_URL="mysql://user:password@localhost:3306/database"

# Telegram Bot
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_BOT_USERNAME=YourBot

# JWT
JWT_SECRET=your_secret_key

# WebSocket
NEXT_PUBLIC_SOCKET_URL=wss://your-domain.com:3001
SOCKET_PORT=3001

# Push Notifications (опционально)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your_public_key
VAPID_PRIVATE_KEY=your_private_key
VAPID_EMAIL=mailto:admin@your-domain.com
```

### Порты

- **10000** - Next.js приложение
- **3001** - WebSocket сервер

### Открытие портов (если используется firewall)

```bash
sudo ufw allow 10000/tcp
sudo ufw allow 3001/tcp
sudo ufw reload
```

---

## 🎮 Использование

### Добавление метки на карту
1. Нажмите на карту в нужной точке
2. Выберите тип события (ДПС, ДТП, SOS, Другое)
3. Для ДПС выберите подтип (пост, патруль, камера и т.д.)
4. Добавьте описание (опционально)
5. Подтвердите создание метки

### Создание маршрута
1. Перейдите во вкладку "Маршруты"
2. Нажмите "Создать маршрут"
3. Кликайте на карту для добавления точек
4. Введите название маршрута
5. Сохраните маршрут
6. Включите уведомления для получения алертов

### Telegram Bot
1. Откройте [@YourDPSBot](https://t.me/YourDPSBot)
2. Нажмите `/start`
3. Авторизуйтесь через Web App
4. Настройте уведомления

---

## 🏗️ Архитектура

### Структура проекта

```
dps-tracker/
├── src/
│   ├── app/                    # Next.js pages & API routes
│   │   ├── api/               # Backend endpoints
│   │   │   ├── markers/       # CRUD для меток
│   │   │   ├── routes/        # Маршруты
│   │   │   ├── auth/          # Авторизация
│   │   │   └── telegram-webhook/ # Telegram webhook
│   │   ├── page.tsx           # Главная страница
│   │   └── layout.tsx         # Layout
│   ├── components/            # React компоненты
│   │   ├── MapComponent.tsx   # Карта
│   │   ├── SettingsPanel.tsx  # Настройки
│   │   ├── MarkerFormModal.tsx # Создание меток
│   │   └── ui/                # shadcn компоненты
│   ├── lib/                   # Утилиты и контексты
│   │   ├── i18n-context.tsx   # Локализация
│   │   ├── geocoding.ts       # Reverse geocoding
│   │   ├── telegram-bot-messages.ts # Переводы бота
│   │   └── marker-utils.ts    # Утилиты для меток
│   └── hooks/                 # Custom hooks
│       └── useWebSocket.ts    # WebSocket hook
├── server/
│   └── websocket-server.js    # WebSocket сервер
├── prisma/
│   └── schema.prisma          # Database schema
├── public/                    # Статические файлы
├── scripts/                   # Скрипты для деплоя
└── ecosystem.config.js        # PM2 конфигурация
```

### Database Schema

```prisma
model User {
  id               String
  telegramId       String?
  username         String
  language         String @default("ru") // NEW!
  level            Int @default(1)
  reliabilityScore Int @default(50)
  // ...
}

model Marker {
  id          String
  type        MarkerType // dps, accident, sos, other
  subtype     String?    // post, patrol, camera, etc.
  lat         Float
  lng         Float
  description String?
  // ...
}

model Route {
  id            String
  name          String
  points        String // JSON
  notifications Boolean
  // ...
}
```

---

## 🎨 Скриншоты

### Главная страница
![Map View](./docs/screenshots/map.png)

### Создание метки
![Marker Creation](./docs/screenshots/marker-form.png)

### Настройки
![Settings](./docs/screenshots/settings.png)

### Telegram Bot
![Telegram Bot](./docs/screenshots/telegram.png)

---

## 🔄 WebSocket Events

### Client → Server
```javascript
// Подключение пользователя
socket.emit('user:join', { userId, userName });

// Создание метки
socket.emit('marker:create', markerData);

// Подтверждение метки
socket.emit('marker:confirm', { markerId, userId });
```

### Server → Client
```javascript
// Новая метка создана
socket.on('marker:created', (marker) => {});

// Метка обновлена
socket.on('marker:updated', (marker) => {});

// Метка удалена
socket.on('marker:deleted', ({ id }) => {});

// Обновление статистики
socket.on('stats:update', (stats) => {});
```

---

## 🌍 Локализация

Поддерживаемые языки:
- 🇷🇺 Русский (ru)
- 🇬🇧 English (en)

### Добавление нового языка

1. Обновите `src/lib/i18n-context.tsx`:
```typescript
const translations = {
  ru: { /* ... */ },
  en: { /* ... */ },
  de: { /* ... */ }, // Новый язык
};
```

2. Обновите `src/lib/telegram-bot-messages.ts`:
```typescript
export const botMessages = {
  ru: { /* ... */ },
  en: { /* ... */ },
  de: { /* ... */ }, // Новый язык
};
```

---

## 📱 Telegram Bot

### Команды
- `/start` - Главное меню
- `/help` - Помощь
- `/profile` - Ваш профиль
- `/stats` - Статистика

### Настройка Webhook

```bash
# Установка webhook
node scripts/setup-telegram-webhook.js

# Проверка webhook
curl https://api.telegram.org/bot<TOKEN>/getWebhookInfo
```

---

## 🚢 Деплой

### На VPS (Ubuntu/Debian)

```bash
# 1. Загрузите проект
git clone https://github.com/Igor-Shpenev/dps-tracker-v178.git
cd dps-tracker-v178

# 2. Настройте .env.production
cp .env.production.example .env.production
nano .env.production

# 3. Запустите установку
./install.sh

# 4. Проверьте статус
pm2 list
pm2 logs
```

### PM2 команды

```bash
# Перезапуск
pm2 restart dps-tracker
pm2 restart dps-websocket

# Логи
pm2 logs dps-tracker
pm2 logs dps-websocket

# Остановка
pm2 stop all

# Удаление
pm2 delete all
```

---

## 🐛 Troubleshooting

### База данных не подключается
```bash
# Проверьте DATABASE_URL в .env
# Убедитесь что MySQL запущен
sudo systemctl status mysql

# Запустите миграции
bunx prisma migrate deploy
```

### WebSocket не работает
```bash
# Проверьте что порт 3001 открыт
sudo netstat -tulpn | grep 3001

# Откройте порт если нужно
sudo ufw allow 3001/tcp

# Проверьте логи
pm2 logs dps-websocket
```

### Telegram Bot не отвечает
```bash
# Проверьте токен
curl https://api.telegram.org/bot<TOKEN>/getMe

# Проверьте webhook
node scripts/setup-telegram-webhook.js
```

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

**Igor Shpenev**
- GitHub: [@Igor-Shpenev](https://github.com/Igor-Shpenev)
- Website: [dpstracker.ru](https://dpstracker.ru)

---

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) - React framework
- [MapLibre GL](https://maplibre.org/) - Open-source maps
- [OpenStreetMap](https://www.openstreetmap.org/) - Map data
- [Nominatim](https://nominatim.org/) - Geocoding
- [shadcn/ui](https://ui.shadcn.com/) - UI components
- [Telegram Bot API](https://core.telegram.org/bots/api) - Bot integration

---

## 📞 Support

If you have any questions or need help, please:
- Open an [Issue](https://github.com/Igor-Shpenev/dps-tracker-v178/issues)
- Contact: [@dpstracker_support](https://t.me/dpstracker_support)
- Email: support@dpstracker.ru

---

<div align="center">

**Made with ❤️ by [Igor Shpenev](https://github.com/Igor-Shpenev)**

**🤖 Generated with [Same](https://same.new)**

</div>
