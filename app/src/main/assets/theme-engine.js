/* ═══════════════════════════════════════════════════════════════
   theme-engine.js — Theme Engine v2 (rGdbet)
   Completează themes.js pentru temele Obsidian / Emerald / Inferno / Vortex (Cyber Neon rămâne neschimbat):
     • SCENE complexe de fundal (SVG + CSS), unice pentru fiecare temă
     • TRANZIȚIE cinematică la schimbarea temei (uși de seif / iris de frunze / zid de foc / spirală cosmică)
     • EFECT DE ATINGERE (explozie tematică la apăsarea butoanelor)
     • PROFIL DE SUNET + vibrații per temă (feedback.js)
     • NIVEL DE EFECTE: Complete / Reduse / Oprite (automat „Reduse” pe telefoane slabe)
   Performanță: scenele folosesc doar transform + opacity; elementele sunt puține și create o singură dată per temă;
   stelele sunt un singur element cu box-shadow (static, derivă lentă); totul se oprește când aplicația nu e vizibilă.
═══════════════════════════════════════════════════════════════ */
'use strict';
(function () {
  const LS_LEVEL = 'rgb_fx_level';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  /* ── Nivelul de efecte ─────────────────────────────────────── */
  function getLevel() {
    const v = localStorage.getItem(LS_LEVEL);
    if (v === 'full' || v === 'low' || v === 'off') return v;
    const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
    return weak ? 'low' : 'full';
  }
  function applyLevelClass() {
    const l = getLevel();
    document.body.classList.remove('fx-full', 'fx-low', 'fx-off');
    document.body.classList.add('fx-' + l);
    return l;
  }
  const LEVEL_LABEL = { full: 'Efecte: complete', low: 'Efecte: reduse', off: 'Efecte: oprite' };
  function cycleLevel() {
    const order = ['full', 'low', 'off'];
    const next = order[(order.indexOf(getLevel()) + 1) % 3];
    localStorage.setItem(LS_LEVEL, next);
    applyLevelClass();
    buildScene(currentId());
    return LEVEL_LABEL[next];
  }
  const currentId = () => localStorage.getItem('rgb_theme') || 'neon';
  const themeDef = id => (window.THEMES || []).find(t => t.id === id);

  /* ═══════════════════ SCENE ═══════════════════ */
  function stars(n, color, spread) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const x = rnd(0, 100).toFixed(1), y = rnd(0, 100);
      const sp = spread ? ',0 0 ' + spread + 'px ' + color : '';
      out.push(x + 'vw ' + y.toFixed(1) + 'vh 0 ' + color);
      out.push(x + 'vw ' + (y + 100).toFixed(1) + 'vh 0 ' + color);   // copie +100vh: bucla de derivă e fără cusătură
    }
    return out.join(',');
  }

  const SCENES = {
    /* ── OBSIDIAN: seif de lux ── */
    obsidian() {
      const corner = c => '<svg class="sc-corner ' + c + '" viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke="#d4af37" stroke-width="1.6"><path d="M6 76V6h70"/><path d="M16 58V16h42" opacity=".6"/><path d="M6 6l22 22" opacity=".7"/></g><path d="M28 28l5 5-5 5-5-5z" fill="#d4af37"/><circle cx="6" cy="84" r="2.6" fill="#d4af37"/><circle cx="84" cy="6" r="2.6" fill="#d4af37"/></svg>';
      let dust = '';
      for (let i = 0; i < 12; i++) {
        dust += '<i class="sc-dust" style="left:' + rnd(0, 100).toFixed(1) + '%;--s:' + rnd(3, 7).toFixed(1) + 'px;--dx:' + Math.round(rnd(-30, 30)) + 'px;animation-duration:' + rnd(14, 26).toFixed(1) + 's;animation-delay:-' + rnd(0, 20).toFixed(1) + 's"></i>';
      }
      let spark = '';
      for (let i = 0; i < 5; i++) spark += '<i class="sc-spark" style="left:' + rnd(8, 92).toFixed(0) + '%;top:' + rnd(6, 90).toFixed(0) + '%;animation-delay:-' + rnd(0, 6).toFixed(1) + 's"></i>';
      return '' +
        '<svg class="sc-marble" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#d4af37" stroke-linecap="round">' +
        '<path d="M-10 120C80 160 120 90 210 150S340 230 420 190" stroke-width="1.3" opacity=".55"/>' +
        '<path d="M-10 330C60 300 140 380 230 340S360 300 420 360" stroke-width="2.2" opacity=".35"/>' +
        '<path d="M-10 560C90 520 150 610 250 570S350 520 420 590" stroke-width="1" opacity=".55"/>' +
        '<path d="M120 -10C140 80 90 140 130 220S170 330 150 420" stroke-width="1" opacity=".4"/>' +
        '<path d="M300 300C280 380 340 440 310 540S280 680 320 820" stroke-width="1.6" opacity=".35"/>' +
        '<path d="M40 640C80 680 60 740 110 800" stroke-width="1" opacity=".5"/></g></svg>' +
        '<i class="sc-beam b1"></i><i class="sc-beam b2 heavy"></i>' +
        corner('tl') + corner('tr') + corner('bl') + corner('br') +
        '<svg class="sc-gem heavy" viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="scg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe9a6"/><stop offset="1" stop-color="#8a6d1b"/></linearGradient></defs>' +
        '<polygon points="100,12 168,62 100,190 32,62" fill="url(#scg1)" opacity=".55"/>' +
        '<polygon class="gf f1" points="100,12 168,62 100,62" fill="#fbe9a6" opacity="0"/>' +
        '<polygon class="gf f2" points="32,62 100,62 100,190" fill="#fbe9a6" opacity="0"/>' +
        '<polygon class="gf f3" points="168,62 100,62 100,190" fill="#fbe9a6" opacity="0"/>' +
        '<path d="M32 62h136M100 12v50M100 62l-68 0M60 62l40 128M140 62L100 190" stroke="#fbe9a6" stroke-width="1.4" fill="none" opacity=".7"/></svg>' +
        dust + spark;
    },

    /* ── EMERALD: crâng cu licurici ── */
    emerald() {
      const vine = c => '<svg class="sc-vine ' + c + '" viewBox="0 0 220 320" aria-hidden="true"><path d="M0 0C40 60 10 120 70 170S80 270 130 310" fill="none" stroke="#10b981" stroke-width="3" opacity=".7"/>' +
        [[30, 60, 0], [48, 112, 1.1], [74, 168, 2.2], [78, 226, 0.6], [104, 280, 1.7]].map(p =>
          '<g class="lf" style="transform-origin:' + p[0] + 'px ' + p[1] + 'px;animation-delay:-' + p[2] + 's"><path d="M' + p[0] + ' ' + p[1] + 'C' + (p[0] + 30) + ' ' + (p[1] - 20) + ' ' + (p[0] + 52) + ' ' + (p[1] - 10) + ' ' + (p[0] + 56) + ' ' + (p[1] + 10) + 'C' + (p[0] + 32) + ' ' + (p[1] + 22) + ' ' + (p[0] + 14) + ' ' + (p[1] + 16) + ' ' + p[0] + ' ' + p[1] + 'Z" fill="#34d399" opacity=".55"/></g>' +
          '<g class="lf" style="transform-origin:' + p[0] + 'px ' + p[1] + 'px;animation-delay:-' + (p[2] + 0.8) + 's"><path d="M' + p[0] + ' ' + p[1] + 'C' + (p[0] - 28) + ' ' + (p[1] + 6) + ' ' + (p[0] - 46) + ' ' + (p[1] + 24) + ' ' + (p[0] - 40) + ' ' + (p[1] + 40) + 'C' + (p[0] - 20) + ' ' + (p[1] + 36) + ' ' + (p[0] - 4) + ' ' + (p[1] + 24) + ' ' + p[0] + ' ' + p[1] + 'Z" fill="#059669" opacity=".55"/></g>').join('') + '</svg>';
      let ff = '';
      for (let i = 0; i < 9; i++) {
        ff += '<i class="sc-ff' + (i > 4 ? ' heavy' : '') + '" style="left:' + rnd(4, 96).toFixed(0) + '%;top:' + rnd(10, 92).toFixed(0) + '%;--x1:' + Math.round(rnd(-50, 50)) + 'px;--y1:' + Math.round(rnd(-60, 30)) + 'px;--x2:' + Math.round(rnd(-50, 50)) + 'px;--y2:' + Math.round(rnd(-60, 30)) + 'px;animation-duration:' + rnd(9, 16).toFixed(1) + 's;animation-delay:-' + rnd(0, 12).toFixed(1) + 's"></i>';
      }
      const glyphs = ['fa-leaf', 'fa-clover', 'fa-coins', 'fa-seedling', 'fa-leaf'];
      let rise = '';
      for (let i = 0; i < 12; i++) {
        const g = glyphs[i % glyphs.length];
        rise += '<i class="fa-solid ' + g + ' sc-rise' + (g === 'fa-coins' ? ' coin' : '') + '" style="left:' + rnd(2, 98).toFixed(0) + '%;--s:' + rnd(10, 19).toFixed(0) + 'px;--dx:' + Math.round(rnd(-40, 40)) + 'px;animation-duration:' + rnd(14, 24).toFixed(1) + 's;animation-delay:-' + rnd(0, 22).toFixed(1) + 's"></i>';
      }
      return '<i class="sc-mist"></i>' + vine('tl') + vine('br') + '<i class="fa-solid fa-clover sc-emblem"></i>' + ff + rise;
    },

    /* ── INFERNO: fierărie, lavă și scântei ── */
    inferno() {
      const xs = [18, 60, 105, 150, 195, 240, 285, 330, 372];
      const flames = xs.map((x, i) =>
        '<g transform="translate(' + x + ',0)"><path class="fl" style="animation-delay:-' + (i * 0.37).toFixed(2) + 's;animation-duration:' + (1.3 + (i % 3) * 0.35).toFixed(2) + 's" d="M0 120C-18 92-8 62 0 14C10 52 26 84 16 120Z" fill="url(#scf)"/></g>').join('');
      let emb = '';
      for (let i = 0; i < 18; i++) {
        emb += '<i class="sc-ember" style="left:' + rnd(0, 100).toFixed(1) + '%;--s:' + rnd(3, 8).toFixed(1) + 'px;--dx:' + Math.round(rnd(-50, 50)) + 'px;animation-duration:' + rnd(4, 9).toFixed(1) + 's;animation-delay:-' + rnd(0, 9).toFixed(1) + 's"></i>';
      }
      let smk = '';
      for (let i = 0; i < 4; i++) smk += '<i class="sc-smoke heavy" style="left:' + (i * 26 + rnd(-6, 6)).toFixed(0) + '%;animation-duration:' + rnd(15, 24).toFixed(1) + 's;animation-delay:-' + rnd(0, 18).toFixed(1) + 's"></i>';
      return '<i class="sc-heat"></i>' +
        '<svg class="sc-flames" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="scf" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff2d00" stop-opacity=".75"/><stop offset=".55" stop-color="#ff8a00" stop-opacity=".55"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/></linearGradient></defs>' + flames + '</svg>' +
        '<svg class="sc-lava" viewBox="0 0 400 40" preserveAspectRatio="none" aria-hidden="true"><path class="crack" d="M0 30L26 22 52 31 90 20 128 30 170 19 214 29 258 21 300 31 344 22 400 30" fill="none" stroke="#ff7a00" stroke-width="2.2"/><path class="crack c2" d="M0 36L40 32 84 37 140 31 200 36 262 30 330 36 400 32" fill="none" stroke="#ffd166" stroke-width="1.2"/></svg>' +
        '<i class="fa-solid fa-fire-flame-curved sc-emblem"></i>' + smk + emb;
    },

    /* ── VORTEX: nebuloasă cu planetă, comete și constelații ── */
    vortex() {
      let comets = '';
      for (let c = 0; c < 3; c++) comets += '<i class="sc-comet" style="top:' + (6 + c * 20) + '%;animation-delay:' + (c * 3.6) + 's"></i>';
      const pts = [[20, 30], [60, 12], [104, 44], [150, 20], [190, 58], [226, 30]];
      const conste = '<svg class="sc-const heavy" viewBox="0 0 250 80" aria-hidden="true"><polyline points="' + pts.map(p => p.join(',')).join(' ') + '" fill="none" stroke="#c4b5fd" stroke-width="1" opacity=".55"/>' +
        pts.map((p, i) => '<circle class="cs" cx="' + p[0] + '" cy="' + p[1] + '" r="2.6" fill="#fbcfe8" style="animation-delay:-' + (i * 0.7).toFixed(1) + 's"/>').join('') + '</svg>';
      return '<i class="sc-neb n1 heavy"></i><i class="sc-neb n2 heavy"></i><i class="sc-neb n3"></i>' +
        '<i class="sc-stars s1" style="box-shadow:' + stars(46, '#e9e3ff') + '"></i>' +
        '<i class="sc-stars s2 heavy" style="box-shadow:' + stars(24, '#fbcfe8') + '"></i>' +
        '<i class="sc-stars s3 heavy" style="box-shadow:' + stars(10, '#ffffff') + '"></i>' +
        '<i class="sc-planet heavy"></i>' + conste + comets +
        '<i class="fa-solid fa-atom sc-emblem"></i>';
    }
  };

  function buildScene(id) {
    const layer = document.getElementById('theme-fx-layer');
    if (!layer) return;
    layer.innerHTML = '';
    [...layer.classList].forEach(c => { if (c.indexOf('sc-') === 0) layer.classList.remove(c); });   // orice scenă anterioară (și cele înregistrate din themes-premium3.js)
    if (!SCENES[id] || getLevel() === 'off') return;           // neon: fără scenă (neschimbat)
    layer.classList.add('sc-' + id);
    layer.innerHTML = SCENES[id]();
  }
  window.rgBuildScene = buildScene;

  /* ═══════════════════ TRANZIȚIE ═══════════════════ */
  const TT = {
    obsidian: '<div class="tt-pl"></div><div class="tt-pr"></div><div class="tt-core"><i class="fa-solid fa-gem"></i><b>OBSIDIAN DEEP</b><u></u></div>',
    emerald: '<div class="tt-iris"></div>' + [0, 1, 2, 3, 4, 5, 6, 7].map(i => '<i class="fa-solid ' + (i % 2 ? 'fa-leaf' : 'fa-clover') + ' tt-lf" style="--a:' + (i * 45) + 'deg"></i>').join('') + '<div class="tt-core"><i class="fa-solid fa-clover"></i><b>EMERALD WEALTH</b><u></u></div>',
    inferno: '<div class="tt-wall"></div><div class="tt-wall w2"></div><div class="tt-core"><i class="fa-solid fa-fire-flame-curved"></i><b>INFERNO STRIKE</b><u></u></div>',
    vortex: '<div class="tt-swirl"></div><div class="tt-swirl s2"></div><div class="tt-core"><i class="fa-solid fa-atom"></i><b>COSMIC VORTEX</b><u></u></div>'
  };
  let busy = false;
  const rawSet = () => window.__rgSetThemeRaw;

  function transitionTo(id) {
    const raw = rawSet();
    if (!raw) return;
    if (busy || !TT[id] || getLevel() === 'off' || id === currentId()) { raw(id); fxOnTheme(id); return; }
    busy = true;
    const ov = document.createElement('div');
    ov.id = 'theme-transition';
    ov.className = 'tt tt-' + id;
    ov.innerHTML = TT[id];
    document.body.appendChild(ov);
    void ov.offsetWidth;                                         // reflow, ca tranziția să pornească
    ov.classList.add('in');
    if (window.rgbFx && rgbFx.theme) rgbFx.theme(id);
    setTimeout(() => { raw(id); fxOnTheme(id); }, 520);          // temă aplicată în spatele acoperirii totale
    setTimeout(() => ov.classList.add('out'), 700);
    setTimeout(() => { ov.remove(); busy = false; }, 1500);
  }

  /* ═══════════════════ SUNET / VIBRAȚII ═══════════════════ */
  const SFX = {
    neon: null,
    obsidian: { mult: 1, type: 'triangle' },
    emerald: { mult: 0.95, type: 'sine' },
    inferno: { mult: 0.62, type: 'sawtooth', vol: 0.7 },
    vortex: { mult: 1.3, type: 'sine' }
  };
  function fxOnTheme(id) {
    window.RG_SFX = SFX[id] || null;                             // feedback.js folosește profilul la fiecare ton
    document.body.dataset.theme = id;
    buildScene(id);
  }

  /* ═══════════════════ EXPLOZIE LA ATINGERE ═══════════════════ */
  const BURST = {
    obsidian: { n: 7, cls: 'tb-obs', html: i => '<i class="tb-p" style="--a:' + (i * 51) + 'deg;--r:' + Math.round(rnd(24, 44)) + 'px"></i>' },
    emerald: { n: 6, cls: 'tb-eme', html: i => '<i class="fa-solid ' + (i % 2 ? 'fa-leaf' : 'fa-seedling') + ' tb-p" style="--a:' + (i * 60 + rnd(-12, 12)).toFixed(0) + 'deg;--r:' + Math.round(rnd(26, 46)) + 'px"></i>' },
    inferno: { n: 9, cls: 'tb-inf', html: i => '<i class="tb-p" style="--a:' + (i * 40 + rnd(-10, 10)).toFixed(0) + 'deg;--r:' + Math.round(rnd(22, 52)) + 'px"></i>' },
    vortex: { n: 5, cls: 'tb-vor', html: i => '<i class="fa-solid fa-star tb-p" style="--a:' + (i * 72) + 'deg;--r:' + Math.round(rnd(26, 46)) + 'px"></i>' }
  };
  let lastBurst = 0, live = 0;
  document.addEventListener('pointerdown', e => {
    const id = currentId(), b = BURST[id];
    if (!b || getLevel() === 'off' || live >= 3) return;
    if (!e.target.closest || !e.target.closest('button,.nav-btn,.nav-btn-center,.prof-row,.theme-option-card,.sport-pill,.filter-btn,.star-btn,a')) return;
    const now = Date.now(); if (now - lastBurst < 90) return; lastBurst = now;
    const n = getLevel() === 'low' ? Math.ceil(b.n / 2) : b.n;
    const el = document.createElement('span');
    el.className = 'tb ' + b.cls;
    el.style.left = e.clientX + 'px'; el.style.top = e.clientY + 'px';
    let h = '<i class="tb-ring"></i>';
    for (let i = 0; i < n; i++) h += b.html(i);
    el.innerHTML = h;
    document.body.appendChild(el); live++;
    setTimeout(() => { el.remove(); live--; }, 720);
  }, { passive: true });

  /* ═══════════════════ INIȚIALIZARE ═══════════════════ */
  function init() {
    applyLevelClass();
    if (window.setTheme && !window.__rgSetThemeRaw) {
      window.__rgSetThemeRaw = window.setTheme;
      window.setTheme = function (id) { transitionTo(id); };
    }
    fxOnTheme(currentId());
  }
  document.addEventListener('visibilitychange', () => {
    const layer = document.getElementById('theme-fx-layer');
    if (layer) layer.classList.toggle('fx-paused', document.hidden);
  });

  /* Înregistrare de teme suplimentare (themes-premium3.js): scenă, tranziție, explozie la atingere, profil de sunet */
  function register(id, d) {
    if (d.scene) SCENES[id] = d.scene;
    if (d.tt) TT[id] = d.tt;
    if (d.burst) BURST[id] = d.burst;
    if (d.sfx) SFX[id] = d.sfx;
  }
  window.rgThemeEngine = { register, cycleLevel, getLevel, levelLabel: () => LEVEL_LABEL[getLevel()], rebuild: () => buildScene(currentId()) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
