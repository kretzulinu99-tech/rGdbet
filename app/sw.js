const CACHE_NAME = 'rgdbet-web-db503b1ced';
/* Lista e generată din fișierele din assets (fără video/fonturi mari). Activ doar pe http(s) — nu pe file:///android_asset. */
const ASSETS = ["./","./index.html","./vendor/fa/all.min.css","./vendor/fa/webfonts/fa-brands-400.woff2","./vendor/fa/webfonts/fa-regular-400.woff2","./vendor/fa/webfonts/fa-solid-900.woff2","./vendor/fa/webfonts/fa-v4compatibility.woff2","./vendor/firebase/firebase-app-compat.js","./vendor/firebase/firebase-auth-compat.js","./vendor/firebase/firebase-firestore-compat.js","./vendor/sport3d.js","./web-stil.css"];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // un fișier lipsă nu mai blochează instalarea întregului cache
      return Promise.all(ASSETS.map((u) => cache.add(u).catch(() => null)));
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
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((response) => {
      return response || fetch(event.request);
    })
  );
});

/* ── PUSH EVENT LISTENER ── */
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : { title: 'rGdbet Elite', body: 'Activitate nouă în comunitate!' };

  const options = {
    body: data.body,
    icon: '../assets/icon-192.png?v=0dee1c4778',
    badge: '../assets/icon-192.png?v=0dee1c4778',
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
