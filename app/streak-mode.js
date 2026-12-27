/* ═══════════════════════════════════════════════════════════════
   streak-mode.js v2 — OPTIMIZAT PERFORMANȚĂ
   5 WIN  consecutive → glow verde (CSS pur, fără canvas)
   5 LOSS consecutive → glow roșu  (CSS pur, fără canvas)
   
   Optimizări:
   - Fără canvas, fără requestAnimationFrame loop continuu
   - Particule generate cu CSS animations, nu JS loop
   - CSS contain: layout style pe containere
   - will-change doar pe elementele care se animează
   - Debounce pe detectStreak
═══════════════════════════════════════════════════════════════ */
'use strict';

const STREAK_THRESHOLD = 5;
const LS_KEY = 'rgb_bets';

let _currentMode  = null;  // 'win' | 'loss' | null
let _toastTimer   = null;
let _detectTimer  = null;
let _particlePool = [];    // refolosim elementele DOM în loc să le creăm mereu

/* ══════════════════════════════════════════════════════════
   CSS INJECTAT O SINGURĂ DATĂ — nu se rescrie niciodată
══════════════════════════════════════════════════════════ */
function injectCSS() {
  if (document.getElementById('sm-css')) return;
  const el = document.createElement('style');
  el.id = 'sm-css';
  el.textContent = "@layer app{#streak-toast{position: fixed;top: -100px;left: 50%;transform: translateX(-50%);z-index: 99500;pointer-events: none;transition: top .45s cubic-bezier(.34,1.56,.64,1);display: flex;align-items: center;gap: 10px;padding: 12px 22px;border-radius:50px;font-family:var(--f-t);font-size:13px;font-weight:700;letter-spacing:normal;white-space: nowrap}\n#streak-toast.sm-visible{top: 14px}\n#streak-toast.sm-win{background:rgb(var(--k2) / .96);border:1px solid rgb(var(--w) / .5);color:rgb(var(--w))}\n#streak-toast.sm-loss{background:rgb(var(--k2) / .96);border:1px solid rgb(var(--l) / .5);color:rgb(var(--l))}\n.sm-toast-icon{font-size:17px}\n.sm-toast-main{display: block;font-size:13px}\n.sm-toast-sub{display: block;font-size:13px;opacity: .7;letter-spacing:normal;margin-top: 2px}\n#sm-particles{position: fixed;inset: 0;pointer-events: none;z-index: 9100;overflow: hidden;display: none}\n#sm-particles.sm-active{display: block}\n.sm-p{position: absolute;border-radius:50%;opacity: 0}\n.sm-p.sm-p-win{bottom: -12px}\n.sm-p.sm-p-loss{top: -12px}\n@keyframes smRise{0%{opacity: 0;transform: translateX(0) translateY(0)     scale(.4)}12%{opacity: .9}80%{opacity: .4}100%{opacity: 0;transform: translateX(var(--dx,0px)) translateY(-85vh) scale(.15)}}\n@keyframes smFall{0%{opacity: 0;transform: translateX(0) translateY(0)    scale(.4)}12%{opacity: .9}80%{opacity: .4}100%{opacity: 0;transform: translateX(var(--dx,0px)) translateY(85vh) scale(.15)}}\nbody.sm-win .form-card,body.sm-win .stat-card,body.sm-win .chart-wrap,body.sm-win .target-card,body.sm-win .dss-team-panel,body.sm-win .dss-global,body.sm-win .dss-sb-wrap,body.sm-win .dss-report,body.sm-win .bet-item{border-color:rgb(var(--w) / .5)}\n@keyframes smWinPulse{0%,100%{border-color:rgb(var(--w) / .5) !important}50%{border-color:rgb(var(--w) / .5) !important}}\nbody.sm-win .bottom-nav{border-top-color:rgb(var(--w) / .4)}\nbody.sm-win::after{display:none}\n@keyframes smWinBg{from{opacity:.4}to{opacity:1}}\nbody.sm-loss .form-card,body.sm-loss .stat-card,body.sm-loss .chart-wrap,body.sm-loss .target-card,body.sm-loss .dss-team-panel,body.sm-loss .dss-global,body.sm-loss .dss-sb-wrap,body.sm-loss .dss-report,body.sm-loss .bet-item{border-color:rgb(var(--l) / .5)}\n@keyframes smLossPulse{0%,100%{border-color:rgb(var(--l) / .5) !important}50%{border-color:rgb(var(--l) / .5) !important}}\nbody.sm-loss .bottom-nav{border-top-color:rgb(var(--l) / .4)}\nbody.sm-loss::after{display:none}\n@keyframes smLossBg{from{opacity:.4}to{opacity:1}}}";
  document.head.appendChild(el);
}

/* ══════════════════════════════════════════════════════════
   PARTICLE POOL — 24 particule pre-create, refolosite
══════════════════════════════════════════════════════════ */
let _pContainer = null;
const POOL_SIZE  = 24;

function buildParticlePool() {
  _pContainer = document.getElementById('sm-particles');
  if (!_pContainer) {
    _pContainer = document.createElement('div');
    _pContainer.id = 'sm-particles';
    document.body.appendChild(_pContainer);
  }

  const WIN_COLORS  = ['#00ff88','#00ffcc','#66ffaa','#aaffdd'];
  const LOSS_COLORS = ['#ff3366','#ff6644','#ff0044','#ff8866'];

  for (let i = 0; i < POOL_SIZE; i++) {
    const p = document.createElement('div');
    p.className = 'sm-p';
    const size  = 4 + Math.random() * 11;
    const dur   = (2.2 + Math.random() * 2).toFixed(2);
    const delay = (Math.random() * 2.4).toFixed(2);
    const left  = (Math.random() * 98).toFixed(1);
    const dx    = ((Math.random() - 0.5) * 80).toFixed(0);

    p.style.cssText = `
      width: ${size}px;
      height: ${size}px;
      left: ${left}%;
      --dur: ${dur}s;
      --delay: ${delay}s;
      --dx: ${dx}px;
      border-radius: ${Math.random() > .45 ? '50%' : '4px'};
    `;

    // Store color sets on element
    p.dataset.winColor  = WIN_COLORS [Math.floor(Math.random() * WIN_COLORS.length)];
    p.dataset.lossColor = LOSS_COLORS[Math.floor(Math.random() * LOSS_COLORS.length)];
    p.style.display = 'none';
    _pContainer.appendChild(p);
    _particlePool.push(p);
  }
}

function showParticles(type) {
  if (!_pContainer) return;
  _pContainer.classList.add('sm-active');
  const color_key = type === 'win' ? 'winColor' : 'lossColor';
  const cls       = type === 'win' ? 'sm-p-win'  : 'sm-p-loss';

  _particlePool.forEach(p => {
    // Remove previous class
    p.classList.remove('sm-p-win', 'sm-p-loss');
    p.classList.add(cls);
    const color = p.dataset[color_key === 'winColor' ? 'winColor' : 'lossColor'];
    p.style.background  = color;
    p.style.boxShadow   = `0 0 ${parseInt(p.style.width) * 2}px ${color}`;
    p.style.display     = 'block';
    // Reset animation by toggling class
    p.style.animationName = 'none';
    void p.offsetWidth; // minimal reflow — unavoidable for animation restart
    p.style.animationName = '';
  });
}

function hideParticles() {
  if (!_pContainer) return;
  _pContainer.classList.remove('sm-active');
  _particlePool.forEach(p => {
    p.classList.remove('sm-p-win', 'sm-p-loss');
    p.style.display = 'none';
  });
}

/* ══════════════════════════════════════════════════════════
   DETECȚIE STREAK — debounced
══════════════════════════════════════════════════════════ */
function detectStreak() {
  // Debounce: dacă e apelat de mai multe ori rapid, execută o singură dată
  clearTimeout(_detectTimer);
  _detectTimer = setTimeout(_doDetect, 120);
}

function _doDetect() {
  let bets = [];
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) bets = JSON.parse(raw);
  } catch { return; }

  const settled = bets.filter(b =>
    b.status === 'win' || b.status === 'loss' || b.status === 'cashout'
  );
  if (!settled.length) { _clearMode(); return; }

  let wins = 0, losses = 0;
  for (let i = settled.length - 1; i >= 0; i--) {
    const st = settled[i].status;
    if (rgCastig(settled[i])) {
      if (losses > 0) break;
      wins++;
    } else {
      if (wins > 0) break;
      losses++;
    }
  }

  // WIN STREAK animation disabled per user request (v28.0)
  // if      (wins   >= STREAK_THRESHOLD) _activateMode('win',  wins);
  // înlocuit de streak-theme.js (v43)
  _clearMode();
  if (window.streakTheme) window.streakTheme.detect();
}

/* ══════════════════════════════════════════════════════════
   ACTIVARE / DEZACTIVARE
══════════════════════════════════════════════════════════ */
function _activateMode(type, count) {
  if (_currentMode === type) return; // deja activ — nu face nimic
  _clearMode(false);
  _currentMode = type;

  document.body.classList.add(type === 'win' ? 'sm-win' : 'sm-loss');
  showParticles(type);
  _showToast(type, count);

  if (type === 'win' && typeof window.confetti === 'function') {
    window.confetti({
      particleCount: 60,
      spread: 80,
      colors: ['#00ff88','#00ffcc','#66ffaa','#ffffff'],
      origin: { y: 0.7 },
      scalar: 0.9,
    });
  }
}

function _clearMode(resetVar = true) {
  document.body.classList.remove('sm-win', 'sm-loss');
  hideParticles();
  if (resetVar) _currentMode = null;
}

/* ══════════════════════════════════════════════════════════
   TOAST
══════════════════════════════════════════════════════════ */
function _showToast(type, count) {
  const toast = document.getElementById('streak-toast');
  if (!toast) return;
  if (_toastTimer) clearTimeout(_toastTimer);

  const isWin = type === 'win';
  toast.className = `sm-${type} sm-visible`;
  toast.innerHTML =
    `<span class="sm-toast-icon">${isWin ? '🔥' : '❄️'}</span>` +
    `<span>` +
      `<span class="sm-toast-main">${isWin ? 'WIN STREAK!' : 'LOSS STREAK!'}</span>` +
      `<span class="sm-toast-sub">${count} bilete ${isWin ? 'câștigătoare' : 'pierdute'} consecutiv</span>` +
    `</span>` +
    `<span class="sm-toast-icon">${isWin ? '🔥' : '❄️'}</span>`;

  _toastTimer = setTimeout(() => {
    toast.classList.remove('sm-visible');
  }, 5000);
}

/* ══════════════════════════════════════════════════════════
   HOOK PE changeStatus
══════════════════════════════════════════════════════════ */
function _hookApp() {
  let tries = 0;
  const iv = setApexInterval(() => {
    tries++;
    if (typeof window.changeStatus === 'function' && !window._smHooked) {
      const orig = window.changeStatus;
      window.changeStatus = function(id, st) {
        const r = orig(id, st);
        detectStreak(); // debounced internă
        return r;
      };
      window._smHooked = true;
      clearInterval(iv);
    }
    if (tries > 50) clearInterval(iv);
  }, 200);
}

/* ══════════════════════════════════════════════════════════
   INIT
══════════════════════════════════════════════════════════ */
function _init() {
  injectCSS();
  buildParticlePool();
  _hookApp();
  setTimeout(detectStreak, 700);
}

// API publică
window.streakMode = {
  detect: detectStreak,
  clear:  _clearMode,
  mode:   () => _currentMode,
};

if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', _init);
else
  _init();
