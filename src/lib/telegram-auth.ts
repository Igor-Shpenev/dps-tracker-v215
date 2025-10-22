import crypto from 'crypto';
import { TELEGRAM_CONFIG } from './telegram';

// Хранилище кодов авторизации (в продакшене используйте Redis или БД)
const authCodes = new Map<string, AuthCodeData>();

export interface AuthCodeData {
  userId: number;
  username?: string;
  firstName: string;
  lastName?: string;
  createdAt: number;
  expiresAt: number;
}

export interface TelegramAuthData {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
}

// Очистка истекших кодов каждые 5 минут
setInterval(() => {
  const now = Date.now();
  for (const [code, data] of authCodes.entries()) {
    if (data.expiresAt < now) {
      authCodes.delete(code);
      console.log(`[TelegramAuth] Expired auth code removed: ${code.substring(0, 8)}...`);
    }
  }
}, 5 * 60 * 1000);

export class TelegramAuth {
  // Генерация уникального кода авторизации
  static generateAuthCode(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  // Создание кода авторизации для пользователя
  static createAuthCode(
    userId: number,
    firstName: string,
    lastName?: string,
    username?: string
  ): string {
    const code = this.generateAuthCode();
    const now = Date.now();

    authCodes.set(code, {
      userId,
      username,
      firstName,
      lastName,
      createdAt: now,
      expiresAt: now + 10 * 60 * 1000, // Код действителен 10 минут
    });

    console.log(`[TelegramAuth] Auth code created for user ${userId} (${username || firstName})`);

    return code;
  }

  // Проверка и получение данных по коду
  static validateAuthCode(code: string): AuthCodeData | null {
    const data = authCodes.get(code);

    if (!data) {
      console.log('[TelegramAuth] Invalid auth code');
      return null;
    }

    const now = Date.now();
    if (data.expiresAt < now) {
      authCodes.delete(code);
      console.log('[TelegramAuth] Auth code expired');
      return null;
    }

    // Удаляем код после использования (одноразовый)
    authCodes.delete(code);
    console.log(`[TelegramAuth] Auth code validated for user ${data.userId}`);

    return data;
  }

  // Проверка данных от Telegram Web App
  static verifyTelegramWebAppData(initData: string): TelegramAuthData | null {
    try {
      const params = new URLSearchParams(initData);
      const hash = params.get('hash');

      if (!hash) {
        console.error('[TelegramAuth] No hash in init data');
        return null;
      }

      // Удаляем hash из параметров для проверки
      params.delete('hash');

      // Сортируем параметры и создаем строку для проверки
      const dataCheckString = Array.from(params.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, value]) => `${key}=${value}`)
        .join('\n');

      // Создаем секретный ключ
      const secretKey = crypto
        .createHmac('sha256', 'WebAppData')
        .update(TELEGRAM_CONFIG.BOT_TOKEN)
        .digest();

      // Проверяем подпись
      const hmac = crypto
        .createHmac('sha256', secretKey)
        .update(dataCheckString)
        .digest('hex');

      if (hmac !== hash) {
        console.error('[TelegramAuth] Invalid hash');
        return null;
      }

      // Парсим данные пользователя
      const userParam = params.get('user');
      if (!userParam) {
        console.error('[TelegramAuth] No user data');
        return null;
      }

      const user = JSON.parse(userParam);
      const authDate = parseInt(params.get('auth_date') || '0');

      // Проверяем актуальность данных (не старше 1 часа)
      const now = Math.floor(Date.now() / 1000);
      if (now - authDate > 3600) {
        console.error('[TelegramAuth] Auth data too old');
        return null;
      }

      return {
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        username: user.username,
        photo_url: user.photo_url,
        auth_date: authDate,
        hash: hash,
      };
    } catch (error) {
      console.error('[TelegramAuth] Error verifying web app data:', error);
      return null;
    }
  }

  // Получение всех активных кодов (для отладки)
  static getActiveCodesCount(): number {
    const now = Date.now();
    let count = 0;

    for (const [_, data] of authCodes.entries()) {
      if (data.expiresAt > now) {
        count++;
      }
    }

    return count;
  }
}
