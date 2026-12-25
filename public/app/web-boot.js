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
