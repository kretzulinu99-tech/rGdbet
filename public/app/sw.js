const CACHE_NAME = 'rgdbet-web-1c2b53564c';
/* Lista e generată din fișierele din assets (fără video/fonturi mari). Activ doar pe http(s) — nu pe file:///android_asset. */
const ASSETS = ["./","./index.html","./account-delete.js","./account-export.js","./account-verify.js","./addbet_bg.webp","./age-gate.js","./auth-extras.js","./auth.js","./badges.js","./bh-info.js","./bio.js","./cal-3d.css","./calc-3d.js","./cloud-sync.js","./dna-engine.js","./entitlements.js","./feedback.js","./firebase-auth.js","./fx-visibility.js","./gambling-test.js","./gamification.js","./goal-3d.css","./goal-3d.js","./home-text.css","./i18n-auto.js","./i18n-d1.js","./i18n-d10.js","./i18n-d11.js","./i18n-d2.js","./i18n-d3.js","./i18n-d4.js","./i18n-d5.js","./i18n-d6.js","./i18n-d7.js","./i18n-d8.js","./i18n-d9.js","./i18n.js","./identity.js","./lab-futuro.css","./messages-futuro.css","./messages.js","./missions-hud.css","./nav-neon.css","./notifications.js","./premium.js","./profile-futuro.css","./profile-futuro.js","./profile-season.css","./profile-season.js","./profile-viewer.js","./profit-3d.js","./quests.js","./rGdbet_bg.webp","./script.js","./sim-futuro.css","./simulator.js","./simulator_bg.webp","./social-feed.js","./social-sync.js","./social.js","./social_bg.webp","./streak-effects.js","./streak-mode.js","./streak-theme.js","./style.css","./theme-engine.js","./themes-futuro.css","./themes-scenes.css","./themes.js","./ticket-ocr.js","./ugc-safety.css","./ugc-safety.js","./upgrade.css","./upgrade.js","./user-data.js","./utils.js","./vendor/chart.umd.min.js","./vendor/confetti.browser.min.js","./vendor/fa/all.min.css","./vendor/fa/webfonts/fa-brands-400.woff2","./vendor/fa/webfonts/fa-regular-400.woff2","./vendor/fa/webfonts/fa-solid-900.woff2","./vendor/fa/webfonts/fa-v4compatibility.woff2","./vendor/firebase/firebase-app-compat.js","./vendor/firebase/firebase-auth-compat.js","./vendor/firebase/firebase-firestore-compat.js","./vendor/fonts/audiowide-latin-ext.woff2","./vendor/fonts/audiowide-latin.woff2","./vendor/fonts/cinzel-latin-ext.woff2","./vendor/fonts/cinzel-latin.woff2","./vendor/fonts/oswald-latin-ext.woff2","./vendor/fonts/oswald-latin.woff2","./vendor/fonts/quicksand-latin-ext.woff2","./vendor/fonts/quicksand-latin.woff2","./vendor/fonts/rajdhani-400-latin-ext.woff2","./vendor/fonts/rajdhani-400-latin.woff2","./vendor/fonts/rajdhani-500-latin-ext.woff2","./vendor/fonts/rajdhani-500-latin.woff2","./vendor/fonts/rajdhani-600-latin-ext.woff2","./vendor/fonts/rajdhani-600-latin.woff2","./vendor/fonts/rajdhani-700-latin-ext.woff2","./vendor/fonts/rajdhani-700-latin.woff2","./vendor/fonts/syncopate-400-latin-ext.woff2","./vendor/fonts/syncopate-400-latin.woff2","./vendor/fonts/syncopate-700-latin-ext.woff2","./vendor/fonts/syncopate-700-latin.woff2","./vendor/fonts-themes.css","./vendor/fonts.css","./vendor/sport3d.js","./web-boot.js","./web-shell.js","./web-desktop.css"];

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
