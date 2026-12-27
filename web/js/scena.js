/* scena.js — fundalul comun al ecranului de conectare și al contului: stadionul, lumina temei și vremea.
   La conectare rulează stadionul viu al primei pagini (public/assets/stadion.js); în cont rămâne o imagine deja estompată, fără cost la derulare.
   Vremea: o plăcuță desenată o singură dată pe strat, coborâtă de compozitorul browserului (transform), deci derularea nu o simte. */
(function () {
  'use strict';
  var H = document.documentElement, S = document.getElementById('scena'); if (!S) return;
  S.innerHTML = '<div class="sc-stadion"></div><div class="sc-viu hero" data-mouse="#auth-screen" data-minge=".655"><div class="copy"></div></div><div class="sc-umbra"></div><div class="sc-lumina"></div><div class="sc-raze"><i></i><i></i></div><div class="sc-vreme"></div>';
  var viuEl = S.querySelector('.sc-viu'), vreme = S.querySelector('.sc-vreme'), slab = navigator.deviceMemory && navigator.deviceMemory < 3;

  /* ── vremea ── */
  var FEL = {                                                                       // [mărimea plăcii, picături, secunde pe cădere, deplasare laterală, opacitate]
    zapada: [[420, 26, 11, 60, .8], [300, 30, 17, -36, .5], [210, 26, 26, 21, .35]],
    petale: [[460, 9, 13, 90, .8], [340, 9, 20, -70, .5]],
    ploaie: [[360, 34, .62, -40, .5], [300, 44, .95, -33, .3]]
  };
  function placa(fel, k, n, strat) {
    var c = document.createElement('canvas'), d = Math.min(1.5, devicePixelRatio || 1); c.width = c.height = Math.round(k * d); var g = c.getContext('2d'); g.scale(d, d);
    var s = 7 + strat * 13, r = function () { return (s = s * 16807 % 2147483647) / 2147483647; }; for (var q = 0; q < 5; q++) r();
    for (var i = 0; i < n; i++) {
      var x = r() * k, y = r() * k, m = r(), pune = function (f) { [-k, 0, k].forEach(function (a) { [-k, 0, k].forEach(function (b) { g.save(); g.translate(x + a, y + b); f(); g.restore(); }); }); };   // pe margini continuă în placa vecină
      if (fel === 'zapada') { var R = [2.6, 1.8, 1.2][strat] * (.6 + m * .8); pune(function () { var o = g.createRadialGradient(0, 0, 0, 0, 0, R * 1.7); o.addColorStop(0, 'rgba(255,255,255,.95)'); o.addColorStop(.45, 'rgba(238,246,255,.7)'); o.addColorStop(1, 'rgba(230,242,255,0)'); g.fillStyle = o; g.beginPath(); g.arc(0, 0, R * 1.7, 0, 6.3); g.fill(); }); }
      else if (fel === 'petale') { var a = r() * 6.3, z = (strat ? .7 : 1) * (.7 + m * .6); pune(function () { g.rotate(a); g.scale(z, z * (.5 + m * .5)); var o = g.createLinearGradient(-7, -7, 7, 7); o.addColorStop(0, '#ffe3f0'); o.addColorStop(1, '#ff9fc8'); g.fillStyle = o; g.beginPath(); g.moveTo(0, -9); g.bezierCurveTo(9, -6, 7, 6, 0, 9); g.bezierCurveTo(-7, 6, -9, -6, 0, -9); g.fill(); }); }
      else { var L = (strat ? 26 : 40) * (.7 + m * .6); pune(function () { var o = g.createLinearGradient(L * .11, -L, 0, 0); o.addColorStop(0, 'rgba(200,222,255,0)'); o.addColorStop(1, 'rgba(214,232,255,.75)'); g.strokeStyle = o; g.lineWidth = strat ? 1 : 1.3; g.beginPath(); g.moveTo(L * .11, -L); g.lineTo(0, 0); g.stroke(); }); }
    }
    return 'url(' + c.toDataURL('image/png') + ')';
  }
  var pus = '';
  function arata() {
    var v = H.dataset.vreme || 'senin', F = localStorage.getItem('rgb_fx_level') === 'off' || rgMotion.redus ? null : FEL[v];
    vreme.classList.toggle('pornit', !!F); if (!F || pus === v) return; pus = v;
    vreme.innerHTML = ''; F.slice(0, slab ? 1 : 9).forEach(function (f, i) {
      var e = document.createElement('i'); e.style.cssText = '--t:' + f[0] + ';--d:' + f[2] + 's;--dx:' + (v === 'ploaie' ? f[3] : 0) + ';--o:' + f[4] + ';--img:' + placa(v, f[0], f[1], i); vreme.appendChild(e);
    });
  }
  /* zăpada și petalele sunt aceleași cu tema de profil de pe telefon; ploaia și cerul senin există doar aici */
  function citeste() { var w = localStorage.getItem('rgb_weather'), p = localStorage.getItem('rgb_profile_theme'); H.dataset.vreme = w === 'ploaie' ? w : p === 'male' ? 'zapada' : p === 'female' ? 'petale' : 'senin'; arata(); window.dispatchEvent(new CustomEvent('rg-vreme', { detail: H.dataset.vreme })); }
  window.rgVreme = function (v) {
    var p = { zapada: 'male', petale: 'female' }[v] || 'none', acum = localStorage.getItem('rgb_profile_theme') || 'none';
    if (v === 'ploaie') localStorage.setItem('rgb_weather', v); else localStorage.removeItem('rgb_weather');
    if (p !== acum && window.setProfileTheme) setProfileTheme(p === 'none' ? acum : p);   // apăsarea opțiunii active o stinge
    citeste();
  };
  new MutationObserver(citeste).observe(document.body, { attributes: true, attributeFilter: ['data-pfs'] });
  document.addEventListener('visibilitychange', function () { if (document.hidden) H.dataset.ascuns = ''; else delete H.dataset.ascuns; });

  /* ── stadionul viu, doar cât ecranul de conectare e deschis ── */
  var api = null, pornit = false;
  function porneste() {
    if (pornit || rgMotion.redus || innerWidth < 1000 || slab || !window.WebGL2RenderingContext) return; pornit = true;
    var cv = document.createElement('canvas'); cv.id = 'teren'; viuEl.prepend(cv);
    window.__stadionGata = function (a) { api = a; if (H.dataset.stare !== 'login') return opreste(); viuEl.classList.add('gata'); };
    var s = document.createElement('script'); s.src = window.RG_STADION; s.onerror = function () { pornit = false; }; document.head.appendChild(s);
  }
  function opreste() { if (!pornit) return; pornit = false; if (api && api.destroy) api.destroy(); api = null; viuEl.classList.remove('gata', 'viu'); var c = document.getElementById('teren'); if (c) c.remove(); }
  window.addEventListener('rg-stare', function (e) { if (e.detail === 'login') setTimeout(porneste, 750); });
  window.addEventListener('rg-trecut', function (e) { if (e.detail !== 'login') opreste(); });
  window.addEventListener('rg-stare', function (e) { if (e.detail !== 'login' && !H.dataset.trece) opreste(); });

  /* ── temele sunt lumini: aceeași scenă, alt reflector ── */
  var aplica = window.applyThemeById;
  if (aplica) window.applyThemeById = function (id) { var r = aplica.apply(this, arguments); H.dataset.tema = localStorage.getItem('rgb_theme') || id || 'neon'; window.dispatchEvent(new CustomEvent('rg-tema')); return r; };

  window.rgScena = { vreme: citeste, minge: function () { if (api && api.kick) api.kick(Math.random() * 1.5 - .75, Math.random() * 1.4 - .7); } };
  citeste(); if (H.dataset.stare === 'login') window.addEventListener('load', function () { setTimeout(porneste, 60); });
})();
