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
    el.textContent = "@layer app{#st-ambient{position:fixed;inset:0;pointer-events:none;z-index:2;overflow:hidden;display:none}\nbody.st-win #st-ambient,body.st-loss #st-ambient{display:block}\n.st-fx{position:absolute;opacity:0}\nbody.st-win .st-fx{bottom:-14px;border-radius:50%;background:radial-gradient(circle at 35% 30%,rgb(var(--g)),rgb(var(--g)) 45%,rgb(var(--g) / .59))}\nbody.st-loss .st-fx{top:-14px;width:2px;border-radius:4px;background:linear-gradient(to bottom,transparent,rgb(var(--l)))}\n@keyframes stRise{0%{opacity:0;transform:translate(0,0) scale(.5)}12%{opacity:.95}85%{opacity:.5}100%{opacity:0;transform:translate(var(--x),-92vh) scale(.2)}}\n@keyframes stFall{0%{opacity:0;transform:translate(0,0)}10%{opacity:.9}85%{opacity:.5}100%{opacity:0;transform:translate(var(--x),96vh)}}\nbody.st-win::before,body.st-loss::before{content:'';position:fixed;inset:0;pointer-events:none;z-index:3}\nbody.st-win::before{display:none}\nbody.st-loss::before{display:none}\n@keyframes stBreath{from{opacity:.55}to{opacity:1}}\n@keyframes stFlicker{0%,100%{opacity:1}46%{opacity:1}47%{opacity:.55}48%{opacity:1}73%{opacity:.8}74%{opacity:1}}\nbody.st-win{--ng:rgb(var(--w));--nb:rgb(var(--g));--np:rgb(var(--g));--gold:rgb(var(--g));--danger:rgb(var(--g));--bg:rgb(var(--k2));--bg2:rgb(var(--k2));--card:rgb(var(--k));--border:rgb(var(--g) / .35);--text2:rgb(var(--w));--text3:#fff}\nbody.st-win .stat-card,body.st-win .form-card,body.st-win .chart-wrap,body.st-win .target-card,body.st-win .bankroll-health-card,body.st-win .bet-item,body.st-win .profile-stat-card,body.st-win .soc-post-card,body.st-win .lab-card,body.st-win .panel,body.st-win .dss-team-panel,body.st-win .dss-global,body.st-win .dss-report{background:linear-gradient(160deg,rgb(var(--k2) / .86),rgb(var(--k2) / .9));border:1px solid rgb(var(--g) / .5);border-radius:14px}\n@keyframes stWinGlow{0%,100%{}50%{}}\nbody.st-win .bottom-nav{background:linear-gradient(to top,rgb(var(--k2) / .96),rgb(var(--k2) / .92));border-top:1px solid rgb(var(--g) / .5)}\nbody.st-win .nav-btn.active .nav-icon-wrap i,body.st-win .nav-btn.active .nav-label-text{color:rgb(var(--g))}\nbody.st-win .nav-btn.active .nav-active-dot{background:rgb(var(--g))}\nbody.st-win .page-top-title{border-bottom:1px solid rgb(var(--g) / .5);color:rgb(var(--g))}\nbody.st-win .sec-title,body.st-win .stat-label{color:rgb(var(--g))}\nbody.st-win .pc-title,body.st-win .pc-sub{color:rgb(var(--g) / .85)}\nbody.st-win .pc-range{border-color:rgb(var(--g) / .4)}\nbody.st-win .pc-range button.active,body.st-win .filter-btn.active{background:rgb(var(--g) / .25);border-color:rgb(var(--g) / .5)}\nbody.st-win input,body.st-win select,body.st-win textarea{border-color:rgb(var(--g) / .4)}\nbody.st-win .progress-fill{background:linear-gradient(90deg,rgb(var(--w) / .59),rgb(var(--g)))}\nbody.st-win .chart-wrap::before{background:linear-gradient(to bottom,transparent,rgb(var(--g) / .2),transparent)}\nbody.st-loss{--ng:rgb(var(--l));--nb:rgb(var(--l));--np:rgb(var(--l) / .47);--gold:rgb(var(--l));--danger:rgb(var(--l));--bg:rgb(var(--k2));--bg2:rgb(var(--k2));--card:rgb(var(--k));--border:rgb(var(--l) / .35);--text2:rgb(var(--l));--text3:#fff}\nbody.st-loss .stat-card,body.st-loss .form-card,body.st-loss .chart-wrap,body.st-loss .target-card,body.st-loss .bankroll-health-card,body.st-loss .bet-item,body.st-loss .profile-stat-card,body.st-loss .soc-post-card,body.st-loss .lab-card,body.st-loss .panel,body.st-loss .dss-team-panel,body.st-loss .dss-global,body.st-loss .dss-report{background:linear-gradient(160deg,rgb(var(--k2) / .9),rgb(var(--k2) / .94));border:1px solid rgb(var(--l) / .5);border-radius:4px}\n@keyframes stLossPulse{0%,100%{}50%{}}\nbody.st-loss .bottom-nav{background:linear-gradient(to top,rgb(var(--k2) / .97),rgb(var(--k2) / .93));border-top:1px solid rgb(var(--l) / .5)}\nbody.st-loss .nav-btn.active .nav-icon-wrap i,body.st-loss .nav-btn.active .nav-label-text{color:rgb(var(--l))}\nbody.st-loss .nav-btn.active .nav-active-dot{background:rgb(var(--l))}\nbody.st-loss .page-top-title{border-bottom:1px solid rgb(var(--l) / .5);color:rgb(var(--l))}\n@keyframes stGlitchTxt{0%,92%,100%{transform:none}93%{transform:translateX(-3px) skewX(-6deg)}94%{transform:translateX(3px)}95%{transform:none}}\nbody.st-loss .sec-title,body.st-loss .stat-label{color:rgb(var(--l))}\nbody.st-loss .pc-title,body.st-loss .pc-sub{color:rgb(var(--l) / .85)}\nbody.st-loss .pc-range{border-color:rgb(var(--l) / .45)}\nbody.st-loss .pc-range button.active,body.st-loss .filter-btn.active{background:rgb(var(--l) / .28);border-color:rgb(var(--l) / .5)}\nbody.st-loss input,body.st-loss select,body.st-loss textarea{border-color:rgb(var(--l) / .45)}\nbody.st-loss .progress-fill{background:linear-gradient(90deg,rgb(var(--l) / .36),rgb(var(--l)))}\nbody.st-loss .chart-wrap::before{background:linear-gradient(to bottom,transparent,rgb(var(--l) / .22),transparent)}\n#st-badge{position:fixed;top:12px;right:12px;z-index:99992;display:none;pointer-events:none;padding:6px 14px;border-radius:14px;font-family:var(--f-t);font-size:13px;font-weight:700;letter-spacing:normal;color:#fff}\n#st-badge.st-win{display:block;background:linear-gradient(135deg,rgb(var(--w) / .39),rgb(var(--g)))}\n#st-badge.st-loss{display:block;background:linear-gradient(135deg,rgb(var(--l) / .26),rgb(var(--l)))}\n#st-intro{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;overflow:hidden;pointer-events:auto;animation:stIntroIn .35s ease-out both}\n#st-intro.st-out{animation:stIntroOut .7s ease-in forwards}\n@keyframes stIntroIn{from{opacity:0}to{opacity:1}}\n@keyframes stIntroOut{to{opacity:0;transform:scale(1.12)}}\n#st-intro .st-core{position:relative;text-align:center;z-index:5;font-family:var(--f-t);color:#fff}\n#st-intro .st-kicker{font-size:13px;letter-spacing:normal;opacity:0;animation:stUp .6s .5s forwards}\n#st-intro .st-num{font-family:var(--f-t);font-weight:700;font-size:58px;line-height:1;opacity:0;animation:stSlam .7s .25s cubic-bezier(.2,1.6,.4,1) forwards}\n#st-intro .st-title{font-size:24px;font-weight:700;letter-spacing:normal;position:relative;opacity:0;animation:stUp .6s .7s forwards}\n#st-intro .st-sub{font-size:13px;letter-spacing:normal;opacity:0;margin-top:14px;animation:stUp .6s 1s forwards}\n@keyframes stUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}\n@keyframes stSlam{0%{opacity:0;transform:scale(3.2)}100%{opacity:1;transform:scale(1)}}\n#st-intro.st-win{background:radial-gradient(circle,rgb(var(--g) / .95) 0,rgb(var(--w) / .25) 38%,rgb(var(--k2)) 85%)}\n#st-intro.st-win .st-num{color:rgb(var(--g))}\n#st-intro.st-win .st-title{color:#fff}\n@keyframes stShine{to{background-position:-220% 0}}\n#st-intro.st-win .st-kicker,#st-intro.st-win .st-sub{color:rgb(var(--w))}\n.st-rays{position:absolute;left:50%;top:50%;width:230vmax;height:230vmax;margin:-115vmax 0 0 -115vmax;background:none;-webkit-mask-image:radial-gradient(circle,#000 0,transparent 42%);mask-image:radial-gradient(circle,#000 0,transparent 42%);z-index:1}\n@keyframes stSpin{to{transform:rotate(360deg)}}\n.st-ring{position:absolute;left:50%;top:50%;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;border:3px solid rgb(var(--g) / .5);opacity:0;z-index:2}\n@keyframes stRing{0%{transform:scale(.2);opacity:.95}100%{transform:scale(22);opacity:0}}\n.st-coin{position:absolute;bottom:-40px;border-radius:50%;z-index:3;background:radial-gradient(circle at 35% 30%,rgb(var(--g)),rgb(var(--g)) 45%,rgb(var(--g) / .54))}\n@keyframes stCoin{0%{transform:translate(0,0) rotateY(0);opacity:0}10%{opacity:1}100%{transform:translate(var(--x),-110vh) rotateY(720deg);opacity:0}}\n#st-intro.st-loss{background:radial-gradient(circle,rgb(var(--k2)) 0,rgb(var(--k2)) 50%,rgb(var(--k2)) 100%);animation:stIntroIn .2s ease-out both,stShake .6s .1s}\n@keyframes stShake{0%,100%{transform:none}15%{transform:translate(-12px,6px)}30%{transform:translate(10px,-8px)}45%{transform:translate(-8px,-4px)}60%{transform:translate(7px,7px)}80%{transform:translate(-3px,2px)}}\n#st-intro.st-loss .st-num{color:#fff}\n#st-intro.st-loss .st-title{color:rgb(var(--l))}\n#st-intro.st-loss .st-title::before,#st-intro.st-loss .st-title::after{content:attr(data-text);position:absolute;left:0;right:0}\n#st-intro.st-loss .st-title::before{display:none}\n#st-intro.st-loss .st-title::after{display:none}\n@keyframes stSlice{0%{clip-path:inset(0 0 80% 0)}20%{clip-path:inset(40% 0 30% 0)}45%{clip-path:inset(70% 0 5% 0)}70%{clip-path:inset(10% 0 60% 0)}100%{clip-path:inset(0 0 55% 0)}}\n#st-intro.st-loss .st-kicker,#st-intro.st-loss .st-sub{color:rgb(var(--l))}\n.st-scan{position:absolute;inset:0;z-index:4;pointer-events:none;background:none}\n.st-bar{position:absolute;left:0;width:100%;height:9px;background:rgb(var(--l) / .55);z-index:4;opacity:0}\n@keyframes stBar{0%,100%{opacity:0}10%{opacity:1;transform:translateX(-30px)}20%{opacity:0}55%{opacity:1;transform:translateX(40px)}60%{opacity:0}}\n.st-crack{position:absolute;inset:0;width:100%;height:100%;z-index:3}\n.st-crack path{fill:none;stroke:rgb(var(--l));stroke-width:2;stroke-linecap:round;stroke-dasharray:600;stroke-dashoffset:600;animation:stDraw 1.1s .15s ease-out forwards}\n@keyframes stDraw{to{stroke-dashoffset:0}}\n.st-ash{position:absolute;top:-20px;width:3px;border-radius:4px;z-index:3;background:linear-gradient(to bottom,transparent,rgb(var(--l)))}\n.st-tap{position:absolute;bottom:34px;left:0;right:0;text-align:center;font-family:var(--f-t);font-size:13px;letter-spacing:normal;color:rgb(var(--n) / .7);z-index:6;opacity:0;animation:stUp .6s 1.6s forwards}}";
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
