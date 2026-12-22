/* ═══════════════════════════════════════════════════════════════
   streak-theme.js v1 — STREAK TOTAL THEME
   5+ bilete CÂȘTIGĂTOARE consecutive → tema „GOLDEN ASCENSION” (smarald + auriu)
   5+ bilete PIERDUTE   consecutive → tema „SYSTEM BREACH”    (roșu închis + glitch)

   • animație cinematică full-screen la atingerea pragului (și la 10, 15, ...)
   • aspect complet schimbat pe TOATE paginile cât timp seria e activă
   • ambient 100% CSS (fără canvas / rAF loop) — ușor pentru WebView
   • API: window.streakTheme.preview('win'|'loss'|'off'), .detect(), .mode()
═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var THRESHOLD = 5;
  var SEEN_KEY  = 'rgb_streak_seen';
  var mode = null;               // 'win' | 'loss' | null
  var forceIntro = false, detectTimer = null, introTimer = null, introEl = null, badgeEl = null, ambientEl = null;

  /* ───────────────────────── CSS ───────────────────────── */
  function injectCSS() {
    if (document.getElementById('st-css')) return;
    var el = document.createElement('style');
    el.id = 'st-css';
    el.textContent = `
/* ══ AMBIENT (particule CSS) ══ */
#st-ambient{position:fixed;inset:0;pointer-events:none;z-index:2;overflow:hidden;display:none;}
body.st-win #st-ambient,body.st-loss #st-ambient{display:block;}
.st-fx{position:absolute;opacity:0;will-change:transform,opacity;}
body.st-win .st-fx{bottom:-14px;border-radius:50%;
  background:radial-gradient(circle at 35% 30%,#fff7c2,#ffd24a 45%,#c98a00);
  box-shadow:0 0 10px rgba(255,205,60,.8);animation:stRise var(--d) var(--l) linear infinite;}
body.st-loss .st-fx{top:-14px;width:2px!important;border-radius:2px;
  background:linear-gradient(to bottom,transparent,#ff2a4d);
  box-shadow:0 0 8px rgba(255,30,70,.7);animation:stFall var(--d) var(--l) linear infinite;}
@keyframes stRise{0%{opacity:0;transform:translate(0,0) scale(.5)}12%{opacity:.95}85%{opacity:.5}
  100%{opacity:0;transform:translate(var(--x),-92vh) scale(.2)}}
@keyframes stFall{0%{opacity:0;transform:translate(0,0)}10%{opacity:.9}85%{opacity:.5}
  100%{opacity:0;transform:translate(var(--x),96vh)}}

/* aură de fundal + vignetă */
body.st-win::before,body.st-loss::before{content:'';position:fixed;inset:0;pointer-events:none;z-index:3;}
body.st-win::before{
  background:
   radial-gradient(ellipse at 50% 110%,rgba(255,200,40,.28),transparent 60%),
   radial-gradient(ellipse at 50% -10%,rgba(0,255,150,.18),transparent 55%);
  animation:stBreath 4s ease-in-out infinite alternate;}
body.st-loss::before{
  background:
   radial-gradient(ellipse at 50% 50%,transparent 45%,rgba(120,0,20,.55) 100%),
   repeating-linear-gradient(0deg,rgba(255,0,40,.045) 0 1px,transparent 1px 3px);
  animation:stFlicker 5s steps(1) infinite;}
@keyframes stBreath{from{opacity:.55}to{opacity:1}}
@keyframes stFlicker{0%,100%{opacity:1}46%{opacity:1}47%{opacity:.55}48%{opacity:1}73%{opacity:.8}74%{opacity:1}}

/* ══ TEMĂ GLOBALĂ — WIN (Golden Ascension) ══ */
body.st-win{
  --ng:#2dffa0;--nb:#ffd24a;--np:#ffb300;--gold:#ffd24a;--danger:#ff7a3d;
  --bg:#03120c;--bg2:#06180f;--card:rgba(4,30,20,.78);--border:rgba(255,210,74,.35);
  --text2:#cfe9d8;--text3:#fffbe6;}
body.st-win img.bg-fix{filter:hue-rotate(-95deg) saturate(1.5) brightness(.9);}
body.st-win .stat-card,body.st-win .form-card,body.st-win .chart-wrap,body.st-win .target-card,
body.st-win .bankroll-health-card,body.st-win .bet-item,body.st-win .profile-stat-card,
body.st-win .soc-post-card,body.st-win .lab-card,body.st-win .panel,body.st-win .dss-team-panel,
body.st-win .dss-global,body.st-win .dss-report{
  background:linear-gradient(160deg,rgba(6,42,28,.86),rgba(3,18,12,.9))!important;
  border:1px solid rgba(255,210,74,.55)!important;border-radius:20px!important;
  box-shadow:0 0 22px rgba(255,200,40,.22),inset 0 0 26px rgba(0,255,150,.07)!important;
  animation:stWinGlow 3.2s ease-in-out infinite!important;}
@keyframes stWinGlow{0%,100%{box-shadow:0 0 16px rgba(255,200,40,.2),inset 0 0 20px rgba(0,255,150,.06)}
  50%{box-shadow:0 0 36px rgba(255,215,80,.5),inset 0 0 34px rgba(0,255,150,.14)}}
body.st-win .bottom-nav{background:linear-gradient(to top,rgba(2,24,15,.96),rgba(4,36,22,.92))!important;
  border-top:1px solid rgba(255,210,74,.7)!important;box-shadow:0 -4px 30px rgba(255,200,40,.4)!important;}
body.st-win .nav-btn.active .nav-icon-wrap i,body.st-win .nav-btn.active .nav-label-text{
  color:#ffd24a!important;text-shadow:0 0 12px rgba(255,210,74,.9)!important;}
body.st-win .nav-btn.active .nav-active-dot{background:#ffd24a!important;box-shadow:0 0 12px #ffd24a!important;}
body.st-win .page-top-title{border-bottom:1px solid rgba(255,210,74,.55)!important;color:#fff3b0!important;
  text-shadow:0 0 14px rgba(255,210,74,.7)!important;}
body.st-win .sec-title,body.st-win .stat-label{color:#ffe58a!important;}
body.st-win .stat-val,body.st-win .pc-value{text-shadow:0 0 16px rgba(255,210,74,.75);}
body.st-win .pc-title,body.st-win .pc-sub{color:rgba(255,226,130,.85)!important;}
body.st-win .pc-range{border-color:rgba(255,210,74,.4)!important;}
body.st-win .pc-range button.active,body.st-win .filter-btn.active{
  background:rgba(255,200,40,.25)!important;border-color:#ffd24a!important;
  box-shadow:0 0 12px rgba(255,200,40,.5)!important;}
body.st-win input,body.st-win select,body.st-win textarea{border-color:rgba(255,210,74,.4)!important;}
body.st-win .progress-fill{background:linear-gradient(90deg,#00c97a,#ffd24a)!important;}
body.st-win .chart-wrap::before{background:linear-gradient(to bottom,transparent,rgba(255,210,74,.2),transparent)!important;}

/* ══ TEMĂ GLOBALĂ — LOSS (System Breach) ══ */
body.st-loss{
  --ng:#ff6a3d;--nb:#ff2a4d;--np:#a0003a;--gold:#ff5a36;--danger:#ff2a4d;
  --bg:#0c0305;--bg2:#12050a;--card:rgba(30,6,12,.8);--border:rgba(255,42,77,.35);
  --text2:#e0b4bc;--text3:#ffe8ec;}
body.st-loss img.bg-fix{filter:hue-rotate(125deg) saturate(1.7) brightness(.55) contrast(1.15);}
body.st-loss .stat-card,body.st-loss .form-card,body.st-loss .chart-wrap,body.st-loss .target-card,
body.st-loss .bankroll-health-card,body.st-loss .bet-item,body.st-loss .profile-stat-card,
body.st-loss .soc-post-card,body.st-loss .lab-card,body.st-loss .panel,body.st-loss .dss-team-panel,
body.st-loss .dss-global,body.st-loss .dss-report{
  background:linear-gradient(160deg,rgba(40,6,14,.9),rgba(14,2,6,.94))!important;
  border:1px solid rgba(255,42,77,.6)!important;border-radius:4px!important;
  clip-path:polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,14px 100%,0 calc(100% - 14px));
  box-shadow:0 0 20px rgba(255,20,60,.3),inset 0 0 28px rgba(255,0,40,.1)!important;
  animation:stLossPulse 2.4s ease-in-out infinite!important;}
@keyframes stLossPulse{0%,100%{box-shadow:0 0 14px rgba(255,20,60,.25),inset 0 0 20px rgba(255,0,40,.08)}
  50%{box-shadow:0 0 34px rgba(255,30,70,.6),inset 0 0 34px rgba(255,0,40,.18)}}
body.st-loss .bottom-nav{background:linear-gradient(to top,rgba(14,2,5,.97),rgba(34,5,11,.93))!important;
  border-top:1px solid rgba(255,42,77,.75)!important;box-shadow:0 -4px 30px rgba(255,20,60,.45)!important;}
body.st-loss .nav-btn.active .nav-icon-wrap i,body.st-loss .nav-btn.active .nav-label-text{
  color:#ff2a4d!important;text-shadow:0 0 12px rgba(255,42,77,.95)!important;}
body.st-loss .nav-btn.active .nav-active-dot{background:#ff2a4d!important;box-shadow:0 0 12px #ff2a4d!important;}
body.st-loss .page-top-title{border-bottom:1px solid rgba(255,42,77,.65)!important;color:#ffd0d8!important;
  text-shadow:2px 0 rgba(255,0,60,.8),-2px 0 rgba(0,220,255,.45)!important;animation:stGlitchTxt 6s steps(1) infinite;}
@keyframes stGlitchTxt{0%,92%,100%{transform:none}93%{transform:translateX(-3px) skewX(-6deg)}
  94%{transform:translateX(3px)}95%{transform:none}}
body.st-loss .sec-title,body.st-loss .stat-label{color:#ff8fa3!important;}
body.st-loss .stat-val,body.st-loss .pc-value{text-shadow:0 0 14px rgba(255,42,77,.8);}
body.st-loss .pc-title,body.st-loss .pc-sub{color:rgba(255,150,168,.85)!important;}
body.st-loss .pc-range{border-color:rgba(255,42,77,.45)!important;}
body.st-loss .pc-range button.active,body.st-loss .filter-btn.active{
  background:rgba(255,30,70,.28)!important;border-color:#ff2a4d!important;
  box-shadow:0 0 12px rgba(255,30,70,.55)!important;}
body.st-loss input,body.st-loss select,body.st-loss textarea{border-color:rgba(255,42,77,.45)!important;}
body.st-loss .progress-fill{background:linear-gradient(90deg,#7a0020,#ff2a4d)!important;}
body.st-loss .chart-wrap::before{background:linear-gradient(to bottom,transparent,rgba(255,42,77,.22),transparent)!important;}

/* ══ BADGE ══ */
#st-badge{position:fixed;top:12px;right:12px;z-index:99992;display:none;pointer-events:none;
  padding:6px 14px;border-radius:30px;font-family:'Syncopate',sans-serif;font-size:9px;font-weight:700;
  letter-spacing:2px;color:#fff;}
#st-badge.st-win{display:block;background:linear-gradient(135deg,#0a7a4a,#d4a017);box-shadow:0 0 20px rgba(255,200,40,.6);}
#st-badge.st-loss{display:block;background:linear-gradient(135deg,#5a0016,#ff2a4d);box-shadow:0 0 20px rgba(255,30,70,.6);
  animation:stGlitchTxt 5s steps(1) infinite;}

/* ══ INTRO CINEMATIC ══ */
#st-intro{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;
  overflow:hidden;pointer-events:auto;animation:stIntroIn .35s ease-out both;}
#st-intro.st-out{animation:stIntroOut .7s ease-in forwards;}
@keyframes stIntroIn{from{opacity:0}to{opacity:1}}
@keyframes stIntroOut{to{opacity:0;transform:scale(1.12)}}
#st-intro .st-core{position:relative;text-align:center;z-index:5;font-family:'Syncopate',sans-serif;color:#fff;}
#st-intro .st-kicker{font-size:10px;letter-spacing:6px;opacity:0;animation:stUp .6s .5s forwards;}
#st-intro .st-num{font-family:'Rajdhani',sans-serif;font-weight:700;font-size:150px;line-height:1;
  opacity:0;animation:stSlam .7s .25s cubic-bezier(.2,1.6,.4,1) forwards;}
#st-intro .st-title{font-size:25px;font-weight:700;letter-spacing:5px;position:relative;
  opacity:0;animation:stUp .6s .7s forwards;}
#st-intro .st-sub{font-size:8px;letter-spacing:3px;opacity:0;margin-top:14px;animation:stUp .6s 1s forwards;}
@keyframes stUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@keyframes stSlam{0%{opacity:0;transform:scale(3.2)}100%{opacity:1;transform:scale(1)}}

/* WIN intro */
#st-intro.st-win{background:radial-gradient(circle,rgba(255,225,110,.95) 0,rgba(0,90,52,.96) 38%,#01100a 85%);}
#st-intro.st-win .st-num{color:#fff7c8;text-shadow:0 0 30px #ffd24a,0 0 80px rgba(255,200,40,.8);}
#st-intro.st-win .st-title{background:linear-gradient(100deg,#ffe58a 20%,#fff 45%,#ffe58a 60%,#d4a017);
  background-size:220% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;
  animation:stUp .6s .7s forwards,stShine 2.2s 1.2s linear infinite;}
@keyframes stShine{to{background-position:-220% 0}}
#st-intro.st-win .st-kicker,#st-intro.st-win .st-sub{color:#aaffd6;}
.st-rays{position:absolute;left:50%;top:50%;width:230vmax;height:230vmax;margin:-115vmax 0 0 -115vmax;
  background:repeating-conic-gradient(from 0deg,rgba(255,225,120,.28) 0 5deg,transparent 5deg 15deg);
  -webkit-mask-image:radial-gradient(circle,#000 0,transparent 42%);mask-image:radial-gradient(circle,#000 0,transparent 42%);
  animation:stSpin 14s linear infinite;z-index:1;}
@keyframes stSpin{to{transform:rotate(360deg)}}
.st-ring{position:absolute;left:50%;top:50%;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;
  border:3px solid rgba(255,225,120,.9);box-shadow:0 0 30px rgba(255,210,74,.8);opacity:0;z-index:2;
  animation:stRing 2.2s var(--rd) ease-out infinite;}
@keyframes stRing{0%{transform:scale(.2);opacity:.95}100%{transform:scale(22);opacity:0}}
.st-coin{position:absolute;bottom:-40px;border-radius:50%;z-index:3;
  background:radial-gradient(circle at 35% 30%,#fff7c2,#ffd24a 45%,#b87800);
  box-shadow:0 0 14px rgba(255,205,60,.9);animation:stCoin var(--d) var(--l) ease-out infinite;}
@keyframes stCoin{0%{transform:translate(0,0) rotateY(0);opacity:0}10%{opacity:1}
  100%{transform:translate(var(--x),-110vh) rotateY(720deg);opacity:0}}

/* LOSS intro */
#st-intro.st-loss{background:radial-gradient(circle,#4a0010 0,#150106 50%,#030001 100%);
  animation:stIntroIn .2s ease-out both,stShake .6s .1s;}
@keyframes stShake{0%,100%{transform:none}15%{transform:translate(-12px,6px)}30%{transform:translate(10px,-8px)}
  45%{transform:translate(-8px,-4px)}60%{transform:translate(7px,7px)}80%{transform:translate(-3px,2px)}}
#st-intro.st-loss .st-num{color:#ffdce2;text-shadow:3px 0 #ff0033,-3px 0 #00e5ff;animation:stSlam .5s .25s forwards,stGlitchTxt 2.5s 1s steps(1) infinite;}
#st-intro.st-loss .st-title{color:#ff4a68;text-shadow:0 0 18px rgba(255,30,70,.9);}
#st-intro.st-loss .st-title::before,#st-intro.st-loss .st-title::after{content:attr(data-text);position:absolute;left:0;right:0;}
#st-intro.st-loss .st-title::before{color:#00e5ff;transform:translateX(-3px);clip-path:inset(0 0 55% 0);animation:stSlice 1.6s steps(1) infinite;}
#st-intro.st-loss .st-title::after{color:#ff0033;transform:translateX(3px);clip-path:inset(55% 0 0 0);animation:stSlice 1.3s steps(1) infinite reverse;}
@keyframes stSlice{0%{clip-path:inset(0 0 80% 0)}20%{clip-path:inset(40% 0 30% 0)}45%{clip-path:inset(70% 0 5% 0)}
  70%{clip-path:inset(10% 0 60% 0)}100%{clip-path:inset(0 0 55% 0)}}
#st-intro.st-loss .st-kicker,#st-intro.st-loss .st-sub{color:#ff9aab;}
.st-scan{position:absolute;inset:0;z-index:4;pointer-events:none;
  background:repeating-linear-gradient(0deg,rgba(0,0,0,.35) 0 2px,transparent 2px 4px);}
.st-bar{position:absolute;left:0;width:100%;height:9px;background:rgba(255,0,50,.55);z-index:4;opacity:0;
  animation:stBar var(--d) var(--l) steps(1) infinite;}
@keyframes stBar{0%,100%{opacity:0}10%{opacity:1;transform:translateX(-30px)}20%{opacity:0}
  55%{opacity:1;transform:translateX(40px)}60%{opacity:0}}
.st-crack{position:absolute;inset:0;width:100%;height:100%;z-index:3;}
.st-crack path{fill:none;stroke:#ff2a4d;stroke-width:2;stroke-linecap:round;filter:drop-shadow(0 0 5px #ff2a4d);
  stroke-dasharray:600;stroke-dashoffset:600;animation:stDraw 1.1s .15s ease-out forwards;}
@keyframes stDraw{to{stroke-dashoffset:0}}
.st-ash{position:absolute;top:-20px;width:3px;border-radius:2px;z-index:3;
  background:linear-gradient(to bottom,transparent,#ff4a68);animation:stFall var(--d) var(--l) linear infinite;}
.st-tap{position:absolute;bottom:34px;left:0;right:0;text-align:center;font-family:'Syncopate',sans-serif;
  font-size:7px;letter-spacing:3px;color:rgba(255,255,255,.5);z-index:6;opacity:0;animation:stUp .6s 1.6s forwards;}
`;
    document.head.appendChild(el);
  }

  /* ───────────────────────── Util ───────────────────────── */
  function R(a, b) { return a + Math.random() * (b - a); }
  function mk(cls, css) { var d = document.createElement('div'); d.className = cls; if (css) d.style.cssText = css; return d; }

  /* ───────────────────────── Ambient ───────────────────────── */
  function buildAmbient(type) {
    if (!ambientEl) {
      ambientEl = document.createElement('div');
      ambientEl.id = 'st-ambient';
      document.body.appendChild(ambientEl);
    }
    ambientEl.innerHTML = '';
    var n = type === 'win' ? 16 : 14;
    for (var i = 0; i < n; i++) {
      var s = type === 'win' ? R(3, 8) : R(30, 90);
      ambientEl.appendChild(mk('st-fx',
        'left:' + R(1, 98).toFixed(1) + '%;' + (type === 'win' ? 'width:' + s + 'px;height:' + s + 'px;' : 'height:' + s + 'px;') +
        '--d:' + R(3.5, 7).toFixed(2) + 's;--l:-' + R(0, 7).toFixed(2) + 's;--x:' + R(-50, 50).toFixed(0) + 'px;'));
    }
  }

  /* ───────────────────────── Badge ───────────────────────── */
  function setBadge(type, count) {
    if (!badgeEl) { badgeEl = document.createElement('div'); badgeEl.id = 'st-badge'; document.body.appendChild(badgeEl); }
    badgeEl.className = type ? 'st-' + type : '';
    badgeEl.textContent = type === 'win' ? '👑 WIN STREAK ×' + count : type === 'loss' ? '⚠ LOSS STREAK ×' + count : '';
  }

  /* ───────────────────────── Intro ───────────────────────── */
  function closeIntro() {
    if (!introEl) return;
    clearTimeout(introTimer);
    var el = introEl; introEl = null;
    el.classList.add('st-out');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 750);
  }

  function playIntro(type, count) {
    if (introEl) { introEl.remove(); introEl = null; }
    clearTimeout(introTimer);
    var win = type === 'win';
    var el = mk('st-' + type); el.id = 'st-intro'; el.className = 'st-' + type;

    if (win) {
      el.appendChild(mk('st-rays'));
      for (var r = 0; r < 3; r++) el.appendChild(mk('st-ring', '--rd:' + (r * 0.55) + 's'));
      for (var c = 0; c < 26; c++) {
        var s = R(8, 20);
        el.appendChild(mk('st-coin', 'left:' + R(2, 96).toFixed(1) + '%;width:' + s + 'px;height:' + s +
          'px;--d:' + R(2.2, 3.8).toFixed(2) + 's;--l:' + R(0, 1.8).toFixed(2) + 's;--x:' + R(-70, 70).toFixed(0) + 'px;'));
      }
    } else {
      el.appendChild(mk('st-scan'));
      el.insertAdjacentHTML('beforeend',
        '<svg class="st-crack" viewBox="0 0 100 100" preserveAspectRatio="none">' +
        '<path d="M50 50 L38 34 L41 18 L30 0"/><path d="M50 50 L66 40 L74 22 L92 12 L100 0"/>' +
        '<path d="M50 50 L60 64 L56 80 L70 100"/><path d="M50 50 L34 60 L20 58 L8 74 L0 80"/>' +
        '<path d="M38 34 L22 30 L12 16"/><path d="M66 40 L82 48 L100 46"/></svg>');
      for (var b = 0; b < 6; b++) el.appendChild(mk('st-bar', 'top:' + R(5, 95).toFixed(0) + '%;--d:' + R(1.2, 2.6).toFixed(2) + 's;--l:' + R(0, 1.5).toFixed(2) + 's;'));
      for (var a = 0; a < 22; a++) el.appendChild(mk('st-ash', 'left:' + R(1, 99).toFixed(1) + '%;height:' + R(30, 100).toFixed(0) +
        'px;--d:' + R(1.4, 3).toFixed(2) + 's;--l:' + R(0, 2).toFixed(2) + 's;--x:' + R(-30, 30).toFixed(0) + 'px;'));
    }

    var title = win ? 'WIN STREAK' : 'LOSS STREAK';
    el.insertAdjacentHTML('beforeend',
      '<div class="st-core">' +
        '<div class="st-kicker">' + (win ? 'GOLDEN ASCENSION' : 'SYSTEM BREACH') + '</div>' +
        '<div class="st-num">' + count + '</div>' +
        '<div class="st-title" data-text="' + title + '">' + title + '</div>' +
        '<div class="st-sub">' + (win ? count + ' BILETE CÂȘTIGĂTOARE CONSECUTIV' : count + ' BILETE PIERDUTE CONSECUTIV · REVINO LA STRATEGIE') + '</div>' +
      '</div><div class="st-tap">ATINGE PENTRU A CONTINUA</div>');

    el.addEventListener('click', closeIntro);
    document.body.appendChild(el);
    introEl = el;
    try { if (navigator.vibrate) navigator.vibrate(win ? [40, 40, 90] : [200, 60, 200]); } catch (e) {}
    if (win && typeof window.confetti === 'function') {
      window.confetti({ particleCount: 110, spread: 100, origin: { y: .65 }, colors: ['#ffd24a', '#fff3b0', '#2dffa0', '#ffffff'] });
    }
    introTimer = setTimeout(closeIntro, win ? 4200 : 3800);
  }

  /* ───────────────────────── Aplicare mod ───────────────────────── */
  function refreshChart() { try { if (typeof window.updateChart === 'function') window.updateChart(); } catch (e) {} }

  function apply(type, count, withIntro) {
    var changed = mode !== type;
    mode = type;
    document.body.classList.remove('st-win', 'st-loss');
    if (type) {
      document.body.classList.add('st-' + type);
      if (changed || !ambientEl || !ambientEl.firstChild) buildAmbient(type);
    } else if (ambientEl) { ambientEl.innerHTML = ''; }
    setBadge(type, count);
    if (type && withIntro) playIntro(type, count);
    if (!type) closeIntro();
    if (changed) refreshChart();
  }

  /* ───────────────────────── Detecție ───────────────────────── */
  function settledBets() {
    var list = [];
    try {
      list = (typeof window.getCurrentBets === 'function') ? window.getCurrentBets()
           : JSON.parse(localStorage.getItem('rgb_bets') || '[]');
    } catch (e) { list = []; }
    return list.filter(function (b) { return b.status === 'win' || b.status === 'loss' || b.status === 'cashout'; })
               .sort(function (a, b) { return a.id - b.id; });
  }
  function outcome(b) {
    if (b.status === 'win') return 'win';
    if (b.status === 'loss') return 'loss';
    var d = (parseFloat(b.cashoutAmount) || 0) - (parseFloat(b.stake) || 0);
    return d > 0 ? 'win' : d < 0 ? 'loss' : 'push';
  }

  function detect() {
    clearTimeout(detectTimer);
    detectTimer = setTimeout(doDetect, 150);
  }

  function doDetect() {
    var s = settledBets(), type = null, count = 0, startId = null;
    for (var i = s.length - 1; i >= 0; i--) {
      var o = outcome(s[i]);
      if (o === 'push') break;
      if (!type) type = o;
      if (o !== type) break;
      count++; startId = s[i].id;
    }
    if (count < THRESHOLD) { forceIntro = false; apply(null, 0, false); return; }

    var key = type + ':' + startId + ':' + Math.floor(count / THRESHOLD);
    var seen = localStorage.getItem(SEEN_KEY);
    var fresh = seen !== key || forceIntro;
    forceIntro = false;
    if (fresh) localStorage.setItem(SEEN_KEY, key);
    // intro doar când pragul e atins acum (nou) — nu la fiecare pornire a aplicației
    apply(type, count, fresh);
  }

  /* ───────────────────────── Hook-uri ───────────────────────── */
  function hook() {
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      if (typeof window.scheduleRender === 'function' && !window._stHooked) {
        var orig = window.scheduleRender;
        window.scheduleRender = function () { var r = orig.apply(this, arguments); detect(); return r; };
        window._stHooked = true;
      }
      if (typeof window.changeStatus === 'function' && !window._stHookedCS) {
        var oc = window.changeStatus;
        window.changeStatus = function () { var r = oc.apply(this, arguments); forceIntro = true; detect(); return r; };
        window._stHookedCS = true;
      }
      if ((window._stHooked && window._stHookedCS) || tries > 60) clearInterval(iv);
    }, 250);
  }

  function init() {
    injectCSS();
    hook();
    setTimeout(function () {
      doDetect();
    }, 900);
  }

  window.streakTheme = {
    detect: detect,
    mode: function () { return mode; },
    preview: function (t) {
      if (t === 'win' || t === 'loss') apply(t, 5, true);
      else apply(null, 0, false);
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
