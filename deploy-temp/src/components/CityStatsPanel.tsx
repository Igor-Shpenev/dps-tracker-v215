"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { MapPin, TrendingUp, Users, Loader2 } from "lucide-react";
import { Button } from './ui/button';

interface CityStats {
  [city: string]: {
    count: number;
    lastUpdate: string;
  };
}

export function CityStatsPanel({ onClose }: { onClose: () => void }) {
  const [stats, setStats] = useState<CityStats>({});
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/city-stats');
      const data = await response.json();

      if (data.success) {
        setStats(data.stats);
        setTotal(data.total);
      }
    } catch (error) {
      console.error('Failed to fetch city stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const topCities = Object.entries(stats)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 20);

  const totalUsers = Object.values(stats).reduce((sum, stat) => sum + stat.count, 0);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <CardHeader className="border-b">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Статистика популярности городов
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={onClose}>
              ✕
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-6">
              {/* Общая статистика */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 mb-2">
                    <MapPin className="w-4 h-4" />
                    <span className="text-sm font-medium">Всего городов</span>
                  </div>
                  <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">
                    {total}
                  </div>
                </div>

                <div className="bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-green-600 dark:text-green-400 mb-2">
                    <Users className="w-4 h-4" />
                    <span className="text-sm font-medium">Всего выборов</span>
                  </div>
                  <div className="text-2xl font-bold text-green-900 dark:text-green-100">
                    {totalUsers}
                  </div>
                </div>
              </div>

              {/* Топ городов */}
              <div>
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-primary" />
                  Топ-20 популярных городов
                </h3>

                {topCities.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <MapPin className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>Статистика пока не собрана</p>
                    <p className="text-sm mt-1">Выберите город, чтобы начать сбор данных</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {topCities.map(([city, stat], index) => {
                      const percentage = totalUsers > 0 ? (stat.count / totalUsers) * 100 : 0;
                      const isTop3 = index < 3;

                      return (
                        <div
                          key={city}
                          className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
                            isTop3
                              ? 'bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-950/20 dark:to-orange-950/20 border-yellow-300 dark:border-yellow-800'
                              : 'bg-card border-border hover:bg-accent'
                          }`}
                        >
                          {/* Место */}
                          <div className={`w-8 h-8 flex items-center justify-center rounded-full font-bold text-sm ${
                            index === 0 ? 'bg-yellow-400 text-yellow-900' :
                            index === 1 ? 'bg-gray-300 text-gray-800' :
                            index === 2 ? 'bg-orange-400 text-orange-900' :
                            'bg-muted text-muted-foreground'
                          }`}>
                            {index + 1}
                          </div>

                          {/* Название города */}
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-foreground truncate">
                              {city}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {stat.count} {stat.count === 1 ? 'пользователь' : stat.count < 5 ? 'пользователя' : 'пользователей'}
                            </div>
                          </div>

                          {/* Прогресс бар */}
                          <div className="w-32 hidden sm:block">
                            <div className="h-2 bg-muted rounded-full overflow-hidden">
                              <div
                                className={`h-full transition-all duration-500 ${
                                  isTop3 ? 'bg-gradient-to-r from-yellow-400 to-orange-400' : 'bg-primary'
                                }`}
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                          </div>

                          {/* Процент */}
                          <div className="text-right min-w-[60px]">
                            <div className="font-semibold text-primary">
                              {percentage.toFixed(1)}%
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Обновить статистику */}
              <div className="flex justify-center pt-4">
                <Button
                  variant="outline"
                  onClick={fetchStats}
                  disabled={loading}
                  className="gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Обновление...
                    </>
                  ) : (
                    <>
                      <TrendingUp className="w-4 h-4" />
                      Обновить статистику
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
