/* upgrade.js v2 — Rgdbet PRO: ecran de upgrade construit din datele contului.
   Toate cifrele (profit, ROI, drawdown, simulare Monte Carlo, EV/Kelly, utilizare limită) sunt calculate local
   din biletele utilizatorului; nu se folosesc date inventate: fără bilete decise, secțiunile arată „date insuficiente”.
   Plata reală: Android.purchasePremium() (Google Play Billing). Prețurile afișate sunt de prezentare. */
(function () {
  'use strict';
  var PRICE_NOW = 5, FREE_LIMIT = 7, MIN_BETS = 5;
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var el = null, lastFocus = null, uid = 0;

  /* ───────── utilitare ───────── */
  function en() { try { return /^en/i.test((window.I18N && I18N.locale && I18N.locale()) || ''); } catch (e) { return false; } }
  function t(ro, e) { return en() ? e : ro; }
  function loc() { try { return (window.I18N && I18N.locale && I18N.locale()) || 'ro-RO'; } catch (e) { return 'ro-RO'; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(v) { v = parseFloat(v); return isFinite(v) ? v : 0; }
  function fmt(v, d) { return Math.abs(v).toLocaleString(loc(), { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function sgn(v, d) { var r = Math.round(Math.abs(v) * Math.pow(10, d)) / Math.pow(10, d); return (r === 0 ? '' : v > 0 ? '+' : '−') + fmt(v, d); }
  function cls(v) { return v > 0 ? 'pos' : v < 0 ? 'neg' : ''; }
  function css() {
    if (document.getElementById('rg-up-css')) return;
    var l = document.createElement('link'); l.id = 'rg-up-css'; l.rel = 'stylesheet'; l.href = 'upgrade.css?v=12';
  }

  /* ───────── plata ───────── */
  window.rgStartPurchase = function () {
    if (window.Android && typeof window.Android.purchasePremium === 'function') { window.Android.purchasePremium(); return; }
    closeModal();
    if (typeof navigateTo === 'function') {
      navigateTo('profile', null);
      setTimeout(function () { var p = document.getElementById('premium-plans-section'); if (p) p.scrollIntoView({ behavior: 'smooth' }); }, 500);
    }
  };

  /* ───────── date cont ───────── */
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var x = Math.imul(seed ^ seed >>> 15, 1 | seed);
      x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
      return ((x ^ x >>> 14) >>> 0) / 4294967296;
    };
  }
  function isSettled(b) { return b.status === 'win' || b.status === 'loss' || b.status === 'cashout'; }
  function pnlOf(b) {
    if (typeof window.rgPnl === 'function') return num(window.rgPnl(b));
    var st = num(b.stake), o = num(b.odds);
    if (b.status === 'win') return st * o - st;
    if (b.status === 'loss') return -st;
    return num(b.cashoutAmount) - st;
  }
  function demoBets() {
    var r = rng(20260), out = [], sports = ['football', 'football', 'tennis', 'basketball'], d = new Date();
    for (var i = 0; i < 28; i++) {
      var odds = +(1.45 + r() * 1.5).toFixed(2), win = r() < 0.52, dt = new Date(d.getTime() - (28 - i) * 864e5);
      out.push({ id: i + 1, status: win ? 'win' : 'loss', stake: 20 + Math.round(r() * 3) * 5, odds: odds, sport: sports[Math.floor(r() * 4)], date: dt.toISOString().slice(0, 10) });
    }
    return out;
  }

  /* utilizare pe ultimele 6 luni (din biletele reale; luna curentă include și cele șterse) */
  function monthHistory(D) {
    var out = [], now = new Date(), i, m, k;
    for (i = 5; i >= 0; i--) {
      m = new Date(now.getFullYear(), now.getMonth() - i, 1);
      k = m.getFullYear() + '-' + ('0' + (m.getMonth() + 1)).slice(-2);
      out.push({ k: k, n: 0, label: m.toLocaleDateString(loc(), { month: 'short' }).replace('.', '') });
    }
    D.bets.forEach(function (b) { var ym = window.rgLunaAdaugarii(b); out.forEach(function (o) { if (o.k === ym) o.n++; }); });
    out[5].n = Math.max(out[5].n, D.monthN);
    return out;
  }
  /* cumulat zilnic în luna curentă */
  function dailyUsage(D) {
    var days = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate(), today = new Date().getDate(), arr = [], i, c = 0;
    var per = {}; D.bets.forEach(function (b) {
      if (window.rgLunaAdaugarii(b) !== D.ym) return;
      var t = Number(b.id), d = t > 1e12 ? new Date(t).getDate() : parseInt(String(b.date || '').slice(8, 10), 10);
      if (d >= 1 && d <= 31) per[d] = (per[d] || 0) + 1;
    });
    for (i = 1; i <= days; i++) { c += per[i] || 0; arr.push(i <= today ? c : null); }
    var gap = D.monthN - c; if (gap > 0) for (i = today - 1; i < today; i++) arr[i] = (arr[i] || 0) + gap;   // bilete șterse / din alte dispozitive
    return { days: days, today: today, v: arr };
  }
  function usageSvg(D) {
    var W = 320, H = 150, L = 22, R = 8, T = 10, B = 22, mx = Math.max(FREE_LIMIT + 1, Math.max.apply(null, D.hist.map(function (h) { return h.n; })) + 1);
    var bw = (W - L - R) / 6, Y = function (v) { return T + (1 - v / mx) * (H - T - B); }, id = 'u' + (++uid);
    var g = '<defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ff6ff"/><stop offset="1" stop-color="#1a8f9a"/></linearGradient>' +
      '<linearGradient id="' + id + 'r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8aa0"/><stop offset="1" stop-color="#c02a4a"/></linearGradient>' +
      '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7dffc6"/><stop offset="1" stop-color="#14935f"/></linearGradient></defs>';
    var grid = [0, 1, 2, 3, 4].map(function (f) { var v = Math.round(mx * f / 4), y = Y(v).toFixed(1); return '<line class="ax" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/><text class="al" x="' + (L - 4) + '" y="' + (+y + 3) + '" text-anchor="end">' + v + '</text>'; }).join('');
    var bars = D.hist.map(function (h, i) {
      var x = L + i * bw + bw * .2, w = bw * .6, y = Y(h.n), hh = Math.max(1, H - B - y), over = h.n >= FREE_LIMIT, cur = i === 5;
      return '<rect class="bar' + (cur ? ' cur' : '') + '" style="--d:' + i * 70 + 'ms" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + hh.toFixed(1) + '" rx="3" fill="url(#' + id + (over ? 'r' : cur ? 'a' : 'g') + ')"/>' +
        '<text class="bv" x="' + (x + w / 2).toFixed(1) + '" y="' + (y - 3).toFixed(1) + '" text-anchor="middle">' + h.n + '</text>' +
        '<text class="al" x="' + (x + w / 2).toFixed(1) + '" y="' + (H - 7) + '" text-anchor="middle">' + esc(h.label) + '</text>';
    }).join('');
    var ly = Y(FREE_LIMIT).toFixed(1);
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + t('Utilizare pe ultimele 6 luni', 'Usage over the last 6 months') + '">' + g + grid + bars +
      '<line class="lim" x1="' + L + '" x2="' + (W - R) + '" y1="' + ly + '" y2="' + ly + '"/><text class="lt" x="' + (W - R) + '" y="' + (+ly - 4) + '" text-anchor="end">' + t('LIMITĂ FREE ', 'FREE LIMIT ') + FREE_LIMIT + '</text></svg>';
  }
  function dailySvg(D) {
    var W = 320, H = 96, L = 6, R = 6, T = 8, B = 14, dd = D.daily, mx = Math.max(FREE_LIMIT + 1, D.monthN + 1), id = 'd' + (++uid);
    var X = function (i) { return L + i / (dd.days - 1) * (W - L - R); }, Y = function (v) { return T + (1 - v / mx) * (H - T - B); };
    var pts = [], i; for (i = 0; i < dd.today; i++) pts.push([X(i), Y(dd.v[i] || 0)]);
    var line = pts.map(function (q, k) { return (k ? 'L' : 'M') + q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ');
    var area = line + ' L' + pts[pts.length - 1][0].toFixed(1) + ',' + (H - B) + ' L' + pts[0][0].toFixed(1) + ',' + (H - B) + ' Z', last = pts[pts.length - 1];
    var col = D.monthN >= FREE_LIMIT ? '#ff5c7a' : D.monthN >= 5 ? '#ffc857' : '#36e6f2', ly = Y(FREE_LIMIT).toFixed(1);
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + t('Bilete cumulate în luna aceasta', 'Cumulative tickets this month') + '"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + col + '" stop-opacity=".45"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></linearGradient></defs>' +
      '<line class="lim" x1="' + L + '" x2="' + (W - R) + '" y1="' + ly + '" y2="' + ly + '"/>' +
      '<path d="' + area + '" fill="url(#' + id + ')"/><path class="ln dr" d="' + line + '" stroke="' + col + '" pathLength="1"/>' +
      '<circle class="pulse" cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="3.6" fill="#fff" stroke="' + col + '" stroke-width="2"/>' +
      '<text class="al" x="' + L + '" y="' + (H - 2) + '">1</text><text class="al" x="' + (W - R) + '" y="' + (H - 2) + '" text-anchor="end">' + dd.days + '</text></svg>';
  }

  function load() {
    var D = { bets: [], ports: [], sess: null, user: null };
    try { D.bets = JSON.parse(localStorage.getItem('rgb_bets') || '[]'); if (!Array.isArray(D.bets)) D.bets = []; } catch (e) {}
    try { D.ports = JSON.parse(localStorage.getItem('rgb_portfolios') || '[]'); if (!Array.isArray(D.ports)) D.ports = []; } catch (e) {}
    try { D.sess = typeof authGetSession === 'function' ? authGetSession() : null; } catch (e) {}
    try {
      var us = typeof authGetUsers === 'function' ? authGetUsers() : {};
      if (D.sess) D.user = us[(D.sess.username || '').toLowerCase()] || null;
    } catch (e) {}
    D.xp = parseInt(localStorage.getItem('rgb_xp'), 10) || 0;
    D.lvl = typeof getUserLevelData === 'function' ? getUserLevelData(D.xp) : { level: 1, progressPct: 0, progressXP: 0, requiredXP: 0, isMax: false };
    D.capital = D.ports.length ? D.ports.reduce(function (a, p) { return a + Math.max(0, num(p.budget)); }, 0) : 1000;   /* 0 după „Retrage profitul” e o valoare reală; 1000 doar când nu există portofolii */
    D.ym = window.rgZiuaLocala().slice(0, 7);
    D.monthN = D.bets.filter(function (b) { return window.rgLunaAdaugarii(b) === D.ym; }).length + (typeof window.rgDeletedInMonth === 'function' ? window.rgDeletedInMonth(D.ym) : 0);   // biletele șterse contează la limită
    try { var srv = typeof window.rgServerTicketsUsed === 'function' ? window.rgServerTicketsUsed() : 0; if (srv > D.monthN) D.monthN = srv; D.server = srv; } catch (e) {}
    D.pro = typeof window.isPremium === 'function' && window.isPremium();
    D.online = navigator.onLine !== false;
    D.hist = monthHistory(D);
    D.daily = dailyUsage(D);
    D.settledN = D.bets.filter(isSettled).length;
    D.pending = D.bets.filter(function (b) { return b.status === 'pending'; }).length;
    D.few = D.settledN < MIN_BETS;          /* prea puține bilete pentru modele statistice; nu se inventează nimic */
    D.demo = false;
    D.src = D.bets;
    /* retragerile de profit făcute în aplicație scad din bancă */
    D.withdrawn = 0;
    try {
      var pl = D.ports.length ? D.ports : [null];
      pl.forEach(function (pp) {
        var mine = D.bets.filter(function (b) { return !pp || (b.portfolioId || 'default') === pp.id || (!b.portfolioId && pp.id === 'default'); });
        if (typeof window.rgRetragere === 'function') D.withdrawn += num(window.rgRetragere(pp, mine).suma);
      });
    } catch (e) {}
    return D;
  }

  function stats(all, cap) {
    var st = all.filter(isSettled).sort(function (a, b) { return a.id - b.id; });
    var S = { n: st.length, eq: [0], pk: [0], profit: 0, maxDD: 0, staked: 0, wins: 0, sumOdds: 0, sumWinOdds: 0, bestW: 0, bestL: 0, stakes: [] };
    var cum = 0, peak = 0, cw = 0, cl = 0;
    var sp = {}, bands = [{ lo: 0, hi: 1.5 }, { lo: 1.5, hi: 2 }, { lo: 2, hi: 3 }, { lo: 3, hi: 1e9 }].map(function (b) { b.n = 0; b.w = 0; b.p = 0; b.s = 0; return b; });
    var wd = [0, 0, 0, 0, 0, 0, 0], wdN = [0, 0, 0, 0, 0, 0, 0];
    st.forEach(function (b) {
      var p = pnlOf(b), stake = num(b.stake), o = num(b.odds);
      cum += p; S.eq.push(cum); if (cum > peak) peak = cum; S.pk.push(peak);
      if (cum - peak < S.maxDD) S.maxDD = cum - peak;
      S.staked += stake; S.sumOdds += o; S.stakes.push(stake);
      if (p > 0) { S.wins++; S.sumWinOdds += (stake > 0 ? 1 + p / stake : o);   /* la cashout contează cota efectivă, nu cea a biletului */ cw++; cl = 0; if (cw > S.bestW) S.bestW = cw; }
      else if (p < 0) { cl++; cw = 0; if (cl > S.bestL) S.bestL = cl; } else { cw = 0; cl = 0; }
      var k = b.sport || 'other'; sp[k] = sp[k] || { n: 0, p: 0, s: 0 }; sp[k].n++; sp[k].p += p; sp[k].s += stake;
      for (var i = 0; i < bands.length; i++) if (o >= bands[i].lo && o < bands[i].hi) { bands[i].n++; bands[i].p += p; bands[i].s += stake; if (p > 0) bands[i].w++; break; }
      if (b.date) { var dd = new Date(b.date + 'T12:00:00').getDay(); if (!isNaN(dd)) { wd[dd] += p; wdN[dd]++; } }
    });
    S.profit = cum;
    S.roi = cap > 0 ? cum / cap * 100 : 0;
    S.yld = S.staked > 0 ? cum / S.staked * 100 : 0;
    S.wr = S.n ? S.wins / S.n : 0;
    S.avgOdds = S.n ? S.sumOdds / S.n : 0;
    S.avgStake = S.n ? S.staked / S.n : 0;
    S.winOdds = S.wins ? S.sumWinOdds / S.wins : S.avgOdds;
    var mean = S.avgStake, v = 0; S.stakes.forEach(function (x) { v += (x - mean) * (x - mean); });
    S.stakeCV = S.n > 1 && mean > 0 ? Math.sqrt(v / S.n) / mean : 0;
    S.sports = Object.keys(sp).map(function (k) { return { k: k, n: sp[k].n, p: sp[k].p, roi: sp[k].s ? sp[k].p / sp[k].s * 100 : 0 }; }).sort(function (a, b) { return b.roi - a.roi; });
    S.bands = bands; S.wd = wd; S.wdN = wdN;
    return S;
  }

  /* Monte Carlo pe parametrii contului (determinist) */
  function simulate(S, bank) {
    var N = 40, P = 300, p = (S.wins + 1) / (S.n + 2), stake = S.avgStake || 20, wo = Math.max(0.01, S.winOdds - 1);
    var r = rng(Math.round(S.profit * 100) + S.n * 7919 + 13);
    var bal = new Float64Array(P), cols = [], below = 0, above = 0, i, k;
    for (i = 0; i < P; i++) bal[i] = bank;
    function pct(arr, q) { return arr[Math.min(arr.length - 1, Math.floor(q * (arr.length - 1)))]; }
    var out = { p10: [bank], p50: [bank], p90: [bank], N: N, P: P, bank: bank };
    for (k = 1; k <= N; k++) {
      for (i = 0; i < P; i++) { var s = Math.min(stake, bal[i]); bal[i] += r() < p ? s * wo : -s; }
      var sorted = Array.prototype.slice.call(bal).sort(function (a, b) { return a - b; });
      out.p10.push(pct(sorted, .1)); out.p50.push(pct(sorted, .5)); out.p90.push(pct(sorted, .9));
    }
    for (i = 0; i < P; i++) { if (bal[i] < bank * .5) below++; if (bal[i] > bank) above++; }
    out.below = below / P; out.above = above / P;
    return out;
  }

  function weekly(src) {
    var from = Date.now() - 7 * 864e5, n = 0, w = 0, pr = 0;
    src.forEach(function (b) {
      if (!isSettled(b)) return;
      var d = b.date ? new Date(b.date + 'T12:00:00').getTime() : b.id;
      if (d >= from) { n++; var p = pnlOf(b); pr += p; if (p > 0) w++; }
    });
    return { n: n, wr: n ? Math.round(w / n * 100) : 0, p: pr };
  }

  /* ───────── SVG ───────── */
  function equitySvg(S) {
    var W = 320, H = 130, L = 6, R = 6, T = 8, B = 10, n = S.eq.length;
    var lo = Math.min.apply(null, S.eq.concat([0])), hi = Math.max.apply(null, S.pk.concat([0]));
    if (hi === lo) { hi += 1; lo -= 1; }
    var X = function (i) { return L + (n > 1 ? i / (n - 1) : 0) * (W - L - R); };
    var Y = function (v) { return T + (hi - v) / (hi - lo) * (H - T - B); };
    var id = 'q' + (++uid), zy = Y(0), pts = S.eq.map(function (v, i) { return X(i).toFixed(1) + ',' + Y(v).toFixed(1); });
    var line = 'M' + pts.join(' L'), area = line + ' L' + X(n - 1).toFixed(1) + ',' + zy.toFixed(1) + ' L' + X(0).toFixed(1) + ',' + zy.toFixed(1) + ' Z';
    var peakPts = S.pk.map(function (v, i) { return X(i).toFixed(1) + ',' + Y(v).toFixed(1); });
    var ddArea = 'M' + peakPts.join(' L') + ' L' + pts.slice().reverse().join(' L') + ' Z';
    var w = Math.min(10, Math.max(2, Math.round(n / 4))), sma = [];
    for (var i = 0; i < n; i++) { var a = Math.max(0, i - w + 1), s = 0; for (var j = a; j <= i; j++) s += S.eq[j]; sma.push(X(i).toFixed(1) + ',' + Y(s / (i - a + 1)).toFixed(1)); }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + t('Curba profitului cumulat', 'Cumulative profit curve') + '">' +
      '<defs><linearGradient id="' + id + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#36e6f2" stop-opacity=".35"/><stop offset="1" stop-color="#36e6f2" stop-opacity="0"/></linearGradient>' +
      '<clipPath id="' + id + 'c"><rect x="0" y="0" width="' + W + '" height="' + zy.toFixed(1) + '"/></clipPath></defs>' +
      [0, .25, .5, .75, 1].map(function (f) { var y = (T + f * (H - T - B)).toFixed(1); return '<line class="ax" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/>'; }).join('') +
      '<path d="' + area + '" fill="url(#' + id + 'g)" clip-path="url(#' + id + 'c)"/>' +
      '<g class="pl"><path d="' + ddArea + '" fill="rgba(255,92,122,.22)"/><polyline points="' + peakPts.join(' ') + '" fill="none" stroke="rgba(255,200,87,.7)" stroke-width="1" stroke-dasharray="3 3"/>' +
      '<polyline points="' + sma.join(' ') + '" fill="none" stroke="#2dffa6" stroke-width="1.5"/></g>' +
      '<line class="zero" x1="' + L + '" x2="' + (W - R) + '" y1="' + zy.toFixed(1) + '" y2="' + zy.toFixed(1) + '"/>' +
      '<path class="ln" d="' + line + '"/>' +
      '<circle cx="' + X(n - 1).toFixed(1) + '" cy="' + Y(S.eq[n - 1]).toFixed(1) + '" r="3.5" fill="#fff" stroke="#36e6f2" stroke-width="2"/></svg>';
  }

  function fanSvg(M) {
    var W = 320, H = 130, L = 6, R = 6, T = 8, B = 8, N = M.N;
    var lo = Math.min.apply(null, M.p10), hi = Math.max.apply(null, M.p90);
    if (hi === lo) { hi += 1; lo -= 1; }
    var X = function (i) { return L + i / N * (W - L - R); }, Y = function (v) { return T + (hi - v) / (hi - lo) * (H - T - B); };
    var up = M.p90.map(function (v, i) { return X(i).toFixed(1) + ',' + Y(v).toFixed(1); });
    var dn = M.p10.map(function (v, i) { return X(i).toFixed(1) + ',' + Y(v).toFixed(1); }).reverse();
    var md = M.p50.map(function (v, i) { return X(i).toFixed(1) + ',' + Y(v).toFixed(1); });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + t('Proiecție Monte Carlo', 'Monte Carlo projection') + '">' +
      [0, .25, .5, .75, 1].map(function (f) { var y = (T + f * (H - T - B)).toFixed(1); return '<line class="ax" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/>'; }).join('') +
      '<polygon points="' + up.concat(dn).join(' ') + '" fill="rgba(54,230,242,.16)"/>' +
      '<line class="zero" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(M.bank).toFixed(1) + '" y2="' + Y(M.bank).toFixed(1) + '"/>' +
      '<polyline points="' + md.join(' ') + '" fill="none" stroke="#36e6f2" stroke-width="2" stroke-linejoin="round"/></svg>';
  }

  function ringSvg(used) {
    var r = 40, c = 2 * Math.PI * r, ratio = Math.min(1, used / FREE_LIMIT);
    var col = used >= FREE_LIMIT ? '#ff5c7a' : used >= 5 ? '#ffc857' : '#36e6f2';
    return '<svg viewBox="0 0 100 100"><circle class="tr" cx="50" cy="50" r="' + r + '"/>' +
      '<circle class="pg" id="rg-pg" cx="50" cy="50" r="' + r + '" stroke="' + col + '" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (reduce ? (c * (1 - ratio)).toFixed(1) : c.toFixed(1)) + '" data-off="' + (c * (1 - ratio)).toFixed(1) + '"/>' +
      '<text class="on-free" x="50" y="56" text-anchor="middle" font-size="26">' + used + '/' + FREE_LIMIT + '</text>' +
      '<text class="on-pro" x="50" y="60" text-anchor="middle" font-size="38">∞</text></svg>';
  }

  /* ───────── secțiuni ───────── */
  var SPORT = { football: ['Fotbal', 'Football'], tennis: ['Tenis', 'Tennis'], basketball: ['Baschet', 'Basketball'], other: ['Altele', 'Other'] };
  function sportName(k) { var s = SPORT[k] || SPORT.other; return en() ? s[1] : s[0]; }
  function lk(vHtml) { return '<span class="lk"><span class="m">••••</span><span class="v">' + vHtml + '</span></span>'; }
  var DAYS_RO = ['Duminică', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă'], DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function kpi(label, val, d, sign, unit) {
    return '<div class="rg-k"><span class="rg-kl">' + label + '</span><b class="rg-kv ' + (sign ? cls(val) : '') + '" data-c="' + val + '" data-d="' + d + '" data-s="' + (sign ? 1 : 0) + '" data-u="' + esc(unit || '') + '">' +
      (sign ? sgn(val, d) : fmt(val, d)) + (unit ? '<small>' + esc(unit) + '</small>' : '') + '</b></div>';
  }

  /* ───────── secțiuni premium noi ───────── */
  function heatmap(src, cur) {
    /* 12 săptămâni calendaristice (Lu–Du), cercuri colorate după profitul zilei */
    var WEEKS = 12, map = {}, i, w, r;
    src.forEach(function (b) { if (!isSettled(b) || !b.date) return; map[b.date] = (map[b.date] || 0) + pnlOf(b); });
    var today = new Date(); today.setHours(12, 0, 0, 0);
    var tKey = window.rgZiuaLocala(today);
    var dow = (today.getDay() + 6) % 7;                       /* 0 = luni */
    var start = new Date(today.getTime() - (dow + (WEEKS - 1) * 7) * 864e5);
    var max = 1, active = 0, total = 0, best = null, run = 0, bestRun = 0, vals = [];
    for (i = 0; i < WEEKS * 7; i++) {
      var d = new Date(start.getTime() + i * 864e5), k = window.rgZiuaLocala(d), fut = d.getTime() > today.getTime() + 36e5;
      var v = fut ? null : map[k];
      if (v != null) { active++; total += v; if (Math.abs(v) > max) max = Math.abs(v); if (!best || v > best.v) best = { v: v, k: k }; }
      if (v != null && v > 0) { run++; if (run > bestRun) bestRun = run; } else if (!fut) run = 0;
      vals.push({ k: k, v: v, fut: fut, d: d });
    }
    /* hartă izometrică 3D: o coloană pe zi, înălțimea = profitul/pierderea zilei, cu lumină pe trei fețe și umbră */
    var A = 8.6, Bq = 4.3, OX = 138.5, OY = 62, HMAX = 46, uidh = 'h' + (++uid), parts = [], w2, d2;
    function dia(cx, cy, dx) { return (cx).toFixed(1) + ',' + (cy - Bq).toFixed(1) + ' ' + (cx + A).toFixed(1) + ',' + cy.toFixed(1) + ' ' + cx.toFixed(1) + ',' + (cy + Bq).toFixed(1) + ' ' + (cx - A).toFixed(1) + ',' + cy.toFixed(1); }
    var order = []; for (w2 = 0; w2 < WEEKS; w2++) for (d2 = 0; d2 < 7; d2++) order.push([w2, d2]);
    order.sort(function (a, b) { return (a[0] + a[1]) - (b[0] + b[1]) || a[0] - b[0]; });
    var floor = [[OX, OY - Bq], [OX + WEEKS * A, OY + (WEEKS - 1) * Bq], [OX + (WEEKS - 7) * A, OY + (WEEKS + 6) * Bq], [OX - 7 * A, OY + 6 * Bq]].map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ');
    order.forEach(function (o) {
      var c = vals[o[0] * 7 + o[1]], cx = OX + (o[0] - o[1]) * A, cy = OY + (o[0] + o[1]) * Bq, tdy = c.k === tKey;
      if (c.fut) { parts.push('<polygon class="hf" points="' + dia(cx, cy) + '"/>'); return; }
      if (c.v == null) { parts.push('<polygon class="he' + (tdy ? ' ht' : '') + '" points="' + dia(cx, cy) + '"/>'); return; }
      var h = Math.max(3, Math.abs(c.v) / max * HMAX), up = c.v >= 0, ty = cy - h, a = (0.55 + Math.min(1, Math.abs(c.v) / max) * 0.45).toFixed(2);
      var cT = up ? '#5bffc0' : '#ff8aa0', cL = up ? '#14a870' : '#b52a47', cR = up ? '#0c6e49' : '#7a1a30';
      parts.push('<g class="hb" style="--d:' + ((o[0] + o[1]) * 28) + 'ms;opacity:' + a + '" data-k="' + c.k + '" data-v="' + Math.round(c.v) + '">' +
        '<polygon points="' + (cx - A) + ',' + cy + ' ' + cx + ',' + (cy + Bq) + ' ' + cx + ',' + (ty + Bq).toFixed(1) + ' ' + (cx - A) + ',' + ty.toFixed(1) + '" fill="' + cL + '"/>' +
        '<polygon points="' + cx + ',' + (cy + Bq) + ' ' + (cx + A) + ',' + cy + ' ' + (cx + A) + ',' + ty.toFixed(1) + ' ' + cx + ',' + (ty + Bq).toFixed(1) + '" fill="' + cR + '"/>' +
        '<polygon points="' + dia(cx, ty) + '" fill="' + cT + '"' + (tdy ? ' stroke="#fff" stroke-width="1.2"' : '') + '/></g>');
    });
    var hmSvg = '<svg viewBox="0 0 320 ' + (OY + (WEEKS + 7) * Bq + 10) + '" role="img" aria-label="' + t('Hartă izometrică a profitului zilnic', 'Isometric map of daily profit') + '">' +
      '<defs><linearGradient id="' + uidh + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f2a36"/><stop offset="1" stop-color="#06131a"/></linearGradient></defs>' +
      '<polygon class="hfl" points="' + floor + '" fill="url(#' + uidh + ')"/>' + parts.join('') + '</svg>';
    var html = '<div class="rg-hm3"><div class="hm-tip"></div>' + hmSvg + '<div class="hm-ax"><span>← ' + t('mai vechi', 'older') + '</span><span>' + t('azi', 'today') + ' →</span></div></div>' +
      '<div class="rg-hs">' +
        '<div><span>' + t('NET PERIOADĂ', 'PERIOD NET') + '</span><b class="' + cls(total) + '">' + sgn(total, 0) + '<small>' + esc(cur) + '</small></b></div>' +
        '<div><span>' + t('CEA MAI BUNĂ ZI', 'BEST DAY') + '</span><b class="' + (best ? cls(best.v) : '') + '">' + (best ? sgn(best.v, 0) : '—') + '</b></div>' +
        '<div><span>' + t('SERIE ZILE +', 'PROFIT-DAY STREAK') + '</span><b>' + bestRun + '</b></div>' +
      '</div>' +
      '<div class="lg"><span><i class="lg-o p"></i>' + t('profit', 'profit') + '</span><span><i class="lg-o l"></i>' + t('pierdere', 'loss') + '</span><span><i class="lg-o e"></i>' + t('fără bilete', 'no tickets') + '</span><span>' + active + ' ' + t('zile active', 'active days') + '</span></div>';
    return { html: html, active: active };
  }

  function featureTiles() {
    var F = [
      ['fa-infinity', t('Bilete nelimitate', 'Unlimited tickets'), t('fără plafonul de ' + FREE_LIMIT + '/lună', 'no ' + FREE_LIMIT + '/month cap')],
      ['fa-chart-line', t('Curbă avansată', 'Advanced curve'), t('vârf, drawdown, medie mobilă', 'peak, drawdown, moving average')],
      ['fa-flask', t('Laborator complet', 'Full Lab'), t('EV, Kelly, randament pe cote', 'EV, Kelly, return by odds')],
      ['fa-dice-d20', t('Simulator Monte Carlo', 'Monte Carlo simulator'), t('scenarii din rata ta de câștig', 'scenarios from your win rate')],
      ['fa-crosshairs', t('Insight-uri personale', 'Personal insights'), t('sport, cote, disciplină, serii', 'sport, odds, discipline, streaks')],
      ['fa-calendar-week', t('Rezumat săptămânal', 'Weekly summary'), t('ultimele 7 zile, pe scurt', 'the last 7 days at a glance')],
      ['fa-medal', t('Badge Pro în Social', 'Pro badge in Social'), t('vizibilă lângă numele tău', 'shown next to your name')],
      ['fa-file-export', t('Export curat', 'Clean export'), t('bilete gata de partajat', 'tickets ready to share')]
    ];
    return '<div class="rg-feat">' + F.map(function (f) {
      return '<div class="ft"><div class="fi"><i class="fa-solid ' + f[0] + '"></i></div><b>' + f[1] + '</b><small>' + f[2] + '</small></div>';
    }).join('') + '</div>';
  }

  function faqHtml() {
    var Q = [
      [t('Pot anula oricând?', 'Can I cancel anytime?'), t('Da. Din Google Play → Abonamente. Accesul Pro rămâne activ până la sfârșitul perioadei deja plătite.', 'Yes. From Google Play → Subscriptions. Pro access stays active until the end of the period already paid.')],
      [t('Ce se întâmplă cu datele mele dacă anulez?', 'What happens to my data if I cancel?'), t('Nimic nu se pierde: biletele rămân pe dispozitiv. Revii doar la limita Free de ' + FREE_LIMIT + ' bilete/lună și la analiza de bază.', 'Nothing is lost: your tickets stay on the device. You simply return to the Free limit of ' + FREE_LIMIT + ' tickets/month and the basic analysis.')],
      [t('Cifrele sunt o garanție de câștig?', 'Are the figures a guarantee of winnings?'), t('Nu. Toate calculele (EV, Kelly, Monte Carlo) pornesc din istoricul tău și sunt orientative, nu previziuni.', 'No. All calculations (EV, Kelly, Monte Carlo) come from your history and are indicative, not forecasts.')],
      [t('Cum se face plata?', 'How is payment handled?'), t('Prin Google Play Billing. Aplicația nu vede și nu stochează datele cardului tău.', 'Through Google Play Billing. The app never sees or stores your card details.')]
    ];
    return Q.map(function (q) { return '<details class="rg-q"><summary>' + esc(q[0]) + '</summary><p>' + esc(q[1]) + '</p></details>'; }).join('');
  }

  function trustRow() {
    return '<div class="rg-trust"><span><i class="fa-brands fa-google-play"></i>Google Play</span><span><i class="fa-solid fa-rotate-left"></i>' + t('Anulezi oricând', 'Cancel anytime') + '</span><span><i class="fa-solid fa-lock"></i>' + t('Același cont pe telefon', 'Same account on your phone') + '</span></div>';
  }

  function build(D, S, M, feature) {
    var cur = (typeof getCurrency === 'function' ? getCurrency() : 'RON');
    var name = (D.sess && D.sess.username) || t('Operator', 'Operator');
    var since = D.user && D.user.createdAt ? new Date(D.user.createdAt).toLocaleDateString(loc(), { month: 'short', year: 'numeric' }) : '—';
    var test = window.rgEntitlements && window.rgEntitlements.isTestUnlock();
    var av = D.user && D.user.avatar && /^(data:image|https?:)/.test(D.user.avatar) ? '<img src="' + esc(D.user.avatar) + '" alt="">' : esc(name.charAt(0).toUpperCase());
    var HM = heatmap(D.src, cur), wk = weekly(D.src), i = 0, left = Math.max(0, FREE_LIMIT - D.monthN);
    function s(extra) { return 'class="rg-s' + (extra ? ' ' + extra : '') + '" style="--i:' + Math.min(i++, 9) + '"'; }

    /* analiză lab */
    var p = S.wr, o = S.avgOdds, ev = (p * o - 1) * 100, kelly = o > 1 ? Math.max(0, (p * o - 1) / (o - 1)) : 0;
    var bank = Math.max(1, D.capital + S.profit - D.withdrawn);
    var bandRows = S.bands.map(function (b, k) {
      var lab = k === 0 ? '< 1.50' : k === 1 ? '1.50–1.99' : k === 2 ? '2.00–2.99' : '≥ 3.00';
      var wr = b.n ? Math.round(b.w / b.n * 100) + '%' : '—', roi = b.s ? b.p / b.s * 100 : null;
      return '<tr><td>' + lab + '</td><td>' + b.n + '</td><td>' + (k === 0 ? wr : lk(wr)) + '</td><td class="' + (roi == null ? '' : cls(roi)) + '">' + (k === 0 ? (roi == null ? '—' : sgn(roi, 1) + '%') : lk(roi == null ? '—' : sgn(roi, 1) + '%')) + '</td></tr>';
    }).join('');

    /* insight-uri */
    var best = S.sports[0], bandsOk = S.bands.filter(function (b) { return b.n >= 2 && b.s; });
    var bestBand = bandsOk.slice().sort(function (a, b) { return b.p / b.s - a.p / a.s; })[0];
    var bi = bestBand ? S.bands.indexOf(bestBand) : -1;
    var wdBest = -1; S.wd.forEach(function (v, d) { if (S.wdN[d] >= 2 && (wdBest < 0 || v > S.wd[wdBest])) wdBest = d; });
    var days = en() ? DAYS_EN : DAYS_RO;
    var fewAttr = D.few ? ' data-few="' + esc(t('Date insuficiente: ' + D.settledN + ' din ' + MIN_BETS + ' bilete decise', 'Not enough data: ' + D.settledN + ' of ' + MIN_BETS + ' settled tickets')) + '"' : '';
    function ins(ic, ttl, sub, val, locked) { if (D.few && locked) val = '—'; return '<div class="rg-ins"><div class="ic"><i class="fa-solid ' + ic + '"></i></div><div class="tx">' + ttl + '<small>' + sub + '</small></div><div class="vl">' + (locked ? lk(val) : val) + '</div></div>'; }
    var insights =
      ins('fa-trophy', t('Cel mai profitabil sport', 'Most profitable sport'), t('după ROI pe miză', 'by ROI on stake'), best ? esc(sportName(best.k)) + ' <span class="' + cls(best.roi) + '">' + sgn(best.roi, 1) + '%</span>' : '—', false) +
      ins('fa-crosshairs', t('Intervalul de cote optim', 'Best odds range'), t('unde ai cel mai bun randament', 'where your return is best'), bi >= 0 ? ['< 1.50', '1.50–1.99', '2.00–2.99', '≥ 3.00'][bi] : '—', true) +
      ins('fa-sliders', t('Disciplina mizei', 'Stake discipline'), t('variația mizei față de medie', 'stake variation vs. average'), fmt(S.stakeCV * 100, 0) + '%', true) +
      ins('fa-fire', t('Cele mai lungi serii', 'Longest streaks'), t('câștiguri / pierderi consecutive', 'consecutive wins / losses'), '<span class="pos">' + S.bestW + '</span> / <span class="neg">' + S.bestL + '</span>', true) +
      ins('fa-calendar-day', t('Cea mai bună zi a săptămânii', 'Best weekday'), t('după profit net', 'by net profit'), wdBest >= 0 ? days[wdBest] : '—', true) +
      ins('fa-shield-halved', t('Risc de scădere sub 50% din bancă', 'Risk of falling below 50% of bankroll'), t('în următoarele 40 de bilete', 'over the next 40 tickets'), fmt(M.below * 100, 1) + '%', true);

    /* sporturi */
    var maxAbs = Math.max.apply(null, S.sports.map(function (x) { return Math.abs(x.p); }).concat([1]));
    var sportRows = S.sports.length ? S.sports.map(function (x) {
      var w = Math.max(3, Math.abs(x.p) / maxAbs * 50), left = x.p >= 0 ? 50 : 50 - w;
      return '<div class="rg-sp"><span>' + esc(sportName(x.k)) + '</span><div class="tr"><i style="left:' + left.toFixed(1) + '%;width:' + w.toFixed(1) + '%;background:' + (x.p >= 0 ? '#2dffa6' : '#ff5c7a') + '"></i></div><span class="' + cls(x.p) + '">' + sgn(x.p, 0) + '</span></div>';
    }).join('') : '<div class="rg-note">—</div>';

    var changes = [];
    changes.push(D.monthN >= 5 ? t('Bilete nelimitate: ai folosit ' + D.monthN + '/' + FREE_LIMIT + ' luna aceasta.', 'Unlimited tickets: you have used ' + D.monthN + '/' + FREE_LIMIT + ' this month.')
                                : t('Bilete nelimitate, fără plafonul de ' + FREE_LIMIT + '/lună.', 'Unlimited tickets, no ' + FREE_LIMIT + '/month cap.'));
    if (S.maxDD < 0) changes.push(t('Vezi exact unde ai pierdut ' + fmt(S.maxDD, 0) + ' ' + cur + ' față de vârf, cu linia de vârf și zonele de scădere.', 'See exactly where you fell ' + fmt(S.maxDD, 0) + ' ' + cur + ' from peak, with the peak line and drawdown zones.'));
    changes.push(t('Simulator extins: scenarii pornite din rata ta de câștig (' + fmt(S.wr * 100, 0) + '%) și cota medie ' + fmt(S.avgOdds, 2) + '.', 'Extended simulator: scenarios based on your win rate (' + fmt(S.wr * 100, 0) + '%) and average odds ' + fmt(S.avgOdds, 2) + '.'));
    changes.push(t('Laborator complet: EV, Kelly și randament pe intervale de cote.', 'Full Lab: EV, Kelly and return by odds range.'));
    changes.push(t('Rezumat săptămânal: ultimele 7 zile — ' + wk.n + ' bilete, ' + sgn(wk.p, 0) + ' ' + cur + '.', 'Weekly summary: last 7 days — ' + wk.n + ' tickets, ' + sgn(wk.p, 0) + ' ' + cur + '.'));
    changes.push(t('Social: badge Pro și export curat al biletelor.', 'Social: Pro badge and clean ticket export.'));

    var cmp = [
      [t('Bilete / lună', 'Tickets / month'), String(FREE_LIMIT), t('Nelimitat', 'Unlimited')],
      [t('Curba profitului', 'Profit curve'), t('Simplă', 'Basic'), t('+ drawdown, medie', '+ drawdown, average')],
      [t('Laborator', 'Lab'), t('Limitat', 'Limited'), t('EV, Kelly, cote', 'EV, Kelly, odds')],
      [t('Simulator', 'Simulator'), t('Limitat', 'Limited'), t('Monte Carlo extins', 'Extended Monte Carlo')],
      [t('Social', 'Social'), '—', t('Badge + export', 'Badge + export')]
    ].map(function (r) { return '<div class="r"><span>' + r[0] + '</span><span class="fr">' + r[1] + '</span><span class="pro">' + r[2] + '</span></div>'; }).join('');


    var nW = 0, nL = 0, nC = 0; D.bets.forEach(function (b) { if (b.status === 'win') nW++; else if (b.status === 'loss') nL++; else if (b.status === 'cashout') nC++; });
    var tot = Math.max(1, nW + nL + nC), rec = '<div class="rg-rec"><div class="bar"><i class="w" style="width:' + (nW / tot * 100).toFixed(1) + '%"></i><i class="c" style="width:' + (nC / tot * 100).toFixed(1) + '%"></i><i class="l" style="width:' + (nL / tot * 100).toFixed(1) + '%"></i></div>' +
      '<div class="rg-ev"><div><span>' + t('TOTAL', 'TOTAL') + '</span><b>' + D.bets.length + '</b></div><div><span>' + t('CÂȘTIGATE', 'WON') + '</span><b class="pos">' + nW + '</b></div><div><span>' + t('PIERDUTE', 'LOST') + '</span><b class="neg">' + nL + '</b></div><div><span>CASHOUT</span><b>' + nC + '</b></div><div><span>' + t('ÎN AȘTEPTARE', 'PENDING') + '</span><b class="warn">' + D.pending + '</b></div></div>' +
      '<div class="rg-ev"><div><span>' + t('BANCĂ ACTUALĂ', 'CURRENT BANK') + '</span><b>' + fmt(bank, 0) + '<small>' + esc(cur) + '</small></b></div><div><span>' + t('BANCĂ INIȚIALĂ', 'STARTING BANK') + '</span><b>' + fmt(D.capital, 0) + '<small>' + esc(cur) + '</small></b></div><div><span>' + t('MIZĂ ÎN JOC', 'AT STAKE') + '</span><b>' + fmt(D.bets.filter(function (b) { return b.status === 'pending'; }).reduce(function (a, b) { return a + num(b.stake); }, 0), 0) + '<small>' + esc(cur) + '</small></b></div></div></div>';
    var tabLab = feature !== 'sim', pro = D.pro, full = !pro && D.monthN >= FREE_LIMIT, near = !pro && !full && D.monthN >= 5;
    var daysLeft = (function () { var n = new Date(); return new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate() - n.getDate(); })();
    var gate = pro ? '' : '<div ' + s('rg-gate ' + (full ? 'full' : near ? 'near' : 'ok')) + '><i class="fa-solid ' + (full ? 'fa-ban' : near ? 'fa-triangle-exclamation' : 'fa-bolt') + '"></i><div><b>' +
      (full ? t('Ai atins limita de ' + FREE_LIMIT + ' bilete', 'You hit the ' + FREE_LIMIT + '-ticket limit') : near ? t('Mai ai ' + left + (left === 1 ? ' bilet' : ' bilete') + ' luna aceasta', left + ' ticket' + (left === 1 ? '' : 's') + ' left this month') : t('Contul FREE: ' + FREE_LIMIT + ' bilete / lună', 'FREE account: ' + FREE_LIMIT + ' tickets / month')) + '</b><small>' +
      (full ? t('Nu mai poți adăuga bilete încă ' + daysLeft + ' zile. Cu Pro: bilete nelimitate, Laborator și Simulator.', 'You cannot add tickets for ' + daysLeft + ' more days. With Pro: unlimited tickets, Lab and Simulator.')
            : t('Laboratorul și Simulatorul sunt incluse doar în Pro.', 'The Lab and the Simulator are included only in Pro.')) + '</small></div></div>';
    var live = '<div class="rg-live"><span class="d ' + (D.online ? 'on' : 'off') + '"></span><b>' + (D.online ? t('CONECTAT', 'ONLINE') : t('OFFLINE', 'OFFLINE')) + '</b>' +
      '<span class="sep"></span><span>' + (D.sess ? t('cont autentificat', 'signed in') : t('cont local', 'local account')) + '</span>' +
      '<span class="sep"></span><span>' + t('sincronizat ', 'synced ') + (D.server != null && D.server >= 0 && D.sess ? '✓' : '—') + '</span></div>';
    return '' +
      '<div class="rg-scroll" id="rg-sc" role="dialog" aria-modal="true" aria-label="Rgdbet PRO">' +
      '<div class="rg-top"><div class="rg-brand">RGDBET <i>PRO</i></div><button class="rg-close" aria-label="' + t('Închide', 'Close') + '">✕</button></div>' +

      '<div ' + s('rg-card') + '><div class="rg-op"><div class="rg-av">' + av + '</div><div class="rg-who"><div class="rg-name">' + esc(name) + '</div>' +
        '<div class="rg-meta">' + t('Membru din ', 'Member since ') + esc(since) + ' · ' + D.bets.length + ' ' + t('bilete', 'tickets') + '</div></div>' +
        '<span class="rg-chip ' + (pro || test ? 't' : '') + '">' + (pro ? (test ? t('PRO · TEST', 'PRO · TEST') : t('PRO · ACTIV', 'PRO · ACTIVE')) : 'FREE') + '</span></div>' + live +
        '<div class="rg-xp"><div class="rg-xpbar"><i style="width:' + (D.lvl.progressPct || 0) + '%"></i></div>' +
        '<div class="rg-xpl"><span>' + t('NIVEL ', 'LEVEL ') + D.lvl.level + '</span><span>' + (D.lvl.isMax ? 'MAX' : (D.lvl.progressXP + ' / ' + D.lvl.requiredXP + ' XP')) + '</span></div></div></div>' +

      gate +
      '<div ' + s('rg-hero') + '><div class="rg-crest"><div class="rg-crown"><i class="fa-solid fa-crown"></i></div><div class="rg-crest-t">RGDBET <b>PRO</b></div><div class="rg-crest-s">' + t('SUITĂ ANALITICĂ ELITE', 'ELITE ANALYTICS SUITE') + '</div></div><h2>' + (D.settledN === 0 ? t('Contul tău este gata. <em>Adaugă primul bilet</em> pentru analiză', 'Your account is ready. <em>Add your first ticket</em> for analysis')
          : t('Ai ' + D.bets.length + ' bilete (' + S.n + ' decise) și <em>' + sgn(S.profit, 0) + ' ' + cur + '</em> profit net', 'You have ' + D.bets.length + ' tickets (' + S.n + ' settled) and <em>' + sgn(S.profit, 0) + ' ' + cur + '</em> net profit')) + '</h2>' +
        '<p>' + t('Pro transformă istoricul tău în indicatori, scenarii și alerte — calculate din biletele tale, nu din promisiuni.', 'Pro turns your history into metrics, scenarios and alerts — computed from your tickets, not promises.') + '</p>' +
        (D.few ? '<div class="rg-demo">' + t('Ai ' + D.settledN + ' din ' + MIN_BETS + ' bilete decise necesare pentru modelele statistice (Laborator, Simulator, insight-uri). Cifrele de mai jos sunt calculate exact din biletele tale.', 'You have ' + D.settledN + ' of the ' + MIN_BETS + ' settled tickets needed for the statistical models (Lab, Simulator, insights). Figures below are computed exactly from your tickets.'): '') + '</div>' +

      '<div ' + s('rg-seg') + ' ><button class="on" data-v="free">' + t('CONTUL TĂU · FREE', 'YOUR ACCOUNT · FREE') + '</button><button data-v="pro">' + t('CU PRO', 'WITH PRO') + '</button></div>' +

      trustRow() +
      '<div ' + s('rg-card rg-gold') + '><div class="rg-h"><span>' + t('CE DEBLOCHEZI CU PRO', 'WHAT PRO UNLOCKS') + '</span><b>8 ' + t('FUNCȚII', 'FEATURES') + '</b></div>' + featureTiles() + '</div>' +

      '<div ' + s('rg-card') + '><div class="rg-h"><span>' + t('INDICATORI CONT', 'ACCOUNT METRICS') + '</span><b>' + 'LIVE' + '</b></div><div class="rg-kpis">' +
        kpi(t('PROFIT NET', 'NET PROFIT'), S.profit, 0, true, cur) + kpi('ROI', S.roi, 1, true, '%') + kpi('YIELD', S.yld, 1, true, '%') +
        kpi(t('RATĂ CÂȘTIG', 'WIN RATE'), S.wr * 100, 0, false, '%') + kpi(t('COTĂ MEDIE', 'AVG ODDS'), S.avgOdds, 2, false) + kpi(t('MIZĂ MEDIE', 'AVG STAKE'), S.avgStake, 0, false, cur) +
        kpi('MAX DRAWDOWN', S.maxDD, 0, true, cur) + kpi(t('TOTAL MIZAT', 'TOTAL STAKED'), S.staked, 0, false, cur) + '</div></div>' +

      '<div ' + s('rg-card') + '><div class="rg-h"><span>' + t('EVIDENȚA PARIURILOR', 'BETTING RECORD') + '</span><b>' + t('DIN CONTUL TĂU', 'FROM YOUR ACCOUNT') + '</b></div>' + rec + '</div>' +

      '<div ' + s('rg-card') + '><div class="rg-h"><span>' + t('CURBA PROFITULUI', 'PROFIT CURVE') + '</span><b>' + S.n + ' ' + t('BILETE', 'TICKETS') + '</b></div><div class="rg-eqw">' + equitySvg(S) + '</div>' +
        '<div class="lg"><span><i style="background:rgb(var(--a))"></i>' + t('Profit cumulat', 'Cumulative profit') + '</span>' +
        '<span class="on-pro"><i style="background:rgb(var(--w))"></i>' + t('Medie mobilă', 'Moving average') + '</span><span class="on-pro"><i style="background:rgb(var(--g))"></i>' + t('Vârf', 'Peak') + '</span><span class="on-pro"><i style="background:rgb(var(--l))"></i>Drawdown</span></div>' +
        '<div class="rg-note on-free">' + t('Cu Pro apar linia de vârf, zonele de drawdown și media mobilă.', 'Pro adds the peak line, drawdown zones and moving average.') + '</div></div>' +

      '<div ' + s('rg-card defer') + '><div class="rg-h"><span>' + t('HARTĂ DE ACTIVITATE', 'ACTIVITY MAP') + '</span><b>' + t('12 SĂPTĂMÂNI', '12 WEEKS') + '</b></div>' +
        HM.html + '</div>' +

      '<div id="rg-s-use" ' + s('rg-card') + '><div class="rg-h"><span>' + t('UTILIZARE LUNARĂ', 'MONTHLY USAGE') + '</span><b class="' + (D.monthN >= FREE_LIMIT ? 'neg' : D.monthN >= 5 ? 'warn' : '') + '">' +
        (D.monthN >= FREE_LIMIT ? t('LIMITĂ ATINSĂ', 'LIMIT REACHED') : D.monthN >= 5 ? t('APROAPE DE LIMITĂ', 'NEAR LIMIT') : 'OK') + '</b></div>' +
        '<div class="rg-use"><div class="rg-ring">' + ringSvg(D.monthN) + '</div><div class="rg-ul">' +
        '<div><span>' + t('Bilete luna aceasta', 'Tickets this month') + '</span><b>' + D.monthN + '</b></div>' +
        '<div><span>' + t('Rămase în Free', 'Left on Free') + '</span><b class="on-free">' + left + '</b><b class="on-pro pos">∞</b></div>' +
        '<div><span>' + t('În așteptare', 'Pending') + '</span><b>' + D.bets.filter(function (b) { return b.status === 'pending'; }).length + '</b></div>' +
        '<div><span>' + t('Portofolii', 'Portfolios') + '</span><b>' + Math.max(1, D.ports.length) + '</b></div></div></div>' +
        '<div class="rg-sub">' + t('LUNA ACEASTA, ZI DE ZI', 'THIS MONTH, DAY BY DAY') + '</div><div class="rg-ch">' + dailySvg(D) + '</div>' +
        '<div class="rg-sub">' + t('ULTIMELE 6 LUNI', 'LAST 6 MONTHS') + '</div><div class="rg-ch">' + usageSvg(D) + '</div>' +
        '<div class="rg-note">' + (pro ? t('Cu Pro nu există plafon: graficul arată doar istoricul.', 'With Pro there is no cap: the chart shows history only.') : t('Contorul se resetează în ' + daysLeft + ' zile. Biletele șterse contează la limită.', 'The counter resets in ' + daysLeft + ' days. Deleted tickets still count.')) + '</div></div>' +

      '<div ' + s('rg-card defer') + '><div class="rg-h"><span>PRO INSIGHTS</span><b>' + t('DIN DATELE TALE', 'FROM YOUR DATA') + '</b></div>' + insights + '</div>' +

      '<div id="rg-s-lab" ' + s('rg-card defer') + '><div class="rg-h"><span>' + t('LABORATOR · SIMULATOR', 'LAB · SIMULATOR') + '</span><b>' + t('PE CONTUL TĂU', 'ON YOUR ACCOUNT') + '</b></div>' +
        '<div class="rg-tabs"><button class="rg-tab' + (tabLab ? ' on' : '') + '" data-tab="lab">' + t('LABORATOR', 'LAB') + '</button><button class="rg-tab' + (tabLab ? '' : ' on') + '" data-tab="sim">' + t('SIMULATOR', 'SIMULATOR') + '</button></div>' +
        '<div class="rg-pane' + (tabLab ? ' on' : '') + '" data-pane="lab"><div class="lw"><div class="lc"' + fewAttr + '>' +
          '<div class="rg-3"><div class="rg-k"><span class="rg-kl">EV / ' + t('BILET', 'TICKET') + '</span><b class="rg-kv ' + cls(ev) + '">' + sgn(ev, 1) + '<small>%</small></b></div>' +
          '<div class="rg-k"><span class="rg-kl">KELLY</span><b class="rg-kv">' + fmt(kelly * 100, 1) + '<small>%</small></b></div>' +
          '<div class="rg-k"><span class="rg-kl">¼ KELLY · ' + t('TEORETIC', 'THEORETICAL') + '</span><b class="rg-kv">' + fmt(bank * kelly / 4, 0) + '<small>' + cur + '</small></b></div></div>' +
          '<table style="margin-top:10px"><tr><th>' + t('COTE', 'ODDS') + '</th><th>' + t('BILETE', 'TICKETS') + '</th><th>' + t('CÂȘTIG', 'WIN') + '</th><th>ROI</th></tr>' + bandRows + '</table></div>' +
          '<div class="lo"><i class="fa-solid fa-lock"></i>' + t('LABORATOR PRO', 'LAB PRO') + '</div></div>' +
          '<div class="rg-note">' + t('EV = rata ta de câștig × cota medie − 1; Kelly = (p·cotă − 1)/(cotă − 1). Calcul orientativ din istoric, nu o previziune.', 'EV = your win rate × average odds − 1; Kelly = (p·odds − 1)/(odds − 1). Indicative, from history; not a forecast.') + '</div></div>' +
        '<div class="rg-pane' + (tabLab ? '' : ' on') + '" data-pane="sim"><div class="lw"><div class="lc"' + fewAttr + '>' + fanSvg(M) +
          '<div class="rg-3"><div class="rg-k"><span class="rg-kl">' + t('MEDIANĂ +40', 'MEDIAN +40') + '</span><b class="rg-kv ' + cls(M.p50[M.N] - M.bank) + '">' + sgn(M.p50[M.N] - M.bank, 0) + '</b></div>' +
          '<div class="rg-k"><span class="rg-kl">P10 – P90</span><b class="rg-kv" style="font-size:15px">' + fmt(M.p10[M.N] - M.bank, 0) + ' / ' + sgn(M.p90[M.N] - M.bank, 0) + '</b></div>' +
          '<div class="rg-k"><span class="rg-kl">' + t('SUB 50% BANCĂ', 'BELOW 50% BANK') + '</span><b class="rg-kv ' + (M.below > .1 ? 'neg' : '') + '">' + fmt(M.below * 100, 1) + '<small>%</small></b></div></div></div>' +
          '<div class="lo"><i class="fa-solid fa-lock"></i>' + t('SIMULATOR PRO', 'SIMULATOR PRO') + '</div></div>' +
          '<div class="rg-note">' + M.P + ' ' + t('de scenarii × 40 bilete, pornind de la banca ', 'scenarios × 40 tickets, starting from bankroll ') + fmt(M.bank, 0) + ' ' + cur + ', ' + t('rata ', 'win rate ') + fmt(S.wr * 100, 0) + '%, ' + t('cota câștigătoare ', 'winning odds ') + fmt(S.winOdds, 2) + '. ' +
          t('Model ilustrativ; rezultatele reale pot diferi.', 'Illustrative model; real results may differ.') + '</div></div></div>' +

      '<div ' + s('rg-card defer') + '><div class="rg-h"><span>' + t('PROFIT PE SPORT', 'PROFIT BY SPORT') + '</span><b>' + cur + '</b></div>' + sportRows + '</div>' +

      '<div ' + s('rg-card defer') + '><div class="rg-h"><span>' + t('CE SE SCHIMBĂ PENTRU TINE', 'WHAT CHANGES FOR YOU') + '</span></div><ul class="rg-ch">' + changes.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>' +

      '<div ' + s('rg-card rg-price rg-offer defer') + '><div class="rg-tilt"><i class="rg-glare" aria-hidden="true"></i>' +
        '<div class="rg-h"><span>' + t('OFERTA', 'THE OFFER') + '</span><b>RGDBET PRO</b></div>' +
        '<div class="rg-now"><span id="rg-cnt">' + PRICE_NOW + '</span> €<small>/' + t('lună', 'month') + '</small></div>' +
        '<div class="rg-unl"><div><i class="fa-solid fa-flask"></i><b>' + t('Laborator', 'Lab') + '</b><small>' + t('EV, Kelly, randament pe cote', 'EV, Kelly, return by odds') + '</small></div>' +
        '<div><i class="fa-solid fa-dice-d20"></i><b>' + t('Simulator', 'Simulator') + '</b><small>' + t('scenarii Monte Carlo', 'Monte Carlo scenarios') + '</small></div></div>' +
        '<div class="rg-perday">' + t('doar ≈ ', 'just ≈ ') + fmt(PRICE_NOW / 30, 2) + ' €/' + t('zi · mai puțin decât o cafea', 'day · less than a coffee') + '</div>' +
        '<div class="rg-legal"><span class="rg-18">18+</span><span>' + t('Instrument de analiză și simulare — nu este joc de noroc, nu primește și nu plasează pariuri. Rezultatele sunt orientative.', 'Analysis and simulation tool — not gambling; it does not accept or place bets. Results are indicative.') + '</span></div>' +
      '</div></div>' +

      '<div ' + s('rg-card rg-cmp defer') + '><div class="rg-h"><span>FREE VS PRO</span></div><div class="h"><span>' + t('FUNCȚIE', 'FEATURE') + '</span><span>FREE</span><span>PRO</span></div>' + cmp + '</div>' +

      '<div ' + s('rg-card defer') + '><div class="rg-h"><span>' + t('ÎNTREBĂRI FRECVENTE', 'FAQ') + '</span></div>' + faqHtml() + '</div>' +

      (test ? '<div class="rg-test">' + t('Mod test: funcțiile PRO sunt deja deblocate pe acest dispozitiv.', 'Test mode: PRO features are already unlocked on this device.') + '</div>' : '') +
      '<div class="rg-terms">' +
        (function () { var pr = ''; try { pr = (window.Android && Android.getPremiumPrice) ? Android.getPremiumPrice() : ''; } catch (e) {} return pr ? '<b>' + t('Preț în Google Play pentru contul tău: ', 'Price in Google Play for your account: ') + esc(pr) + t(' / lună. ', ' / month. ') + '</b>' : ''; })() +
        t('Abonament lunar de 5 €/lună. Se reînnoiește automat lunar până la anulare. Poți anula oricând din Google Play → Abonamente; accesul rămâne până la sfârșitul perioadei plătite. Prețul final și moneda sunt cele afișate de Google Play. Cifrele din această pagină sunt calculate local din biletele tale și nu reprezintă o garanție de câștig. Rgdbet este un instrument de analiză statistică și simulare, nu o platformă de jocuri de noroc și nu plasează pariuri; destinat persoanelor de 18+ ani.',
          'Monthly subscription at €5/month. Renews automatically each month until cancelled. Cancel anytime in Google Play → Subscriptions; access continues until the end of the paid period. The final price and currency are those shown by Google Play. Figures on this page are computed locally from your tickets and are not a guarantee of winnings. Rgdbet is a statistical analysis and simulation tool, not a gambling platform, and does not place bets; intended for adults aged 18+.') +
      '</div></div>' +

      '<div class="rg-bar"><div class="rg-dock' + (pro ? ' pro' : full ? ' hot' : '') + '"><i class="rg-sheen" aria-hidden="true"></i>' +
        '<div class="rg-dk-l"><span class="rg-dk-t"><i class="fa-solid fa-crown"></i>' + (pro ? t('PRO ACTIV', 'PRO ACTIVE') : 'RGDBET PRO') + '</span>' +
        '<div class="rg-dk-p"><b>' + PRICE_NOW + '</b><em>€</em><small>/' + t('lună', 'month') + '</small></div>' +
        '<span class="rg-dk-s">' + (pro ? t('reînnoire lunară · din Google Play', 'renews monthly · via Google Play') : t('Laborator + Simulator incluse · anulezi oricând', 'Lab + Simulator included · cancel anytime')) + '</span></div>' +
        (pro ? '<button class="rg-cta ok" id="rg-manage">' + t('GESTIONEAZĂ ABONAMENTUL', 'MANAGE SUBSCRIPTION') + '</button>'
             : '<button class="rg-cta' + (full ? ' hot' : '') + '" id="rg-buy">' + (full ? t('DEBLOCHEAZĂ PRO ACUM', 'UNLOCK PRO NOW') : t('ACTIVEAZĂ PRO', 'ACTIVATE PRO')) + '</button>') +
      '</div></div>';
  }

  /* ───────── animații ușoare, o singură dată ───────── */
  function animate() {
    var pg = document.getElementById('rg-pg'); if (pg) pg.style.strokeDashoffset = pg.getAttribute('data-off');
    if (reduce) { setTimeout(function () { if (el) el.classList.add('rg-done'); }, 50); return; }
    var kv = el.querySelectorAll('.rg-kv[data-c]'), c = document.getElementById('rg-cnt'), t0 = performance.now(), D = 800;
    (function f(now) {
      if (!el) return;
      var k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3);
      kv.forEach(function (n) {
        var v = parseFloat(n.getAttribute('data-c')) * e, d = +n.getAttribute('data-d'), tn = n.firstChild;
        if (tn && tn.nodeType === 3) tn.nodeValue = (n.getAttribute('data-s') === '1' ? sgn(v, d) : fmt(v, d));
      });
      if (k < 1) requestAnimationFrame(f);
    })(t0);
    setTimeout(function () { if (el) el.classList.add('rg-done'); }, 1700);
  }

  /* tilt 3D pe cardul ofertei: doar transform (GPU), 1 update / frame, dezactivat la reduced-motion */
  function tilt(root) {
    var card = root.querySelector('.rg-offer'); if (!card || reduce) return;
    var box = card.querySelector('.rg-tilt'), glare = card.querySelector('.rg-glare'), r = null, raf = 0, px = 0, py = 0, MAX = 7;
    function paint() {
      raf = 0; if (!r) return;
      var x = Math.max(0, Math.min(1, (px - r.left) / r.width)), y = Math.max(0, Math.min(1, (py - r.top) / r.height));
      box.style.transform = 'perspective(700px) rotateX(' + ((.5 - y) * MAX * 2).toFixed(2) + 'deg) rotateY(' + ((x - .5) * MAX * 2).toFixed(2) + 'deg)';
      glare.style.transform = 'translate3d(' + ((x - .5) * 100).toFixed(1) + '%,' + ((y - .5) * 100).toFixed(1) + '%,0)';
      glare.style.opacity = '1';
    }
    function move(e) { if (!r) r = card.getBoundingClientRect(); px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(paint); }
    function end() { r = null; if (raf) { cancelAnimationFrame(raf); raf = 0; } box.style.transform = ''; glare.style.opacity = ''; glare.style.transform = ''; }
    card.addEventListener('pointerenter', function () { r = card.getBoundingClientRect(); });
    card.addEventListener('pointermove', move, { passive: true });
    card.addEventListener('pointerleave', end); card.addEventListener('pointercancel', end); card.addEventListener('pointerup', end);
    var sc = document.getElementById('rg-sc'); if (sc) sc.addEventListener('scroll', function () { r = null; }, { passive: true });
  }

  /* cursor interactiv pe curba profitului: valoarea cumulată la fiecare bilet */
  function crosshair(root, S) {
    var svg = root.querySelector('.rg-eqw svg'); if (!svg || S.eq.length < 2) return;
    var box = svg.parentNode, tip = document.createElement('div'), cur = (typeof getCurrency === 'function' ? getCurrency() : 'RON');
    tip.className = 'rg-tip'; box.appendChild(tip);
    var lo = Math.min.apply(null, S.eq.concat([0])), hi = Math.max.apply(null, S.pk.concat([0])); if (hi === lo) { hi += 1; lo -= 1; }
    var ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'); ln.setAttribute('class', 'xh'); ln.style.display = 'none'; svg.appendChild(ln);
    function mv(e) {
      var r = svg.getBoundingClientRect(), f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), i = Math.round(f * (S.eq.length - 1));
      var x = 6 + i / (S.eq.length - 1) * 308;
      ln.setAttribute('x1', x); ln.setAttribute('x2', x); ln.setAttribute('y1', 4); ln.setAttribute('y2', 120); ln.style.display = '';
      tip.innerHTML = '<b>' + t('Bilet ', 'Ticket ') + i + '</b> ' + sgn(S.eq[i], 0) + ' ' + esc(cur); tip.style.display = 'block';
      tip.style.left = Math.max(4, Math.min(r.width - 120, f * r.width - 50)) + 'px';
    }
    function out() { tip.style.display = 'none'; ln.style.display = 'none'; }
    svg.addEventListener('pointermove', mv); svg.addEventListener('pointerdown', mv); svg.addEventListener('pointerleave', out); svg.addEventListener('pointerup', out);
  }

  function heatTip(root) {
    var box = root.querySelector('.rg-hm3'); if (!box) return;
    var tip = box.querySelector('.hm-tip'), cur = (typeof getCurrency === 'function' ? getCurrency() : 'RON');
    function show(e) {
      var g = e.target.closest && e.target.closest('.hb'); if (!g) { tip.style.display = 'none'; return; }
      var r = box.getBoundingClientRect(), v = +g.getAttribute('data-v');
      tip.innerHTML = '<b>' + esc(g.getAttribute('data-k')) + '</b> <span class="' + cls(v) + '">' + sgn(v, 0) + ' ' + esc(cur) + '</span>';
      tip.style.display = 'block'; tip.style.left = Math.max(4, Math.min(r.width - 150, e.clientX - r.left - 60)) + 'px';
    }
    box.addEventListener('pointermove', show); box.addEventListener('pointerdown', show); box.addEventListener('pointerleave', function () { tip.style.display = 'none'; });
  }

  /* stare live: se redesenează când se schimbă abonamentul / conexiunea / numărul de bilete */
  var curFeature = 'general';
  window.rgUpgradeRefresh = function () {
    var b = document.getElementById('upgradeBtn'); if (b) { b.classList.remove('rg-pro'); upgradeButton(); }
    if (!el) return;
    var sc = document.getElementById('rg-sc'), top = sc ? sc.scrollTop : 0, pv = el.classList.contains('pv');
    var D = load(), S = stats(D.src, D.capital), M = simulate(S, Math.max(1, D.capital + S.profit - D.withdrawn));
    el.innerHTML = build(D, S, M, curFeature);
    el.classList.add('rg-done'); el.classList.toggle('pv', pv || D.pro); if (D.pro) el.classList.add('pv');
    tilt(el); crosshair(el, S); heatTip(el); animate();
    sc = document.getElementById('rg-sc'); if (sc) sc.scrollTop = top;
  };
  window.addEventListener('online', function () { window.rgUpgradeRefresh(); });
  window.addEventListener('offline', function () { window.rgUpgradeRefresh(); });

  function closeModal() {
    if (!el) return;
    var m = el; el = null;
    document.body.classList.remove('rg-up-open');
    m.classList.remove('rg-in');
    document.removeEventListener('keydown', onKey);
    setTimeout(function () { m.remove(); }, 280);
    if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) {}
  }
  function onKey(e) { if (e.key === 'Escape') closeModal(); }

  window.openUpgradeModal = function (feature) {
    css();
    if (el) el.remove();
    lastFocus = document.activeElement; curFeature = feature || 'general';
    var D = load(), S = stats(D.src, D.capital), M = simulate(S, Math.max(1, D.capital + S.profit - D.withdrawn));
    el = document.createElement('div'); el.id = 'rg-up';
    el.innerHTML = build(D, S, M, feature);
    if (D.pro) el.classList.add('pv');
    document.body.appendChild(el);
    document.body.classList.add('rg-up-open');

    el.addEventListener('click', function (e) {
      var g = e.target;
      if (g.closest('.rg-close')) return closeModal();
      if (g.closest('#rg-buy')) return window.rgStartPurchase();
      if (g.closest('#rg-manage')) { try { window.open('https://play.google.com/store/account/subscriptions', '_blank'); } catch (e) {} return; }
      var vb = g.closest('[data-v]');
      if (vb) {
        el.querySelectorAll('[data-v]').forEach(function (x) { x.classList.toggle('on', x === vb); });
        el.classList.toggle('pv', vb.dataset.v === 'pro');
        return;
      }
      var tb = g.closest('.rg-tab');
      if (tb) {
        el.querySelectorAll('.rg-tab').forEach(function (x) { x.classList.toggle('on', x === tb); });
        el.querySelectorAll('.rg-pane').forEach(function (x) { x.classList.toggle('on', x.dataset.pane === tb.dataset.tab); });
      }
    });
    document.addEventListener('keydown', onKey);
    tilt(el); crosshair(el, S); heatTip(el);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (!el) return;
        el.classList.add('rg-in'); animate();
        var target = feature === 'tickets' ? 'rg-s-use' : (feature === 'lab' || feature === 'sim') ? 'rg-s-lab' : null;
        var node = target && document.getElementById(target), sc = document.getElementById('rg-sc');
        if (node && sc) sc.scrollTop = Math.max(0, node.offsetTop - 70);
        var cl = el.querySelector('.rg-close'); if (cl) cl.focus({ preventScroll: true });
      });
    });
  };

  /* ───────── buton (static) ───────── */
  function upgradeButton() {
    var b = document.getElementById('upgradeBtn');
    if (!b || b.classList.contains('rg-pro')) return;
    css();
    b.classList.add('rg-pro');
    b.innerHTML = '<span class="rg-bolt">⚡</span> <span data-i18n="upgrade_btn">' + t('FĂ-ȚI UPGRADE!', 'GO PRO!') + '</span><span class="rg-badge">5€</span>' +
      '<span class="rg-zaps" aria-hidden="true"><i class="z1">⚡</i><i class="z2">⚡</i><i class="z3">⚡</i><i class="z4">⚡</i><i class="z5">⚡</i></span>';
    b.setAttribute('onclick', "openUpgradeAction('general')");
  }

  /* ───────── onboarding scurt, o singură dată ───────── */
  function onboarding() {
    if (localStorage.getItem('rg_onboarded') || (localStorage.getItem('rgb_bets') || '[]').length > 2) return;
    var tries = 0, iv = setInterval(function () {
      tries++;
      if (tries > 80) return clearInterval(iv);
      if (document.documentElement.dataset.stare === 'login' || document.getElementById('rg-up')) { tries--; return; } if ((localStorage.getItem('rgb_bets') || '[]').length > 2) return clearInterval(iv);
      clearInterval(iv);
      css();
      var o = document.createElement('div'); o.id = 'rg-ob';
      o.innerHTML = '<b>' + t('PRIMUL TĂU PAS', 'YOUR FIRST STEP') + '</b><p>' +
        t('Alege un exemplu concret ca să vezi valoarea în 30 de secunde.', 'Pick a concrete example to see the value in 30 seconds.') + '</p>' +
        '<div class="rg-obrow"><button data-go="social">SOCIAL</button><button data-go="lab">LABORATOR</button><button data-go="match">SIMULATOR</button>' +
        '<button class="rg-skip" data-go="">' + t('MAI TÂRZIU', 'LATER') + '</button></div>';
      document.getElementById('page-home').prepend(o);
      requestAnimationFrame(function () { o.classList.add('rg-in'); });
      o.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        localStorage.setItem('rg_onboarded', '1');
        o.classList.remove('rg-in'); setTimeout(function () { o.remove(); }, 400);
        if (b.dataset.go && typeof navigateTo === 'function') navigateTo(b.dataset.go, null);
      });
    }, 500);
  }

  function init() { upgradeButton(); setTimeout(upgradeButton, 1500); onboarding(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
