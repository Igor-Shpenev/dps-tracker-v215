"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface MarkerColors {
  dps: {
    post: string;
    patrol: string;
    camera: string;
    radar: string;
    checkpoint: string;
  };
  accident: string;
  other: string;
  beer_store: string;
  routes: string[];
}

export interface MarkerColorsContextType {
  colors: MarkerColors;
  setColors: (colors: MarkerColors) => void;
  updateMarkerColor: (type: keyof MarkerColors, subtype: string | undefined, color: string) => void;
  resetToDefaults: () => void;
  getMarkerColor: (type: string, subtype?: string) => string;
}

const defaultColors: MarkerColors = {
  dps: {
    post: '#1e40af', // blue-800
    patrol: '#dc2626', // red-600
    camera: '#059669', // emerald-600
    radar: '#7c3aed', // violet-600
    checkpoint: '#ea580c', // orange-600
  },
  accident: '#ef4444', // red-500
  other: '#f59e0b', // amber-500
  beer_store: '#fbbf24', // amber-400 (цвет пива)
  routes: [
    '#3b82f6', // blue-500
    '#ef4444', // red-500
    '#10b981', // emerald-500
    '#f59e0b', // amber-500
    '#8b5cf6', // violet-500
    '#ec4899', // pink-500
    '#06b6d4', // cyan-500
    '#f97316', // orange-500
  ],
};

const MarkerColorsContext = createContext<MarkerColorsContextType | undefined>(undefined);

export function MarkerColorsProvider({ children }: { children: ReactNode }) {
  const [colors, setColorsState] = useState<MarkerColors>(defaultColors);

  // Load colors from localStorage on mount
  useEffect(() => {
    const savedColors = localStorage.getItem('markerColors');
    if (savedColors) {
      try {
        const parsedColors = JSON.parse(savedColors);
        // Merge with defaults to ensure all properties exist
        const mergedColors = {
          ...defaultColors,
          ...parsedColors,
          dps: { ...defaultColors.dps, ...parsedColors.dps },
        };
        setColorsState(mergedColors);
      } catch (error) {
        console.error('Failed to parse saved marker colors:', error);
      }
    }
  }, []);

  const setColors = (newColors: MarkerColors) => {
    setColorsState(newColors);
    localStorage.setItem('markerColors', JSON.stringify(newColors));
  };

  const updateMarkerColor = (type: keyof MarkerColors, subtype: string | undefined, color: string) => {
    const newColors = { ...colors };

    if (type === 'dps' && subtype) {
      newColors.dps = { ...newColors.dps, [subtype]: color };
    } else if (type === 'accident' || type === 'other' || type === 'beer_store') {
      newColors[type] = color;
    }

    setColors(newColors);
  };

  const resetToDefaults = () => {
    setColors(defaultColors);
  };

  const getMarkerColor = (type: string, subtype?: string): string => {
    if (type === 'dps' && subtype && subtype in colors.dps) {
      return colors.dps[subtype as keyof typeof colors.dps];
    } else if (type === 'accident') {
      return colors.accident;
    } else if (type === 'other') {
      return colors.other;
    } else if (type === 'beer_store') {
      return colors.beer_store;
    }

    // Fallback to default colors
    return defaultColors.accident;
  };

  const value: MarkerColorsContextType = {
    colors,
    setColors,
    updateMarkerColor,
    resetToDefaults,
    getMarkerColor,
  };

  return (
    <MarkerColorsContext.Provider value={value}>
      {children}
    </MarkerColorsContext.Provider>
  );
}

export function useMarkerColors() {
  const context = useContext(MarkerColorsContext);
  if (context === undefined) {
    throw new Error('useMarkerColors must be used within a MarkerColorsProvider');
  }
  return context;
}
