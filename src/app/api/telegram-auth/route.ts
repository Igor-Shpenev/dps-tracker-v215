import { NextRequest, NextResponse } from 'next/server';
import { TELEGRAM_CONFIG, TelegramBot } from '../../../lib/telegram';
import { TelegramAuth } from '../../../lib/telegram-auth';
import { AuthService } from '../../../lib/auth';

// Обработка webhook от Telegram
export async function POST(request: NextRequest) {
  try {
    const update = await request.json();
    console.log('[Webhook] Received update:', JSON.stringify(update, null, 2));

    const telegramBot = new TelegramBot();

    // Обработка обычных сообщений
    if (update.message) {
      const { message } = update;
      const chatId = message.chat.id;
      const text = message.text?.trim();
      const user = message.from;

      console.log(`[Webhook] Message from ${user.username || user.first_name}: ${text}`);

      // Команда /start
      if (text === '/start' || text?.toLowerCase() === 'старт') {
        // Проверяем, есть ли уже пользователь с таким Telegram ID
        const existingUser = AuthService.getUserByTelegramId(user.id);

        let authCode: string;
        let authMessage: string;

        if (existingUser) {
          // Пользователь уже существует - создаем новый код для повторного входа
          authCode = TelegramAuth.createAuthCode(
            user.id,
            user.first_name,
            user.last_name,
            user.username
          );
          authMessage = `👋 С возвращением, <b>${user.first_name}</b>!\n\n` +
            `Вы уже зарегистрированы в системе.\n` +
            `Нажмите кнопку ниже для входа:`;
          console.log(`[Webhook] Existing user ${user.id} - created new auth code`);
        } else {
          // Новый пользователь - создаем код для регистрации
          authCode = TelegramAuth.createAuthCode(
            user.id,
            user.first_name,
            user.last_name,
            user.username
          );
          authMessage = `👋 Добро пожаловать, <b>${user.first_name}</b>!\n\n` +
            `Я помогу вам зарегистрироваться в системе DPS Tracker.\n` +
            `Нажмите кнопку ниже для регистрации:`;
          console.log(`[Webhook] New user ${user.id} - created auth code`);
        }

        const authUrl = `${TELEGRAM_CONFIG.DOMAIN}/auth?code=${authCode}`;

        await telegramBot.sendMessage(
          chatId,
          authMessage,
          {
            reply_markup: {
              inline_keyboard: [
                [
                  {
                    text: existingUser ? '🔑 Войти в DPS Tracker' : '🔐 Зарегистрироваться в DPS Tracker',
                    url: authUrl
                  }
                ]
              ]
            }
          }
        );

        console.log('[Webhook] Auth message sent successfully');
        return NextResponse.json({ ok: true });
      }

      // Команда /help
      if (text === '/help' || text.toLowerCase() === 'help') {
        await telegramBot.sendMessage(
          chatId,
          `📋 <b>Доступные команды:</b>\n\n` +
          `/start - Начать авторизацию\n` +
          `/help - Показать это сообщение\n` +
          `/status - Проверить статус авторизации\n` +
          `/profile - Показать профиль\n\n` +
          `💡 Для входа в систему используйте команду /start`
        );

        return NextResponse.json({ ok: true });
      }

      // Команда /status
      if (text === '/status' || text.toLowerCase() === 'status') {
        const activeCodesCount = TelegramAuth.getActiveCodesCount();
        const existingUser = AuthService.getUserByTelegramId(user.id);

        let statusMessage = `📊 <b>Статус системы:</b>\n\n` +
          `✅ Бот работает нормально\n` +
          `🔑 Активных кодов: ${activeCodesCount}\n` +
          `👤 Ваш ID: <code>${user.id}</code>\n` +
          `📝 Имя пользователя: @${user.username || 'не указано'}\n\n`;

        if (existingUser) {
          statusMessage += `✅ Вы зарегистрированы в системе\n`;
          statusMessage += `📅 Регистрация: ${new Date(existingUser.createdAt).toLocaleDateString('ru-RU')}\n`;
          statusMessage += `🕐 Последний вход: ${new Date(existingUser.lastLoginAt).toLocaleDateString('ru-RU')}\n\n`;
        } else {
          statusMessage += `❌ Вы еще не зарегистрированы\n\n`;
        }

        statusMessage += `Используйте /start для ${existingUser ? 'входа' : 'регистрации'}`;

        await telegramBot.sendMessage(chatId, statusMessage);
        return NextResponse.json({ ok: true });
      }

      // Команда /profile
      if (text === '/profile' || text.toLowerCase() === 'profile') {
        const existingUser = AuthService.getUserByTelegramId(user.id);

        if (existingUser) {
          const profileMessage = `👤 <b>Ваш профиль:</b>\n\n` +
            `🆔 ID: <code>${existingUser.telegramId}</code>\n` +
            `👤 Имя: ${existingUser.firstName} ${existingUser.lastName || ''}\n` +
            `📝 Username: @${existingUser.username || 'не указано'}\n` +
            `📅 Дата регистрации: ${new Date(existingUser.createdAt).toLocaleDateString('ru-RU')}\n` +
            `🕐 Последний вход: ${new Date(existingUser.lastLoginAt).toLocaleDateString('ru-RU')}\n\n` +
            `Используйте /start для входа в систему`;

          await telegramBot.sendMessage(chatId, profileMessage);
        } else {
          await telegramBot.sendMessage(
            chatId,
            `❌ Вы еще не зарегистрированы в системе.\n\n` +
            `Используйте /start для регистрации`
          );
        }

        return NextResponse.json({ ok: true });
      }

      // Неизвестная команда
      await telegramBot.sendMessage(
        chatId,
        `❓ Неизвестная команда: <b>${text}</b>\n\n` +
        `Используйте /help для списка доступных команд`
      );

      return NextResponse.json({ ok: true });
    }

    // Обработка callback query (нажатия на кнопки)
    if (update.callback_query) {
      const { callback_query } = update;
      const chatId = callback_query.message?.chat.id;
      const data = callback_query.data;

      console.log(`[Webhook] Callback query: ${data}`);

      // Отвечаем на callback query
      await fetch(
        `https://api.telegram.org/bot${TELEGRAM_CONFIG.BOT_TOKEN}/answerCallbackQuery`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            callback_query_id: callback_query.id,
            text: 'Обработка...'
          })
        }
      );

      return NextResponse.json({ ok: true });
    }

    // Если это другой тип обновления, просто возвращаем ok
    console.log('[Webhook] Unhandled update type');
    return NextResponse.json({ ok: true });

  } catch (error) {
    console.error('[Webhook] Error processing update:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Получение информации о webhook
export async function GET() {
  try {
    const telegramBot = new TelegramBot();
    const webhookInfo = await telegramBot.getWebhookInfo();

    return NextResponse.json({
      ok: true,
      webhook: webhookInfo,
      config: {
        bot_username: TELEGRAM_CONFIG.BOT_USERNAME,
        domain: TELEGRAM_CONFIG.DOMAIN,
        port: TELEGRAM_CONFIG.PORT,
      },
      stats: AuthService.getUsersStats()
    });

  } catch (error) {
    console.error('[Webhook] Error getting webhook info:', error);
    return NextResponse.json(
      { error: 'Failed to get webhook info' },
      { status: 500 }
    );
  }
}
