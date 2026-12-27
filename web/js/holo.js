/* holo.js — fiecare container primește un rol după ce arată (data-holo): de aici își ia culoarea, desenul din colț și podeaua (aspectul e în holo.css).
   La atingere (deget sau mouse) containerul se apleacă spre punctul atins, iar de acolo pornește un val de lumină.
   Calendarul nu are rol: își păstrează aspectul lui. */
(function () {
  'use strict';
  var M = window.rgMotion, D = document;
  /* rol · ce containere · culoarea („” = a temei) · desenul din colț (pe 100×100) · 1 = podea cu grilă în culoarea lui. Primul rol care se potrivește câștigă. */
  var R = [
    ['profit', '.chart-wrap.pc-wrap', '', ''],

    /* prima pagină */
    ['tabela', '#page-home>.bankroll-health-card', '78 164 255', ''],
    ['victorii', '.bh-grid>.stat-card', '57 217 138', '<circle cx="50" cy="50" r="34"/><circle cx="50" cy="50" r="25" stroke-dasharray="4 6"/><path d="M36 50l10 10 19-21" stroke-width="5"/>'],
    ['randament', '.bh-cell:has(#bh-yield)', '78 164 255', '<path d="M22 86V68M40 86V60M58 86V66M76 86V46" stroke-width="8"/><path d="M14 52l22-18 16 9 30-27M68 14h16v16"/>'],
    ['miza', '.bh-cell:has(#bh-staked)', '255 196 44', '<ellipse cx="58" cy="30" rx="28" ry="10"/><path d="M30 30v16c0 6 13 10 28 10s28-4 28-10V30M30 46v16c0 6 13 10 28 10s28-4 28-10V46M30 62v14c0 6 13 10 28 10s28-4 28-10V62"/>'],
    ['cadere', '.bh-cell:has(#bh-drawdown)', '255 107 127', '<path d="M10 24l22 20 14-10 20 34 22 12M72 80h18V62"/><path d="M10 90h80" stroke-dasharray="4 7"/>'],
    ['asteptare', '#in-asteptare', '255 170 60', '<circle cx="54" cy="46" r="36"/><circle cx="54" cy="46" r="29" stroke-dasharray="1 8" stroke-width="4"/><path d="M54 24v22l16 11" stroke-width="3"/>', 1],
    ['rand', '.rg-rand', '255 184 77', ''],
    ['obiectiv', '#goal3d', '255 204 40', '<path d="M8 16h84v58M8 16v58M8 30h84M8 44h84M8 58h84M22 16v58M36 16v58M50 16v58M64 16v58M78 16v58" stroke-width="1"/><circle cx="62" cy="62" r="15" stroke-width="3"/><path d="M62 53l8 6-3 10H57l-3-10z"/>', 1],
    ['banca', '#banca', '40 214 190', '<circle cx="54" cy="46" r="38"/><circle cx="54" cy="46" r="30" stroke-dasharray="3 6"/><circle cx="54" cy="46" r="9"/><path d="M54 16v21M54 55v21M24 46h21M63 46h21" stroke-width="4"/>', 1],
    ['sport', '#sport-distribution-section', '88 220 110', '<path d="M6 12h88v68H6zM50 12v68M6 30h16v32H6M94 30H78v32h16"/><circle cx="50" cy="46" r="14"/>', 1],
    ['misiuni', '#daily-quests-container', '168 135 255', '<path d="M56 6l30 17v34L56 74 26 57V23z"/><path d="M56 22l5 12 13 1-10 9 3 13-11-7-11 7 3-13-10-9 13-1z"/>', 1],
    ['misiune', '.quest-card', '168 135 255', ''],
    ['calculator', '#income-calculator', '34 211 238', '<path d="M22 8h60v84H22zM30 18h44v18H30z"/><path d="M32 48h8M48 48h8M64 48h8M32 62h8M48 62h8M64 62h8M32 76h8M48 76h8M64 76h8" stroke-width="7"/>', 1],
    ['responsabil', '.rg-banner', '255 148 92', '<path d="M56 8l32 12v24c0 22-14 36-32 44-18-8-32-22-32-44V20z"/><path d="M42 46l11 11 19-22" stroke-width="4"/>', 1],

    /* coloana jucătorului și biletele */
    ['jucator', '#cartela', '110 190 255', '<path d="M56 6l8 17 19 2-14 13 4 19-17-10-17 10 4-19-14-13 19-2z"/><path d="M30 66l26 12 26-12M30 78l26 12 26-12" stroke-width="3"/>', 1],
    ['forma', '#lateral .stats-grid>.stat-card', '110 230 170', '<path d="M4 52h20l9-28 15 52 11-36 9 18 6-6h22" stroke-width="3"/>', 1],
    ['serie', '.streak-bar', '255 122 50', '<path d="M56 6c5 20 26 26 26 50a26 26 0 0 1-52 0c0-12 7-19 11-24 1 10 6 13 9 14-5-17-1-30 6-40z"/>'],
    ['formular', '#add-ticket-card', '34 211 255', '<path d="M18 22h64v18a10 10 0 0 0 0 20v18H18V60a10 10 0 0 0 0-20z"/><path d="M50 38v24M38 50h24" stroke-width="4"/>', 1],
    ['bilet', '.rg-bilet', 'var(--c)', ''],

    /* laborator și simulator */
    ['tabela-meci', '.lab-matchup-card:has(.dss-sb-wrap)', '120 190 255', '', 1],
    ['duel', '.lab-matchup-card', '190 140 255', '<path d="M14 18l30 40M44 18L14 58M58 42l14 40 14-40" stroke-width="3"/>', 1],
    ['setari-meci', '.lab-card:has(.dss-global)', '130 170 255', '<path d="M12 26h76M12 50h76M12 74h76"/><circle cx="34" cy="26" r="8"/><circle cx="66" cy="50" r="8"/><circle cx="42" cy="74" r="8"/>', 1],
    ['echipa-a', '.lab-card:has(#lab-body-dssTeamA)', '70 150 255', '<path d="M12 48L52 14l40 34M22 42v44h60V42M42 86V62h20v24"/>', 1],
    ['echipa-b', '.lab-card:has(#lab-body-dssTeamB)', '255 95 115', '<path d="M54 8c5 0 7 6 7 12v17l31 19v10L61 56v20l10 8v8l-17-5-17 5v-8l10-8V56L16 66V56l31-19V20c0-6 2-12 7-12z"/>', 1],
    ['xg', '.lab-card:has(#lab-body-xg)', '255 204 40', '<circle cx="54" cy="46" r="34"/><circle cx="54" cy="46" r="18"/><circle cx="54" cy="46" r="4"/><path d="M54 4v18M54 70v18M12 46h18M78 46h18"/>', 1],
    ['goluri', '.lab-card:has(#lab-body-goals)', '78 164 255', '<circle cx="54" cy="46" r="38"/><path d="M54 30l16 12-6 19H44l-6-19zM54 30V8M70 42l20-7M64 61l13 18M44 61L31 79M38 42l-20-7"/>', 1],
    ['formaechipe', '.lab-card:has(#lab-body-form)', '57 217 138', '<path d="M14 84V56M32 84V34M50 84V48M68 84V20M86 84V40" stroke-width="9"/><path d="M6 90h88"/>', 1],
    ['model', '.lab-card:has(#lab-body-model)', '168 135 255', '<circle cx="22" cy="30" r="9"/><circle cx="22" cy="72" r="9"/><circle cx="56" cy="50" r="11"/><circle cx="86" cy="24" r="8"/><circle cx="86" cy="76" r="8"/><path d="M30 34l17 11M30 68l17-13M65 44l15-15M65 57l15 14"/>', 1],
    ['cote', '.lab-card:has(#lab-body-odds)', '255 170 60', '<circle cx="54" cy="46" r="36"/><path d="M42 58l26-26" stroke-width="4"/><circle cx="43" cy="34" r="6"/><circle cx="67" cy="57" r="6"/>', 1],
    ['rezultate', '.lab-results-card', '60 230 190', '<circle cx="54" cy="48" r="38"/><circle cx="54" cy="48" r="24"/><circle cx="54" cy="48" r="10"/><path d="M54 48l27-27" stroke-width="3"/>', 1],
    ['laborator', '.lab-card', '150 140 255', '<path d="M40 10h28M45 10v28L22 80c-3 6 0 10 6 10h52c6 0 9-4 6-10L63 38V10M32 64h44"/>', 1],
    ['celula', '.lab-stat-cell', '150 140 255', ''],

    /* comunitate și profil */
    ['postare', '.soc-post-card', '236 110 210', '<circle cx="26" cy="28" r="9"/><circle cx="76" cy="20" r="7"/><circle cx="56" cy="56" r="12"/><circle cx="22" cy="78" r="7"/><circle cx="84" cy="72" r="9"/><path d="M33 34l14 14M63 46l9-20M46 62L28 74M68 60l9 7"/>', 1],
    ['mesaje', '.msg-section', '45 212 220', '<path d="M14 30h62v46H14zM14 30l31 25 31-25"/><path d="M70 12a22 22 0 0 1 22 22M72 22a12 12 0 0 1 10 10"/>', 1],
    ['identitate', '.prof-hero-modern', '', '<path d="M30 78c-8-14-10-40 6-52 14-11 38-6 42 14M40 84c-7-14-8-34 0-42 9-9 24-4 24 9M52 88c-4-10-4-24-1-31M66 84c6-10 8-22 7-32M78 74c3-8 4-14 4-20"/>', 1],
    ['podium', '.prof-stats-grid', '255 196 44', ''],
    ['treapta1', '.prof-stat-card:nth-child(1)', '255 196 44', ''],
    ['treapta2', '.prof-stat-card:nth-child(2)', '57 217 138', ''],
    ['treapta3', '.prof-stat-card:nth-child(3)', '78 164 255', ''],
    ['stadion', '#stadionul-tau', '190 220 255', '<path d="M30 8h44v26H30zM52 34v58M34 92h36"/><path d="M39 17h4M50 17h4M61 17h4M39 25h4M50 25h4M61 25h4" stroke-width="5"/>', 1],
    ['vitrina', '.pf2-card:has(.pf2-showcase)', '255 190 70', '<path d="M34 12h40v20c0 14-9 24-20 24s-20-10-20-24zM34 18H20c0 14 6 20 16 21M74 18h14c0 14-6 20-16 21M54 56v18M40 86h28M44 74h20v12H44z"/>', 1],
    ['activitate', '.pf2-card', '255 122 50', '<path d="M60 4L28 52h22l-8 44 36-54H54z" stroke-width="3"/>', 1],
    ['placa', '.pf2-tile', '110 190 255', ''],
    ['setari', '.pf2-set,.prof-section-card', '150 172 215', '<circle cx="56" cy="46" r="13"/><circle cx="56" cy="46" r="28"/><path d="M56 6v12M56 74v12M16 46h12M84 46h12M28 18l9 9M75 65l9 9M84 18l-9 9M37 65l-9 9" stroke-width="6"/>', 1],
    ['stare', '.sf-state', '120 200 255', '', 1],
    ['insigna', '.badge-item,.th-card,.lab-sel-card,.gen-card', '110 190 255', ''],

    /* ferestre, intrare, abonament */
    ['intrare', '.auth-card', '78 164 255', ''],                                    // aspectul e în intrare.css
    ['premium', '#rg-up .rg-offer,#rg-up .rg-demo,#rg-up .rg-kpis', '255 204 40', ''],
    ['fereastra', '.modal-box,.confirm-ticket-box,.sf-sheet-box,.dss-modal-box,.prof-avatar-box,.prof-edit-box,.soc-pick-box,.msg-actions-box,.pv-container,.rg-dlg,#bhi-pop', '', '', 1],

    /* meniul din stânga și butoanele lui de jos */
    ['m-acasa', '.bottom-nav .nav-btn[data-page=home]', '34 211 255', ''],
    ['m-bilete', '.bottom-nav .nav-btn-center', '255 196 44', ''],
    ['m-lab', '.bottom-nav .nav-btn[data-page=lab]', '168 135 255', ''],
    ['m-sim', '.bottom-nav .nav-btn[data-page=match]', '57 217 138', ''],
    ['m-social', '.bottom-nav .nav-btn[data-page=social]', '236 110 210', ''],
    ['m-mesaje', '.bottom-nav .nav-btn[data-page=messages]', '45 212 220', ''],
    ['m-profil', '.bottom-nav .nav-btn[data-page=profile]', '90 160 255', ''],
    ['m-info', '.bottom-nav .nav-btn[data-page=info]', '120 190 255', ''],
    ['m-premium', '#sina-premium', '255 204 0', ''],
    ['m-mic', '.top-badges-btn,.lang-selector', '110 190 255', '']
  ];

  var css = '';
  R.forEach(function (r) {
    var c = r[2], fix = c && c.indexOf('var') !== 0, rgb = fix ? 'rgb(' + c.replace(/ /g, ',') + ')' : 'rgb(236,246,255)', regula = c ? '--alba:' + c + ';' : '';
    if (r[3]) regula += '--motiv:url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="' + rgb + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".42">' + r[3] + '</svg>') + '");';
    if (r[4] && fix && window.rgPodea) regula += '--pod:' + rgPodea(rgb, 'rgb(236,246,255)') + ';';
    if (regula) css += ':root [data-holo="' + r[0] + '"]{' + regula + '}';
  });
  var foaie = D.createElement('style'); foaie.id = 'holo-roluri'; foaie.textContent = css; D.head.appendChild(foaie);

  var cer = 0;
  function pune() {
    cer = 0;
    R.forEach(function (r) { var L = D.querySelectorAll(r[1]); for (var i = 0; i < L.length; i++) if (!L[i].dataset.holo) L[i].dataset.holo = r[0]; });
  }
  new MutationObserver(function (L) {                                               // numai la elemente noi: cifrele și cronometrele care se rescriu nu contează
    if (!cer && L.some(function (m) { return [].some.call(m.addedNodes, function (n) { return n.nodeType === 1 && n.className !== 'holo-val'; }); })) cer = setTimeout(pune, 50);
  }).observe(D.body, { childList: true, subtree: true });
  pune();

  /* tubul de lumină care coboară pe marginea meniului */
  var nav = D.getElementById('bottomNav');
  if (nav) { var tub = D.createElement('i'); tub.className = 'holo-tub'; tub.setAttribute('aria-hidden', 'true'); nav.appendChild(tub); }

  /* ── atingerea ── */
  var ZERO = 'perspective(900px) rotateX(0deg) rotateY(0deg) scale(1)', apasat = null;
  function opr() { return M.redus || localStorage.getItem('rgb_fx_level') === 'off'; }
  function inclinat(c, x, y, s) {                                                     // x, y între -0,5 și 0,5; cardurile mari se apleacă mai puțin
    var max = Math.max(2.2, Math.min(9, 2600 / Math.max(c.offsetWidth, c.offsetHeight, 1)));
    return 'perspective(900px) rotateX(' + (-y * 2 * max).toFixed(2) + 'deg) rotateY(' + (x * 2 * max).toFixed(2) + 'deg) scale(' + s + ')';
  }
  function punct(c, e) {
    var b = c.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    function t(v) { return Math.max(-.5, Math.min(.5, v)); }
    return { x: x, y: y, nx: t(x / (b.width || 1) - .5), ny: t(y / (b.height || 1) - .5) };
  }
  function val(c, p) {
    if (getComputedStyle(c).position === 'static') c.style.position = 'relative';
    var s = D.createElement('span'), i = D.createElement('i'); s.className = 'holo-val'; s.setAttribute('aria-hidden', 'true');
    if (c.scrollTop) s.style.translate = '0 ' + c.scrollTop + 'px';
    i.style.left = p.x + 'px'; i.style.top = p.y + 'px'; s.appendChild(i); c.appendChild(s);
    var a = i.animate([{ transform: 'scale(.08)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], { duration: 750, easing: 'cubic-bezier(.2,.7,.3,1)' });
    a.onfinish = a.oncancel = function () { s.remove(); };
  }
  function lasa() {
    var a = apasat; if (!a) return; apasat = null;
    setTimeout(function () {                                                           // și la o atingere scurtă apucă să se vadă aplecarea
      a.c.animate([{ transform: a.t }, { transform: inclinat(a.c, -a.nx * .45, -a.ny * .45, 1.008), offset: .42 }, { transform: ZERO }], { duration: 520, easing: 'cubic-bezier(.25,.8,.3,1)', composite: 'add' });
      a.an.cancel();
    }, Math.max(0, 130 - (performance.now() - a.de)));
  }
  D.addEventListener('pointerdown', function (e) {
    lasa();
    if (opr() || (e.pointerType === 'mouse' && e.button !== 0) || !e.target.closest) return;
    var c = e.target.closest('[data-holo]'); if (!c) return;
    var p = punct(c, e), rol = c.dataset.holo, comanda = e.target.closest('input,select,textarea,button,a,label,[onclick],[role=button]');
    val(c, p);
    /* pe un buton sau câmp din card se aprinde doar lumina: comanda nu trebuie să fugă de sub deget */
    if ((comanda && comanda !== c && c.contains(comanda)) || rol === 'fereastra' || rol === 'intrare') return;
    var t = inclinat(c, p.nx, p.ny, .985);
    apasat = { c: c, t: t, nx: p.nx, ny: p.ny, de: performance.now(), an: c.animate([{ transform: ZERO }, { transform: t }], { duration: 130, easing: 'ease-out', fill: 'forwards', composite: 'add' }) };
  }, { passive: true });
  D.addEventListener('pointermove', function (e) {
    var a = apasat; if (!a) return; var p = punct(a.c, e); a.nx = p.nx; a.ny = p.ny; a.t = inclinat(a.c, p.nx, p.ny, .985);
    a.an.effect.setKeyframes([{ transform: a.t }, { transform: a.t }]);
  }, { passive: true });
  ['pointerup', 'pointercancel', 'dragstart'].forEach(function (n) { D.addEventListener(n, lasa, { passive: true }); });
  window.addEventListener('blur', lasa);
})();
