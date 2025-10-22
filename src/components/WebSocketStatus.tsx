'use client';

import React from 'react';
import { Wifi, WifiOff, Users } from 'lucide-react';
import { useI18n } from '../lib/i18n-context';

interface WebSocketStatusProps {
  isConnected: boolean;
  connectionError?: string | null;
  activeUsers?: number;
  className?: string;
}

export function WebSocketStatus({
  isConnected,
  connectionError,
  activeUsers,
  className = ''
}: WebSocketStatusProps) {
  const { t } = useI18n();

  return (
    <div className={`flex items-center gap-3 px-3 py-2 rounded-lg bg-white/90 backdrop-blur-sm shadow-sm ${className}`}>
      {/* Статус подключения */}
      <div className="flex items-center gap-2">
        {isConnected ? (
          <>
            <Wifi className="w-4 h-4 text-green-500" />
            <span className="text-sm text-green-600 font-medium">{t('websocket.online')}</span>
          </>
        ) : (
          <>
            <WifiOff className="w-4 h-4 text-red-500" />
            <span className="text-sm text-red-600 font-medium">{t('websocket.offline')}</span>
          </>
        )}
      </div>

      {/* Разделитель */}
      <div className="w-px h-4 bg-gray-300" />

      {/* Активные пользователи */}
      {activeUsers !== undefined && (
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-gray-500" />
          <span className="text-sm text-gray-600">{activeUsers}</span>
        </div>
      )}

      {/* Ошибка подключения */}
      {connectionError && !isConnected && (
        <>
          <div className="w-px h-4 bg-gray-300" />
          <span className="text-xs text-red-500 max-w-[200px] truncate" title={connectionError}>
            {t('websocket.connection_error')}
          </span>
        </>
      )}

      {/* Индикатор real-time */}
      {isConnected && (
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          <span className="text-xs text-gray-500">Real-time</span>
        </div>
      )}
    </div>
  );
}

// Минималистичный индикатор для мобильных устройств
export function WebSocketStatusMini({
  isConnected,
  activeUsers
}: {
  isConnected: boolean;
  activeUsers?: number;
}) {
  return (
    <div className="flex items-center gap-2 px-2 py-1 rounded-full bg-white/90 backdrop-blur-sm shadow-sm">
      <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
      {activeUsers !== undefined && (
        <span className="text-xs text-gray-600">{activeUsers}</span>
      )}
    </div>
  );
}
