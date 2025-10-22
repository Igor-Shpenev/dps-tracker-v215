'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Loader2, User, Calendar, Clock, LogOut, MapPin, Bot } from 'lucide-react';
import { toast } from 'sonner';

interface UserProfile {
  id: number;
  username?: string;
  firstName: string;
  lastName?: string;
  photoUrl?: string;
  createdAt: number;
  lastLoginAt: number;
}

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    fetchUserProfile();
  }, []);

  async function fetchUserProfile() {
    try {
      const response = await fetch('/api/auth/telegram', {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        if (response.status === 401) {
          // Не авторизован - перенаправляем на главную
          toast.error('Необходима авторизация');
          router.push('/');
          return;
        }
        throw new Error('Ошибка загрузки профиля');
      }

      const data = await response.json();
      setUser(data.user);
    } catch (error) {
      console.error('Error fetching profile:', error);
      toast.error('Не удалось загрузить профиль');
      router.push('/');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    try {
      const response = await fetch('/api/auth/telegram', {
        method: 'DELETE',
        credentials: 'include',
      });

      if (response.ok) {
        // Очищаем localStorage
        localStorage.removeItem('user');
        toast.success('Вы успешно вышли из системы');
        router.push('/');
      } else {
        throw new Error('Ошибка при выходе');
      }
    } catch (error) {
      console.error('Error during logout:', error);
      toast.error('Не удалось выйти из системы');
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center space-y-4 pt-6">
            <Loader2 className="h-12 w-12 animate-spin text-blue-500" />
            <CardDescription>Загрузка профиля...</CardDescription>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Заголовок */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Личный кабинет</h1>
          <Button
            variant="outline"
            onClick={() => router.push('/')}
          >
            <MapPin className="w-4 h-4 mr-2" />
            На карту
          </Button>
        </div>

        {/* Основная информация */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Информация о пользователе
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Имя</p>
                <p className="font-medium">
                  {user.firstName} {user.lastName || ''}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Username</p>
                <p className="font-medium">
                  {user.username ? `@${user.username}` : 'Не указан'}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Telegram ID</p>
                <p className="font-mono text-sm">{user.id}</p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground">Статус</p>
                <Badge variant="default" className="mt-1">
                  Активен
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Даты */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Активность
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Дата регистрации</p>
                  <p className="font-medium">
                    {new Date(user.createdAt).toLocaleDateString('ru-RU', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Последний вход</p>
                  <p className="font-medium">
                    {new Date(user.lastLoginAt).toLocaleDateString('ru-RU', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Настройки уведомлений */}
        <Card>
          <CardHeader>
            <CardTitle>Настройки уведомлений</CardTitle>
            <CardDescription>
              Управление уведомлениями от Telegram бота
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Уведомления о новых маркерах</p>
                <p className="text-sm text-muted-foreground">
                  Получать сообщения о новых ДПС постах
                </p>
              </div>
              <Badge variant="outline">Скоро</Badge>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Уведомления на маршруте</p>
                <p className="text-sm text-muted-foreground">
                  Предупреждения о ДПС на вашем маршруте
                </p>
              </div>
              <Badge variant="outline">Скоро</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Действия */}
        <Card>
          <CardHeader>
            <CardTitle>Действия</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => window.open('https://t.me/YourDPSBot', '_blank')}
            >
              <Bot className="w-4 h-4 mr-2" />
              Открыть Telegram бота
            </Button>

            <Button
              variant="destructive"
              className="w-full justify-start"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Выйти из системы
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
