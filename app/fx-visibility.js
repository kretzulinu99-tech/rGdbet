/* fx-visibility.js — pune în pauză animațiile CSS ale containerelor decorative când nu se văd (economie de GPU/baterie). */
(function () {
  'use strict';
  /* clasa e doar a acestui script: „fx-off” pe <body> înseamnă „Efecte: oprite” (theme-engine.js) și oprea și intrarea cardurilor, care rămâneau invizibile */
  var IDS = ['profit-calendar-section', 'daily-quests-container', 'goal3d'];
  function css() {
    if (document.getElementById('fxv-style')) return;
    var s = document.createElement('style'); s.id = 'fxv-style';
    s.textContent = '.fx-pauza *, .fx-pauza *::before, .fx-pauza *::after, .fx-pauza::before, .fx-pauza::after { animation-play-state: paused !important; }';
    document.head.appendChild(s);
  }
  function init() {
    css();
    if (!window.IntersectionObserver) return;
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('fx-pauza', !e.isIntersecting); }); }, { threshold: 0.01 });
    IDS.forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
    document.addEventListener('visibilitychange', function () { IDS.forEach(function (id) { var el = document.getElementById(id); if (el) el.classList.toggle('fx-pauza', document.hidden); }); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
