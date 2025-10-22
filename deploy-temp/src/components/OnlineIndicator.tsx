"use client";

import React from 'react';
import { Users, Wifi, WifiOff } from 'lucide-react';
import { useSocket } from '../lib/socket-context';
import { Badge } from './ui/badge';

export function OnlineIndicator() {
  const { isConnected, onlineUsers } = useSocket();

  return (
    <div className="fixed top-4 right-4 z-50">
      <div className={`flex items-center gap-2 px-3 py-2 rounded-full shadow-lg backdrop-blur-sm ${
        isConnected
          ? 'bg-green-500/90 text-white'
          : 'bg-gray-500/90 text-white'
      }`}>
        {isConnected ? (
          <>
            <Wifi className="w-4 h-4" />
            <Users className="w-4 h-4" />
            <span className="text-sm font-medium">{onlineUsers}</span>
          </>
        ) : (
          <>
            <WifiOff className="w-4 h-4" />
            <span className="text-sm">Offline</span>
          </>
        )}
      </div>

      {isConnected && onlineUsers > 0 && (
        <div className="absolute -bottom-1 -right-1">
          <span className="flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
          </span>
        </div>
      )}
    </div>
  );
}
