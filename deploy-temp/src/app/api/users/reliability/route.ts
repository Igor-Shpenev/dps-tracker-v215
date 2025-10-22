import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

// In-memory storage for user reliability stats
const userReliabilityStats = new Map<string, any>();

interface UserReliability {
  userId: string;
  userName: string;
  totalConfirmations: number;
  totalCancellations: number;
  markersCreated: number;
  reliabilityScore: number; // 0-100
  level: 'новичок' | 'участник' | 'эксперт' | 'гуру';
  badges: string[];
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    // Get current user from cookies
    const cookieStore = await cookies();
    const userCookie = cookieStore.get('telegramUser');

    let currentUserId: string | null = null;
    if (userCookie) {
      const user = JSON.parse(userCookie.value);
      currentUserId = user.id || user.userId;
    }

    if (userId) {
      // Get specific user reliability
      const stats = getUserReliability(userId);
      return NextResponse.json(stats);
    } else if (currentUserId) {
      // Get current user's reliability
      const stats = getUserReliability(currentUserId);
      return NextResponse.json(stats);
    } else {
      // Get top users leaderboard
      const leaderboard = getTopUsers();
      return NextResponse.json({ leaderboard });
    }

  } catch (error) {
    console.error('Error fetching user reliability:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user reliability' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, userName, action, markerType } = body;

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID required' },
        { status: 400 }
      );
    }

    // Get or create user stats
    let userStats = userReliabilityStats.get(userId) || {
      userId,
      userName: userName || 'Пользователь',
      totalConfirmations: 0,
      totalCancellations: 0,
      markersCreated: 0,
      correctReports: 0,
      incorrectReports: 0,
      badges: [],
      history: []
    };

    // Update stats based on action
    switch (action) {
      case 'confirm':
        userStats.totalConfirmations++;
        break;
      case 'cancel':
        userStats.totalCancellations++;
        break;
      case 'create':
        userStats.markersCreated++;
        break;
      case 'correct_report':
        userStats.correctReports = (userStats.correctReports || 0) + 1;
        break;
      case 'incorrect_report':
        userStats.incorrectReports = (userStats.incorrectReports || 0) + 1;
        break;
    }

    // Add to history
    userStats.history = userStats.history || [];
    userStats.history.push({
      action,
      markerType,
      timestamp: Date.now()
    });

    // Keep only last 100 history items
    if (userStats.history.length > 100) {
      userStats.history = userStats.history.slice(-100);
    }

    // Calculate reliability score
    const totalActions = userStats.totalConfirmations + userStats.totalCancellations + userStats.markersCreated;
    const positiveActions = userStats.totalConfirmations + userStats.markersCreated + (userStats.correctReports || 0);
    const negativeActions = userStats.totalCancellations + (userStats.incorrectReports || 0);

    let reliabilityScore = 50; // Base score
    if (totalActions > 0) {
      // Positive actions increase score
      reliabilityScore += (positiveActions / totalActions) * 30;

      // Negative actions decrease score
      reliabilityScore -= (negativeActions / totalActions) * 20;

      // Bonus for many confirmations
      if (userStats.totalConfirmations > 50) {
        reliabilityScore += 10;
      } else if (userStats.totalConfirmations > 20) {
        reliabilityScore += 5;
      }

      // Bonus for creating markers
      if (userStats.markersCreated > 20) {
        reliabilityScore += 10;
      } else if (userStats.markersCreated > 10) {
        reliabilityScore += 5;
      }
    }

    // Ensure score is between 0 and 100
    reliabilityScore = Math.max(0, Math.min(100, reliabilityScore));
    userStats.reliabilityScore = Math.round(reliabilityScore);

    // Determine level based on score
    if (reliabilityScore >= 90) {
      userStats.level = 'гуру';
    } else if (reliabilityScore >= 70) {
      userStats.level = 'эксперт';
    } else if (reliabilityScore >= 50) {
      userStats.level = 'участник';
    } else {
      userStats.level = 'новичок';
    }

    // Award badges
    userStats.badges = [];
    if (userStats.markersCreated >= 50) {
      userStats.badges.push('🏆 Создатель');
    }
    if (userStats.totalConfirmations >= 100) {
      userStats.badges.push('✅ Проверяющий');
    }
    if (userStats.correctReports >= 10) {
      userStats.badges.push('🎯 Точный глаз');
    }
    if (reliabilityScore >= 90) {
      userStats.badges.push('⭐ Надежный');
    }
    if (userStats.markersCreated >= 10 && userStats.totalCancellations === 0) {
      userStats.badges.push('💎 Безупречный');
    }

    // Save updated stats
    userReliabilityStats.set(userId, userStats);

    // Return simplified response
    const response: UserReliability = {
      userId: userStats.userId,
      userName: userStats.userName,
      totalConfirmations: userStats.totalConfirmations,
      totalCancellations: userStats.totalCancellations,
      markersCreated: userStats.markersCreated,
      reliabilityScore: userStats.reliabilityScore,
      level: userStats.level,
      badges: userStats.badges
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Error updating user reliability:', error);
    return NextResponse.json(
      { error: 'Failed to update user reliability' },
      { status: 500 }
    );
  }
}

function getUserReliability(userId: string): UserReliability {
  const stats = userReliabilityStats.get(userId);

  if (!stats) {
    return {
      userId,
      userName: 'Пользователь',
      totalConfirmations: 0,
      totalCancellations: 0,
      markersCreated: 0,
      reliabilityScore: 50,
      level: 'новичок',
      badges: []
    };
  }

  return {
    userId: stats.userId,
    userName: stats.userName,
    totalConfirmations: stats.totalConfirmations,
    totalCancellations: stats.totalCancellations,
    markersCreated: stats.markersCreated,
    reliabilityScore: stats.reliabilityScore,
    level: stats.level,
    badges: stats.badges
  };
}

function getTopUsers(limit: number = 10): UserReliability[] {
  const allUsers: UserReliability[] = [];

  userReliabilityStats.forEach((stats) => {
    allUsers.push({
      userId: stats.userId,
      userName: stats.userName,
      totalConfirmations: stats.totalConfirmations,
      totalCancellations: stats.totalCancellations,
      markersCreated: stats.markersCreated,
      reliabilityScore: stats.reliabilityScore,
      level: stats.level,
      badges: stats.badges
    });
  });

  // Sort by reliability score
  allUsers.sort((a, b) => b.reliabilityScore - a.reliabilityScore);

  return allUsers.slice(0, limit);
}
