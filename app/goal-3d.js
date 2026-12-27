/* goal-3d.js — containerul „Obiectiv" din Acasă: înclinare 3D la atingere/mouse, valori pentru inel și bară, pauză când nu se vede.
   Nu rulează nicio buclă continuă: doar evenimente (pointer) + o interpolare scurtă a procentului la schimbare. */
(function () {
  'use strict';
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var card = null, pctEl = null, shown = 0, tw = 0, MAX = 9;

  function init() {
    if (card) return true;
    card = document.getElementById('goal3d'); if (!card) return false;
    pctEl = document.getElementById('g3-pct');
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { card.classList.toggle('g3-off', !e[0].isIntersecting); }, { threshold: 0.01 }).observe(card);
    document.addEventListener('visibilitychange', function () { card.classList.toggle('g3-off', document.hidden); });
    if (reduce) return true;
    var raf = 0, rx = 0, ry = 0, rect = null, down = false;
    function apply() { raf = 0; card.style.setProperty('--g3x', rx.toFixed(2) + 'deg'); card.style.setProperty('--g3y', ry.toFixed(2) + 'deg'); }
    function tilt(e) {
      if (!rect) rect = card.getBoundingClientRect();
      var px = (e.clientX - rect.left) / rect.width - 0.5, py = (e.clientY - rect.top) / rect.height - 0.5;
      ry = Math.max(-MAX, Math.min(MAX, px * 2 * MAX)); rx = Math.max(-MAX, Math.min(MAX, -py * 2 * MAX));
      if (!raf) raf = requestAnimationFrame(apply);
    }
    function rest() { down = false; rect = null; card.classList.remove('g3-live'); rx = ry = 0; if (raf) cancelAnimationFrame(raf); apply(); }
    card.addEventListener('pointerdown', function (e) { down = true; rect = card.getBoundingClientRect(); card.classList.add('g3-live'); tilt(e); });
    card.addEventListener('pointermove', function (e) { if (down || e.pointerType === 'mouse') { if (e.pointerType === 'mouse') card.classList.add('g3-live'); tilt(e); } });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { card.addEventListener(n, rest); });
    return true;
  }

  function setPct(v, ms) {
    if (!pctEl) return;
    var from = shown, t0 = performance.now();
    cancelAnimationFrame(tw);
    if (reduce || Math.abs(v - from) < 0.05) { shown = v; pctEl.firstChild.nodeValue = Math.round(v) + '%'; return; }
    (function step(now) {
      var k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      shown = from + (v - from) * e; pctEl.firstChild.nodeValue = Math.round(shown) + '%';
      if (k < 1) tw = requestAnimationFrame(step);
    })(t0);
  }

  window.rgGoal3D = {
    /* shownPct: 0..100 (bara/inelul); rawPct: procentul real (poate fi negativ sau > 100) */
    set: function (shownPct, rawPct, glow) {
      if (!init()) return;
      card.style.setProperty('--p', (shownPct / 100).toFixed(4));
      if (glow) card.style.setProperty('--target-glow', glow);
      card.classList.toggle('g3-done', rawPct >= 100);
      card.classList.toggle('g3-high', rawPct > 80);
      card.classList.toggle('g3-neg', rawPct < 0);
      setPct(Math.max(0, shownPct), 700);
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
