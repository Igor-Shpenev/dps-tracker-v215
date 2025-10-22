import { NextRequest, NextResponse } from 'next/server';
import { TelegramAuth } from '../../../../lib/telegram-auth';
import { AuthService } from '../../../../lib/auth';

// Валидация кода авторизации
export async function POST(request: NextRequest) {
  try {
    const { code } = await request.json();

    if (!code) {
      return NextResponse.json(
        { error: 'Auth code is required' },
        { status: 400 }
      );
    }

    console.log(`[Auth] Validating auth code: ${code}`);

    // Проверяем код
    const authData = TelegramAuth.validateAuthCode(code);

    if (!authData) {
      console.error(`[Auth] Invalid auth code: ${code}`);
      return NextResponse.json(
        { error: 'Invalid or expired auth code' },
        { status: 401 }
      );
    }

    console.log(`[Auth] Auth data received:`, authData);

    // Создаем или обновляем пользователя
    const user = await AuthService.createOrUpdateUser(
      authData.userId,
      authData.firstName,
      authData.lastName,
      authData.username
    );

    // Генерируем JWT токен
    const token = AuthService.generateToken(user);

    console.log(`[Auth] Token generated for user ${user.telegramId}`);

    // Создаем response
    const response = NextResponse.json({
      ok: true,
      user: {
        id: user.telegramId,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
      },
      token,
      message: 'Авторизация успешна!'
    });

    // Устанавливаем токен в cookies используя встроенный API NextResponse
    response.cookies.set('dps-auth-token', token, {
      maxAge: 30 * 24 * 60 * 60, // 30 дней
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      // Явно указываем domain для production
      ...(process.env.NODE_ENV === 'production' && { domain: '.dpstracker.ru' })
    });

    console.log(`[Auth] User ${user.telegramId} authenticated successfully, cookie set`);
    return response;

  } catch (error) {
    console.error('[Auth] Error validating code:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Проверка данных от Telegram Web App
export async function PUT(request: NextRequest) {
  try {
    const { initData } = await request.json();

    if (!initData) {
      return NextResponse.json(
        { error: 'Init data is required' },
        { status: 400 }
      );
    }

    console.log(`[Auth] Verifying Telegram Web App data`);

    // Проверяем данные от Telegram Web App
    const authData = TelegramAuth.verifyTelegramWebAppData(initData);

    if (!authData) {
      console.error(`[Auth] Invalid Telegram Web App data`);
      return NextResponse.json(
        { error: 'Invalid Telegram data' },
        { status: 401 }
      );
    }

    console.log(`[Auth] Web App auth data received:`, authData);

    // Создаем или обновляем пользователя
    const user = await AuthService.createOrUpdateUser(
      authData.id,
      authData.first_name,
      authData.last_name,
      authData.username,
      authData.photo_url
    );

    // Генерируем JWT токен
    const token = AuthService.generateToken(user);

    console.log(`[Auth] Token generated for user ${user.telegramId} via Web App`);

    // Создаем response
    const response = NextResponse.json({
      ok: true,
      user: {
        id: user.telegramId,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        photoUrl: user.photoUrl,
      },
      token,
      message: 'Авторизация успешна!'
    });

    // Устанавливаем токен в cookies используя встроенный API NextResponse
    response.cookies.set('dps-auth-token', token, {
      maxAge: 30 * 24 * 60 * 60, // 30 дней
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      // Явно указываем domain для production
      ...(process.env.NODE_ENV === 'production' && { domain: '.dpstracker.ru' })
    });

    console.log(`[Auth] User ${user.telegramId} authenticated via Web App, cookie set`);
    return response;

  } catch (error) {
    console.error('[Auth] Error verifying Telegram data:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Получение текущего пользователя
export async function GET(request: NextRequest) {
  try {
    // Получаем токен из cookies напрямую через NextRequest
    const cookieStore = request.cookies;
    const tokenCookie = cookieStore.get('dps-auth-token');

    console.log(`[Auth] GET /api/auth/telegram - checking auth status`);
    console.log(`[Auth] Cookie found:`, tokenCookie ? 'yes' : 'no');

    if (!tokenCookie?.value) {
      console.log(`[Auth] No auth token found in cookies`);
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Проверяем токен
    const payload = AuthService.verifyToken(tokenCookie.value);
    if (!payload) {
      console.log(`[Auth] Invalid token`);
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // Получаем пользователя
    const user = AuthService.getUserByTelegramId(payload.telegramId);
    if (!user) {
      console.log(`[Auth] User not found for ID: ${payload.telegramId}`);
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    console.log(`[Auth] User ${user.telegramId} authenticated`);

    return NextResponse.json({
      ok: true,
      user: {
        id: user.telegramId,
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        photoUrl: user.photoUrl,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      }
    });

  } catch (error) {
    console.error('[Auth] Error getting current user:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Выход из системы
export async function DELETE(request: NextRequest) {
  try {
    const response = NextResponse.json({
      ok: true,
      message: 'Вы успешно вышли из системы'
    });

    // Удаляем cookie используя встроенный API NextResponse
    response.cookies.set('dps-auth-token', '', {
      maxAge: 0,
      path: '/',
      // Явно указываем domain для production
      ...(process.env.NODE_ENV === 'production' && { domain: '.dpstracker.ru' })
    });

    console.log(`[Auth] User logged out, cookie deleted`);

    return response;

  } catch (error) {
    console.error('[Auth] Error during logout:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
