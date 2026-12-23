const CACHE_NAME = 'rgdbet-v17.43-cache';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './script.js',
  './social.js',
  './social-feed.js',
  './social-sync.js',
  './identity.js',
  './account-verify.js',
  './account-export.js',
  './i18n.js',
  './i18n-auto.js',
  './i18n-d1.js',
  './i18n-d2.js',
  './i18n-d3.js',
  './i18n-d4.js',
  './i18n-d5.js',
  './i18n-d6.js',
  './i18n-d7.js',
  './i18n-d8.js',
  './i18n-d9.js',
  './i18n-d10.js',
  './i18n-d11.js',
  './profile-season.css',
  './nav-neon.css',
  './profile-season.js',
  './profile-futuro.css',
  './messages-futuro.css',
  './home-text.css',
  './simulator.js',
  './auth-extras.js',
  './user-data.js',
  './themes.js',
  './notifications.js',
  './gamification.js',
  './feedback.js'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request).catch(() => response);
    })
  );
});

/* ── PUSH EVENT LISTENER ── */
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : { title: 'rGdbet Elite', body: 'Activitate nouă în comunitate!' };

  const options = {
    body: data.body,
    icon: 'https://cdn-icons-png.flaticon.com/512/5971/5971593.png',
    badge: 'https://cdn-icons-png.flaticon.com/512/5971/5971593.png',
    vibrate: [100, 50, 100],
    data: { url: data.url || './index.html' }
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

/* ── NOTIFICATION CLICK ── */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow(event.notification.data.url)
  );
});
