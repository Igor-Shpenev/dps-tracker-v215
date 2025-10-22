"use client";

import React from 'react';
import { useGamification } from '../lib/gamification-context';
import { TrendingUp, Zap, Star, Crown } from 'lucide-react';
import { Progress } from './ui/progress';

interface LevelProgressBarProps {
  compact?: boolean;
  showDetails?: boolean;
}

export function LevelProgressBar({ compact = false, showDetails = true }: LevelProgressBarProps) {
  const { userLevel, recentXP } = useGamification();

  const getRankIcon = (rank: string) => {
    if (rank.includes('Легенд')) return <Crown className="w-4 h-4" />;
    if (rank.includes('Мастер') || rank.includes('Гуру')) return <Star className="w-4 h-4" />;
    if (rank.includes('Эксперт')) return <Zap className="w-4 h-4" />;
    return <TrendingUp className="w-4 h-4" />;
  };

  const getRankColor = (rank: string) => {
    if (rank.includes('Легенд')) return 'text-yellow-500 bg-yellow-100 dark:bg-yellow-900/20';
    if (rank.includes('Гуру')) return 'text-pink-500 bg-pink-100 dark:bg-pink-900/20';
    if (rank.includes('Мастер')) return 'text-red-500 bg-red-100 dark:bg-red-900/20';
    if (rank.includes('Эксперт')) return 'text-orange-500 bg-orange-100 dark:bg-orange-900/20';
    if (rank.includes('Следопыт')) return 'text-purple-500 bg-purple-100 dark:bg-purple-900/20';
    if (rank.includes('Разведчик')) return 'text-green-500 bg-green-100 dark:bg-green-900/20';
    if (rank.includes('Наблюдатель')) return 'text-blue-500 bg-blue-100 dark:bg-blue-900/20';
    return 'text-gray-500 bg-gray-100 dark:bg-gray-900/20';
  };

  const getProgressColor = (level: number) => {
    if (level >= 90) return 'bg-gradient-to-r from-yellow-400 to-orange-400';
    if (level >= 70) return 'bg-gradient-to-r from-pink-400 to-purple-400';
    if (level >= 50) return 'bg-gradient-to-r from-purple-400 to-indigo-400';
    if (level >= 30) return 'bg-gradient-to-r from-green-400 to-emerald-400';
    if (level >= 10) return 'bg-gradient-to-r from-blue-400 to-cyan-400';
    return 'bg-gradient-to-r from-gray-400 to-gray-500';
  };

  if (compact) {
    return (
      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-gray-800 dark:to-gray-700 rounded-lg p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className={`px-2 py-1 rounded-full flex items-center gap-1 text-xs font-medium ${getRankColor(userLevel.rank)}`}>
              {getRankIcon(userLevel.rank)}
              <span>{userLevel.rank}</span>
            </div>
            <span className="text-lg font-bold">Ур. {userLevel.level}</span>
          </div>
          <span className="text-xs text-gray-500">
            {userLevel.currentXP}/{userLevel.requiredXP} XP
          </span>
        </div>
        <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${getProgressColor(userLevel.level)}`}
            style={{ width: `${userLevel.percentToNext}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
      {/* Header */}
      <div className={`p-4 ${getProgressColor(userLevel.level)}`}>
        <div className="flex items-center justify-between text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 backdrop-blur-sm rounded-lg">
              {getRankIcon(userLevel.rank)}
            </div>
            <div>
              <h3 className="text-lg font-bold">Уровень {userLevel.level}</h3>
              <p className="text-sm opacity-90">{userLevel.rank}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold">{userLevel.totalXP}</p>
            <p className="text-xs opacity-80">Всего XP</p>
          </div>
        </div>
      </div>

      {/* Progress Section */}
      <div className="p-4">
        <div className="mb-2 flex justify-between text-sm">
          <span className="text-gray-600 dark:text-gray-400">Прогресс к уровню {userLevel.level + 1}</span>
          <span className="font-medium">{userLevel.currentXP}/{userLevel.requiredXP} XP</span>
        </div>
        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${getProgressColor(userLevel.level)}`}
            style={{ width: `${userLevel.percentToNext}%` }}
          />
        </div>
        <div className="mt-1 text-xs text-gray-500 text-right">
          {Math.round(userLevel.percentToNext)}% завершено
        </div>

        {/* Next Rank Info */}
        {userLevel.rank !== userLevel.nextRank && (
          <div className="mt-4 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg">
            <p className="text-xs text-gray-600 dark:text-gray-400">Следующий ранг</p>
            <p className="font-medium text-indigo-600 dark:text-indigo-400">{userLevel.nextRank}</p>
          </div>
        )}

        {/* Recent XP Events */}
        {showDetails && recentXP.length > 0 && (
          <div className="mt-4">
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Последняя активность</h4>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {recentXP.slice(0, 5).map((event, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs bg-gray-50 dark:bg-gray-700/50 rounded px-2 py-1">
                  <span className="text-gray-600 dark:text-gray-400">{event.action}</span>
                  <span className="font-medium text-green-600 dark:text-green-400">+{event.xp} XP</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
