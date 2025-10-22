"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { toast } from 'sonner';
import { Trophy, Star, Target, Zap, Award, Medal, Crown, Diamond, Rocket, Shield } from 'lucide-react';

// Типы достижений
export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: any;
  points: number;
  category: 'markers' | 'reliability' | 'social' | 'special';
  requirement: number;
  progress: number;
  unlocked: boolean;
  unlockedAt?: Date;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

// Ежедневные задания
export interface DailyQuest {
  id: string;
  name: string;
  description: string;
  reward: number; // XP
  progress: number;
  target: number;
  completed: boolean;
  expiresAt: Date;
}

// Уровень пользователя
export interface UserLevel {
  level: number;
  currentXP: number;
  requiredXP: number;
  totalXP: number;
  rank: string;
  nextRank: string;
  percentToNext: number;
}

// События для получения опыта
export interface XPEvent {
  action: string;
  xp: number;
  timestamp: Date;
  bonus?: string;
}

interface GamificationContextType {
  userLevel: UserLevel;
  achievements: Achievement[];
  dailyQuests: DailyQuest[];
  recentXP: XPEvent[];

  // Методы
  addXP: (amount: number, action: string, bonus?: string) => void;
  checkAchievements: () => void;
  updateQuestProgress: (questId: string, progress: number) => void;
  claimQuestReward: (questId: string) => void;
  getUnlockedAchievements: () => Achievement[];
  getAchievementProgress: (achievementId: string) => number;
  getTotalPoints: () => number;
  refreshDailyQuests: () => void;
}

const GamificationContext = createContext<GamificationContextType | undefined>(undefined);

// Конфигурация уровней
const LEVEL_CONFIG = {
  baseXP: 100, // Базовый опыт для первого уровня
  multiplier: 1.2, // Множитель для каждого следующего уровня
  maxLevel: 100
};

// Ранги по уровням
const RANKS = [
  { minLevel: 1, maxLevel: 10, name: 'Новичок', color: '#6b7280' },
  { minLevel: 11, maxLevel: 25, name: 'Наблюдатель', color: '#3b82f6' },
  { minLevel: 26, maxLevel: 40, name: 'Разведчик', color: '#10b981' },
  { minLevel: 41, maxLevel: 55, name: 'Следопыт', color: '#8b5cf6' },
  { minLevel: 56, maxLevel: 70, name: 'Эксперт', color: '#f59e0b' },
  { minLevel: 71, maxLevel: 85, name: 'Мастер', color: '#ef4444' },
  { minLevel: 86, maxLevel: 95, name: 'Гуру', color: '#ec4899' },
  { minLevel: 96, maxLevel: 100, name: 'Легенда', color: '#fbbf24' }
];

// Список достижений
const DEFAULT_ACHIEVEMENTS: Omit<Achievement, 'progress' | 'unlocked' | 'unlockedAt'>[] = [
  // Достижения за метки
  {
    id: 'first_marker',
    name: 'Первая метка',
    description: 'Создайте свою первую метку',
    icon: Target,
    points: 10,
    category: 'markers',
    requirement: 1,
    rarity: 'common'
  },
  {
    id: 'marker_10',
    name: 'Картограф',
    description: 'Создайте 10 меток',
    icon: Star,
    points: 50,
    category: 'markers',
    requirement: 10,
    rarity: 'common'
  },
  {
    id: 'marker_50',
    name: 'Опытный наблюдатель',
    description: 'Создайте 50 меток',
    icon: Trophy,
    points: 150,
    category: 'markers',
    requirement: 50,
    rarity: 'rare'
  },
  {
    id: 'marker_100',
    name: 'Мастер карты',
    description: 'Создайте 100 меток',
    icon: Crown,
    points: 500,
    category: 'markers',
    requirement: 100,
    rarity: 'epic'
  },
  {
    id: 'marker_500',
    name: 'Легенда дорог',
    description: 'Создайте 500 меток',
    icon: Diamond,
    points: 2000,
    category: 'markers',
    requirement: 500,
    rarity: 'legendary'
  },

  // Достижения за надежность
  {
    id: 'confirm_10',
    name: 'Проверяющий',
    description: 'Подтвердите 10 меток',
    icon: Shield,
    points: 30,
    category: 'reliability',
    requirement: 10,
    rarity: 'common'
  },
  {
    id: 'confirm_50',
    name: 'Инспектор',
    description: 'Подтвердите 50 меток',
    icon: Award,
    points: 100,
    category: 'reliability',
    requirement: 50,
    rarity: 'rare'
  },
  {
    id: 'reliability_80',
    name: 'Надежный источник',
    description: 'Достигните 80% надежности',
    icon: Medal,
    points: 200,
    category: 'reliability',
    requirement: 80,
    rarity: 'rare'
  },
  {
    id: 'reliability_95',
    name: 'Безупречная репутация',
    description: 'Достигните 95% надежности',
    icon: Diamond,
    points: 1000,
    category: 'reliability',
    requirement: 95,
    rarity: 'legendary'
  },

  // Специальные достижения
  {
    id: 'early_bird',
    name: 'Ранняя пташка',
    description: 'Создайте метку до 6 утра',
    icon: Zap,
    points: 50,
    category: 'special',
    requirement: 1,
    rarity: 'rare'
  },
  {
    id: 'night_owl',
    name: 'Ночная сова',
    description: 'Создайте метку после полуночи',
    icon: Rocket,
    points: 50,
    category: 'special',
    requirement: 1,
    rarity: 'rare'
  },
  {
    id: 'streak_7',
    name: 'Недельный марафон',
    description: 'Создавайте метки 7 дней подряд',
    icon: Star,
    points: 150,
    category: 'special',
    requirement: 7,
    rarity: 'epic'
  }
];

// Генерация ежедневных заданий
function generateDailyQuests(): DailyQuest[] {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);

  const quests: DailyQuest[] = [
    {
      id: 'daily_markers',
      name: 'Создатель меток',
      description: 'Создайте 3 метки сегодня',
      reward: 50,
      progress: 0,
      target: 3,
      completed: false,
      expiresAt: tomorrow
    },
    {
      id: 'daily_confirmations',
      name: 'Проверка фактов',
      description: 'Подтвердите или отмените 5 меток',
      reward: 30,
      progress: 0,
      target: 5,
      completed: false,
      expiresAt: tomorrow
    },
    {
      id: 'daily_login',
      name: 'Ежедневный вход',
      description: 'Войдите в приложение',
      reward: 10,
      progress: 1,
      target: 1,
      completed: true,
      expiresAt: tomorrow
    },
    {
      id: 'daily_route',
      name: 'Планировщик маршрутов',
      description: 'Создайте или обновите маршрут',
      reward: 40,
      progress: 0,
      target: 1,
      completed: false,
      expiresAt: tomorrow
    }
  ];

  return quests;
}

export function GamificationProvider({ children }: { children: ReactNode }) {
  const [userLevel, setUserLevel] = useState<UserLevel>(() => {
    const saved = localStorage.getItem('userLevel');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // Ignore parse error
      }
    }

    return {
      level: 1,
      currentXP: 0,
      requiredXP: LEVEL_CONFIG.baseXP,
      totalXP: 0,
      rank: 'Новичок',
      nextRank: 'Наблюдатель',
      percentToNext: 0
    };
  });

  const [achievements, setAchievements] = useState<Achievement[]>(() => {
    const saved = localStorage.getItem('achievements');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Восстанавливаем иконки
        return parsed.map((a: any) => {
          const defaultAch = DEFAULT_ACHIEVEMENTS.find(da => da.id === a.id);
          return {
            ...a,
            icon: defaultAch?.icon || Trophy,
            unlockedAt: a.unlockedAt ? new Date(a.unlockedAt) : undefined
          };
        });
      } catch {
        // Ignore parse error
      }
    }

    return DEFAULT_ACHIEVEMENTS.map(a => ({
      ...a,
      progress: 0,
      unlocked: false
    }));
  });

  const [dailyQuests, setDailyQuests] = useState<DailyQuest[]>(() => {
    const saved = localStorage.getItem('dailyQuests');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Проверяем, не истекли ли задания
        const questsData = parsed.map((q: any) => ({
          ...q,
          expiresAt: new Date(q.expiresAt)
        }));

        if (questsData[0]?.expiresAt > new Date()) {
          return questsData;
        }
      } catch {
        // Ignore parse error
      }
    }

    return generateDailyQuests();
  });

  const [recentXP, setRecentXP] = useState<XPEvent[]>([]);

  // Сохранение в localStorage
  useEffect(() => {
    localStorage.setItem('userLevel', JSON.stringify(userLevel));
  }, [userLevel]);

  useEffect(() => {
    // Сохраняем достижения без иконок
    const toSave = achievements.map(({ icon, ...rest }) => rest);
    localStorage.setItem('achievements', JSON.stringify(toSave));
  }, [achievements]);

  useEffect(() => {
    localStorage.setItem('dailyQuests', JSON.stringify(dailyQuests));
  }, [dailyQuests]);

  // Проверка и обновление ежедневных заданий
  useEffect(() => {
    const checkDailyReset = () => {
      const now = new Date();
      if (dailyQuests[0]?.expiresAt && now > dailyQuests[0].expiresAt) {
        refreshDailyQuests();
      }
    };

    checkDailyReset();
    const interval = setInterval(checkDailyReset, 60000); // Проверяем каждую минуту

    return () => clearInterval(interval);
  }, [dailyQuests]);

  // Функция расчета требуемого опыта для уровня
  const calculateRequiredXP = (level: number): number => {
    return Math.floor(LEVEL_CONFIG.baseXP * Math.pow(LEVEL_CONFIG.multiplier, level - 1));
  };

  // Функция получения ранга по уровню
  const getRankByLevel = (level: number): { current: string; next: string } => {
    const currentRank = RANKS.find(r => level >= r.minLevel && level <= r.maxLevel) || RANKS[0];
    const nextRankIndex = RANKS.findIndex(r => r === currentRank) + 1;
    const nextRank = RANKS[nextRankIndex] || currentRank;

    return {
      current: currentRank.name,
      next: nextRank.name
    };
  };

  // Добавление опыта
  const addXP = (amount: number, action: string, bonus?: string) => {
    setUserLevel(prev => {
      let newLevel = prev.level;
      let newCurrentXP = prev.currentXP + amount;
      let newTotalXP = prev.totalXP + amount;
      let leveledUp = false;

      // Проверяем повышение уровня
      while (newCurrentXP >= prev.requiredXP && newLevel < LEVEL_CONFIG.maxLevel) {
        newCurrentXP -= prev.requiredXP;
        newLevel++;
        leveledUp = true;
      }

      const requiredXP = calculateRequiredXP(newLevel);
      const ranks = getRankByLevel(newLevel);
      const percentToNext = (newCurrentXP / requiredXP) * 100;

      // Показываем уведомление о повышении уровня
      if (leveledUp) {
        toast.success(`🎉 Поздравляем! Вы достигли ${newLevel} уровня!`, {
          description: `Ранг: ${ranks.current}`,
          duration: 5000
        });
      }

      // Добавляем событие XP
      const xpEvent: XPEvent = {
        action,
        xp: amount,
        timestamp: new Date(),
        bonus
      };

      setRecentXP(prev => [xpEvent, ...prev].slice(0, 10));

      // Показываем анимацию получения опыта
      toast.success(`+${amount} XP`, {
        description: action,
        duration: 2000,
        position: 'bottom-center'
      });

      return {
        level: newLevel,
        currentXP: newCurrentXP,
        requiredXP,
        totalXP: newTotalXP,
        rank: ranks.current,
        nextRank: ranks.next,
        percentToNext
      };
    });
  };

  // Проверка достижений
  const checkAchievements = () => {
    setAchievements(prev => {
      const updated = prev.map(achievement => {
        if (achievement.unlocked) return achievement;

        // Проверяем выполнение условия
        if (achievement.progress >= achievement.requirement) {
          // Разблокируем достижение
          const unlocked = {
            ...achievement,
            unlocked: true,
            unlockedAt: new Date()
          };

          // Показываем уведомление
          toast.success(`🏆 Достижение разблокировано!`, {
            description: `${achievement.name}: ${achievement.description}`,
            duration: 5000
          });

          // Добавляем опыт за достижение
          addXP(achievement.points, `Достижение: ${achievement.name}`);

          return unlocked;
        }

        return achievement;
      });

      return updated;
    });
  };

  // Обновление прогресса задания
  const updateQuestProgress = (questId: string, progress: number) => {
    setDailyQuests(prev => {
      return prev.map(quest => {
        if (quest.id !== questId || quest.completed) return quest;

        const newProgress = Math.min(quest.progress + progress, quest.target);
        const completed = newProgress >= quest.target;

        if (completed && !quest.completed) {
          // Автоматически начисляем награду
          addXP(quest.reward, `Задание: ${quest.name}`);

          toast.success(`✅ Задание выполнено!`, {
            description: `${quest.name}: +${quest.reward} XP`,
            duration: 3000
          });
        }

        return {
          ...quest,
          progress: newProgress,
          completed
        };
      });
    });
  };

  // Получение награды за задание
  const claimQuestReward = (questId: string) => {
    const quest = dailyQuests.find(q => q.id === questId);
    if (!quest || !quest.completed) return;

    addXP(quest.reward, `Задание: ${quest.name}`);
  };

  // Получение разблокированных достижений
  const getUnlockedAchievements = (): Achievement[] => {
    return achievements.filter(a => a.unlocked);
  };

  // Получение прогресса достижения
  const getAchievementProgress = (achievementId: string): number => {
    const achievement = achievements.find(a => a.id === achievementId);
    return achievement?.progress || 0;
  };

  // Получение общего количества очков
  const getTotalPoints = (): number => {
    return achievements
      .filter(a => a.unlocked)
      .reduce((sum, a) => sum + a.points, 0);
  };

  // Обновление ежедневных заданий
  const refreshDailyQuests = () => {
    setDailyQuests(generateDailyQuests());
    toast.info('🔄 Ежедневные задания обновлены!');
  };

  // Экспорт функции для обновления прогресса достижений
  useEffect(() => {
    const handleAchievementProgress = (event: CustomEvent) => {
      const { achievementId, progress } = event.detail;

      setAchievements(prev => {
        return prev.map(a => {
          if (a.id === achievementId) {
            return { ...a, progress: a.progress + progress };
          }
          return a;
        });
      });

      // Проверяем достижения после обновления
      setTimeout(checkAchievements, 100);
    };

    const handleQuestProgress = (event: CustomEvent) => {
      const { questId, progress } = event.detail;
      updateQuestProgress(questId, progress);
    };

    window.addEventListener('achievementProgress', handleAchievementProgress as EventListener);
    window.addEventListener('questProgress', handleQuestProgress as EventListener);

    return () => {
      window.removeEventListener('achievementProgress', handleAchievementProgress as EventListener);
      window.removeEventListener('questProgress', handleQuestProgress as EventListener);
    };
  }, []);

  const value: GamificationContextType = {
    userLevel,
    achievements,
    dailyQuests,
    recentXP,
    addXP,
    checkAchievements,
    updateQuestProgress,
    claimQuestReward,
    getUnlockedAchievements,
    getAchievementProgress,
    getTotalPoints,
    refreshDailyQuests
  };

  return (
    <GamificationContext.Provider value={value}>
      {children}
    </GamificationContext.Provider>
  );
}

export function useGamification() {
  const context = useContext(GamificationContext);
  if (context === undefined) {
    throw new Error('useGamification must be used within a GamificationProvider');
  }
  return context;
}
