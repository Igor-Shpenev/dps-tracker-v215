import prisma from './prisma';
import { Prisma } from '@prisma/client';

// User API
export const userAPI = {
  async getById(id: string) {
    try {
      return await prisma.user.findUnique({
        where: { id },
        include: {
          markers: true,
          achievements: {
            include: {
              achievement: true
            }
          }
        }
      });
    } catch (error) {
      console.error('Error fetching user:', error);
      return null;
    }
  },

  async getByTelegramId(telegramId: string) {
    try {
      return await prisma.user.findUnique({
        where: { telegramId }
      });
    } catch (error) {
      console.error('Error fetching user by telegram ID:', error);
      return null;
    }
  },

  async create(data: Prisma.UserCreateInput) {
    try {
      return await prisma.user.create({
        data
      });
    } catch (error) {
      console.error('Error creating user:', error);
      return null;
    }
  },

  async update(id: string, data: Prisma.UserUpdateInput) {
    try {
      return await prisma.user.update({
        where: { id },
        data
      });
    } catch (error) {
      console.error('Error updating user:', error);
      return null;
    }
  },

  async updateXP(userId: string, xpAmount: number) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId }
      });

      if (!user) return null;

      let newLevel = user.level;
      let newCurrentXP = user.currentXp + xpAmount;
      let newTotalXP = user.totalXp + xpAmount;
      let leveledUp = false;

      // Проверяем повышение уровня
      while (newCurrentXP >= 100 * Math.pow(1.2, newLevel - 1)) {
        newCurrentXP -= Math.floor(100 * Math.pow(1.2, newLevel - 1));
        newLevel++;
        leveledUp = true;
      }

      // Определяем новый ранг
      let rank = 'Новичок';
      if (newLevel >= 96) rank = 'Легенда';
      else if (newLevel >= 86) rank = 'Гуру';
      else if (newLevel >= 71) rank = 'Мастер';
      else if (newLevel >= 56) rank = 'Эксперт';
      else if (newLevel >= 41) rank = 'Следопыт';
      else if (newLevel >= 26) rank = 'Разведчик';
      else if (newLevel >= 11) rank = 'Наблюдатель';

      return await prisma.user.update({
        where: { id: userId },
        data: {
          level: newLevel,
          currentXp: Math.floor(newCurrentXP),
          totalXp: newTotalXP,
          rank
        }
      });
    } catch (error) {
      console.error('Error updating XP:', error);
      return null;
    }
  }
};

// Marker API
export const markerAPI = {
  async getAll(filters?: {
    type?: string;
    city?: string;
    userId?: string;
    limit?: number;
  }) {
    try {
      const where: Prisma.MarkerWhereInput = {
        deletedAt: null
      };

      if (filters?.type) {
        where.type = filters.type as any;
      }
      if (filters?.city) {
        where.city = filters.city;
      }
      if (filters?.userId) {
        where.userId = filters.userId;
      }

      return await prisma.marker.findMany({
        where,
        include: {
          user: true,
          confirmations: {
            include: {
              user: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        take: filters?.limit || 100
      });
    } catch (error) {
      console.error('Error fetching markers:', error);
      return [];
    }
  },

  async create(data: Prisma.MarkerCreateInput) {
    try {
      return await prisma.marker.create({
        data,
        include: {
          user: true,
          confirmations: true
        }
      });
    } catch (error) {
      console.error('Error creating marker:', error);
      return null;
    }
  },

  async update(id: string, data: Prisma.MarkerUpdateInput) {
    try {
      return await prisma.marker.update({
        where: { id },
        data,
        include: {
          user: true,
          confirmations: true
        }
      });
    } catch (error) {
      console.error('Error updating marker:', error);
      return null;
    }
  },

  async delete(id: string) {
    try {
      await prisma.marker.update({
        where: { id },
        data: {
          deletedAt: new Date()
        }
      });
      return true;
    } catch (error) {
      console.error('Error deleting marker:', error);
      return false;
    }
  },

  async getNearby(lat: number, lng: number, radiusKm: number = 10) {
    try {
      // Используем формулу Haversine для расчета расстояния
      // Приблизительные границы для оптимизации запроса
      const latDelta = radiusKm / 111; // 1 градус широты ≈ 111 км
      const lngDelta = radiusKm / (111 * Math.cos(lat * Math.PI / 180));

      const markers = await prisma.$queryRaw<any[]>`
        SELECT *,
          (6371 * acos(
            cos(radians(${lat})) * cos(radians(CAST(lat AS DOUBLE))) *
            cos(radians(CAST(lng AS DOUBLE)) - radians(${lng})) +
            sin(radians(${lat})) * sin(radians(CAST(lat AS DOUBLE)))
          )) AS distance
        FROM markers
        WHERE deleted_at IS NULL
          AND lat BETWEEN ${lat - latDelta} AND ${lat + latDelta}
          AND lng BETWEEN ${lng - lngDelta} AND ${lng + lngDelta}
        HAVING distance <= ${radiusKm}
        ORDER BY distance
        LIMIT 50
      `;

      return markers;
    } catch (error) {
      console.error('Error fetching nearby markers:', error);
      return [];
    }
  }
};

// Confirmation API
export const confirmationAPI = {
  async confirm(markerId: string, userId: string) {
    try {
      await prisma.markerConfirmation.upsert({
        where: {
          markerId_userId: {
            markerId,
            userId
          }
        },
        update: {
          action: 'confirm',
          reason: null
        },
        create: {
          markerId,
          userId,
          action: 'confirm'
        }
      });
      return true;
    } catch (error) {
      console.error('Error confirming marker:', error);
      return false;
    }
  },

  async cancel(markerId: string, userId: string, reason?: string) {
    try {
      await prisma.markerConfirmation.upsert({
        where: {
          markerId_userId: {
            markerId,
            userId
          }
        },
        update: {
          action: 'cancel',
          reason
        },
        create: {
          markerId,
          userId,
          action: 'cancel',
          reason
        }
      });
      return true;
    } catch (error) {
      console.error('Error cancelling marker:', error);
      return false;
    }
  },

  async getForMarker(markerId: string) {
    try {
      return await prisma.markerConfirmation.findMany({
        where: { markerId },
        include: {
          user: true
        }
      });
    } catch (error) {
      console.error('Error fetching confirmations:', error);
      return [];
    }
  }
};

// Achievement API
export const achievementAPI = {
  async getAll() {
    try {
      return await prisma.achievement.findMany({
        orderBy: {
          category: 'asc'
        }
      });
    } catch (error) {
      console.error('Error fetching achievements:', error);
      return [];
    }
  },

  async getUserAchievements(userId: string) {
    try {
      return await prisma.userAchievement.findMany({
        where: { userId },
        include: {
          achievement: true
        }
      });
    } catch (error) {
      console.error('Error fetching user achievements:', error);
      return [];
    }
  },

  async updateProgress(userId: string, achievementId: string, progress: number) {
    try {
      await prisma.userAchievement.upsert({
        where: {
          userId_achievementId: {
            userId,
            achievementId
          }
        },
        update: {
          progress
        },
        create: {
          userId,
          achievementId,
          progress,
          unlocked: false
        }
      });
      return true;
    } catch (error) {
      console.error('Error updating achievement progress:', error);
      return false;
    }
  },

  async unlock(userId: string, achievementId: string) {
    try {
      await prisma.userAchievement.upsert({
        where: {
          userId_achievementId: {
            userId,
            achievementId
          }
        },
        update: {
          unlocked: true,
          unlockedAt: new Date()
        },
        create: {
          userId,
          achievementId,
          unlocked: true,
          unlockedAt: new Date(),
          progress: 100
        }
      });
      return true;
    } catch (error) {
      console.error('Error unlocking achievement:', error);
      return false;
    }
  }
};

// Route API
export const routeAPI = {
  async getByUserId(userId: string) {
    try {
      return await prisma.route.findMany({
        where: { userId },
        orderBy: {
          createdAt: 'desc'
        }
      });
    } catch (error) {
      console.error('Error fetching routes:', error);
      return [];
    }
  },

  async create(data: Prisma.RouteCreateInput) {
    try {
      return await prisma.route.create({
        data
      });
    } catch (error) {
      console.error('Error creating route:', error);
      return null;
    }
  },

  async update(id: string, data: Prisma.RouteUpdateInput) {
    try {
      return await prisma.route.update({
        where: { id },
        data
      });
    } catch (error) {
      console.error('Error updating route:', error);
      return null;
    }
  },

  async delete(id: string) {
    try {
      await prisma.route.delete({
        where: { id }
      });
      return true;
    } catch (error) {
      console.error('Error deleting route:', error);
      return false;
    }
  }
};

// Daily Quest API
export const dailyQuestAPI = {
  async getForUser(userId: string) {
    try {
      const now = new Date();

      // Удаляем старые задания
      await prisma.dailyQuest.deleteMany({
        where: {
          userId,
          expiresAt: {
            lt: now
          }
        }
      });

      // Получаем текущие задания
      let quests = await prisma.dailyQuest.findMany({
        where: {
          userId,
          expiresAt: {
            gt: now
          }
        }
      });

      // Если заданий нет, создаем новые
      if (quests.length === 0) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);

        const newQuests = [
          {
            userId,
            questName: 'Создатель меток',
            description: 'Создайте 3 метки сегодня',
            reward: 50,
            target: 3,
            expiresAt: tomorrow
          },
          {
            userId,
            questName: 'Проверка фактов',
            description: 'Подтвердите или отмените 5 меток',
            reward: 30,
            target: 5,
            expiresAt: tomorrow
          },
          {
            userId,
            questName: 'Планировщик маршрутов',
            description: 'Создайте или обновите маршрут',
            reward: 40,
            target: 1,
            expiresAt: tomorrow
          }
        ];

        await prisma.dailyQuest.createMany({
          data: newQuests
        });

        quests = await prisma.dailyQuest.findMany({
          where: { userId }
        });
      }

      return quests;
    } catch (error) {
      console.error('Error managing daily quests:', error);
      return [];
    }
  },

  async updateProgress(questId: string, progress: number) {
    try {
      const quest = await prisma.dailyQuest.findUnique({
        where: { id: questId }
      });

      if (!quest) return false;

      const newProgress = Math.min(quest.progress + progress, quest.target);
      const completed = newProgress >= quest.target;

      await prisma.dailyQuest.update({
        where: { id: questId },
        data: {
          progress: newProgress,
          completed
        }
      });

      return true;
    } catch (error) {
      console.error('Error updating quest progress:', error);
      return false;
    }
  }
};

// Leaderboard API
export const leaderboardAPI = {
  async get(
    category: 'xp' | 'markers' | 'reliability' | 'achievements' = 'xp',
    period: 'today' | 'week' | 'month' | 'all' = 'all',
    limit: number = 100
  ) {
    try {
      let dateFilter = {};
      const now = new Date();

      switch (period) {
        case 'today':
          const todayStart = new Date(now.setHours(0, 0, 0, 0));
          dateFilter = { createdAt: { gte: todayStart } };
          break;
        case 'week':
          const weekAgo = new Date(now.setDate(now.getDate() - 7));
          dateFilter = { createdAt: { gte: weekAgo } };
          break;
        case 'month':
          const monthAgo = new Date(now.setMonth(now.getMonth() - 1));
          dateFilter = { createdAt: { gte: monthAgo } };
          break;
      }

      let orderBy = {};
      switch (category) {
        case 'xp':
          orderBy = { totalXp: 'desc' };
          break;
        case 'reliability':
          orderBy = { reliabilityScore: 'desc' };
          break;
        case 'markers':
          // Pour les marqueurs, on doit compter
          const usersWithMarkers = await prisma.user.findMany({
            include: {
              _count: {
                select: { markers: true }
              }
            },
            take: limit
          });
          return usersWithMarkers.sort((a, b) => b._count.markers - a._count.markers);
        case 'achievements':
          // Pour les achievements, on doit compter
          const usersWithAchievements = await prisma.user.findMany({
            include: {
              _count: {
                select: {
                  achievements: {
                    where: { unlocked: true }
                  }
                }
              }
            },
            take: limit
          });
          return usersWithAchievements.sort((a, b) => b._count.achievements - a._count.achievements);
      }

      return await prisma.user.findMany({
        orderBy,
        take: limit,
        include: {
          _count: {
            select: {
              markers: true,
              achievements: {
                where: { unlocked: true }
              },
              confirmations: true
            }
          }
        }
      });
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      return [];
    }
  }
};

// Push Subscription API
export const pushSubscriptionAPI = {
  async subscribe(userId: string, subscription: any) {
    try {
      await prisma.pushSubscription.upsert({
        where: {
          endpoint: subscription.endpoint
        },
        update: {
          keys: subscription.keys,
          userId
        },
        create: {
          userId,
          endpoint: subscription.endpoint,
          keys: subscription.keys
        }
      });
      return true;
    } catch (error) {
      console.error('Error saving push subscription:', error);
      return false;
    }
  },

  async unsubscribe(endpoint: string) {
    try {
      await prisma.pushSubscription.delete({
        where: { endpoint }
      });
      return true;
    } catch (error) {
      console.error('Error removing push subscription:', error);
      return false;
    }
  },

  async getForUser(userId: string) {
    try {
      return await prisma.pushSubscription.findMany({
        where: { userId }
      });
    } catch (error) {
      console.error('Error fetching user subscriptions:', error);
      return [];
    }
  }
};

// Fonction de migration des données depuis localStorage
export async function migrateFromLocalStorage() {
  try {
    console.log('🔄 Starting migration from localStorage to MySQL...');

    // Cette fonction sera appelée côté client pour migrer les données
    // Elle devra être adaptée selon vos besoins spécifiques

    return true;
  } catch (error) {
    console.error('Migration error:', error);
    return false;
  }
}
