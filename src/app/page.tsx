"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { LocationSelector } from "../components/LocationSelector";
import { BottomNavigation } from "../components/BottomNavigation";
import { MarkerPanel } from "../components/MarkerPanel";
import { AuthModal } from "../components/AuthModal";
import { RoutePanel } from "../components/RoutePanel";
import { SettingsPanel } from "../components/SettingsPanel";
import { Toaster } from "../components/ui/sonner";
import { Button } from "../components/ui/button";
import { User, LogIn } from "lucide-react";
import { toast } from "sonner";
import { useNotifications } from "../lib/notification-context";
import { useI18n } from "../lib/i18n-context";
import { useRouter } from "next/navigation";
import { MarkerFilterSettings, markerPassesFilter } from "../components/MarkerReliabilityFilter";
import { useGamification } from "../lib/gamification-context";
import { useSocket } from "../lib/socket-context";
import { OnlineIndicator } from "../components/OnlineIndicator";

// Динамически загружаем карту для избежания SSR проблем
const MapComponent = dynamic(() => import("../components/MapComponent"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-screen bg-gray-100 flex items-center justify-center">
      <div className="text-lg">Загрузка карты...</div>
    </div>
  ),
});

export interface MarkerData {
  id: string;
  type: "dps" | "accident" | "sos" | "other" | "beer_store";
  subtype?: "post" | "patrol" | "camera" | "radar" | "checkpoint";
  lat: number;
  lng: number;
  timestamp: number;
  reports: number;
  userId?: string;
  description?: string;
  source?: 'user' | 'api';
  reliability?: number;
  city?: string;
  workingHours?: "24/7" | "until_01" | "until_02" | "until_03" | "until_04" | "until_05";
  createdBy?: {
    id: string;
    name: string;
    telegramId?: string;
  };
  confirmations?: Array<{
    userId: string;
    userName: string;
    timestamp: number;
  }>;
  cancellations?: Array<{
    userId: string;
    userName: string;
    timestamp: number;
    reason?: string;
  }>;
}

export interface UserLocation {
  lat: number;
  lng: number;
  city?: string;
}

export interface RoutePoint {
  lat: number;
  lng: number;
}

export interface SavedRoute {
  id: string;
  name: string;
  points: RoutePoint[];
  notifications: boolean;
  created: number;
  color?: string;
}

export default function Home() {
  const { t } = useI18n();
  const { user, setUser } = useNotifications();
  const router = useRouter();
  const { addXP, updateQuestProgress } = useGamification();
  const { sendMarkerCreate, sendMarkerUpdate, sendMarkerDelete } = useSocket();
  const [userLocation, setUserLocation] = useState<UserLocation>({
    lat: 55.7558,
    lng: 37.6173,
    city: "Москва",
  });

  const [showLocationSelector, setShowLocationSelector] = useState(false);
  const [markers, setMarkers] = useState<MarkerData[]>(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("markers") : null;
    if (saved) {
      return JSON.parse(saved);
    }
    return [
      {
        id: "demo-dps-1",
        lat: 55.7558,
        lng: 37.6273,
        type: "dps",
        description: "Патруль ДПС на Тверской",
        timestamp: Date.now(),
        reports: 0,
      },
      {
        id: "demo-dps-2",
        lat: 55.7458,
        lng: 37.6073,
        type: "dps",
        description: "Засада ДПС",
        timestamp: Date.now(),
        reports: 0,
      },
      {
        id: "demo-accident-1",
        lat: 55.7658,
        lng: 37.6173,
        type: "accident",
        description: "ДТП на перекрестке",
        timestamp: Date.now(),
        reports: 0,
      },
      {
        id: "demo-other-1",
        lat: 55.7558,
        lng: 37.6073,
        type: "other",
        description: "Дорожные работы",
        timestamp: Date.now(),
        reports: 0,
      },
    ];
  });
  const [selectedMarker, setSelectedMarker] = useState<MarkerData | null>(null);
  const [showMarkerPanel, setShowMarkerPanel] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showRoutePanel, setShowRoutePanel] = useState(false);
  const [showSettingsPanel, setShowSettingsPanel] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"map" | "chat" | "settings">("map");

  const [isCreatingRoute, setIsCreatingRoute] = useState(false);
  const [routePoints, setRoutePoints] = useState<RoutePoint[]>([]);
  const [routeName, setRouteName] = useState("");

  const [viewingRoute, setViewingRoute] = useState<SavedRoute | null>(null);
  const [markerFilter, setMarkerFilter] = useState<MarkerFilterSettings>(() => {
    const saved = localStorage.getItem('markerFilterSettings');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved filter settings');
      }
    }
    return {
      enabled: false,
      minReliability: 30,
      hideUnconfirmed: false,
      hideHighlyCancelled: true,
      minConfirmations: 0,
      maxCancellations: 5,
      showOnlyBeerStores: false,
      markerTypes: {
        dps: true,
        accident: true,
        sos: true,
        beer_store: true,
        other: true
      }
    };
  });

  useEffect(() => {
    // Проверяем сохраненную локацию
    const savedLocation = localStorage.getItem("userLocation");
    if (savedLocation) {
      setUserLocation(JSON.parse(savedLocation));
    } else {
      requestLocation();
    }

    // Проверяем авторизацию через API
    checkAuthStatus();

    // Загружаем метки с сервера
    loadMarkers();

    // Слушаем событие открытия модалки авторизации из настроек
    const handleOpenAuthModal = () => {
      setShowAuthModal(true);
    };
    window.addEventListener('openAuthModal', handleOpenAuthModal);

    // Обновляем метки каждые 30 секунд
    const interval = setInterval(loadMarkers, 30000);

    // Слушаем событие изменения фильтра меток
    const handleMarkerFilterChange = (event: CustomEvent) => {
      if (event.detail) {
        setMarkerFilter(event.detail);
        localStorage.setItem('markerFilterSettings', JSON.stringify(event.detail));
      }
    };
    window.addEventListener('markerFilterChanged', handleMarkerFilterChange as EventListener);

    return () => {
      window.removeEventListener('openAuthModal', handleOpenAuthModal);
      window.removeEventListener('markerFilterChanged', handleMarkerFilterChange as EventListener);
      clearInterval(interval);
    };
  }, []);

  // Проверка статуса авторизации
  const checkAuthStatus = async () => {
    try {
      const response = await fetch('/api/auth/telegram', {
        method: 'GET',
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setIsAuthenticated(true);
        setUserProfile(data.user);

        // Обновляем localStorage для совместимости
        localStorage.setItem("isAuthenticated", "true");
        localStorage.setItem("user", JSON.stringify(data.user));
      } else {
        setIsAuthenticated(false);
        setUserProfile(null);
        localStorage.removeItem("isAuthenticated");
        localStorage.removeItem("user");
      }
    } catch (error) {
      console.error('Error checking auth status:', error);
      setIsAuthenticated(false);
    }
  };

  // Загрузка меток с сервера
  const loadMarkers = async () => {
    try {
      const response = await fetch('/api/markers');
      if (response.ok) {
        const data = await response.json();

        // Load confirmations for all markers
        const confirmationsResponse = await fetch('/api/markers/confirmations');
        let confirmationsData: any = {};

        if (confirmationsResponse.ok) {
          confirmationsData = await confirmationsResponse.json();
        }

        // Merge confirmations with markers
        const markersWithConfirmations = data.markers.map((marker: MarkerData) => {
          const markerConfirmations = confirmationsData[marker.id];
          if (markerConfirmations) {
            return {
              ...marker,
              confirmations: markerConfirmations.confirmations || [],
              cancellations: markerConfirmations.cancellations || []
            };
          }
          return marker;
        });

        setMarkers(markersWithConfirmations);
        console.log(`Loaded ${markersWithConfirmations.length} markers from server`);
      }
    } catch (error) {
      console.error('Error loading markers:', error);
      // Если не удалось загрузить с сервера, используем локальные
      const savedMarkers = localStorage.getItem("markers");
      if (savedMarkers) {
        setMarkers(JSON.parse(savedMarkers));
      }
    }
  };

  const requestLocation = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const newLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setUserLocation(newLocation);
          setShowLocationSelector(true);
        },
        () => {
          setShowLocationSelector(true);
        },
        { timeout: 10000 }
      );
    } else {
      setShowLocationSelector(true);
    }
  };

  const saveLocation = (location: UserLocation) => {
    setUserLocation(location);
    localStorage.setItem("userLocation", JSON.stringify(location));

    // Сохраняем выбранный город в настройках
    if (location.city) {
      localStorage.setItem("selectedCity", location.city);
    }

    setShowLocationSelector(false);
  };

  // Обработка WebSocket событий
  const handleWebSocketMarkerCreated = (marker: MarkerData) => {
    // Проверяем, что метка не от текущего пользователя и нет дубликата
    if (marker.userId !== userProfile?.id && !markers.find(m => m.id === marker.id)) {
      setMarkers(prev => [...prev, marker]);
    }
  };

  const handleWebSocketMarkerUpdated = (markerUpdate: Partial<MarkerData> & { id: string }) => {
    setMarkers(prev => prev.map(m =>
      m.id === markerUpdate.id
        ? { ...m, ...markerUpdate }
        : m
    ));
  };

  const handleWebSocketMarkerDeleted = (markerId: string) => {
    setMarkers(prev => prev.filter(m => m.id !== markerId));
  };

  const addMarker = async (marker: Omit<MarkerData, "id" | "timestamp" | "reports">) => {
    const newMarker: MarkerData = {
      ...marker,
      id: Date.now().toString(),
      timestamp: Date.now(),
      reports: 0,
      userId: userProfile?.id || 'anonymous',
      city: userLocation.city,
      createdBy: userProfile ? {
        id: userProfile.id,
        name: userProfile.name || userProfile.username || 'Пользователь',
        telegramId: userProfile.telegramId
      } : {
        id: 'anonymous',
        name: 'Анонимный пользователь'
      },
      confirmations: [],
      cancellations: []
    };

    // Сохраняем на сервере
    try {
      const response = await fetch('/api/markers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMarker)
      });

      if (response.ok) {
        const data = await response.json();
        // Добавляем метку локально
        const updatedMarkers = [...markers, data.marker];
        setMarkers(updatedMarkers);

        // Обновляем статистику надежности пользователя
        if (userProfile) {
          fetch('/api/users/reliability', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId: userProfile.id,
              userName: userProfile.name || userProfile.username,
              action: 'create',
              markerType: marker.type
            })
          }).catch(console.error);
        }

        toast.success('Метка добавлена');

        // Геймификация: добавляем XP и обновляем прогресс
        addXP(15, 'Создание метки');
        updateQuestProgress('daily_markers', 1);

        // Обновляем прогресс достижений
        window.dispatchEvent(new CustomEvent('achievementProgress', {
          detail: { achievementId: 'first_marker', progress: 1 }
        }));
        window.dispatchEvent(new CustomEvent('achievementProgress', {
          detail: { achievementId: 'marker_10', progress: 1 }
        }));
        window.dispatchEvent(new CustomEvent('achievementProgress', {
          detail: { achievementId: 'marker_50', progress: 1 }
        }));
        window.dispatchEvent(new CustomEvent('achievementProgress', {
          detail: { achievementId: 'marker_100', progress: 1 }
        }));
        window.dispatchEvent(new CustomEvent('achievementProgress', {
          detail: { achievementId: 'marker_500', progress: 1 }
        }));

        // Проверяем время для специальных достижений
        const hour = new Date().getHours();
        if (hour < 6) {
          window.dispatchEvent(new CustomEvent('achievementProgress', {
            detail: { achievementId: 'early_bird', progress: 1 }
          }));
        } else if (hour >= 0 && hour < 5) {
          window.dispatchEvent(new CustomEvent('achievementProgress', {
            detail: { achievementId: 'night_owl', progress: 1 }
          }));
        }
      }
    } catch (error) {
      console.error('Error saving marker:', error);
      // В случае ошибки сохраняем локально
      const updatedMarkers = [...markers, newMarker];
      setMarkers(updatedMarkers);
      localStorage.setItem("markers", JSON.stringify(updatedMarkers));
      toast.error('Метка сохранена локально');
    }
  };

  // Применяем фильтрацию меток по надежности
  const allMarkers: MarkerData[] = markers
    .map(m => ({ ...m, source: (m.source || 'user') as 'user' | 'api' }))
    .filter(marker => markerPassesFilter(marker, markerFilter));

  const reportMarker = async (markerId: string) => {
    try {
      const response = await fetch('/api/markers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: markerId, action: 'report' })
      });

      if (response.ok) {
        const data = await response.json();

        if (data.deleted) {
          // Метка удалена из-за жалоб
          setMarkers(markers.filter(m => m.id !== markerId));
          toast.info('Метка удалена из-за жалоб');
        } else {
          // Обновляем метку
          const updatedMarkers = markers.map(marker =>
            marker.id === markerId ? data.marker : marker
          );
          setMarkers(updatedMarkers);
          toast.success('Жалоба отправлена');
        }
      }
    } catch (error) {
      console.error('Error reporting marker:', error);
      // В случае ошибки обновляем локально
      const updatedMarkers = markers.map(marker => {
        if (marker.id === markerId) {
          const newReports = marker.reports + 1;
          if (newReports >= 5) {
            return null;
          }
          return { ...marker, reports: newReports };
        }
        return marker;
      }).filter(Boolean) as MarkerData[];

      setMarkers(updatedMarkers);
      localStorage.setItem("markers", JSON.stringify(updatedMarkers));
    }
  };

  const handleMarkerClick = (marker: MarkerData) => {
    // Check if this is an update from MapComponent (has confirmations or cancellations)
    if (marker.confirmations || marker.cancellations) {
      // Update the marker in the list
      const updatedMarkers = markers.map(m =>
        m.id === marker.id ? marker : m
      );
      setMarkers(updatedMarkers);
      localStorage.setItem("markers", JSON.stringify(updatedMarkers));
    } else {
      // Normal marker click - show panel
      setSelectedMarker(marker);
      setShowMarkerPanel(true);
    }
  };

  const handleTabChange = (tab: "map" | "chat" | "settings") => {
    setShowRoutePanel(false);
    setShowSettingsPanel(false);
    setShowAuthModal(false);
    setShowMarkerPanel(false);

    setActiveTab(tab);
    if (tab === "chat") {
      if (!isAuthenticated) {
        setShowAuthModal(true);
      } else {
        setShowRoutePanel(true);
      }
    } else if (tab === "settings") {
      setShowSettingsPanel(true);
    }
  };

  const startRouteCreation = () => {
    setIsCreatingRoute(true);
    setRoutePoints([]);
    setRouteName("");
    setViewingRoute(null);
    setShowRoutePanel(false);
    toast.info(t('route.click_to_add_points'), {
      duration: 5000
    });
  };

  const addRoutePoint = (point: RoutePoint) => {
    setRoutePoints(prev => [...prev, point]);
    toast.success(t('route.point_added', { number: routePoints.length + 1 }));
  };

  const removeLastRoutePoint = () => {
    if (routePoints.length > 0) {
      setRoutePoints(prev => prev.slice(0, -1));
      toast.info(t('route.last_point_deleted'));
    }
  };

  const saveRoute = () => {
    if (routePoints.length < 2) {
      toast.error("Маршрут должен содержать минимум 2 точки");
      return;
    }
    setShowRoutePanel(true);
  };

  const cancelRouteCreation = () => {
    setIsCreatingRoute(false);
    setRoutePoints([]);
    setRouteName("");
    toast.info(t('route.creation_cancelled'));
  };

  const finalSaveRoute = (name: string) => {
    const colors = [
      "#3b82f6",
      "#ef4444",
      "#10b981",
      "#f59e0b",
      "#8b5cf6",
      "#ec4899",
      "#06b6d4",
      "#f97316",
    ];

    const randomColor = colors[Math.floor(Math.random() * colors.length)];

    const newRoute = {
      id: Date.now().toString(),
      name: name,
      points: routePoints,
      notifications: true,
      created: Date.now(),
      color: randomColor,
    };

    const savedRoutes = localStorage.getItem("userRoutes");
    const routes = savedRoutes ? JSON.parse(savedRoutes) : [];
    routes.push(newRoute);
    localStorage.setItem("userRoutes", JSON.stringify(routes));

    setIsCreatingRoute(false);
    setRoutePoints([]);
    setRouteName("");
    toast.success(`Маршрут "${name}" сохранен`);
  };

  const viewRoute = (route: SavedRoute) => {
    setViewingRoute(route);
    setShowRoutePanel(false);
    setIsCreatingRoute(false);
    setRoutePoints([]);
    toast.info(`Просмотр маршрута: ${route.name}`);
  };

  const stopViewingRoute = () => {
    setViewingRoute(null);
    toast.info("Просмотр маршрута завершен");
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-background">
      {/* Индикатор онлайн пользователей */}
      <OnlineIndicator />

      {/* Кнопка профиля убрана - теперь доступна только в настройках */}

      {userLocation && (
        <MapComponent
          userLocation={userLocation}
          markers={allMarkers}
          onMarkerClick={handleMarkerClick}
          onMapClick={addMarker}
          isAuthenticated={isAuthenticated}
          onAuthRequired={() => setShowAuthModal(true)}
          isCreatingRoute={isCreatingRoute}
          routePoints={routePoints}
          onRoutePointAdd={addRoutePoint}
          viewingRoute={viewingRoute}
          onMarkerCreated={handleWebSocketMarkerCreated}
          onMarkerUpdated={handleWebSocketMarkerUpdated}
          onMarkerDeleted={handleWebSocketMarkerDeleted}
        />
      )}

      {isCreatingRoute && (
        <div className="absolute bottom-20 left-4 right-4 z-40 space-y-2">
          <div className="bg-card rounded-lg shadow-lg p-3 border border-border">
            <p className="text-sm font-medium mb-2 text-card-foreground">
              {t('route.creating', { count: routePoints.length })}
            </p>
            <div className="flex gap-2">
              <button
                onClick={cancelRouteCreation}
                className="flex-1 px-4 py-2 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/80 transition-colors"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={removeLastRoutePoint}
                disabled={routePoints.length === 0}
                className={`px-4 py-2 rounded-lg transition-colors ${
                  routePoints.length > 0
                    ? "bg-orange-600 text-white hover:bg-orange-700"
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
              >
                {t('route.delete_button')}
              </button>
              <button
                onClick={saveRoute}
                disabled={routePoints.length < 2}
                className={`flex-1 px-4 py-2 rounded-lg transition-colors ${
                  routePoints.length >= 2
                    ? "bg-blue-600 text-white hover:bg-blue-700"
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
              >
                {t('common.save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {viewingRoute && (
        <div className="absolute top-20 left-4 right-4 z-40">
          <div className="bg-card rounded-lg shadow-lg p-3 border border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: viewingRoute.color || '#3b82f6' }}
                />
                <p className="text-sm font-medium text-card-foreground">
                  Маршрут: {viewingRoute.name}
                </p>
              </div>
              <button
                onClick={stopViewingRoute}
                className="px-3 py-1 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/80 transition-colors text-sm"
              >
                ✕ Закрыть
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomNavigation
        activeTab={activeTab}
        onTabChange={handleTabChange}
        isAuthenticated={isAuthenticated}
      />

      {showLocationSelector && (
        <LocationSelector
          initialLocation={userLocation}
          onLocationSave={saveLocation}
          onClose={() => setShowLocationSelector(false)}
        />
      )}

      {showMarkerPanel && selectedMarker && (
        <MarkerPanel
          marker={selectedMarker}
          onClose={() => setShowMarkerPanel(false)}
          onReport={() => reportMarker(selectedMarker.id)}
          canReport={isAuthenticated}
        />
      )}

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onAuthSuccess={() => {
            setShowAuthModal(false);
            checkAuthStatus();
            toast.success("Вы успешно авторизованы!");
          }}
        />
      )}

      {showRoutePanel && (
        <RoutePanel
          onClose={() => setShowRoutePanel(false)}
          userLocation={userLocation}
          onStartCreatingRoute={startRouteCreation}
          isCreatingRoute={isCreatingRoute}
          routePoints={routePoints}
          onSaveRoute={finalSaveRoute}
          onViewRoute={viewRoute}
        />
      )}

      {showSettingsPanel && (
        <SettingsPanel
          onClose={() => setShowSettingsPanel(false)}
          isAuthenticated={isAuthenticated}
        />
      )}

      <Toaster />
    </div>
  );
}
