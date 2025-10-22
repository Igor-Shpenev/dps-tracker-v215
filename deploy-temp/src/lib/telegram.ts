// Telegram Bot Configuration
export const TELEGRAM_CONFIG = {
  // Используем правильный токен бота
  BOT_TOKEN: '8485753789:AAGKi0KN1dV-rKUTgKFpNeI_EbTT3THBwQY',
  BOT_USERNAME: 'YourDPSBot',
  // Домен и порт для webhook
  DOMAIN: 'dpstracker.ru',
  PORT: 10000,
  get WEBHOOK_URL() {
    return `https://${this.DOMAIN}/api/telegram-auth`;
  },
  get WEB_APP_URL() {
    return `https://${this.DOMAIN}/auth`;
  }
};

// Типы Telegram
export interface TelegramUser {
  id: number;
  is_bot: boolean;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
}

export interface TelegramMessage {
  message_id: number;
  from: TelegramUser;
  chat: {
    id: number;
    type: string;
  };
  date: number;
  text?: string;
  entities?: Array<{
    type: string;
    offset: number;
    length: number;
  }>;
}

export interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: {
    id: string;
    from: TelegramUser;
    message?: TelegramMessage;
    data?: string;
  };
}

// Утилиты для работы с Telegram API
export class TelegramBot {
  private readonly apiUrl: string;

  constructor() {
    this.apiUrl = `https://api.telegram.org/bot${TELEGRAM_CONFIG.BOT_TOKEN}`;
  }

  // Отправка сообщения
  async sendMessage(chatId: number, text: string, options?: any) {
    try {
      const response = await fetch(`${this.apiUrl}/sendMessage`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: text,
          parse_mode: 'HTML',
          ...options,
        }),
      });

      const data = await response.json();

      if (!data.ok) {
        console.error('[TelegramBot] Error sending message:', data);
        throw new Error(data.description || 'Failed to send message');
      }

      return data.result;
    } catch (error) {
      console.error('[TelegramBot] SendMessage error:', error);
      throw error;
    }
  }

  // Установка webhook
  async setWebhook() {
    try {
      const response = await fetch(`${this.apiUrl}/setWebhook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url: TELEGRAM_CONFIG.WEBHOOK_URL,
          drop_pending_updates: true,
        }),
      });

      const data = await response.json();

      if (!data.ok) {
        throw new Error(data.description || 'Failed to set webhook');
      }

      console.log('[TelegramBot] Webhook set successfully:', TELEGRAM_CONFIG.WEBHOOK_URL);
      return data.result;
    } catch (error) {
      console.error('[TelegramBot] SetWebhook error:', error);
      throw error;
    }
  }

  // Проверка webhook
  async getWebhookInfo() {
    try {
      const response = await fetch(`${this.apiUrl}/getWebhookInfo`);
      const data = await response.json();

      if (!data.ok) {
        throw new Error(data.description || 'Failed to get webhook info');
      }

      return data.result;
    } catch (error) {
      console.error('[TelegramBot] GetWebhookInfo error:', error);
      throw error;
    }
  }

  // Удаление webhook
  async deleteWebhook() {
    try {
      const response = await fetch(`${this.apiUrl}/deleteWebhook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          drop_pending_updates: true,
        }),
      });

      const data = await response.json();

      if (!data.ok) {
        throw new Error(data.description || 'Failed to delete webhook');
      }

      console.log('[TelegramBot] Webhook deleted successfully');
      return data.result;
    } catch (error) {
      console.error('[TelegramBot] DeleteWebhook error:', error);
      throw error;
    }
  }
}

// Создаем единственный экземпляр бота
export const telegramBot = new TelegramBot();
