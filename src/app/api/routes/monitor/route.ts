import { NextRequest, NextResponse } from 'next/server';

interface RoutePoint {
  lat: number;
  lng: number;
}

interface SavedRoute {
  id: string;
  name: string;
  points: RoutePoint[];
  notifications: boolean;
  created: number;
  color?: string;
  userId: number;
}

interface MarkerData {
  id: string;
  type: "dps" | "accident" | "other" | "camera" | "cameras";
  lat: number;
  lng: number;
  timestamp: number;
  reports: number;
  userId?: string;
  description?: string;
}

interface NotificationFilters {
  dps: boolean;
  accident: boolean;
  other: boolean;
  cameras: boolean;
}

interface NotificationTimeSettings {
  enabled: boolean;
  quietHours: {
    start: string;
    end: string;
  };
  activeDays: {
    monday: boolean;
    tuesday: boolean;
    wednesday: boolean;
    thursday: boolean;
    friday: boolean;
    saturday: boolean;
    sunday: boolean;
  };
}

interface MonitorRequest {
  routes: SavedRoute[];
  markers: MarkerData[];
  filters?: NotificationFilters;
  timeSettings?: NotificationTimeSettings;
  detectionRadius?: number;
}

// Helper function to check if notification is allowed for marker type
function isNotificationAllowed(markerType: string, filters?: NotificationFilters): boolean {
  if (!filters) return true; // Allow all if no filters provided

  const typeMap: { [key: string]: keyof NotificationFilters } = {
    'dps': 'dps',
    'accident': 'accident',
    'other': 'other',
    'camera': 'cameras',
    'cameras': 'cameras'
  };

  const filterKey = typeMap[markerType.toLowerCase()];
  return filterKey ? filters[filterKey] : true; // Allow by default if type not found
}

// Helper function to check if current time is in quiet hours
function isInQuietHours(timeSettings?: NotificationTimeSettings): boolean {
  if (!timeSettings || !timeSettings.enabled) return false;

  const now = new Date();
  const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

  const { start, end } = timeSettings.quietHours;

  // Handle overnight quiet hours (e.g., 22:00 to 08:00)
  if (start > end) {
    return currentTime >= start || currentTime <= end;
  } else {
    return currentTime >= start && currentTime <= end;
  }
}

// Helper function to check if today is an active day
function isActiveDay(timeSettings?: NotificationTimeSettings): boolean {
  if (!timeSettings || !timeSettings.enabled) return true;

  const now = new Date();
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const today = dayNames[now.getDay()] as keyof NotificationTimeSettings['activeDays'];

  return timeSettings.activeDays[today];
}

// Calculate distance between two points in meters
function getDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000; // Earth's radius in meters
  const φ1 = lat1 * Math.PI/180;
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lon2-lon1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c;
}

// Check if marker is near route
function isNearRoute(marker: MarkerData, route: SavedRoute, threshold: number = 500): boolean {
  for (let i = 0; i < route.points.length - 1; i++) {
    const point1 = route.points[i];
    const point2 = route.points[i + 1];

    const distToStart = getDistance(marker.lat, marker.lng, point1.lat, point1.lng);
    const distToEnd = getDistance(marker.lat, marker.lng, point2.lat, point2.lng);

    if (distToStart <= threshold || distToEnd <= threshold) {
      return true;
    }
  }
  return false;
}

// Add deduplication tracking
const notificationCache = new Map<string, number>();
const NOTIFICATION_COOLDOWN = 60000; // 1 minute cooldown to prevent duplicates

export async function POST(req: NextRequest) {
  try {
    const body: MonitorRequest = await req.json();
    const { routes, markers, filters, timeSettings, detectionRadius = 500 } = body;

    console.log(`🔍 Monitoring ${routes.length} routes with ${markers.length} markers`);

    // Check time restrictions first
    if (!isActiveDay(timeSettings) || isInQuietHours(timeSettings)) {
      console.log('⏰ Notifications disabled due to time restrictions');
      return NextResponse.json({
        success: true,
        changesDetected: false,
        message: 'Notifications disabled due to time restrictions'
      });
    }

    // Get previous state from storage or memory
    const PREVIOUS_MARKERS_KEY = 'server_previous_markers';
    let previousMarkers: MarkerData[] = [];

    // Get previous markers from global storage
    try {
      const globalStore = (global as any).previousMarkersStore || {};
      previousMarkers = globalStore[PREVIOUS_MARKERS_KEY] || [];

      // Update the store with current markers for next comparison
      globalStore[PREVIOUS_MARKERS_KEY] = markers;
      (global as any).previousMarkersStore = globalStore;

      console.log(`📊 Comparing with ${previousMarkers.length} previous markers`);
    } catch (error) {
      console.log('No previous markers found, treating all as new');
      // Initialize the global store
      (global as any).previousMarkersStore = {
        [PREVIOUS_MARKERS_KEY]: markers
      };
    }

    const changes: Array<{
      type: 'appeared' | 'disappeared';
      markerType: string;
      location: string;
      routeName: string;
      userId: number;
      markerData?: MarkerData;
    }> = [];

    // Check each route for changes
    for (const route of routes) {
      const currentNearRoute = markers.filter(marker => isNearRoute(marker, route, detectionRadius));
      const previousNearRoute = previousMarkers.filter(marker => isNearRoute(marker, route, detectionRadius));

      // Check for new markers (appeared)
      for (const currentMarker of currentNearRoute) {
        const wasPresent = previousNearRoute.some(prevMarker =>
          getDistance(currentMarker.lat, currentMarker.lng, prevMarker.lat, prevMarker.lng) < 100
        );

        if (!wasPresent) {
          // Apply marker type filter
          if (!isNotificationAllowed(currentMarker.type, filters)) {
            console.log(`🔇 Notification filtered out for ${currentMarker.type}`);
            continue;
          }

          // Check deduplication
          const notificationKey = `${route.userId}-${currentMarker.type}-${currentMarker.lat.toFixed(3)}-${currentMarker.lng.toFixed(3)}-appeared`;
          const lastNotification = notificationCache.get(notificationKey);

          if (lastNotification && Date.now() - lastNotification < NOTIFICATION_COOLDOWN) {
            console.log(`⏳ Skipping duplicate notification for ${notificationKey}`);
            continue;
          }

          notificationCache.set(notificationKey, Date.now());

          changes.push({
            type: 'appeared',
            markerType: currentMarker.type,
            location: `${currentMarker.lat.toFixed(4)}, ${currentMarker.lng.toFixed(4)}`,
            routeName: route.name,
            userId: route.userId,
            markerData: currentMarker
          });
        }
      }

      // Check for disappeared markers
      for (const previousMarker of previousNearRoute) {
        const isStillPresent = currentNearRoute.some(currentMarker =>
          getDistance(previousMarker.lat, previousMarker.lng, currentMarker.lat, currentMarker.lng) < 100
        );

        if (!isStillPresent) {
          // Apply marker type filter
          if (!isNotificationAllowed(previousMarker.type, filters)) {
            console.log(`🔇 Notification filtered out for ${previousMarker.type}`);
            continue;
          }

          // Check deduplication
          const notificationKey = `${route.userId}-${previousMarker.type}-${previousMarker.lat.toFixed(3)}-${previousMarker.lng.toFixed(3)}-disappeared`;
          const lastNotification = notificationCache.get(notificationKey);

          if (lastNotification && Date.now() - lastNotification < NOTIFICATION_COOLDOWN) {
            console.log(`⏳ Skipping duplicate notification for ${notificationKey}`);
            continue;
          }

          notificationCache.set(notificationKey, Date.now());

          changes.push({
            type: 'disappeared',
            markerType: previousMarker.type,
            location: `${previousMarker.lat.toFixed(4)}, ${previousMarker.lng.toFixed(4)}`,
            routeName: route.name,
            userId: route.userId,
            markerData: previousMarker
          });
        }
      }
    }

    if (changes.length > 0) {
      console.log(`🚨 Found ${changes.length} changes, sending Telegram notifications...`);

      // Import dependencies for notifications
      const { TelegramBot } = await import('../../../../lib/telegram');
      const { botMessages } = await import('../../../../lib/telegram-bot-messages');
      const { getAddressFromCoordinates } = await import('../../../../lib/geocoding');
      const prisma = await import('../../../../lib/prisma').then(m => m.default);

      const bot = new TelegramBot();

      const notificationPromises = changes.map(async (change) => {
        try {
          // Get user language preference from database
          const user = await prisma.user.findFirst({
            where: { telegramId: String(change.userId) }
          });

          const userLang = (user?.language || 'ru') as 'ru' | 'en';
          const messages = botMessages[userLang];

          // Get marker type label in user's language
          const markerTypeLabel = messages.markerTypes[change.markerType as keyof typeof messages.markerTypes] || change.markerType;

          // Get location description (geocoding)
          let locationDescription = '';
          if (change.markerData) {
            try {
              const address = await getAddressFromCoordinates(change.markerData.lat, change.markerData.lng);

              // Parse address to create better description
              if (address.includes('перекресток') || address.includes('intersection')) {
                const streets = address.split(/перекресток|intersection|и|and/i).map(s => s.trim());
                if (streets.length >= 2) {
                  locationDescription = userLang === 'ru'
                    ? messages.markerNotification.atIntersection(streets[0], streets[1])
                    : messages.markerNotification.atIntersection(streets[0], streets[1]);
                } else {
                  locationDescription = messages.markerNotification.onStreet(address);
                }
              } else if (address.includes('между') || address.includes('between')) {
                const streets = address.split(/между|between|и|and/i).map(s => s.trim());
                if (streets.length >= 2) {
                  locationDescription = messages.markerNotification.between(streets[0], streets[1]);
                } else {
                  locationDescription = messages.markerNotification.onStreet(address);
                }
              } else {
                locationDescription = messages.markerNotification.onStreet(address);
              }
            } catch (error) {
              console.error('Geocoding error:', error);
              locationDescription = messages.markerNotification.location('неизвестно');
            }
          }

          // Build message
          const actionMessage = change.type === 'appeared'
            ? messages.markerNotification.appeared(markerTypeLabel)
            : messages.markerNotification.disappeared(markerTypeLabel);

          const routeMessage = messages.markerNotification.route(change.routeName);
          const timeMessage = messages.markerNotification.time(new Date().toLocaleTimeString(userLang === 'ru' ? 'ru-RU' : 'en-US'));
          const linkMessage = messages.markerNotification.viewOnMap;

          const message = `${actionMessage}

${routeMessage}
${locationDescription}
${timeMessage}

${linkMessage}`;

          // Send notification
          await bot.sendMessage(change.userId, message, { parse_mode: 'Markdown' });
          console.log(`✅ Telegram notification sent to user ${change.userId} in ${userLang}`);
        } catch (error) {
          console.error(`Error sending Telegram notification to user ${change.userId}:`, error);
        }
      });

      await Promise.all(notificationPromises);

      // Clean up old entries from cache
      const now = Date.now();
      for (const [key, timestamp] of notificationCache.entries()) {
        if (now - timestamp > NOTIFICATION_COOLDOWN * 2) {
          notificationCache.delete(key);
        }
      }

      return NextResponse.json({
        success: true,
        changesDetected: true,
        changes: changes.map(c => ({
          type: c.type,
          markerType: c.markerType,
          routeName: c.routeName
        }))
      });
    }

    console.log('✅ No changes detected');
    return NextResponse.json({
      success: true,
      changesDetected: false
    });

  } catch (error) {
    console.error('❌ Error in route monitoring:', error);
    return NextResponse.json(
      { error: 'Failed to monitor routes' },
      { status: 500 }
    );
  }
}
