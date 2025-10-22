"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import maplibregl from "maplibre-gl";
import { MarkerData, UserLocation, RoutePoint, SavedRoute } from '../app/page';
import "maplibre-gl/dist/maplibre-gl.css";
import { toast } from "sonner";
import { MarkerFormModal } from './MarkerFormModal';
import { MarkerInfoModal } from './MarkerInfoModal';
import { useMapSettings } from '../lib/map-settings-context';
import { useNotifications } from '../lib/notification-context';
import { useI18n } from '../lib/i18n-context';
import { useMarkerColors } from '../lib/marker-colors-context';
import { calculateDpsOpacity, generateOpacityGradient } from '../lib/marker-utils';
import { useGamification } from '../lib/gamification-context';
import { useWebSocket } from '../hooks/useWebSocket';

interface MapComponentProps {
  userLocation: UserLocation;
  markers: MarkerData[];
  onMarkerClick: (marker: MarkerData) => void;
  onMapClick?: (marker: Omit<MarkerData, "id" | "timestamp" | "reports">) => void;
  isAuthenticated: boolean;
  onAuthRequired: () => void;
  isCreatingRoute?: boolean;
  routePoints?: RoutePoint[];
  onRoutePointAdd?: (point: RoutePoint) => void;
  viewingRoute?: SavedRoute | null;
  onMarkerCreated?: (marker: MarkerData) => void;
  onMarkerUpdated?: (marker: MarkerData) => void;
  onMarkerDeleted?: (markerId: string) => void;
}

// Improved OSRM function with better error handling and request management
async function getRouteFromOSRM(
  points: RoutePoint[],
  abortSignal?: AbortSignal
): Promise<{ success: boolean; coordinates?: number[][]; error?: string }> {
  if (points.length < 2) {
    return { success: false, error: "Need at least 2 points" };
  }

  try {
    // Формируем координаты для OSRM (lng,lat формат)
    const coordinates = points.map((p) => `${p.lng},${p.lat}`).join(";");
    const url = `https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson`;

    console.log("🛣️ Fetching route from OSRM for", points.length, "points");

    const response = await fetch(url, {
      signal: abortSignal,
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (
      data.routes &&
      data.routes[0] &&
      data.routes[0].geometry &&
      data.routes[0].geometry.coordinates
    ) {
      console.log(
        "✅ OSRM route fetched successfully, coordinates:",
        data.routes[0].geometry.coordinates.length
      );
      return {
        success: true,
        coordinates: data.routes[0].geometry.coordinates,
      };
    } else {
      console.warn("❌ OSRM response invalid:", data);
      return { success: false, error: "Invalid response from OSRM" };
    }
  } catch (error: unknown) {
    if (error instanceof Error && error.name === "AbortError") {
      console.log("🚫 OSRM request aborted");
      return { success: false, error: "Request aborted" };
    }
    console.error("❌ Error fetching route from OSRM:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return { success: false, error: errorMessage };
  }
}

export default function MapComponent({
  userLocation,
  markers = [],
  onMapClick,
  onMarkerClick,
  isAuthenticated,
  onAuthRequired,
  isCreatingRoute = false,
  routePoints = [],
  onRoutePointAdd,
  viewingRoute = null,
  onMarkerCreated,
  onMarkerUpdated,
  onMarkerDeleted,
}: MapComponentProps) {
  const { getMapStyleUrl, mapStyle } = useMapSettings();
  const { checkForRouteChanges, user } = useNotifications();
  const { t } = useI18n();
  const { getMarkerColor } = useMarkerColors();
  const { addXP, updateQuestProgress } = useGamification();
  const [selectedMarker, setSelectedMarker] = useState<MarkerData | null>(null);
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<{ [key: string]: maplibregl.Marker }>({});
  const routeMarkersRef = useRef<maplibregl.Marker[]>([]);
  const viewRouteMarkersRef = useRef<maplibregl.Marker[]>([]);
  const [showAddMarker, setShowAddMarker] = useState(false);
  const [clickPosition, setClickPosition] = useState<{ lat: number; lng: number } | null>(null);
  const temporaryMarkerRef = useRef<maplibregl.Marker | null>(null);
  const modalTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const routeAbortControllerRef = useRef<AbortController | null>(null);
  const viewingRouteAbortControllerRef = useRef<AbortController | null>(null);
  const isInitialViewingRouteLoad = useRef(false);
  const geolocateControlRef = useRef<maplibregl.GeolocateControl | null>(null);
  const attributionCollapseTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const attributionContainerRef = useRef<HTMLDivElement | null>(null);

  // WebSocket статистика
  const [wsStats, setWsStats] = useState<{ activeUsers?: number }>({});

  // WebSocket подключение
  const {
    isConnected,
    connectionError,
    emitMarkerCreate,
    emitMarkerUpdate,
    emitMarkerDelete,
    emitMarkerConfirm,
    requestStats
  } = useWebSocket({
    userId: user?.userId?.toString(),
    userName: user?.username || user?.firstName,
    city: userLocation?.city,
    onMarkerCreated: (marker) => {
      console.log('🆕 Новая метка через WebSocket:', marker);
      onMarkerCreated?.(marker);
      toast.success(t('marker.new_marker_added'));
    },
    onMarkerUpdated: (data) => {
      console.log('✏️ Обновление метки через WebSocket:', data);
      onMarkerUpdated?.(data);
    },
    onMarkerDeleted: (data) => {
      console.log('🗑️ Удаление метки через WebSocket:', data.id);
      onMarkerDeleted?.(data.id);
      toast.info(t('marker.marker_deleted'));
    },
    onMarkerConfirmation: (data) => {
      console.log('✅ Подтверждение метки через WebSocket:', data);
      // Обновляем надежность метки
      if (data.markerId && data.reliabilityScore !== undefined) {
        const updatedMarker = markers.find(m => m.id === data.markerId);
        if (updatedMarker) {
          onMarkerUpdated?.({
            ...updatedMarker,
            reliability: data.reliabilityScore,
            confirmations: data.confirmations,
            cancellations: data.cancellations
          });
        }
      }
    },
    onStatsUpdate: (stats) => {
      console.log('📊 Обновление статистики:', stats);
      setWsStats(stats);
    },
    onNotification: (notification) => {
      console.log('🔔 Уведомление через WebSocket:', notification);
      toast.info(notification.message);
    },
    onError: (error) => {
      console.error('❌ WebSocket ошибка:', error);
      toast.error('Ошибка подключения к серверу');
    }
  });

  // Запрашиваем статистику при подключении
  useEffect(() => {
    if (isConnected) {
      requestStats();
      // Запрашиваем статистику каждые 30 секунд
      const interval = setInterval(requestStats, 30000);
      return () => clearInterval(interval);
    }
  }, [isConnected, requestStats]);

  // Refs for stable state access in event handlers
  const isCreatingRouteRef = useRef(isCreatingRoute);
  const onRoutePointAddRef = useRef(onRoutePointAdd);
  const isAuthenticatedRef = useRef(isAuthenticated);
  const onAuthRequiredRef = useRef(onAuthRequired);

  // Update refs when props change
  useEffect(() => {
    isCreatingRouteRef.current = isCreatingRoute;
    onRoutePointAddRef.current = onRoutePointAdd;
    isAuthenticatedRef.current = isAuthenticated;
    onAuthRequiredRef.current = onAuthRequired;
  }, [isCreatingRoute, onRoutePointAdd, isAuthenticated, onAuthRequired]);

  // Disable geolocation during route creation
  useEffect(() => {
    if (!geolocateControlRef.current || !map.current) return;

    const control = geolocateControlRef.current;
    const controlAny = control as any;

    if (isCreatingRoute) {
      // Completely disable geolocation during route creation
      console.log("🚫 Disabling geolocation during route creation");

      // Stop active tracking
      if (controlAny._watchState === 'ACTIVE_LOCK' || controlAny._watchState === 'ACTIVE_ERROR') {
        controlAny._watchState = 'BACKGROUND';

        // Clear geolocation watchers
        if (controlAny._geolocationWatchID !== undefined) {
          navigator.geolocation.clearWatch(controlAny._geolocationWatchID);
          controlAny._geolocationWatchID = undefined;
        }

        // Disable button completely
        if (controlAny._geolocateButton) {
          controlAny._geolocateButton.disabled = true;
          controlAny._geolocateButton.style.opacity = '0.5';
          controlAny._geolocateButton.style.cursor = 'not-allowed';
        }
      }

      // Override trigger method
      const originalTrigger = control.trigger.bind(control);
      control.trigger = () => {
        toast.info(t('map.geolocation_disabled_route_creation'));
        return false;
      };

      // Block internal watch position if it exists
      const originalWatchPosition = controlAny._watchPosition;
      if (originalWatchPosition) {
        controlAny._watchPosition = () => {
          console.log("🚫 Blocking watchPosition during route creation");
          return;
        };
      }

      // Override all map movement methods during route creation
      const originalSetCenter = map.current.setCenter.bind(map.current);
      const originalFlyTo = map.current.flyTo.bind(map.current);
      const originalEaseTo = map.current.easeTo.bind(map.current);
      const originalJumpTo = map.current.jumpTo.bind(map.current);

      map.current.setCenter = () => {
        console.log("🚫 Blocked setCenter during route creation");
        return map.current!;
      };
      map.current.flyTo = () => {
        console.log("🚫 Blocked flyTo during route creation");
        return map.current!;
      };
      map.current.easeTo = () => {
        console.log("🚫 Blocked easeTo during route creation");
        return map.current!;
      };
      map.current.jumpTo = () => {
        console.log("🚫 Blocked jumpTo during route creation");
        return map.current!;
      };

      // Store original methods for restoration
      return () => {
        // Restore all methods when route creation ends
        if (map.current) {
          map.current.setCenter = originalSetCenter;
          map.current.flyTo = originalFlyTo;
          map.current.easeTo = originalEaseTo;
          map.current.jumpTo = originalJumpTo;
        }

        if (control) {
          control.trigger = originalTrigger;
          if (originalWatchPosition) {
            controlAny._watchPosition = originalWatchPosition;
          }
          if (controlAny._geolocateButton) {
            controlAny._geolocateButton.disabled = false;
            controlAny._geolocateButton.style.opacity = '1';
            controlAny._geolocateButton.style.cursor = 'pointer';
          }
        }

        console.log("✅ Geolocation re-enabled after route creation");
      };
    }
  }, [isCreatingRoute]);

  // Function to create temporary marker during placement
  const createTemporaryMarkerElement = useCallback((onButtonClick: () => void) => {
    const markerElement = document.createElement("div");
    markerElement.className = "temporary-marker cursor-pointer";

    // Anchor point теперь устанавливается через maplibregl.Marker

    const timestamp = Date.now();
    markerElement.innerHTML = `
      <div class="relative">
        <!-- Smooth pulse animation for temporary marker -->
        <div class="absolute -inset-1 rounded-full bg-orange-500 animate-pulse opacity-20" style="animation-duration: 4s; bottom: 20px;"></div>
        <div class="absolute -inset-1 rounded-full bg-red-500 animate-pulse opacity-15" style="animation-delay: 1s; animation-duration: 5s; bottom: 20px;"></div>

        <!-- Main temporary marker -->
        <div class="relative w-16 h-16 transform transition-all duration-300 hover:scale-110">
          <svg viewBox="0 0 100 100" class="w-full h-full drop-shadow-xl">
            <defs>
              <linearGradient id="temp-gradient-${timestamp}" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" style="stop-color:#ff6b35;stop-opacity:1" />
                <stop offset="50%" style="stop-color:#f7931e;stop-opacity:1" />
                <stop offset="100%" style="stop-color:#ff4500;stop-opacity:1" />
              </linearGradient>
              <filter id="temp-shadow-${timestamp}">
                <feDropShadow dx="0" dy="4" stdDeviation="4" flood-opacity="0.5"/>
              </filter>
            </defs>

            <!-- Pin shape with bright colors -->
            <path d="M50 15 C65 15 75 25 75 40 C75 55 50 85 50 85 C50 85 25 55 25 40 C25 25 35 15 50 15 Z"
                  fill="url(#temp-gradient-${timestamp})"
                  stroke="#ff4500"
                  stroke-width="3"
                  filter="url(#temp-shadow-${timestamp})"/>

            <!-- Bright white inner circle -->
            <circle cx="50" cy="40" r="15" fill="#ffffff" opacity="0.95"/>

            <!-- Animated question mark -->
            <text x="50" y="48" font-family="Arial Black" font-size="18" font-weight="bold"
                  text-anchor="middle" fill="#ff4500">?</text>

            <!-- Bright border ring -->
            <circle cx="50" cy="40" r="15" fill="none" stroke="#ffcc00" stroke-width="2" opacity="0.8"/>
          </svg>
        </div>

        <!-- Action button -->
        <div class="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 z-40">
          <button id="temp-marker-btn-${timestamp}" class="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-sm font-medium rounded-lg shadow-lg transition-colors duration-200 whitespace-nowrap">
            🎯 ${t('marker.modal.select_marker_type')}
          </button>
        </div>
      </div>
    `;

    // Add click handler for the button
    setTimeout(() => {
      const button = markerElement.querySelector(`#temp-marker-btn-${timestamp}`);
      if (button) {
        button.addEventListener('click', (e) => {
          e.stopPropagation();
          onButtonClick();
        });
      }
    }, 100);

    return markerElement;
  }, [t]);

  // Custom marker creation with visually appealing designs
  const createMarkerElement = useCallback((marker: MarkerData) => {
    const markerElement = document.createElement("div");
    markerElement.className = "marker cursor-pointer";

    // Add click handler for all markers
    markerElement.addEventListener('click', (e) => {
      e.stopPropagation();
      setSelectedMarker(marker);
    });

    if (marker.type === 'dps') {
      // Create different DPS markers based on subtype
      const timestamp = Date.now();
      const subtype = marker.subtype || 'post';
      const markerColor = getMarkerColor('dps', subtype);

      // Calculate opacity gradient based on marker age, confirmations and cancellations
      const confirmationCount = marker.confirmations?.length || 0;
      const cancellationCount = marker.cancellations?.length || 0;
      const opacityParams = calculateDpsOpacity(marker.timestamp, confirmationCount, cancellationCount);
      const opacityGradientDef = generateOpacityGradient(`opacity-${timestamp}`, opacityParams);

      switch (subtype) {
        case 'post':
          // Стационарный пост ДПС - щит с флагом России
          const darkerPostColor = markerColor + (markerColor.endsWith('88') ? '' : '88');
          markerElement.innerHTML = `
            <div class="relative cursor-pointer group">
              <div class="relative w-16 h-16 transform transition-all duration-300 hover:scale-110">
                <svg viewBox="0 0 100 100" class="w-full h-full drop-shadow-lg">
                  <defs>
                    <!-- Градиент прозрачности сверху вниз -->
                    ${opacityGradientDef}
                    <linearGradient id="shield-gradient-${timestamp}" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" style="stop-color:${markerColor};stop-opacity:1" />
                      <stop offset="100%" style="stop-color:${darkerPostColor};stop-opacity:1" />
                    </linearGradient>
                    <filter id="shield-shadow-${timestamp}">
                      <feDropShadow dx="0" dy="3" stdDeviation="3" flood-opacity="0.4"/>
                    </filter>
                  </defs>

                  <!-- Police shield с градиентной прозрачностью -->
                  <g opacity="url(#opacity-${timestamp})">
                    <path d="M50 10 L75 20 L75 55 Q75 70 50 85 Q25 70 25 55 L25 20 Z"
                          fill="url(#shield-gradient-${timestamp})"
                          stroke="${darkerPostColor}"
                          stroke-width="2"
                          filter="url(#shield-shadow-${timestamp})"/>

                    <!-- Russian flag stripes -->
                    <rect x="30" y="25" width="40" height="6" fill="#ffffff"/>
                    <rect x="30" y="32" width="40" height="6" fill="#0052CC"/>
                    <rect x="30" y="39" width="40" height="6" fill="#CC0000"/>

                    <!-- Badge text -->
                    <text x="50" y="58" font-family="Arial Black" font-size="12" font-weight="bold"
                          text-anchor="middle" fill="#ffffff">${t('marker.label.dps')}</text>
                    <text x="50" y="70" font-family="Arial" font-size="8" font-weight="bold"
                          text-anchor="middle" fill="#ffffff">${t('marker.label.post')}</text>
                  </g>
                </svg>
              </div>
              <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
                ${t('marker.tooltip.post')}
              </div>
            </div>
          `;
          break;

        case 'patrol':
          // Мобильный патруль - щит без мигания, с градиентной прозрачностью
          const darkerPatrolColor = markerColor + (markerColor.endsWith('88') ? '' : '88');
          markerElement.innerHTML = `
            <div class="relative cursor-pointer group">
              <div class="relative w-16 h-16 transform transition-all duration-300 hover:scale-110">
                <svg viewBox="0 0 100 100" class="w-full h-full drop-shadow-lg">
                  <defs>
                    <!-- Градиент прозрачности сверху вниз -->
                    ${opacityGradientDef}
                    <linearGradient id="patrol-shield-gradient-${timestamp}" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" style="stop-color:${markerColor};stop-opacity:1" />
                      <stop offset="100%" style="stop-color:${darkerPatrolColor};stop-opacity:1" />
                    </linearGradient>
                    <filter id="patrol-shield-shadow-${timestamp}">
                      <feDropShadow dx="0" dy="3" stdDeviation="3" flood-opacity="0.4"/>
                    </filter>
                  </defs>

                  <!-- Police shield с градиентной прозрачностью -->
                  <g opacity="url(#opacity-${timestamp})">
                    <path d="M50 10 L75 20 L75 55 Q75 70 50 85 Q25 70 25 55 L25 20 Z"
                          fill="url(#patrol-shield-gradient-${timestamp})"
                          stroke="${darkerPatrolColor}"
                          stroke-width="2"
                          filter="url(#patrol-shield-shadow-${timestamp})"/>

                    <!-- Russian flag stripes with red tint -->
                    <rect x="30" y="25" width="40" height="6" fill="#ffffff" opacity="0.9"/>
                    <rect x="30" y="32" width="40" height="6" fill="#cc0000"/>
                    <rect x="30" y="39" width="40" height="6" fill="#CC0000"/>

                    <!-- Badge text -->
                    <text x="50" y="58" font-family="Arial Black" font-size="12" font-weight="bold"
                          text-anchor="middle" fill="#ffffff">${t('marker.label.dps')}</text>
                    <text x="50" y="70" font-family="Arial" font-size="8" font-weight="bold"
                          text-anchor="middle" fill="#ffcccc">${t('marker.label.patrol')}</text>
                  </g>
                </svg>
              </div>
              <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
                ${t('marker.tooltip.patrol')}
              </div>
            </div>
          `;
          break;

        case 'camera':
          // Камера видеофиксации - без мигания
          markerElement.innerHTML = `
            <div class="relative cursor-pointer group">
              <div class="relative w-14 h-14 transform transition-all duration-300 hover:scale-110" style="opacity: ${opacityParams.baseOpacity};">
                <svg viewBox="0 0 100 100" class="w-full h-full drop-shadow-lg">
                  <defs>
                    <!-- Градиент прозрачности сверху вниз -->
                    ${opacityGradientDef}
                    <filter id="camera-shadow-${timestamp}">
                      <feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity="0.3"/>
                    </filter>
                  </defs>

                  <g opacity="url(#opacity-${timestamp})">
                    <!-- Camera pole -->
                    <rect x="47" y="60" width="6" height="35" fill="#6b7280" filter="url(#camera-shadow-${timestamp})"/>

                    <!-- Camera housing -->
                    <rect x="25" y="25" width="50" height="30" rx="5" fill="#2d3748" filter="url(#camera-shadow-${timestamp})"/>

                    <!-- Camera lens -->
                    <circle cx="50" cy="40" r="12" fill="#1a202c"/>
                    <circle cx="50" cy="40" r="8" fill="#4a5568"/>
                    <circle cx="50" cy="40" r="4" fill="#000000"/>

                    <!-- Flash ring -->
                    <circle cx="50" cy="40" r="10" fill="none" stroke="#fbbf24" stroke-width="1" opacity="0.8"/>

                    <!-- Warning indicator -->
                    <rect x="65" y="30" width="8" height="8" rx="1" fill="#ef4444"/>

                    <!-- Speed limit symbol -->
                    <text x="50" y="75" font-family="Arial Black" font-size="8" font-weight="bold"
                          text-anchor="middle" fill="#dc2626">${t('marker.label.photo')}</text>
                  </g>
                </svg>
              </div>
              <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
                ${t('marker.tooltip.camera')}
              </div>
            </div>
          `;
          break;

        case 'radar':
          // Радарная установка - без мигания
          markerElement.innerHTML = `
            <div class="relative cursor-pointer group">
              <div class="relative w-14 h-14 transform transition-all duration-300 hover:scale-110" style="opacity: ${opacityParams.baseOpacity};">
                <svg viewBox="0 0 100 100" class="w-full h-full drop-shadow-lg">
                  <defs>
                    <!-- Градиент прозрачности сверху вниз -->
                    ${opacityGradientDef}
                    <filter id="radar-shadow-${timestamp}">
                      <feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity="0.3"/>
                    </filter>
                  </defs>

                  <g opacity="url(#opacity-${timestamp})">
                    <!-- Radar base -->
                    <rect x="40" y="70" width="20" height="25" rx="2" fill="#4a5568" filter="url(#radar-shadow-${timestamp})"/>

                    <!-- Radar dish -->
                    <ellipse cx="50" cy="45" rx="25" ry="20" fill="#6b7280" filter="url(#radar-shadow-${timestamp})"/>
                    <ellipse cx="50" cy="45" rx="20" ry="15" fill="#9ca3af"/>
                    <ellipse cx="50" cy="45" rx="15" ry="12" fill="#d1d5db"/>

                    <!-- Radar waves - статичные -->
                    <path d="M50 45 Q30 35 20 25" fill="none" stroke="#fbbf24" stroke-width="2" opacity="0.5"/>
                    <path d="M50 45 Q40 30 35 20" fill="none" stroke="#fbbf24" stroke-width="2" opacity="0.6"/>
                    <path d="M50 45 Q60 30 65 20" fill="none" stroke="#fbbf24" stroke-width="2" opacity="0.6"/>
                    <path d="M50 45 Q70 35 80 25" fill="none" stroke="#fbbf24" stroke-width="2" opacity="0.5"/>

                    <!-- Speed indicator -->
                    <text x="50" y="85" font-family="Arial Black" font-size="8" font-weight="bold"
                          text-anchor="middle" fill="#dc2626">${t('marker.label.radar')}</text>
                  </g>
                </svg>
              </div>
              <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
                ${t('marker.tooltip.radar')}
              </div>
            </div>
          `;
          break;

        case 'checkpoint':
          // Блокпост/проверка - без мигания
          markerElement.innerHTML = `
            <div class="relative cursor-pointer group">
              <div class="relative w-16 h-14 transform transition-all duration-300 hover:scale-110" style="opacity: ${opacityParams.baseOpacity};">
                <svg viewBox="0 0 100 90" class="w-full h-full drop-shadow-lg">
                  <defs>
                    <!-- Градиент прозрачности сверху вниз -->
                    ${opacityGradientDef}
                    <filter id="checkpoint-shadow-${timestamp}">
                      <feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity="0.3"/>
                    </filter>
                  </defs>

                  <g opacity="url(#opacity-${timestamp})">
                    <!-- Road barrier -->
                    <rect x="10" y="50" width="80" height="8" rx="4" fill="#dc2626" filter="url(#checkpoint-shadow-${timestamp})"/>
                    <rect x="10" y="50" width="15" height="8" fill="#ffffff"/>
                    <rect x="35" y="50" width="15" height="8" fill="#ffffff"/>
                    <rect x="60" y="50" width="15" height="8" fill="#ffffff"/>
                    <rect x="85" y="50" width="5" height="8" fill="#ffffff"/>

                    <!-- Support posts -->
                    <rect x="18" y="58" width="4" height="25" fill="#6b7280"/>
                    <rect x="78" y="58" width="4" height="25" fill="#6b7280"/>

                    <!-- Guard booth -->
                    <rect x="35" y="30" width="30" height="25" rx="2" fill="#1e40af" filter="url(#checkpoint-shadow-${timestamp})"/>
                    <rect x="38" y="33" width="24" height="15" rx="1" fill="#87CEEB" opacity="0.8"/>

                    <!-- Russian flag -->
                    <rect x="40" y="15" width="20" height="12" fill="#ffffff"/>
                    <rect x="40" y="19" width="20" height="4" fill="#0052CC"/>
                    <rect x="40" y="23" width="20" height="4" fill="#CC0000"/>

                    <!-- Warning lights - статичные -->
                    <circle cx="25" cy="45" r="3" fill="#fbbf24"/>
                    <circle cx="75" cy="45" r="3" fill="#dc2626"/>

                    <!-- Text -->
                    <text x="50" y="75" font-family="Arial Black" font-size="7" font-weight="bold"
                          text-anchor="middle" fill="#1e40af">${t('marker.label.checkpoint')}</text>
                  </g>
                </svg>
              </div>
              <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
                ${t('marker.tooltip.checkpoint')}
              </div>
            </div>
          `;
          break;

        default:
          // Default DPS marker - без мигания, с градиентной прозрачностью
          markerElement.innerHTML = `
            <div class="relative cursor-pointer group">
              <div class="relative w-14 h-14 transform transition-all duration-300 hover:scale-110" style="opacity: ${opacityParams.baseOpacity};">
                <svg viewBox="0 0 100 100" class="w-full h-full drop-shadow-lg">
                  <defs>
                    <!-- Градиент прозрачности сверху вниз -->
                    ${opacityGradientDef}
                    <linearGradient id="badge-gradient-${timestamp}" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" style="stop-color:#1e40af;stop-opacity:1" />
                      <stop offset="100%" style="stop-color:#1e3a8a;stop-opacity:1" />
                    </linearGradient>
                  </defs>
                  <g opacity="url(#opacity-${timestamp})">
                    <circle cx="50" cy="50" r="40" fill="url(#badge-gradient-${timestamp})" stroke="#1e3a8a" stroke-width="2"/>
                    <circle cx="50" cy="50" r="30" fill="#ffffff" opacity="0.95"/>
                    <text x="50" y="55" font-family="Arial Black" font-size="14" font-weight="bold"
                          text-anchor="middle" fill="#1e40af">${t('marker.label.dps')}</text>
                  </g>
                </svg>
              </div>
              <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
                ${t('marker.tooltip.dps')}
              </div>
            </div>
          `;
      }
    } else if (marker.type === 'accident') {
      // ДТП/Авария - pin с острым концом
      const timestamp = Date.now();
      const accidentColor = getMarkerColor('accident');
      const darkerAccidentColor = accidentColor + (accidentColor.endsWith('88') ? '' : '88');
      markerElement.innerHTML = `
        <div class="relative cursor-pointer group">
          <!-- Main accident pin with sharp pointed tip -->
          <div class="relative w-16 h-16 transform transition-all duration-300 hover:scale-110">
            <svg viewBox="0 0 100 120" class="w-full h-full drop-shadow-xl">
              <defs>
                <linearGradient id="accident-gradient-${timestamp}" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style="stop-color:#fbbf24;stop-opacity:1" />
                  <stop offset="30%" style="stop-color:${accidentColor};stop-opacity:1" />
                  <stop offset="70%" style="stop-color:${darkerAccidentColor};stop-opacity:1" />
                  <stop offset="100%" style="stop-color:#b91c1c;stop-opacity:1" />
                </linearGradient>
                <filter id="accident-shadow-${timestamp}">
                  <feDropShadow dx="0" dy="4" stdDeviation="5" flood-opacity="0.5"/>
                </filter>
                <filter id="accident-glow-${timestamp}">
                  <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>

              <!-- Pin shape with sharp pointed tip -->
              <path d="M50 10 C70 10 85 25 85 45 C85 65 50 110 50 110 C50 110 15 65 15 45 C15 25 30 10 50 10 Z"
                    fill="url(#accident-gradient-${timestamp})"
                    stroke="#991b1b"
                    stroke-width="3"
                    filter="url(#accident-shadow-${timestamp})"/>

              <!-- White inner circle -->
              <circle cx="50" cy="45" r="22" fill="#ffffff" opacity="0.95"/>

              <!-- Warning triangle inside -->
              <g transform="translate(50, 45)">
                <!-- Outer red triangle -->
                <path d="M0 -14 L12 10 L-12 10 Z"
                      fill="#dc2626"
                      stroke="#991b1b"
                      stroke-width="1.5"
                      filter="url(#accident-glow-${timestamp})"/>

                <!-- Inner yellow triangle -->
                <path d="M0 -11 L9 7 L-9 7 Z"
                      fill="#fbbf24"/>

                <!-- Exclamation mark -->
                <g>
                  <rect x="-1.5" y="-5" width="3" height="8" rx="1.5" fill="#991b1b"/>
                  <circle cx="0" cy="6" r="1.5" fill="#991b1b"/>
                </g>
              </g>

              <!-- Sharp tip highlight -->
              <circle cx="50" cy="110" r="2" fill="#991b1b" opacity="0.9"/>

              <!-- Bright border ring for visibility -->
              <circle cx="50" cy="45" r="22" fill="none" stroke="#fbbf24" stroke-width="2" opacity="0.7"/>

              <!-- Small car crash icon at bottom of circle -->
              <g transform="translate(50, 65)" opacity="0.6">
                <!-- Left car -->
                <rect x="-10" y="-2" width="7" height="3" rx="0.5" fill="#6b7280"/>
                <!-- Right car -->
                <rect x="3" y="-2" width="7" height="3" rx="0.5" fill="#6b7280"/>
                <!-- Impact lines -->
                <path d="M-3 0 L-1 -2 M-3 0 L-1 2" stroke="#dc2626" stroke-width="1"/>
                <path d="M3 0 L1 -2 M3 0 L1 2" stroke="#dc2626" stroke-width="1"/>
              </g>
            </svg>
          </div>

          <!-- Tooltip -->
          <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
            ${t('marker.tooltip.accident')}
          </div>
        </div>
      `;
    } else if (marker.type === 'sos') {
      // SOS маркер с острым концом для помощи на дороге (БЕЗ МИГАНИЯ)
      const timestamp = Date.now();
      const sosColor = '#dc2626'; // Красный цвет для SOS
      const darkerSosColor = '#991b1b';
      markerElement.innerHTML = `
        <div class="relative cursor-pointer group">
          <!-- Основной SOS маркер с острым концом -->
          <div class="relative w-16 h-16 transform transition-all duration-300 hover:scale-110">
            <svg viewBox="0 0 100 120" class="w-full h-full drop-shadow-xl">
              <defs>
                <linearGradient id="sos-gradient-${timestamp}" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style="stop-color:#ef4444;stop-opacity:1" />
                  <stop offset="30%" style="stop-color:${sosColor};stop-opacity:1" />
                  <stop offset="70%" style="stop-color:${darkerSosColor};stop-opacity:1" />
                  <stop offset="100%" style="stop-color:#7f1d1d;stop-opacity:1" />
                </linearGradient>
                <filter id="sos-shadow-${timestamp}">
                  <feDropShadow dx="0" dy="4" stdDeviation="4" flood-opacity="0.5"/>
                </filter>
                <filter id="sos-glow-${timestamp}">
                  <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>

              <!-- Острый конец внизу - характерная особенность SOS -->
              <path d="M50 10 C70 10 85 25 85 45 C85 65 50 110 50 110 C50 110 15 65 15 45 C15 25 30 10 50 10 Z"
                    fill="url(#sos-gradient-${timestamp})"
                    stroke="${darkerSosColor}"
                    stroke-width="2.5"
                    filter="url(#sos-shadow-${timestamp})"/>

              <!-- Белый круг фона для текста -->
              <circle cx="50" cy="45" r="25" fill="#ffffff" opacity="0.95"/>

              <!-- Красный внутренний круг -->
              <circle cx="50" cy="45" r="20" fill="${sosColor}"/>

              <!-- SOS текст -->
              <text x="50" y="52" font-family="Arial Black" font-size="18" font-weight="900"
                    text-anchor="middle" fill="#ffffff" letter-spacing="1">
                SOS
              </text>

              <!-- Мигающая точка на острие -->
              <circle cx="50" cy="110" r="2" fill="#ffffff">
                <animate attributeName="opacity" values="1;0.3;1" dur="0.8s" repeatCount="indefinite"/>
              </circle>

              <!-- Внешнее свечение для видимости -->
              <circle cx="50" cy="45" r="25" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.7" filter="url(#sos-glow-${timestamp})"/>

              <!-- Дополнительные акценты для экстренности -->
              <g transform="translate(50, 45)">
                <!-- Верхняя точка -->
                <circle cx="0" cy="-30" r="2" fill="#ffffff" opacity="0.8">
                  <animate attributeName="r" values="2;3;2" dur="1s" repeatCount="indefinite"/>
                </circle>
                <!-- Боковые точки -->
                <circle cx="-30" cy="0" r="2" fill="#ffffff" opacity="0.8">
                  <animate attributeName="r" values="2;3;2" dur="1s" repeatCount="indefinite" begin="0.3s"/>
                </circle>
                <circle cx="30" cy="0" r="2" fill="#ffffff" opacity="0.8">
                  <animate attributeName="r" values="2;3;2" dur="1s" repeatCount="indefinite" begin="0.6s"/>
                </circle>
              </g>
            </svg>
          </div>

          <!-- Подсказка -->
          <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
            ${t('marker.tooltip.sos')}
          </div>
        </div>
      `;
    } else if (marker.type === 'beer_store') {
      // Магазин пива - pin с острым концом и динамической прозрачностью
      const timestamp = Date.now();
      const beerColor = getMarkerColor('beer_store');
      const darkerBeerColor = '#f59e0b'; // amber-500

      // Вычисляем прозрачность на основе подтверждений/отмен
      const confirmations = marker.confirmations?.length || 0;
      const cancellations = marker.cancellations?.length || 0;

      // Прозрачность: если отмен больше подтверждений, метка становится прозрачнее
      let opacity = 1.0;
      if (cancellations > confirmations) {
        const diff = cancellations - confirmations;
        opacity = Math.max(0.3, 1.0 - (diff * 0.15)); // Уменьшаем на 15% за каждую лишнюю отмену
      }

      markerElement.innerHTML = `
        <div class="relative cursor-pointer group" style="opacity: ${opacity};">
          <!-- Маркер магазина пива с острым концом -->
          <div class="relative w-16 h-16 transform transition-all duration-300 hover:scale-110">
            <svg viewBox="0 0 100 120" class="w-full h-full drop-shadow-xl">
              <defs>
                <linearGradient id="beer-gradient-${timestamp}" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style="stop-color:#fef3c7;stop-opacity:1" />
                  <stop offset="30%" style="stop-color:${beerColor};stop-opacity:1" />
                  <stop offset="70%" style="stop-color:${darkerBeerColor};stop-opacity:1" />
                  <stop offset="100%" style="stop-color:#d97706;stop-opacity:1" />
                </linearGradient>
                <filter id="beer-shadow-${timestamp}">
                  <feDropShadow dx="0" dy="4" stdDeviation="5" flood-opacity="0.4"/>
                </filter>
              </defs>

              <!-- Острый pin -->
              <path d="M50 10 C70 10 85 25 85 45 C85 65 50 110 50 110 C50 110 15 65 15 45 C15 25 30 10 50 10 Z"
                    fill="url(#beer-gradient-${timestamp})"
                    stroke="${darkerBeerColor}"
                    stroke-width="3"
                    filter="url(#beer-shadow-${timestamp})"/>

              <!-- Белый внутренний круг -->
              <circle cx="50" cy="45" r="22" fill="#ffffff" opacity="0.95"/>

              <!-- Иконка пивной кружки -->
              <g transform="translate(50, 45)">
                <!-- Кружка -->
                <rect x="-10" y="-10" width="20" height="18" rx="2" fill="${darkerBeerColor}" opacity="0.9"/>

                <!-- Пена -->
                <ellipse cx="0" cy="-10" rx="11" ry="4" fill="#ffffff" opacity="0.95"/>
                <circle cx="-6" cy="-12" r="3" fill="#ffffff" opacity="0.9"/>
                <circle cx="0" cy="-14" r="3.5" fill="#ffffff" opacity="0.9"/>
                <circle cx="6" cy="-12" r="3" fill="#ffffff" opacity="0.9"/>

                <!-- Ручка -->
                <path d="M10 -5 Q15 -5 15 0 Q15 5 10 5"
                      fill="none"
                      stroke="${darkerBeerColor}"
                      stroke-width="2.5"/>

                <!-- Пузырьки в кружке -->
                <circle cx="-3" cy="0" r="1.5" fill="#fef3c7" opacity="0.6">
                  <animate attributeName="cy" values="0;-8;0" dur="2s" repeatCount="indefinite"/>
                  <animate attributeName="opacity" values="0.6;0;0.6" dur="2s" repeatCount="indefinite"/>
                </circle>
                <circle cx="3" cy="3" r="1.5" fill="#fef3c7" opacity="0.6">
                  <animate attributeName="cy" values="3;-5;3" dur="2.5s" repeatCount="indefinite"/>
                  <animate attributeName="opacity" values="0.6;0;0.6" dur="2.5s" repeatCount="indefinite"/>
                </circle>
              </g>

              <!-- Рабочие часы текст -->
              <text x="50" y="70" font-family="Arial Black" font-size="9" font-weight="bold"
                    text-anchor="middle" fill="${darkerBeerColor}">${
                marker.workingHours === 'until_01' ? 'до 1:00' :
                marker.workingHours === 'until_02' ? 'до 2:00' :
                marker.workingHours === 'until_03' ? 'до 3:00' :
                marker.workingHours === 'until_04' ? 'до 4:00' :
                marker.workingHours === 'until_05' ? 'до 5:00' :
                '24/7'
              }</text>

              <!-- Острый кончик -->
              <circle cx="50" cy="110" r="2" fill="${darkerBeerColor}" opacity="0.9"/>

              <!-- Рамка -->
              <circle cx="50" cy="45" r="22" fill="none" stroke="#fbbf24" stroke-width="2" opacity="0.7"/>
            </svg>
          </div>

          <!-- Подсказка со статистикой -->
          <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20 shadow-lg">
            <div class="font-bold mb-1 flex items-center gap-1">
              🍺 ${t('marker.tooltip.beer_store')}
            </div>
            <div class="text-amber-300 flex items-center gap-1">
              🕐 ${
                marker.workingHours === 'until_01' ? t('beer.hours.until_01') :
                marker.workingHours === 'until_02' ? t('beer.hours.until_02') :
                marker.workingHours === 'until_03' ? t('beer.hours.until_03') :
                marker.workingHours === 'until_04' ? t('beer.hours.until_04') :
                marker.workingHours === 'until_05' ? t('beer.hours.until_05') :
                t('beer.hours.24/7')
              }
            </div>
            <div class="border-t border-gray-600 mt-1 pt-1">
              <div class="text-green-400">✓ ${confirmations} ${t('common.confirm').toLowerCase()}</div>
              <div class="text-red-400">✗ ${cancellations} ${t('common.cancel').toLowerCase()}</div>
            </div>
            ${opacity < 0.8 ? `<div class="text-yellow-400 mt-1">⚠️ Низкая надежность</div>` : ''}
          </div>
        </div>
      `;
    } else {
      // Create a sharp-pointed pin marker for "other" events
      const timestamp = Date.now();
      const otherColor = getMarkerColor('other');
      const darkerOtherColor = otherColor + (otherColor.endsWith('88') ? '' : '88');
      markerElement.innerHTML = `
        <div class="relative cursor-pointer group">
          <!-- Main pin marker with sharp tip -->
          <div class="relative w-14 h-14 transform transition-all duration-300 hover:scale-110">
            <svg viewBox="0 0 100 100" class="w-full h-full drop-shadow-lg">
              <defs>
                <linearGradient id="other-pin-gradient-${timestamp}" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style="stop-color:${otherColor};stop-opacity:1" />
                  <stop offset="50%" style="stop-color:${darkerOtherColor};stop-opacity:1" />
                  <stop offset="100%" style="stop-color:${otherColor};stop-opacity:1" />
                </linearGradient>
                <filter id="other-pin-shadow-${timestamp}">
                  <feDropShadow dx="0" dy="4" stdDeviation="4" flood-opacity="0.4"/>
                </filter>
                <filter id="other-pin-glow-${timestamp}">
                  <feGaussianBlur stdDeviation="1" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>

              <!-- Sharp pin shape pointing down -->
              <path d="M50 15 C65 15 75 25 75 40 C75 55 50 85 50 85 C50 85 25 55 25 40 C25 25 35 15 50 15 Z"
                    fill="url(#other-pin-gradient-${timestamp})"
                    stroke="${darkerOtherColor}"
                    stroke-width="2"
                    filter="url(#other-pin-shadow-${timestamp})"/>

              <!-- Bright white inner circle -->
              <circle cx="50" cy="40" r="16" fill="#ffffff" opacity="0.95"/>

              <!-- Inner colored circle -->
              <circle cx="50" cy="40" r="12" fill="${otherColor}" opacity="0.8"/>

              <!-- Information icon in center -->
              <g transform="translate(50, 40)">
                <!-- Info symbol -->
                <circle cx="0" cy="-5" r="2.5" fill="#ffffff"/>
                <rect x="-1.5" y="-1" width="3" height="10" rx="1.5" fill="#ffffff"/>
              </g>

              <!-- Sharp tip highlight -->
              <circle cx="50" cy="85" r="1.5" fill="${darkerOtherColor}" opacity="0.8"/>

              <!-- Bright border ring for visibility -->
              <circle cx="50" cy="40" r="16" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.6"/>
              <circle cx="50" cy="40" r="12" fill="none" stroke="${otherColor}" stroke-width="1" opacity="0.8"/>
            </svg>
          </div>

          <!-- Tooltip -->
          <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
            ${t('marker.tooltip.other')}
          </div>
        </div>
      `;
    }

    return markerElement;
  }, [getMarkerColor, t]);

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: getMapStyleUrl(),
      center: [userLocation.lng, userLocation.lat],
      zoom: 13,
      attributionControl: false, // Отключаем стандартную атрибуцию
    });

    // Создаем кастомный элемент атрибуции
    const createCustomAttribution = () => {
      const container = document.createElement('div');
      container.className = 'maplibregl-ctrl maplibregl-ctrl-attrib';
      container.style.cssText = `
        position: absolute;
        bottom: 0;
        right: 0;
        background: white;
        border-radius: 4px;
        margin: 0 10px 10px 0;
        box-shadow: 0 1px 2px rgba(0,0,0,0.1);
        transition: all 0.3s ease-in-out;
        z-index: 1;
        font-size: 12px;
        max-width: 300px;
      `;
      attributionContainerRef.current = container;

      const button = document.createElement('button');
      button.className = 'maplibregl-ctrl-attrib-button';
      button.type = 'button';
      button.setAttribute('aria-label', 'Toggle attribution');
      button.style.cssText = `
        cursor: pointer;
        background: white;
        border: none;
        padding: 6px 8px;
        font-size: 14px;
        line-height: 1;
        display: none;
        border-radius: 4px;
        transition: all 0.2s ease;
      `;
      button.innerHTML = 'ⓘ';

      const textContainer = document.createElement('div');
      textContainer.className = 'maplibregl-ctrl-attrib-inner';
      textContainer.style.cssText = `
        padding: 4px 8px;
        display: block;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      `;
      textContainer.innerHTML = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors | <a href="https://www.maptiler.com/copyright/" target="_blank" rel="noopener">MapLibre</a>';

      container.appendChild(button);
      container.appendChild(textContainer);

      // Функция для сворачивания атрибуции
      const collapseAttribution = () => {
        container.style.width = '28px';
        container.style.height = '28px';
        container.style.borderRadius = '50%';
        container.style.overflow = 'hidden';
        textContainer.style.display = 'none';
        button.style.display = 'block';
        button.style.width = '28px';
        button.style.height = '28px';
        button.style.padding = '0';
        button.style.textAlign = 'center';
        button.style.lineHeight = '28px';
      };

      // Функция для разворачивания атрибуции
      const expandAttribution = () => {
        container.style.width = 'auto';
        container.style.height = 'auto';
        container.style.borderRadius = '4px';
        container.style.overflow = 'visible';
        textContainer.style.display = 'block';
        button.style.display = 'none';
      };

      // Обработчик клика для разворачивания
      button.addEventListener('click', expandAttribution);

      // Автоматическое сворачивание через 3 секунды
      if (attributionCollapseTimeoutRef.current) {
        clearTimeout(attributionCollapseTimeoutRef.current);
      }
      attributionCollapseTimeoutRef.current = setTimeout(() => {
        collapseAttribution();
      }, 3000);

      // Добавляем контейнер в карту
      mapContainer.current?.appendChild(container);

      return container;
    };

    // Создаем кастомную атрибуцию
    createCustomAttribution();

    // Добавляем контролы
    map.current.addControl(new maplibregl.NavigationControl(), "top-right");

    // Добавляем контрол геолокации с дополнительными настройками
    const geolocateControl = new maplibregl.GeolocateControl({
      positionOptions: {
        enableHighAccuracy: true,
        timeout: 6000,
        maximumAge: 60000,
      },
      trackUserLocation: false, // Отключаем автоматическое слежение
      showUserLocation: true,
      showAccuracyCircle: false, // Отключаем круг точности для меньшего визуального шума
    });

    // Сохраняем ссылку на контрол
    geolocateControlRef.current = geolocateControl;

    // Disable geolocation control during route creation to prevent map jumping
    const originalGeolocate = geolocateControl.trigger.bind(geolocateControl);
    geolocateControl.trigger = () => {
      if (isCreatingRoute) {
        toast.info(t('map.geolocation_disabled_route_creation'));
        return false;
      }
      return originalGeolocate();
    };

    // Блокируем события геолокации во время создания маршрута
    geolocateControl.on('geolocate', (e) => {
      if (isCreatingRoute) {
        e.preventDefault?.();
        return false;
      }
    });

    map.current.addControl(geolocateControl, "top-right");

    // Обработчик изменения города
    const handleCityChange = (event: CustomEvent) => {
      if (map.current && event.detail) {
        const { lat, lng, city } = event.detail;
        map.current.flyTo({
          center: [lng, lat],
          zoom: 12,
          duration: 2000
        });
        toast.success(t('map.switched_to_city', { city }));
      }
    };

    // Слушаем событие изменения города
    window.addEventListener('cityChanged', handleCityChange as EventListener);

    // Функция для настройки источников данных и слоев
    const setupMapLayers = () => {
      if (!map.current) return;

      // Слой для создаваемого маршрута
      if (!map.current.getSource("route")) {
        map.current.addSource("route", {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: {
              type: "LineString",
              coordinates: [],
            },
          },
        });
      }

      if (!map.current.getLayer("route")) {
        map.current.addLayer({
          id: "route",
          type: "line",
          source: "route",
          layout: {
            "line-join": "round",
            "line-cap": "round",
          },
          paint: {
            "line-color": "#3b82f6",
            "line-width": 4,
            "line-opacity": 0.75,
          },
        });
      }

      // Слой для просматриваемого маршрута
      if (!map.current.getSource("viewing-route")) {
        map.current.addSource("viewing-route", {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: {
              type: "LineString",
              coordinates: [],
            },
          },
        });
      }

      if (!map.current.getLayer("viewing-route")) {
        map.current.addLayer({
          id: "viewing-route",
          type: "line",
          source: "viewing-route",
          layout: {
            "line-join": "round",
            "line-cap": "round",
          },
          paint: {
            "line-color": "#ef4444",
            "line-width": 5,
            "line-opacity": 0.85,
          },
        });
      }
    };

    // Добавляем обработчики событий
    map.current.on("load", setupMapLayers);
    map.current.on("styledata", setupMapLayers); // Восстанавливаем слои после смены стиля

    // Обработчик клика по карте - использует refs для актуальных значений
    map.current.on("click", (e) => {
      const { lng, lat } = e.lngLat;

      // Если в режиме создания маршрута - используем ref для актуального значения
      if (isCreatingRouteRef.current && onRoutePointAddRef.current) {
        onRoutePointAddRef.current({ lat, lng });
        return;
      }

      // Обычная логика добавления маркеров
      setClickPosition({ lat, lng });
      if (isAuthenticatedRef.current) {
        console.log('✅ Creating temporary marker for authenticated user');
        // Отменяем предыдущий таймер, если он есть
        if (modalTimeoutRef.current) {
          clearTimeout(modalTimeoutRef.current);
          modalTimeoutRef.current = null;
        }

        // Убираем предыдущую временную метку, если она есть
        if (temporaryMarkerRef.current) {
          temporaryMarkerRef.current.remove();
          temporaryMarkerRef.current = null;
        }

        // Функция для показа модального окна
        const showModal = () => {
          if (modalTimeoutRef.current) {
            clearTimeout(modalTimeoutRef.current);
            modalTimeoutRef.current = null;
          }
          setShowAddMarker(true);
        };

        // Создаем временную метку для показа места клика
        const tempMarkerElement = createTemporaryMarkerElement(showModal);
        console.log('📍 Temporary marker element created');
        const tempMarker = new maplibregl.Marker({
          element: tempMarkerElement,
          anchor: 'center',
          offset: [0, -25] // Точное позиционирование кончика метки
        })
          .setLngLat([lng, lat])
          .addTo(map.current!);

        temporaryMarkerRef.current = tempMarker;
        console.log('🎯 Temporary marker added to map at:', lng, lat);

        // Показываем уведомление пользователю
        toast.info("Метка установлена! Нажмите кнопку или подождите 8 сек...", {
          duration: 8000
        });

        // Задержка 8 секунд перед автоматическим показом модального окна
        modalTimeoutRef.current = setTimeout(() => {
          setShowAddMarker(true);
          modalTimeoutRef.current = null;
        }, 8000);
      } else {
        // Показываем информативное уведомление
        toast.info("Войдите в систему чтобы добавлять метки", {
          description: "Перейдите в Настройки → Авторизация",
          duration: 3000
        });
        if (onAuthRequiredRef.current) {
          onAuthRequiredRef.current();
        }
      }
    });

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
      // Remove city change event listener
      window.removeEventListener('cityChanged', handleCityChange as EventListener);
      // Clean up modal timeout
      if (modalTimeoutRef.current) {
        clearTimeout(modalTimeoutRef.current);
        modalTimeoutRef.current = null;
      }
      // Clean up temporary marker
      if (temporaryMarkerRef.current) {
        temporaryMarkerRef.current.remove();
        temporaryMarkerRef.current = null;
      }
      // Clean up attribution collapse timeout
      if (attributionCollapseTimeoutRef.current) {
        clearTimeout(attributionCollapseTimeoutRef.current);
        attributionCollapseTimeoutRef.current = null;
      }
      // Clean up attribution container
      if (attributionContainerRef.current) {
        attributionContainerRef.current.remove();
        attributionContainerRef.current = null;
      }
      // Clean up abort controllers
      if (routeAbortControllerRef.current) {
        routeAbortControllerRef.current.abort();
        routeAbortControllerRef.current = null;
      }
      if (viewingRouteAbortControllerRef.current) {
        viewingRouteAbortControllerRef.current.abort();
        viewingRouteAbortControllerRef.current = null;
      }
    };
  }, [userLocation]); // Removed createTemporaryMarkerElement to prevent map recreation

  // Обновляем стиль карты при изменении настроек
  useEffect(() => {
    if (!map.current) return;

    try {
      const newStyle = getMapStyleUrl();
      map.current.setStyle(newStyle);

      // Показываем уведомление о смене стиля
      const styleName = t(`map.style.${mapStyle}`);
      toast.success(t('map.switched_to', { style: styleName }));
    } catch (error) {
      console.error('Error updating map style:', error);
      toast.error(t('map.style_error'));
    }
  }, [mapStyle, getMapStyleUrl]);

  // Отключаем автоматическое слежение геолокации при создании маршрута
  useEffect(() => {
    if (!geolocateControlRef.current) return;

    if (isCreatingRoute) {
      // Отключаем tracking mode если он был включен
      const control = geolocateControlRef.current as any;
      if (control._watchState === 'ACTIVE_LOCK') {
        control._watchState = 'BACKGROUND';
        control._geolocateButton?.classList.remove('maplibregl-ctrl-geolocate-active');
        control._geolocateButton?.classList.remove('maplibregl-ctrl-geolocate-active-error');
      }
    }
  }, [isCreatingRoute]);

  // Обновляем линию маршрута и маркеры точек маршрута при создании
  useEffect(() => {
    if (!map.current) return;

    // Abort previous route request if any
    if (routeAbortControllerRef.current) {
      routeAbortControllerRef.current.abort();
    }
    routeAbortControllerRef.current = new AbortController();

    // Функция для обновления линии на карте
    const updateRouteLine = (coordinates: number[][]) => {
      if (!map.current) return;

      const source = map.current.getSource("route") as maplibregl.GeoJSONSource;
      if (source) {
        source.setData({
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: coordinates,
          },
        });
      } else {
        console.warn("Route source not found when trying to update route line");
      }
    };

    // Удаляем старые маркеры маршрута
    routeMarkersRef.current.forEach((marker) => marker.remove());
    routeMarkersRef.current = [];

    // Если есть точки маршрута (при создании)
    if (isCreatingRoute && routePoints.length > 0) {
      console.log("📍 Updating route with", routePoints.length, "points");

      // Добавляем маркеры для точек маршрута с современным дизайном
      routePoints.forEach((point, index) => {
        const el = document.createElement("div");
        el.className = "route-point-marker";
        el.innerHTML = `
          <div class="relative group">
            <!-- Pulse effect for new points -->
            ${index === routePoints.length - 1 ? '<div class="absolute inset-0 rounded-full bg-blue-400 animate-ping opacity-30"></div>' : ''}

            <!-- Main marker -->
            <div class="relative w-10 h-10 transform transition-all duration-200 hover:scale-110">
              <svg viewBox="0 0 40 40" class="w-full h-full">
                <defs>
                  <linearGradient id="route-gradient-${Date.now()}-${index}" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style="stop-color:#3b82f6;stop-opacity:1" />
                    <stop offset="100%" style="stop-color:#2563eb;stop-opacity:1" />
                  </linearGradient>
                  <filter id="route-shadow-${Date.now()}-${index}">
                    <feDropShadow dx="0" dy="1" stdDeviation="2" flood-opacity="0.3"/>
                  </filter>
                </defs>

                <!-- Outer ring -->
                <circle cx="20" cy="20" r="18" fill="white" filter="url(#route-shadow-${Date.now()}-${index})"/>
                <circle cx="20" cy="20" r="16" fill="url(#route-gradient-${Date.now()}-${index})"/>

                <!-- Inner circle -->
                <circle cx="20" cy="20" r="12" fill="white" opacity="0.95"/>

                <!-- Number -->
                <text x="20" y="20" font-family="Arial, sans-serif" font-size="14" font-weight="bold"
                      text-anchor="middle" dominant-baseline="middle" fill="#2563eb">
                  ${index + 1}
                </text>
              </svg>
            </div>

            <!-- Connection line to next point (visual hint) -->
            ${index < routePoints.length - 1 ? `
            <div class="absolute top-full left-1/2 transform -translate-x-1/2 w-0.5 h-4 bg-blue-300 opacity-50"></div>
            ` : ''}
          </div>
        `;

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([point.lng, point.lat])
          .addTo(map.current!);

        routeMarkersRef.current.push(marker);
      });

      // Если есть минимум 2 точки, строим линию
      if (routePoints.length >= 2) {
        // Сначала сразу показываем прямую линию
        const straightLineCoordinates = routePoints.map((point) => [point.lng, point.lat]);
        updateRouteLine(straightLineCoordinates);
        console.log("📐 Showing straight line as fallback");

        // Затем пытаемся получить маршрут по дорогам с задержкой для предотвращения слишком частых запросов
        const timeoutId = setTimeout(() => {
          if (routeAbortControllerRef.current && !routeAbortControllerRef.current.signal.aborted) {
            getRouteFromOSRM(routePoints, routeAbortControllerRef.current.signal).then(
              (result) => {
                if (result.success && result.coordinates && result.coordinates.length > 0) {
                  console.log("🛣️ Updating with OSRM route");
                  updateRouteLine(result.coordinates);
                } else {
                  console.log("⚠️ OSRM failed, keeping straight line:", result.error);
                }
              }
            ).catch((error) => {
              console.warn("OSRM request failed:", error);
            });
          }
        }, 300); // 300ms debounce to prevent too many API calls

        return () => {
          clearTimeout(timeoutId);
        };
      } else {
        // Для одной точки очищаем линию
        updateRouteLine([]);
      }
    } else if (!isCreatingRoute) {
      // Если не в режиме создания, очищаем линию создаваемого маршрута
      updateRouteLine([]);
    }

    return () => {
      if (routeAbortControllerRef.current) {
        routeAbortControllerRef.current.abort();
        routeAbortControllerRef.current = null;
      }
    };
  }, [routePoints, isCreatingRoute]);

  // Обновляем просматриваемый маршрут
  useEffect(() => {
    if (!map.current) return;

    // Abort previous viewing route request if any
    if (viewingRouteAbortControllerRef.current) {
      viewingRouteAbortControllerRef.current.abort();
    }
    viewingRouteAbortControllerRef.current = new AbortController();

    // Удаляем старые маркеры просматриваемого маршрута
    viewRouteMarkersRef.current.forEach((marker) => marker.remove());
    viewRouteMarkersRef.current = [];

    // Функция для обновления линии просматриваемого маршрута
    const updateViewingRouteLine = (coordinates: number[][], color?: string) => {
      if (!map.current) {
        console.warn("❌ Cannot update viewing route line: map not available");
        return;
      }

      console.log("🎨 Updating viewing route line with", coordinates.length, "coordinates, color:", color);

      // Если координат нет, удаляем слой
      if (coordinates.length === 0) {
        if (map.current.getLayer("viewing-route")) {
          map.current.removeLayer("viewing-route");
        }
        if (map.current.getSource("viewing-route")) {
          map.current.removeSource("viewing-route");
        }
        console.log("🧹 Removed viewing route layer");
        return;
      }

      // Убедимся, что слой существует
      const checkAndUpdateLayer = () => {
        if (!map.current) return;

        const source = map.current.getSource("viewing-route") as maplibregl.GeoJSONSource;
        if (source) {
          console.log("📍 Updating existing viewing route source");
          source.setData({
            type: "Feature",
            properties: {},
            geometry: {
              type: "LineString",
              coordinates: coordinates,
            },
          });

          // Обновляем цвет линии
          if (color && map.current.getLayer("viewing-route")) {
            console.log("🎨 Updating viewing route layer paint properties with color:", color);
            map.current.setPaintProperty("viewing-route", "line-color", color);
            map.current.setPaintProperty("viewing-route", "line-width", 6);
            map.current.setPaintProperty("viewing-route", "line-opacity", 0.9);
          }
        } else {
          console.log("🆕 Creating new viewing route source and layer");
          // Если источник не найден, создаем его
          if (map.current && !map.current.getSource("viewing-route")) {
            map.current.addSource("viewing-route", {
              type: "geojson",
              data: {
                type: "Feature",
                properties: {},
                geometry: {
                  type: "LineString",
                  coordinates: coordinates,
                },
              },
            });

            if (!map.current.getLayer("viewing-route")) {
              map.current.addLayer({
                id: "viewing-route",
                type: "line",
                source: "viewing-route",
                layout: {
                  "line-join": "round",
                  "line-cap": "round",
                },
                paint: {
                  "line-color": color || "#ef4444",
                  "line-width": 6,
                  "line-opacity": 0.9,
                },
              });
              console.log("✅ Viewing route layer created with color:", color || "#ef4444");
            }
          }
        }
      };

      // Проверяем, загружена ли карта
      if (map.current.loaded()) {
        checkAndUpdateLayer();
      } else {
        console.log("⏳ Map not loaded yet, waiting for load event");
        // Если карта еще не загружена, ждем события load
        map.current.once('load', checkAndUpdateLayer);
      }
    };

    if (viewingRoute && viewingRoute.points.length > 0) {
      console.log("👀 Displaying saved route:", viewingRoute.name, "with", viewingRoute.points.length, "points");

      // Добавляем маркеры для точек просматриваемого маршрута с современным дизайном
      viewingRoute.points.forEach((point, index) => {
        const el = document.createElement("div");
        el.className = "view-route-point-marker";
        const routeColor = viewingRoute.color || "#ef4444";
        el.innerHTML = `
          <div class="relative group">
            <!-- Main marker -->
            <div class="relative w-10 h-10 transform transition-all duration-200 hover:scale-110">
              <svg viewBox="0 0 40 40" class="w-full h-full">
                <defs>
                  <filter id="view-route-shadow-${Date.now()}-${index}">
                    <feDropShadow dx="0" dy="1" stdDeviation="2" flood-opacity="0.4"/>
                  </filter>
                </defs>

                <!-- Outer ring -->
                <circle cx="20" cy="20" r="18" fill="white" filter="url(#view-route-shadow-${Date.now()}-${index})"/>
                <circle cx="20" cy="20" r="16" fill="${routeColor}"/>

                <!-- Inner circle -->
                <circle cx="20" cy="20" r="12" fill="white" opacity="0.95"/>

                <!-- Number -->
                <text x="20" y="20" font-family="Arial, sans-serif" font-size="14" font-weight="bold"
                      text-anchor="middle" dominant-baseline="middle" fill="${routeColor}">
                  ${index + 1}
                </text>

                <!-- Shine effect -->
                <circle cx="20" cy="20" r="16" fill="none" stroke="white" stroke-width="0.5" opacity="0.5"/>
              </svg>
            </div>

            <!-- Tooltip -->
            <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-10">
              ${viewingRoute.name} - Точка ${index + 1}
            </div>
          </div>
        `;

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([point.lng, point.lat])
          .addTo(map.current!);

        viewRouteMarkersRef.current.push(marker);
      });

      // Строим линию для просматриваемого маршрута
      if (viewingRoute.points.length >= 2) {
        console.log("🗺️ Building route line for viewing:", viewingRoute.name, "with", viewingRoute.points.length, "points");

        // Сначала показываем прямую линию с правильным цветом
        const straightLineCoordinates = viewingRoute.points.map((point) => [point.lng, point.lat]);
        console.log("📍 Straight line coordinates:", straightLineCoordinates);
        updateViewingRouteLine(straightLineCoordinates, viewingRoute.color || "#ef4444");

        // Затем пытаемся получить маршрут по дорогам
        console.log("🛣️ Requesting OSRM route for viewing...");

        // Убеждаемся, что у нас есть abort controller
        if (!viewingRouteAbortControllerRef.current) {
          viewingRouteAbortControllerRef.current = new AbortController();
        }

        getRouteFromOSRM(viewingRoute.points, viewingRouteAbortControllerRef.current.signal).then(
          (result) => {
            console.log("📡 OSRM response for viewing route:", result);
            if (result.success && result.coordinates && result.coordinates.length > 0) {
              console.log("✅ OSRM route for viewing received, updating line with", result.coordinates.length, "points");
              updateViewingRouteLine(result.coordinates, viewingRoute.color || "#ef4444");
            } else {
              console.log("⚠️ OSRM failed for viewing route, keeping straight line. Error:", result.error);
            }
          }
        ).catch((error) => {
          console.warn("❌ OSRM request for viewing route failed:", error);
          console.log("⚠️ Keeping straight line for viewing route");
        });

        // Центрируем карту на маршруте, только при первом отображении
        if (!isInitialViewingRouteLoad.current) {
          console.log("🎯 Centering map on viewing route");
          const bounds = new maplibregl.LngLatBounds();
          viewingRoute.points.forEach((point) => {
            bounds.extend([point.lng, point.lat]);
          });
          map.current!.fitBounds(bounds, { padding: 50 });
          isInitialViewingRouteLoad.current = true;
        }
      } else {
        console.log("⚠️ Not enough points for viewing route line:", viewingRoute.points.length);
      }
    } else {
      // Очищаем линию просматриваемого маршрута
      console.log("🧹 Clearing viewing route line");
      updateViewingRouteLine([]);
      isInitialViewingRouteLoad.current = false;
    }

    return () => {
      if (viewingRouteAbortControllerRef.current) {
        viewingRouteAbortControllerRef.current.abort();
        viewingRouteAbortControllerRef.current = null;
      }
    };
  }, [viewingRoute]);

  // Обновляем маркеры
  useEffect(() => {
    if (!map.current) return;

    // Удаляем старые маркеры
    Object.values(markersRef.current).forEach((marker) => marker.remove());
    markersRef.current = {};

    // Добавляем новые маркеры
    markers.forEach((markerData) => {
      const markerElement = createMarkerElement(markerData);

      const marker = new maplibregl.Marker({
        element: markerElement,
        anchor: 'center',
        offset: [0, -25] // Позиционирование кончиком для всех меток
      })
        .setLngLat([markerData.lng, markerData.lat])
        .addTo(map.current!);

      markersRef.current[markerData.id] = marker;
    });

    // Сохраняем текущие метки для мониторинга уведомлений
    localStorage.setItem('currentMarkers', JSON.stringify(markers));
  }, [markers, onMarkerClick, createMarkerElement]);

  // Запускаем проверку изменений маршрутов при изменении меток
  useEffect(() => {
    if (markers.length > 0) {
      checkForRouteChanges(markers).catch(error => {
        console.error('Failed to check route changes:', error);
      });
    }
  }, [markers, checkForRouteChanges]);

  const handleAddMarker = (
    type: MarkerData["type"],
    description?: string,
    subtype?: MarkerData["subtype"],
    workingHours?: "24/7" | "until_01" | "until_02" | "until_03" | "until_04" | "until_05"
  ) => {
    if (clickPosition && onMapClick) {
      onMapClick({
        type,
        subtype,
        lat: clickPosition.lat,
        lng: clickPosition.lng,
        description,
        workingHours,
      });
    }

    // Отменяем таймер если он есть
    if (modalTimeoutRef.current) {
      clearTimeout(modalTimeoutRef.current);
      modalTimeoutRef.current = null;
    }

    // Убираем временную метку
    if (temporaryMarkerRef.current) {
      temporaryMarkerRef.current.remove();
      temporaryMarkerRef.current = null;
    }

    setShowAddMarker(false);
    setClickPosition(null);
  };

  // Функция для отмены добавления метки
  const handleCancelAddMarker = () => {
    // Отменяем таймер если он есть
    if (modalTimeoutRef.current) {
      clearTimeout(modalTimeoutRef.current);
      modalTimeoutRef.current = null;
    }

    // Убираем временную метку при отмене
    if (temporaryMarkerRef.current) {
      temporaryMarkerRef.current.remove();
      temporaryMarkerRef.current = null;
    }

    setShowAddMarker(false);
    setClickPosition(null);
  };

  // Handle marker confirmation
  const handleMarkerConfirm = useCallback(async (markerId: string) => {
    const marker = markers.find(m => m.id === markerId);
    if (!marker || !user) return;

    try {
      // Send confirmation to server
      const response = await fetch('/api/markers/confirmations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          markerId,
          action: 'confirm'
        })
      });

      if (response.ok) {
        const data = await response.json();

        // Update marker with server data
        const updatedMarker = {
          ...marker,
          confirmations: data.confirmations || [],
          cancellations: data.cancellations || []
        };

        // Update markers array
        const updatedMarkers = markers.map(m =>
          m.id === markerId ? updatedMarker : m
        );

        // Save to localStorage
        localStorage.setItem('markers', JSON.stringify(updatedMarkers));

        // Update user reliability stats
        await fetch('/api/users/reliability', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: user.userId.toString(),
            userName: user.username || user.firstName,
            action: 'confirm',
            markerType: marker.type
          })
        });

        // Trigger re-render
        onMarkerClick(updatedMarker);

        toast.success('Метка подтверждена');

        // Геймификация: добавляем XP и обновляем прогресс
        addXP(10, 'Подтверждение метки');
        updateQuestProgress('daily_confirmations', 1);

        // Обновляем прогресс достижений
        window.dispatchEvent(new CustomEvent('achievementProgress', {
          detail: { achievementId: 'confirm_10', progress: 1 }
        }));
        window.dispatchEvent(new CustomEvent('achievementProgress', {
          detail: { achievementId: 'confirm_50', progress: 1 }
        }));
      } else {
        throw new Error('Failed to confirm');
      }
    } catch (error) {
      console.error('Error confirming marker:', error);

      // Fallback to local update
      const updatedMarker = {
        ...marker,
        confirmations: [
          ...(marker.confirmations || []),
          {
            userId: user.userId.toString(),
            userName: user.username || user.firstName || 'Пользователь',
            timestamp: Date.now()
          }
        ]
      };

      const updatedMarkers = markers.map(m =>
        m.id === markerId ? updatedMarker : m
      );

      localStorage.setItem('markers', JSON.stringify(updatedMarkers));
      onMarkerClick(updatedMarker);

      toast.warning('Подтверждение сохранено локально');
    }
  }, [markers, user, onMarkerClick]);

  // Handle marker cancellation
  const handleMarkerCancel = useCallback(async (markerId: string, reason?: string) => {
    const marker = markers.find(m => m.id === markerId);
    if (!marker || !user) return;

    try {
      // Send cancellation to server
      const response = await fetch('/api/markers/confirmations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          markerId,
          action: 'cancel',
          reason
        })
      });

      if (response.ok) {
        const data = await response.json();

        // Update marker with server data
        const updatedMarker = {
          ...marker,
          confirmations: data.confirmations || [],
          cancellations: data.cancellations || []
        };

        // Update markers array
        const updatedMarkers = markers.map(m =>
          m.id === markerId ? updatedMarker : m
        );

        // Save to localStorage
        localStorage.setItem('markers', JSON.stringify(updatedMarkers));

        // Update user reliability stats
        await fetch('/api/users/reliability', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: user.userId.toString(),
            userName: user.username || user.firstName,
            action: 'cancel',
            markerType: marker.type
          })
        });

        // Trigger re-render
        onMarkerClick(updatedMarker);

        toast.success('Отмена метки зарегистрирована');

        // Геймификация: добавляем XP и обновляем прогресс
        addXP(5, 'Отмена метки');
        updateQuestProgress('daily_confirmations', 1);
      } else {
        throw new Error('Failed to cancel');
      }
    } catch (error) {
      console.error('Error cancelling marker:', error);

      // Fallback to local update
      const updatedMarker = {
        ...marker,
        cancellations: [
          ...(marker.cancellations || []),
          {
            userId: user.userId.toString(),
            userName: user.username || user.firstName || 'Пользователь',
            timestamp: Date.now(),
            reason
          }
        ]
      };

      const updatedMarkers = markers.map(m =>
        m.id === markerId ? updatedMarker : m
      );

      localStorage.setItem('markers', JSON.stringify(updatedMarkers));
      onMarkerClick(updatedMarker);

      toast.warning('Отмена сохранена локально');
    }
  }, [markers, user, onMarkerClick]);

  return (
    <>
      <div
        ref={mapContainer}
        className="w-full h-screen"
        data-map-style={mapStyle}
        style={{
          position: 'relative',
          background: '#f3f4f6'
        }}
      />

      {/* Custom CSS to position controls in center-right */}
      <style jsx global>{`
        .maplibregl-ctrl-top-right {
          position: absolute !important;
          top: 50% !important;
          right: 10px !important;
          transform: translateY(-50%) !important;
          margin: 0 !important;
          display: flex !important;
          flex-direction: column !important;
          gap: 10px !important;
        }

        .maplibregl-ctrl-group {
          margin: 0 !important;
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.15) !important;
          border-radius: 8px !important;
          overflow: hidden !important;
          background: white !important;
        }

        .maplibregl-ctrl-group button {
          border: none !important;
          background: white !important;
          color: #374151 !important;
          transition: all 0.2s ease !important;
          width: 48px !important;
          height: 48px !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
        }

        .maplibregl-ctrl-group button:hover {
          background: #f3f4f6 !important;
          color: #1f2937 !important;
        }

        .maplibregl-ctrl-group button:focus {
          outline: 2px solid #3b82f6 !important;
          outline-offset: 2px !important;
        }

        .maplibregl-ctrl-geolocate {
          background: white !important;
          border-radius: 8px !important;
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.15) !important;
          width: 48px !important;
          height: 48px !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
        }

        .maplibregl-ctrl-geolocate .maplibregl-ctrl-icon {
          color: #374151 !important;
        }

        .maplibregl-ctrl-geolocate:hover {
          background: #f3f4f6 !important;
        }

        .maplibregl-ctrl-geolocate.maplibregl-ctrl-geolocate-active {
          background: #3b82f6 !important;
        }

        .maplibregl-ctrl-geolocate.maplibregl-ctrl-geolocate-active .maplibregl-ctrl-icon {
          color: white !important;
        }

        /* Hide default attribution completely */
        .maplibregl-ctrl-bottom-left,
        .maplibregl-ctrl-attrib {
          display: none !important;
        }

        /* Responsive adjustments */
        @media (max-width: 768px) {
          .maplibregl-ctrl-top-right {
            right: 8px !important;
            gap: 8px !important;
          }

          .maplibregl-ctrl-group button {
            width: 44px !important;
            height: 44px !important;
          }

          .maplibregl-ctrl-geolocate {
            width: 44px !important;
            height: 44px !important;
          }
        }
      `}</style>

      {/* Custom attribution positioned safely */}
      <div className="fixed bottom-20 right-2 text-xs text-gray-600 bg-white/80 backdrop-blur-sm px-2 py-1 rounded shadow-sm pointer-events-none z-10">
        © OpenStreetMap contributors | MapLibre
      </div>

      {showAddMarker && clickPosition && (
        <MarkerFormModal
          lat={clickPosition.lat}
          lng={clickPosition.lng}
          onClose={handleCancelAddMarker}
          onSubmit={handleAddMarker}
        />
      )}

      <MarkerInfoModal
        marker={selectedMarker}
        onClose={() => setSelectedMarker(null)}
        onConfirm={handleMarkerConfirm}
        onCancel={handleMarkerCancel}
        currentUser={user ? {
          id: user.userId.toString(),
          name: user.username || user.firstName || 'Пользователь'
        } : null}
      />
    </>
  );
}
