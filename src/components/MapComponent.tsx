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
import { calculateDpsOpacity, generateOpacityGradient, calculateRippleEffect } from '../lib/marker-utils';
import { useGamification } from '../lib/gamification-context';
import { useSSE } from '../hooks/useSSE';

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
  const isInitialMapLoad = useRef(true);

  // WebSocket статистика
  const [realtimeStats, setRealtimeStats] = useState<{ activeUsers?: number }>({});

  // SSE подключение для real-time обновлений
  const {
    isConnected,
    connectionId,
    sendUpdate
  } = useSSE({
    userId: user?.userId?.toString(),
    city: userLocation?.city,
    onMarkerUpdate: (marker) => {
      console.log('🔄 Обновление метки через SSE:', marker);
      if (marker.type === 'new') {
        onMarkerCreated?.(marker.data);
        toast.success(t('marker.new_marker_added'));
      } else if (marker.type === 'update') {
        onMarkerUpdated?.(marker.data);
      } else if (marker.type === 'delete') {
        onMarkerDeleted?.(marker.data.id);
        toast.info(t('marker.marker_deleted'));
      }
    },
    onMessage: (data) => {
      console.log('📨 SSE сообщение:', data);
      if (data.type === 'marker:confirmation') {
        if (data.data.markerId && data.data.reliabilityScore !== undefined) {
          const updatedMarker = markers.find(m => m.id === data.data.markerId);
          if (updatedMarker) {
            onMarkerUpdated?.({
              ...updatedMarker,
              reliability: data.data.reliabilityScore,
              confirmations: data.data.confirmations,
              cancellations: data.data.cancellations
            });
          }
        }
      }
    }
  });

  useEffect(() => {
    if (isConnected) {
      console.log('✅ SSE подключено');
    }
  }, [isConnected]);

  const isCreatingRouteRef = useRef(isCreatingRoute);
  const onRoutePointAddRef = useRef(onRoutePointAdd);
  const isAuthenticatedRef = useRef(isAuthenticated);
  const onAuthRequiredRef = useRef(onAuthRequired);

  useEffect(() => {
    isCreatingRouteRef.current = isCreatingRoute;
    onRoutePointAddRef.current = onRoutePointAdd;
    isAuthenticatedRef.current = isAuthenticated;
    onAuthRequiredRef.current = onAuthRequired;
  }, [isCreatingRoute, onRoutePointAdd, isAuthenticated, onAuthRequired]);

  useEffect(() => {
    if (!geolocateControlRef.current || !map.current) return;

    const control = geolocateControlRef.current;
    const controlAny = control as any;

    if (isCreatingRoute) {
      if (controlAny._watchState === 'ACTIVE_LOCK' || controlAny._watchState === 'ACTIVE_ERROR') {
        controlAny._watchState = 'BACKGROUND';

        if (controlAny._geolocationWatchID !== undefined) {
          navigator.geolocation.clearWatch(controlAny._geolocationWatchID);
          controlAny._geolocationWatchID = undefined;
        }

        if (controlAny._geolocateButton) {
          controlAny._geolocateButton.disabled = true;
          controlAny._geolocateButton.style.opacity = '0.5';
          controlAny._geolocateButton.style.cursor = 'not-allowed';
        }
      }

      const originalTrigger = control.trigger.bind(control);
      control.trigger = () => {
        toast.info(t('map.geolocation_disabled_route_creation'));
        return false;
      };

      const originalWatchPosition = controlAny._watchPosition;
      if (originalWatchPosition) {
        controlAny._watchPosition = () => {
          console.log("🚫 Blocking watchPosition during route creation");
          return;
        };
      }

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

      return () => {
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

  const createTemporaryMarkerElement = useCallback((onButtonClick: () => void) => {
    const markerElement = document.createElement("div");
    markerElement.className = "temporary-marker cursor-pointer";

    const timestamp = Date.now();
    markerElement.innerHTML = `
      <div class="relative group">
        <div class="absolute -inset-1 rounded-full bg-orange-500 animate-pulse opacity-20" style="animation-duration: 4s; bottom: 20px;"></div>
        <div class="absolute -inset-1 rounded-full bg-red-500 animate-pulse opacity-15" style="animation-delay: 1s; animation-duration: 5s; bottom: 20px;"></div>
        <div class="relative w-16 h-16 transform transition-all duration-300 group-hover:scale-110">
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
            <path d="M50 15 C65 15 75 25 75 40 C75 55 50 85 50 85 C50 85 25 55 25 40 C25 25 35 15 50 15 Z"
                  fill="url(#temp-gradient-${timestamp})"
                  stroke="#ff4500"
                  stroke-width="3"
                  filter="url(#temp-shadow-${timestamp})"/>
            <circle cx="50" cy="40" r="15" fill="#ffffff" opacity="0.95"/>
            <text x="50" y="48" font-family="Arial Black" font-size="18" font-weight="bold"
                  text-anchor="middle" fill="#ff4500">?</text>
            <circle cx="50" cy="40" r="15" fill="none" stroke="#ffcc00" stroke-width="2" opacity="0.8"/>
          </svg>
        </div>
        <div class="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 z-40">
          <button id="temp-marker-btn-${timestamp}" class="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-sm font-medium rounded-lg shadow-lg transition-colors duration-200 whitespace-nowrap">
            🎯 ${t('marker.modal.select_marker_type')}
          </button>
        </div>
      </div>
    `;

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

  const createMarkerElement = useCallback((marker: MarkerData) => {
    const markerElement = document.createElement("div");
    markerElement.className = "marker cursor-pointer";

    markerElement.addEventListener('click', (e) => {
      e.stopPropagation();
      setSelectedMarker(marker);
    });

    if (marker.type === 'dps') {
      const timestamp = Date.now();
      const subtype = marker.subtype || 'post';
      const markerColor = getMarkerColor('dps', subtype);

      const confirmationCount = marker.confirmations?.length || 0;
      const cancellationCount = marker.cancellations?.length || 0;
      const opacityParams = calculateDpsOpacity(marker.timestamp, confirmationCount, cancellationCount);
      const opacityGradientDef = generateOpacityGradient(`opacity-${timestamp}`, opacityParams);

      switch (subtype) {
        case 'post': {
          const darkerPostColor = markerColor + (markerColor.endsWith('88') ? '' : '88');
          const rippleParams = calculateRippleEffect(marker.timestamp, confirmationCount, cancellationCount);
          markerElement.innerHTML = `
            <div class="relative cursor-pointer group">
              <div class="absolute inset-0 flex items-center justify-center" style="width: ${rippleParams.radius3 * 2}px; height: ${rippleParams.radius3 * 2}px; left: 50%; top: 50%; transform: translate(-50%, -50%);">
                <div class="absolute inset-0 rounded-full border-4 border-blue-500 animate-ping" style="opacity: ${rippleParams.opacity3}; animation-duration: ${rippleParams.duration3}s;"></div>
              </div>
              <div class="absolute inset-0 flex items-center justify-center" style="width: ${rippleParams.radius2 * 2}px; height: ${rippleParams.radius2 * 2}px; left: 50%; top: 50%; transform: translate(-50%, -50%);">
                <div class="absolute inset-0 rounded-full border-4 border-blue-400 animate-ping" style="opacity: ${rippleParams.opacity2}; animation-duration: ${rippleParams.duration2}s; animation-delay: 0.3s;"></div>
              </div>
              <div class="absolute inset-0 flex items-center justify-center" style="width: ${rippleParams.radius1 * 2}px; height: ${rippleParams.radius1 * 2}px; left: 50%; top: 50%; transform: translate(-50%, -50%);">
                <div class="absolute inset-0 rounded-full border-4 border-blue-300 animate-ping" style="opacity: ${rippleParams.opacity1}; animation-duration: ${rippleParams.duration1}s; animation-delay: 0.6s;"></div>
              </div>
              <div class="relative w-16 h-16 transform transition-all duration-300 group-hover:scale-110">
                <svg viewBox="0 0 100 100" class="w-full h-full drop-shadow-lg">
                  <defs>
                    ${opacityGradientDef}
                    <linearGradient id="shield-gradient-${timestamp}" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" style="stop-color:${markerColor};stop-opacity:1" />
                      <stop offset="100%" style="stop-color:${darkerPostColor};stop-opacity:1" />
                    </linearGradient>
                    <filter id="shield-shadow-${timestamp}">
                      <feDropShadow dx="0" dy="3" stdDeviation="3" flood-opacity="0.4"/>
                    </filter>
                  </defs>
                  <g opacity="url(#opacity-${timestamp})">
                    <path d="M50 10 L75 20 L75 55 Q75 70 50 85 Q25 70 25 55 L25 20 Z"
                          fill="url(#shield-gradient-${timestamp})"
                          stroke="${darkerPostColor}"
                          stroke-width="2"
                          filter="url(#shield-shadow-${timestamp})"/>
                    <rect x="30" y="25" width="40" height="6" fill="#ffffff"/>
                    <rect x="30" y="32" width="40" height="6" fill="#0052CC"/>
                    <rect x="30" y="39" width="40" height="6" fill="#CC0000"/>
                    <text x="50" y="58" font-family="Arial Black" font-size="12" font-weight="bold"
                          text-anchor="middle" fill="#ffffff">${t('marker.label.dps')}</text>
                    <text x="50" y="70" font-family="Arial" font-size="8" font-weight="bold"
                          text-anchor="middle" fill="#ffffff">${t('marker.label.post')}</text>
                  </g>
                </svg>
              </div>
              <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900/90 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none z-50 shadow-lg">
                ${t('marker.tooltip.post')}
              </div>
            </div>
          `;
          break;
        }
        case 'patrol': {
          const darkerPatrolColor = markerColor + (markerColor.endsWith('88') ? '' : '88');
          const rippleParams = calculateRippleEffect(marker.timestamp, confirmationCount, cancellationCount);
          markerElement.innerHTML = `
            <div class="relative cursor-pointer group">
              <div class="absolute inset-0 flex items-center justify-center" style="width: ${rippleParams.radius3 * 2}px; height: ${rippleParams.radius3 * 2}px; left: 50%; top: 50%; transform: translate(-50%, -50%);">
                <div class="absolute inset-0 rounded-full border-4 border-red-500 animate-ping" style="opacity: ${rippleParams.opacity3}; animation-duration: ${rippleParams.duration3}s;"></div>
              </div>
              <div class="absolute inset-0 flex items-center justify-center" style="width: ${rippleParams.radius2 * 2}px; height: ${rippleParams.radius2 * 2}px; left: 50%; top: 50%; transform: translate(-50%, -50%);">
                <div class="absolute inset-0 rounded-full border-4 border-red-400 animate-ping" style="opacity: ${rippleParams.opacity2}; animation-duration: ${rippleParams.duration2}s; animation-delay: 0.3s;"></div>
              </div>
              <div class="absolute inset-0 flex items-center justify-center" style="width: ${rippleParams.radius1 * 2}px; height: ${rippleParams.radius1 * 2}px; left: 50%; top: 50%; transform: translate(-50%, -50%);">
                <div class="absolute inset-0 rounded-full border-4 border-red-300 animate-ping" style="opacity: ${rippleParams.opacity1}; animation-duration: ${rippleParams.duration1}s; animation-delay: 0.6s;"></div>
              </div>
              <div class="relative w-16 h-16 transform transition-all duration-300 group-hover:scale-110">
                <svg viewBox="0 0 100 100" class="w-full h-full drop-shadow-lg">
                  <defs>
                    ${opacityGradientDef}
                    <linearGradient id="patrol-shield-gradient-${timestamp}" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" style="stop-color:${markerColor};stop-opacity:1" />
                      <stop offset="100%" style="stop-color:${darkerPatrolColor};stop-opacity:1" />
                    </linearGradient>
                    <filter id="patrol-shield-shadow-${timestamp}">
                      <feDropShadow dx="0" dy="3" stdDeviation="3" flood-opacity="0.4"/>
                    </filter>
                  </defs>
                  <g opacity="url(#opacity-${timestamp})">
                    <path d="M50 10 L75 20 L75 55 Q75 70 50 85 Q25 70 25 55 L25 20 Z"
                          fill="url(#patrol-shield-gradient-${timestamp})"
                          stroke="${darkerPatrolColor}"
                          stroke-width="2"
                          filter="url(#patrol-shield-shadow-${timestamp})"/>
                    <rect x="30" y="25" width="40" height="6" fill="#ffffff"/>
                    <rect x="30" y="32" width="40" height="6" fill="#0052CC"/>
                    <rect x="30" y="39" width="40" height="6" fill="#CC0000"/>
                    <text x="50" y="58" font-family="Arial Black" font-size="12" font-weight="bold"
                          text-anchor="middle" fill="#ffffff">${t('marker.label.dps')}</text>
                    <text x="50" y="70" font-family="Arial" font-size="8" font-weight="bold"
                          text-anchor="middle" fill="#ffffff">${t('marker.label.patrol')}</text>
                  </g>
                </svg>
              </div>
              <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900/90 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none z-50 shadow-lg">
                ${t('marker.tooltip.patrol')}
              </div>
            </div>
          `;
          break;
        }
        case 'camera': {
          markerElement.innerHTML = `
            <div class="relative cursor-pointer group">
              <div class="relative w-14 h-14 transform transition-all duration-300 group-hover:scale-110" style="opacity: ${opacityParams.baseOpacity};">
                <svg viewBox="0 0 100 100" class="w-full h-full drop-shadow-lg">
                  <defs>
                    ${opacityGradientDef}
                    <filter id="camera-shadow-${timestamp}">
                      <feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity="0.3"/>
                    </filter>
                  </defs>
                  <g opacity="url(#opacity-${timestamp})">
                    <rect x="47" y="60" width="6" height="35" fill="#6b7280" filter="url(#camera-shadow-${timestamp})"/>
                    <rect x="25" y="25" width="50" height="30" rx="5" fill="#2d3748" filter="url(#camera-shadow-${timestamp})"/>
                    <circle cx="50" cy="40" r="12" fill="#1a202c"/>
                    <circle cx="50" cy="40" r="8" fill="#4a5568"/>
                    <circle cx="50" cy="40" r="4" fill="#000000"/>
                    <circle cx="50" cy="40" r="10" fill="none" stroke="#fbbf24" stroke-width="1" opacity="0.8"/>
                    <rect x="65" y="30" width="8" height="8" rx="1" fill="#ef4444"/>
                    <text x="50" y="75" font-family="Arial Black" font-size="8" font-weight="bold"
                          text-anchor="middle" fill="#dc2626">${t('marker.label.photo')}</text>
                  </g>
                </svg>
              </div>
              <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900/90 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none z-50 shadow-lg">
                ${t('marker.tooltip.camera')}
              </div>
            </div>
          `;
          break;
        }
        case 'radar': {
          markerElement.innerHTML = `
            <div class="relative cursor-pointer group">
              <div class="relative w-14 h-14 transform transition-all duration-300 group-hover:scale-110" style="opacity: ${opacityParams.baseOpacity};">
                <svg viewBox="0 0 100 100" class="w-full h-full drop-shadow-lg">
                  <defs>
                    ${opacityGradientDef}
                    <filter id="radar-shadow-${timestamp}">
                      <feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity="0.3"/>
                    </filter>
                  </defs>
                  <g opacity="url(#opacity-${timestamp})">
                    <rect x="40" y="70" width="20" height="25" rx="2" fill="#4a5568" filter="url(#radar-shadow-${timestamp})"/>
                    <ellipse cx="50" cy="45" rx="25" ry="20" fill="#6b7280" filter="url(#radar-shadow-${timestamp})"/>
                    <ellipse cx="50" cy="45" rx="20" ry="15" fill="#9ca3af"/>
                    <ellipse cx="50" cy="45" rx="15" ry="12" fill="#d1d5db"/>
                    <path d="M50 45 Q30 35 20 25" fill="none" stroke="#fbbf24" stroke-width="2" opacity="0.5"/>
                    <path d="M50 45 Q40 30 35 20" fill="none" stroke="#fbbf24" stroke-width="2" opacity="0.6"/>
                    <path d="M50 45 Q60 30 65 20" fill="none" stroke="#fbbf24" stroke-width="2" opacity="0.6"/>
                    <path d="M50 45 Q70 35 80 25" fill="none" stroke="#fbbf24" stroke-width="2" opacity="0.5"/>
                    <text x="50" y="85" font-family="Arial Black" font-size="8" font-weight="bold"
                          text-anchor="middle" fill="#dc2626">${t('marker.label.radar')}</text>
                  </g>
                </svg>
              </div>
              <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900/90 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none z-50 shadow-lg">
                ${t('marker.tooltip.radar')}
              </div>
            </div>
          `;
          break;
        }
        case 'checkpoint': {
          markerElement.innerHTML = `
            <div class="relative cursor-pointer group">
              <div class="relative w-16 h-14 transform transition-all duration-300 group-hover:scale-110" style="opacity: ${opacityParams.baseOpacity};">
                <svg viewBox="0 0 100 90" class="w-full h-full drop-shadow-lg">
                  <defs>
                    ${opacityGradientDef}
                    <filter id="checkpoint-shadow-${timestamp}">
                      <feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity="0.3"/>
                    </filter>
                  </defs>
                  <g opacity="url(#opacity-${timestamp})">
                    <rect x="10" y="50" width="80" height="8" rx="4" fill="#dc2626" filter="url(#checkpoint-shadow-${timestamp})"/>
                    <rect x="10" y="50" width="15" height="8" fill="#ffffff"/>
                    <rect x="35" y="50" width="15" height="8" fill="#ffffff"/>
                    <rect x="60" y="50" width="15" height="8" fill="#ffffff"/>
                    <rect x="85" y="50" width="5" height="8" fill="#ffffff"/>
                    <rect x="18" y="58" width="4" height="25" fill="#6b7280"/>
                    <rect x="78" y="58" width="4" height="25" fill="#6b7280"/>
                    <rect x="35" y="30" width="30" height="25" rx="2" fill="#1e40af" filter="url(#checkpoint-shadow-${timestamp})"/>
                    <rect x="38" y="33" width="24" height="15" rx="1" fill="#87CEEB" opacity="0.8"/>
                    <rect x="40" y="15" width="20" height="12" fill="#ffffff"/>
                    <rect x="40" y="19" width="20" height="4" fill="#0052CC"/>
                    <rect x="40" y="23" width="20" height="4" fill="#CC0000"/>
                    <circle cx="25" cy="45" r="3" fill="#fbbf24"/>
                    <circle cx="75" cy="45" r="3" fill="#dc2626"/>
                    <text x="50" y="75" font-family="Arial Black" font-size="7" font-weight="bold"
                          text-anchor="middle" fill="#1e40af">${t('marker.label.checkpoint')}</text>
                  </g>
                </svg>
              </div>
              <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900/90 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none z-50 shadow-lg">
                ${t('marker.tooltip.checkpoint')}
              </div>
            </div>
          `;
          break;
        }
        default: {
          markerElement.innerHTML = `
            <div class="relative cursor-pointer group">
              <div class="relative w-14 h-14 transform transition-all duration-300 group-hover:scale-110" style="opacity: ${opacityParams.baseOpacity};">
                <svg viewBox="0 0 100 100" class="w-full h-full drop-shadow-lg">
                  <defs>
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
              <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900/90 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none z-50 shadow-lg">
                ${t('marker.tooltip.dps')}
              </div>
            </div>
          `;
        }
      }
    } else if (marker.type === 'accident') {
      const timestamp = Date.now();
      const accidentColor = getMarkerColor('accident');
      const darkerAccidentColor = accidentColor + (accidentColor.endsWith('88') ? '' : '88');
      markerElement.innerHTML = `
        <div class="relative cursor-pointer group">
          <div class="relative w-18 h-20 transform transition-all duration-300 group-hover:scale-110">
            <svg viewBox="0 0 100 120" class="w-full h-full drop-shadow-2xl">
              <defs>
                <linearGradient id="accident-triangle-${timestamp}" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style="stop-color:#fbbf24;stop-opacity:1" />
                  <stop offset="50%" style="stop-color:#f59e0b;stop-opacity:1" />
                  <stop offset="100%" style="stop-color:#dc2626;stop-opacity:1" />
                </linearGradient>
                <linearGradient id="accident-inner-${timestamp}" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style="stop-color:#fef3c7;stop-opacity:1" />
                  <stop offset="100%" style="stop-color:#fbbf24;stop-opacity:1" />
                </linearGradient>
                <filter id="accident-shadow-${timestamp}">
                  <feDropShadow dx="0" dy="4" stdDeviation="5" flood-opacity="0.6" flood-color="#991b1b"/>
                </filter>
                <filter id="accident-glow-${timestamp}">
                  <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>

              <!-- Внешний треугольник (красная рамка) -->
              <path d="M50 10 L85 75 L15 75 Z"
                    fill="url(#accident-triangle-${timestamp})"
                    stroke="#991b1b"
                    stroke-width="3"
                    filter="url(#accident-shadow-${timestamp})"/>

              <!-- Внутренний треугольник (желтый фон) -->
              <path d="M50 18 L77 68 L23 68 Z"
                    fill="url(#accident-inner-${timestamp})"/>

              <!-- Центральный восклицательный знак -->
              <g transform="translate(50, 45)">
                <rect x="-3" y="-15" width="6" height="22" rx="3" fill="#dc2626" filter="url(#accident-glow-${timestamp})"/>
                <circle cx="0" cy="13" r="3.5" fill="#dc2626" filter="url(#accident-glow-${timestamp})"/>
              </g>

              <!-- Декоративные полосы по краям треугольника -->
              <g opacity="0.8">
                <line x1="50" y1="18" x2="40" y2="35" stroke="#dc2626" stroke-width="2" stroke-linecap="round"/>
                <line x1="50" y1="18" x2="60" y2="35" stroke="#dc2626" stroke-width="2" stroke-linecap="round"/>
              </g>

              <!-- Острый указатель вниз от треугольника -->
              <path d="M45 75 L50 100 L55 75 Z" fill="#991b1b" opacity="0.9"/>

              <!-- Точка внизу -->
              <circle cx="50" cy="100" r="2.5" fill="#991b1b" opacity="0.95"/>

              <!-- Внутренняя граница треугольника -->
              <path d="M50 18 L77 68 L23 68 Z"
                    fill="none"
                    stroke="#fbbf24"
                    stroke-width="2"
                    opacity="0.7"/>

              <!-- Углы треугольника (акценты) -->
              <circle cx="50" cy="18" r="3" fill="#fbbf24" opacity="0.8"/>
              <circle cx="77" cy="68" r="3" fill="#fbbf24" opacity="0.8"/>
              <circle cx="23" cy="68" r="3" fill="#fbbf24" opacity="0.8"/>
            </svg>
          </div>

          <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900/95 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap pointer-events-none z-50 shadow-xl border border-red-500/30">
            <div class="flex items-center gap-2">
              <span class="text-red-400 text-lg">⚠️</span>
              <span class="font-bold">${t('marker.tooltip.accident')}</span>
            </div>
          </div>
        </div>
      `;
    } else if (marker.type === 'sos') {
      const timestamp = Date.now();
      const sosColor = '#dc2626';
      const darkerSosColor = '#991b1b';
      markerElement.innerHTML = `
        <div class="relative cursor-pointer group">
          <div class="relative w-16 h-16 transform transition-all duration-300 group-hover:scale-110">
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
              <path d="M50 10 C70 10 85 25 85 45 C85 65 50 110 50 110 C50 110 15 65 15 45 C15 25 30 10 50 10 Z"
                    fill="url(#sos-gradient-${timestamp})"
                    stroke="${darkerSosColor}"
                    stroke-width="2.5"
                    filter="url(#sos-shadow-${timestamp})"/>
              <circle cx="50" cy="45" r="25" fill="#ffffff" opacity="0.95"/>
              <circle cx="50" cy="45" r="20" fill="${sosColor}"/>
              <text x="50" y="52" font-family="Arial Black" font-size="18" font-weight="900"
                    text-anchor="middle" fill="#ffffff" letter-spacing="1">
                SOS
              </text>
              <circle cx="50" cy="110" r="2" fill="#ffffff">
                <animate attributeName="opacity" values="1;0.3;1" dur="0.8s" repeatCount="indefinite"/>
              </circle>
              <circle cx="50" cy="45" r="25" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.7" filter="url(#sos-glow-${timestamp})"/>
              <g transform="translate(50, 45)">
                <circle cx="0" cy="-30" r="2" fill="#ffffff" opacity="0.8">
                  <animate attributeName="r" values="2;3;2" dur="1s" repeatCount="indefinite"/>
                </circle>
                <circle cx="-30" cy="0" r="2" fill="#ffffff" opacity="0.8">
                  <animate attributeName="r" values="2;3;2" dur="1s" repeatCount="indefinite" begin="0.3s"/>
                </circle>
                <circle cx="30" cy="0" r="2" fill="#ffffff" opacity="0.8">
                  <animate attributeName="r" values="2;3;2" dur="1s" repeatCount="indefinite" begin="0.6s"/>
                </circle>
              </g>
            </svg>
          </div>
          <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900/90 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none z-50 shadow-lg">
            ${t('marker.tooltip.sos')}
          </div>
        </div>
      `;
    } else if (marker.type === 'beer_store') {
      const timestamp = Date.now();
      const beerColor = getMarkerColor('beer_store');
      const darkerBeerColor = '#f59e0b';

      const confirmations = marker.confirmations?.length || 0;
      const cancellations = marker.cancellations?.length || 0;

      let opacity = 1.0;
      if (cancellations > confirmations) {
        const diff = cancellations - confirmations;
        opacity = Math.max(0.3, 1.0 - (diff * 0.15));
      }

      markerElement.innerHTML = `
        <div class="relative cursor-pointer group" style="opacity: ${opacity};">
          <div class="relative w-18 h-18 transform transition-all duration-300 group-hover:scale-110">
            <svg viewBox="0 0 100 120" class="w-full h-full drop-shadow-xl">
              <defs>
                <linearGradient id="beer-gradient-${timestamp}" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style="stop-color:#fef3c7;stop-opacity:1" />
                  <stop offset="30%" style="stop-color:${beerColor};stop-opacity:1" />
                  <stop offset="70%" style="stop-color:${darkerBeerColor};stop-opacity:1" />
                  <stop offset="100%" style="stop-color:#d97706;stop-opacity:1" />
                </linearGradient>
                <linearGradient id="beer-liquid-${timestamp}" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style="stop-color:#fbbf24;stop-opacity:0.9" />
                  <stop offset="100%" style="stop-color:#f59e0b;stop-opacity:1" />
                </linearGradient>
                <linearGradient id="foam-gradient-${timestamp}" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style="stop-color:#ffffff;stop-opacity:1" />
                  <stop offset="100%" style="stop-color:#fef3c7;stop-opacity:0.95" />
                </linearGradient>
                <filter id="beer-shadow-${timestamp}">
                  <feDropShadow dx="0" dy="4" stdDeviation="5" flood-opacity="0.5"/>
                </filter>
                <filter id="beer-glow-${timestamp}">
                  <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>

              <!-- Основа метки -->
              <path d="M50 10 C70 10 85 25 85 45 C85 65 50 110 50 110 C50 110 15 65 15 45 C15 25 30 10 50 10 Z"
                    fill="url(#beer-gradient-${timestamp})"
                    stroke="${darkerBeerColor}"
                    stroke-width="3"
                    filter="url(#beer-shadow-${timestamp})"/>

              <!-- Белый фон для иконки -->
              <circle cx="50" cy="45" r="24" fill="#ffffff" opacity="0.95"/>

              <!-- Пивная кружка -->
              <g transform="translate(50, 45)">
                <!-- Тело кружки -->
                <rect x="-12" y="-8" width="24" height="20" rx="2"
                      fill="url(#beer-liquid-${timestamp})"
                      stroke="${darkerBeerColor}"
                      stroke-width="1.5"
                      filter="url(#beer-glow-${timestamp})"/>

                <!-- Пена сверху (волнистая) -->
                <path d="M-12 -8 Q-10 -12 -6 -10 Q-2 -12 2 -10 Q6 -12 10 -10 Q14 -8 12 -8 Z"
                      fill="url(#foam-gradient-${timestamp})"
                      stroke="#fef3c7"
                      stroke-width="1"/>

                <!-- Пузырьки в пене -->
                <circle cx="-8" cy="-10" r="1.5" fill="#ffffff" opacity="0.9"/>
                <circle cx="-2" cy="-11" r="2" fill="#ffffff" opacity="0.9"/>
                <circle cx="5" cy="-10" r="1.5" fill="#ffffff" opacity="0.9"/>
                <circle cx="8" cy="-9" r="1" fill="#ffffff" opacity="0.9"/>

                <!-- Ручка кружки -->
                <path d="M12 -5 Q18 -5 18 0 Q18 5 12 5"
                      fill="none"
                      stroke="${darkerBeerColor}"
                      stroke-width="2.5"
                      stroke-linecap="round"/>
                <path d="M12 -4 Q17 -4 17 0 Q17 4 12 4"
                      fill="none"
                      stroke="#fbbf24"
                      stroke-width="1"
                      opacity="0.6"/>

                <!-- Пузырьки в пиве (анимированные) -->
                <circle cx="-6" cy="2" r="1.2" fill="#fef3c7" opacity="0.7">
                  <animate attributeName="cy" values="2;-6;2" dur="2.5s" repeatCount="indefinite"/>
                  <animate attributeName="opacity" values="0.7;0;0.7" dur="2.5s" repeatCount="indefinite"/>
                </circle>
                <circle cx="0" cy="4" r="1.5" fill="#fef3c7" opacity="0.7">
                  <animate attributeName="cy" values="4;-6;4" dur="3s" repeatCount="indefinite"/>
                  <animate attributeName="opacity" values="0.7;0;0.7" dur="3s" repeatCount="indefinite"/>
                </circle>
                <circle cx="5" cy="3" r="1" fill="#fef3c7" opacity="0.7">
                  <animate attributeName="cy" values="3;-6;3" dur="2.8s" repeatCount="indefinite"/>
                  <animate attributeName="opacity" values="0.7;0;0.7" dur="2.8s" repeatCount="indefinite"/>
                </circle>

                <!-- Блики на кружке -->
                <ellipse cx="-7" cy="-2" rx="3" ry="6" fill="#ffffff" opacity="0.3"/>
                <rect x="-10" y="0" width="2" height="8" fill="#ffffff" opacity="0.2" rx="1"/>
              </g>

              <!-- Часы работы -->
              <text x="50" y="72" font-family="Arial Black" font-size="9" font-weight="bold"
                    text-anchor="middle" fill="${darkerBeerColor}">${
                marker.workingHours === 'until_01' ? 'до 1:00' :
                marker.workingHours === 'until_02' ? 'до 2:00' :
                marker.workingHours === 'until_03' ? 'до 3:00' :
                marker.workingHours === 'until_04' ? 'до 4:00' :
                marker.workingHours === 'until_05' ? 'до 5:00' :
                '24/7'
              }</text>

              <!-- Точка указателя -->
              <circle cx="50" cy="110" r="2" fill="${darkerBeerColor}" opacity="0.9"/>

              <!-- Декоративная рамка -->
              <circle cx="50" cy="45" r="24" fill="none" stroke="#fbbf24" stroke-width="2" opacity="0.6"/>
            </svg>
          </div>
          <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900/90 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none z-50 shadow-lg">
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
      const timestamp = Date.now();
      const otherColor = getMarkerColor('other');
      const darkerOtherColor = otherColor + (otherColor.endsWith('88') ? '' : '88');
      markerElement.innerHTML = `
        <div class="relative cursor-pointer group">
          <div class="relative w-16 h-18 transform transition-all duration-300 group-hover:scale-110">
            <svg viewBox="0 0 100 120" class="w-full h-full drop-shadow-xl">
              <defs>
                <linearGradient id="other-pin-${timestamp}" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style="stop-color:#60a5fa;stop-opacity:1" />
                  <stop offset="50%" style="stop-color:#3b82f6;stop-opacity:1" />
                  <stop offset="100%" style="stop-color:#2563eb;stop-opacity:1" />
                </linearGradient>
                <linearGradient id="other-inner-${timestamp}" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style="stop-color:#ffffff;stop-opacity:1" />
                  <stop offset="100%" style="stop-color:#dbeafe;stop-opacity:1" />
                </linearGradient>
                <filter id="other-shadow-${timestamp}">
                  <feDropShadow dx="0" dy="4" stdDeviation="5" flood-opacity="0.4" flood-color="#1e3a8a"/>
                </filter>
              </defs>

              <!-- Основа пина -->
              <path d="M50 10 C70 10 85 25 85 45 C85 65 50 105 50 105 C50 105 15 65 15 45 C15 25 30 10 50 10 Z"
                    fill="url(#other-pin-${timestamp})"
                    stroke="#1e40af"
                    stroke-width="2.5"
                    filter="url(#other-shadow-${timestamp})"/>

              <!-- Внутренний круг -->
              <circle cx="50" cy="45" r="22" fill="url(#other-inner-${timestamp})"/>

              <!-- Иконка флага -->
              <g transform="translate(50, 45)">
                <!-- Флагшток -->
                <rect x="-1.5" y="-12" width="3" height="28" rx="1.5" fill="#1e40af"/>

                <!-- Флаг -->
                <path d="M0 -12 L16 -8 L16 2 L0 -2 Z"
                      fill="#3b82f6"
                      stroke="#1e40af"
                      stroke-width="1"/>

                <!-- Детали флага -->
                <circle cx="8" cy="-5" r="2" fill="#ffffff" opacity="0.7"/>
              </g>

              <!-- Точка внизу -->
              <circle cx="50" cy="105" r="2.5" fill="#1e40af" opacity="0.9"/>

              <!-- Внутренняя граница круга -->
              <circle cx="50" cy="45" r="22"
                      fill="none"
                      stroke="#3b82f6"
                      stroke-width="2"
                      opacity="0.5"/>

              <!-- Акцент на верхушке пина -->
              <circle cx="50" cy="10" r="4" fill="#60a5fa" opacity="0.8"/>
            </svg>
          </div>

          <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900/95 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap pointer-events-none z-50 shadow-xl border border-blue-400/30">
            <div class="flex items-center gap-2">
              <span class="text-blue-300 text-lg">🚩</span>
              <span class="font-bold">${t('marker.tooltip.other')}</span>
            </div>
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
      attributionControl: false,
    });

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

      const expandAttribution = () => {
        container.style.width = 'auto';
        container.style.height = 'auto';
        container.style.borderRadius = '4px';
        container.style.overflow = 'visible';
        textContainer.style.display = 'block';
        button.style.display = 'none';
      };

      button.addEventListener('click', expandAttribution);

      if (attributionCollapseTimeoutRef.current) {
        clearTimeout(attributionCollapseTimeoutRef.current);
      }
      attributionCollapseTimeoutRef.current = setTimeout(() => {
        collapseAttribution();
      }, 3000);

      mapContainer.current?.appendChild(container);

      return container;
    };

    createCustomAttribution();

    map.current.addControl(new maplibregl.NavigationControl(), "top-right");

    const geolocateControl = new maplibregl.GeolocateControl({
      positionOptions: {
        enableHighAccuracy: true,
        timeout: 6000,
        maximumAge: 60000,
      },
      trackUserLocation: false,
      showUserLocation: true,
      showAccuracyCircle: false,
    });

    geolocateControlRef.current = geolocateControl;

    const originalGeolocate = geolocateControl.trigger.bind(geolocateControl);
    geolocateControl.trigger = () => {
      if (isCreatingRoute) {
        toast.info(t('map.geolocation_disabled_route_creation'));
        return false;
      }
      return originalGeolocate();
    };

    geolocateControl.on('geolocate', (e) => {
      if (isCreatingRoute) {
        e.preventDefault?.();
        return false;
      }
    });

    map.current.addControl(geolocateControl, "top-right");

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

    window.addEventListener('cityChanged', handleCityChange as EventListener);

    const setupMapLayers = () => {
      if (!map.current) return;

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

    map.current.on("load", setupMapLayers);
    map.current.on("styledata", setupMapLayers);

    map.current.on("click", (e) => {
      const { lng, lat } = e.lngLat;

      if (isCreatingRouteRef.current && onRoutePointAddRef.current) {
        onRoutePointAddRef.current({ lat, lng });
        return;
      }

      setClickPosition({ lat, lng });
      if (isAuthenticatedRef.current) {
        if (modalTimeoutRef.current) {
          clearTimeout(modalTimeoutRef.current);
          modalTimeoutRef.current = null;
        }

        if (temporaryMarkerRef.current) {
          temporaryMarkerRef.current.remove();
          temporaryMarkerRef.current = null;
        }

        const showModal = () => {
          if (modalTimeoutRef.current) {
            clearTimeout(modalTimeoutRef.current);
            modalTimeoutRef.current = null;
          }
          setShowAddMarker(true);
        };

        const tempMarkerElement = createTemporaryMarkerElement(showModal);
        const tempMarker = new maplibregl.Marker({
          element: tempMarkerElement,
          anchor: 'center',
          offset: [0, -25]
        })
          .setLngLat([lng, lat])
          .addTo(map.current!);

        temporaryMarkerRef.current = tempMarker;

        toast.info("Метка установлена! Нажмите кнопку или подождите 8 сек...", {
          duration: 8000
        });

        modalTimeoutRef.current = setTimeout(() => {
          setShowAddMarker(true);
          modalTimeoutRef.current = null;
        }, 8000);
      } else {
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
      window.removeEventListener('cityChanged', handleCityChange as EventListener);
      if (modalTimeoutRef.current) {
        clearTimeout(modalTimeoutRef.current);
        modalTimeoutRef.current = null;
      }
      if (temporaryMarkerRef.current) {
        temporaryMarkerRef.current.remove();
        temporaryMarkerRef.current = null;
      }
      if (attributionCollapseTimeoutRef.current) {
        clearTimeout(attributionCollapseTimeoutRef.current);
        attributionCollapseTimeoutRef.current = null;
      }
      if (attributionContainerRef.current) {
        attributionContainerRef.current.remove();
        attributionContainerRef.current = null;
      }
      if (routeAbortControllerRef.current) {
        routeAbortControllerRef.current.abort();
        routeAbortControllerRef.current = null;
      }
      if (viewingRouteAbortControllerRef.current) {
        viewingRouteAbortControllerRef.current.abort();
        viewingRouteAbortControllerRef.current = null;
      }
    };
  }, [userLocation]);

  useEffect(() => {
    if (!map.current) return;

    try {
      const newStyle = getMapStyleUrl();
      map.current.setStyle(newStyle);

      // Don't show toast on initial map load
      if (!isInitialMapLoad.current) {
        const styleName = t(`map.style.${mapStyle}`);
        toast.success(t('map.switched_to', { style: styleName }));
      } else {
        isInitialMapLoad.current = false;
      }
    } catch (error) {
      console.error('Error updating map style:', error);
      toast.error(t('map.style_error'));
    }
  }, [mapStyle, getMapStyleUrl, t]);

  useEffect(() => {
    if (!geolocateControlRef.current) return;

    if (isCreatingRoute) {
      const control = geolocateControlRef.current as any;
      if (control._watchState === 'ACTIVE_LOCK') {
        control._watchState = 'BACKGROUND';
        control._geolocateButton?.classList.remove('maplibregl-ctrl-geolocate-active');
        control._geolocateButton?.classList.remove('maplibregl-ctrl-geolocate-active-error');
      }
    }
  }, [isCreatingRoute]);

  useEffect(() => {
    if (!map.current) return;

    if (routeAbortControllerRef.current) {
      routeAbortControllerRef.current.abort();
    }
    routeAbortControllerRef.current = new AbortController();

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

    routeMarkersRef.current.forEach((marker) => marker.remove());
    routeMarkersRef.current = [];

    if (isCreatingRoute && routePoints.length > 0) {
      routePoints.forEach((point, index) => {
        const el = document.createElement("div");
        el.className = "route-point-marker";
        el.innerHTML = `
          <div class="relative group">
            ${index === routePoints.length - 1 ? '<div class="absolute inset-0 rounded-full bg-blue-400 animate-ping opacity-30"></div>' : ''}
            <div class="relative w-10 h-10 transform transition-all duration-200 group-hover:scale-110">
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
                <circle cx="20" cy="20" r="18" fill="white" filter="url(#route-shadow-${Date.now()}-${index})"/>
                <circle cx="20" cy="20" r="16" fill="url(#route-gradient-${Date.now()}-${index})"/>
                <circle cx="20" cy="20" r="12" fill="white" opacity="0.95"/>
                <text x="20" y="20" font-family="Arial, sans-serif" font-size="14" font-weight="bold"
                      text-anchor="middle" dominant-baseline="middle" fill="#2563eb">
                  ${index + 1}
                </text>
              </svg>
            </div>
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

      if (routePoints.length >= 2) {
        const straightLineCoordinates = routePoints.map((point) => [point.lng, point.lat]);
        updateRouteLine(straightLineCoordinates);

        const timeoutId = setTimeout(() => {
          if (routeAbortControllerRef.current && !routeAbortControllerRef.current.signal.aborted) {
            getRouteFromOSRM(routePoints, routeAbortControllerRef.current.signal).then(
              (result) => {
                if (result.success && result.coordinates && result.coordinates.length > 0) {
                  updateRouteLine(result.coordinates);
                }
              }
            ).catch((error) => {
              console.warn("OSRM request failed:", error);
            });
          }
        }, 300);

        return () => {
          clearTimeout(timeoutId);
        };
      } else {
        updateRouteLine([]);
      }
    } else if (!isCreatingRoute) {
      updateRouteLine([]);
    }

    return () => {
      if (routeAbortControllerRef.current) {
        routeAbortControllerRef.current.abort();
        routeAbortControllerRef.current = null;
      }
    };
  }, [routePoints, isCreatingRoute]);

  useEffect(() => {
    if (!map.current) return;

    if (viewingRouteAbortControllerRef.current) {
      viewingRouteAbortControllerRef.current.abort();
    }
    viewingRouteAbortControllerRef.current = new AbortController();

    viewRouteMarkersRef.current.forEach((marker) => marker.remove());
    viewRouteMarkersRef.current = [];

    const updateViewingRouteLine = (coordinates: number[][], color?: string) => {
      if (!map.current) {
        console.warn("❌ Cannot update viewing route line: map not available");
        return;
      }

      if (coordinates.length === 0) {
        if (map.current.getLayer("viewing-route")) {
          map.current.removeLayer("viewing-route");
        }
        if (map.current.getSource("viewing-route")) {
          map.current.removeSource("viewing-route");
        }
        return;
      }

      const checkAndUpdateLayer = () => {
        if (!map.current) return;

        const source = map.current.getSource("viewing-route") as maplibregl.GeoJSONSource;
        if (source) {
          source.setData({
            type: "Feature",
            properties: {},
            geometry: {
              type: "LineString",
              coordinates: coordinates,
            },
          });

          if (color && map.current.getLayer("viewing-route")) {
            map.current.setPaintProperty("viewing-route", "line-color", color);
            map.current.setPaintProperty("viewing-route", "line-width", 6);
            map.current.setPaintProperty("viewing-route", "line-opacity", 0.9);
          }
        } else {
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
            }
          }
        }
      };

      if (map.current.loaded()) {
        checkAndUpdateLayer();
      } else {
        map.current.once('load', checkAndUpdateLayer);
      }
    };

    if (viewingRoute && viewingRoute.points.length > 0) {
      viewingRoute.points.forEach((point, index) => {
        const el = document.createElement("div");
        el.className = "view-route-point-marker";
        const routeColor = viewingRoute.color || "#ef4444";
        el.innerHTML = `
          <div class="relative group">
            <div class="relative w-10 h-10 transform transition-all duration-200 group-hover:scale-110">
              <svg viewBox="0 0 40 40" class="w-full h-full">
                <defs>
                  <filter id="view-route-shadow-${Date.now()}-${index}">
                    <feDropShadow dx="0" dy="1" stdDeviation="2" flood-opacity="0.4"/>
                  </filter>
                </defs>
                <circle cx="20" cy="20" r="18" fill="white" filter="url(#view-route-shadow-${Date.now()}-${index})"/>
                <circle cx="20" cy="20" r="16" fill="${routeColor}"/>
                <circle cx="20" cy="20" r="12" fill="white" opacity="0.95"/>
                <text x="20" y="20" font-family="Arial, sans-serif" font-size="14" font-weight="bold"
                      text-anchor="middle" dominant-baseline="middle" fill="${routeColor}">
                  ${index + 1}
                </text>
                <circle cx="20" cy="20" r="16" fill="none" stroke="white" stroke-width="0.5" opacity="0.5"/>
              </svg>
            </div>
            <div class="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900/90 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none z-40 shadow-lg">
              ${viewingRoute.name} - Точка ${index + 1}
            </div>
          </div>
        `;

        const marker = new maplibregl.Marker({ element: el })
          .setLngLat([point.lng, point.lat])
          .addTo(map.current!);

        viewRouteMarkersRef.current.push(marker);
      });

      if (viewingRoute.points.length >= 2) {
        const straightLineCoordinates = viewingRoute.points.map((point) => [point.lng, point.lat]);
        updateViewingRouteLine(straightLineCoordinates, viewingRoute.color || "#ef4444");

        if (!viewingRouteAbortControllerRef.current) {
          viewingRouteAbortControllerRef.current = new AbortController();
        }

        getRouteFromOSRM(viewingRoute.points, viewingRouteAbortControllerRef.current.signal).then(
          (result) => {
            if (result.success && result.coordinates && result.coordinates.length > 0) {
              updateViewingRouteLine(result.coordinates, viewingRoute.color || "#ef4444");
            }
          }
        ).catch((error) => {
          console.warn("❌ OSRM request for viewing route failed:", error);
        });

        if (!isInitialViewingRouteLoad.current) {
          const bounds = new maplibregl.LngLatBounds();
          viewingRoute.points.forEach((point) => {
            bounds.extend([point.lng, point.lat]);
          });
          map.current!.fitBounds(bounds, { padding: 50 });
          isInitialViewingRouteLoad.current = true;
        }
      }
    } else {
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

  useEffect(() => {
    if (!map.current) return;

    Object.values(markersRef.current).forEach((marker) => marker.remove());
    markersRef.current = {};

    markers.forEach((markerData) => {
      const markerElement = createMarkerElement(markerData);

      const marker = new maplibregl.Marker({
        element: markerElement,
        anchor: 'center',
        offset: [0, -25]
      })
        .setLngLat([markerData.lng, markerData.lat])
        .addTo(map.current!);

      markersRef.current[markerData.id] = marker;
    });

    localStorage.setItem('currentMarkers', JSON.stringify(markers));
  }, [markers, onMarkerClick, createMarkerElement]);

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

    if (modalTimeoutRef.current) {
      clearTimeout(modalTimeoutRef.current);
      modalTimeoutRef.current = null;
    }

    if (temporaryMarkerRef.current) {
      temporaryMarkerRef.current.remove();
      temporaryMarkerRef.current = null;
    }

    setShowAddMarker(false);
    setClickPosition(null);
  };

  const handleCancelAddMarker = () => {
    if (modalTimeoutRef.current) {
      clearTimeout(modalTimeoutRef.current);
      modalTimeoutRef.current = null;
    }

    if (temporaryMarkerRef.current) {
      temporaryMarkerRef.current.remove();
      temporaryMarkerRef.current = null;
    }

    setShowAddMarker(false);
    setClickPosition(null);
  };

  const handleMarkerConfirm = useCallback(async (markerId: string) => {
    const marker = markers.find(m => m.id === markerId);
    if (!marker || !user) return;

    try {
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

        const updatedMarker = {
          ...marker,
          confirmations: data.confirmations || [],
          cancellations: data.cancellations || []
        };

        const updatedMarkers = markers.map(m =>
          m.id === markerId ? updatedMarker : m
        );

        localStorage.setItem('markers', JSON.stringify(updatedMarkers));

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

        onMarkerClick(updatedMarker);

        toast.success('Метка подтверждена');

        addXP(10, 'Подтверждение метки');
        updateQuestProgress('daily_confirmations', 1);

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

  const handleMarkerCancel = useCallback(async (markerId: string, reason?: string) => {
    const marker = markers.find(m => m.id === markerId);
    if (!marker || !user) return;

    try {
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

        const updatedMarker = {
          ...marker,
          confirmations: data.confirmations || [],
          cancellations: data.cancellations || []
        };

        const updatedMarkers = markers.map(m =>
          m.id === markerId ? updatedMarker : m
        );

        localStorage.setItem('markers', JSON.stringify(updatedMarkers));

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

        onMarkerClick(updatedMarker);

        toast.success('Отмена метки зарегистрирована');

        addXP(5, 'Отмена метки');
        updateQuestProgress('daily_confirmations', 1);
      } else {
        throw new Error('Failed to cancel');
      }
    } catch (error) {
      console.error('Error cancelling marker:', error);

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

        .maplibregl-ctrl-bottom-left,
        .maplibregl-ctrl-attrib {
          display: none !important;
        }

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
