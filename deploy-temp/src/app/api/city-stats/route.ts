import { NextRequest, NextResponse } from 'next/server';

// В реальном приложении это должно храниться в базе данных
// Для демонстрации используем in-memory storage
const cityStats: Map<string, { count: number; lastUpdate: Date }> = new Map();

// GET - получить статистику по городам
export async function GET(request: NextRequest) {
  try {
    // Конвертируем Map в объект для JSON
    const stats: { [key: string]: { count: number; lastUpdate: string } } = {};

    cityStats.forEach((value, key) => {
      stats[key] = {
        count: value.count,
        lastUpdate: value.lastUpdate.toISOString()
      };
    });

    // Сортируем по популярности
    const sortedStats = Object.entries(stats)
      .sort((a, b) => b[1].count - a[1].count)
      .reduce((acc, [key, value]) => {
        acc[key] = value;
        return acc;
      }, {} as typeof stats);

    return NextResponse.json({
      success: true,
      stats: sortedStats,
      total: cityStats.size
    });
  } catch (error) {
    console.error('Error getting city stats:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to get city stats' },
      { status: 500 }
    );
  }
}

// POST - обновить статистику для города
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { city } = body;

    if (!city || typeof city !== 'string') {
      return NextResponse.json(
        { success: false, error: 'City name is required' },
        { status: 400 }
      );
    }

    // Получаем текущую статистику или создаём новую
    const currentStats = cityStats.get(city) || { count: 0, lastUpdate: new Date() };

    // Обновляем статистику
    cityStats.set(city, {
      count: currentStats.count + 1,
      lastUpdate: new Date()
    });

    return NextResponse.json({
      success: true,
      city,
      count: currentStats.count + 1
    });
  } catch (error) {
    console.error('Error updating city stats:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update city stats' },
      { status: 500 }
    );
  }
}
