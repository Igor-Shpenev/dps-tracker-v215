"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Trophy, Medal, Award, Star, TrendingUp, Users, Filter, Crown, Zap, Target } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { motion, AnimatePresence } from 'framer-motion';

interface LeaderboardUser {
  rank: number;
  previousRank?: number;
  userId: string;
  userName: string;
  avatar?: string;
  level: number;
  totalXP: number;
  markersCreated: number;
  confirmations: number;
  reliabilityScore: number;
  achievements: number;
  badges: string[];
  isCurrentUser?: boolean;
  trend: 'up' | 'down' | 'same';
}

type Period = 'today' | 'week' | 'month' | 'all';
type Category = 'xp' | 'markers' | 'reliability' | 'achievements';

export default function LeaderboardPage() {
  const router = useRouter();
  const [selectedPeriod, setSelectedPeriod] = useState<Period>('all');
  const [selectedCategory, setSelectedCategory] = useState<Category>('xp');
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId] = useState('user123'); // В реальном приложении получаем из контекста

  useEffect(() => {
    loadLeaderboard();
  }, [selectedPeriod, selectedCategory]);

  const loadLeaderboard = async () => {
    setLoading(true);

    // Симуляция загрузки данных
    await new Promise(resolve => setTimeout(resolve, 500));

    // Моковые данные для демонстрации
    const mockData: LeaderboardUser[] = [
      {
        rank: 1,
        previousRank: 2,
        userId: '1',
        userName: 'Александр Петров',
        level: 42,
        totalXP: 12450,
        markersCreated: 234,
        confirmations: 567,
        reliabilityScore: 98,
        achievements: 45,
        badges: ['🏆 Легенда', '⭐ Топ-1', '💎 Безупречный'],
        trend: 'up'
      },
      {
        rank: 2,
        previousRank: 1,
        userId: '2',
        userName: 'Мария Иванова',
        level: 38,
        totalXP: 11200,
        markersCreated: 198,
        confirmations: 432,
        reliabilityScore: 95,
        achievements: 38,
        badges: ['👑 Гуру', '🎯 Точный глаз'],
        trend: 'down'
      },
      {
        rank: 3,
        previousRank: 3,
        userId: '3',
        userName: 'Дмитрий Соколов',
        level: 35,
        totalXP: 9800,
        markersCreated: 176,
        confirmations: 389,
        reliabilityScore: 92,
        achievements: 32,
        badges: ['⚡ Молния', '🛡️ Защитник'],
        trend: 'same'
      },
      {
        rank: 4,
        previousRank: 5,
        userId: 'user123',
        userName: 'Вы',
        level: 24,
        totalXP: 3450,
        markersCreated: 89,
        confirmations: 156,
        reliabilityScore: 92,
        achievements: 12,
        badges: ['✅ Проверяющий'],
        isCurrentUser: true,
        trend: 'up'
      },
      ...Array.from({ length: 20 }, (_, i) => ({
        rank: i + 5,
        previousRank: i + 5,
        userId: `user${i + 5}`,
        userName: `Пользователь ${i + 5}`,
        level: Math.floor(Math.random() * 30) + 10,
        totalXP: Math.floor(Math.random() * 5000) + 1000,
        markersCreated: Math.floor(Math.random() * 100) + 20,
        confirmations: Math.floor(Math.random() * 200) + 50,
        reliabilityScore: Math.floor(Math.random() * 30) + 70,
        achievements: Math.floor(Math.random() * 20) + 5,
        badges: [],
        trend: 'same' as const
      }))
    ];

    // Сортировка по выбранной категории
    const sorted = [...mockData].sort((a, b) => {
      switch (selectedCategory) {
        case 'xp':
          return b.totalXP - a.totalXP;
        case 'markers':
          return b.markersCreated - a.markersCreated;
        case 'reliability':
          return b.reliabilityScore - a.reliabilityScore;
        case 'achievements':
          return b.achievements - a.achievements;
        default:
          return 0;
      }
    });

    // Обновление рангов
    sorted.forEach((user, index) => {
      user.rank = index + 1;
    });

    setLeaderboard(sorted);
    setLoading(false);
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Crown className="w-6 h-6 text-yellow-500" />;
      case 2:
        return <Medal className="w-6 h-6 text-gray-400" />;
      case 3:
        return <Medal className="w-6 h-6 text-orange-600" />;
      default:
        return <span className="text-lg font-bold text-gray-600">#{rank}</span>;
    }
  };

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1:
        return 'bg-gradient-to-r from-yellow-100 to-yellow-50 dark:from-yellow-900/20 dark:to-yellow-800/10 border-yellow-300';
      case 2:
        return 'bg-gradient-to-r from-gray-100 to-gray-50 dark:from-gray-800/50 dark:to-gray-700/30 border-gray-300';
      case 3:
        return 'bg-gradient-to-r from-orange-100 to-orange-50 dark:from-orange-900/20 dark:to-orange-800/10 border-orange-300';
      default:
        return 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700';
    }
  };

  const getTrendIcon = (trend: string, previousRank?: number, currentRank?: number) => {
    if (!previousRank || !currentRank) return null;

    const diff = previousRank - currentRank;
    if (diff > 0) {
      return (
        <div className="flex items-center text-green-600">
          <TrendingUp className="w-4 h-4" />
          <span className="text-xs ml-1">+{diff}</span>
        </div>
      );
    } else if (diff < 0) {
      return (
        <div className="flex items-center text-red-600">
          <TrendingUp className="w-4 h-4 rotate-180" />
          <span className="text-xs ml-1">{diff}</span>
        </div>
      );
    }
    return <div className="text-gray-400 text-xs">−</div>;
  };

  const getCategoryValue = (user: LeaderboardUser, category: Category) => {
    switch (category) {
      case 'xp':
        return `${user.totalXP.toLocaleString()} XP`;
      case 'markers':
        return `${user.markersCreated} меток`;
      case 'reliability':
        return `${user.reliabilityScore}%`;
      case 'achievements':
        return `${user.achievements} достижений`;
      default:
        return '';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-indigo-50 dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push('/')}
                className="flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Назад
              </Button>
              <div>
                <h1 className="text-2xl font-bold flex items-center gap-2">
                  <Trophy className="w-6 h-6 text-yellow-500" />
                  Таблица лидеров
                </h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Лучшие пользователи DPS Трекера
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Users className="w-4 h-4" />
              <span>{leaderboard.length} участников</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="max-w-6xl mx-auto px-4 py-6">
        <Card className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Period Filter */}
            <div className="flex-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                Период
              </label>
              <div className="flex gap-2">
                {(['today', 'week', 'month', 'all'] as Period[]).map(period => (
                  <Button
                    key={period}
                    variant={selectedPeriod === period ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedPeriod(period)}
                  >
                    {period === 'today' && 'Сегодня'}
                    {period === 'week' && 'Неделя'}
                    {period === 'month' && 'Месяц'}
                    {period === 'all' && 'Всё время'}
                  </Button>
                ))}
              </div>
            </div>

            {/* Category Filter */}
            <div className="flex-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
                Категория
              </label>
              <div className="flex gap-2">
                {(['xp', 'markers', 'reliability', 'achievements'] as Category[]).map(category => (
                  <Button
                    key={category}
                    variant={selectedCategory === category ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedCategory(category)}
                    className="flex items-center gap-1"
                  >
                    {category === 'xp' && <><Zap className="w-3 h-3" /> XP</>}
                    {category === 'markers' && <><Target className="w-3 h-3" /> Метки</>}
                    {category === 'reliability' && <><Star className="w-3 h-3" /> Надежность</>}
                    {category === 'achievements' && <><Trophy className="w-3 h-3" /> Достижения</>}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Leaderboard */}
        <div className="mt-6 space-y-2">
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
              <p className="mt-2 text-gray-600">Загрузка рейтинга...</p>
            </div>
          ) : (
            <AnimatePresence>
              {leaderboard.map((user, index) => (
                <motion.div
                  key={user.userId}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card
                    className={`p-4 ${getRankColor(user.rank)} ${
                      user.isCurrentUser ? 'ring-2 ring-blue-500 ring-offset-2' : ''
                    } border transition-all hover:shadow-lg cursor-pointer`}
                    onClick={() => router.push(`/profile/${user.userId}`)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        {/* Rank */}
                        <div className="flex items-center gap-2 min-w-[80px]">
                          {getRankIcon(user.rank)}
                          {getTrendIcon(user.trend, user.previousRank, user.rank)}
                        </div>

                        {/* User Info */}
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-400 to-indigo-400 flex items-center justify-center text-white font-bold">
                            {user.userName.split(' ').map(n => n[0]).join('')}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold text-lg">
                                {user.isCurrentUser ? 'Вы' : user.userName}
                              </h3>
                              <Badge variant="secondary" className="text-xs">
                                Ур. {user.level}
                              </Badge>
                            </div>
                            {user.badges.length > 0 && (
                              <div className="flex gap-1 mt-1">
                                {user.badges.slice(0, 3).map((badge, idx) => (
                                  <span key={idx} className="text-xs bg-white/50 dark:bg-gray-700/50 px-2 py-0.5 rounded-full">
                                    {badge}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                            {getCategoryValue(user, selectedCategory)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {selectedCategory === 'xp' && 'Опыт'}
                            {selectedCategory === 'markers' && 'Создано меток'}
                            {selectedCategory === 'reliability' && 'Надежность'}
                            {selectedCategory === 'achievements' && 'Разблокировано'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>

        {/* Load More */}
        {!loading && leaderboard.length >= 20 && (
          <div className="text-center mt-8">
            <Button variant="outline" onClick={() => {/* Load more */}}>
              Показать больше
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
