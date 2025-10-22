// Переводы для Telegram бота

type Language = 'ru' | 'en';

export const botMessages = {
  ru: {
    // Приветствие
    welcome: (firstName: string) => `🎉 *Добро пожаловать в DPS Tracker, ${firstName}!*

🗺️ *DPS Tracker* - это интерактивная карта с метками ДПС, ДТП и других дорожных событий в реальном времени.

*Что вы можете делать:*
📍 Добавлять метки на карту
✅ Подтверждать метки других пользователей
🏆 Получать достижения и повышать уровень
📊 Следить за статистикой
🔔 Получать уведомления о событиях на ваших маршрутах

Используйте меню ниже для навигации 👇`,

    // Уведомления о метках - улучшенные описания местоположения
    markerNotification: {
      appeared: (type: string) => `🚨 *Появилось событие: ${type}*`,
      disappeared: (type: string) => `✅ *Исчезло событие: ${type}*`,
      location: (address: string) => `📍 *Местоположение:* ${address}`,
      description: (desc: string) => `💬 *Описание:* ${desc}`,
      time: (time: string) => `🕐 *Время:* ${time}`,
      viewOnMap: '🗺️ [Смотреть на карте](https://dpstracker.ru)',
      route: (routeName: string) => `📍 *На маршруте:* ${routeName}`,
      nearIntersection: (street1: string, street2: string) => `📍 Возле перекрестка ${street1} и ${street2}`,
      atIntersection: (street1: string, street2: string) => `📍 На перекрестке ${street1} и ${street2}`,
      between: (street1: string, street2: string) => `📍 Между ${street1} и ${street2}`,
      onStreet: (street: string) => `📍 На ${street}`,
    },

    // Типы меток
    markerTypes: {
      dps: 'ДПС',
      'dps.post': 'Стационарный пост ДПС',
      'dps.patrol': 'Патруль ДПС',
      'dps.camera': 'Камера видеофиксации',
      'dps.radar': 'Радар контроля скорости',
      'dps.checkpoint': 'Блокпост',
      accident: 'ДТП/Авария',
      sos: 'SOS - Требуется помощь',
      beer_store: '🍺 Магазин пива 24/7',
      other: 'Другое событие',
    },

    // Кнопки
    buttons: {
      openMap: '🌐 Открыть карту',
      reportMarker: '📍 Сообщить о метке',
      profile: '👤 Профиль',
      stats: '📊 Статистика',
      settings: '⚙️ Настройки',
      help: '❓ Помощь',
      about: 'ℹ️ О проекте',
      back: '⬅️ Назад',
      mainMenu: '🏠 Главное меню',
      notifications: '🔔 Уведомления',
      language: '🌍 Язык',
      login: '🔐 Войти в систему',
    },

    // Сообщения об ошибках
    errors: {
      notAuthenticated: '❌ Вы не авторизованы. Используйте /start для входа.',
      invalidLocation: '❌ Неверное местоположение. Отправьте геолокацию.',
      markerCreationFailed: '❌ Не удалось создать метку. Попробуйте позже.',
      somethingWrong: '❌ Что-то пошло не так. Попробуйте позже.',
    },

    // Успешные действия
    success: {
      markerCreated: '✅ Метка успешно добавлена на карту!',
      settingsUpdated: '✅ Настройки обновлены!',
      notificationsEnabled: '✅ Уведомления включены!',
      notificationsDisabled: '✅ Уведомления отключены!',
      languageChanged: '✅ Язык изменен на русский!',
    },

    // Профиль
    profile: {
      title: '👤 *Ваш профиль*',
      name: 'Имя',
      username: 'Username',
      id: 'ID',
      level: 'Уровень',
      experience: 'Опыт',
      rank: 'Ранг',
      reliability: 'Надёжность',
      markers: 'Создано меток',
      confirmations: 'Подтверждений',
    },

    // Настройки
    settings: {
      title: '⚙️ *Настройки*',
      notifications: '🔔 Уведомления',
      language: '🌍 Язык',
      privacy: '🔒 Приватность',
      notificationsOn: 'Уведомления включены ✅',
      notificationsOff: 'Уведомления отключены ❌',
      currentLanguage: 'Текущий язык: Русский 🇷🇺',
    },

    // Помощь
    help: `📚 *Помощь по использованию бота*

*Основные команды:*
/start - Главное меню
/help - Эта справка
/profile - Ваш профиль
/stats - Статистика

*Как добавить метку:*
1. Нажмите "📍 Сообщить о метке"
2. Выберите тип события
3. Отправьте геолокацию или адрес
4. Добавьте описание (опционально)

*Типы меток:*
👮 *ДПС* - патрули, посты, камеры
🚗 *ДТП* - аварии и происшествия
🆘 *SOS* - экстренные ситуации
⚠️ *Другое* - дорожные работы и прочее

*Остались вопросы?*
Напишите нам: @dpstracker_support`,
  },

  en: {
    // Welcome
    welcome: (firstName: string) => `🎉 *Welcome to DPS Tracker, ${firstName}!*

🗺️ *DPS Tracker* is an interactive map with real-time traffic police, accident and other road event markers.

*What you can do:*
📍 Add markers to the map
✅ Confirm markers from other users
🏆 Earn achievements and level up
📊 Track your statistics
🔔 Get notifications about events on your routes

Use the menu below to navigate 👇`,

    // Marker notifications - improved location descriptions
    markerNotification: {
      appeared: (type: string) => `🚨 *Event appeared: ${type}*`,
      disappeared: (type: string) => `✅ *Event disappeared: ${type}*`,
      location: (address: string) => `📍 *Location:* ${address}`,
      description: (desc: string) => `💬 *Description:* ${desc}`,
      time: (time: string) => `🕐 *Time:* ${time}`,
      viewOnMap: '🗺️ [View on map](https://dpstracker.ru)',
      route: (routeName: string) => `📍 *On route:* ${routeName}`,
      nearIntersection: (street1: string, street2: string) => `📍 Near the intersection of ${street1} and ${street2}`,
      atIntersection: (street1: string, street2: string) => `📍 At the intersection of ${street1} and ${street2}`,
      between: (street1: string, street2: string) => `📍 Between ${street1} and ${street2}`,
      onStreet: (street: string) => `📍 On ${street}`,
    },

    // Marker types
    markerTypes: {
      dps: 'Police',
      'dps.post': 'Stationary police post',
      'dps.patrol': 'Police patrol',
      'dps.camera': 'Speed camera',
      'dps.radar': 'Speed radar',
      'dps.checkpoint': 'Checkpoint',
      accident: 'Accident',
      sos: 'SOS - Help needed',
      beer_store: '🍺 Beer Store 24/7',
      other: 'Other event',
    },

    // Buttons
    buttons: {
      openMap: '🌐 Open map',
      reportMarker: '📍 Report marker',
      profile: '👤 Profile',
      stats: '📊 Statistics',
      settings: '⚙️ Settings',
      help: '❓ Help',
      about: 'ℹ️ About',
      back: '⬅️ Back',
      mainMenu: '🏠 Main menu',
      notifications: '🔔 Notifications',
      language: '🌍 Language',
      login: '🔐 Login',
    },

    // Error messages
    errors: {
      notAuthenticated: '❌ You are not authenticated. Use /start to login.',
      invalidLocation: '❌ Invalid location. Send geolocation.',
      markerCreationFailed: '❌ Failed to create marker. Try again later.',
      somethingWrong: '❌ Something went wrong. Try again later.',
    },

    // Success messages
    success: {
      markerCreated: '✅ Marker successfully added to the map!',
      settingsUpdated: '✅ Settings updated!',
      notificationsEnabled: '✅ Notifications enabled!',
      notificationsDisabled: '✅ Notifications disabled!',
      languageChanged: '✅ Language changed to English!',
    },

    // Profile
    profile: {
      title: '👤 *Your profile*',
      name: 'Name',
      username: 'Username',
      id: 'ID',
      level: 'Level',
      experience: 'Experience',
      rank: 'Rank',
      reliability: 'Reliability',
      markers: 'Markers created',
      confirmations: 'Confirmations',
    },

    // Settings
    settings: {
      title: '⚙️ *Settings*',
      notifications: '🔔 Notifications',
      language: '🌍 Language',
      privacy: '🔒 Privacy',
      notificationsOn: 'Notifications enabled ✅',
      notificationsOff: 'Notifications disabled ❌',
      currentLanguage: 'Current language: English 🇬🇧',
    },

    // Help
    help: `📚 *Bot usage help*

*Main commands:*
/start - Main menu
/help - This help
/profile - Your profile
/stats - Statistics

*How to add a marker:*
1. Press "📍 Report marker"
2. Choose event type
3. Send geolocation or address
4. Add description (optional)

*Marker types:*
👮 *Police* - patrols, posts, cameras
🚗 *Accident* - crashes and incidents
🆘 *SOS* - emergency situations
⚠️ *Other* - road works and other

*Still have questions?*
Contact us: @dpstracker_support`,
  }
};

// Функция для получения сообщения на нужном языке
export function getBotMessage(language: Language = 'ru') {
  return botMessages[language] || botMessages.ru;
}

// Функция для получения типа маркера на нужном языке
export function getMarkerTypeName(type: string, subtype: string | null, language: Language = 'ru'): string {
  const messages = getBotMessage(language);
  if (subtype && type === 'dps') {
    return messages.markerTypes[`dps.${subtype}` as keyof typeof messages.markerTypes] || messages.markerTypes.dps;
  }
  return messages.markerTypes[type as keyof typeof messages.markerTypes] || type;
}
