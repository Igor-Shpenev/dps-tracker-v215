import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import prisma from '../../../../lib/prisma';
import { emitFromApi } from '../../../../lib/websocket-client';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { markerId, action, reason } = body;

    // Get user from cookies
    const cookieStore = await cookies();
    const userCookie = cookieStore.get('telegramUser');

    if (!userCookie) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const user = JSON.parse(userCookie.value);
    const telegramId = (user.id || user.userId).toString();

    // Get or create user in database
    const dbUser = await prisma.user.upsert({
      where: {
        telegramId: telegramId
      },
      update: {
        username: user.username || user.firstName,
        firstName: user.firstName
      },
      create: {
        telegramId: telegramId,
        username: user.username || user.firstName || 'User',
        firstName: user.firstName || 'User'
      }
    });

    // Check if marker exists
    const marker = await prisma.marker.findUnique({
      where: { id: markerId }
    });

    if (!marker) {
      return NextResponse.json(
        { error: 'Marker not found' },
        { status: 404 }
      );
    }

    // Upsert confirmation
    await prisma.markerConfirmation.upsert({
      where: {
        markerId_userId: {
          markerId: markerId,
          userId: dbUser.id
        }
      },
      update: {
        action: action as 'confirm' | 'cancel',
        reason: reason || null
      },
      create: {
        markerId: markerId,
        userId: dbUser.id,
        action: action as 'confirm' | 'cancel',
        reason: reason || null
      }
    });

    // Get updated confirmations for this marker
    const confirmations = await prisma.markerConfirmation.findMany({
      where: { markerId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            firstName: true
          }
        }
      }
    });

    // Calculate reliability score
    const confirmedCount = confirmations.filter(c => c.action === 'confirm').length;
    const cancelledCount = confirmations.filter(c => c.action === 'cancel').length;
    const totalVotes = confirmedCount + cancelledCount;
    const reliabilityScore = totalVotes > 0
      ? Math.round((confirmedCount / totalVotes) * 100)
      : 50;

    // Update marker reliability
    await prisma.marker.update({
      where: { id: markerId },
      data: { reliability: reliabilityScore }
    });

    // Format response
    const formattedConfirmations = confirmations
      .filter(c => c.action === 'confirm')
      .map(c => ({
        userId: c.userId,
        userName: c.user.username || c.user.firstName,
        timestamp: c.createdAt.getTime()
      }));

    const formattedCancellations = confirmations
      .filter(c => c.action === 'cancel')
      .map(c => ({
        userId: c.userId,
        userName: c.user.username || c.user.firstName,
        timestamp: c.createdAt.getTime(),
        reason: c.reason
      }));

    // Отправляем событие через WebSocket
    emitFromApi('marker:confirm', {
      markerId,
      confirmations: formattedConfirmations,
      cancellations: formattedCancellations,
      reliabilityScore,
      totalVotes,
      action,
      userId: dbUser.id,
      userName: dbUser.username || dbUser.firstName
    });

    return NextResponse.json({
      success: true,
      markerId,
      confirmations: formattedConfirmations,
      cancellations: formattedCancellations,
      reliabilityScore,
      totalVotes
    });

  } catch (error) {
    console.error('Error handling marker confirmation:', error);
    return NextResponse.json(
      { error: 'Failed to process confirmation' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const markerId = searchParams.get('markerId');

    if (!markerId) {
      // Return all confirmations data
      const allConfirmations = await prisma.markerConfirmation.findMany({
        include: {
          user: {
            select: {
              id: true,
              username: true,
              firstName: true
            }
          },
          marker: true
        },
        orderBy: {
          createdAt: 'desc'
        },
        take: 100
      });

      // Group by marker
      const groupedData: Record<string, any> = {};

      for (const confirmation of allConfirmations) {
        if (!groupedData[confirmation.markerId]) {
          groupedData[confirmation.markerId] = {
            confirmations: [],
            cancellations: []
          };
        }

        const data = {
          userId: confirmation.userId,
          userName: confirmation.user.username || confirmation.user.firstName,
          timestamp: confirmation.createdAt.getTime(),
          reason: confirmation.reason
        };

        if (confirmation.action === 'confirm') {
          groupedData[confirmation.markerId].confirmations.push(data);
        } else {
          groupedData[confirmation.markerId].cancellations.push(data);
        }
      }

      return NextResponse.json(groupedData);
    }

    // Return specific marker confirmations
    const confirmations = await prisma.markerConfirmation.findMany({
      where: { markerId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            firstName: true
          }
        }
      }
    });

    const formattedConfirmations = confirmations
      .filter(c => c.action === 'confirm')
      .map(c => ({
        userId: c.userId,
        userName: c.user.username || c.user.firstName,
        timestamp: c.createdAt.getTime()
      }));

    const formattedCancellations = confirmations
      .filter(c => c.action === 'cancel')
      .map(c => ({
        userId: c.userId,
        userName: c.user.username || c.user.firstName,
        timestamp: c.createdAt.getTime(),
        reason: c.reason
      }));

    const totalVotes = confirmations.length;
    const confirmedCount = formattedConfirmations.length;
    const reliabilityScore = totalVotes > 0
      ? Math.round((confirmedCount / totalVotes) * 100)
      : 50;

    return NextResponse.json({
      markerId,
      confirmations: formattedConfirmations,
      cancellations: formattedCancellations,
      reliabilityScore,
      totalVotes
    });

  } catch (error) {
    console.error('Error fetching confirmations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch confirmations' },
      { status: 500 }
    );
  }
}
