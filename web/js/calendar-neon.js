/* calendar-neon.js — calendarul profitului, în stilul graficului. Aplicația desenează zilele; de aici vin luminile și caseta cu valori:
   • la o lună nouă zilele se aprind în ordine, cum se scrie curba
   • un impuls cu coadă trece prin zile până azi, aprinde ziua cu rezultat peste care trece și lasă unde la capăt
   • ziua de azi are far, cea mai slabă zi un inel roșu (cea mai bună o marchează aplicația)
   • mouse-ul, degetul și tasta Tab arată data, profitul zilei și câte bilete au fost
   „reduce motion” și efectele oprite din Profil lasă calendarul întreg, nemișcat. */
(function () {
  'use strict';
  var sec = document.getElementById('profit-calendar-section'), grid = document.getElementById('cal-grid');
  if (!sec || !grid || !window.MutationObserver) return;
  var H = document.documentElement, redus = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function el(t, k, p) { var x = document.createElement(t); if (k) x.className = k; if (p) p.appendChild(x); return x; }
  var scena = el('div', 'cal-scena'); grid.parentNode.insertBefore(scena, grid); scena.appendChild(grid);
  var fx = el('div', 'cal-fx', scena), mira = el('i', 'cal-mira', scena), info = el('div', 'cal-info', scena);
  var zi = el('span', 'cal-data', info), r1 = el('p', 'cal-suma', info), lP = el('span', '', r1), vP = el('b', '', r1), r2 = el('p', '', info), lB = el('span', '', r2), vB = el('b', '', r2);
  fx.setAttribute('aria-hidden', 'true'); mira.setAttribute('aria-hidden', 'true'); info.setAttribute('aria-live', 'polite'); info.setAttribute('data-no-i18n', '');

  var zile = [], serie = '', anim = [], deIntrat = false, tIntra = 0, tap = 0, latime = 0, vizibil = !window.IntersectionObserver, destul = vizibil;

  function T(x) { try { return I18N.tr(x); } catch (e) { return x; } }
  function limba() { try { return I18N.locale(); } catch (e) { return 'ro-RO'; } }
  function lim(v, a, b) { return v < a ? a : v > b ? b : v; }
  function bani(v) { var c = ''; try { c = getCurrency(); } catch (e) {} return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString(limba(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + c; }
  function luna() { try { return { a: calDate.getFullYear(), l: calDate.getMonth() }; } catch (e) { return null; } }
  function dataZilei(m, d, lunga) { var s = new Date(m.a, m.l, d).toLocaleDateString(limba(), lunga ? { weekday: 'short', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long' }); return s.charAt(0).toLocaleUpperCase(limba()) + s.slice(1); }
  /* sumele pe zile, socotite la fel ca în calendarul aplicației */
  function sume(m) {
    var S = {};
    try {
      getCurrentBets().forEach(function (b) {
        if (b.status !== 'win' && b.status !== 'loss' && b.status !== 'cashout') return;
        var t = new Date(b.date || parseInt(b.id)); if (t.getFullYear() !== m.a || t.getMonth() !== m.l) return;
        var p = b.status === 'win' ? b.stake * b.odds - b.stake : b.status === 'loss' ? -b.stake : b.cashoutAmount - b.stake, d = t.getDate(), o = S[d] || (S[d] = { v: 0, n: 0 });
        o.v += +p || 0; o.n++;
      });
    } catch (e) { console.error('[calendar]', e); }
    return S;
  }
  function merge() {
    var n = null; try { n = localStorage.getItem('rgb_fx_level'); } catch (e) {}
    return !redus.matches && n !== 'off' && !!grid.animate && H.dataset.stare !== 'login' && !H.hasAttribute('data-schelet');
  }

  /* ───────── după fiecare desen al aplicației ───────── */
  function pregateste() {
    opreste(); ascunde(); clearTimeout(tIntra); grid.classList.remove('cal-intra');
    var m = luna(); if (!m) return;
    var S = sume(m), rau = null, minim = 0; zile = [];
    [].forEach.call(grid.querySelectorAll('.cal-cell:not(.empty)'), function (c, i) {
      var o = S[i + 1] || null, z = { c: c, d: i + 1, o: o }; zile.push(z); if (!o) return;
      c.classList.add('cal-are'); c.tabIndex = 0; c.setAttribute('role', 'img'); c.setAttribute('aria-label', dataZilei(m, z.d) + ': ' + bani(o.v));
      if (o.v < minim) { minim = o.v; rau = c; }
    });
    if (rau) rau.classList.add('cal-worst');
    var azi = grid.querySelector('.cal-today'); if (azi) el('i', 'cal-far', azi).setAttribute('aria-hidden', 'true');
    var s = m.a + '-' + m.l + '|' + zile.map(function (z) { return z.o ? z.d + ':' + z.o.v.toFixed(2) : ''; }).join('');
    if (s !== serie) { serie = s; deIntrat = true; }
    porneste();
  }
  function porneste() {
    if (!zile.length) return;
    if (!merge()) { opreste(); return; }
    if (deIntrat) { if (destul) { deIntrat = false; intra(); } return; }
    if (vizibil && !anim.length && !grid.classList.contains('cal-intra')) impuls();
  }
  function intra() {
    opreste(); grid.classList.add('cal-intra');
    clearTimeout(tIntra); tIntra = setTimeout(function () { grid.classList.remove('cal-intra'); porneste(); }, 600 + (zile.length + 7) * 24);
  }
  function opreste() {
    anim.forEach(function (a) { try { a.cancel(); } catch (e) {} }); anim = []; fx.textContent = '';
    [].forEach.call(grid.querySelectorAll('.cal-fulger'), function (x) { x.remove(); });
  }

  /* ───────── impulsul care trece prin zile ───────── */
  function la(x, y) { return 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'; }
  function mijloc(c) { return [grid.offsetLeft + c.offsetLeft + c.offsetWidth / 2, grid.offsetTop + c.offsetTop + c.offsetHeight / 2]; }
  function impuls() {
    var ultim = -1, azi = -1;
    zile.forEach(function (z, i) { if (z.o) ultim = i; if (z.c.classList.contains('cal-today')) azi = i; });
    var capat = Math.max(ultim, azi); if (ultim < 0 || !zile[0].c.offsetWidth) return;              // lună fără rezultate sau pagină ascunsă

    var randuri = [], jum = zile[0].c.offsetWidth / 2, i, p, r;
    for (i = 0; i <= capat; i++) {
      p = mijloc(zile[i].c); r = randuri[randuri.length - 1];
      if (!r || Math.abs(r.y - p[1]) > 4) randuri.push(r = { y: p[1], x0: p[0] - jum, x1: p[0] + jum, z: [] });
      r.x1 = p[0] + jum; r.z.push({ z: zile[i], x: p[0] });
    }
    var total = randuri.reduce(function (s, r) { return s + r.x1 - r.x0; }, 0), mers = lim(total / 320, 2, 5.5), timp = mers + 2.6, F = mers / timp;
    var drum = [], vede = [{ opacity: 0, offset: 0 }], parcurs = 0, ciclu = { duration: timp * 1000, iterations: Infinity };
    randuri.forEach(function (r) {
      var s = parcurs / total * F, q = (parcurs + r.x1 - r.x0) / total * F, a = Math.min((q - s) * .2, .02);
      drum.push({ offset: s, transform: la(r.x0, r.y) }, { offset: q, transform: la(r.x1, r.y) });
      vede.push({ offset: s + a, opacity: 1 }, { offset: q - a, opacity: 1 }, { offset: q, opacity: 0 });
      /* ziua cu rezultat se aprinde când trece lumina peste ea */
      r.z.forEach(function (o) {
        if (!o.z.o) return;
        var t = (parcurs + o.x - r.x0) / total * F, f = el('i', 'cal-fulger', o.z.c);
        anim.push(f.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: Math.max(0, t - .03) }, { opacity: 1, offset: t }, { opacity: 0, offset: Math.min(1, t + .15) }, { opacity: 0, offset: 1 }], ciclu));
      });
      parcurs += r.x1 - r.x0;
    });
    var fin = drum[drum.length - 1].transform; drum.push({ offset: 1, transform: fin }); vede.push({ opacity: 0, offset: 1 });
    for (i = 4; i >= 0; i--) {
      var c = el('i', 'cal-cometa', fx), t = { duration: ciclu.duration, iterations: Infinity, delay: i * 55 };
      c.style.setProperty('--m', (1 - i * .14).toFixed(2));
      anim.push(c.animate(drum, t), c.animate(vede.map(function (k) { return { offset: k.offset, opacity: k.opacity * (1 - i * .17) }; }), t));
    }
    /* la capăt: unde, ca sub ultimul bilet din grafic */
    var u = mijloc(zile[capat].c);
    [0, .07].forEach(function (d) {
      var w = el('i', 'cal-unda', fx); w.style.left = u[0].toFixed(1) + 'px'; w.style.top = u[1].toFixed(1) + 'px';
      anim.push(w.animate([{ opacity: 0, offset: 0, transform: 'scale(.15)' }, { opacity: 0, offset: F + d, transform: 'scale(.15)' }, { opacity: .9, offset: F + d + .02, transform: 'scale(.25)' }, { opacity: 0, offset: Math.min(1, F + d + .24), transform: 'scale(1.1)' }, { opacity: 0, offset: 1, transform: 'scale(1.1)' }], ciclu));
    });
    pauza();
  }
  function pauza() { anim.forEach(function (a) { if (!vizibil) a.pause(); else if (a.playState === 'paused') a.play(); }); }

  /* ───────── valorile zilei alese ───────── */
  function arata(c) {
    var z = zile.filter(function (x) { return x.c === c; })[0], m = luna(); if (!z || !z.o || !m) { ascunde(); return; }
    zi.textContent = dataZilei(m, z.d, true); lP.textContent = T('Profit'); vP.textContent = bani(z.o.v); lB.textContent = T('Bilete'); vB.textContent = z.o.n;
    info.className = 'cal-info ' + (z.o.v > 0 ? 'sus' : z.o.v < 0 ? 'jos' : '');
    var x = grid.offsetLeft + c.offsetLeft, y = grid.offsetTop + c.offsetTop, w = info.offsetWidth, h = info.offsetHeight, sus = y - h - 12;
    if (sus < -scena.offsetTop + 8) sus = y + c.offsetHeight + 12;
    info.style.translate = Math.round(lim(x + c.offsetWidth / 2 - w / 2, 0, Math.max(0, scena.clientWidth - w))) + 'px ' + Math.round(sus) + 'px';
    mira.style.translate = x + 'px ' + (y - 40) + 'px'; mira.style.width = c.offsetWidth + 'px'; mira.style.height = '40px';
    scena.classList.add('cal-arata');
  }
  function ascunde() { clearTimeout(tap); scena.classList.remove('cal-arata'); }
  function ziua(e) { return e.target.closest ? e.target.closest('.cal-cell') : null; }
  grid.addEventListener('pointerover', function (e) { if (e.pointerType === 'mouse') { var c = ziua(e); if (c) arata(c); else ascunde(); } });
  grid.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') ascunde(); });
  grid.addEventListener('click', function (e) { var c = ziua(e); if (!c) return; arata(c); if (e.pointerType !== 'mouse') tap = setTimeout(ascunde, 4200); });
  grid.addEventListener('focusin', function (e) { var c = ziua(e); if (c) arata(c); });
  grid.addEventListener('focusout', ascunde);
  grid.addEventListener('keydown', function (e) { if (e.key === 'Escape') ascunde(); });

  /* ───────── când se pornește și când se oprește ───────── */
  new MutationObserver(pregateste).observe(grid, { childList: true });
  new MutationObserver(function () { opreste(); porneste(); }).observe(H, { attributes: true, attributeFilter: ['data-stare', 'data-schelet', 'data-fara-efecte'] });
  if (redus.addEventListener) redus.addEventListener('change', function () { opreste(); porneste(); });
  if (window.ResizeObserver) new ResizeObserver(function () { var w = scena.clientWidth; if (w === latime) return; latime = w; ascunde(); opreste(); porneste(); }).observe(scena);
  if (window.IntersectionObserver) new IntersectionObserver(function (L) { var x = L[L.length - 1]; vizibil = x.isIntersecting; destul = x.intersectionRatio >= .25; pauza(); porneste(); }, { threshold: [0, .25] }).observe(scena);
  if (grid.children.length) pregateste();
})();
