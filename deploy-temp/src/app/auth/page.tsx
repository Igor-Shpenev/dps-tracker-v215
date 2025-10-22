'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '../../components/ui/button';

function AuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const code = searchParams.get('code');

    if (!code) {
      setStatus('error');
      setErrorMessage('Код авторизации не найден');
      return;
    }

    // Validate auth code
    validateAuthCode(code);
  }, [searchParams]);

  async function validateAuthCode(code: string) {
    try {
      // Validate auth code with new API
      const response = await fetch('/api/auth/telegram', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Ошибка авторизации');
      }

      // Save user data to localStorage
      const userData = {
        id: data.user.id,
        username: data.user.username || `user${data.user.id}`,
        firstName: data.user.firstName || 'User',
        lastName: data.user.lastName,
        isAuthenticated: true,
        authTimestamp: Date.now(),
        token: data.token
      };

      localStorage.setItem('user', JSON.stringify(userData));

      setStatus('success');

      // Redirect to main page after 2 seconds
      setTimeout(() => {
        router.push('/');
      }, 2000);
    } catch (error) {
      setStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Неизвестная ошибка');
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl text-center">
            {status === 'loading' && 'Авторизация...'}
            {status === 'success' && 'Успешно!'}
            {status === 'error' && 'Ошибка'}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center space-y-4">
          {status === 'loading' && (
            <>
              <Loader2 className="h-12 w-12 animate-spin text-blue-500" />
              <CardDescription className="text-center">
                Проверяем ваш код авторизации...
              </CardDescription>
            </>
          )}

          {status === 'success' && (
            <>
              <CheckCircle className="h-12 w-12 text-green-500" />
              <CardDescription className="text-center">
                Вы успешно авторизованы! Перенаправляем вас на главную страницу...
              </CardDescription>
            </>
          )}

          {status === 'error' && (
            <>
              <XCircle className="h-12 w-12 text-red-500" />
              <CardDescription className="text-center text-red-600">
                {errorMessage}
              </CardDescription>
              <div className="flex space-x-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => router.push('/')}
                >
                  На главную
                </Button>
                <Button
                  onClick={() => window.open('https://t.me/YourDPSBot', '_blank')}
                >
                  Открыть бота
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background px-4">
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center space-y-4 pt-6">
            <Loader2 className="h-12 w-12 animate-spin text-blue-500" />
            <CardDescription className="text-center">
              Загрузка...
            </CardDescription>
          </CardContent>
        </Card>
      </div>
    }>
      <AuthContent />
    </Suspense>
  );
}
