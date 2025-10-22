import jwt from 'jsonwebtoken';
import { NextRequest, NextResponse } from 'next/server';

// JWT секрет (в production используйте из env)
// ВАЖНО: Установите JWT_SECRET в переменных окружения на production!
const JWT_SECRET = process.env.JWT_SECRET ||
  (process.env.NODE_ENV === 'production'
    ? 'dps-tracker-prod-secret-2024-CHANGE-THIS-IMMEDIATELY'
    : 'your-secret-key-change-in-production');
const COOKIE_NAME = 'dps-auth-token';

// Логирование настроек при запуске (без вывода секретного ключа)
console.log('[Auth] JWT configuration:', {
  hasJwtSecret: !!process.env.JWT_SECRET,
  nodeEnv: process.env.NODE_ENV,
  cookieName: COOKIE_NAME
});

// Хранилище пользователей (в production используйте БД)
const users = new Map<number, UserData>();

export interface UserData {
  telegramId: number;
  username?: string;
  firstName: string;
  lastName?: string;
  photoUrl?: string;
  createdAt: number;
  lastLoginAt: number;
  phone?: string;
}

export interface JWTPayload {
  telegramId: number;
  username?: string;
  firstName: string;
  iat?: number;
  exp?: number;
}

export class AuthService {
  // Создание или обновление пользователя
  static async createOrUpdateUser(
    telegramId: number,
    firstName: string,
    lastName?: string,
    username?: string,
    photoUrl?: string
  ): Promise<UserData> {
    const existingUser = users.get(telegramId);
    const now = Date.now();

    if (existingUser) {
      // Обновляем существующего пользователя
      const updatedUser: UserData = {
        ...existingUser,
        firstName,
        lastName,
        username,
        photoUrl,
        lastLoginAt: now,
      };
      users.set(telegramId, updatedUser);
      console.log(`[Auth] User ${telegramId} updated`);
      return updatedUser;
    } else {
      // Создаем нового пользователя
      const newUser: UserData = {
        telegramId,
        username,
        firstName,
        lastName,
        photoUrl,
        createdAt: now,
        lastLoginAt: now,
      };
      users.set(telegramId, newUser);
      console.log(`[Auth] New user ${telegramId} created`);
      return newUser;
    }
  }

  // Поиск пользователя по Telegram ID
  static getUserByTelegramId(telegramId: number): UserData | null {
    return users.get(telegramId) || null;
  }

  // Генерация JWT токена
  static generateToken(user: UserData): string {
    const payload: JWTPayload = {
      telegramId: user.telegramId,
      username: user.username,
      firstName: user.firstName,
    };

    return jwt.sign(payload, JWT_SECRET, {
      expiresIn: '30d',
    });
  }

  // Проверка JWT токена с улучшенной обработкой ошибок
  static verifyToken(token: string): JWTPayload | null {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
      return decoded;
    } catch (error: any) {
      // Детальное логирование ошибок JWT
      if (error.name === 'JsonWebTokenError') {
        console.error('[Auth] Invalid token:', error.message);
        // Если ошибка подписи, возможно изменился JWT_SECRET
        if (error.message === 'invalid signature') {
          console.error('[Auth] Token signature mismatch - check JWT_SECRET environment variable');
        }
      } else if (error.name === 'TokenExpiredError') {
        console.error('[Auth] Token expired:', error.expiredAt);
      } else {
        console.error('[Auth] Token verification error:', error);
      }
      return null;
    }
  }

  // Установка токена в cookies (для API routes)
  static setAuthCookie(token: string, response: NextResponse): void {
    response.cookies.set(COOKIE_NAME, token, {
      maxAge: 30 * 24 * 60 * 60, // 30 дней
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      // Явно указываем domain для production
      ...(process.env.NODE_ENV === 'production' && { domain: '.dpstracker.ru' })
    });
  }

  // Получение токена из cookies
  static getAuthToken(req: NextRequest): string | null {
    const cookieStore = req.cookies;
    const tokenCookie = cookieStore.get(COOKIE_NAME);
    return tokenCookie?.value || null;
  }

  // Удаление токена из cookies
  static removeAuthCookie(response: NextResponse): void {
    response.cookies.set(COOKIE_NAME, '', {
      maxAge: 0,
      path: '/',
      // Явно указываем domain для production
      ...(process.env.NODE_ENV === 'production' && { domain: '.dpstracker.ru' })
    });
  }

  // Получение текущего пользователя из токена
  static getCurrentUser(req: NextRequest): UserData | null {
    const token = this.getAuthToken(req);
    if (!token) return null;

    const payload = this.verifyToken(token);
    if (!payload) return null;

    return this.getUserByTelegramId(payload.telegramId);
  }

  // Проверка авторизации
  static isAuthenticated(req: NextRequest): boolean {
    return this.getCurrentUser(req) !== null;
  }

  // Получение всех пользователей (для отладки)
  static getAllUsers(): UserData[] {
    return Array.from(users.values());
  }

  // Статистика пользователей
  static getUsersStats() {
    const allUsers = this.getAllUsers();
    const now = Date.now();
    const dayAgo = now - 24 * 60 * 60 * 1000;

    return {
      total: allUsers.length,
      activeToday: allUsers.filter(u => u.lastLoginAt > dayAgo).length,
      withUsername: allUsers.filter(u => u.username).length,
    };
  }
}
