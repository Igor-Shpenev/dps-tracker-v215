"use client";

import React, { useEffect, useState } from 'react';
import { Award, TrendingUp, CheckCircle, XCircle, MapPin, Shield, Star, Trophy } from 'lucide-react';
import { useI18n } from '../lib/i18n-context';
import { useNotifications } from '../lib/notification-context';
import { Skeleton } from './ui/skeleton';

interface UserReliability {
  userId: string;
  userName: string;
  totalConfirmations: number;
  totalCancellations: number;
  markersCreated: number;
  reliabilityScore: number;
  level: 'новичок' | 'участник' | 'эксперт' | 'гуру';
  badges: string[];
}

interface UserReliabilityCardProps {
  userId?: string;
  compact?: boolean;
}

export function UserReliabilityCard({ userId, compact = false }: UserReliabilityCardProps) {
  const { t } = useI18n();
  const { user } = useNotifications();
  const [reliability, setReliability] = useState<UserReliability | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadReliability();
  }, [userId, user]);

  const loadReliability = async () => {
    try {
      setLoading(true);
      setError(null);

      const url = userId
        ? `/api/users/reliability?userId=${userId}`
        : '/api/users/reliability';

      const response = await fetch(url);

      if (response.ok) {
        const data = await response.json();
        setReliability(data);
      } else {
        throw new Error('Failed to load reliability');
      }
    } catch (error) {
      console.error('Error loading reliability:', error);
      setError('Не удалось загрузить статистику');

      // Set default values
      setReliability({
        userId: userId || user?.userId?.toString() || '',
        userName: user?.username || user?.firstName || 'Пользователь',
        totalConfirmations: 0,
        totalCancellations: 0,
        markersCreated: 0,
        reliabilityScore: 50,
        level: 'новичок',
        badges: []
      });
    } finally {
      setLoading(false);
    }
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'гуру': return 'text-purple-600 bg-purple-100';
      case 'эксперт': return 'text-blue-600 bg-blue-100';
      case 'участник': return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getLevelIcon = (level: string) => {
    switch (level) {
      case 'гуру': return <Trophy className="w-4 h-4" />;
      case 'эксперт': return <Star className="w-4 h-4" />;
      case 'участник': return <Shield className="w-4 h-4" />;
      default: return <Award className="w-4 h-4" />;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-blue-600';
    if (score >= 40) return 'text-yellow-600';
    return 'text-red-600';
  };

  if (loading) {
    return (
      <div className={`${compact ? 'p-3' : 'p-4'} space-y-3`}>
        <Skeleton className="h-6 w-32" />
        <div className="flex gap-2">
          <Skeleton className="h-10 w-20" />
          <Skeleton className="h-10 w-24" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </div>
    );
  }

  if (!reliability) return null;

  if (compact) {
    // Compact view for settings panel
    return (
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-700 rounded-lg p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className={`px-2 py-1 rounded-full flex items-center gap-1 text-xs font-medium ${getLevelColor(reliability.level)}`}>
              {getLevelIcon(reliability.level)}
              <span>{reliability.level}</span>
            </div>
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {reliability.userName}
            </span>
          </div>
          <div className={`text-lg font-bold ${getScoreColor(reliability.reliabilityScore)}`}>
            {reliability.reliabilityScore}%
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="text-center">
            <div className="font-bold text-green-600">{reliability.totalConfirmations}</div>
            <div className="text-gray-500">подтв.</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-blue-600">{reliability.markersCreated}</div>
            <div className="text-gray-500">создано</div>
          </div>
          <div className="text-center">
            <div className="font-bold text-red-600">{reliability.totalCancellations}</div>
            <div className="text-gray-500">отмен</div>
          </div>
        </div>

        {reliability.badges.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {reliability.badges.map((badge, idx) => (
              <span key={idx} className="text-xs bg-white/80 dark:bg-gray-800/80 px-2 py-0.5 rounded-full">
                {badge}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Full view
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
      {/* Header with gradient */}
      <div className="bg-gradient-to-r from-blue-500 to-indigo-600 p-4 text-white">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold">Статистика надежности</h3>
          <div className={`px-3 py-1 rounded-full flex items-center gap-2 bg-white/20 backdrop-blur-sm`}>
            {getLevelIcon(reliability.level)}
            <span className="font-medium">{reliability.level}</span>
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold">{reliability.reliabilityScore}%</span>
          <span className="text-sm opacity-80">рейтинг надежности</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="p-4">
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <CheckCircle className="w-6 h-6 text-green-600 mx-auto mb-1" />
            <div className="text-xl font-bold text-green-600">{reliability.totalConfirmations}</div>
            <div className="text-xs text-gray-600 dark:text-gray-400">Подтверждений</div>
          </div>

          <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <MapPin className="w-6 h-6 text-blue-600 mx-auto mb-1" />
            <div className="text-xl font-bold text-blue-600">{reliability.markersCreated}</div>
            <div className="text-xs text-gray-600 dark:text-gray-400">Меток создано</div>
          </div>

          <div className="text-center p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
            <XCircle className="w-6 h-6 text-red-600 mx-auto mb-1" />
            <div className="text-xl font-bold text-red-600">{reliability.totalCancellations}</div>
            <div className="text-xs text-gray-600 dark:text-gray-400">Отмен</div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>Новичок</span>
            <span>Гуру</span>
          </div>
          <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-yellow-400 via-green-500 to-purple-600 transition-all duration-500"
              style={{ width: `${reliability.reliabilityScore}%` }}
            />
          </div>
        </div>

        {/* Badges */}
        {reliability.badges.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Достижения</h4>
            <div className="flex flex-wrap gap-2">
              {reliability.badges.map((badge, idx) => (
                <span key={idx} className="inline-flex items-center gap-1 px-3 py-1 bg-gradient-to-r from-yellow-100 to-orange-100 dark:from-yellow-900/20 dark:to-orange-900/20 text-sm font-medium rounded-full">
                  {badge}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Tips */}
        <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <p className="text-xs text-blue-700 dark:text-blue-300">
            💡 Совет: Подтверждайте метки других пользователей и создавайте точные метки, чтобы повысить свой рейтинг надежности.
          </p>
        </div>
      </div>
    </div>
  );
}
