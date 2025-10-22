"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { toast } from 'sonner';

interface PushNotificationContextType {
  isSupported: boolean;
  permission: NotificationPermission;
  isSubscribed: boolean;

  requestPermission: () => Promise<boolean>;
  subscribe: () => Promise<boolean>;
  unsubscribe: () => Promise<boolean>;
  sendNotification: (title: string, options?: NotificationOptions) => void;
  sendAchievementNotification: (achievement: any) => void;
  sendLevelUpNotification: (level: number, rank: string) => void;
  sendMarkerNotification: (marker: any) => void;
}

const PushNotificationContext = createContext<PushNotificationContextType | undefined>(undefined);

export function PushNotificationProvider({ children }: { children: ReactNode }) {
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    // Проверяем поддержку
    const supported = 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
    setIsSupported(supported);

    if (supported) {
      // Проверяем текущее разрешение
      setPermission(Notification.permission);

      // Регистрируем Service Worker
      registerServiceWorker();

      // Проверяем подписку
      checkSubscription();
    }
  }, []);

  const registerServiceWorker = async () => {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      setRegistration(reg);
      console.log('Service Worker registered:', reg);

      // Проверяем обновления
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'activated') {
              toast.info('Приложение обновлено! Перезагрузите страницу.');
            }
          });
        }
      });
    } catch (error) {
      console.error('Service Worker registration failed:', error);
    }
  };

  const checkSubscription = async () => {
    try {
      const reg = await navigator.serviceWorker.ready;
      const subscription = await reg.pushManager.getSubscription();
      setIsSubscribed(!!subscription);
    } catch (error) {
      console.error('Failed to check subscription:', error);
    }
  };

  const requestPermission = async (): Promise<boolean> => {
    if (!isSupported) {
      toast.error('Push-уведомления не поддерживаются вашим браузером');
      return false;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);

      if (result === 'granted') {
        toast.success('Push-уведомления разрешены!');
        return true;
      } else if (result === 'denied') {
        toast.error('Push-уведомления запрещены. Измените настройки в браузере.');
        return false;
      }

      return false;
    } catch (error) {
      console.error('Failed to request permission:', error);
      toast.error('Ошибка при запросе разрешений');
      return false;
    }
  };

  const urlBase64ToUint8Array = (base64String: string): ArrayBuffer => {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/\-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray.buffer as ArrayBuffer;
  };

  const subscribe = async (): Promise<boolean> => {
    if (!isSupported || permission !== 'granted') {
      const granted = await requestPermission();
      if (!granted) return false;
    }

    try {
      const reg = await navigator.serviceWorker.ready;

      // VAPID public key (в production использовать реальный ключ)
      const vapidPublicKey = 'BKd0F7XLEkkGMN1g0n_H2GbpSGF0LpqRNGCr0bwCBxKmFZMuWqPe5iyBt1eB_EJXR3kNHrQHKVhXfKYhTNQJFf8';
      const convertedVapidKey = urlBase64ToUint8Array(vapidPublicKey);

      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedVapidKey
      });

      // Отправляем подписку на сервер
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscription)
      });

      setIsSubscribed(true);
      toast.success('Вы подписаны на push-уведомления!');

      // Тестовое уведомление
      sendNotification('DPS Трекер', {
        body: 'Push-уведомления успешно настроены!',
        icon: '/icon-192.png',
        badge: '/badge-72.png'
      });

      return true;
    } catch (error) {
      console.error('Failed to subscribe:', error);
      toast.error('Ошибка при подписке на уведомления');
      return false;
    }
  };

  const unsubscribe = async (): Promise<boolean> => {
    try {
      const reg = await navigator.serviceWorker.ready;
      const subscription = await reg.pushManager.getSubscription();

      if (subscription) {
        await subscription.unsubscribe();

        // Удаляем подписку с сервера
        await fetch('/api/push/unsubscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: subscription.endpoint })
        });

        setIsSubscribed(false);
        toast.success('Вы отписались от push-уведомлений');
        return true;
      }

      return false;
    } catch (error) {
      console.error('Failed to unsubscribe:', error);
      toast.error('Ошибка при отписке от уведомлений');
      return false;
    }
  };

  const sendNotification = (title: string, options?: NotificationOptions) => {
    if (!isSupported || permission !== 'granted') return;

    if (registration && registration.active) {
      // Отправляем через Service Worker
      registration.active.postMessage({
        type: 'SHOW_NOTIFICATION',
        title,
        options
      });
    } else {
      // Fallback на обычные уведомления
      new Notification(title, options);
    }
  };

  const sendAchievementNotification = (achievement: any) => {
    sendNotification(`🏆 Достижение разблокировано!`, {
      body: `${achievement.name}: ${achievement.description}`,
      icon: '/trophy-icon.png',
      badge: '/achievement-badge.png',
      tag: `achievement-${achievement.id}`,
      data: {
        type: 'achievement',
        achievementId: achievement.id,
        url: '/achievements'
      },
      requireInteraction: true,
      // @ts-ignore - vibrate is experimental
      vibrate: [100, 50, 100, 50, 100],
      // @ts-ignore - actions is experimental
      actions: [
        {
          action: 'view',
          title: 'Посмотреть'
        },
        {
          action: 'close',
          title: 'Закрыть'
        }
      ]
    });
  };

  const sendLevelUpNotification = (level: number, rank: string) => {
    sendNotification(`🎉 Поздравляем с ${level} уровнем!`, {
      body: `Вы достигли ранга "${rank}"! Продолжайте в том же духе!`,
      icon: '/level-up-icon.png',
      badge: '/badge-72.png',
      tag: `level-up-${level}`,
      data: {
        type: 'level-up',
        level,
        rank,
        url: '/profile'
      },
      requireInteraction: true,
      // @ts-ignore - vibrate is experimental
      vibrate: [300, 100, 300],
      image: '/level-up-celebration.png'
    });
  };

  const sendMarkerNotification = (marker: any) => {
    const markerTypes: { [key: string]: string } = {
      'dps': '👮 ДПС',
      'accident': '🚗 ДТП',
      'sos': '🆘 SOS',
      'other': '📍 Событие'
    };

    sendNotification(`Новая метка: ${markerTypes[marker.type] || marker.type}`, {
      body: marker.description || 'Добавлена новая метка на карту',
      icon: '/marker-icon.png',
      badge: '/badge-72.png',
      tag: `marker-${marker.id}`,
      data: {
        type: 'new-marker',
        markerId: marker.id,
        markerType: marker.type,
        lat: marker.lat,
        lng: marker.lng,
        url: '/'
      },
      // @ts-ignore - vibrate is experimental
      vibrate: [200],
      // @ts-ignore - actions is experimental
      actions: [
        {
          action: 'view-map',
          title: 'На карту'
        }
      ]
    });
  };

  const value: PushNotificationContextType = {
    isSupported,
    permission,
    isSubscribed,
    requestPermission,
    subscribe,
    unsubscribe,
    sendNotification,
    sendAchievementNotification,
    sendLevelUpNotification,
    sendMarkerNotification
  };

  return (
    <PushNotificationContext.Provider value={value}>
      {children}
    </PushNotificationContext.Provider>
  );
}

export function usePushNotifications() {
  const context = useContext(PushNotificationContext);
  if (context === undefined) {
    throw new Error('usePushNotifications must be used within a PushNotificationProvider');
  }
  return context;
}
