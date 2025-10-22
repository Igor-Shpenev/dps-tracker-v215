import { TelegramUpdate, TelegramUser, telegramBot, TELEGRAM_CONFIG } from './telegram';

// Команды бота
export const BOT_COMMANDS = {
  START: '/start',
  HELP: '/help',
  AUTH: '/auth',
  STATS: '/stats',
  PROFILE: '/profile',
  REPORT: '/report',
  SETTINGS: '/settings',
  ABOUT: '/about'
};

// Callback data для инлайн кнопок
export const CALLBACK_DATA = {
  // Главное меню
  MAIN_MENU: 'main_menu',

  // Авторизация
  AUTH_START: 'auth_start',

  // Создание метки
  REPORT_DPS: 'report_dps',
  REPORT_ACCIDENT: 'report_accident',
  REPORT_SOS: 'report_sos',
  REPORT_OTHER: 'report_other',

  // Типы ДПС
  DPS_PATROL: 'dps_patrol',
  DPS_POST: 'dps_post',
  DPS_CAMERA: 'dps_camera',
  DPS_RAID: 'dps_raid',

  // Профиль
  PROFILE_VIEW: 'profile_view',
  PROFILE_ACHIEVEMENTS: 'profile_achievements',
  PROFILE_HISTORY: 'profile_history',

  // Настройки
  SETTINGS_NOTIFICATIONS: 'settings_notifications',
  SETTINGS_PRIVACY: 'settings_privacy',
  SETTINGS_LANGUAGE: 'settings_language',

  // Навигация
  BACK: 'back',
  CANCEL: 'cancel'
};

// Клавиатуры
export const KEYBOARDS = {
  // Главное меню
  mainMenu: {
    inline_keyboard: [
      [
        { text: '🌐 Открыть карту', web_app: { url: TELEGRAM_CONFIG.WEB_APP_URL } }
      ],
      [
        { text: '📍 Сообщить о метке', callback_data: CALLBACK_DATA.REPORT_DPS },
        { text: '👤 Профиль', callback_data: CALLBACK_DATA.PROFILE_VIEW }
      ],
      [
        { text: '📊 Статистика', callback_data: CALLBACK_DATA.PROFILE_ACHIEVEMENTS },
        { text: '⚙️ Настройки', callback_data: CALLBACK_DATA.SETTINGS_NOTIFICATIONS }
      ],
      [
        { text: '❓ Помощь', callback_data: 'help' },
        { text: 'ℹ️ О проекте', callback_data: 'about' }
      ]
    ]
  },

  // Меню выбора типа метки
  reportType: {
    inline_keyboard: [
      [
        { text: '👮 ДПС', callback_data: CALLBACK_DATA.REPORT_DPS },
        { text: '🚗 ДТП', callback_data: CALLBACK_DATA.REPORT_ACCIDENT }
      ],
      [
        { text: '🆘 SOS', callback_data: CALLBACK_DATA.REPORT_SOS },
        { text: '⚠️ Другое', callback_data: CALLBACK_DATA.REPORT_OTHER }
      ],
      [
        { text: '⬅️ Назад', callback_data: CALLBACK_DATA.MAIN_MENU }
      ]
    ]
  },

  // Подтипы ДПС
  dpsSubtypes: {
    inline_keyboard: [
      [
        { text: '🚓 Патруль', callback_data: CALLBACK_DATA.DPS_PATROL },
        { text: '🏢 Пост', callback_data: CALLBACK_DATA.DPS_POST }
      ],
      [
        { text: '📸 Камера', callback_data: CALLBACK_DATA.DPS_CAMERA },
        { text: '🚨 Рейд', callback_data: CALLBACK_DATA.DPS_RAID }
      ],
      [
        { text: '⬅️ Назад', callback_data: CALLBACK_DATA.REPORT_DPS }
      ]
    ]
  },

  // Профиль
  profile: {
    inline_keyboard: [
      [
        { text: '🏆 Достижения', callback_data: CALLBACK_DATA.PROFILE_ACHIEVEMENTS }
      ],
      [
        { text: '📜 История меток', callback_data: CALLBACK_DATA.PROFILE_HISTORY }
      ],
      [
        { text: '⬅️ Главное меню', callback_data: CALLBACK_DATA.MAIN_MENU }
      ]
    ]
  },

  // Настройки
  settings: {
    inline_keyboard: [
      [
        { text: '🔔 Уведомления', callback_data: CALLBACK_DATA.SETTINGS_NOTIFICATIONS }
      ],
      [
        { text: '🔒 Приватность', callback_data: CALLBACK_DATA.SETTINGS_PRIVACY }
      ],
      [
        { text: '🌍 Язык', callback_data: CALLBACK_DATA.SETTINGS_LANGUAGE }
      ],
      [
        { text: '⬅️ Главное меню', callback_data: CALLBACK_DATA.MAIN_MENU }
      ]
    ]
  },

  // Кнопка авторизации
  auth: {
    inline_keyboard: [
      [
        { text: '🔐 Авторизоваться', web_app: { url: TELEGRAM_CONFIG.WEB_APP_URL } }
      ]
    ]
  },

  // Быстрая клавиатура для отправки локации
  locationRequest: {
    keyboard: [
      [
        { text: '📍 Отправить мою локацию', request_location: true }
      ],
      [
        { text: '❌ Отмена' }
      ]
    ],
    resize_keyboard: true,
    one_time_keyboard: true
  }
};

// Тексты сообщений
export const MESSAGES = {
  welcome: (firstName: string) => `
🎉 <b>Добро пожаловать в DPS Tracker, ${firstName}!</b>

🗺️ <b>DPS Tracker</b> - это интерактивная карта с метками ДПС, ДТП и других дорожных событий в реальном времени.

<b>Что вы можете делать:</b>
📍 Добавлять метки на карту
✅ Подтверждать метки других пользователей
🏆 Получать достижения и повышать уровень
📊 Следить за статистикой
🔔 Получать уведомления о событиях на ваших маршрутах

Используйте меню ниже для навигации 👇
`,

  help: `
📚 <b>Помощь по использованию бота</b>

<b>Основные команды:</b>
/start - Главное меню
/help - Эта справка
/profile - Ваш профиль
/stats - Статистика

<b>Как добавить метку:</b>
1. Нажмите "📍 Сообщить о метке"
2. Выберите тип события
3. Отправьте геолокацию или адрес
4. Добавьте описание (опционально)

<b>Типы меток:</b>
👮 <b>ДПС</b> - патрули, посты, камеры
🚗 <b>ДТП</b> - аварии и происшествия
🆘 <b>SOS</b> - экстренные ситуации
⚠️ <b>Другое</b> - дорожные работы и прочее

<b>Уровни и достижения:</b>
За активность вы получаете опыт и повышаете уровень. Чем выше уровень, тем больше доверия к вашим меткам!

<b>Остались вопросы?</b>
Напишите нам: @dpstracker_support
`,

  about: `
ℹ️ <b>О проекте DPS Tracker</b>

<b>Версия:</b> 1.0.0
<b>Сайт:</b> dpstracker.ru

<b>DPS Tracker</b> - это социальная платформа для водителей, помогающая:
• Избегать штрафов и неприятностей на дороге
• Быстро узнавать о ДТП и заторах
• Помогать другим водителям
• Строить безопасные маршруты

<b>Особенности:</b>
✅ Реальное время
✅ Проверенная информация
✅ Геймификация
✅ Анонимность
✅ Бесплатно

<b>Контакты:</b>
📧 Email: info@dpstracker.ru
💬 Поддержка: @dpstracker_support
📱 Канал: @dpstracker_news

Сделано с ❤️ для водителей
`,

  profileInfo: (user: any) => `
👤 <b>Ваш профиль</b>

<b>Имя:</b> ${user.firstName} ${user.lastName || ''}
<b>Username:</b> @${user.username || 'не указан'}
<b>ID:</b> #${user.id}

📊 <b>Статистика:</b>
• <b>Уровень:</b> ${user.level || 1}
• <b>Опыт:</b> ${user.currentXp || 0}/${user.nextLevelXp || 100} XP
• <b>Ранг:</b> ${user.rank || 'Новичок'}
• <b>Надёжность:</b> ${user.reliabilityScore || 50}%

📍 <b>Активность:</b>
• <b>Создано меток:</b> ${user.markersCount || 0}
• <b>Подтверждений:</b> ${user.confirmationsCount || 0}
• <b>Достижений:</b> ${user.achievementsCount || 0}/25

Выберите действие:
`,

  locationRequest: `
📍 <b>Отправка локации</b>

Для добавления метки нужно указать местоположение.

<b>Варианты:</b>
1. Нажмите кнопку "📍 Отправить мою локацию" внизу
2. Отправьте адрес текстом
3. Прикрепите геопозицию через меню вложений

⚠️ <i>Ваша точная локация не будет сохранена, только координаты метки</i>
`,

  markerCreated: `
✅ <b>Метка успешно создана!</b>

Ваша метка появится на карте в течение нескольких секунд.

<b>Что дальше?</b>
• Откройте карту, чтобы увидеть метку
• Другие пользователи могут подтвердить её
• Вы получите XP за активность

Спасибо за вклад в безопасность на дорогах! 🚗
`,

  notAuthorized: `
🔐 <b>Требуется авторизация</b>

Для использования всех функций бота необходимо авторизоваться через веб-приложение.

Нажмите кнопку ниже для быстрой авторизации:
`,

  settingsNotifications: `
🔔 <b>Настройки уведомлений</b>

<b>Текущие настройки:</b>
✅ Новые метки на маршрутах
✅ Подтверждения ваших меток
✅ Достижения и награды
❌ Ежедневные задания
❌ Новости проекта

<i>Используйте кнопки ниже для изменения</i>
`,

  statsGeneral: `
📊 <b>Общая статистика</b>

<b>Сегодня:</b>
• Новых меток: 142
• Активных пользователей: 523
• Подтверждений: 1,847

<b>Всего в системе:</b>
• Меток: 15,234
• Пользователей: 3,421
• Городов: 12

<b>Топ городов:</b>
1. 🥇 Москва - 8,234 метки
2. 🥈 Санкт-Петербург - 3,123 метки
3. 🥉 Казань - 1,543 метки

<b>Самая активная метка:</b>
📍 Пост ДПС на МКАД 35км
✅ Подтверждений: 89
`
};

// Состояния пользователей для многошаговых процессов
const userStates = new Map<number, any>();

// Основной обработчик обновлений
export async function handleTelegramUpdate(update: TelegramUpdate) {
  try {
    // Обработка обычных сообщений
    if (update.message) {
      await handleMessage(update.message);
    }

    // Обработка callback query (нажатия на инлайн кнопки)
    if (update.callback_query) {
      await handleCallbackQuery(update.callback_query);
    }
  } catch (error) {
    console.error('[Bot] Error handling update:', error);
  }
}

// Обработка текстовых сообщений
async function handleMessage(message: any) {
  const chatId = message.chat.id;
  const text = message.text;
  const user = message.from;

  // Проверяем состояние пользователя
  const userState = userStates.get(chatId);

  // Обработка команд
  if (text?.startsWith('/')) {
    await handleCommand(chatId, text, user);
    return;
  }

  // Обработка локации
  if (message.location) {
    await handleLocation(chatId, message.location, user);
    return;
  }

  // Обработка текста в зависимости от состояния
  if (userState) {
    await handleStateInput(chatId, text, userState, user);
    return;
  }

  // По умолчанию показываем главное меню
  await sendMainMenu(chatId, user);
}

// Обработка команд
async function handleCommand(chatId: number, command: string, user: TelegramUser) {
  switch (command) {
    case BOT_COMMANDS.START:
      await sendWelcomeMessage(chatId, user);
      break;

    case BOT_COMMANDS.HELP:
      await telegramBot.sendMessage(chatId, MESSAGES.help, {
        reply_markup: KEYBOARDS.mainMenu
      });
      break;

    case BOT_COMMANDS.PROFILE:
      await sendProfile(chatId, user);
      break;

    case BOT_COMMANDS.STATS:
      await telegramBot.sendMessage(chatId, MESSAGES.statsGeneral, {
        reply_markup: KEYBOARDS.mainMenu
      });
      break;

    case BOT_COMMANDS.ABOUT:
      await telegramBot.sendMessage(chatId, MESSAGES.about, {
        reply_markup: KEYBOARDS.mainMenu
      });
      break;

    default:
      await sendMainMenu(chatId, user);
  }
}

// Обработка callback query
async function handleCallbackQuery(query: any) {
  const chatId = query.message.chat.id;
  const data = query.data;
  const user = query.from;

  // Отвечаем на callback query чтобы убрать "часики"
  await answerCallbackQuery(query.id);

  switch (data) {
    case CALLBACK_DATA.MAIN_MENU:
      await sendMainMenu(chatId, user);
      break;

    case CALLBACK_DATA.REPORT_DPS:
      await sendReportMenu(chatId, 'dps');
      break;

    case CALLBACK_DATA.REPORT_ACCIDENT:
      await requestLocation(chatId, 'accident');
      break;

    case CALLBACK_DATA.REPORT_SOS:
      await requestLocation(chatId, 'sos');
      break;

    case CALLBACK_DATA.REPORT_OTHER:
      await requestLocation(chatId, 'other');
      break;

    case CALLBACK_DATA.DPS_PATROL:
    case CALLBACK_DATA.DPS_POST:
    case CALLBACK_DATA.DPS_CAMERA:
    case CALLBACK_DATA.DPS_RAID:
      await requestLocation(chatId, 'dps', data.replace('dps_', ''));
      break;

    case CALLBACK_DATA.PROFILE_VIEW:
      await sendProfile(chatId, user);
      break;

    case CALLBACK_DATA.PROFILE_ACHIEVEMENTS:
      await sendAchievements(chatId, user);
      break;

    case CALLBACK_DATA.PROFILE_HISTORY:
      await sendHistory(chatId, user);
      break;

    case CALLBACK_DATA.SETTINGS_NOTIFICATIONS:
      await sendSettingsNotifications(chatId);
      break;

    case 'help':
      await telegramBot.sendMessage(chatId, MESSAGES.help, {
        reply_markup: KEYBOARDS.mainMenu
      });
      break;

    case 'about':
      await telegramBot.sendMessage(chatId, MESSAGES.about, {
        reply_markup: KEYBOARDS.mainMenu
      });
      break;
  }
}

// Вспомогательные функции

async function sendWelcomeMessage(chatId: number, user: TelegramUser) {
  await telegramBot.sendMessage(
    chatId,
    MESSAGES.welcome(user.first_name),
    { reply_markup: KEYBOARDS.mainMenu }
  );
}

async function sendMainMenu(chatId: number, user: TelegramUser) {
  await telegramBot.sendMessage(
    chatId,
    `Привет, ${user.first_name}! Выберите действие:`,
    { reply_markup: KEYBOARDS.mainMenu }
  );
}

async function sendReportMenu(chatId: number, type: string) {
  if (type === 'dps') {
    await telegramBot.sendMessage(
      chatId,
      '👮 <b>Выберите тип ДПС:</b>',
      {
        reply_markup: KEYBOARDS.dpsSubtypes,
        parse_mode: 'HTML'
      }
    );
  } else {
    await telegramBot.sendMessage(
      chatId,
      '📍 <b>Выберите тип метки:</b>',
      {
        reply_markup: KEYBOARDS.reportType,
        parse_mode: 'HTML'
      }
    );
  }
}

async function requestLocation(chatId: number, type: string, subtype?: string) {
  // Сохраняем состояние пользователя
  userStates.set(chatId, {
    action: 'awaiting_location',
    type,
    subtype
  });

  await telegramBot.sendMessage(
    chatId,
    MESSAGES.locationRequest,
    { reply_markup: KEYBOARDS.locationRequest }
  );
}

async function handleLocation(chatId: number, location: any, user: TelegramUser) {
  const userState = userStates.get(chatId);

  if (!userState || userState.action !== 'awaiting_location') {
    await sendMainMenu(chatId, user);
    return;
  }

  // Здесь должна быть логика создания метки через API
  // Пока просто отправляем подтверждение

  await telegramBot.sendMessage(
    chatId,
    MESSAGES.markerCreated,
    {
      reply_markup: { remove_keyboard: true }
    }
  );

  // Очищаем состояние
  userStates.delete(chatId);

  // Отправляем главное меню
  setTimeout(() => {
    sendMainMenu(chatId, user);
  }, 2000);
}

async function sendProfile(chatId: number, user: TelegramUser) {
  // Здесь должен быть запрос к БД для получения данных профиля
  const profileData = {
    ...user,
    level: 5,
    currentXp: 450,
    nextLevelXp: 1000,
    rank: 'Опытный водитель',
    reliabilityScore: 87,
    markersCount: 23,
    confirmationsCount: 156,
    achievementsCount: 7
  };

  await telegramBot.sendMessage(
    chatId,
    MESSAGES.profileInfo(profileData),
    { reply_markup: KEYBOARDS.profile }
  );
}

async function sendAchievements(chatId: number, user: TelegramUser) {
  const achievementsText = `
🏆 <b>Ваши достижения</b>

✅ <b>Первая метка</b>
Создайте свою первую метку
<i>Получено: 14.12.2024</i>

✅ <b>Навигатор</b>
Создайте 10 меток
<i>Прогресс: 7/10</i>

✅ <b>Страж дорог</b>
Подтвердите 50 меток
<i>Получено: 15.12.2024</i>

🔒 <b>Легенда дорог</b>
Достигните 20 уровня
<i>Заблокировано</i>

🔒 <b>Картограф</b>
Создайте метки в 5 городах
<i>Прогресс: 1/5</i>
`;

  await telegramBot.sendMessage(chatId, achievementsText, {
    reply_markup: {
      inline_keyboard: [
        [{ text: '⬅️ Назад в профиль', callback_data: CALLBACK_DATA.PROFILE_VIEW }]
      ]
    }
  });
}

async function sendHistory(chatId: number, user: TelegramUser) {
  const historyText = `
📜 <b>История ваших меток</b>

<b>Сегодня:</b>
• 14:30 - 👮 ДПС Патруль (Тверская ул.)
• 12:15 - 🚗 ДТП (МКАД 45км)

<b>Вчера:</b>
• 18:45 - 📸 Камера (Ленинский пр.)
• 09:30 - ⚠️ Дорожные работы (Садовое кольцо)

<b>15.12.2024:</b>
• 20:10 - 👮 Пост ДПС (Кутузовский пр.)
• 16:25 - 🚗 ДТП (ТТК)

<i>Показаны последние 6 меток</i>
`;

  await telegramBot.sendMessage(chatId, historyText, {
    reply_markup: {
      inline_keyboard: [
        [{ text: '⬅️ Назад в профиль', callback_data: CALLBACK_DATA.PROFILE_VIEW }]
      ]
    }
  });
}

async function sendSettingsNotifications(chatId: number) {
  await telegramBot.sendMessage(chatId, MESSAGES.settingsNotifications, {
    reply_markup: {
      inline_keyboard: [
        [
          { text: '✅ Метки на маршрутах', callback_data: 'toggle_route_notifications' }
        ],
        [
          { text: '✅ Подтверждения', callback_data: 'toggle_confirmation_notifications' }
        ],
        [
          { text: '✅ Достижения', callback_data: 'toggle_achievement_notifications' }
        ],
        [
          { text: '❌ Ежедневные задания', callback_data: 'toggle_quest_notifications' }
        ],
        [
          { text: '❌ Новости', callback_data: 'toggle_news_notifications' }
        ],
        [
          { text: '⬅️ Главное меню', callback_data: CALLBACK_DATA.MAIN_MENU }
        ]
      ]
    }
  });
}

async function handleStateInput(chatId: number, text: string, state: any, user: TelegramUser) {
  // Обработка ввода в зависимости от состояния
  if (state.action === 'awaiting_description') {
    // Сохраняем описание и создаем метку
    // ...
    userStates.delete(chatId);
    await sendMainMenu(chatId, user);
  }
}

async function answerCallbackQuery(queryId: string) {
  try {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_CONFIG.BOT_TOKEN}/answerCallbackQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ callback_query_id: queryId })
    });
  } catch (error) {
    console.error('[Bot] Error answering callback query:', error);
  }
}

// Экспорт для использования в API routes
export default handleTelegramUpdate;
