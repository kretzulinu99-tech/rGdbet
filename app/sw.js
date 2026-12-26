/* Copia de pe GitHub trimite spre adresa principală: își șterge memoria și se scoate singur. */
const TINTA = "https://rgdbet-rgd1495.web.app/app/";
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) await caches.delete(k);
    await self.registration.unregister();
    for (const c of await self.clients.matchAll({ type: 'window' })) { try { await c.navigate(TINTA + new URL(c.url).search); } catch (e) {} }
  })());
});
