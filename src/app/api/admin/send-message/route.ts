import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const TELEGRAM_API_URL = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}`;

async function sendTelegramMessage(chatId: string, message: string): Promise<boolean> {
  try {
    const response = await fetch(`${TELEGRAM_API_URL}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML'
      })
    });

    return response.ok;
  } catch (error) {
    console.error(`Error sending message to ${chatId}:`, error);
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userIds, message } = await request.json();

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json(
        { error: 'No users selected' },
        { status: 400 }
      );
    }

    if (!message || !message.trim()) {
      return NextResponse.json(
        { error: 'Message is empty' },
        { status: 400 }
      );
    }

    // Получаем пользователей с Telegram ID
    const users = await prisma.user.findMany({
      where: {
        id: {
          in: userIds
        },
        telegramId: {
          not: null
        }
      },
      select: {
        id: true,
        telegramId: true,
        firstName: true
      }
    });

    // Отправляем сообщения
    let sentCount = 0;
    const results = await Promise.allSettled(
      users.map(async (user) => {
        if (user.telegramId) {
          const success = await sendTelegramMessage(user.telegramId, message);
          if (success) sentCount++;
          return { userId: user.id, success };
        }
        return { userId: user.id, success: false };
      })
    );

    return NextResponse.json({
      sent: sentCount,
      total: users.length,
      requested: userIds.length,
      results
    });
  } catch (error) {
    console.error('Error sending messages:', error);
    return NextResponse.json(
      { error: 'Failed to send messages' },
      { status: 500 }
    );
  }
}
