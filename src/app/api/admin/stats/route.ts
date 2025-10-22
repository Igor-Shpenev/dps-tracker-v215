import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Общее количество пользователей
    const totalUsers = await prisma.user.count();

    // Активные сегодня
    const activeToday = await prisma.user.count({
      where: {
        lastActive: {
          gte: todayStart
        }
      }
    });

    // Активные за неделю
    const activeWeek = await prisma.user.count({
      where: {
        lastActive: {
          gte: weekStart
        }
      }
    });

    // Активные за месяц
    const activeMonth = await prisma.user.count({
      where: {
        lastActive: {
          gte: monthStart
        }
      }
    });

    // Новые сегодня
    const newToday = await prisma.user.count({
      where: {
        createdAt: {
          gte: todayStart
        }
      }
    });

    // Новые за неделю
    const newWeek = await prisma.user.count({
      where: {
        createdAt: {
          gte: weekStart
        }
      }
    });

    // Возвращающиеся (те кто заходил хотя бы 2 раза)
    const returningUsers = await prisma.user.count({
      where: {
        lastActive: {
          not: null
        },
        createdAt: {
          not: undefined
        }
      }
    });

    return NextResponse.json({
      totalUsers,
      activeToday,
      activeWeek,
      activeMonth,
      newToday,
      newWeek,
      returningUsers
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}
