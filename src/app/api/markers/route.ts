import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import prisma from '../../../lib/prisma';
import { sendSSEUpdate } from '../../../lib/sse-manager';

export async function GET() {
  try {
    // Get all markers with their confirmations
    const markers = await prisma.marker.findMany({
      where: {
        deletedAt: null
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            firstName: true,
            telegramId: true
          }
        },
        confirmations: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                firstName: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 100 // Limit to 100 most recent markers
    });

    // Transform the data to match the frontend format
    const formattedMarkers = markers.map(marker => ({
      id: marker.id,
      type: marker.type,
      subtype: marker.subtype,
      lat: marker.lat,
      lng: marker.lng,
      description: marker.description,
      timestamp: new Date(marker.createdAt).getTime(), // Используем правильное время
      reports: 0, // TODO: Implement reports
      userId: marker.userId,
      city: marker.city,
      reliability: marker.reliability,
      createdBy: marker.user ? {
        id: marker.user.id,
        name: marker.user.username || marker.user.firstName,
        telegramId: marker.user.telegramId
      } : undefined,
      confirmations: marker.confirmations
        .filter(c => c.action === 'confirm')
        .map(c => ({
          userId: c.userId,
          userName: c.user.username || c.user.firstName,
          timestamp: new Date(c.createdAt).getTime()
        })),
      cancellations: marker.confirmations
        .filter(c => c.action === 'cancel')
        .map(c => ({
          userId: c.userId,
          userName: c.user.username || c.user.firstName,
          timestamp: new Date(c.createdAt).getTime(),
          reason: c.reason
        }))
    }));

    return NextResponse.json({ markers: formattedMarkers });
  } catch (error) {
    console.error('Error fetching markers:', error);
    return NextResponse.json(
      { error: 'Failed to fetch markers' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    const cookieStore = await cookies();
    const userDataCookie = cookieStore.get('userData');

    if (!userDataCookie) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const userData = JSON.parse(userDataCookie.value);

    // Ensure user exists in database
    let user = await prisma.user.findUnique({
      where: { telegramId: userData.telegramId }
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          telegramId: userData.telegramId,
          username: userData.username,
          firstName: userData.firstName || '',
          lastName: userData.lastName || ''
        }
      });
    }

    // Create new marker
    const marker = await prisma.marker.create({
      data: {
        type: data.type,
        subtype: data.subtype || '',
        lat: data.lat,
        lng: data.lng,
        city: data.city || '',
        description: data.description || '',
        userId: user.id
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            firstName: true,
            telegramId: true
          }
        },
        confirmations: true
      }
    });

    // Форматируем маркер для фронтенда
    const formattedMarker = {
      id: marker.id,
      type: marker.type,
      subtype: marker.subtype,
      lat: marker.lat,
      lng: marker.lng,
      description: marker.description,
      timestamp: new Date(marker.createdAt).getTime(),
      reports: 0,
      userId: marker.userId,
      username: marker.user.username || marker.user.firstName || 'Unknown',
      confirmations: [],
      city: marker.city,
      telegramId: marker.user.telegramId
    };

    // Отправляем SSE обновление всем подключенным клиентам
    sendSSEUpdate('marker:new', formattedMarker);

    return NextResponse.json(formattedMarker);
  } catch (error) {
    console.error('Error creating marker:', error);
    return NextResponse.json({ error: 'Failed to create marker' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, action } = body;

    if (action === 'report') {
      // For now, just mark as deleted after 5 reports
      // In production, you'd want a proper reporting system
      const marker = await prisma.marker.findUnique({
        where: { id }
      });

      if (!marker) {
        return NextResponse.json(
          { error: 'Marker not found' },
          { status: 404 }
        );
      }

      // Simple report logic - decrease reliability
      const newReliability = Math.max(0, (marker.reliability || 50) - 10);

      if (newReliability <= 0) {
        // Delete marker if reliability is too low
        await prisma.marker.update({
          where: { id },
          data: { deletedAt: new Date() }
        });

        // Отправляем событие удаления через WebSocket
        // SSE обновление обрабатывается в DELETE методе выше

        return NextResponse.json({
          success: true,
          deleted: true
        });
      } else {
        // Update reliability
        const updatedMarker = await prisma.marker.update({
          where: { id },
          data: { reliability: newReliability }
        });

        // Отправляем событие обновления через WebSocket
        // Отправляем SSE обновление
        sendSSEUpdate('marker:update', {
          id: updatedMarker.id,
          reliability: newReliability
        });

        return NextResponse.json({
          success: true,
          marker: updatedMarker
        });
      }
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error updating marker:', error);
    return NextResponse.json(
      { error: 'Failed to update marker' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const markerId = searchParams.get('id');

    if (!markerId) {
      return NextResponse.json({ error: 'Marker ID is required' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const userDataCookie = cookieStore.get('userData');

    if (!userDataCookie) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const userData = JSON.parse(userDataCookie.value);

    // Check if user owns the marker
    const marker = await prisma.marker.findUnique({
      where: { id: markerId },
      include: {
        user: true
      }
    });

    if (!marker) {
      return NextResponse.json({ error: 'Marker not found' }, { status: 404 });
    }

    if (marker.user.telegramId !== userData.telegramId) {
      return NextResponse.json({ error: 'Not authorized to delete this marker' }, { status: 403 });
    }

    // Soft delete the marker
    await prisma.marker.update({
      where: { id: markerId },
      data: { deletedAt: new Date() }
    });

    // Отправляем SSE обновление об удалении
    sendSSEUpdate('marker:delete', { id: markerId });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting marker:', error);
    return NextResponse.json({ error: 'Failed to delete marker' }, { status: 500 });
  }
}
