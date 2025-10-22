"use client";

import React, { useState, useEffect } from 'react';
import { Filter, CheckCircle, AlertCircle, Info, Beer } from 'lucide-react';
import { useI18n } from '../lib/i18n-context';
import { Slider } from './ui/slider';
import { Switch } from './ui/switch';
import { Label } from './ui/label';
import { Button } from './ui/button';

export interface MarkerFilterSettings {
  enabled: boolean;
  minReliability: number; // 0-100
  hideUnconfirmed: boolean;
  hideHighlyCancelled: boolean;
  minConfirmations: number;
  maxCancellations: number;
  // Type filters
  showOnlyBeerStores: boolean;
  markerTypes: {
    dps: boolean;
    accident: boolean;
    sos: boolean;
    beer_store: boolean;
    other: boolean;
  };
}

interface MarkerReliabilityFilterProps {
  onFilterChange: (settings: MarkerFilterSettings) => void;
  markerCount?: number;
  filteredCount?: number;
}

export function MarkerReliabilityFilter({
  onFilterChange,
  markerCount = 0,
  filteredCount = 0
}: MarkerReliabilityFilterProps) {
  const { t } = useI18n();
  const [settings, setSettings] = useState<MarkerFilterSettings>(() => {
    // Load saved settings from localStorage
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

  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    // Save settings to localStorage
    localStorage.setItem('markerFilterSettings', JSON.stringify(settings));
    onFilterChange(settings);
  }, [settings, onFilterChange]);

  const updateSetting = (key: keyof MarkerFilterSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const getReliabilityLabel = (value: number) => {
    if (value >= 80) return { text: t('filter.reliability.very_high'), color: 'text-green-600' };
    if (value >= 60) return { text: t('filter.reliability.high'), color: 'text-blue-600' };
    if (value >= 40) return { text: t('filter.reliability.medium'), color: 'text-yellow-600' };
    if (value >= 20) return { text: t('filter.reliability.low'), color: 'text-orange-600' };
    return { text: t('filter.reliability.very_low'), color: 'text-red-600' };
  };

  const reliabilityLabel = getReliabilityLabel(settings.minReliability);
  const hiddenCount = markerCount - filteredCount;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
      {/* Header */}
      <div
        className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${settings.enabled ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'}`}>
            <Filter className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-medium">{t('filter.reliability.title')}</h3>
            {settings.enabled && (
              <p className="text-sm text-gray-500">
                {t('filter.reliability.shown', { filtered: filteredCount, total: markerCount })}
              </p>
            )}
          </div>
        </div>

        <Switch
          checked={settings.enabled}
          onCheckedChange={(checked) => updateSetting('enabled', checked)}
          onClick={(e) => e.stopPropagation()}
        />
      </div>

      {/* Expanded Content */}
      {expanded && (
        <div className="border-t border-gray-200 dark:border-gray-700 p-4 space-y-4">
          {/* Minimum Reliability Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm">{t('filter.reliability.min_reliability')}</Label>
              <span className={`text-sm font-medium ${reliabilityLabel.color}`}>
                {settings.minReliability}% ({reliabilityLabel.text})
              </span>
            </div>
            <Slider
              value={[settings.minReliability]}
              onValueChange={([value]: number[]) => updateSetting('minReliability', value)}
              min={0}
              max={100}
              step={10}
              disabled={!settings.enabled}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500">
              <span>0%</span>
              <span>50%</span>
              <span>100%</span>
            </div>
          </div>

          {/* Hide Unconfirmed */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-gray-500" />
              <Label htmlFor="hide-unconfirmed" className="text-sm cursor-pointer">
                Скрыть неподтвержденные метки
              </Label>
            </div>
            <Switch
              id="hide-unconfirmed"
              checked={settings.hideUnconfirmed}
              onCheckedChange={(checked) => updateSetting('hideUnconfirmed', checked)}
              disabled={!settings.enabled}
            />
          </div>

          {/* Hide Highly Cancelled */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500" />
              <Label htmlFor="hide-cancelled" className="text-sm cursor-pointer">
                {t('filter.reliability.hide_cancelled')}
              </Label>
            </div>
            <Switch
              id="hide-cancelled"
              checked={settings.hideHighlyCancelled}
              onCheckedChange={(checked) => updateSetting('hideHighlyCancelled', checked)}
              disabled={!settings.enabled}
            />
          </div>

          {/* Divider */}
          <div className="border-t border-gray-200 dark:border-gray-700 my-4" />

          {/* Quick Filter: Beer Stores Only */}
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border-2 border-amber-200 dark:border-amber-700">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-100 dark:bg-amber-800 rounded-lg">
                  <Beer className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <Label htmlFor="beer-only" className="text-sm font-medium cursor-pointer">
                    🍺 Только магазины пива
                  </Label>
                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                    Показать только круглосуточные магазины пива
                  </p>
                </div>
              </div>
              <Switch
                id="beer-only"
                checked={settings.showOnlyBeerStores}
                onCheckedChange={(checked) => {
                  updateSetting('showOnlyBeerStores', checked);
                  if (checked) {
                    // When enabling beer-only mode, disable all other types
                    updateSetting('markerTypes', {
                      dps: false,
                      accident: false,
                      sos: false,
                      beer_store: true,
                      other: false
                    });
                  } else {
                    // When disabling, enable all types
                    updateSetting('markerTypes', {
                      dps: true,
                      accident: true,
                      sos: true,
                      beer_store: true,
                      other: true
                    });
                  }
                }}
                disabled={!settings.enabled}
              />
            </div>

            {/* Individual Type Filters */}
            {!settings.showOnlyBeerStores && (
              <div className="space-y-2">
                <Label className="text-sm text-gray-600 dark:text-gray-400">
                  Фильтр по типам меток:
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700/50 rounded">
                    <Label htmlFor="type-dps" className="text-xs cursor-pointer flex items-center gap-1">
                      👮 ДПС
                    </Label>
                    <Switch
                      id="type-dps"
                      checked={settings.markerTypes.dps}
                      onCheckedChange={(checked) => updateSetting('markerTypes', { ...settings.markerTypes, dps: checked })}
                      disabled={!settings.enabled}
                    />
                  </div>

                  <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700/50 rounded">
                    <Label htmlFor="type-accident" className="text-xs cursor-pointer flex items-center gap-1">
                      🚗 ДТП
                    </Label>
                    <Switch
                      id="type-accident"
                      checked={settings.markerTypes.accident}
                      onCheckedChange={(checked) => updateSetting('markerTypes', { ...settings.markerTypes, accident: checked })}
                      disabled={!settings.enabled}
                    />
                  </div>

                  <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700/50 rounded">
                    <Label htmlFor="type-sos" className="text-xs cursor-pointer flex items-center gap-1">
                      🆘 SOS
                    </Label>
                    <Switch
                      id="type-sos"
                      checked={settings.markerTypes.sos}
                      onCheckedChange={(checked) => updateSetting('markerTypes', { ...settings.markerTypes, sos: checked })}
                      disabled={!settings.enabled}
                    />
                  </div>

                  <div className="flex items-center justify-between p-2 bg-amber-50 dark:bg-amber-900/30 rounded border border-amber-200 dark:border-amber-700">
                    <Label htmlFor="type-beer" className="text-xs cursor-pointer flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                      🍺 Пиво
                    </Label>
                    <Switch
                      id="type-beer"
                      checked={settings.markerTypes.beer_store}
                      onCheckedChange={(checked) => updateSetting('markerTypes', { ...settings.markerTypes, beer_store: checked })}
                      disabled={!settings.enabled}
                    />
                  </div>

                  <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700/50 rounded col-span-2">
                    <Label htmlFor="type-other" className="text-xs cursor-pointer flex items-center gap-1">
                      ⚠️ Другое
                    </Label>
                    <Switch
                      id="type-other"
                      checked={settings.markerTypes.other}
                      onCheckedChange={(checked) => updateSetting('markerTypes', { ...settings.markerTypes, other: checked })}
                      disabled={!settings.enabled}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Minimum Confirmations */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm">{t('filter.reliability.min_confirmations')}</Label>
              <span className="text-sm font-medium text-green-600">
                {settings.minConfirmations}
              </span>
            </div>
            <Slider
              value={[settings.minConfirmations]}
              onValueChange={([value]: number[]) => updateSetting('minConfirmations', value)}
              min={0}
              max={10}
              step={1}
              disabled={!settings.enabled}
              className="w-full"
            />
          </div>

          {/* Maximum Cancellations */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm">{t('filter.reliability.max_cancellations')}</Label>
              <span className="text-sm font-medium text-red-600">
                {settings.maxCancellations}
              </span>
            </div>
            <Slider
              value={[settings.maxCancellations]}
              onValueChange={([value]: number[]) => updateSetting('maxCancellations', value)}
              min={0}
              max={10}
              step={1}
              disabled={!settings.enabled}
              className="w-full"
            />
          </div>

          {/* Info Box */}
          {settings.enabled && hiddenCount > 0 && (
            <div className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
              <Info className="w-4 h-4 text-amber-600 mt-0.5" />
              <div className="text-sm text-amber-700 dark:text-amber-300">
                <p className="font-medium">{t('filter.reliability.hidden_count', { count: hiddenCount })}</p>
                <p className="text-xs mt-1">
                  {t('filter.reliability.hidden_description')}
                </p>
              </div>
            </div>
          )}

          {/* Preset Buttons */}
          <div className="flex gap-2 pt-2">
            <button
              onClick={() => setSettings({
                enabled: true,
                minReliability: 0,
                hideUnconfirmed: false,
                hideHighlyCancelled: false,
                minConfirmations: 0,
                maxCancellations: 100,
                showOnlyBeerStores: false,
                markerTypes: {
                  dps: true,
                  accident: true,
                  sos: true,
                  beer_store: true,
                  other: true
                }
              })}
              className="flex-1 px-3 py-2 text-sm bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-lg transition-colors"
              disabled={!settings.enabled}
            >
              {t('filter.reliability.show_all')}
            </button>
            <button
              onClick={() => setSettings({
                enabled: true,
                minReliability: 50,
                hideUnconfirmed: false,
                hideHighlyCancelled: true,
                minConfirmations: 1,
                maxCancellations: 3,
                showOnlyBeerStores: false,
                markerTypes: {
                  dps: true,
                  accident: true,
                  sos: true,
                  beer_store: true,
                  other: true
                }
              })}
              className="flex-1 px-3 py-2 text-sm bg-blue-100 hover:bg-blue-200 dark:bg-blue-900/20 dark:hover:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-lg transition-colors"
              disabled={!settings.enabled}
            >
              {t('filter.reliability.medium_filter')}
            </button>
            <button
              onClick={() => setSettings({
                enabled: true,
                minReliability: 70,
                hideUnconfirmed: true,
                hideHighlyCancelled: true,
                minConfirmations: 2,
                maxCancellations: 1,
                showOnlyBeerStores: false,
                markerTypes: {
                  dps: true,
                  accident: true,
                  sos: true,
                  beer_store: true,
                  other: true
                }
              })}
              className="flex-1 px-3 py-2 text-sm bg-green-100 hover:bg-green-200 dark:bg-green-900/20 dark:hover:bg-green-900/30 text-green-700 dark:text-green-300 rounded-lg transition-colors"
              disabled={!settings.enabled}
            >
              {t('filter.reliability.strict_filter')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Helper function to calculate marker reliability score
export function calculateMarkerReliability(marker: any): number {
  const confirmations = marker.confirmations?.length || 0;
  const cancellations = marker.cancellations?.length || 0;
  const total = confirmations + cancellations;

  if (total === 0) return 50; // Default score for unvoted markers

  // Calculate base score
  let score = (confirmations / total) * 100;

  // Bonus for many confirmations
  if (confirmations >= 5) score += 10;
  else if (confirmations >= 3) score += 5;

  // Penalty for many cancellations
  if (cancellations >= 5) score -= 20;
  else if (cancellations >= 3) score -= 10;

  // Consider marker age (newer markers get slight bonus)
  const ageInHours = (Date.now() - marker.timestamp) / (1000 * 60 * 60);
  if (ageInHours < 1) score += 5;
  else if (ageInHours > 24) score -= 5;

  return Math.max(0, Math.min(100, Math.round(score)));
}

// Helper function to check if marker passes filter
export function markerPassesFilter(marker: any, settings: MarkerFilterSettings): boolean {
  if (!settings.enabled) return true;

  // Check marker type filters first
  if (settings.markerTypes) {
    const markerType = marker.type as 'dps' | 'accident' | 'sos' | 'beer_store' | 'other';
    if (!settings.markerTypes[markerType]) {
      return false;
    }
  }

  // If "show only beer stores" is enabled, only show beer stores
  if (settings.showOnlyBeerStores && marker.type !== 'beer_store') {
    return false;
  }

  const confirmations = marker.confirmations?.length || 0;
  const cancellations = marker.cancellations?.length || 0;
  const reliability = calculateMarkerReliability(marker);

  // Check minimum reliability
  if (reliability < settings.minReliability) return false;

  // Check unconfirmed
  if (settings.hideUnconfirmed && confirmations === 0) return false;

  // Check highly cancelled
  if (settings.hideHighlyCancelled && cancellations > 3) return false;

  // Check minimum confirmations
  if (confirmations < settings.minConfirmations) return false;

  // Check maximum cancellations
  if (cancellations > settings.maxCancellations) return false;

  return true;
}
