"use client";

import { useEffect } from "react";
import { ThemeProvider } from "../lib/theme-context";
import { MapSettingsProvider } from "../lib/map-settings-context";
import { NotificationProvider } from "../lib/notification-context";
import { I18nProvider } from "../lib/i18n-context";
import { MarkerColorsProvider } from "../lib/marker-colors-context";
import { GamificationProvider } from "../lib/gamification-context";
import { SocketProvider } from "../lib/socket-context";

export default function ClientBody({
  children,
}: {
  children: React.ReactNode;
}) {
  // Remove any extension-added classes during hydration
  useEffect(() => {
    // This runs only on the client after hydration
    document.body.className = document.body.className.replace(/\s*extension-\w+/g, '');
  }, []);

  return (
    <I18nProvider>
      <ThemeProvider>
        <MapSettingsProvider>
          <MarkerColorsProvider>
            <NotificationProvider>
              <GamificationProvider>
                <SocketProvider>
                  <div className="antialiased">{children}</div>
                </SocketProvider>
              </GamificationProvider>
            </NotificationProvider>
          </MarkerColorsProvider>
        </MapSettingsProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}
