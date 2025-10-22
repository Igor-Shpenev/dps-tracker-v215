"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';

type MapStyle = 'standard' | 'satellite' | 'dark' | 'outdoors' | 'streets';

interface MapSettingsContextType {
  mapStyle: MapStyle;
  setMapStyle: (style: MapStyle) => void;
  getMapStyleUrl: () => any; // MapLibre style object
}

const MapSettingsContext = createContext<MapSettingsContextType | undefined>(undefined);

export function MapSettingsProvider({ children }: { children: React.ReactNode }) {
  const [mapStyle, setMapStyle] = useState<MapStyle>('standard');
  const [mounted, setMounted] = useState(false);

  // Загружаем настройки из localStorage при инициализации
  useEffect(() => {
    const savedMapStyle = localStorage.getItem('mapStyle') as MapStyle;
    if (savedMapStyle && ['standard', 'satellite', 'dark', 'outdoors', 'streets'].includes(savedMapStyle)) {
      setMapStyle(savedMapStyle);
    }
    setMounted(true);
  }, []);

  // Сохраняем настройки в localStorage
  useEffect(() => {
    if (mounted) {
      localStorage.setItem('mapStyle', mapStyle);
    }
  }, [mapStyle, mounted]);

  // Функция для получения конфигурации стиля карты
  const getMapStyleUrl = () => {
    switch (mapStyle) {
      case 'standard':
        return {
          version: 8,
          sources: {
            "osm": {
              type: "raster",
              tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
              attribution: "© OpenStreetMap contributors",
            },
          },
          layers: [
            {
              id: "osm-tiles",
              type: "raster",
              source: "osm",
              minzoom: 0,
              maxzoom: 22,
            },
          ],
        };
      case 'satellite':
        return {
          version: 8,
          sources: {
            "satellite": {
              type: "raster",
              tiles: [
                "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              ],
              tileSize: 256,
              attribution: "© Esri, Maxar, Earthstar Geographics",
            },
          },
          layers: [
            {
              id: "satellite-tiles",
              type: "raster",
              source: "satellite",
              minzoom: 0,
              maxzoom: 22,
            },
          ],
        };
      case 'outdoors':
        return {
          version: 8,
          sources: {
            "outdoors": {
              type: "raster",
              tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
              attribution: "© OpenStreetMap contributors",
            },
          },
          layers: [
            {
              id: "outdoors-tiles",
              type: "raster",
              source: "outdoors",
              minzoom: 0,
              maxzoom: 19,
            },
          ],
        };
      case 'streets':
        return {
          version: 8,
          sources: {
            "streets": {
              type: "raster",
              tiles: ["https://tile.openstreetmap.de/{z}/{x}/{y}.png"],
              tileSize: 256,
              attribution: "© OpenStreetMap Deutschland © OpenStreetMap contributors",
            },
          },
          layers: [
            {
              id: "streets-tiles",
              type: "raster",
              source: "streets",
              minzoom: 0,
              maxzoom: 18,
            },
          ],
        };
      case 'dark':
        return {
          version: 8,
          sources: {
            "dark": {
              type: "raster",
              tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
              attribution: "© OpenStreetMap contributors",
            },
          },
          layers: [
            {
              id: "dark-tiles",
              type: "raster",
              source: "dark",
              minzoom: 0,
              maxzoom: 19,
            },
          ],
        };
      default:
        return {
          version: 8,
          sources: {
            "osm": {
              type: "raster",
              tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
              attribution: "© OpenStreetMap contributors",
            },
          },
          layers: [
            {
              id: "osm-tiles",
              type: "raster",
              source: "osm",
              minzoom: 0,
              maxzoom: 22,
            },
          ],
        };
    }
  };

  const contextValue = {
    mapStyle,
    setMapStyle: (style: MapStyle) => setMapStyle(style),
    getMapStyleUrl,
  };

  return (
    <MapSettingsContext.Provider value={contextValue}>
      {children}
    </MapSettingsContext.Provider>
  );
}

export function useMapSettings() {
  const context = useContext(MapSettingsContext);
  if (context === undefined) {
    throw new Error('useMapSettings must be used within a MapSettingsProvider');
  }
  return context;
}
