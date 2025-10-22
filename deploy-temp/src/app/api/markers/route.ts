import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import prisma from '../../../lib/prisma';
import { emitFromApi } from '../../../lib/websocket-client';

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
    const body = await request.json();

    // Get user from cookies
    const cookieStore = await cookies();
    const userCookie = cookieStore.get('telegramUser');

    let userId = 'anonymous';
    let userName = 'Anonymous User';

    if (userCookie) {
      try {
        const user = JSON.parse(userCookie.value);
        userId = user.id || user.userId || 'anonymous';
        userName = user.username || user.firstName || 'Anonymous';

        // Ensure user exists in database
        await prisma.user.upsert({
          where: {
            telegramId: userId.toString()
          },
          update: {
            username: userName,
            firstName: user.firstName || userName
          },
          create: {
            telegramId: userId.toString(),
            username: userName,
            firstName: user.firstName || userName
          }
        });
      } catch (e) {
        console.error('Error parsing user cookie:', e);
      }
    }

    // Get the database user
    const dbUser = await prisma.user.findFirst({
      where: {
        OR: [
          { telegramId: userId.toString() },
          { username: userName }
        ]
      }
    });

    if (!dbUser) {
      // Create anonymous user if not exists
      const newUser = await prisma.user.create({
        data: {
          username: `user_${Date.now()}`,
          firstName: 'Anonymous'
        }
      });
      userId = newUser.id;
    } else {
      userId = dbUser.id;
    }

    // Create the marker
    const marker = await prisma.marker.create({
      data: {
        type: body.type,
        subtype: body.subtype,
        lat: parseFloat(body.lat),
        lng: parseFloat(body.lng),
        description: body.description,
        userId: userId,
        city: body.city,
        reliability: body.reliability || 50
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            firstName: true,
            telegramId: true
          }
        }
      }
    });

    // Format the response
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
      city: marker.city,
      reliability: marker.reliability,
      createdBy: {
        id: marker.user.id,
        name: marker.user.username || marker.user.firstName,
        telegramId: marker.user.telegramId
      },
      confirmations: [],
      cancellations: []
    };

    // Отправляем событие через WebSocket
    emitFromApi('marker:create', formattedMarker);

    return NextResponse.json({
      success: true,
      marker: formattedMarker
    });
  } catch (error) {
    console.error('Error creating marker:', error);
    return NextResponse.json(
      { error: 'Failed to create marker' },
      { status: 500 }
    );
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
        emitFromApi('marker:delete', id);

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
        emitFromApi('marker:update', {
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
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'Marker ID required' },
        { status: 400 }
      );
    }

    // Soft delete the marker
    await prisma.marker.update({
      where: { id },
      data: { deletedAt: new Date() }
    });

    // Отправляем событие удаления через WebSocket
    emitFromApi('marker:delete', id);

    return NextResponse.json({
      success: true
    });
  } catch (error) {
    console.error('Error deleting marker:', error);
    return NextResponse.json(
      { error: 'Failed to delete marker' },
      { status: 500 }
    );
  }
}
