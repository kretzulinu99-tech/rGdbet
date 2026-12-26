/* lumini.js — luminile alb-albastre ale containerelor din cont. Dă fiecărui container clasa „lum” (muchia luminată, lumini.css) și pornește mișcarea:
   • la prima apariție pe ecran containerul urcă și i se aprinde lumina, pe rând
   • din când în când, și la trecerea mouse-ului, o lumină aleargă pe muchia unui singur container
   Misiunile și „Pariază responsabil” au sticla și muchia, fără mișcare. „Reduce motion” și efectele oprite din Profil opresc animațiile. */
(function () {
  'use strict';
  var W = document.querySelector('.app-wrapper') || document.body, H = document.documentElement, body = document.body, M = window.rgMotion;
  var CONT = '.stat-card,.form-card,.bankroll-health-card,.target-card,.chart-wrap,.bet-item,.soc-post-card,.lab-card,.card,#cartela,.rg-bilet,.msg-section,.prof-hero-modern,.prof-stats-grid,.pf2-card,.pf2-set,.prof-section-card,.sf-state,.rg-banner,#rg-ob';
  var CALM = '#daily-quests-container,.rg-banner';
  /* podeaua se redesenează în culoarea temei alese */
  function podea(a, b) {
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 130" preserveAspectRatio="none">', i, x, h, y;
    function g(id, c, o1, o2, x2, y2) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + x2 + '" y2="' + y2 + '"><stop offset="0" stop-color="' + c + '" stop-opacity="' + o1 + '"/><stop offset="1" stop-color="' + c + '" stop-opacity="' + o2 + '"/></linearGradient>'; }
    function l(x1, y1, x2, y2, c, o, w) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + c + '" stroke-opacity="' + o + '" stroke-width="' + w + '" vector-effect="non-scaling-stroke"/>'; }
    s += '<defs>' + g('f', a, 0, .2, 0, 1) + g('r', a, 0, .34, 0, 1) + '<linearGradient id="o" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="400" y2="0"><stop offset="0" stop-color="' + a + '" stop-opacity="0"/><stop offset=".5" stop-color="' + b + '" stop-opacity=".9"/><stop offset="1" stop-color="' + a + '" stop-opacity="0"/></linearGradient></defs>';
    s += '<rect y="54" width="400" height="76" fill="url(#f)"/>';
    for (i = 0; i < 34; i++) { x = 14 + i * 11.3; h = 10 + Math.abs(Math.sin(i * 1.7)) * 34 * Math.sin((i + 1) / 35 * Math.PI) + 6; s += '<rect x="' + x.toFixed(1) + '" y="' + (54 - h).toFixed(1) + '" width="' + (i % 3 ? 2 : 3.4) + '" height="' + h.toFixed(1) + '" fill="url(#r)"/>'; }
    for (i = -12; i <= 12; i++) s += l(200 + i * 17, 54, 200 + i * 52, 130, a, .34, 1);
    [57, 62, 69, 79, 93, 112].forEach(function (v, k) { s += l(0, v, 400, v, a, .14 + k * .045, 1); });
    s += l(0, 54, 400, 54, 'url(#o)', .3, 5) + l(0, 54, 400, 54, 'url(#o)', 1, 1.3);
    for (i = -6; i <= 6; i += 2) [[62, .7], [79, .55], [112, .4]].forEach(function (p) { y = p[0]; x = 200 + i * (17 + (y - 54) / 76 * 35); s += '<rect x="' + (x - 1) + '" y="' + (y - 1) + '" width="2" height="2" fill="' + b + '" fill-opacity="' + p[1] + '"/>'; });
    return 'url("data:image/svg+xml,' + encodeURIComponent(s + '</svg>') + '")';
  }
  window.rgPodea = podea;   // holo.js desenează cu ea podeaua în culoarea fiecărui container
  function culoare(n, d) { var x = getComputedStyle(H).getPropertyValue(n).trim().split(/[\s,]+/); return 'rgb(' + (x.length === 3 ? x.join(',') : d) + ')'; }
  function pardoseala() { H.style.setProperty('--podea', podea(culoare('--alba', '78,164,255'), culoare('--alb', '236,246,255'))); }
  /* farul, unda, fasciculul și praful: numai pe câteva containere care se văd, ca derularea să rămână ușoară */
  function viu(c) {
    var s = document.createElement('span'); s.className = 'lum-viu'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<i class="scan"></i><i class="far"></i><i class="unda"></i><i class="fir f1"></i><i class="fir f2"></i><i class="fir f3"></i>';
    s.style.setProperty('--d', (-Math.random() * 6).toFixed(2) + 's'); c.appendChild(s);
  }
  function stinge(c) { var s = c.querySelector(':scope>.lum-viu'); if (s) s.remove(); }
  function invie() {
    if (!merge() || M.incet) { W.querySelectorAll('.lum-viu').forEach(function (s) { s.remove(); }); return; }
    var max = innerWidth < 1000 ? 3 : 6, n = W.querySelectorAll('.lum-viu').length;
    vazute.forEach(function (c) {
      if (n >= max || !c.isConnected || c.classList.contains('lum-calm') || c.classList.contains('pc-wrap') || c.offsetHeight < 90 || c.querySelector(':scope>.lum-viu')) return;
      viu(c); n++;
    });
  }
  var vazute = new Set(), venite = new WeakSet(), rand = 0, randT = 0, ultim = null, cer = 0;
  function merge() { return H.dataset.stare === 'cont' && !M.redus && localStorage.getItem('rgb_fx_level') !== 'off'; }
  function gata(c, k) { c.classList.remove(k); if (k === 'lum-vine') c.style.removeProperty('--rand'); }
  function fuge(c) { if (!c || c.classList.contains('lum-calm') || c.classList.contains('lum-fuge') || c.classList.contains('lum-vine')) return; if (W.querySelector('.lum-fuge')) return; c.classList.add('lum-fuge'); setTimeout(gata, 2250, c, 'lum-fuge'); }
  var io = new IntersectionObserver(function (L) {
    L.forEach(function (e) {
      var c = e.target; if (!e.isIntersecting) { vazute.delete(c); stinge(c); return; } vazute.add(c);
      if (venite.has(c)) return; venite.add(c); if (!merge() || c.classList.contains('lum-calm')) return;
      var t = performance.now(); if (t - randT > 200) rand = 0; randT = t;
      var d = Math.min(rand++, 8) * 55; c.style.setProperty('--rand', d + 'ms'); c.classList.add('lum-vine'); setTimeout(gata, d + 850, c, 'lum-vine'); setTimeout(fuge, d + 900, c);
    });
    curand();
  });
  function cauta() {
    cer = 0; H.toggleAttribute('data-fara-efecte', localStorage.getItem('rgb_fx_level') === 'off');
    W.querySelectorAll(CONT).forEach(function (c) {
      if (c.classList.contains('lum')) return;
      var s = getComputedStyle(c); if (s.display === 'none' || s.display === 'contents' || s.borderTopWidth === '0px' || s.backgroundImage === 'none') return;   // cele fără ramă proprie sunt doar grupări în alt container
      if (c.id === 'add-ticket-card' && s.position === 'fixed') return;
      c.classList.add('lum'); if (c.matches(CALM) || c.closest(CALM)) c.classList.add('lum-calm'); io.observe(c);
    });
    invie();
  }
  function curand() { if (!cer) cer = setTimeout(cauta, 40); }
  new MutationObserver(curand).observe(W, { childList: true, subtree: true });
  new MutationObserver(function () { venite = new WeakSet(); curand(); }).observe(body, { attributes: true, attributeFilter: ['data-page'] });
  new MutationObserver(curand).observe(H, { attributes: true, attributeFilter: ['data-stare', 'data-schelet'] });
  new MutationObserver(function () { pardoseala(); curand(); }).observe(H, { attributes: true, attributeFilter: ['data-tema'] });
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse' || M.derulare || !merge()) return;
    var c = e.target.closest ? e.target.closest('.lum') : null; if (c === ultim) return; ultim = c; if (c) fuge(c);
  }, { passive: true });
  setInterval(function () {
    if (document.hidden || M.derulare || !merge() || W.querySelector('.lum-fuge')) return;
    vazute.forEach(function (c) { if (!c.isConnected) { vazute.delete(c); io.unobserve(c); } });
    var L = Array.from(vazute).filter(function (c) { return !c.classList.contains('lum-calm'); }); if (L.length) fuge(L[Math.floor(Math.random() * L.length)]);
  }, 3400);
  pardoseala(); cauta();
})();
