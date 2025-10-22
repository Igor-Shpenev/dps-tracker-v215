#!/usr/bin/env node

const fetch = require('node-fetch');

// Конфигурация
const BOT_TOKEN = '8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY';
const API_URL = `https://api.telegram.org/bot${BOT_TOKEN}`;

// URL для webhook (изменится в продакшене)
const WEBHOOK_URLS = {
  production: 'https://dpstracker.ru/api/telegram-webhook',
  development: 'https://your-ngrok-url.ngrok.io/api/telegram-webhook',
  local: 'http://localhost:3000/api/telegram-webhook'
};

// Определяем окружение
const environment = process.env.NODE_ENV || 'production';
const webhookUrl = process.env.WEBHOOK_URL || WEBHOOK_URLS[environment] || WEBHOOK_URLS.production;

// Проверяем аргументы командной строки
const action = process.argv[2]; // 'delete' для удаления webhook

// Функция для получения информации о боте
async function getBotInfo() {
  try {
    const response = await fetch(`${API_URL}/getMe`);
    const data = await response.json();

    if (data.ok) {
      console.log('✅ Информация о боте:');
      console.log(`   Имя: ${data.result.first_name}`);
      console.log(`   Username: @${data.result.username}`);
      console.log(`   ID: ${data.result.id}`);
      return data.result;
    } else {
      throw new Error(data.description);
    }
  } catch (error) {
    console.error('❌ Ошибка получения информации о боте:', error.message);
    return null;
  }
}

// Функция для установки webhook
async function setWebhook() {
  try {
    console.log(`\n🔗 Устанавливаем webhook: ${webhookUrl}`);

    const response = await fetch(`${API_URL}/setWebhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: webhookUrl,
        drop_pending_updates: true,
        allowed_updates: [
          'message',
          'edited_message',
          'callback_query',
          'inline_query',
          'chosen_inline_result'
        ],
        max_connections: 100
      })
    });

    const data = await response.json();

    if (data.ok) {
      console.log('✅ Webhook успешно установлен!');
      return true;
    } else {
      throw new Error(data.description);
    }
  } catch (error) {
    console.error('❌ Ошибка установки webhook:', error.message);
    return false;
  }
}

// Функция для удаления webhook
async function deleteWebhook() {
  try {
    console.log('\n🗑️ Удаляем webhook...');

    const response = await fetch(`${API_URL}/deleteWebhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        drop_pending_updates: true
      })
    });

    const data = await response.json();

    if (data.ok) {
      console.log('✅ Webhook успешно удален!');
      return true;
    } else {
      throw new Error(data.description);
    }
  } catch (error) {
    console.error('❌ Ошибка удаления webhook:', error.message);
    return false;
  }
}

// Функция для получения информации о webhook
async function getWebhookInfo() {
  try {
    const response = await fetch(`${API_URL}/getWebhookInfo`);
    const data = await response.json();

    if (data.ok) {
      console.log('\n📊 Информация о webhook:');
      console.log(`   URL: ${data.result.url || 'не установлен'}`);
      console.log(`   Ожидающих обновлений: ${data.result.pending_update_count || 0}`);

      if (data.result.last_error_date) {
        const errorDate = new Date(data.result.last_error_date * 1000);
        console.log(`   ⚠️ Последняя ошибка: ${errorDate.toLocaleString()}`);
        console.log(`   Сообщение: ${data.result.last_error_message}`);
      }

      if (data.result.max_connections) {
        console.log(`   Макс. соединений: ${data.result.max_connections}`);
      }

      if (data.result.allowed_updates && data.result.allowed_updates.length > 0) {
        console.log(`   Разрешенные обновления: ${data.result.allowed_updates.join(', ')}`);
      }

      return data.result;
    } else {
      throw new Error(data.description);
    }
  } catch (error) {
    console.error('❌ Ошибка получения информации о webhook:', error.message);
    return null;
  }
}

// Функция для установки команд бота
async function setCommands() {
  try {
    console.log('\n📝 Устанавливаем команды бота...');

    const commands = [
      { command: 'start', description: '🏠 Главное меню' },
      { command: 'help', description: '❓ Помощь по использованию' },
      { command: 'profile', description: '👤 Ваш профиль и статистика' },
      { command: 'stats', description: '📊 Общая статистика' },
      { command: 'report', description: '📍 Сообщить о метке на карте' },
      { command: 'settings', description: '⚙️ Настройки уведомлений' },
      { command: 'about', description: 'ℹ️ О проекте DPS Tracker' }
    ];

    const response = await fetch(`${API_URL}/setMyCommands`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        commands,
        language_code: 'ru' // Устанавливаем команды для русского языка
      })
    });

    const data = await response.json();

    if (data.ok) {
      console.log('✅ Команды бота установлены');

      // Также устанавливаем команды для английского
      await fetch(`${API_URL}/setMyCommands`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commands })
      });

      return true;
    } else {
      throw new Error(data.description);
    }
  } catch (error) {
    console.error('❌ Ошибка установки команд:', error.message);
    return false;
  }
}

// Функция для проверки доступности webhook URL
async function checkWebhookUrl() {
  try {
    console.log(`\n🔍 Проверяем доступность webhook URL: ${webhookUrl}`);

    const response = await fetch(webhookUrl, {
      method: 'GET',
      timeout: 5000
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Webhook URL доступен');
      console.log(`   Статус: ${data.status || 'OK'}`);
      return true;
    } else {
      console.warn(`⚠️ Webhook URL вернул статус: ${response.status}`);
      return false;
    }
  } catch (error) {
    console.error('❌ Webhook URL недоступен:', error.message);
    console.log('   Убедитесь, что сервер запущен и доступен извне');
    return false;
  }
}

// Главная функция
async function main() {
  console.log('🤖 DPS Tracker Telegram Bot - Настройка Webhook');
  console.log('=' .repeat(50));

  // Получаем информацию о боте
  const botInfo = await getBotInfo();
  if (!botInfo) {
    process.exit(1);
  }

  // Проверяем текущий webhook
  await getWebhookInfo();

  // Обрабатываем действие
  if (action === 'delete') {
    // Удаляем webhook
    await deleteWebhook();
  } else if (action === 'info') {
    // Только показываем информацию
    console.log('\n✨ Информация получена');
  } else {
    // Проверяем доступность URL (только для продакшена)
    if (environment === 'production') {
      const isAvailable = await checkWebhookUrl();
      if (!isAvailable) {
        console.log('\n⚠️ Продолжить установку webhook? (да/нет)');
        // В реальном скрипте здесь был бы readline для ввода
      }
    }

    // Устанавливаем webhook
    const webhookSet = await setWebhook();

    if (webhookSet) {
      // Устанавливаем команды
      await setCommands();

      // Проверяем результат
      await getWebhookInfo();

      console.log('\n✨ Настройка завершена успешно!');
      console.log(`   Бот доступен: @${botInfo.username}`);
      console.log(`   Webhook: ${webhookUrl}`);
    }
  }
}

// Запуск
main().catch(error => {
  console.error('❌ Критическая ошибка:', error);
  process.exit(1);
});
