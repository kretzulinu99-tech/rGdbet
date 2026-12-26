/* profile-futuro.js — „Command Deck”: îmbunătățește pagina de profil după fiecare construire.
   Adaugă: inel de nivel în jurul avatarului, HUD XP segmentat, iconițe pe statistici, tile-uri de acțiuni,
   serie de activitate, vitrină de realizări și următoarea țintă (progres real din biletele tale).
   Toate cifrele sunt calculate din datele contului; nu există mesaje de vină sau presiune. */
(function () {
  'use strict';
  function T(s) { try { return (window.I18N && window.I18N.tr) ? window.I18N.tr(s) : s; } catch (e) { return s; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(n) { return Number(n || 0).toLocaleString((window.I18N && window.I18N.locale) ? window.I18N.locale() : 'ro-RO'); }

  function streakDays() {
    try {
      var d = JSON.parse(localStorage.getItem('rgb_login_streak') || '{"count":0,"lastDate":""}');
      var today = new Date().toDateString(), yest = new Date(Date.now() - 864e5).toDateString();
      return (d.lastDate === today || d.lastDate === yest) ? Math.max(0, d.count | 0) : 0;
    } catch (e) { return 0; }
  }

  function badgeData() {
    var out = { cfg: [], unlocked: [], ratio: {} };
    try { out.cfg = (typeof BADGES_CONFIG !== 'undefined') ? BADGES_CONFIG : []; } catch (e) {}
    try { out.unlocked = (typeof getUnlockedBadges === 'function') ? getUnlockedBadges() : []; } catch (e) {}
    var stats = null; try { if (typeof getExtendedStats === 'function') stats = getExtendedStats(); } catch (e) {}
    out.cfg.forEach(function (b) {
      var v = 0; try { v = stats ? (b.check(stats) || 0) : 0; } catch (e) {}
      out.ratio[b.id] = { v: v, r: b.goal ? Math.min(1, v / b.goal) : 0 };
    });
    return out;
  }

  var REDUCE = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function countUp(node) {
    if (!node || REDUCE) return;
    var target = parseFloat(node.getAttribute('data-xp')) || 0, t0 = performance.now(), D = 1400;
    node.textContent = num(0);
    (function f(now) {
      if (!node.isConnected) return;
      var k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3);
      node.textContent = num(Math.round(target * e));
      if (k < 1) requestAnimationFrame(f);
    })(t0);
  }

  /* Account settings: „Control Deck” futurist — fundal HUD animat (grilă, aurore, particule, colțuri), rânduri grupate pe secțiuni,
     comutatoare neon, reflexe de lumină și undă la atingere. Animațiile rulează doar cât cardul e vizibil. */
  function styleSettings(page) {
    var cards = page.querySelectorAll('.prof-section-card'), card = null;
    for (var i = 0; i < cards.length; i++) { var h = cards[i].firstElementChild; if (h && /ACCOUNT SETTINGS/i.test(h.textContent)) { card = cards[i]; break; } }
    if (!card || card.classList.contains('pf2-set')) return;
    card.classList.add('pf2-set');
    var head = card.firstElementChild;
    head.className = 'pf2-set-h';
    head.removeAttribute('style');
    head.innerHTML = '<span class="hex"><svg viewBox="0 0 40 40" aria-hidden="true"><polygon class="hx1" points="20,2 36,11 36,29 20,38 4,29 4,11"/><polygon class="hx2" points="20,8 31,14.5 31,25.5 20,32 9,25.5 9,14.5"/></svg><i class="fa-solid fa-sliders"></i></span>' +
      '<span class="tt"><span class="ttl">SETĂRI CONT</span></span><span class="chip"><span class="led"></span>ONLINE</span>';

    /* straturi decorative (doar transform/opacity în animații) */
    var deco = '<span class="pf2-bg" aria-hidden="true"><span class="pf2-grid"></span><span class="pf2-aur a1"></span><span class="pf2-aur a2"></span>';
    for (var q = 0; q < 7; q++) deco += '<span class="pf2-dot" style="--x:' + (8 + q * 13) + '%;--s:' + (3.6 + (q % 4) * 1.1).toFixed(1) + 's;--dl:' + (-q * 0.9).toFixed(1) + 's"></span>';
    deco += '</span><span class="pf2-cn tl"></span><span class="pf2-cn tr"></span><span class="pf2-cn bl"></span><span class="pf2-cn br"></span><span class="pf2-scan"></span>';
    card.insertAdjacentHTML('afterbegin', deco);

    /* rândurile, regrupate pe secțiuni */
    var rows = Array.prototype.slice.call(card.querySelectorAll('.prof-row'));
    function pick(re) { for (var j = 0; j < rows.length; j++) { var o = rows[j].getAttribute('onclick') || '', id = rows[j].id || ''; if (re.test(o) || re.test(id)) return rows[j]; } return null; }
    var groups = [
      ['CONT', '#2dffa6', [pick(/rg-verify-row|rgVerifyOpen/), pick(/exportAccountData/)]],
      ['PREFERINȚE', '#36e6f2', [pick(/toggle\('sound'\)/), pick(/toggle\('haptic'\)/)]],
      ['INFORMAȚII', '#bf5fff', [pick(/showTerms/), pick(/showPrivacy/), pick(/openGamblingTest/)]],
      ['SESIUNE', '#ff3366', [pick(/authLogout/), pick(/authConfirmDeleteAccount/)]]
    ];
    var cols = { 'rg-verify-row': null }, palette = ['#36e6f2', '#bf5fff', '#ffcc00', '#ff7ad9', '#2dffa6', '#ff3366'], k = 0, d = 0;
    var wrap = document.createElement('div'); wrap.className = 'pf2-body';
    groups.forEach(function (g) {
      var list = g[2].filter(Boolean); if (!list.length) return;
      var sec = document.createElement('div'); sec.className = 'pf2-sec'; sec.style.setProperty('--c', g[1]); sec.style.setProperty('--d', (d * 60) + 'ms');
      sec.innerHTML = '<span>' + g[0] + '</span><i></i>'; wrap.appendChild(sec); d++;
      list.forEach(function (r) {
        var isVerify = r.id === 'rg-verify-row';
        r.classList.add('pf2-srow'); r.removeAttribute('style');
        if (!isVerify) r.style.setProperty('--c', palette[k % palette.length]);
        r.style.setProperty('--d', (d * 60) + 'ms'); k++; d++;
        var ic = r.querySelector('i'); if (ic) ic.style.color = '';
        var sp = r.querySelector('span'); if (sp && /Deconectare|Șterge contul/i.test(sp.textContent)) { sp.style.color = ''; r.classList.add('danger'); }
        /* comutatoare neon pentru Sunete / Vibrații */
        var on = (r.getAttribute('onclick') || '');
        if (/toggle\('(sound|haptic)'\)/.test(on)) {
          r.classList.add('pf2-toggle');
          var chev = r.querySelector(':scope > i'); if (chev) chev.outerHTML = '<span class="pf2-sw"><i></i></span>';
          var sync = function () { var t = (r.querySelector('span') || {}).textContent || ''; r.classList.toggle('off', /oprit/i.test(t)); };
          sync(); r.addEventListener('click', function () { setTimeout(sync, 0); });
        }
        r.insertAdjacentHTML('beforeend', '<span class="pf2-glint"></span>');
        r.addEventListener('pointerdown', ripple, { passive: true });
        wrap.appendChild(r);
      });
    });
    card.appendChild(wrap);

    /* animațiile infinite rulează doar când cardul e pe ecran */
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { card.classList.toggle('pf2-live', e.isIntersecting); }); }, { threshold: 0.05 });
      io.observe(card);
    } else card.classList.add('pf2-live');
  }
  function ripple(e) {
    var r = e.currentTarget, b = r.getBoundingClientRect(), s = document.createElement('span');
    s.className = 'pf2-rip'; s.style.left = (e.clientX - b.left) + 'px'; s.style.top = (e.clientY - b.top) + 'px';
    r.appendChild(s); setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 700);
  }

  function enhance(rootEl, pub) {
    var page = rootEl || document.getElementById('page-profile'); if (!page) return;
    var hero = page.querySelector('.prof-hero-modern'); if (!hero || hero.classList.contains('pf2-done')) return;
    hero.classList.add('pf2-done');

    var user = pub ? { username: pub.username } : (typeof getCurrentUser === 'function' ? getCurrentUser() : null);
    var xp = pub ? (pub.xp | 0) : (parseInt(localStorage.getItem('rgb_xp'), 10) || 0);
    var lvl = typeof getUserLevelData === 'function' ? getUserLevelData(xp) : { level: 1, progressPct: 0, progressXP: 0, requiredXP: 100, isMax: false };
    var rank = { rank: '?', total: '?' }; try { if (typeof calcGlobalRank === 'function' && user) rank = calcGlobalRank(user.username, xp); } catch (e) {}

    /* 1) inel de nivel + halou + chip nivel în jurul avatarului */
    var wrap = hero.querySelector('.prof-avatar-wrap');
    if (wrap) {
      var C = 2 * Math.PI * 74, off = C * (1 - (lvl.progressPct || 0) / 100);
      wrap.insertAdjacentHTML('afterbegin',
        '<div class="pf2-halo"></div>' +
        '<svg class="pf2-ring" viewBox="0 0 172 172" aria-hidden="true"><defs><linearGradient id="pf2g" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="var(--ng)"/><stop offset="1" stop-color="var(--nb)"/></linearGradient></defs>' +
        '<circle class="tick" cx="86" cy="86" r="82"/><circle class="trk" cx="86" cy="86" r="74"/>' +
        '<circle class="prg" cx="86" cy="86" r="74" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + C.toFixed(1) + '" data-off="' + off.toFixed(1) + '"/>' +
        '<g class="orb"><circle class="trail-g" cx="86" cy="86" r="82" stroke-dasharray="40 475.2"/><circle class="trail" cx="86" cy="86" r="82" stroke-dasharray="30 485.2"/></g>' +
        '<g class="hd" data-deg="' + ((lvl.progressPct || 0) * 3.6).toFixed(1) + '"><circle class="hd-g" cx="86" cy="12" r="9"/><circle class="hd-c" cx="86" cy="12" r="4.2"/></g></svg>');
      wrap.insertAdjacentHTML('beforeend', '<div class="pf2-lvl">LVL<b>' + lvl.level + '</b></div>');
    }

    /* 2) HUD XP segmentat (înlocuiește vizual containerul vechi) */
    var segs = 20, on = Math.round((lvl.progressPct || 0) / 100 * segs), sh = '';
    for (var i = 0; i < segs; i++) sh += '<span class="' + (i < on ? (i === on - 1 ? 'on head' : 'on') : '') + '" style="--i:' + i + '"></span>';
    var left = lvl.isMax ? 0 : Math.max(0, (lvl.requiredXP || 0) - (lvl.progressXP || 0));
    hero.insertAdjacentHTML('beforeend',
      '<div class="pf2-hud"><div class="pf2-hud-top"><span class="pf2-xp"><em data-xp="' + xp + '">' + num(xp) + '</em><small>XP</small></span>' +
      '<span class="pf2-rank" title="' + esc(T('Rank global')) + '"><i class="fa-solid fa-ranking-star"></i>#' + esc(rank.rank) + ' / ' + esc(rank.total) + '</span></div>' +
      '<div class="pf2-seg">' + sh + '<div class="pf2-clip" style="width:' + (on / segs * 100).toFixed(1) + '%"><i></i></div></div>' +
      '<div class="pf2-hud-bot"><span>LVL <b>' + lvl.level + '</b>' + (lvl.isMax ? ' · MAX' : ' → <b>' + (lvl.level + 1) + '</b>') + '</span>' +
      '<span>' + (lvl.isMax ? '' : '<b>' + num(left) + '</b> ' + esc(T('XP rămase'))) + '</span></div></div>');

    /* 3) iconițe pe cardurile de statistici */
    var icons = ['fa-sack-dollar', 'fa-bullseye', 'fa-ticket'];
    page.querySelectorAll('.prof-stats-grid .prof-stat-card').forEach(function (c, k) {
      if (!c.querySelector('.pf2-si')) c.insertAdjacentHTML('afterbegin', '<span class="pf2-si"><i class="fa-solid ' + (icons[k] || 'fa-chart-simple') + '"></i></span>');
    });

    if (!pub) styleSettings(page);
    if (pub) { finish(page); return; } /* profil public: fără date private (serie, vitrină, acțiuni) */

    /* 4) tile-uri + serie + vitrină, după grila de statistici */
    var grid = page.querySelector('.prof-stats-grid'); if (!grid) return;
    var bd = badgeData(), cfg = bd.cfg, unl = bd.unlocked;
    var days = streakDays(), lit = days > 0 ? ((days - 1) % 7) + 1 : 0, pips = '';
    for (var p = 0; p < 7; p++) pips += '<i class="' + (p < lit ? 'on' : '') + '"></i>';

    /* vitrină: întâi cele deblocate (cele mai grele primele), apoi cele mai apropiate */
    var byId = {}; cfg.forEach(function (b) { byId[b.id] = b; });
    var showU = unl.map(function (id) { return byId[id]; }).filter(Boolean).sort(function (a, b) { return b.goal - a.goal; });
    var lockedList = cfg.filter(function (b) { return unl.indexOf(b.id) < 0; }).sort(function (a, b) { return bd.ratio[b.id].r - bd.ratio[a.id].r; });
    var show = showU.slice(0, 8).map(function (b) { return { b: b, lk: false }; });
    for (var q = 0; show.length < 8 && q < lockedList.length; q++) show.push({ b: lockedList[q], lk: true });
    var tiles = show.map(function (x) {
      return '<div class="pf2-bd' + (x.lk ? ' lk' : '') + '" style="--c:' + esc(x.b.color || '#00c8ff') + '" title="' + esc(x.b.name) + '" onclick="openBadgesModal()">' + esc(x.b.icon) + '</div>';
    }).join('');
    var nxt = lockedList[0], nextHtml;
    if (nxt) {
      var rr = bd.ratio[nxt.id], pc = Math.round(rr.r * 100);
      nextHtml = '<div class="pf2-next"><div class="nt"><span class="ic">' + esc(nxt.icon) + '</span><div><div class="nm">' + esc(T('Următoarea realizare')) + ': ' + esc(nxt.name) + '</div><div class="ds">' + esc(nxt.desc) + '</div></div></div>' +
        '<div class="bar"><i data-w="' + pc + '"></i></div><div class="pc"><span>' + num(Math.floor(rr.v)) + ' / ' + num(nxt.goal) + '</span><span>' + pc + '%</span></div></div>';
    } else if (cfg.length) {
      nextHtml = '<div class="pf2-next"><div class="nt"><span class="ic">🏆</span><div class="nm">' + esc(T('Ai deblocat toate realizările!')) + '</div></div></div>';
    } else nextHtml = '';

    var html =
      '<div class="pf2-tiles">' +
        '<div class="pf2-tile" onclick="openBadgesModal()" style="--c:var(--gold)"><div class="ic"><i class="fa-solid fa-trophy"></i></div><span class="t">' + esc(T('REALIZĂRI')) + '</span></div>' +
        '<div class="pf2-tile" onclick="openUpgradeAction(\'general\')" style="--c:var(--ng)"><div class="ic"><i class="fa-solid fa-bolt"></i></div><span class="t">PRO</span></div>' +
        '<div class="pf2-tile" onclick="navigateTo(\'social\',document.querySelector(\'.nav-btn[data-page=social]\'))" style="--c:var(--nb)"><div class="ic"><i class="fa-solid fa-users"></i></div><span class="t">SOCIAL</span></div>' +
        '<div class="pf2-tile" onclick="navigateTo(\'home\',null)" style="--c:rgb(var(--b))"><div class="ic"><i class="fa-solid fa-chart-line"></i></div><span class="t">' + esc(T('STATISTICI')) + '</span></div>' +
      '</div>' +
      '<div class="pf2-card"><div class="pf2-h"><span>' + esc(T('SERIE DE ACTIVITATE')) + '</span></div>' +
        '<div class="pf2-days"><div class="pf2-flame"><i class="fa-solid fa-fire"></i><b>' + days + '</b></div>' +
        '<div class="pf2-dtx"><div class="l1">' + days + ' ' + esc(T('zile la rând')) + '</div>' +
        '<div class="l2">' + esc(T('Recompensă mâine:')) + ' +' + num(50 * (days + 1)) + ' XP</div><div class="pf2-pips">' + pips + '</div></div></div></div>' +
      (cfg.length ? '<div class="pf2-card"><div class="pf2-h"><span>' + esc(T('VITRINA DE REALIZĂRI')) + ' · ' + unl.length + '/' + cfg.length + '</span><a onclick="openBadgesModal()">' + esc(T('Vezi toate')) + '</a></div>' +
        '<div class="pf2-showcase">' + tiles + '</div>' + nextHtml + '</div>' : '');
    grid.insertAdjacentHTML('afterend', html);

    finish(page);
  }

  function finish(page) {
    /* animații o singură dată: inelul și bara următoarei realizări */
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      var pr = page.querySelector('.pf2-ring .prg'); if (pr) pr.style.strokeDashoffset = pr.getAttribute('data-off');
      var hd = page.querySelector('.pf2-ring .hd'); if (hd) hd.style.transform = 'rotate(' + hd.getAttribute('data-deg') + 'deg)';
      var hudEl = page.querySelector('.pf2-hud'); if (hudEl) hudEl.classList.add('go');
      var chip = page.querySelector('.pf2-lvl'); if (chip) setTimeout(function () { chip.classList.add('pop'); }, 1300);
      countUp(page.querySelector('.pf2-xp em'));
      var nb = page.querySelector('.pf2-next .bar i'); if (nb) nb.style.width = nb.getAttribute('data-w') + '%';
    }); });
  }

  /* pauză a animațiilor decorative cât timp utilizatorul derulează (scroll fluid) */
  (function () {
    var t = 0, on = false;
    document.addEventListener('scroll', function () {
      if (!on) { on = true; document.body.classList.add('pf2-scrolling'); }
      clearTimeout(t); t = setTimeout(function () { on = false; document.body.classList.remove('pf2-scrolling'); }, 160);
    }, { passive: true, capture: true });
  })();

  window.pf2EnhancePublic = function (root, pub) { try { enhance(root, pub); } catch (e) { console.error('profile-futuro', e); } };

  function hook() {
    if (typeof window.buildProfilePage !== 'function' || window.buildProfilePage._pf2) return false;
    var orig = window.buildProfilePage;
    var w = function () { var r = orig.apply(this, arguments); try { enhance(); } catch (e) { console.error('profile-futuro', e); } return r; };
    w._pf2 = true; window.buildProfilePage = w; return true;
  }
  function init() {
    var tries = 0, iv = setInterval(function () {
      tries++;
      var done = hook();
      if (done && document.body.classList.contains('page-profile-active')) enhance();
      if ((window.buildProfilePage && window.buildProfilePage._pf2) || tries > 60) clearInterval(iv);
    }, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
