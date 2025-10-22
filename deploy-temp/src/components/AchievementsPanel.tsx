"use client";

import React, { useState } from 'react';
import { useGamification, Achievement, DailyQuest } from '../lib/gamification-context';
import { Trophy, Target, Clock, ChevronRight, Lock, CheckCircle, Star } from 'lucide-react';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

export function AchievementsPanel() {
  const {
    achievements,
    dailyQuests,
    getTotalPoints,
    refreshDailyQuests
  } = useGamification();

  const [selectedCategory, setSelectedCategory] = useState<'all' | 'markers' | 'reliability' | 'social' | 'special'>('all');

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'legendary': return 'text-yellow-500 bg-yellow-100 dark:bg-yellow-900/20 border-yellow-300';
      case 'epic': return 'text-purple-500 bg-purple-100 dark:bg-purple-900/20 border-purple-300';
      case 'rare': return 'text-blue-500 bg-blue-100 dark:bg-blue-900/20 border-blue-300';
      default: return 'text-gray-500 bg-gray-100 dark:bg-gray-900/20 border-gray-300';
    }
  };

  const getRarityLabel = (rarity: string) => {
    switch (rarity) {
      case 'legendary': return 'Легендарное';
      case 'epic': return 'Эпическое';
      case 'rare': return 'Редкое';
      default: return 'Обычное';
    }
  };

  const filteredAchievements = selectedCategory === 'all'
    ? achievements
    : achievements.filter(a => a.category === selectedCategory);

  const unlockedCount = achievements.filter(a => a.unlocked).length;
  const completedQuests = dailyQuests.filter(q => q.completed).length;

  const timeUntilReset = () => {
    const now = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    const diff = tomorrow.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    return `${hours}ч ${minutes}м`;
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-500 to-indigo-600 p-4 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Trophy className="w-5 h-5" />
              Достижения и задания
            </h3>
            <p className="text-sm opacity-90 mt-1">
              {unlockedCount}/{achievements.length} достижений • {getTotalPoints()} очков
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="quests" className="p-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="quests">
            Ежедневные задания
            {completedQuests > 0 && (
              <Badge variant="secondary" className="ml-2">
                {completedQuests}/{dailyQuests.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="achievements">
            Достижения
            <Badge variant="secondary" className="ml-2">
              {unlockedCount}
            </Badge>
          </TabsTrigger>
        </TabsList>

        {/* Daily Quests Tab */}
        <TabsContent value="quests" className="space-y-3 mt-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Обновление через: {timeUntilReset()}
            </p>
            <button
              onClick={refreshDailyQuests}
              className="text-xs text-blue-600 hover:text-blue-700"
            >
              Обновить
            </button>
          </div>

          {dailyQuests.map(quest => (
            <QuestCard key={quest.id} quest={quest} />
          ))}

          {completedQuests === dailyQuests.length && (
            <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg text-center">
              <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
              <p className="font-medium text-green-700 dark:text-green-300">
                Все задания выполнены!
              </p>
              <p className="text-sm text-green-600 dark:text-green-400 mt-1">
                Возвращайтесь завтра за новыми
              </p>
            </div>
          )}
        </TabsContent>

        {/* Achievements Tab */}
        <TabsContent value="achievements" className="mt-4">
          {/* Category Filter */}
          <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              Все
            </button>
            <button
              onClick={() => setSelectedCategory('markers')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                selectedCategory === 'markers'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              Метки
            </button>
            <button
              onClick={() => setSelectedCategory('reliability')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                selectedCategory === 'reliability'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              Надежность
            </button>
            <button
              onClick={() => setSelectedCategory('special')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                selectedCategory === 'special'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              Особые
            </button>
          </div>

          {/* Achievements List */}
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {filteredAchievements.map(achievement => (
              <AchievementCard key={achievement.id} achievement={achievement} />
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function QuestCard({ quest }: { quest: DailyQuest }) {
  const isCompleted = quest.completed;
  const progress = (quest.progress / quest.target) * 100;

  return (
    <div className={`p-3 rounded-lg border transition-all ${
      isCompleted
        ? 'bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700'
        : 'bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-600'
    }`}>
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <h4 className={`font-medium text-sm ${
            isCompleted ? 'text-green-700 dark:text-green-300' : 'text-gray-900 dark:text-gray-100'
          }`}>
            {quest.name}
          </h4>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
            {quest.description}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={isCompleted ? 'default' : 'secondary'} className="text-xs">
            +{quest.reward} XP
          </Badge>
          {isCompleted && <CheckCircle className="w-4 h-4 text-green-600" />}
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400">
          <span>Прогресс</span>
          <span>{quest.progress}/{quest.target}</span>
        </div>
        <div className="h-2 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              isCompleted
                ? 'bg-green-500'
                : 'bg-blue-500'
            }`}
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

function AchievementCard({ achievement }: { achievement: Achievement }) {
  const Icon = achievement.icon;
  const isUnlocked = achievement.unlocked;
  const progress = (achievement.progress / achievement.requirement) * 100;

  return (
    <div className={`p-3 rounded-lg border transition-all ${
      isUnlocked
        ? `${getRarityColor(achievement.rarity)} border-2`
        : 'bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-600 opacity-75'
    }`}>
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-lg ${
          isUnlocked
            ? 'bg-white/20'
            : 'bg-gray-200 dark:bg-gray-600'
        }`}>
          {isUnlocked ? (
            <Icon className="w-5 h-5" />
          ) : (
            <Lock className="w-5 h-5 text-gray-400" />
          )}
        </div>

        <div className="flex-1">
          <div className="flex items-start justify-between">
            <div>
              <h4 className={`font-medium text-sm ${
                isUnlocked ? 'text-gray-900 dark:text-gray-100' : 'text-gray-600 dark:text-gray-400'
              }`}>
                {achievement.name}
              </h4>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                {achievement.description}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Badge variant={isUnlocked ? 'default' : 'secondary'} className="text-xs">
                {achievement.points} pts
              </Badge>
              {!isUnlocked && (
                <span className="text-xs text-gray-500">
                  {achievement.rarity === 'legendary' ? 'Легендарное' :
                   achievement.rarity === 'epic' ? 'Эпическое' :
                   achievement.rarity === 'rare' ? 'Редкое' : 'Обычное'}
                </span>
              )}
            </div>
          </div>

          {!isUnlocked && (
            <div className="mt-2 space-y-1">
              <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400">
                <span>Прогресс</span>
                <span>{achievement.progress}/{achievement.requirement}</span>
              </div>
              <div className="h-1.5 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300"
                  style={{ width: `${Math.min(progress, 100)}%` }}
                />
              </div>
            </div>
          )}

          {isUnlocked && achievement.unlockedAt && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              Разблокировано: {new Date(achievement.unlockedAt).toLocaleDateString('ru-RU')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function getRarityColor(rarity: string) {
  switch (rarity) {
    case 'legendary': return 'bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20';
    case 'epic': return 'bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20';
    case 'rare': return 'bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20';
    default: return 'bg-gray-50 dark:bg-gray-700/50';
  }
}
