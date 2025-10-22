/*
// Временно отключено до настройки Supabase
import { supabase } from './client';
import { Database } from './database.types';

type Tables = Database['public']['Tables'];
type User = Tables['users']['Row'];
type Marker = Tables['markers']['Row'];
type Achievement = Tables['achievements']['Row'];
type UserAchievement = Tables['user_achievements']['Row'];
type Route = Tables['routes']['Row'];

// User API
export const userAPI = {
  async getById(id: string): Promise<User | null> {
    return null;
  },

  async create(user: Tables['users']['Insert']): Promise<User | null> {
    return null;
  },

  async update(id: string, updates: Tables['users']['Update']): Promise<User | null> {
    return null;
  },

  async updateXP(userId: string, xpAmount: number): Promise<boolean> {
    return false;
  },

  async getByTelegramId(telegramId: string): Promise<User | null> {
    return null;
  },

  async getLeaderboard(limit = 100): Promise<User[]> {
    return [];
  }
};

// Marker API
export const markerAPI = {
  async getAll(): Promise<Marker[]> {
    return [];
  },

  async create(marker: Tables['markers']['Insert']): Promise<Marker | null> {
    return null;
  },

  async update(id: string, updates: Tables['markers']['Update']): Promise<Marker | null> {
    return null;
  },

  async delete(id: string): Promise<boolean> {
    return false;
  },

  async getNearby(lat: number, lng: number, radiusMeters: number): Promise<Marker[]> {
    return [];
  },

  async confirmMarker(markerId: string, userId: string): Promise<boolean> {
    return false;
  },

  async reportMarker(markerId: string, userId: string, reason?: string): Promise<boolean> {
    return false;
  },

  async getByCity(city: string): Promise<Marker[]> {
    return [];
  },

  async getRecentByUser(userId: string, limit = 10): Promise<Marker[]> {
    return [];
  }
};

// Achievement API
export const achievementAPI = {
  async getUserAchievements(userId: string): Promise<UserAchievement[]> {
    return [];
  },

  async updateProgress(userId: string, achievementId: string, progress: number): Promise<boolean> {
    return false;
  },

  async unlockAchievement(userId: string, achievementId: string): Promise<boolean> {
    return false;
  },

  async getAll(): Promise<Achievement[]> {
    return [];
  }
};

// Route API
export const routeAPI = {
  async create(route: Tables['routes']['Insert']): Promise<Route | null> {
    return null;
  },

  async update(id: string, updates: Tables['routes']['Update']): Promise<Route | null> {
    return null;
  },

  async delete(id: string): Promise<boolean> {
    return false;
  },

  async getUserRoutes(userId: string): Promise<Route[]> {
    return [];
  }
};

// Stats API
export const statsAPI = {
  async getLeaderboard(category: string, period: string, limit = 10): Promise<any[]> {
    return [];
  },

  async getUserStats(userId: string): Promise<any> {
    return null;
  },

  async syncOfflineData(userId: string, offlineData: any): Promise<boolean> {
    return false;
  }
};
*/

// Временные заглушки для экспорта
export const userAPI = {
  async getById(id: string): Promise<any> { return null; },
  async create(user: any): Promise<any> { return null; },
  async update(id: string, updates: any): Promise<any> { return null; },
  async updateXP(userId: string, xpAmount: number): Promise<boolean> { return false; },
  async getByTelegramId(telegramId: string): Promise<any> { return null; },
  async getLeaderboard(limit = 100): Promise<any[]> { return []; }
};

export const markerAPI = {
  async getAll(): Promise<any[]> { return []; },
  async create(marker: any): Promise<any> { return null; },
  async update(id: string, updates: any): Promise<any> { return null; },
  async delete(id: string): Promise<boolean> { return false; },
  async getNearby(lat: number, lng: number, radiusMeters: number): Promise<any[]> { return []; },
  async confirmMarker(markerId: string, userId: string): Promise<boolean> { return false; },
  async reportMarker(markerId: string, userId: string, reason?: string): Promise<boolean> { return false; },
  async getByCity(city: string): Promise<any[]> { return []; },
  async getRecentByUser(userId: string, limit = 10): Promise<any[]> { return []; }
};

export const achievementAPI = {
  async getUserAchievements(userId: string): Promise<any[]> { return []; },
  async updateProgress(userId: string, achievementId: string, progress: number): Promise<boolean> { return false; },
  async unlockAchievement(userId: string, achievementId: string): Promise<boolean> { return false; },
  async getAll(): Promise<any[]> { return []; }
};

export const routeAPI = {
  async create(route: any): Promise<any> { return null; },
  async update(id: string, updates: any): Promise<any> { return null; },
  async delete(id: string): Promise<boolean> { return false; },
  async getUserRoutes(userId: string): Promise<any[]> { return []; }
};

export const statsAPI = {
  async getLeaderboard(category: string, period: string, limit = 10): Promise<any[]> { return []; },
  async getUserStats(userId: string): Promise<any> { return null; },
  async syncOfflineData(userId: string, offlineData: any): Promise<boolean> { return false; }
};
