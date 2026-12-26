/* motion.js — tot ce se mișcă trece printr-o singură buclă: înclinarea cardurilor după mouse, lumina de pe sticlă și scena 3D.
   • poziția cardului se citește o dată, la intrarea mouse-ului; în buclă se scriu doar transformări și nu se citește nimic din pagină
   • mișcarea se amortizează la fel la orice număr de cadre pe secundă
   • un card pornește abia după 60 ms de stat pe el, iar stratul lui rămâne pregătit (cel mult 12): a doua trecere nu mai redesenează nimic
   • în timpul derulării țintele revin la zero, iar un geam transparent oprește efectele de „atins” ale cardurilor care trec pe sub mouse
     (altfel fiecare card trecut s-ar redesena de două ori); primul gest al mouse-ului îl ridică
   • bucla se oprește singură când nu mai are ce mișca
   • „reduce motion”, ecranele tactile și efectele oprite din Profil dezactivează înclinarea */
(function () {
  'use strict';
  var subs = new Set(), raf = 0, last = 0, medie = .0167, incet = 0;
  function tick(t) {
    var dt = Math.min(.05, Math.max(.001, (t - last) / 1000)); last = t; raf = 0;
    if (dt < .05) medie += (dt - medie) * .04; if (medie > .0205 && t > incet) { incet = t + 30000; medie = .0167; }   // placa video nu ține pasul: 30 s de desen mai rar pentru fotbalist
    subs.forEach(function (f) { var r; try { r = f(dt, t); } catch (e) { r = false; console.error('[motion]', e); } if (r === false) subs.delete(f); });
    if (subs.size && !document.hidden) raf = requestAnimationFrame(tick);
  }
  function wake() { if (!raf && subs.size && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  document.addEventListener('visibilitychange', wake);
  var redus = matchMedia('(prefers-reduced-motion: reduce)'), fin = matchMedia('(hover: hover) and (pointer: fine)');
  var M = window.rgMotion = {
    /* f(dt) rulează la fiecare cadru până întoarce false; add întoarce funcția de dezabonare */
    add: function (f) { subs.add(f); wake(); return function () { subs.delete(f); }; },
    damp: function (a, b, k, dt) { return b + (a - b) * Math.exp(-k * dt); },
    get redus() { return redus.matches; },
    get activ() { return !redus.matches && fin.matches && localStorage.getItem('rgb_fx_level') !== 'off'; },
    get incet() { return performance.now() < incet; },
    get carduri() { return active.size; },   // câte carduri se înclină acum
    mouse: { x: 0, y: 0, el: null }, derulare: false
  };

  /* ── înclinarea cardurilor ── */
  var CARDURI = '.pc-wrap,.stat-card,.bh-cell,.target-card,.form-card:not(#add-ticket-card),.rg-bilet,.rg-rand,.soc-post-card,.lab-card,.prof-stat-card,.th-card,.badge-item,#cartela,.auth-card,.lab-sel-card,.gen-card,.msg-section,.prof-hero-modern,.pf2-card,.pf2-set,.pf2-tile,.sf-state,.rg-banner,.streak-bar,#stadionul-tau';
  var active = new Map(), strate = [], sus = null, vrea = null, tv = 0, luciu = null, derT = 0;
  function strat(c) {
    var i = strate.indexOf(c); if (i >= 0) strate.splice(i, 1); else c.classList.add('strat');
    strate.push(c); if (strate.length > 12) strate.shift().classList.remove('strat');
  }
  function lumina() {
    if (!luciu) { luciu = document.createElement('span'); luciu.className = 'luciu'; luciu.setAttribute('aria-hidden', 'true'); luciu.innerHTML = '<i></i>'; }
    return luciu;
  }
  function intra(c) {
    var s = active.get(c), r = c.getBoundingClientRect();
    if (!s) { s = { x: 0, y: 0, tx: 0, ty: 0, z: 0, st: c.style.transform }; active.set(c, s); strat(c); c.classList.add('in-miscare'); }
    s.l = r.left; s.t = r.top; s.w = r.width; s.h = r.height; s.tz = 1;
    s.max = Math.max(1.4, Math.min(6.5, 1500 / Math.max(r.width, r.height))); s.lx = s.w / 2; s.ly = s.h / 2;
    s.L = lumina(); if (s.L.parentNode !== c) c.appendChild(s.L);
    M.add(misca);
  }
  function iese(c) { var s = active.get(c); if (s) { s.tx = s.ty = s.tz = 0; M.add(misca); } }
  function misca(dt) {
    var m = M.mouse;
    active.forEach(function (s, c) {
      if (c === sus) { s.tx = Math.max(-.5, Math.min(.5, (m.x - s.l) / s.w - .5)); s.ty = Math.max(-.5, Math.min(.5, (m.y - s.t) / s.h - .5)); }
      s.x = M.damp(s.x, s.tx, 9, dt); s.y = M.damp(s.y, s.ty, 9, dt); s.z = M.damp(s.z, s.tz, 9, dt);
      var gata = !s.tz && Math.abs(s.x) + Math.abs(s.y) + s.z < .004, L = s.L.parentNode === c ? s.L : null;
      if (gata || !c.isConnected) { active.delete(c); c.style.transform = s.st || ''; c.classList.remove('in-miscare'); if (L) L.style.opacity = 0; return; }
      c.style.transform = 'perspective(1100px) rotateX(' + (-s.y * 2 * s.max).toFixed(3) + 'deg) rotateY(' + (s.x * 2 * s.max).toFixed(3) + 'deg) translate3d(0,' + (-2 * s.z).toFixed(2) + 'px,0)';
      if (L) {
        s.lx = M.damp(s.lx, (s.x + .5) * s.w, 14, dt); s.ly = M.damp(s.ly, (s.y + .5) * s.h, 14, dt);
        L.firstChild.style.transform = 'translate3d(' + (s.lx - 210).toFixed(1) + 'px,' + (s.ly - 210).toFixed(1) + 'px,0)'; L.style.opacity = s.z.toFixed(2);
      }
    });
    return active.size > 0;
  }
  document.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { M.mouse.x = e.clientX; M.mouse.y = e.clientY; } }, { passive: true });
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse' || M.derulare || !M.activ) return;
    M.mouse.x = e.clientX; M.mouse.y = e.clientY;
    var c = e.target.closest ? e.target.closest(CARDURI) : null;
    if (c && c.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) c = null;   // cât se scrie într-un card, el stă pe loc
    if (c === vrea) return; vrea = c; clearTimeout(tv);
    if (sus && sus !== c) { iese(sus); sus = null; }
    if (c && c !== sus) tv = setTimeout(function () { if (vrea === c && !M.derulare) { sus = c; intra(c); } }, 60);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { if (sus) iese(sus); sus = vrea = null; clearTimeout(tv); });
  document.addEventListener('focusin', function () { if (sus && sus.contains(document.activeElement)) { iese(sus); sus = vrea = null; } });
  var geam = document.createElement('div'), gx = null, gy = 0; geam.id = 'geam'; geam.hidden = true; geam.setAttribute('aria-hidden', 'true');
  geam.addEventListener('pointermove', function (e) {
    if (gx === null) { gx = e.clientX; gy = e.clientY; }
    if (Math.abs(e.clientX - gx) + Math.abs(e.clientY - gy) > 4) geam.hidden = true;
  }, { passive: true });
  geam.addEventListener('pointerdown', function () { geam.hidden = true; });
  window.addEventListener('scroll', function (e) {
    if (!M.derulare && e.target === document && fin.matches && document.body) { if (!geam.isConnected) document.body.appendChild(geam); gx = null; geam.hidden = false; }
    M.derulare = true; clearTimeout(derT); clearTimeout(tv); if (sus) iese(sus); sus = vrea = null;
    derT = setTimeout(function () { M.derulare = false; geam.hidden = true; }, 130);
  }, { passive: true, capture: true });
})();
