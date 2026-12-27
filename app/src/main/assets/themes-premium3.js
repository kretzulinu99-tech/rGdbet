/* ═══════════════════════════════════════════════════════════════
   themes-premium3.js — 3 teme PREMIUM (blocate cu lacăt pentru conturile gratuite)
     • gta6      — „Vice City Nights”: apus neon, palmieri, siluetă de oraș, drum cu faruri, stele de urmărire (inspirat de GTA VI)
     • arena     — „Arena Pro”: stadion noapte, proiectoare, gazon în perspectivă, minge, blițuri din tribune (sport)
     • analytics — „Analytics Lab”: laborator de date, grilă tehnică, grafice care se desenează, radar, citiri live (analize sportive)
   Folosește sistemul existent: themes.js (THEMES), theme-engine.js (scenă, tranziție, atingere, sunet) și themes-premium3.css (aspectul întregii aplicații).
   Blocare: setTheme() refuză temele acestea fără Premium și deschide fereastra de upgrade. Performanță: doar transform + opacity.
═══════════════════════════════════════════════════════════════ */
'use strict';
(function () {
  const PREMIUM_IDS = ['gta6', 'arena', 'analytics'];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const r0 = (a, b) => Math.round(rnd(a, b));

  /* ═══════════════ DEFINIȚII DE TEMĂ ═══════════════ */
  const DEFS = [
    {
      id: 'gta6', label: 'Vice City Nights', icon: '🌴', locked: true,
      vars: {
        '--bg': '#12031f', '--bg2': '#240637', '--card': 'rgba(32,6,52,0.62)', '--border': 'rgba(255,46,147,0.55)',
        '--ng': '#00f0d0', '--nb': '#ff2e93', '--np': '#8b3dff', '--gold': '#ffb02e', '--danger': '#ff3b30',
        '--text': '#fff4fb', '--text2': '#ffb3dc', '--text3': '#ffd6ee', '--glow': 'rgba(255,46,147,0.65)',
        '--card-radius': '18px 4px 18px 4px', '--card-blur': '0px', '--card-shadow': '0 10px 34px rgba(255,46,147,0.28)',
        '--border-weight': '1.5px', '--border-style': 'solid', '--font-ls': '1px', '--font-up': 'uppercase'
      },
      bodyClass: 'theme-gta6',
      deco: {
        emblem: 'fa-sun',
        nav: { home: 'fa-house-chimney', lab: 'fa-vial', match: 'fa-car-side', social: 'fa-user-group', ticket: 'fa-money-bill-wave', badges: 'fa-star', msgs: 'fa-mobile-screen' },
        fx: { kind: 'g6', count: 0, glyphs: ['fa-star'], size: [8, 12] }
      },
      tag: 'Apus · Neon · Stil GTA VI',
      bgGradient: 'linear-gradient(180deg,#0b0220 0%,#2a0a4d 26%,#8a1b78 50%,#ff4f7b 66%,#ff9a3c 76%,#3a0a45 77%,#12031f 100%)'
    },
    {
      id: 'arena', label: 'Arena Pro', icon: '🏟️', locked: true,
      vars: {
        '--bg': '#03100a', '--bg2': '#062014', '--card': 'rgba(4,28,18,0.66)', '--border': 'rgba(25,212,107,0.5)',
        '--ng': '#b6ff3b', '--nb': '#19d46b', '--np': '#2fa8ff', '--gold': '#ffd23f', '--danger': '#ff4d4d',
        '--text': '#f2fff7', '--text2': '#9be8bd', '--text3': '#c8f5dc', '--glow': 'rgba(25,212,107,0.6)',
        '--card-radius': '14px 14px 4px 4px', '--card-blur': '0px', '--card-shadow': '0 10px 30px rgba(0,0,0,0.6)',
        '--border-weight': '2px', '--border-style': 'solid', '--font-ls': '1.5px', '--font-up': 'uppercase'
      },
      bodyClass: 'theme-arena',
      deco: {
        emblem: 'fa-trophy',
        nav: { home: 'fa-flag-checkered', lab: 'fa-clipboard-list', match: 'fa-futbol', social: 'fa-people-group', ticket: 'fa-ticket', badges: 'fa-trophy', msgs: 'fa-bullhorn' },
        fx: { kind: 'ar', count: 0, glyphs: ['fa-futbol'], size: [10, 16] }
      },
      tag: 'Stadion · Gazon · Victorie',
      bgGradient: 'linear-gradient(180deg,#01060b 0%,#04121c 30%,#06281a 62%,#0a4a25 100%)'
    },
    {
      id: 'analytics', label: 'Analytics Lab', icon: '📊', locked: true,
      vars: {
        '--bg': '#040a16', '--bg2': '#071328', '--card': 'rgba(8,20,40,0.66)', '--border': 'rgba(34,211,238,0.45)',
        '--ng': '#a3e635', '--nb': '#22d3ee', '--np': '#818cf8', '--gold': '#fbbf24', '--danger': '#fb4b78',
        '--text': '#eaf8ff', '--text2': '#8fd6ec', '--text3': '#bfe9f6', '--glow': 'rgba(34,211,238,0.55)',
        '--card-radius': '6px', '--card-blur': '0px', '--card-shadow': '0 8px 28px rgba(0,0,0,0.65)',
        '--border-weight': '1px', '--border-style': 'solid', '--font-ls': '1.2px', '--font-up': 'none'
      },
      bodyClass: 'theme-analytics',
      deco: {
        emblem: 'fa-chart-line',
        nav: { home: 'fa-gauge-high', lab: 'fa-microscope', match: 'fa-chart-column', social: 'fa-diagram-project', ticket: 'fa-file-lines', badges: 'fa-award', msgs: 'fa-comment-dots' },
        fx: { kind: 'an', count: 0, glyphs: ['fa-chart-line'], size: [8, 12] }
      },
      tag: 'Date · Grafice · Precizie',
      bgGradient: 'radial-gradient(120% 60% at 80% 0%,rgba(34,211,238,0.18),transparent 60%),linear-gradient(180deg,#030814 0%,#071328 60%,#040a16 100%)'
    }
  ];

  /* ═══════════════ SCENE DE FUNDAL ═══════════════ */
  function sceneGta6() {
    const palm = side => {
      /* coroană simetrică: 11 frunze (5 de fiecare parte + una în sus), cu vârful aplecat, pornite din același punct (100,100) */
      const blade = 'M0 0C26 -36 68 -34 98 8C66 -12 30 -10 0 0Z';
      const ang = [-78, -52, -26, 0, 26];
      let fr = '', n = 0;
      [1, -1].forEach(sx => ang.forEach(a => {
        fr += '<g transform="translate(100 100) scale(' + sx + ' 1) rotate(' + a + ')"><path class="g6-frond" style="animation-delay:-' + ((n++) * 0.45).toFixed(2) + 's" d="' + blade + '"/></g>';
      }));
      fr += '<g transform="translate(100 100) rotate(-90)"><path class="g6-frond" d="M0 0C20 -22 52 -22 74 0C52 -8 22 -8 0 0Z"/></g>';
      return '<svg class="g6-palm ' + side + '" viewBox="0 0 200 420" overflow="visible" aria-hidden="true"><path d="M104 420C106 330 96 230 100 100" fill="none" stroke="#0a0216" stroke-width="9" stroke-linecap="round"/>' +
        '<g fill="#0a0216">' + fr + '</g><circle cx="94" cy="106" r="6" fill="#0a0216"/><circle cx="108" cy="108" r="6" fill="#0a0216"/><circle cx="100" cy="114" r="5" fill="#0a0216"/></svg>';
    };
    let bld = '', x = 0, k = 0;
    const heights = [60, 96, 74, 128, 88, 150, 70, 110, 140, 82, 120, 66, 100, 132, 78];
    while (x < 400 && k < heights.length) {
      const w = 20 + (k % 3) * 8, h = heights[k];
      bld += '<rect x="' + x + '" y="' + (190 - h) + '" width="' + w + '" height="' + h + '" fill="#13052a"/>';
      for (let i = 0; i < 6; i++) {
        const wx = x + 3 + (i % 2) * 9, wy = 190 - h + 8 + Math.floor(i / 2) * 16;
        if (wy < 184 && Math.random() > .35) bld += '<rect class="g6-win" x="' + wx + '" y="' + wy + '" width="4" height="6" fill="' + (Math.random() > .5 ? '#ff9ad0' : '#ffd37a') + '" style="animation-delay:-' + rnd(0, 6).toFixed(1) + 's"/>';
      }
      x += w + 2; k++;
    }
    let streaks = '';
    for (let i = 0; i < 5; i++) streaks += '<i class="g6-car ' + (i % 2 ? 'rd' : 'wh') + '" style="bottom:' + (86 + i * 7) + 'px;animation-duration:' + rnd(5, 9).toFixed(1) + 's;animation-delay:-' + rnd(0, 8).toFixed(1) + 's"></i>';
    let dust = '';
    for (let i = 0; i < 10; i++) dust += '<i class="g6-spark" style="left:' + r0(2, 98) + '%;top:' + r0(8, 70) + '%;animation-delay:-' + rnd(0, 6).toFixed(1) + 's"></i>';
    return '<i class="g6-sunglow"></i><i class="g6-sun"></i><i class="g6-flare heavy"></i>' +
      '<svg class="g6-city" viewBox="0 0 400 190" preserveAspectRatio="none" aria-hidden="true">' + bld + '</svg>' +
      palm('l') + palm('r') +
      '<div class="g6-road"><i class="g6-grid"></i></div>' + streaks +
      '<i class="g6-siren a heavy"></i><i class="g6-siren b heavy"></i>' + dust;
  }

  function sceneArena() {
    const ico = ['fa-futbol', 'fa-basketball', 'fa-volleyball', 'fa-baseball', 'fa-football', 'fa-table-tennis-paddle-ball', 'fa-trophy', 'fa-medal'];
    let rise = '';
    for (let i = 0; i < 10; i++) rise += '<i class="fa-solid ' + ico[i % ico.length] + ' ar-ico" style="left:' + r0(3, 96) + '%;--s:' + r0(14, 26) + 'px;--dx:' + r0(-36, 36) + 'px;animation-duration:' + rnd(16, 28).toFixed(1) + 's;animation-delay:-' + rnd(0, 26).toFixed(1) + 's"></i>';
    let flash = '';
    for (let i = 0; i < 9; i++) flash += '<i class="ar-flash" style="left:' + r0(4, 96) + '%;top:' + r0(34, 46) + '%;animation-delay:-' + rnd(0, 7).toFixed(1) + 's;animation-duration:' + rnd(3, 7).toFixed(1) + 's"></i>';
    const lamps = n => { let s = ''; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) s += '<i style="left:' + (c * 9) + 'px;top:' + (r * 9) + 'px"></i>'; return '<div class="ar-lamp ' + n + '">' + s + '</div>'; };
    return '<i class="ar-beam b1"></i><i class="ar-beam b2"></i><i class="ar-beam b3 heavy"></i><i class="ar-beam b4 heavy"></i>' + lamps('l1') + lamps('l2') +
      '<div class="ar-crowd"></div>' + flash +
      '<div class="ar-pitch"><svg viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="rgba(255,255,255,.75)" stroke-width="2.4"><rect x="14" y="10" width="372" height="280"/><line x1="14" y1="150" x2="386" y2="150"/><circle cx="200" cy="150" r="40"/><rect x="110" y="10" width="180" height="56"/><rect x="150" y="10" width="100" height="24"/><rect x="110" y="234" width="180" height="56"/><rect x="150" y="266" width="100" height="24"/><path d="M160 66a40 40 0 0 0 80 0M160 234a40 40 0 0 1 80 0"/></g><circle cx="200" cy="150" r="3.4" fill="#fff"/></svg></div>' +
      '<i class="fa-solid fa-futbol ar-ball"></i>' + rise + '<i class="fa-solid fa-trophy sc-emblem"></i>';
  }

  function sceneAnalytics() {
    const pts = [[0, 210], [34, 188], [68, 196], [104, 150], [140, 162], [176, 118], [212, 134], [250, 84], [286, 98], [322, 52], [358, 70], [400, 26]];
    const line = pts.map(p => p.join(',')).join(' ');
    let bars = '';
    for (let i = 0; i < 16; i++) { const h = r0(14, 78); bars += '<rect class="an-bar" x="' + (i * 25 + 4) + '" y="' + (240 - h) + '" width="14" height="' + h + '" style="animation-delay:-' + (i * 0.35).toFixed(2) + 's"/>'; }
    let dots = pts.map((p, i) => '<circle class="an-dot" cx="' + p[0] + '" cy="' + p[1] + '" r="3.4" style="animation-delay:-' + (i * 0.4).toFixed(1) + 's"/>').join('');
    const reads = ['xG 1.84', '+EV 6.2%', '62%', 'ROI +14.8', 'CLV +3.1', 'σ 0.42', 'EDGE 4.7', 'P(1) 0.58', 'KELLY 2.1%', 'ELO 1684'];
    let rd = '';
    for (let i = 0; i < 9; i++) rd += '<b class="an-read' + (i > 4 ? ' heavy' : '') + '" style="left:' + r0(4, 74) + '%;animation-duration:' + rnd(14, 24).toFixed(1) + 's;animation-delay:-' + rnd(0, 22).toFixed(1) + 's">' + reads[i % reads.length] + '</b>';
    const radar = '<svg class="an-radar heavy" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="#22d3ee" stroke-width="1" opacity=".5">' +
      [90, 66, 42, 18].map(r => '<polygon points="' + [0, 1, 2, 3, 4, 5].map(i => (100 + r * Math.cos(Math.PI / 3 * i - Math.PI / 2)).toFixed(1) + ',' + (100 + r * Math.sin(Math.PI / 3 * i - Math.PI / 2)).toFixed(1)).join(' ') + '"/>').join('') +
      '<path d="M100 10V190M22 55L178 145M22 145L178 55"/></g><polygon class="rd-poly" points="100,26 160,66 150,132 100,170 52,128 46,70" fill="rgba(34,211,238,.22)" stroke="#22d3ee" stroke-width="2"/></svg>';
    const br = c => '<svg class="an-br ' + c + '" viewBox="0 0 40 40" aria-hidden="true"><path d="M2 30V2h28" fill="none" stroke="#22d3ee" stroke-width="2.4"/></svg>';
    return '<i class="an-grid"></i><i class="an-scan"></i>' + br('tl') + br('tr') + br('bl') + br('br') + radar +
      '<svg class="an-chart" viewBox="0 0 400 240" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="anfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22d3ee" stop-opacity=".38"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></linearGradient></defs>' +
      '<g class="an-bars">' + bars + '</g><polygon points="' + line + ' 400,240 0,240" fill="url(#anfill)"/><polyline class="an-line" pathLength="1000" points="' + line + '" fill="none" stroke="#22d3ee" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>' + dots + '</svg>' + rd +
      '<i class="fa-solid fa-chart-line sc-emblem"></i>';
  }

  /* ═══════════════ TRANZIȚII ═══════════════ */
  const TT = {
    gta6: '<div class="tt-g6sky"></div><i class="tt-g6sun"></i><div class="tt-g6bars"></div><div class="tt-core"><i class="fa-solid fa-sun"></i><b>VICE CITY NIGHTS</b><u></u></div>',
    arena: '<div class="tt-arband"></div><div class="tt-arband b2"></div><i class="fa-solid fa-futbol tt-arball"></i><div class="tt-core"><i class="fa-solid fa-trophy"></i><b>ARENA PRO</b><u></u></div>',
    analytics: '<div class="tt-angrid"></div><div class="tt-anbars">' + Array.from({ length: 14 }, (_, i) => '<i style="--h:' + r0(30, 96) + '%;--d:' + (i * 0.025).toFixed(3) + 's"></i>').join('') + '</div><div class="tt-anscan"></div><div class="tt-core"><i class="fa-solid fa-chart-line"></i><b>ANALYTICS LAB</b><u></u></div>'
  };

  /* ═══════════════ ATINGERE ═══════════════ */
  const BURST = {
    gta6: { n: 8, cls: 'tb-g6', html: i => '<i class="tb-p ' + (i % 2 ? 'c' : 'p') + '" style="--a:' + (i * 45 + r0(-8, 8)) + 'deg;--r:' + r0(22, 50) + 'px"></i>' },
    arena: { n: 7, cls: 'tb-ar', html: i => '<i class="tb-p ' + (i % 3 === 0 ? 'y' : 'g') + '" style="--a:' + (i * 51 + r0(-8, 8)) + 'deg;--r:' + r0(24, 50) + 'px"></i>' },
    analytics: { n: 6, cls: 'tb-an', html: i => '<i class="tb-p" style="--a:' + (i * 60) + 'deg;--r:' + r0(24, 46) + 'px"></i>' }
  };
  const SFX = {
    gta6: { mult: 0.78, type: 'sawtooth', vol: 0.6 },
    arena: { mult: 1.12, type: 'triangle' },
    analytics: { mult: 1.5, type: 'sine', vol: 0.85 }
  };

  /* ═══════════════ ÎNREGISTRARE ═══════════════ */
  const have = new Set((window.THEMES || []).map(t => t.id));
  DEFS.forEach(d => { if (!have.has(d.id)) window.THEMES.push(d); });

  function register() {
    const eng = window.rgThemeEngine;
    if (!eng || !eng.register) return false;
    eng.register('gta6', { scene: sceneGta6, tt: TT.gta6, burst: BURST.gta6, sfx: SFX.gta6 });
    eng.register('arena', { scene: sceneArena, tt: TT.arena, burst: BURST.arena, sfx: SFX.arena });
    eng.register('analytics', { scene: sceneAnalytics, tt: TT.analytics, burst: BURST.analytics, sfx: SFX.analytics });
    const cur = localStorage.getItem('rgb_theme') || 'neon';
    if (PREMIUM_IDS.indexOf(cur) >= 0) { window.RG_SFX = SFX[cur]; document.body.dataset.theme = cur; eng.rebuild(); }
    return true;
  }

  /* ═══════════════ BLOCARE PREMIUM ═══════════════ */
  const isPrem = () => { try { return typeof window.isPremium === 'function' && window.isPremium(); } catch (e) { return false; } };
  const isLocked = id => PREMIUM_IDS.indexOf(id) >= 0 && !isPrem();
  window.rgThemeLocked = isLocked;

  function wrapSetTheme() {
    if (window.__rgThemeGate || typeof window.setTheme !== 'function') return;
    window.__rgThemeGate = true;
    const inner = window.setTheme;
    window.setTheme = function (id) {
      if (isLocked(id)) {
        try { if (window.rgbFx && rgbFx.haptic) rgbFx.haptic(); } catch (e) {}
        if (window.rgEntitlements && rgEntitlements.requestUpgrade) rgEntitlements.requestUpgrade('themes');
        return false;
      }
      return inner(id);
    };
    /* updateThemeName din onclick nu trebuie să afișeze o temă refuzată */
    const un = window.updateThemeName;
    if (typeof un === 'function') window.updateThemeName = function (id) { if (!isLocked(id)) un(id); };
  }

  /* Contul nu mai e Premium: revenim la Cyber Neon. Cu amânare, fiindcă la pornire starea e „false” până răspunde Google Play. */
  let revertTimer = null;
  function checkRevert() {
    clearTimeout(revertTimer);
    const cur = localStorage.getItem('rgb_theme') || 'neon';
    if (PREMIUM_IDS.indexOf(cur) < 0 || isPrem()) return;
    revertTimer = setTimeout(() => {
      const c = localStorage.getItem('rgb_theme') || 'neon';
      if (PREMIUM_IDS.indexOf(c) >= 0 && !isPrem() && typeof window.setTheme === 'function') {
        window.setTheme('neon');
        if (typeof window.updateThemeName === 'function') window.updateThemeName('neon');
      }
    }, 30000);
  }
  const prevCb = window.onPremiumStatusChanged;
  window.onPremiumStatusChanged = function (p) {
    if (typeof prevCb === 'function') prevCb.apply(this, arguments);
    checkRevert();
  };

  /* cloud-sync poate aplica o temă venită de pe alt dispozitiv: dacă cere o temă blocată și contul nu e Premium, se revine la Neon */
  const rawApply = window.applyThemeById;
  if (typeof rawApply === 'function') window.applyThemeById = function () { const r = rawApply.apply(this, arguments); checkRevert(); return r; };

  /* stelele de urmărire stau în bara de sus (nu în stratul fix), ca să urce odată cu ea la derulare */
  function mountWanted() {
    const bar = document.querySelector('.top-bar');
    if (!bar || bar.querySelector('.g6-wanted')) return;
    let st = '';
    for (let i = 0; i < 5; i++) st += '<i class="fa-solid fa-star g6-wstar" style="animation-delay:' + (i * 0.55).toFixed(2) + 's"></i>';
    const w = document.createElement('div');
    w.className = 'g6-wanted';
    w.setAttribute('aria-hidden', 'true');
    w.innerHTML = st;
    bar.appendChild(w);
  }

  function init() { mountWanted(); register(); wrapSetTheme(); checkRevert(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
