/* intrare.js — tabela de arenă de la conectare: straturile ei (aspectul e în intrare.css), sportul ales și mingea care înaintează spre poartă.
   Totul e decor (aria-hidden): câmpurile, mesajele și butoanele sunt cele ale aplicației, neatinse. */
(function () {
  'use strict';
  var C = document.querySelector('.auth-card'); if (!C) return;
  var $ = function (id) { return document.getElementById(id); };
  var svg = function (w, h, d) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" fill="none" stroke="#fff" ' + d) + '")'; };
  var linii = function (d) { return svg(300, 400, 'stroke-width="1.6" stroke-opacity=".10"><rect x="4" y="4" width="292" height="392"/>' + d + '</svg>'); };
  var poarta = svg(38, 27, 'stroke-width="1"><path stroke-opacity=".5" d="M8 3v24M13 3v24M18 3v24M23 3v24M28 3v24M3 8h32M3 13h32M3 18h32M3 23h32"/><path stroke-width="3" d="M2 27V2h34v25"/></svg>');
  var plasa = svg(38, 27, 'stroke-width="1"><path stroke-opacity=".6" d="M8 7v13M13 7v13M18 7v13M23 7v13M28 7v13M4 11h30M4 15h30M4 20h30"/><path stroke-width="3" d="M3 27V3M35 27V3"/><path stroke-width="2.4" d="M3 6h32"/></svg>');
  var cos = svg(38, 27, 'stroke-width="2"><rect x="4" y="1" width="30" height="16" rx="1"/><path stroke-width="1.4" d="M13 6h12v8H13z"/><path stroke="#ff7a2a" stroke-width="2.6" d="M11 16h16"/><path stroke-width="1.1" d="M12 17l3 9h8l3-9M16 17l5 9M22 17l-5 9"/></svg>');
  /* sporturile de pe raft, în ordinea rândurilor din sporturi.webp și terenuri.webp: lumina, liniile terenului și ținta */
  var SPORT = [
    ['70 235 150', linii('<path d="M4 200h292M75 4v60h150V4M75 396v-60h150v60M115 4v22h70V4M115 396v-22h70v22"/><circle cx="150" cy="200" r="44"/>'), poarta],
    ['255 140 50', linii('<path d="M4 200h292M108 4v92h84V4M108 396v-92h84v92M30 4v42a120 118 0 0 0 240 0V4M30 396v-42a120 118 0 0 1 240 0v42"/><circle cx="150" cy="200" r="34"/>'), cos],
    ['200 240 60', linii('<path d="M4 200h292M44 4v392M256 4v392M44 112h212M44 288h212M150 112v176"/>'), plasa],
    ['178 140 255', linii('<path d="M4 200h292M4 134h292M4 266h292"/>'), plasa],
    ['90 205 255', linii('<path d="M4 200h292M4 140h292M4 260h292M4 40h292M4 360h292"/><circle cx="150" cy="200" r="36"/><circle cx="76" cy="88" r="30"/><circle cx="224" cy="88" r="30"/><circle cx="76" cy="312" r="30"/><circle cx="224" cy="312" r="30"/>'), poarta]
  ];
  var A = document.createElement('div'); A.className = 'ac'; A.setAttribute('aria-hidden', 'true');
  A.innerHTML = '<i class="ac-balta"></i><i class="ac-umbra"></i><i class="ac-canal"><b></b></i><i class="ac-ecran"></i>' +
    '<i class="ac-aer"><i class="ac-con"></i><i class="ac-con"></i><i class="ac-praf"></i><i class="ac-scan"></i><i class="ac-luz"></i></i><i class="ac-rama"></i><i class="ac-halo"></i>' +
    '<span class="ac-raft">' + SPORT.map(function (_, i) { return '<i class="ac-sport" data-s="' + i + '" style="--i:' + i + '"><b></b></i>'; }).join('') + '</span>' +
    '<span class="ac-teren"><i class="ac-poarta"></i><i class="ac-drum"><i class="ac-minge"><b></b></i></i></span>';
  C.prepend(A);

  /* sportul ales: la clic pe o minge; până atinge cineva formularul, se schimbă singur */
  var raft = A.querySelector('.ac-raft'), teren = A.querySelector('.ac-teren'), locuri = raft.children, ales = 0, ceas = 0;
  function alege(i) {
    ales = i; C.style.setProperty('--sp', SPORT[i][0]); A.style.setProperty('--s', i); A.style.setProperty('--linii', SPORT[i][1]); A.style.setProperty('--poarta', SPORT[i][2]);
    for (var k = 0; k < locuri.length; k++) locuri[k].classList.toggle('ales', k === i);
  }
  function opreste() { clearInterval(ceas); ceas = -1; }
  function porneste() { if (!ceas) ceas = setInterval(function () { if (!document.hidden && fx() && document.documentElement.dataset.stare === 'login') alege((ales + 1) % SPORT.length); }, 7000); }
  raft.addEventListener('click', function (e) { var l = e.target.closest('.ac-sport'); if (l) { opreste(); alege(+l.dataset.s); } });
  C.addEventListener('focusin', opreste); C.addEventListener('pointerdown', opreste);
  alege(0); porneste();

  /* ce înseamnă „completat” pentru fiecare câmp; e doar un semn vizual, verificarea adevărată o face aplicația */
  var email = function (v) { return /^\S+@\S+\.\S{2,}$/.test(v.trim()); }, plin = function (n) { return function (v) { return v.trim().length >= n; }; };
  var PASI = {
    'panel-login': [['login-user', email], ['login-pass', plin(1)], ['login-tc']],
    'panel-register': [['reg-username', plin(3)], ['reg-email', email], ['reg-pass', plin(6)], ['reg-pass2', function (v) { return v.length > 5 && v === $('reg-pass').value; }], ['reg-tc']],
    'panel-forgot': [['forgot-email', email]]
  };
  var cer = 0, panou = '', linie = A.querySelector('.ac-scan');
  function fx() { return !rgMotion.redus && localStorage.getItem('rgb_fx_level') !== 'off'; }
  function socoteste() {
    cer = 0; var p = C.querySelector('.auth-panel.active'), L = p && PASI[p.id]; if (!L) return;
    var n = L.filter(function (x) { var e = $(x[0]); return e && (x[1] ? x[1](e.value) : e.checked); }).length;
    A.style.setProperty('--p', (n / L.length).toFixed(3)); C.classList.toggle('ac-gol', n === L.length);
    if (panou && panou !== p.id && fx()) linie.animate([{ transform: 'translate3d(0,-90px,0)', opacity: 1 }, { transform: 'translate3d(0,' + C.offsetHeight + 'px,0)', opacity: .7 }], { duration: 700, easing: 'cubic-bezier(.4,0,.3,1)' });
    panou = p.id;
  }
  function curand() { if (!cer) cer = setTimeout(socoteste, 30); }
  ['input', 'change', 'focusout'].forEach(function (n) { C.addEventListener(n, curand); });
  var panouri = new MutationObserver(curand); C.querySelectorAll('.auth-panel').forEach(function (p) { panouri.observe(p, { attributes: true, attributeFilter: ['class'] }); });
  new MutationObserver(curand).observe(C, { childList: true });
  window.addEventListener('rg-stare', curand); window.addEventListener('load', function () { setTimeout(socoteste, 400); });

  /* mouse: lumina de pe ecran urmărește cursorul, iar mingile și terenul se mută puțin față de ramă, ca la un obiect cu adâncime */
  var rl = 0, px = 0, py = 0, luz = A.querySelector('.ac-luz'), aer = A.querySelector('.ac-aer');
  function adancime(x, y) { raft.style.transform = 'translate3d(' + (x * 4).toFixed(1) + 'px,' + (y * 2).toFixed(1) + 'px,0)'; teren.style.transform = 'translate3d(' + (x * 3).toFixed(1) + 'px,0,0)'; }
  C.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; px = e.clientX; py = e.clientY; if (!rl) rl = requestAnimationFrame(function () {
    rl = 0; if (!fx()) return; var r = C.getBoundingClientRect(), x = px - r.left, y = py - r.top;
    luz.style.transform = 'translate3d(' + (x - aer.offsetLeft).toFixed(0) + 'px,' + (y - aer.offsetTop).toFixed(0) + 'px,0)'; adancime(x / r.width * 2 - 1, y / r.height * 2 - 1);
  }); }, { passive: true });
  C.addEventListener('pointerleave', function () { adancime(0, 0); });

  /* eroare: tabla se scutură scurt (culoarea o dă CSS-ul) */
  var er = $('auth-error'), era = false;
  if (er) new MutationObserver(function () { var e = er.classList.contains('show'); if (e && !era && fx()) A.animate([0, -7, 6, -4, 3, 0].map(function (x) { return { transform: 'translate3d(' + x + 'px,0,0)' }; }), { duration: 380 }); era = e; }).observe(er, { attributes: true, attributeFilter: ['class'] });

  /* la apăsarea butonului, mingea mare din scenă pleacă spre poartă */
  C.addEventListener('click', function (e) { var b = e.target.closest('#btn-login,#btn-register'); if (b && !b.disabled && fx()) rgScena.minge(); });
  socoteste();
})();
