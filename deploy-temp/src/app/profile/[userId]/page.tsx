"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Trophy, Target, Shield, Calendar, Activity, Share2, MapPin, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { Badge } from '../../../components/ui/badge';
import { toast } from 'sonner';

interface UserProfile {
  userId: string;
  userName: string;
  totalConfirmations: number;
  totalCancellations: number;
  markersCreated: number;
  reliabilityScore: number;
  level: number;
  totalXP: number;
  rank: string;
  badges: string[];
  joinedDate: Date;
  lastActive: Date;
  achievements: Array<{
    id: string;
    name: string;
    description: string;
    points: number;
    unlockedAt: Date;
  }>;
  recentActivity: Array<{
    type: string;
    description: string;
    timestamp: Date;
  }>;
  stats: {
    totalMarkers: number;
    totalConfirmations: number;
    totalCancellations: number;
    averageResponseTime: string;
    mostActiveHour: number;
    mostActiveDay: string;
  };
}

export default function ProfilePage() {
  const params = useParams();
  const router = useRouter();
  const userId = params.userId as string;

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadProfile();
  }, [userId]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError(null);

      // В реальном приложении здесь будет запрос к API
      // Сейчас используем моковые данные
      const mockProfile: UserProfile = {
        userId,
        userName: 'Александр Петров',
        totalConfirmations: 156,
        totalCancellations: 12,
        markersCreated: 89,
        reliabilityScore: 92,
        level: 24,
        totalXP: 3450,
        rank: 'Наблюдатель',
        badges: ['🏆 Создатель', '✅ Проверяющий', '⭐ Надежный'],
        joinedDate: new Date('2024-01-15'),
        lastActive: new Date(),
        achievements: [
          {
            id: '1',
            name: 'Первая метка',
            description: 'Создайте свою первую метку',
            points: 10,
            unlockedAt: new Date('2024-01-15')
          },
          {
            id: '2',
            name: 'Картограф',
            description: 'Создайте 10 меток',
            points: 50,
            unlockedAt: new Date('2024-02-01')
          },
          {
            id: '3',
            name: 'Проверяющий',
            description: 'Подтвердите 10 меток',
            points: 30,
            unlockedAt: new Date('2024-02-10')
          }
        ],
        recentActivity: [
          {
            type: 'marker_created',
            description: 'Создал метку ДПС на Тверской',
            timestamp: new Date(Date.now() - 1000 * 60 * 30)
          },
          {
            type: 'marker_confirmed',
            description: 'Подтвердил метку на Ленинском проспекте',
            timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2)
          },
          {
            type: 'achievement_unlocked',
            description: 'Разблокировал достижение "Опытный наблюдатель"',
            timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5)
          }
        ],
        stats: {
          totalMarkers: 89,
          totalConfirmations: 156,
          totalCancellations: 12,
          averageResponseTime: '12 мин',
          mostActiveHour: 18,
          mostActiveDay: 'Пятница'
        }
      };

      setProfile(mockProfile);
    } catch (err) {
      setError('Не удалось загрузить профиль');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const shareProfile = () => {
    const profileUrl = `${window.location.origin}/profile/${userId}`;
    navigator.clipboard.writeText(profileUrl);
    toast.success('Ссылка на профиль скопирована!');
  };

  const getRankColor = (rank: string) => {
    if (rank.includes('Легенд')) return 'bg-gradient-to-r from-yellow-400 to-orange-400';
    if (rank.includes('Гуру')) return 'bg-gradient-to-r from-pink-400 to-purple-400';
    if (rank.includes('Мастер')) return 'bg-gradient-to-r from-red-400 to-pink-400';
    if (rank.includes('Эксперт')) return 'bg-gradient-to-r from-orange-400 to-yellow-400';
    if (rank.includes('Следопыт')) return 'bg-gradient-to-r from-purple-400 to-indigo-400';
    if (rank.includes('Разведчик')) return 'bg-gradient-to-r from-green-400 to-emerald-400';
    if (rank.includes('Наблюдатель')) return 'bg-gradient-to-r from-blue-400 to-cyan-400';
    return 'bg-gradient-to-r from-gray-400 to-gray-500';
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const formatTimeAgo = (date: Date) => {
    const now = Date.now();
    const diff = now - new Date(date).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days} дн. назад`;
    if (hours > 0) return `${hours} ч. назад`;
    if (minutes > 0) return `${minutes} мин. назад`;
    return 'Только что';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-lg">Загрузка профиля...</div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg text-red-600 mb-4">{error || 'Профиль не найден'}</p>
          <Button onClick={() => router.push('/')}>
            Вернуться на главную
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push('/')}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Назад
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={shareProfile}
              className="flex items-center gap-2"
            >
              <Share2 className="w-4 h-4" />
              Поделиться
            </Button>
          </div>
        </div>
      </div>

      {/* Profile Content */}
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* Profile Header Card */}
        <Card className="overflow-hidden">
          <div className={`h-32 ${getRankColor(profile.rank)}`} />
          <div className="p-6 -mt-16">
            <div className="bg-white dark:bg-gray-800 rounded-full w-24 h-24 flex items-center justify-center text-3xl font-bold shadow-lg">
              {profile.userName.split(' ').map(n => n[0]).join('')}
            </div>
            <div className="mt-4">
              <h1 className="text-2xl font-bold">{profile.userName}</h1>
              <div className="flex items-center gap-4 mt-2 text-sm text-gray-600 dark:text-gray-400">
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  Присоединился {formatDate(profile.joinedDate)}
                </span>
                <span className="flex items-center gap-1">
                  <Activity className="w-4 h-4" />
                  Активен {formatTimeAgo(profile.lastActive)}
                </span>
              </div>
            </div>

            {/* Level and Rank */}
            <div className="flex items-center gap-4 mt-4">
              <div className="flex items-center gap-2">
                <Badge variant="default" className="text-lg px-3 py-1">
                  Уровень {profile.level}
                </Badge>
                <Badge variant="secondary">
                  {profile.rank}
                </Badge>
              </div>
              <div className="text-sm">
                <span className="font-bold">{profile.totalXP}</span> XP
              </div>
            </div>

            {/* Badges */}
            {profile.badges.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-4">
                {profile.badges.map((badge, idx) => (
                  <span key={idx} className="px-3 py-1 bg-yellow-100 dark:bg-yellow-900/20 text-sm rounded-full">
                    {badge}
                  </span>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Созданные метки</p>
                <p className="text-2xl font-bold">{profile.stats.totalMarkers}</p>
              </div>
              <MapPin className="w-8 h-8 text-blue-500" />
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Подтверждения</p>
                <p className="text-2xl font-bold">{profile.stats.totalConfirmations}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-500" />
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Надежность</p>
                <p className="text-2xl font-bold">{profile.reliabilityScore}%</p>
              </div>
              <Shield className="w-8 h-8 text-purple-500" />
            </div>
          </Card>
        </div>

        {/* Activity Stats */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Статистика активности</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Среднее время отклика</p>
              <p className="font-medium">{profile.stats.averageResponseTime}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Самый активный час</p>
              <p className="font-medium">{profile.stats.mostActiveHour}:00</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Самый активный день</p>
              <p className="font-medium">{profile.stats.mostActiveDay}</p>
            </div>
          </div>
        </Card>

        {/* Achievements */}
        {profile.achievements.length > 0 && (
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Trophy className="w-5 h-5" />
              Достижения
            </h2>
            <div className="space-y-3">
              {profile.achievements.map(achievement => (
                <div key={achievement.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                  <div>
                    <h3 className="font-medium">{achievement.name}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{achievement.description}</p>
                  </div>
                  <div className="text-right">
                    <Badge variant="secondary">{achievement.points} pts</Badge>
                    <p className="text-xs text-gray-500 mt-1">{formatDate(achievement.unlockedAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Recent Activity */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Последняя активность</h2>
          <div className="space-y-3">
            {profile.recentActivity.map((activity, idx) => (
              <div key={idx} className="flex items-start gap-3 pb-3 border-b last:border-0">
                <div className="w-2 h-2 rounded-full bg-blue-500 mt-2" />
                <div className="flex-1">
                  <p className="text-sm">{activity.description}</p>
                  <p className="text-xs text-gray-500">{formatTimeAgo(activity.timestamp)}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
