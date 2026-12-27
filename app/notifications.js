/* ═══════════════════════════════════════════════════════════════
   notifications.js — Sistem Notificări Push PWA (v9.7 Elite)
   Gestionează permisiunile și declanșarea alertelor social.
═══════════════════════════════════════════════════════════════ */
'use strict';

const NOTIF_CONFIG = {
  icon: '../assets/icon-192.png?v=0dee1c4778',
  badge: '../assets/icon-192.png?v=0dee1c4778'
};

/* În aplicația Android pagina rulează din file:///android_asset: acolo nu există Notification API
   și nici Service Worker, deci notificările trec prin podul nativ (Android.showNotification). */
const NOTIF_NATIVE = () => !!(window.Android && typeof window.Android.showNotification === 'function');

/**
 * Solicită permisiunea de a trimite notificări.
 */
window.requestNotificationPermission = async function() {
  if (NOTIF_NATIVE()) {
    if (window.Android.notificationsEnabled()) return true;
    return new Promise(resolve => {
      window.onNotificationPermission = granted => resolve(!!granted);
      window.Android.requestNotificationPermission();
      setTimeout(() => resolve(window.Android.notificationsEnabled()), 60000);
    });
  }
  if (!('Notification' in window)) {
    console.warn('Acest browser nu suportă notificări.');
    return false;
  }

  if (Notification.permission === 'granted') return true;

  const permission = await Notification.requestPermission();
  return permission === 'granted';
};

/**
 * Trimite o notificare locală (Push Simulation).
 * Android: notificare nativă. Browser: Service Worker dacă există, altfel Notification API.
 */
window.sendPushNotification = function(title, body, data = {}) {
  if (NOTIF_NATIVE()) {
    try { window.Android.showNotification(String(title), String(body)); } catch (e) {}
    return;
  }
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  // Service Worker doar dacă chiar controlează pagina (nu se înregistrează pe file://)
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.ready.then(registration => {
      registration.showNotification(title, {
        body: body,
        icon: NOTIF_CONFIG.icon,
        badge: NOTIF_CONFIG.badge,
        vibrate: [200, 100, 200],
        data: data,
        tag: 'rgdbet-social-' + Date.now()
      });
    });
  } else {
    try { new Notification(title, { body: body, icon: NOTIF_CONFIG.icon }); } catch (e) {}
  }
};

/**
 * Hook-uri Sociale pentru Notificări
 */
window.notifyFollow = function(followerName) {
  window.sendPushNotification(
    '🚀 Nou Follower!',
    `@${followerName} a început să îți urmărească activitatea.`
  );
};

window.notifyNewMessage = function(senderName, text) {
  window.sendPushNotification(
    `💬 @${senderName}`,
    String(text || '').substring(0, 120)
  );
};

window.notifyFriendRequest = function(fromName) {
  window.sendPushNotification(
    '🤝 Cerere de prietenie',
    `@${fromName} ți-a trimis o cerere de prietenie`
  );
};

window.notifySpectacularPost = function(authorName, odds) {
  window.sendPushNotification(
    '🔥 Bilet Spectaculos!',
    `@${authorName} a postat un bilet cu cota @${odds.toFixed(2)}.`
  );
};

// Auto-request la prima interacțiune dacă e logat
document.addEventListener('click', () => {
  const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  if (!user) return;
  if (NOTIF_NATIVE()) {
    if (!window.Android.notificationsEnabled()) window.requestNotificationPermission();
  } else if ('Notification' in window && Notification.permission === 'default') {
    window.requestNotificationPermission();
  }
}, { once: true });
