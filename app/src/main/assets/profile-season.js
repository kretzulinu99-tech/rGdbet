/* ═══ profile-season.js — Temă animată de profil în funcție de sex: Bărbat → Zăpadă, Femeie → Primăvară ═══
   Performanță: un SINGUR <canvas> fix (pointer-events:none), în afara containerului de scroll → scroll-ul paginii nu atinge canvasul.
   • sprite-uri pre-randate, ~30 fps, DPR plafonat 1.5, număr de particule limitat pe mobil + reducere automată dacă un cadru e prea scump
   • se oprește la visibilitychange / când profilul nu e pagina activă / „reduce motion” → un singur cadru static
   • fără backdrop-filter. Preferința se salvează per cont: rgb_profile_theme (spațiu separat pe utilizator, vezi user-data.js) + cloud users/{username}.profileTheme */
(function () {
  'use strict';
  var KEY = 'rgb_profile_theme';
  var THEMES = {
    snow:   { ico: '❄️', label: 'Zăpadă',    n: 80,  bg: 'radial-gradient(80% 45% at 50% 0%, rgba(160,215,255,.22), transparent 70%), linear-gradient(180deg, #06101c 0%, #040a12 100%)' },
    spring: { ico: '🌸', label: 'Primăvară', n: 30,  bg: 'radial-gradient(80% 40% at 50% 0%, rgba(255,150,200,.18), transparent 70%), radial-gradient(60% 30% at 100% 80%, rgba(120,230,140,.1), transparent 70%), linear-gradient(180deg, #0a0c13 0%, #05080a 100%)' }
  };
  /* alegerea utilizatorului: sex → tema de profil (doar pe pagina de profil) */
  var GENDER = {
    male:   { theme: 'snow',   ico: '♂️', label: 'Bărbat', sub: 'Zăpadă' },
    female: { theme: 'spring', ico: '♀️', label: 'Femeie', sub: 'Primăvară' }
  };
  var ORDER = ['male', 'female'];
  var REDUCE = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  var layer = null, cv = null, ctx = null, W = 0, H = 0, DPR = 1;
  var cur = 'none', curG = 'none', P = [], sprites = {}, raf = 0, last = 0, scale = 1, avg = 0, frames = 0, running = false;

  function T(s) { try { return (window.I18N && I18N.tr) ? I18N.tr(s) : s; } catch (e) { return s; } }
  function me() { try { var u = typeof getCurrentUser === 'function' ? getCurrentUser() : null; return u && u.username ? u.username.toLowerCase() : null; } catch (e) { return null; } }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ── sprite-uri pre-randate (desenate o singură dată) ── */
  function mk(w, h, fn) { var c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
  function glow(r, col, core) {
    var s = r * 2 + 4; return mk(s, s, function (g, w) { var gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, r); gr.addColorStop(0, core || '#fff'); gr.addColorStop(.35, col); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(w / 2, w / 2, r, 0, 6.283); g.fill(); });
  }
  function petal(c1, c2) {
    return mk(24, 24, function (g) { var gr = g.createLinearGradient(4, 4, 20, 20); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.beginPath(); g.moveTo(12, 2); g.bezierCurveTo(22, 6, 22, 18, 12, 22); g.bezierCurveTo(2, 18, 2, 6, 12, 2); g.fill(); });
  }
  function leaf(c1, c2) {
    return mk(28, 28, function (g) { var gr = g.createLinearGradient(2, 2, 26, 26); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.beginPath(); g.moveTo(14, 2); g.bezierCurveTo(26, 8, 26, 20, 14, 26); g.bezierCurveTo(2, 20, 2, 8, 14, 2); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(14, 4); g.lineTo(14, 26); g.stroke(); });
  }
  function star(col) {
    return mk(24, 24, function (g) { g.translate(12, 12); g.fillStyle = col; g.beginPath(); for (var i = 0; i < 8; i++) { var r = i % 2 ? 2.4 : 11, a = i * Math.PI / 4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill();
      var gr = g.createRadialGradient(0, 0, 0, 0, 0, 9); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 9, 0, 6.283); g.fill(); });
  }
  /* Vice City Nights: aceleași efecte (zăpadă/petale), dar în culorile temei — roz fierbinte, cyan, portocaliu apus */
  function vice() { return document.body.classList.contains('theme-gta6'); }
  var VC_BG = 'radial-gradient(80% 45% at 50% 0%, rgba(255,46,147,.30), transparent 70%), radial-gradient(70% 35% at 0% 100%, rgba(0,240,208,.14), transparent 70%), linear-gradient(180deg, #1c0636 0%, #0e0220 100%)';
  function build(id) {
    var vc = vice(), key = vc ? id + ':vc' : id;
    if (sprites[key]) return sprites[key];
    var s;
    if (vc) {
      if (id === 'snow') s = { a: glow(8, 'rgba(255,46,147,.9)', '#fff'), b: glow(5, 'rgba(0,240,208,.85)', '#eafffb'), c: glow(3, 'rgba(255,176,46,.85)', '#fff6d8') };
      else s = { a: petal('#ff9ad0', '#ff2e93'), b: petal('#ffd08a', '#ff7a2e'), c: petal('#9ffaf0', '#00c9b0') };
      return (sprites[key] = s);
    }
    if (id === 'snow') s = { a: glow(8, 'rgba(255,255,255,.85)'), b: glow(5, 'rgba(235,248,255,.8)'), c: glow(3, 'rgba(220,240,255,.75)') };
    else if (id === 'spring') s = { a: petal('#ffc2e0', '#ff7fb8'), b: petal('#fff0f7', '#ffb0d4'), c: petal('#e9ffd9', '#9be28f') };
    else if (id === 'summer') s = { a: glow(9, 'rgba(255,200,90,.7)', '#fff6d0'), b: glow(5, 'rgba(255,225,130,.8)', '#fff'), c: star('rgba(255,236,160,.95)') };
    else if (id === 'autumn') s = { a: leaf('#ff9a3c', '#c9501a'), b: leaf('#f2c14e', '#d08a1c'), c: leaf('#e2663a', '#8f2a14') };
    else if (id === 'winter') s = { a: star('rgba(200,232,255,.95)'), b: star('rgba(255,255,255,.95)'), c: glow(4, 'rgba(170,215,255,.7)') };
    else s = {};
    return (sprites[key] = s);
  }

  /* ── particule ── */
  function spawn(p, id, first) {
    var k = Math.random(), L = k < .4 ? 0 : k < .78 ? 1 : 2;   // 3 straturi: departe / mijloc / aproape
    p.L = L; p.ph = rnd(0, 6.283); p.rot = rnd(0, 6.283);
    p.x = rnd(-20, W + 20); p.y = first ? rnd(-20, H) : rnd(-60, -10);
    if (id === 'snow') { p.s = [.35, .6, 1][L]; p.vy = [14, 24, 38][L] * rnd(.8, 1.2); p.vx = rnd(-6, 6); p.al = [.45, .7, .95][L]; p.sp = 'abc'[L === 0 ? 2 : L === 1 ? 1 : 0]; }
    else if (id === 'rain') { p.s = [.6, .85, 1.1][L]; p.vy = [420, 560, 720][L] * rnd(.9, 1.1); p.vx = -[70, 95, 125][L]; p.al = [.12, .2, .3][L]; p.len = [10, 15, 21][L]; p.x = rnd(-40, W + 120); }
    else if (id === 'spring') { p.s = [.55, .8, 1.05][L]; p.vy = [18, 28, 42][L] * rnd(.8, 1.2); p.vx = rnd(6, 20); p.al = [.5, .75, .95][L]; p.sp = 'abc'[Math.floor(rnd(0, 3))]; p.vr = rnd(-1.4, 1.4); }
    else if (id === 'summer') { p.s = [.5, .8, 1.1][L]; p.vy = -[8, 14, 22][L] * rnd(.8, 1.2); p.vx = rnd(-5, 5); p.al = 0; p.sp = Math.random() < .25 ? 'c' : (Math.random() < .5 ? 'a' : 'b'); p.y = first ? rnd(0, H) : H + rnd(5, 60); p.life = rnd(0, 6.283); }
    else if (id === 'autumn') { p.s = [.6, .85, 1.1][L]; p.vy = [20, 32, 48][L] * rnd(.8, 1.2); p.vx = rnd(-14, 14); p.al = [.6, .85, 1][L]; p.sp = 'abc'[Math.floor(rnd(0, 3))]; p.vr = rnd(-2.2, 2.2); }
    else if (id === 'winter') { p.s = [.4, .65, .95][L]; p.vy = rnd(-1.5, 3); p.vx = rnd(-1.5, 1.5); p.al = 0; p.sp = Math.random() < .2 ? 'c' : (Math.random() < .5 ? 'a' : 'b'); p.y = rnd(0, H); p.life = rnd(0, 6.283); p.tw = rnd(.6, 1.6); }
  }
  function count(id) {
    var n = THEMES[id].n * scale;
    var cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
    if (cores <= 4) n *= .75; if (mem <= 2) n *= .6;
    if (Math.min(W, H) > 700) n *= 1.4;
    return Math.max(10, Math.round(n));
  }
  function fill(id) { var n = count(id); P = []; for (var i = 0; i < n; i++) { var p = {}; spawn(p, id, true); P.push(p); } }

  function size() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function step(dt, id, t) {
    for (var i = 0; i < P.length; i++) {
      var p = P[i];
      if (id === 'snow') { p.ph += dt * .8; p.x += (p.vx + Math.sin(p.ph) * 12 * p.s) * dt; p.y += p.vy * dt; if (p.y > H + 12) spawn(p, id, false); else if (p.x > W + 20) p.x = -20; else if (p.x < -20) p.x = W + 20; }
      else if (id === 'rain') { p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > H + 30 || p.x < -60) { spawn(p, id, false); } }
      else if (id === 'spring') { p.ph += dt; p.x += (p.vx + Math.sin(p.ph * .9) * 16) * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (p.y > H + 20 || p.x > W + 30) spawn(p, id, false); }
      else if (id === 'summer') { p.life += dt * .9; p.x += (p.vx + Math.sin(p.life) * 6) * dt; p.y += p.vy * dt; p.al = Math.max(0, Math.sin(p.life) * .85); if (p.y < -20 || p.life > 12.5) { spawn(p, id, false); p.y = H + rnd(5, 40); } }
      else if (id === 'autumn') { p.ph += dt * 1.2; p.x += (p.vx + Math.sin(p.ph) * 28 * p.s) * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (p.y > H + 24 || p.x > W + 40 || p.x < -40) spawn(p, id, false); }
      else if (id === 'winter') { p.life += dt * p.tw; p.x += p.vx * dt; p.y += p.vy * dt; p.al = Math.max(0, Math.sin(p.life)) * .9; if (p.life > 6.283 * 2) { spawn(p, id, false); p.y = rnd(0, H); } if (p.y > H + 10) p.y = -10; }
    }
  }

  function draw(id) {
    ctx.clearRect(0, 0, W, H);
    var S = sprites[vice() ? id + ':vc' : id], i, p, sp, w;
    if (id === 'rain') {
      ctx.lineCap = 'round';
      for (var L = 0; L < 3; L++) {
        ctx.beginPath(); ctx.strokeStyle = 'rgba(170,205,255,' + [.16, .26, .38][L] + ')'; ctx.lineWidth = [.7, 1, 1.4][L];
        for (i = 0; i < P.length; i++) { p = P[i]; if (p.L !== L) continue; ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * .02, p.y - p.vy * .02); }
        ctx.stroke();
      }
      return;
    }
    for (i = 0; i < P.length; i++) {
      p = P[i]; sp = S[p.sp]; if (!sp) continue; w = sp.width * p.s;
      ctx.globalAlpha = p.al;
      if (id === 'spring' || id === 'autumn' || id === 'winter' && p.sp !== 'c') {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(id === 'winter' ? p.life * .15 : p.rot); ctx.scale(id === 'autumn' || id === 'spring' ? Math.abs(Math.cos(p.ph * .9)) * .6 + .4 : 1, 1); ctx.drawImage(sp, -w / 2, -w / 2, w, w); ctx.restore();
      } else ctx.drawImage(sp, p.x - w / 2, p.y - w / 2, w, w);
    }
    ctx.globalAlpha = 1;
  }

  /* ── bucla de animație ── */
  function frame(now) {
    raf = 0; if (!running) return;
    raf = requestAnimationFrame(frame);
    if (now - last < 33) return;               // ~30 fps
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    var t0 = performance.now();
    step(dt, cur, now); draw(cur);
    var cost = performance.now() - t0; avg = avg * .95 + cost * .05; frames++;
    if (frames % 90 === 0 && avg > 5 && P.length > 14) { P.length = Math.round(P.length * .7); }   // auto-degradare dacă un cadru e scump
  }
  function shouldRun() { return cur !== 'none' && !document.hidden && document.body.classList.contains('page-profile-active'); }
  function sync() {
    var on = shouldRun();
    if (layer) layer.style.display = (cur !== 'none' && document.body.classList.contains('page-profile-active')) ? '' : 'none';
    if (on && !REDUCE) { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } }
    else { running = false; if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (REDUCE && cur !== 'none' && layer && layer.style.display !== 'none') { step(.5, cur); draw(cur); } }
  }

  function ensureLayer() {
    if (layer) return;
    layer = document.createElement('div'); layer.id = 'pfs-layer'; layer.setAttribute('aria-hidden', 'true');
    cv = document.createElement('canvas'); layer.appendChild(cv); ctx = cv.getContext('2d');
    document.body.insertBefore(layer, document.body.firstChild);
    size();
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (!cv) return; size(); if (cur !== 'none') fill(cur); }, 200); });
    document.addEventListener('visibilitychange', sync);
    var wasVice = vice();
    new MutationObserver(function () {
      if (vice() !== wasVice) { wasVice = vice(); if (cur !== 'none') { apply(curG); return; } }   // s-a schimbat tema aplicației: refacem culorile efectelor
      sync();
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  /* ── API ── */
  function apply(g) {
    var id = GENDER[g] ? GENDER[g].theme : 'none';
    curG = GENDER[g] ? g : 'none';
    cur = id; document.body.setAttribute('data-pfs', id);
    if (id === 'none') { if (layer) layer.style.display = 'none'; sync(); paintChips(); return; }
    ensureLayer(); size(); build(id); layer.style.background = vice() ? VC_BG : THEMES[id].bg; fill(id); avg = 0; frames = 0;
    ctx.clearRect(0, 0, W, H); step(.016, id); draw(id); sync(); paintChips();
  }
  function norm(v) { v = ({ snow: 'male', spring: 'female' })[v] || v; return GENDER[v] ? v : 'none'; }   /* compatibil cu valorile vechi (snow/spring) */
  function load() { try { return norm(localStorage.getItem(KEY)); } catch (e) { return 'none'; } }
  function saveCloud(id) {
    try {
      var u = me(); if (!u || typeof fbDb === 'undefined' || !fbDb || !fbReady || !(fbAuth && fbAuth.currentUser)) return;
      fbDb.collection('users').doc(u).set({ profileTheme: id }, { merge: true }).catch(function () {});
    } catch (e) {}
  }
  window.setProfileTheme = function (g) {
    if (g !== 'none' && !GENDER[g]) return;
    if (g === curG) g = 'none';                 // atingerea opțiunii active o dezactivează
    try { localStorage.setItem(KEY, g); } catch (e) {}
    apply(g); saveCloud(g);
  };
  function pullCloud() {
    try {
      var u = me(); if (!u || localStorage.getItem(KEY) || typeof fbDb === 'undefined' || !fbDb || !fbReady) return;
      fbDb.collection('users').doc(u).get().then(function (d) { var v = norm(d.exists && d.data().profileTheme); if (v !== 'none' && !localStorage.getItem(KEY)) { try { localStorage.setItem(KEY, v); } catch (e) {} apply(v); } }).catch(function () {});
    } catch (e) {}
  }

  /* ── selector în pagina de profil ── */
  function paintChips() {
    document.querySelectorAll('.pfs-chip').forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-id') === curG); });
  }
  function inject() {
    var page = document.getElementById('page-profile'); if (!page || page.querySelector('.pfs-card')) return;
    var anchor = page.querySelector('.prof-section-card'); if (!anchor) return;
    var chips = ORDER.map(function (g) { var G = GENDER[g]; return '<button class="pfs-chip" data-id="' + g + '" onclick="setProfileTheme(\'' + g + '\')"><span class="ic">' + G.ico + '</span><span class="t">' + G.label + '</span></button>'; }).join('');
    anchor.insertAdjacentHTML('beforebegin', '<div class="pfs-card"><div class="pfs-h">TEMA PROFILULUI</div><div class="pfs-chips">' + chips + '</div></div>');
    paintChips();
  }
  function hook() {
    if (typeof window.buildProfilePage !== 'function' || window.buildProfilePage._pfs) return false;
    var orig = window.buildProfilePage;
    var w = function () { var r = orig.apply(this, arguments); try { inject(); apply(load()); pullCloud(); } catch (e) { console.error('profile-season', e); } return r; };
    w._pfs = true; window.buildProfilePage = w; return true;
  }
  function init() {
    var tries = 0, iv = setInterval(function () {
      tries++; var ok = hook();
      if (ok && document.body.classList.contains('page-profile-active')) { try { inject(); } catch (e) {} }
      if ((window.buildProfilePage && window.buildProfilePage._pfs) || tries > 60) clearInterval(iv);
    }, 250);
    try { var v = load(); if (v !== 'none') apply(v); } catch (e) {}
  }
  window.profileSeason = { apply: apply, themes: THEMES, current: function () { return curG; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
