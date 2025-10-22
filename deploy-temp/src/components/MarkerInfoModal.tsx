"use client";

import React, { useEffect, useState } from 'react';
import { MarkerData } from '../app/page';
import { X, User, Clock, CheckCircle, XCircle, MapPin, Shield } from 'lucide-react';
import { useI18n } from '../lib/i18n-context';
import { Button } from './ui/button';
import { Badge } from './ui/badge';

interface MarkerInfoModalProps {
  marker: MarkerData | null;
  onClose: () => void;
  onConfirm?: (markerId: string) => void;
  onCancel?: (markerId: string, reason?: string) => void;
  currentUser?: { id: string; name: string } | null;
}

export function MarkerInfoModal({
  marker,
  onClose,
  onConfirm,
  onCancel,
  currentUser
}: MarkerInfoModalProps) {
  const { t } = useI18n();
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelInput, setShowCancelInput] = useState(false);

  useEffect(() => {
    if (marker) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [marker]);

  if (!marker) return null;

  const getMarkerTypeLabel = () => {
    if (marker.type === 'dps') {
      if (marker.subtype === 'post') return t('marker.label.post');
      if (marker.subtype === 'patrol') return t('marker.label.patrol');
      if (marker.subtype === 'camera') return t('marker.label.camera');
      if (marker.subtype === 'radar') return t('marker.label.radar');
      if (marker.subtype === 'checkpoint') return t('marker.label.checkpoint');
    }
    if (marker.type === 'accident') return t('marker.label.accident');
    if (marker.type === 'sos') return t('marker.label.sos');
    if (marker.type === 'other') return t('marker.label.other');
    return marker.type;
  };

  const getMarkerIcon = () => {
    if (marker.type === 'dps') return <Shield className="w-5 h-5" />;
    return <MapPin className="w-5 h-5" />;
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatTimeAgo = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days} дн. назад`;
    if (hours > 0) return `${hours} ч. назад`;
    if (minutes > 0) return `${minutes} мин. назад`;
    return 'Только что';
  };

  const handleConfirm = () => {
    if (onConfirm && currentUser) {
      onConfirm(marker.id);
      onClose();
    }
  };

  const handleCancel = () => {
    if (onCancel && currentUser) {
      onCancel(marker.id, cancelReason || undefined);
      onClose();
    }
  };

  const totalConfirmations = marker.confirmations?.length || 0;
  const totalCancellations = marker.cancellations?.length || 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-md mx-4 bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-h-[85vh] overflow-hidden">
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              marker.type === 'dps' ? 'bg-red-100 text-red-600' :
              marker.type === 'accident' ? 'bg-orange-100 text-orange-600' :
              marker.type === 'sos' ? 'bg-purple-100 text-purple-600' :
              marker.type === 'beer_store' ? 'bg-amber-100 text-amber-600' :
              'bg-blue-100 text-blue-600'
            }`}>
              {getMarkerIcon()}
            </div>
            <div>
              <h3 className="font-semibold text-lg">{getMarkerTypeLabel()}</h3>
              <p className="text-sm text-gray-500">{formatTimeAgo(marker.timestamp)}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(85vh-180px)] p-4 space-y-4">
          {/* Creator info */}
          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <User className="w-4 h-4 text-gray-500" />
              <span className="text-gray-600 dark:text-gray-400">Создано:</span>
              <span className="font-medium">
                {marker.createdBy?.name || 'Анонимный пользователь'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Clock className="w-4 h-4 text-gray-500" />
              <span className="text-gray-600 dark:text-gray-400">Время:</span>
              <span className="font-medium">{formatDate(marker.timestamp)}</span>
            </div>
            {marker.description && (
              <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                <p className="text-sm text-gray-700 dark:text-gray-300">{marker.description}</p>
              </div>
            )}
            {marker.type === 'beer_store' && marker.workingHours && (
              <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-2 text-sm bg-amber-50 dark:bg-amber-900/20 px-2 py-1.5 rounded">
                  <span className="text-lg">🕐</span>
                  <span className="text-gray-600 dark:text-gray-400">{t('beer.hours.title')}:</span>
                  <span className="font-medium text-amber-600 dark:text-amber-400">
                    {marker.workingHours === 'until_01' ? t('beer.hours.until_01') :
                     marker.workingHours === 'until_02' ? t('beer.hours.until_02') :
                     marker.workingHours === 'until_03' ? t('beer.hours.until_03') :
                     marker.workingHours === 'until_04' ? t('beer.hours.until_04') :
                     marker.workingHours === 'until_05' ? t('beer.hours.until_05') :
                     t('beer.hours.24/7')}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3 text-center">
              <div className="flex items-center justify-center gap-2 mb-1">
                <CheckCircle className="w-4 h-4 text-green-600" />
                <span className="text-sm text-gray-600 dark:text-gray-400">Подтверждений</span>
              </div>
              <span className="text-2xl font-bold text-green-600">{totalConfirmations}</span>
            </div>
            <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-3 text-center">
              <div className="flex items-center justify-center gap-2 mb-1">
                <XCircle className="w-4 h-4 text-red-600" />
                <span className="text-sm text-gray-600 dark:text-gray-400">Отмен</span>
              </div>
              <span className="text-2xl font-bold text-red-600">{totalCancellations}</span>
            </div>
          </div>

          {/* Confirmations list */}
          {marker.confirmations && marker.confirmations.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-medium text-sm text-gray-700 dark:text-gray-300">
                Подтверждения:
              </h4>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {marker.confirmations.map((conf, idx) => (
                  <div key={idx} className="flex items-center justify-between text-sm bg-green-50 dark:bg-green-900/20 rounded-lg px-3 py-2">
                    <span className="font-medium">{conf.userName}</span>
                    <span className="text-gray-500">{formatTimeAgo(conf.timestamp)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Cancellations list */}
          {marker.cancellations && marker.cancellations.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-medium text-sm text-gray-700 dark:text-gray-300">
                Отмены:
              </h4>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {marker.cancellations.map((cancel, idx) => (
                  <div key={idx} className="bg-red-50 dark:bg-red-900/20 rounded-lg px-3 py-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{cancel.userName}</span>
                      <span className="text-gray-500">{formatTimeAgo(cancel.timestamp)}</span>
                    </div>
                    {cancel.reason && (
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        {cancel.reason}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Cancel reason input */}
          {showCancelInput && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Причина отмены (необязательно):
              </label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Укажите причину..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm resize-none h-20"
              />
            </div>
          )}
        </div>

        {/* Actions */}
        {currentUser ? (
          <div className="sticky bottom-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 p-4">
            {!showCancelInput ? (
              <div className="flex gap-3">
                <Button
                  onClick={handleConfirm}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  {t('common.confirm') || 'Подтвердить'}
                </Button>
                <Button
                  onClick={() => setShowCancelInput(true)}
                  variant="outline"
                  className="flex-1 border-red-600 text-red-600 hover:bg-red-50"
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  {t('common.cancel') || 'Отменить'}
                </Button>
              </div>
            ) : (
              <div className="flex gap-3">
                <Button
                  onClick={() => setShowCancelInput(false)}
                  variant="outline"
                  className="flex-1"
                >
                  {t('common.back') || 'Назад'}
                </Button>
                <Button
                  onClick={handleCancel}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                >
                  {t('marker.submit_cancel') || 'Отправить отмену'}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="sticky bottom-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 p-4">
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-lg p-4 text-center">
              <p className="text-sm text-amber-800 dark:text-amber-200 font-medium mb-2">
                🔒 {t('auth.title') || 'Требуется авторизация'}
              </p>
              <p className="text-xs text-amber-600 dark:text-amber-300">
                {t('marker.auth_required_message') || 'Войдите через Telegram, чтобы подтверждать или отменять метки'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
