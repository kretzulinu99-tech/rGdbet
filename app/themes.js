/* ═══════════════════════════════════════════════════════════════
   themes.js — Sistem teme premium rGdbet (v17.0 Apex Ultimate)
   Teme ultra-complexe: obsidian | emerald | inferno | amethyst | vortex
═══════════════════════════════════════════════════════════════ */
'use strict';

const THEMES = [
  {
    id: 'neon',
    label: 'Cyber Neon',
    icon: '⚡',
    vars: {
      '--bg': '#06090f', '--bg2': '#0a0f1a', '--card': 'rgba(10,15,25,0.4)', '--border': 'rgba(0,200,255,0.4)',
      '--ng': '#00ff88', '--nb': '#00c8ff', '--np': '#bf5fff', '--gold': '#ffcc00', '--danger': '#ff3366',
      '--text': '#ffffff', '--text2': '#7ec8e3', '--text3': '#b0d4e8', '--glow': 'rgba(0,200,255,0.6)',
      '--card-radius': '14px', '--card-blur': '15px', '--card-shadow': '0 8px 32px rgba(0,0,0,0.8)',
      '--border-weight': '1.5px', '--border-style': 'solid', '--font-ls': '1px', '--font-up': 'none'
    },
    bodyClass: 'theme-neon',
    bgGradient: 'radial-gradient(circle at 20% 0%, rgba(0,200,255,0.15) 0%, transparent 50%), linear-gradient(180deg,#06090f 0%,#0a0f1a 100%)'
  },
  {
    id: 'obsidian',
    label: 'Obsidian Deep',
    icon: '💎',
    vars: {
      '--bg': '#020406', '--bg2': '#05070a', '--card': 'rgba(2,2,4,0.9)', '--border': 'rgba(212,175,55,0.4)',
      '--ng': '#ffffff', '--nb': '#d4af37', '--np': '#888888', '--gold': '#d4af37', '--danger': '#ff0000',
      '--text': '#ffffff', '--text2': '#aaaaaa', '--text3': '#666666', '--glow': 'rgba(212,175,55,0.3)',
      '--card-radius': '0px', '--card-blur': '8px', '--card-shadow': '0 20px 50px rgba(0,0,0,1)',
      '--border-weight': '2px', '--border-style': 'solid', '--font-ls': '3px', '--font-up': 'uppercase'
    },
    bodyClass: 'theme-obsidian',
    deco: {
      emblem: 'fa-gem',
      nav: { home: 'fa-landmark', lab: 'fa-scale-balanced', match: 'fa-chess-rook', social: 'fa-handshake', ticket: 'fa-gem', badges: 'fa-trophy', msgs: 'fa-envelope' },
      fx: { kind: 'obs', count: 12, glyphs: ['fa-gem', 'fa-diamond', 'fa-crown'], size: [8, 15] }
    },
    bgGradient: 'linear-gradient(180deg, #020406 0%, #080a0f 100%)'
  },
  {
    id: 'emerald',
    label: 'Emerald Wealth',
    icon: '🍀',
    vars: {
      '--bg': '#040d08', '--bg2': '#061a10', '--card': 'rgba(8,30,15,0.45)', '--border': 'rgba(0,255,136,0.5)',
      '--ng': '#00ffa2', '--nb': '#059669', '--np': '#10b981', '--gold': '#fcd34d', '--danger': '#ef4444',
      '--text': '#ecfdf5', '--text2': '#6ee7b7', '--text3': '#a7f3d0', '--glow': 'rgba(0,255,136,0.4)',
      '--card-radius': '24px', '--card-blur': '12px', '--card-shadow': '0 12px 40px rgba(0,255,136,0.15)',
      '--border-weight': '1px', '--border-style': 'double', '--font-ls': '0.5px', '--font-up': 'none'
    },
    bodyClass: 'theme-emerald',
    deco: {
      emblem: 'fa-clover',
      nav: { home: 'fa-seedling', lab: 'fa-leaf', match: 'fa-coins', social: 'fa-people-group', ticket: 'fa-clover', badges: 'fa-award', msgs: 'fa-comments' },
      fx: { kind: 'eme', count: 15, glyphs: ['fa-leaf', 'fa-clover', 'fa-coins', 'fa-seedling'], size: [10, 18] }
    },
    bgGradient: 'radial-gradient(circle at top, rgba(0,255,136,0.15) 0%, transparent 70%), linear-gradient(180deg,#040d08 0%,#061a10 100%)'
  },
  {
    id: 'inferno',
    label: 'Inferno Strike',
    icon: '🔥',
    vars: {
      '--bg': '#0d0404', '--bg2': '#1a0606', '--card': 'rgba(40,10,10,0.5)', '--border': 'rgba(255,61,0,0.6)',
      '--ng': '#ff9100', '--nb': '#ff3d00', '--np': '#d32f2f', '--gold': '#ffea00', '--danger': '#ff1744',
      '--text': '#fff5f5', '--text2': '#ffab91', '--text3': '#ffccbc', '--glow': 'rgba(255,61,0,0.7)',
      '--card-radius': '18px 4px', '--card-blur': '10px', '--card-shadow': '0 10px 40px rgba(255,61,0,0.3)',
      '--border-weight': '2px', '--border-style': 'solid', '--font-ls': '1px', '--font-up': 'none'
    },
    bodyClass: 'theme-inferno',
    deco: {
      emblem: 'fa-fire-flame-curved',
      nav: { home: 'fa-fire', lab: 'fa-explosion', match: 'fa-bullseye', social: 'fa-hand-fist', ticket: 'fa-bolt', badges: 'fa-skull', msgs: 'fa-bullhorn' },
      fx: { kind: 'inf', count: 24, glyphs: ['fa-fire', null, null], size: [3, 8] }
    },
    bgGradient: 'radial-gradient(circle at 50% -20%, rgba(255,61,0,0.2) 0%, transparent 60%), linear-gradient(180deg,#0d0404 0%,#1a0606 100%)'
  },
  {
    id: 'vortex',
    label: 'Cosmic Vortex',
    icon: '🌀',
    vars: {
      '--bg': '#020008', '--bg2': '#08001a', '--card': 'rgba(15,0,40,0.4)', '--border': 'rgba(180,80,255,0.5)',
      '--ng': '#a855f7', '--nb': '#6366f1', '--np': '#ec4899', '--gold': '#fbbf24', '--danger': '#f43f5e',
      '--text': '#f5f3ff', '--text2': '#c4b5fd', '--text3': '#ddd6fe', '--glow': 'rgba(139,92,246,0.6)',
      '--card-radius': '30px', '--card-blur': '40px', '--card-shadow': '0 0 40px rgba(139,92,246,0.3)',
      '--border-weight': '1px', '--border-style': 'solid', '--font-ls': '4px', '--font-up': 'uppercase'
    },
    bodyClass: 'theme-vortex',
    deco: {
      emblem: 'fa-atom',
      nav: { home: 'fa-moon', lab: 'fa-atom', match: 'fa-meteor', social: 'fa-user-astronaut', ticket: 'fa-star', badges: 'fa-star', msgs: 'fa-satellite-dish' },
      fx: { kind: 'vor', count: 26, glyphs: [null, null, null, 'fa-star'], size: [2, 6] }
    },
    bgGradient: 'conic-gradient(from 180deg at 50% 50%, #020008, #08001a, #020008)'
  }
];

function applyThemeById(id) {
  const theme = THEMES.find(t => t.id === id) || THEMES[0];
  const root = document.documentElement;
  Object.entries(theme.vars).forEach(([k, v]) => root.style.setProperty(k, v));
  root.style.setProperty('--theme-gradient', theme.bgGradient);

  THEMES.forEach(t => document.body.classList.remove(t.bodyClass));
  document.body.classList.add(theme.bodyClass);
  localStorage.setItem('rgb_theme', theme.id);

  updateThemeIcons(theme);
  updateThemeFX(theme.id);

  if (typeof updateChart === 'function') setTimeout(updateChart, 100);
}

/* ── Iconițe per temă ─────────────────────────────────────────────
   Barele de navigare / sus își schimbă iconițele după temă; Cyber Neon le restaurează pe cele originale. */
const THEME_ICON_TARGETS = {
  home:   '.bottom-nav .nav-btn[data-page="home"] .nav-icon-wrap i',
  lab:    '.bottom-nav .nav-btn[data-page="lab"] .nav-icon-wrap i',
  match:  '.bottom-nav .nav-btn[data-page="match"] .nav-icon-wrap i',
  social: '.bottom-nav .nav-btn[data-page="social"] .nav-icon-wrap i',
  ticket: '.bottom-nav .nav-btn-center .nav-center-ico',
  badges: '.top-badges-btn i',
  msgs:   '.top-notif-btn i'
};
function _faName(el) {
  return [...el.classList].find(c => c.indexOf('fa-') === 0 && c !== 'fa-solid' && c !== 'fa-regular' && c !== 'fa-brands');
}
function updateThemeIcons(theme) {
  const map = null;   // pe web pictogramele meniului sunt aceleași în toate temele
  Object.keys(THEME_ICON_TARGETS).forEach(key => {
    document.querySelectorAll(THEME_ICON_TARGETS[key]).forEach(el => {
      if (!el.dataset.ico0) { const n = _faName(el); if (n) el.dataset.ico0 = n; }
      const orig = el.dataset.ico0;
      if (!orig) return;
      const want = (map && map[key]) || orig;
      const cur = _faName(el);
      if (cur !== want) { if (cur) el.classList.remove(cur); el.classList.add(want); }
    });
  });
}

/* ── Efecte de fundal per temă ────────────────────────────────────
   Doar elemente mici animate cu transform/opacity (CSS în themes-futuro.css). Cyber Neon rămâne fără particule. */
function _rnd(a, b) { return a + Math.random() * (b - a); }

function updateThemeFX(id) {
  const layer = document.getElementById('theme-fx-layer');
  if (!layer) return;
  layer.innerHTML = '';
  const theme = THEMES.find(t => t.id === id);
  const deco = theme && theme.deco;
  if (!deco) return;                                   // neon: neschimbat

  const frag = document.createDocumentFragment();
  const kind = deco.fx.kind;

  // emblema mare, foarte discretă, a temei
  const em = document.createElement('i');
  em.className = 'fa-solid ' + deco.emblem + ' theme-emblem';
  frag.appendChild(em);

  for (let i = 0; i < deco.fx.count; i++) {
    const glyph = deco.fx.glyphs[i % deco.fx.glyphs.length];
    const p = document.createElement(glyph ? 'i' : 'div');
    p.className = (glyph ? 'fa-solid ' + glyph + ' ' : '') + 'theme-fx-particle fxp fx-' + kind;
    const size = _rnd(deco.fx.size[0], deco.fx.size[1]);
    p.style.setProperty('--s', size.toFixed(1) + 'px');
    p.style.setProperty('--dx', Math.round(_rnd(-40, 40)) + 'px');
    p.style.left = _rnd(0, 100).toFixed(1) + '%';
    if (kind === 'vor') p.style.top = _rnd(0, 96).toFixed(1) + '%';   // stelele sunt împrăștiate pe tot ecranul
    p.style.animationDelay = (-_rnd(0, 12)).toFixed(2) + 's';      // delay negativ: pornesc deja „în mișcare"
    const dur = kind === 'inf' ? _rnd(4, 8) : kind === 'vor' ? _rnd(2.5, 6) : _rnd(12, 22);
    p.style.animationDuration = dur.toFixed(1) + 's';
    frag.appendChild(p);
  }
  if (kind === 'vor') {                                 // 2 stele căzătoare
    for (let c = 0; c < 2; c++) {
      const k = document.createElement('div');
      k.className = 'theme-fx-particle fx-comet';
      k.style.top = (8 + c * 26) + '%';
      k.style.animationDelay = (c * 4.5) + 's';
      frag.appendChild(k);
    }
  }
  layer.appendChild(frag);
}

/* animațiile se opresc când aplicația nu e vizibilă (baterie) */
document.addEventListener('visibilitychange', () => {
  const layer = document.getElementById('theme-fx-layer');
  if (layer) layer.classList.toggle('fx-paused', document.hidden);
});

window.setTheme = function(id) {
  applyThemeById(id);
  const cards = document.querySelectorAll('.theme-option-card');
  cards.forEach(c => {
    c.classList.remove('active');
    if (c.dataset.theme === id) c.classList.add('active');
  });
};

(function initTheme() {
  const saved = localStorage.getItem('rgb_theme') || 'neon';
  applyThemeById(saved);
})();

window.THEMES = THEMES;
window.applyThemeById = applyThemeById;
