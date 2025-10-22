// Service Worker for DPS Tracker
const CACHE_NAME = 'dps-tracker-v1';
const urlsToCache = [
  '/',
  '/offline.html'
];

// Install event - кэширование ресурсов
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
  );
  self.skipWaiting();
});

// Activate event - очистка старых кэшей
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Push event - обработка push-уведомлений
self.addEventListener('push', event => {
  console.log('[Service Worker] Push Received.');

  let data = {
    title: 'DPS Трекер',
    body: 'У вас новое уведомление',
    icon: '/icon-192.png',
    badge: '/badge-72.png',
    vibrate: [200, 100, 200],
    tag: 'dps-notification',
    requireInteraction: false,
    actions: []
  };

  if (event.data) {
    try {
      const payload = event.data.json();
      data = { ...data, ...payload };
    } catch (e) {
      data.body = event.data.text();
    }
  }

  // Специальные уведомления для достижений
  if (data.type === 'achievement') {
    data.icon = '/trophy-icon.png';
    data.badge = '/achievement-badge.png';
    data.vibrate = [100, 50, 100, 50, 100];
    data.requireInteraction = true;
    data.actions = [
      {
        action: 'view',
        title: 'Посмотреть',
        icon: '/view-icon.png'
      },
      {
        action: 'close',
        title: 'Закрыть',
        icon: '/close-icon.png'
      }
    ];
  }

  // Специальные уведомления для повышения уровня
  if (data.type === 'level-up') {
    data.icon = '/level-up-icon.png';
    data.vibrate = [300, 100, 300];
    data.requireInteraction = true;
  }

  // Специальные уведомления для новых меток
  if (data.type === 'new-marker') {
    data.icon = '/marker-icon.png';
    data.actions = [
      {
        action: 'view-map',
        title: 'На карту',
        icon: '/map-icon.png'
      }
    ];
  }

  const options = {
    body: data.body,
    icon: data.icon,
    badge: data.badge,
    vibrate: data.vibrate,
    tag: data.tag,
    data: data.data || {},
    requireInteraction: data.requireInteraction,
    actions: data.actions,
    timestamp: Date.now(),
    image: data.image
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// Notification click event - обработка кликов по уведомлениям
self.addEventListener('notificationclick', event => {
  console.log('[Service Worker] Notification click Received.');

  event.notification.close();

  let targetUrl = '/';

  // Определяем URL в зависимости от действия
  if (event.action === 'view') {
    targetUrl = '/achievements';
  } else if (event.action === 'view-map') {
    targetUrl = '/';
  } else if (event.notification.data && event.notification.data.url) {
    targetUrl = event.notification.data.url;
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(clientList => {
        // Проверяем, открыто ли уже приложение
        for (let client of clientList) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            client.navigate(targetUrl);
            return client.focus();
          }
        }
        // Если приложение не открыто, открываем новое окно
        if (clients.openWindow) {
          return clients.openWindow(targetUrl);
        }
      })
  );
});

// Fetch event - обработка запросов (для offline режима)
self.addEventListener('fetch', event => {
  // Пропускаем не-GET запросы
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Возвращаем кэшированный ответ, если есть
        if (response) {
          return response;
        }

        // Иначе делаем сетевой запрос
        return fetch(event.request).then(response => {
          // Проверяем валидность ответа
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }

          // Клонируем ответ для кэширования
          const responseToCache = response.clone();

          caches.open(CACHE_NAME)
            .then(cache => {
              // Кэшируем только безопасные запросы
              if (event.request.url.startsWith('http')) {
                cache.put(event.request, responseToCache);
              }
            });

          return response;
        });
      })
      .catch(() => {
        // Если офлайн, показываем кэшированную страницу
        return caches.match('/offline.html');
      })
  );
});

// Background sync для офлайн действий
self.addEventListener('sync', event => {
  if (event.tag === 'sync-markers') {
    event.waitUntil(syncMarkers());
  } else if (event.tag === 'sync-achievements') {
    event.waitUntil(syncAchievements());
  }
});

async function syncMarkers() {
  // Получаем сохраненные офлайн метки
  const cache = await caches.open('offline-markers');
  const requests = await cache.keys();

  for (const request of requests) {
    try {
      const response = await cache.match(request);
      const data = await response.json();

      // Отправляем на сервер
      await fetch('/api/markers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      // Удаляем из кэша после успешной отправки
      await cache.delete(request);
    } catch (error) {
      console.error('Failed to sync marker:', error);
    }
  }
}

async function syncAchievements() {
  // Синхронизация достижений
  const cache = await caches.open('offline-achievements');
  const requests = await cache.keys();

  for (const request of requests) {
    try {
      const response = await cache.match(request);
      const data = await response.json();

      await fetch('/api/achievements/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      await cache.delete(request);
    } catch (error) {
      console.error('Failed to sync achievement:', error);
    }
  }
}

console.log('[Service Worker] Loaded');
