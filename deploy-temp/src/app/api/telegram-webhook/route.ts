import { NextRequest, NextResponse } from 'next/server';
import handleTelegramUpdate from '../../../lib/telegram-bot-handler';
import { TELEGRAM_CONFIG } from '../../../lib/telegram';

// Проверка, что запрос действительно от Telegram
function isValidTelegramRequest(token: string): boolean {
  return token === TELEGRAM_CONFIG.BOT_TOKEN.split(':')[1];
}

export async function POST(request: NextRequest) {
  try {
    // Получаем токен из URL для дополнительной безопасности
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    // Базовая проверка токена (опционально)
    // if (token && !isValidTelegramRequest(token)) {
    //   return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    // }

    // Получаем update от Telegram
    const update = await request.json();

    // Логируем для отладки
    console.log('[Webhook] Received update:', JSON.stringify(update, null, 2));

    // Обрабатываем update
    await handleTelegramUpdate(update);

    // Telegram ожидает 200 OK
    return NextResponse.json({ ok: true });

  } catch (error) {
    console.error('[Webhook] Error processing update:', error);

    // Возвращаем 200 OK даже при ошибке, чтобы Telegram не повторял запрос
    return NextResponse.json({ ok: true });
  }
}

// Метод для проверки webhook
export async function GET(request: NextRequest) {
  return NextResponse.json({
    status: 'Telegram webhook is ready',
    webhook_url: TELEGRAM_CONFIG.WEBHOOK_URL,
    bot_username: `@${TELEGRAM_CONFIG.BOT_USERNAME}`
  });
}
