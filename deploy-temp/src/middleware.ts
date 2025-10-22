import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Защищенные пути
  const protectedPaths = ['/profile', '/dashboard', '/settings'];

  // Проверяем, является ли путь защищенным
  const isProtectedPath = protectedPaths.some(path =>
    request.nextUrl.pathname.startsWith(path)
  );

  if (isProtectedPath) {
    // Проверяем наличие auth токена в cookies
    const authToken = request.cookies.get('dps-auth-token');

    if (!authToken) {
      // Перенаправляем на главную с параметром для показа модалки авторизации
      const url = new URL('/', request.url);
      url.searchParams.set('auth', 'required');
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\..*|auth).*)',
  ],
};
