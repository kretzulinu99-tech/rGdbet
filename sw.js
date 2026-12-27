/* Aplicația veche de la această adresă se salva în browser și ascundea site-ul nou. Fișierul acesta îi șterge copia și se scoate singur. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (/^rgdbet-v/i.test(k)) await caches.delete(k);
    await self.clients.claim();
    const pagini = await self.clients.matchAll({ type: 'window' });
    await self.registration.unregister();
    for (const c of pagini) { try { await c.navigate(c.url); } catch (e) { /* pagina s-a închis */ } }
  })());
});
