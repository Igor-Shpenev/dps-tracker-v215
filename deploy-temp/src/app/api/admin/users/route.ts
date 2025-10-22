import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        firstName: true,
        lastName: true,
        telegramId: true,
        lastActive: true,
        createdAt: true,
        level: true,
        markers: {
          select: {
            id: true
          }
        }
      },
      orderBy: {
        lastActive: 'desc'
      }
    });

    const usersWithCounts = users.map(user => ({
      id: user.id,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      telegramId: user.telegramId,
      lastActive: user.lastActive,
      createdAt: user.createdAt,
      level: user.level,
      markersCount: user.markers.length
    }));

    return NextResponse.json({ users: usersWithCounts });
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    );
  }
}
