/* boot.js — doar pe web, înaintea tuturor scripturilor.
   Aplicația își înlocuiește localStorage.setItem/removeItem ca să oglindească și să sincronizeze datele.
   Nu toate browserele permit asta pe obiectul nativ (Firefox ignoră atribuirea), deci îl învelim. */
(function () {
  'use strict';
  try {
    var real = window.localStorage, over = {};
    var proxy = new Proxy(real, {
      get: function (t, p) { if (typeof p === 'string' && Object.prototype.hasOwnProperty.call(over, p)) return over[p]; var v = Reflect.get(t, p, t); return typeof v === 'function' ? v.bind(t) : v; },
      set: function (t, p, v) { if (typeof v === 'function') over[p] = v; else t.setItem(p, v); return true; }
    });
    Object.defineProperty(window, 'localStorage', { configurable: true, get: function () { return proxy; } });
  } catch (e) { console.warn('[web] localStorage:', e); }
})();
/* Starea paginii, hotărâtă înainte de primul desen, ca să nu licărească nimic:
   data-stare = login | cont, data-tema = lumina aleasă, data-vreme = zapada | petale | ploaie | senin */
(function () {
  'use strict';
  var h = document.documentElement, get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, s = null;
  try { s = JSON.parse(get('rgd_session') || get('rgb_session') || 'null'); } catch (e) {}
  h.dataset.stare = s && s.username ? 'cont' : 'login';
  h.dataset.tema = get('rgb_theme') || 'neon';
  var v = get('rgb_weather'), p = get('rgb_profile_theme');
  setTimeout(function () { h.dataset.asezat = ''; }, 5000);                  // dacă așezarea nu pornește, pagina apare oricum
  h.dataset.vreme = v === 'ploaie' || v === 'senin' ? v : p === 'male' ? 'zapada' : p === 'female' ? 'petale' : 'senin';
  /* trecerea dintre pagini poate fi sărită de browser (fereastră ascunsă, reîncărcare): nu e o eroare */
  ['pageswap', 'pagereveal'].forEach(function (n) { window.addEventListener(n, function (e) { var t = e.viewTransition; if (t) { t.ready.catch(function () {}); t.finished.catch(function () {}); } }); });
})();
