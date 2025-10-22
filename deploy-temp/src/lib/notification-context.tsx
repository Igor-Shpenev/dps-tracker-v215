"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { MarkerData, SavedRoute } from '../app/page';

interface User {
  userId: number;
  username?: string;
  firstName: string;
  lastName?: string;
  authenticated: boolean;
}

// Add new interfaces for notification filters and time settings
interface NotificationFilters {
  dps: boolean;
  accident: boolean;
  other: boolean;
  cameras: boolean;
}

interface NotificationTimeSettings {
  enabled: boolean;
  quietHours: {
    start: string; // "22:00" format
    end: string;   // "08:00" format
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

interface NotificationStats {
  totalSent: number;
  lastNotification: Date | null;
  notificationsToday: number;
  notificationsThisWeek: number;
  recentNotifications: Array<{
    id: string;
    type: 'appeared' | 'disappeared';
    markerType: string;
    location: string;
    timestamp: Date;
    routeName: string;
  }>;
  // Add analytics data
  hourlyStats: { [hour: string]: number }; // 0-23 hours
  dailyStats: { [day: string]: number }; // monday-sunday
  typeStats: { [type: string]: number }; // dps, accident, other, cameras
}

interface NotificationContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  isMonitoring: boolean;
  startMonitoring: () => void;
  stopMonitoring: () => void;
  lastCheck: Date | null;
  checkForRouteChanges: (markers: MarkerData[]) => Promise<void>;
  monitoringInterval: number; // in seconds
  setMonitoringInterval: (interval: number) => void;
  stats: NotificationStats;
  updateStats: (notification: NotificationStats['recentNotifications'][0]) => void;
  // Push notifications
  pushPermission: NotificationPermission;
  requestPushPermission: () => Promise<NotificationPermission>;
  sendPushNotification: (title: string, body: string, icon?: string) => void;
  pushNotificationsEnabled: boolean;
  setPushNotificationsEnabled: (enabled: boolean) => void;
  // Notification filters
  filters: NotificationFilters;
  setFilters: (filters: NotificationFilters) => void;
  // Time settings
  timeSettings: NotificationTimeSettings;
  setTimeSettings: (settings: NotificationTimeSettings) => void;
  // Detection radius settings
  detectionRadius: number; // in meters
  setDetectionRadius: (radius: number) => void;
  // Helper functions
  isNotificationAllowed: (markerType: string) => boolean;
  isInQuietHours: () => boolean;
  isActiveDay: () => boolean;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

interface NotificationProviderProps {
  children: ReactNode;
}

const MONITORING_INTERVALS = [30, 60, 120, 300]; // 30s, 1m, 2m, 5m

export function NotificationProvider({ children }: NotificationProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);
  const [intervalId, setIntervalId] = useState<NodeJS.Timeout | null>(null);
  const [monitoringInterval, setMonitoringIntervalState] = useState(30); // Default 30 seconds
  const [stats, setStats] = useState<NotificationStats>({
    totalSent: 0,
    lastNotification: null,
    notificationsToday: 0,
    notificationsThisWeek: 0,
    recentNotifications: [],
    hourlyStats: {},
    dailyStats: {},
    typeStats: {}
  });

  // Push notification states
  const [pushPermission, setPushPermission] = useState<NotificationPermission>('default');
  const [pushNotificationsEnabled, setPushNotificationsEnabledState] = useState(false);

  // New states for filters and time settings
  const [filters, setFiltersState] = useState<NotificationFilters>({
    dps: true,
    accident: true,
    other: true,
    cameras: true
  });

  const [timeSettings, setTimeSettingsState] = useState<NotificationTimeSettings>({
    enabled: false,
    quietHours: {
      start: "22:00",
      end: "08:00"
    },
    activeDays: {
      monday: true,
      tuesday: true,
      wednesday: true,
      thursday: true,
      friday: true,
      saturday: true,
      sunday: true
    }
  });

  // Detection radius state
  const [detectionRadius, setDetectionRadiusState] = useState(500); // Default 500 meters

  // Load user from localStorage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('telegramUser');
    if (savedUser) {
      try {
        const userData = JSON.parse(savedUser);
        setUser(userData);
      } catch (error) {
        console.error('Failed to parse saved user data:', error);
        localStorage.removeItem('telegramUser');
      }
    }

    // Load monitoring interval
    const savedInterval = localStorage.getItem('monitoringInterval');
    if (savedInterval) {
      const interval = parseInt(savedInterval);
      if (MONITORING_INTERVALS.includes(interval)) {
        setMonitoringIntervalState(interval);
      }
    }

    // Load notification stats
    const savedStats = localStorage.getItem('notificationStats');
    if (savedStats) {
      try {
        const statsData = JSON.parse(savedStats);
        // Convert date strings back to Date objects
        const convertedStats = {
          ...statsData,
          lastNotification: statsData.lastNotification ? new Date(statsData.lastNotification) : null,
          recentNotifications: statsData.recentNotifications.map((notif: any) => ({
            ...notif,
            timestamp: new Date(notif.timestamp)
          })),
          // Ensure new properties exist
          hourlyStats: statsData.hourlyStats || {},
          dailyStats: statsData.dailyStats || {},
          typeStats: statsData.typeStats || {}
        };
        setStats(convertedStats);
      } catch (error) {
        console.error('Failed to parse saved stats:', error);
      }
    }

    // Load notification filters
    const savedFilters = localStorage.getItem('notificationFilters');
    if (savedFilters) {
      try {
        const filtersData = JSON.parse(savedFilters);
        setFiltersState(filtersData);
      } catch (error) {
        console.error('Failed to parse saved filters:', error);
      }
    }

    // Load time settings
    const savedTimeSettings = localStorage.getItem('notificationTimeSettings');
    if (savedTimeSettings) {
      try {
        const timeSettingsData = JSON.parse(savedTimeSettings);
        setTimeSettingsState(timeSettingsData);
      } catch (error) {
        console.error('Failed to parse saved time settings:', error);
      }
    }

    // Load detection radius
    const savedRadius = localStorage.getItem('detectionRadius');
    if (savedRadius) {
      const radius = parseInt(savedRadius);
      if (radius >= 100 && radius <= 2000) { // Valid range 100m - 2km
        setDetectionRadiusState(radius);
      }
    }

    // Check current notification permission
    if ('Notification' in window) {
      setPushPermission(Notification.permission);
    }

    // Load push notifications setting
    const savedPushEnabled = localStorage.getItem('pushNotificationsEnabled');
    if (savedPushEnabled) {
      setPushNotificationsEnabledState(JSON.parse(savedPushEnabled));
    }
  }, []);

  // Save user to localStorage when it changes
  useEffect(() => {
    if (user) {
      localStorage.setItem('telegramUser', JSON.stringify(user));
    } else {
      localStorage.removeItem('telegramUser');
    }
  }, [user]);

  // Save monitoring interval to localStorage
  const setMonitoringInterval = (interval: number) => {
    if (MONITORING_INTERVALS.includes(interval)) {
      setMonitoringIntervalState(interval);
      localStorage.setItem('monitoringInterval', interval.toString());

      // Restart monitoring with new interval if currently monitoring
      if (isMonitoring) {
        stopMonitoring();
        setTimeout(() => startMonitoring(), 100);
      }
    }
  };

  // Save push notifications setting
  const setPushNotificationsEnabled = (enabled: boolean) => {
    setPushNotificationsEnabledState(enabled);
    localStorage.setItem('pushNotificationsEnabled', JSON.stringify(enabled));
  };

  // Save filters to localStorage
  const setFilters = (newFilters: NotificationFilters) => {
    setFiltersState(newFilters);
    localStorage.setItem('notificationFilters', JSON.stringify(newFilters));
  };

  // Save time settings to localStorage
  const setTimeSettings = (newTimeSettings: NotificationTimeSettings) => {
    setTimeSettingsState(newTimeSettings);
    localStorage.setItem('notificationTimeSettings', JSON.stringify(newTimeSettings));
  };

  // Save detection radius to localStorage
  const setDetectionRadius = (radius: number) => {
    if (radius >= 100 && radius <= 2000) { // Validate range
      setDetectionRadiusState(radius);
      localStorage.setItem('detectionRadius', radius.toString());
    }
  };

  // Helper function to check if notification is allowed for marker type
  const isNotificationAllowed = (markerType: string): boolean => {
    // Map marker types to filter keys
    const typeMap: { [key: string]: keyof NotificationFilters } = {
      'dps': 'dps',
      'accident': 'accident',
      'other': 'other',
      'camera': 'cameras',
      'cameras': 'cameras'
    };

    const filterKey = typeMap[markerType.toLowerCase()];
    return filterKey ? filters[filterKey] : true; // Allow by default if type not found
  };

  // Helper function to check if current time is in quiet hours
  const isInQuietHours = (): boolean => {
    if (!timeSettings.enabled) return false;

    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    const { start, end } = timeSettings.quietHours;

    // Handle overnight quiet hours (e.g., 22:00 to 08:00)
    if (start > end) {
      return currentTime >= start || currentTime <= end;
    } else {
      return currentTime >= start && currentTime <= end;
    }
  };

  // Helper function to check if today is an active day
  const isActiveDay = (): boolean => {
    if (!timeSettings.enabled) return true;

    const now = new Date();
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const today = dayNames[now.getDay()] as keyof NotificationTimeSettings['activeDays'];

    return timeSettings.activeDays[today];
  };

  // Save stats to localStorage
  useEffect(() => {
    localStorage.setItem('notificationStats', JSON.stringify(stats));
  }, [stats]);

  // Request push notification permission
  const requestPushPermission = async (): Promise<NotificationPermission> => {
    if (!('Notification' in window)) {
      console.warn('This browser does not support notifications');
      return 'denied';
    }

    try {
      const permission = await Notification.requestPermission();
      setPushPermission(permission);

      if (permission === 'granted') {
        console.log('✅ Push notifications permission granted');
      } else {
        console.log('❌ Push notifications permission denied');
      }

      return permission;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return 'denied';
    }
  };

  // Send push notification
  const sendPushNotification = (title: string, body: string, icon?: string) => {
    if (!('Notification' in window)) {
      console.warn('This browser does not support notifications');
      return;
    }

    if (Notification.permission !== 'granted') {
      console.warn('Notification permission not granted');
      return;
    }

    if (!pushNotificationsEnabled) {
      console.log('Push notifications disabled by user');
      return;
    }

    try {
      const notification = new Notification(title, {
        body,
        icon: icon || '/favicon.svg',
        badge: '/favicon.svg',
        tag: 'dps-tracker',
        requireInteraction: false,
        silent: false
      });

      // Auto close notification after 5 seconds
      setTimeout(() => {
        notification.close();
      }, 5000);

      // Handle notification click
      notification.onclick = () => {
        window.focus();
        notification.close();
      };

      console.log('📢 Push notification sent:', title);
    } catch (error) {
      console.error('Error sending push notification:', error);
    }
  };

  const updateStats = (notification: NotificationStats['recentNotifications'][0]) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    setStats(prevStats => {
      const newRecentNotifications = [notification, ...prevStats.recentNotifications]
        .slice(0, 20); // Keep last 20 notifications

      // Count notifications today
      const notificationsToday = newRecentNotifications.filter(
        notif => notif.timestamp >= today
      ).length;

      // Count notifications this week
      const notificationsThisWeek = newRecentNotifications.filter(
        notif => notif.timestamp >= weekAgo
      ).length;

      // Update hourly stats
      const hour = now.getHours().toString();
      const newHourlyStats = { ...prevStats.hourlyStats };
      newHourlyStats[hour] = (newHourlyStats[hour] || 0) + 1;

      // Update daily stats
      const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      const dayName = dayNames[now.getDay()];
      const newDailyStats = { ...prevStats.dailyStats };
      newDailyStats[dayName] = (newDailyStats[dayName] || 0) + 1;

      // Update type stats
      const newTypeStats = { ...prevStats.typeStats };
      newTypeStats[notification.markerType] = (newTypeStats[notification.markerType] || 0) + 1;

      return {
        totalSent: prevStats.totalSent + 1,
        lastNotification: now,
        notificationsToday,
        notificationsThisWeek,
        recentNotifications: newRecentNotifications,
        hourlyStats: newHourlyStats,
        dailyStats: newDailyStats,
        typeStats: newTypeStats
      };
    });
  };

  const startMonitoring = () => {
    if (intervalId) {
      clearInterval(intervalId);
    }

    setIsMonitoring(true);

    // Check with the set interval
    const interval = setInterval(async () => {
      await checkForRouteChangesInternal();
    }, monitoringInterval * 1000);

    setIntervalId(interval);
    console.log(`🔔 Route monitoring started (interval: ${monitoringInterval}s)`);
  };

  const stopMonitoring = () => {
    if (intervalId) {
      clearInterval(intervalId);
      setIntervalId(null);
    }
    setIsMonitoring(false);
    console.log('🔕 Route monitoring stopped');
  };

  const checkForRouteChangesInternal = async () => {
    if (!user && !pushNotificationsEnabled) return;

    try {
      // Get current markers from map state (this would need to be passed from MapComponent)
      const markersData = localStorage.getItem('currentMarkers');
      if (!markersData) return;

      const markers = JSON.parse(markersData);
      await checkForRouteChanges(markers);
    } catch (error) {
      console.error('❌ Error checking route changes:', error);
    }
  };

  const checkForRouteChanges = async (markers: MarkerData[]) => {
    // Check if we have any monitoring enabled (Telegram or Push)
    const hasUser = user && user.authenticated;
    const hasPushEnabled = pushNotificationsEnabled && pushPermission === 'granted';

    if (!hasUser && !hasPushEnabled) {
      console.log('⚠️ No notification methods available');
      return;
    }

    try {
      // Get user's routes with notifications enabled
      const savedRoutes = localStorage.getItem('userRoutes');
      if (!savedRoutes) return;

      const routes: SavedRoute[] = JSON.parse(savedRoutes);
      const notificationRoutes = routes.filter(route => route.notifications);

      if (notificationRoutes.length === 0) {
        console.log('📭 No routes with notifications enabled');
        return;
      }

      console.log(`🔍 Checking ${notificationRoutes.length} routes for changes...`);

      // For push notifications, we'll do local checking
      if (hasPushEnabled) {
        await checkRoutesLocally(notificationRoutes, markers);
      }

      // For Telegram notifications, use the API endpoint
      if (hasUser) {
        const routesWithUserId = notificationRoutes.map(route => ({ ...route, userId: user.userId }));

        const response = await fetch('/api/routes/monitor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            routes: routesWithUserId,
            markers: markers,
            filters: filters,
            timeSettings: timeSettings,
            detectionRadius: detectionRadius
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const result = await response.json();

        if (result.changesDetected && result.changes) {
          console.log(`🚨 Telegram notifications: ${result.changes.length} sent`);

          // Update stats for each change
          result.changes.forEach((change: any) => {
            const notification = {
              id: `${Date.now()}-${Math.random()}`,
              type: change.type,
              markerType: change.markerType,
              location: change.location,
              timestamp: new Date(),
              routeName: change.routeName || 'Маршрут'
            };
            updateStats(notification);
          });
        }
      }

      setLastCheck(new Date());

    } catch (error) {
      console.error('❌ Failed to check route changes:', error);
    }
  };

  // Local route checking for push notifications with filters
  const checkRoutesLocally = async (routes: SavedRoute[], currentMarkers: MarkerData[]) => {
    try {
      // Check time restrictions
      if (!isActiveDay() || isInQuietHours()) {
        console.log('⏰ Notifications disabled due to time restrictions');
        return;
      }

      // Get previous markers state
      const previousMarkersData = localStorage.getItem('previousMarkers');
      const previousMarkers: MarkerData[] = previousMarkersData ? JSON.parse(previousMarkersData) : [];

      // Compare markers for each route
      for (const route of routes) {
        const routeChanges = await detectRouteChanges(route, previousMarkers, currentMarkers);

        for (const change of routeChanges) {
          // Apply marker type filter
          if (!isNotificationAllowed(change.markerType)) {
            console.log(`🔇 Notification filtered out for ${change.markerType}`);
            continue;
          }

          // Send push notification
          const actionText = change.type === 'appeared' ? 'появился' : 'исчез';
          const title = `ДПС Трекер - ${change.markerType}`;
          const body = `${change.markerType} ${actionText} на маршруте "${route.name}" около ${change.location}`;

          sendPushNotification(title, body);

          // Update stats
          const notification = {
            id: `${Date.now()}-${Math.random()}`,
            type: change.type,
            markerType: change.markerType,
            location: change.location,
            timestamp: new Date(),
            routeName: route.name
          };
          updateStats(notification);
        }
      }

      // Save current markers as previous for next check
      localStorage.setItem('previousMarkers', JSON.stringify(currentMarkers));

    } catch (error) {
      console.error('❌ Error in local route checking:', error);
    }
  };

  // Detect changes for a specific route
  const detectRouteChanges = async (route: SavedRoute, previousMarkers: MarkerData[], currentMarkers: MarkerData[]) => {
    const changes: Array<{
      type: 'appeared' | 'disappeared';
      markerType: string;
      location: string;
    }> = [];

    const PROXIMITY_THRESHOLD = detectionRadius; // meters (configurable)

    // Function to calculate distance between two points
    const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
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
    };

    // Function to check if marker is near route
    const isNearRoute = (marker: MarkerData, route: SavedRoute) => {
      for (let i = 0; i < route.points.length - 1; i++) {
        const point1 = route.points[i];
        const point2 = route.points[i + 1];

        // Check distance to route segment
        const distToStart = getDistance(marker.lat, marker.lng, point1.lat, point1.lng);
        const distToEnd = getDistance(marker.lat, marker.lng, point2.lat, point2.lng);

        if (distToStart <= PROXIMITY_THRESHOLD || distToEnd <= PROXIMITY_THRESHOLD) {
          return true;
        }
      }
      return false;
    };

    // Find markers that appeared
    const currentNearRoute = currentMarkers.filter(marker => isNearRoute(marker, route));
    const previousNearRoute = previousMarkers.filter(marker => isNearRoute(marker, route));

    // Check for new markers
    for (const currentMarker of currentNearRoute) {
      const wasPresent = previousNearRoute.some(prevMarker =>
        getDistance(currentMarker.lat, currentMarker.lng, prevMarker.lat, prevMarker.lng) < 100
      );

      if (!wasPresent) {
        changes.push({
          type: 'appeared',
          markerType: currentMarker.type,
          location: `${currentMarker.lat.toFixed(4)}, ${currentMarker.lng.toFixed(4)}`
        });
      }
    }

    // Check for disappeared markers
    for (const previousMarker of previousNearRoute) {
      const isStillPresent = currentNearRoute.some(currentMarker =>
        getDistance(previousMarker.lat, previousMarker.lng, currentMarker.lat, currentMarker.lng) < 100
      );

      if (!isStillPresent) {
        changes.push({
          type: 'disappeared',
          markerType: previousMarker.type,
          location: `${previousMarker.lat.toFixed(4)}, ${previousMarker.lng.toFixed(4)}`
        });
      }
    }

    return changes;
  };

  // Auto-start monitoring when user is authenticated or push notifications are enabled
  useEffect(() => {
    const hasUser = user && user.authenticated;
    const hasPushEnabled = pushNotificationsEnabled && pushPermission === 'granted';

    if ((hasUser || hasPushEnabled) && !isMonitoring) {
      // Check if user has routes with notifications
      const savedRoutes = localStorage.getItem('userRoutes');
      if (savedRoutes) {
        try {
          const routes = JSON.parse(savedRoutes);
          const hasNotificationRoutes = routes.some((route: SavedRoute) => route.notifications);

          if (hasNotificationRoutes) {
            startMonitoring();
          }
        } catch (error) {
          console.error('Failed to parse routes:', error);
        }
      }
    } else if (!hasUser && !hasPushEnabled) {
      stopMonitoring();
    }

    // Cleanup on unmount
    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [user, pushNotificationsEnabled, pushPermission]);

  const value: NotificationContextType = {
    user,
    setUser,
    isMonitoring,
    startMonitoring,
    stopMonitoring,
    lastCheck,
    checkForRouteChanges,
    monitoringInterval,
    setMonitoringInterval,
    stats,
    updateStats,
    pushPermission,
    requestPushPermission,
    sendPushNotification,
    pushNotificationsEnabled,
    setPushNotificationsEnabled,
    filters,
    setFilters,
    timeSettings,
    setTimeSettings,
    detectionRadius,
    setDetectionRadius,
    isNotificationAllowed,
    isInQuietHours,
    isActiveDay
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}

export { MONITORING_INTERVALS };
