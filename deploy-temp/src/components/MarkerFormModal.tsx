'use client';

import { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { X, MapPin, Car, AlertTriangle, Shield, Camera, Radar, BarChart3, Zap, AlertCircle, ShoppingBag } from 'lucide-react';
import { useI18n } from '../lib/i18n-context';

interface MarkerFormModalProps {
  lat: number;
  lng: number;
  onClose: () => void;
  onSubmit: (
    type: 'dps' | 'accident' | 'sos' | 'other' | 'beer_store',
    description?: string,
    subtype?: 'post' | 'patrol' | 'camera' | 'radar' | 'checkpoint',
    workingHours?: "24/7" | "until_01" | "until_02" | "until_03" | "until_04" | "until_05"
  ) => void;
}

export function MarkerFormModal({ lat, lng, onClose, onSubmit }: MarkerFormModalProps) {
  const { t } = useI18n();
  const [selectedType, setSelectedType] = useState<'dps' | 'accident' | 'sos' | 'other' | 'beer_store' | null>(null);
  const [selectedSubtype, setSelectedSubtype] = useState<'post' | 'patrol' | 'camera' | 'radar' | 'checkpoint' | null>(null);
  const [selectedWorkingHours, setSelectedWorkingHours] = useState<"24/7" | "until_01" | "until_02" | "until_03" | "until_04" | "until_05">("24/7");
  const [description, setDescription] = useState('');

  const handleSubmit = () => {
    if (!selectedType) return;
    onSubmit(
      selectedType,
      description.trim() || undefined,
      selectedSubtype || undefined,
      selectedType === 'beer_store' ? selectedWorkingHours : undefined
    );
    onClose();
  };

  const markerTypes = [
    {
      id: 'dps' as const,
      title: t('marker.type.dps'),
      description: t('marker.type.dps.description'),
      icon: '🚔',
      color: 'bg-blue-600 hover:bg-blue-700',
      iconComponent: Car
    },
    {
      id: 'accident' as const,
      title: t('marker.type.accident'),
      description: t('marker.type.accident.description'),
      icon: '🚗',
      color: 'bg-red-600 hover:bg-red-700',
      iconComponent: AlertTriangle
    },
    {
      id: 'sos' as const,
      title: t('marker.type.sos'),
      description: t('marker.type.sos.description'),
      icon: '🆘',
      color: 'bg-red-700 hover:bg-red-800',
      iconComponent: AlertCircle
    },
    {
      id: 'beer_store' as const,
      title: t('marker.type.beer_store'),
      description: t('marker.type.beer_store.description'),
      icon: '🍺',
      color: 'bg-amber-500 hover:bg-amber-600',
      iconComponent: ShoppingBag
    },
    {
      id: 'other' as const,
      title: t('marker.type.other'),
      description: t('marker.type.other.description'),
      icon: '⚠️',
      color: 'bg-orange-600 hover:bg-orange-700',
      iconComponent: MapPin
    }
  ];

  const dpsSubtypes = [
    {
      id: 'post' as const,
      title: t('marker.subtype.post'),
      description: t('marker.subtype.post.description'),
      icon: '🏛️',
      iconComponent: Shield
    },
    {
      id: 'patrol' as const,
      title: t('marker.subtype.patrol'),
      description: t('marker.subtype.patrol.description'),
      icon: '🚔',
      iconComponent: Car
    },
    {
      id: 'camera' as const,
      title: t('marker.subtype.camera'),
      description: t('marker.subtype.camera.description'),
      icon: '📹',
      iconComponent: Camera
    },
    {
      id: 'radar' as const,
      title: t('marker.subtype.radar'),
      description: t('marker.subtype.radar.description'),
      icon: '📡',
      iconComponent: Radar
    },
    {
      id: 'checkpoint' as const,
      title: t('marker.subtype.checkpoint'),
      description: t('marker.subtype.checkpoint.description'),
      icon: '🚧',
      iconComponent: Zap
    }
  ];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 pb-32 overflow-hidden">
      <div className="w-full max-w-md max-h-[70vh] flex flex-col bg-card rounded-lg shadow-lg border border-border overflow-hidden">
        <div className="flex flex-row items-center justify-between space-y-0 p-6 pb-4 flex-shrink-0 border-b border-border">
          <div>
            <h3 className="text-lg font-semibold text-card-foreground">{t('marker.modal.title')}</h3>
            <p className="text-sm text-muted-foreground mt-1">
              <span className="inline-flex items-center gap-1 text-xs">
                <MapPin className="w-3 h-3" />
                {lat.toFixed(6)}, {lng.toFixed(6)}
              </span>
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="space-y-4 overflow-y-auto flex-1 min-h-0 p-6 pt-0 pb-8">
          <div>
            <h4 className="text-sm font-medium mb-3">{t('marker.modal.select_event_type')}</h4>
            <div className="space-y-2">
              {markerTypes.map((type) => {
                const IconComponent = type.iconComponent;
                const isSelected = selectedType === type.id;

                return (
                  <button
                    key={type.id}
                    onClick={() => setSelectedType(type.id)}
                    className={`w-full p-3 rounded-lg transition-all duration-200 text-left border ${
                      isSelected
                        ? `${type.color} text-white shadow-lg scale-[1.02] border-transparent`
                        : 'bg-card hover:bg-muted text-card-foreground border-border'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`flex items-center justify-center w-10 h-10 rounded-full ${
                        isSelected ? 'bg-white bg-opacity-20' : 'bg-muted'
                      }`}>
                        <IconComponent className={`w-5 h-5 ${
                          isSelected ? 'text-white' : 'text-muted-foreground'
                        }`} />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{type.title}</span>
                          <span className="text-lg">{type.icon}</span>
                        </div>
                        <p className={`text-sm ${
                          isSelected ? 'text-white text-opacity-90' : 'text-muted-foreground'
                        }`}>
                          {type.description}
                        </p>
                      </div>
                      {isSelected && (
                        <Badge variant="secondary" className="bg-white text-gray-900">
                          {t('marker.modal.selected')}
                        </Badge>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedType === 'dps' && (
            <div>
              <h4 className="text-sm font-medium mb-3">{t('marker.modal.select_dps_type')}</h4>
              <div className="space-y-2">
                {dpsSubtypes.map((subtype) => {
                  const IconComponent = subtype.iconComponent;
                  const isSelected = selectedSubtype === subtype.id;

                  return (
                    <button
                      key={subtype.id}
                      onClick={() => setSelectedSubtype(subtype.id)}
                      className={`w-full p-3 rounded-lg transition-all duration-200 text-left border ${
                        isSelected
                          ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg scale-[1.02] border-transparent'
                          : 'bg-card hover:bg-muted text-card-foreground border-border'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
                          isSelected ? 'bg-white bg-opacity-20' : 'bg-muted'
                        }`}>
                          <IconComponent className={`w-4 h-4 ${
                            isSelected ? 'text-white' : 'text-muted-foreground'
                          }`} />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">{subtype.title}</span>
                            <span className="text-base">{subtype.icon}</span>
                          </div>
                          <p className={`text-xs ${
                            isSelected ? 'text-white text-opacity-90' : 'text-muted-foreground'
                          }`}>
                            {subtype.description}
                          </p>
                        </div>
                        {isSelected && (
                          <Badge variant="secondary" className="bg-white text-gray-900 text-xs">
                            ✓
                          </Badge>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {selectedType === 'beer_store' && (
            <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-lg border-2 border-amber-200 dark:border-amber-700">
              <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                <span className="text-amber-600 dark:text-amber-400">🕐</span>
                {t('beer.hours.title')}
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: '24/7' as const, label: t('beer.hours.24/7'), icon: '⏰', highlight: true },
                  { id: 'until_01' as const, label: t('beer.hours.until_01'), icon: '🕐' },
                  { id: 'until_02' as const, label: t('beer.hours.until_02'), icon: '🕑' },
                  { id: 'until_03' as const, label: t('beer.hours.until_03'), icon: '🕒' },
                  { id: 'until_04' as const, label: t('beer.hours.until_04'), icon: '🕓' },
                  { id: 'until_05' as const, label: t('beer.hours.until_05'), icon: '🕔' },
                ].map((hours) => {
                  const isSelected = selectedWorkingHours === hours.id;

                  return (
                    <button
                      key={hours.id}
                      onClick={() => setSelectedWorkingHours(hours.id)}
                      className={`p-3 rounded-lg transition-all duration-200 text-left border-2 ${
                        isSelected
                          ? hours.highlight
                            ? 'bg-green-600 hover:bg-green-700 text-white border-green-700 shadow-lg scale-[1.02]'
                            : 'bg-amber-600 hover:bg-amber-700 text-white border-amber-700 shadow-lg scale-[1.02]'
                          : 'bg-white dark:bg-gray-800 hover:bg-amber-50 dark:hover:bg-amber-900/30 text-gray-700 dark:text-gray-300 border-amber-200 dark:border-amber-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{hours.icon}</span>
                        <div className="flex-1">
                          <span className={`font-medium text-sm ${
                            isSelected ? 'text-white' : 'text-gray-900 dark:text-gray-100'
                          }`}>
                            {hours.label}
                          </span>
                        </div>
                        {isSelected && (
                          <Badge variant="secondary" className="bg-white text-gray-900 text-xs">
                            ✓
                          </Badge>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-amber-600 dark:text-amber-400 mt-3">
                💡 Выберите режим работы магазина для более точной информации
              </p>
            </div>
          )}

          {selectedType && (selectedType !== 'dps' || selectedSubtype) && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                {t('marker.modal.description_label')}
              </label>
              <Input
                type="text"
                placeholder={t('marker.modal.description_placeholder')}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={100}
                className="resize-none"
              />
              <p className="text-xs text-gray-500">
                {t('marker.modal.characters_count', { count: description.length })}
              </p>
            </div>
          )}

          <div className="flex gap-2 pt-2 pb-6">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1"
            >
              {t('marker.modal.cancel')}
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!selectedType || (selectedType === 'dps' && !selectedSubtype)}
              className="flex-1"
            >
              {t('marker.modal.add_marker')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
