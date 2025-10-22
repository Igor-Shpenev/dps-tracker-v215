'use client';

import React from 'react';
import { Badge } from './ui/badge';

interface SSEStatusProps {
  isConnected: boolean;
  onReconnect?: () => void;
}

export function SSEStatus({ isConnected, onReconnect }: SSEStatusProps) {
  return (
    <div className="flex items-center gap-2">
      <Badge
        variant={isConnected ? 'default' : 'secondary'}
        className="flex items-center gap-1.5 px-2 py-0.5"
      >
        <div className={`w-2 h-2 rounded-full ${
          isConnected ? 'bg-green-400 animate-pulse' : 'bg-green-400'
        }`} />
        <span className="text-xs">
          Online
        </span>
      </Badge>

      {!isConnected && onReconnect && (
        <button
          onClick={onReconnect}
          className="text-xs text-blue-500 hover:text-blue-600 underline"
        >
          Переподключить
        </button>
      )}
    </div>
  );
}
