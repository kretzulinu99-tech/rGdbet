/* intrare.js — tabela de stadion de la conectare: straturile ei (aspectul e în intrare.css) și mingea care înaintează spre poartă.
   Totul e decor (aria-hidden): câmpurile, mesajele și butoanele sunt cele ale aplicației, neatinse. */
(function () {
  'use strict';
  var C = document.querySelector('.auth-card'); if (!C) return;
  var $ = function (id) { return document.getElementById(id); }, lampa = function (n) { return '<i style="--i:' + n + '"><b></b></i>'; };
  var A = document.createElement('div'); A.className = 'ac'; A.setAttribute('aria-hidden', 'true');
  A.innerHTML = '<i class="ac-balta"></i><i class="ac-umbra"></i><i class="ac-grosime"></i><i class="ac-muchie"></i><i class="ac-canal"><b></b></i><i class="ac-metal"></i>' +
    '<i class="ac-ecran"></i><i class="ac-luz"><b></b></i><i class="ac-aer"><i class="ac-con"></i><i class="ac-con"></i><i class="ac-praf"></i><i class="ac-scan"></i></i>' +
    '<span class="ac-lampi">' + [5, 4, 3, 2, 1].map(lampa).join('') + '<span class="ac-coroana fa-solid fa-crown"></span>' + [1, 2, 3, 4, 5].map(lampa).join('') + '</span>' +
    '<span class="ac-teren"><i class="ac-poarta"></i><i class="ac-drum"><i class="ac-minge"><b></b></i></i></span>';
  C.prepend(A);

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

  /* mouse: lumina de pe ecran urmărește cursorul, iar grosimea tablei se mută invers, ca la un obiect adevărat */
  var rl = 0, px = 0, py = 0, luz = A.querySelector('.ac-luz>b'), gros = A.querySelector('.ac-grosime');
  C.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; px = e.clientX; py = e.clientY; if (!rl) rl = requestAnimationFrame(function () {
    rl = 0; if (!fx()) return; var r = C.getBoundingClientRect(), x = px - r.left, y = py - r.top;
    luz.style.transform = 'translate3d(' + (x - 16).toFixed(0) + 'px,' + (y - 46).toFixed(0) + 'px,0)';
    gros.style.transform = 'translate3d(' + (-(x / r.width * 2 - 1) * 8).toFixed(1) + 'px,' + (-(y / r.height * 2 - 1) * 3).toFixed(1) + 'px,0)';
  }); }, { passive: true });
  C.addEventListener('pointerleave', function () { gros.style.transform = ''; });

  /* eroare: tabela se scutură scurt (culoarea o dă CSS-ul) */
  var er = $('auth-error'), era = false;
  if (er) new MutationObserver(function () { var e = er.classList.contains('show'); if (e && !era && fx()) A.animate([0, -7, 6, -4, 3, 0].map(function (x) { return { transform: 'translate3d(' + x + 'px,0,0)' }; }), { duration: 380 }); era = e; }).observe(er, { attributes: true, attributeFilter: ['class'] });

  /* la apăsarea butonului, mingea mare din scenă pleacă spre poartă */
  C.addEventListener('click', function (e) { var b = e.target.closest('#btn-login,#btn-register'); if (b && !b.disabled && fx()) rgScena.minge(); });
  socoteste();
})();
