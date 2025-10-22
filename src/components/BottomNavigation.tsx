"use client";

import { Map, Navigation, Settings } from "lucide-react";
import { useI18n } from '../lib/i18n-context';

interface BottomNavigationProps {
  activeTab: "map" | "chat" | "settings";
  onTabChange: (tab: "map" | "chat" | "settings") => void;
  isAuthenticated: boolean;
}

export function BottomNavigation({
  activeTab,
  onTabChange,
  isAuthenticated
}: BottomNavigationProps) {
  const { t } = useI18n();

  const tabs = [
    {
      id: "map" as const,
      icon: Map,
      label: t('nav.map'),
    },
    {
      id: "chat" as const,
      icon: Navigation,
      label: t('nav.routes'),
    },
    {
      id: "settings" as const,
      icon: Settings,
      label: t('nav.settings'),
    },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-background border-t border-border z-[9999] backdrop-blur-md bg-background/95" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      <div className="flex items-center justify-around h-16 px-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`relative flex flex-col items-center justify-center flex-1 min-h-[48px] px-2 py-1 rounded-lg transition-all duration-200 border ${
                isActive
                  ? "text-primary bg-primary/10 scale-105 border-primary/30"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50 active:scale-95 border-border/30"
              }`}
            >
              <Icon
                size={28}
                strokeWidth={isActive ? 2.5 : 2}
                className={`mb-1 transition-all duration-200 ${isActive ? "fill-current" : ""}`}
              />
              <span className="text-[11px] font-medium leading-tight">{tab.label}</span>
              {tab.id === "chat" && !isAuthenticated && (
                <div className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border border-background" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
