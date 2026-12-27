/* calc-3d.js — butonul „Calculează” din Calculatorul de venit se rotește 3D când îl tragi stânga/dreapta.
   Urmărește degetul (rotateY), la eliberare revine cu un mic efect elastic. Atingerea simplă funcționează ca înainte. */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function init() {
    var btn = document.querySelector('#income-calculator .btn-plasma-blast');
    if (!btn || btn._r3d || reduce) return;
    btn._r3d = true;
    btn.classList.add('btn-3d');
    var x0 = 0, id = null, moved = false, ry = 0, MAX = 80;
    function set(v) { ry = v; btn.style.setProperty('--ry', v.toFixed(1) + 'deg'); btn.style.setProperty('--sh', (-v / 4).toFixed(1) + 'px'); }
    btn.addEventListener('pointerdown', function (e) {
      id = e.pointerId; x0 = e.clientX; moved = false;
      btn.classList.remove('btn-3d-back');
      try { btn.setPointerCapture(id); } catch (_) {}
    });
    btn.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id) return;
      var dx = e.clientX - x0;
      if (!moved && Math.abs(dx) < 6) return;
      moved = true; btn.classList.add('btn-3d-on');
      set(Math.max(-MAX, Math.min(MAX, dx * 0.9)));
    });
    function end(e) {
      if (e.pointerId !== id) return;
      id = null;
      if (moved) { btn.classList.add('btn-3d-back'); btn.classList.remove('btn-3d-on'); set(0); setTimeout(function () { moved = false; }, 0); }
    }
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    /* tragerea nu trebuie să declanșeze calculul */
    btn.addEventListener('click', function (e) { if (moved) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  setTimeout(init, 1500);
})();
