#!/usr/bin/env node

const fetch = require('node-fetch');

// Конфигурация бота
const BOT_TOKEN = '8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY';
const API_URL = `https://api.telegram.org/bot${BOT_TOKEN}`;

// Импортируем обработчик (для продакшена нужен будет другой подход)
const LOCAL_API_URL = 'http://localhost:3000/api/telegram-webhook';

// Offset для получения обновлений
let offset = 0;

// Флаг для остановки
let isRunning = true;

// Обработка Ctrl+C
process.on('SIGINT', () => {
  console.log('\n🛑 Останавливаем бота...');
  isRunning = false;
  process.exit(0);
});

// Получение информации о боте
async function getBotInfo() {
  try {
    const response = await fetch(`${API_URL}/getMe`);
    const data = await response.json();

    if (data.ok) {
      console.log('✅ Бот подключен:');
      console.log(`   Имя: ${data.result.first_name}`);
      console.log(`   Username: @${data.result.username}`);
      console.log(`   ID: ${data.result.id}`);
      return data.result;
    } else {
      throw new Error(data.description);
    }
  } catch (error) {
    console.error('❌ Ошибка подключения к боту:', error.message);
    process.exit(1);
  }
}

// Удаление webhook для работы в режиме polling
async function deleteWebhook() {
  try {
    const response = await fetch(`${API_URL}/deleteWebhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ drop_pending_updates: true })
    });

    const data = await response.json();

    if (data.ok) {
      console.log('✅ Webhook удален, переключаемся на polling');
    } else {
      console.warn('⚠️ Не удалось удалить webhook:', data.description);
    }
  } catch (error) {
    console.error('❌ Ошибка при удалении webhook:', error.message);
  }
}

// Установка команд бота
async function setCommands() {
  try {
    const commands = [
      { command: 'start', description: '🏠 Главное меню' },
      { command: 'help', description: '❓ Помощь по использованию' },
      { command: 'profile', description: '👤 Ваш профиль' },
      { command: 'stats', description: '📊 Статистика' },
      { command: 'report', description: '📍 Сообщить о метке' },
      { command: 'settings', description: '⚙️ Настройки' },
      { command: 'about', description: 'ℹ️ О проекте' }
    ];

    const response = await fetch(`${API_URL}/setMyCommands`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ commands })
    });

    const data = await response.json();

    if (data.ok) {
      console.log('✅ Команды бота установлены');
    } else {
      console.warn('⚠️ Не удалось установить команды:', data.description);
    }
  } catch (error) {
    console.error('❌ Ошибка при установке команд:', error.message);
  }
}

// Получение обновлений
async function getUpdates() {
  try {
    const response = await fetch(`${API_URL}/getUpdates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        offset: offset,
        timeout: 30, // Long polling
        allowed_updates: ['message', 'callback_query', 'inline_query']
      })
    });

    const data = await response.json();

    if (!data.ok) {
      throw new Error(data.description);
    }

    return data.result;
  } catch (error) {
    console.error('❌ Ошибка получения обновлений:', error.message);
    return [];
  }
}

// Обработка обновления
async function processUpdate(update) {
  try {
    // Обновляем offset
    offset = update.update_id + 1;

    // Логируем тип обновления
    if (update.message) {
      const msg = update.message;
      console.log(`📨 Сообщение от @${msg.from.username || msg.from.first_name}: ${msg.text || '[не текст]'}`);
    } else if (update.callback_query) {
      const query = update.callback_query;
      console.log(`🔘 Кнопка от @${query.from.username || query.from.first_name}: ${query.data}`);
    }

    // Отправляем на локальный API для обработки
    const response = await fetch(LOCAL_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(update)
    });

    if (!response.ok) {
      console.error('❌ Ошибка обработки на сервере:', response.statusText);
    }

  } catch (error) {
    console.error('❌ Ошибка обработки обновления:', error.message);
  }
}

// Основной цикл polling
async function startPolling() {
  console.log('🔄 Запускаем polling...\n');

  while (isRunning) {
    const updates = await getUpdates();

    for (const update of updates) {
      await processUpdate(update);
    }

    // Небольшая задержка между запросами
    if (updates.length === 0) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
}

// Главная функция
async function main() {
  console.log('🤖 DPS Tracker Telegram Bot - Режим разработки');
  console.log('=' .repeat(50));

  // Проверяем, запущен ли локальный сервер
  try {
    const response = await fetch('http://localhost:3000/api/telegram-webhook');
    if (!response.ok) {
      throw new Error('API не отвечает');
    }
    console.log('✅ Локальный сервер доступен');
  } catch (error) {
    console.error('❌ Локальный сервер недоступен!');
    console.log('   Запустите сервер командой: npm run dev');
    process.exit(1);
  }

  // Получаем информацию о боте
  await getBotInfo();

  // Удаляем webhook для работы в режиме polling
  await deleteWebhook();

  // Устанавливаем команды
  await setCommands();

  // Запускаем polling
  await startPolling();
}

// Запуск
main().catch(error => {
  console.error('❌ Критическая ошибка:', error);
  process.exit(1);
});
