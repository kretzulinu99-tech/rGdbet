/* profit-3d.js — graficul „PROFIT STREAM” din Acasă, randat în pseudo-3D (canvas 2D, perspectivă reală, fără librării).
   • panglică 3D a profitului (față + grosime + perdea verde/roșie până la linia zero), cu strălucire și cometă de energie
   • coloane 3D pe podea pentru fiecare pariu (verde = câștig, roșu = pierdere), medie mobilă MA5 pe plan separat
   • podea holografică cu grilă și rază de scanare, perete cu scara valorilor, umbră pe podea, raze de lumină la capăt
   • particule de praf luminos, vignetă, linii de scanare, inel pulsatoriu la ultimul punct
   • trage stânga/dreapta ca să rotești scena (cu inerție); dublu-tap = reset; atinge/mouse = valorile punctului
   • se oprește singur când nu e vizibil; calitate adaptivă; respectă „reduce motion”. */
(function () {
  'use strict';
  var GREEN = '0,255,157', RED = '255,51,102';
  /* mod economic: fără buclă continuă, particule, cometă sau scanare; se redesenează doar la intrare de date / tragere (anti-lag) */
  var reduce = true;
  var CAM = 3.0, F = 3.0, FL = -0.5, WALL = 0.75, ZF = -0.12, ZB = 0.12, ZC = 0.38;
  var st = {
    host: null, cv: null, c: null, w: 0, h: 0, dpr: 1, d: null, sig: '', geo: null,
    yaw: -0.5, yawBase: -0.5, yawVel: 0, drag: false, lastX: 0, moved: false, lastInter: -10, lastTap: 0,
    ptr: null, ptrT: 0, born: 0, grow: 0, run: false, raf: 0, vis: true, last: 0, ft: 16, q: 0.4, slow: 0,
    parts: [], acc: '0,250,255', frameNo: 0, hint: 1, scan: null
  };
  var tr = { cy: 1, sy: 0, cp: 1, sp: 0, cx: 0, cy0: 0, U: 1, kx: 1 };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function fmt(v) { return (v >= 0 ? '+' : '−') + Math.abs(v).toLocaleString(st.d ? st.d.locale : 'ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function short(v) { var a = Math.abs(v); return (v < 0 ? '−' : '') + (a >= 1000 ? (a / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(Math.round(a * 10) / 10).replace(/\.0$/, '')); }

  /* ───────── proiecție ───────── */
  function setCam() {
    var w = st.w, h = st.h, pitch = 0.5;
    tr.cy = Math.cos(st.yaw); tr.sy = Math.sin(st.yaw); tr.cp = Math.cos(pitch); tr.sp = Math.sin(pitch);
    tr.cx = w / 2; tr.cy0 = h * 0.55; tr.U = Math.min(w * 0.40, h * 0.50);
    /* panou foarte lat (calculator): scena se întinde pe orizontală; pe telefon rămâne 1 */
    tr.kx = w / h > 2.4 ? clamp(w * 0.34 / tr.U, 1, 2.6) : 1;
  }
  function pj(x, y, z) {
    var x1 = x * tr.cy + z * tr.sy, z1 = -x * tr.sy + z * tr.cy;
    var y2 = y * tr.cp + z1 * tr.sp, z2 = z1 * tr.cp - y * tr.sp;
    var s = F / (z2 + CAM);
    return [tr.cx + x1 * s * tr.U * tr.kx, tr.cy0 - y2 * s * tr.U, s, z2];
  }
  function rgba(rgb, a) { return 'rgba(' + rgb + ',' + a + ')'; }

  /* ───────── geometrie ───────── */
  function niceStep(r) {
    var p = Math.pow(10, Math.floor(Math.log(r) / Math.LN10)), f = r / p;
    return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
  }
  function build() {
    var P = st.d.points.slice();
    if (P.length < 2) P = [P[0] || { cum: 0, pnl: 0, label: '' }, P[0] || { cum: 0, pnl: 0, label: '' }];
    var n = P.length, vals = P.map(function (p) { return p.cum; });
    var vmin = Math.min.apply(null, vals.concat(0)), vmax = Math.max.apply(null, vals.concat(0));
    if (vmax - vmin < 1e-9) vmax = vmin + 1;
    var pad = (vmax - vmin) * 0.14; vmin -= pad * 0.6; vmax += pad;
    function Y(v) { return (v - vmin) / (vmax - vmin) - 0.5; }
    function X(f) { return (f / (n - 1) - 0.5) * 2; }

    var sub = clamp(Math.round(110 / (n - 1)), 1, 10), S = [], i, j;
    for (i = 0; i < n - 1; i++) {
      var p0 = vals[Math.max(0, i - 1)], p1 = vals[i], p2 = vals[i + 1], p3 = vals[Math.min(n - 1, i + 2)];
      var lo = Math.min(p1, p2), hi = Math.max(p1, p2);
      for (j = 0; j < sub; j++) {
        var t = j / sub, t2 = t * t, t3 = t2 * t;
        var v = 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
        S.push({ f: i + t, v: clamp(v, lo, hi) });
      }
    }
    S.push({ f: n - 1, v: vals[n - 1] });
    var S2 = [];
    for (i = 0; i < S.length; i++) {
      S2.push(S[i]);
      var a = S[i], b = S[i + 1];
      if (b && a.v * b.v < 0) { var tt = a.v / (a.v - b.v); S2.push({ f: a.f + (b.f - a.f) * tt, v: 0 }); }
    }
    S = S2;
    S.forEach(function (s) { s.x = X(s.f); s.y = Y(s.v); });

    var runs = [], a0 = 0, rs = 0;
    for (i = 0; i < S.length - 1; i++) {
      var sg = Math.sign(S[i].v + S[i + 1].v) || rs || 1;
      if (i === 0) { rs = sg; continue; }
      if (sg !== rs) { runs.push({ a: a0, b: i, s: rs }); a0 = i; rs = sg; }
    }
    runs.push({ a: a0, b: S.length - 1, s: rs || 1 });

    var ticks = [], step = niceStep((vmax - vmin) / 4);
    for (var tv = Math.ceil(vmin / step) * step; tv <= vmax + 1e-9; tv += step) ticks.push(Math.abs(tv) < step * 1e-6 ? 0 : tv);
    if (ticks.indexOf(0) < 0) ticks.push(0);

    var cols = [], maxAbs = 1e-9, first = Math.max(1, n - 40);
    for (i = first; i < n; i++) maxAbs = Math.max(maxAbs, Math.abs(P[i].pnl));
    var cw = Math.min(0.085, 1.7 / (n - first + 1) * 0.55);
    for (i = first; i < n; i++) cols.push({ i: i, x: X(i), h: 0.05 + 0.34 * Math.abs(P[i].pnl) / maxAbs, win: P[i].pnl >= 0, w: cw });

    var ma = [];
    if (n >= 4) for (i = 0; i < n; i++) { var s0 = Math.max(0, i - 4), sum = 0; for (j = s0; j <= i; j++) sum += vals[j]; ma.push({ x: X(i), y: Y(sum / (i - s0 + 1)) }); }

    var im = 0, il = 0;
    for (i = 1; i < n; i++) { if (vals[i] > vals[im]) im = i; if (vals[i] < vals[il]) il = i; }
    st.geo = { P: P, n: n, S: S, runs: runs, ticks: ticks, Y: Y, X: X, cols: cols, ma: ma, y0: Y(0), vmin: vmin, vmax: vmax, im: im, il: il, vals: vals };
  }

  /* ───────── desen ───────── */
  function poly(c, pts) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); }
  function pill(c, x, y, txt, rgb, font) {
    c.font = font || '700 11px Rajdhani, sans-serif';
    var tw = c.measureText(txt).width + 14, th = 18, px = clamp(x - tw / 2, 3, st.w - tw - 3), py = clamp(y - th / 2, 3, st.h - th - 3);
    c.fillStyle = 'rgba(2,8,20,.88)'; c.strokeStyle = rgba(rgb, .8); c.lineWidth = 1;
    c.beginPath();
    if (c.roundRect) c.roundRect(px, py, tw, th, 9); else c.rect(px, py, tw, th);
    c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, px + tw / 2, py + th / 2 + 0.5);
  }
  function box(c, x0, x1, y0, y1, z0, z1, rgb, al, glow) {
    var faces = [
      { n: [0, 1, 0], p: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]] },
      { n: [0, 0, -1], p: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]] },
      { n: [-1, 0, 0], p: [[x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1]] },
      { n: [1, 0, 0], p: [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]] },
      { n: [0, 0, 1], p: [[x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1]] }
    ];
    faces.forEach(function (f) {
      var nx = f.n[0], ny = f.n[1], nz = f.n[2];
      var x1r = nx * tr.cy + nz * tr.sy, z1r = -nx * tr.sy + nz * tr.cy;
      var y2r = ny * tr.cp + z1r * tr.sp, z2r = z1r * tr.cp - ny * tr.sp;
      if (z2r >= 0) return;
      var lit = clamp(0.45 + 0.55 * Math.max(0, x1r * -0.4 + y2r * 0.7 + z2r * -0.6), 0.3, 1.15);
      poly(c, f.p.map(function (q) { return pj(q[0], q[1], q[2]); }));
      c.fillStyle = rgba(rgb, clamp(al * lit, 0, 1)); c.fill();
      c.strokeStyle = rgba(rgb, 0.85 * Math.min(1, lit)); c.lineWidth = 1; c.stroke();
    });
    if (glow) { var g = pj((x0 + x1) / 2, y1, (z0 + z1) / 2); c.fillStyle = rgba(rgb, .22); c.beginPath(); c.arc(g[0], g[1], 7 * g[2], 0, 6.283); c.fill(); }
  }

  function draw(t) {
    var c = st.c, w = st.w, h = st.h, G = st.geo, acc = st.acc;
    if (!c || !w || !h || !G) return;
    c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0); c.clearRect(0, 0, w, h);
    setCam();
    var q = st.q, n = G.n, S = G.S, i, k, p, p2;
    var gp = reduce ? 1 : st.grow, m = Math.max(2, Math.ceil(gp * S.length)), tipIdx = m - 1;
    var lastRGB = G.vals[n - 1] < 0 ? RED : GREEN;

    /* fundal: aură */
    var bg = c.createRadialGradient(w / 2, h * 0.62, 0, w / 2, h * 0.62, Math.max(w, h) * 0.7);
    bg.addColorStop(0, rgba(acc, 0.10)); bg.addColorStop(1, rgba(acc, 0)); c.fillStyle = bg; c.fillRect(0, 0, w, h);

    /* perete din spate + scară valori */
    var wc = [pj(-1.05, FL, WALL), pj(1.05, FL, WALL), pj(1.05, 0.5, WALL), pj(-1.05, 0.5, WALL)];
    poly(c, wc);
    var wg = c.createLinearGradient(0, wc[3][1], 0, wc[0][1]); wg.addColorStop(0, rgba(acc, 0.00)); wg.addColorStop(1, rgba(acc, 0.09));
    c.fillStyle = wg; c.fill(); c.strokeStyle = rgba(acc, 0.18); c.lineWidth = 1; c.stroke();
    c.font = '700 10px Rajdhani, sans-serif'; c.textBaseline = 'middle';
    G.ticks.forEach(function (tv) {
      var y = G.Y(tv), a = pj(-1.05, y, WALL), b = pj(1.05, y, WALL), z0 = tv === 0;
      c.strokeStyle = rgba(z0 ? '255,255,255' : acc, z0 ? 0.45 : 0.13); c.lineWidth = z0 ? 1.2 : 1;
      c.setLineDash(z0 ? [5, 4] : []); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.setLineDash([]);
      c.fillStyle = rgba(acc, 0.8); c.textAlign = 'right';
      c.fillText(short(tv), Math.min(b[0] + 26, w - 2), b[1] - 7);
    });

    /* podea: grilă holografică + scanare */
    poly(c, [pj(-1.05, FL, -0.4), pj(1.05, FL, -0.4), pj(1.05, FL, WALL), pj(-1.05, FL, WALL)]);
    c.fillStyle = rgba(acc, 0.045); c.fill();
    c.lineWidth = 1;
    for (i = 0; i <= 14; i++) {
      var gx = -1.05 + i * (2.1 / 14), a1 = pj(gx, FL, -0.4), b1 = pj(gx, FL, WALL);
      c.strokeStyle = rgba(acc, 0.16); c.beginPath(); c.moveTo(a1[0], a1[1]); c.lineTo(b1[0], b1[1]); c.stroke();
    }
    for (i = 0; i <= 7; i++) {
      var gz = -0.4 + i * (1.15 / 7), a2 = pj(-1.05, FL, gz), b2 = pj(1.05, FL, gz);
      c.strokeStyle = rgba(acc, 0.22 - i * 0.015); c.beginPath(); c.moveTo(a2[0], a2[1]); c.lineTo(b2[0], b2[1]); c.stroke();
    }
    if (!reduce) {
      var sx = -1.05 + ((t * 0.32) % 1.3) * 2.1 - 0.0, sa = pj(sx, FL, -0.4), sb = pj(sx, FL, WALL);
      if (sx <= 1.05) {
        var sgd = c.createLinearGradient(sa[0], sa[1], sb[0], sb[1]); sgd.addColorStop(0, rgba(acc, 0.0)); sgd.addColorStop(0.5, rgba(acc, 0.75)); sgd.addColorStop(1, rgba(acc, 0));
        c.strokeStyle = sgd; c.lineWidth = 2; c.beginPath(); c.moveTo(sa[0], sa[1]); c.lineTo(sb[0], sb[1]); c.stroke();
      }
    }
    /* etichete dată pe podea */
    c.font = '700 8px Syncopate, sans-serif'; c.textAlign = 'center'; c.fillStyle = rgba(acc, 0.6);
    var nl = Math.min(5, n);
    for (i = 0; i < nl; i++) {
      var idx = Math.round(i * (n - 1) / Math.max(1, nl - 1)), lp = pj(G.X(idx), FL, -0.47);
      c.fillText(String(G.P[idx].label || '').toUpperCase().slice(0, 7), lp[0], lp[1]);
    }

    /* umbră pe podea */
    c.save(); c.lineJoin = 'round';
    c.strokeStyle = rgba(lastRGB, 0.22); c.lineWidth = 7 * (w / 360); if (q > 0.6) { c.shadowColor = rgba(lastRGB, 0.5); c.shadowBlur = 14; }
    c.beginPath();
    for (k = 0; k < m && k < S.length; k++) { p = pj(S[k].x, FL, 0.05); k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }
    c.stroke(); c.restore();

    /* coloane 3D (pariuri) */
    var cols = G.cols.slice().sort(function (a, b) { return pj(b.x, FL, ZC)[3] - pj(a.x, FL, ZC)[3]; });
    cols.forEach(function (cl) {
      var prog = ease(clamp(gp * (n - 1) - (cl.i - 1) + 1, 0, 1)); if (prog <= 0.01) return;
      var rgb = cl.win ? GREEN : RED, hh = cl.h * prog, hv = st.ptr && st.hoverI === cl.i;
      box(c, cl.x - cl.w, cl.x + cl.w, FL, FL + hh, ZC - 0.07, ZC + 0.07, rgb, hv ? 0.9 : 0.5, q > 0.6);
    });

    /* stâlpi subțiri la podea + perdea sub linie */
    c.lineWidth = 1;
    for (i = 0; i < n; i++) {
      if (G.X(i) > S[Math.min(tipIdx, S.length - 1)].x + 1e-6) break;
      var top = pj(G.X(i), G.Y(G.vals[i]), ZF), bot = pj(G.X(i), FL, ZF);
      var sg = c.createLinearGradient(0, top[1], 0, bot[1]); sg.addColorStop(0, rgba(G.vals[i] < 0 ? RED : GREEN, 0.28)); sg.addColorStop(1, rgba(acc, 0));
      c.strokeStyle = sg; c.beginPath(); c.moveTo(top[0], top[1]); c.lineTo(bot[0], bot[1]); c.stroke();
    }
    G.runs.forEach(function (r) {
      var b = Math.min(r.b, tipIdx); if (b <= r.a) return;
      var rgb = r.s < 0 ? RED : GREEN, top = [], base = [], ext = r.s < 0 ? -1e9 : 1e9, zy = 0;
      for (k = r.a; k <= b; k++) { p = pj(S[k].x, S[k].y, ZF); p2 = pj(S[k].x, G.y0, ZF); top.push(p); base.push(p2); ext = r.s < 0 ? Math.max(ext, p[1]) : Math.min(ext, p[1]); zy += p2[1]; }
      zy /= base.length;
      c.beginPath(); c.moveTo(top[0][0], top[0][1]);
      for (k = 1; k < top.length; k++) c.lineTo(top[k][0], top[k][1]);
      for (k = base.length - 1; k >= 0; k--) c.lineTo(base[k][0], base[k][1]);
      c.closePath();
      var ag = c.createLinearGradient(0, ext, 0, zy); ag.addColorStop(0, rgba(rgb, 0.45)); ag.addColorStop(1, rgba(rgb, 0.03));
      c.fillStyle = ag; c.fill();
    });

    /* grosimea panglicii (suprafața de sus) */
    for (k = 0; k < tipIdx && k < S.length - 1; k++) {
      var s0 = S[k], s1 = S[k + 1], sl = (s1.y - s0.y) * 6, rgb2 = (s0.v + s1.v) < 0 ? RED : GREEN;
      var qd = [pj(s0.x, s0.y, ZF), pj(s1.x, s1.y, ZF), pj(s1.x, s1.y, ZB), pj(s0.x, s0.y, ZB)];
      poly(c, qd); c.fillStyle = rgba(rgb2, clamp(0.5 + sl * 0.25, 0.25, 0.85)); c.fill();
    }

    /* medie mobilă MA5 (plan separat) */
    if (G.ma.length && gp > 0.2) {
      c.save(); c.setLineDash([6, 5]); c.strokeStyle = rgba(acc, 0.75); c.lineWidth = 1.6; c.beginPath();
      var lim = Math.floor(gp * (G.ma.length - 1));
      for (i = 0; i <= lim; i++) { p = pj(G.ma[i].x, G.ma[i].y, 0.26); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }
      c.stroke(); c.restore();
    }

    /* linia principală (față) cu strălucire */
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    G.runs.forEach(function (r) {
      var b = Math.min(r.b, tipIdx); if (b <= r.a) return;
      var rgb = r.s < 0 ? RED : GREEN;
      c.beginPath();
      for (k = r.a; k <= b; k++) { p = pj(S[k].x, S[k].y, ZF); k === r.a ? c.moveTo(p[0], p[1]) : c.lineTo(p[0], p[1]); }
      if (q > 0.6) { c.shadowColor = rgba(rgb, 0.95); c.shadowBlur = 16; }
      c.strokeStyle = rgba(rgb, 0.95); c.lineWidth = 3.2; c.stroke();
      c.shadowBlur = 0; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1; c.stroke();
    });
    c.restore();
    c.strokeStyle = rgba(lastRGB, 0.4); c.lineWidth = 1.2; c.beginPath();
    for (k = 0; k <= tipIdx && k < S.length; k++) { p = pj(S[k].x, S[k].y, ZB); k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }
    c.stroke();

    /* cometă de energie pe linie */
    if (!reduce && st.d.hasData && tipIdx > 6) {
      var ph = (t * 0.28) % 1.35, hd = Math.floor(clamp(ph, 0, 1) * tipIdx);
      c.save(); c.globalCompositeOperation = 'lighter';
      for (k = Math.max(1, hd - 16); k <= hd; k++) {
        var a3 = pj(S[k - 1].x, S[k - 1].y, ZF), b3 = pj(S[k].x, S[k].y, ZF), al = (k - (hd - 16)) / 16;
        c.strokeStyle = 'rgba(255,255,255,' + (al * 0.8).toFixed(2) + ')'; c.lineWidth = 1 + al * 3; c.beginPath(); c.moveTo(a3[0], a3[1]); c.lineTo(b3[0], b3[1]); c.stroke();
      }
      var hp = pj(S[hd].x, S[hd].y, ZF), hg = c.createRadialGradient(hp[0], hp[1], 0, hp[0], hp[1], 14);
      hg.addColorStop(0, 'rgba(255,255,255,.95)'); hg.addColorStop(0.3, rgba(S[hd].v < 0 ? RED : GREEN, 0.6)); hg.addColorStop(1, rgba(GREEN, 0));
      c.fillStyle = hg; c.beginPath(); c.arc(hp[0], hp[1], 14, 0, 6.283); c.fill(); c.restore();
    }

    /* marker final: rază de lumină + inele + sferă */
    if (st.d.hasData) {
      var tp = S[Math.min(tipIdx, S.length - 1)], tt = pj(tp.x, tp.y, ZF), tb = pj(tp.x, FL, ZF);
      c.save(); c.globalCompositeOperation = 'lighter';
      var beam = c.createLinearGradient(0, tt[1], 0, tb[1]); beam.addColorStop(0, rgba(lastRGB, 0.55)); beam.addColorStop(1, rgba(lastRGB, 0));
      c.fillStyle = beam; c.fillRect(tt[0] - 3, Math.min(tt[1], tb[1]), 6, Math.abs(tb[1] - tt[1]));
      var pulse = reduce ? 0.4 : (t * 0.9) % 1;
      c.strokeStyle = rgba(lastRGB, 0.55 * (1 - pulse)); c.lineWidth = 1.5; c.beginPath(); c.ellipse(tb[0], tb[1], (6 + pulse * 26) * tb[2], (3 + pulse * 11) * tb[2], 0, 0, 6.283); c.stroke();
      var halo = c.createRadialGradient(tt[0], tt[1], 0, tt[0], tt[1], 20); halo.addColorStop(0, rgba(lastRGB, 0.7)); halo.addColorStop(1, rgba(lastRGB, 0));
      c.fillStyle = halo; c.beginPath(); c.arc(tt[0], tt[1], 20, 0, 6.283); c.fill(); c.restore();
      var sph = c.createRadialGradient(tt[0] - 1.5, tt[1] - 1.5, 0.5, tt[0], tt[1], 6);
      sph.addColorStop(0, '#fff'); sph.addColorStop(0.5, rgba(lastRGB, 1)); sph.addColorStop(1, rgba(lastRGB, 0.6));
      c.fillStyle = sph; c.beginPath(); c.arc(tt[0], tt[1], 5.5, 0, 6.283); c.fill();
    }

    /* particule */
    if (!reduce) {
      c.save(); c.globalCompositeOperation = 'lighter';
      var np = Math.floor(st.parts.length * (q > 0.6 ? 1 : 0.4));
      for (i = 0; i < np; i++) {
        var pa = st.parts[i], pp = pj(pa.x + Math.sin(t * 0.7 + pa.ph) * 0.03, pa.y, pa.z), r = pa.s * pp[2] * 2.2;
        c.fillStyle = rgba(i % 5 === 0 ? lastRGB : acc, (0.15 + 0.45 * Math.abs(Math.sin(t + pa.ph))) * clamp(pp[2], 0.4, 1));
        c.beginPath(); c.arc(pp[0], pp[1], r, 0, 6.283); c.fill();
      }
      c.restore();
    }

    /* PEAK / LOW */
    if (n > 2 && st.d.hasData && gp > 0.95) {
      if (G.vals[G.im] > 0 && G.im !== n - 1) { var pk = pj(G.X(G.im), G.Y(G.vals[G.im]), ZF); pill(c, pk[0], pk[1] - 16, 'PEAK ' + short(G.vals[G.im]), GREEN, '700 10px Rajdhani, sans-serif'); }
      if (G.vals[G.il] < 0 && G.il !== n - 1) { var lw = pj(G.X(G.il), G.Y(G.vals[G.il]), ZF); pill(c, lw[0], lw[1] + 16, 'LOW ' + short(G.vals[G.il]), RED, '700 10px Rajdhani, sans-serif'); }
    }

    /* hover / tap */
    st.hoverI = -1;
    if (st.ptr && !st.drag && st.d.hasData) {
      var best = 1e9, bi = 0;
      for (i = 0; i < n; i++) { var hx = pj(G.X(i), G.Y(G.vals[i]), ZF)[0], dd = Math.abs(hx - st.ptr.x); if (dd < best) { best = dd; bi = i; } }
      st.hoverI = bi;
      var hp2 = pj(G.X(bi), G.Y(G.vals[bi]), ZF), hb = pj(G.X(bi), FL, ZF), hr = G.vals[bi] < 0 ? RED : GREEN;
      c.strokeStyle = rgba(acc, 0.6); c.setLineDash([3, 4]); c.lineWidth = 1; c.beginPath(); c.moveTo(hp2[0], hp2[1]); c.lineTo(hb[0], hb[1]); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#fff'; c.shadowColor = rgba(hr, 1); c.shadowBlur = 12; c.beginPath(); c.arc(hp2[0], hp2[1], 5, 0, 6.283); c.fill(); c.shadowBlur = 0;
      var lines = [String(G.P[bi].label || '').toUpperCase(), 'PROFIT ' + fmt(G.vals[bi]) + ' ' + st.d.cur];
      if (bi > 0) lines.push('BET ' + fmt(G.P[bi].pnl) + ' ' + st.d.cur);
      c.font = '700 12px Rajdhani, sans-serif';
      var tw = 0; lines.forEach(function (l) { tw = Math.max(tw, c.measureText(l).width); }); tw += 20;
      var th = lines.length * 16 + 12, bx = clamp(hp2[0] - tw / 2, 4, w - tw - 4), by = clamp(hp2[1] - th - 14, 4, h - th - 4);
      c.fillStyle = 'rgba(2,8,20,.94)'; c.strokeStyle = rgba(acc, 0.7); c.lineWidth = 1; c.beginPath();
      if (c.roundRect) c.roundRect(bx, by, tw, th, 10); else c.rect(bx, by, tw, th); c.fill(); c.stroke();
      c.textAlign = 'left'; c.textBaseline = 'middle';
      lines.forEach(function (l, li) { c.fillStyle = li === 0 ? rgba(acc, 0.9) : '#fff'; c.font = li === 0 ? '700 9px Syncopate, sans-serif' : '700 12px Rajdhani, sans-serif'; c.fillText(l, bx + 10, by + 14 + li * 16); });
    }

    /* legendă + indiciu */
    c.font = '700 8px Syncopate, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillStyle = rgba(GREEN, 0.9); c.fillRect(8, 10, 10, 3); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillText('PROFIT', 22, 12);
    c.fillStyle = rgba(GREEN, 0.6); c.fillRect(70, 7, 6, 9); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillText('BET', 80, 12);
    if (G.ma.length) { c.strokeStyle = rgba(acc, 0.9); c.setLineDash([3, 2]); c.beginPath(); c.moveTo(106, 11.5); c.lineTo(118, 11.5); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillText('MA5', 122, 12); }
    if (st.hint > 0.02) { c.fillStyle = 'rgba(255,255,255,' + (0.4 * st.hint).toFixed(2) + ')'; c.textAlign = 'center'; c.fillText('↔  TRAGE PENTRU ROTIRE 3D', w / 2, h - 7); }

    /* vignetă + linii de scanare */
    var vg = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); c.fillStyle = vg; c.fillRect(0, 0, w, h);
    if (st.scan) { c.fillStyle = st.scan; c.fillRect(0, 0, w, h); }
  }

  /* ───────── animație ───────── */
  function update(dt, t) {
    st.frameNo++;
    if (st.frameNo % 40 === 0) readAccent();
    var age = t - st.born; st.grow = clamp(age / 1.3, 0, 1); st.grow = ease(st.grow);
    if (!st.drag) { st.yawBase = clamp(st.yawBase + st.yawVel * dt, -0.95, 0.95); st.yawVel *= Math.pow(0.04, dt); if (Math.abs(st.yawVel) < 0.01) st.yawVel = 0; }
    var idle = clamp((t - st.lastInter - 3) / 2, 0, 1), sway = reduce ? 0 : Math.sin(t * 0.4) * 0.1 * idle;
    st.yaw += (st.yawBase + sway - st.yaw) * Math.min(1, dt * 10);
    st.hint = st.lastInter < 0 ? 1 : clamp(1 - (t - st.lastInter), 0, 1);
    if (st.ptr && t - st.ptrT > 4 && st.ptr.touch) st.ptr = null;
    st.parts.forEach(function (p) { p.y += p.vy * dt; if (p.y > 0.7) { p.y = FL; p.x = (Math.random() - 0.5) * 2.2; } });
    st.ft = st.ft * 0.95 + dt * 1000 * 0.05;
    if (st.ft > 30) { if (++st.slow > 40) st.q = 0.4; } else st.slow = 0;
  }
  function frame(now) {
    st.raf = 0; if (!st.run) return;
    var t = now / 1000, dt = clamp(st.last ? t - st.last : 0.016, 0.001, 0.05); st.last = t;
    update(dt, t); draw(t);
    var animating = !reduce || st.grow < 1 || st.drag || st.yawVel !== 0 || Math.abs(st.yaw - st.yawBase) > 0.002;
    if (animating) st.raf = requestAnimationFrame(frame); else st.run = false;
  }
  function kick() {
    if (st.raf || !st.vis || document.hidden) return;
    st.run = true; st.last = 0; st.raf = requestAnimationFrame(frame);
  }
  function readAccent() {
    var b = document.body;
    st.acc = b.classList.contains('st-win') ? '255,210,74' : b.classList.contains('st-loss') ? '255,42,77' : b.classList.contains('mode-gold') ? '255,204,0' : '0,250,255';
  }

  /* ───────── montare + interacțiune ───────── */
  function resize() {
    if (!st.host) return;
    var r = st.host.getBoundingClientRect(); if (!r.width || !r.height) return;
    st.dpr = Math.min(1.5, window.devicePixelRatio || 1); st.w = Math.round(r.width); st.h = Math.round(r.height);
    st.cv.width = Math.round(st.w * st.dpr); st.cv.height = Math.round(st.h * st.dpr);
    kick(); if (reduce) { setCam(); draw(performance.now() / 1000); }
  }
  function mount(refCanvas) {
    if (st.cv) return true;
    var host = refCanvas.parentNode; if (!host) return false;
    var cv = document.createElement('canvas'); cv.className = 'pc3d-cv';
    var c = cv.getContext('2d'); if (!c) return false;
    host.appendChild(cv); refCanvas.style.display = 'none';
    st.host = host; st.cv = cv; st.c = c;
    var sc = document.createElement('canvas'); sc.width = 1; sc.height = 3; var sx = sc.getContext('2d'); sx.fillStyle = 'rgba(255,255,255,.035)'; sx.fillRect(0, 0, 1, 1);
    st.scan = c.createPattern(sc, 'repeat');
    for (var i = 0; i < 70; i++) st.parts.push({ x: (Math.random() - 0.5) * 2.2, y: FL + Math.random() * 1.2, z: -0.3 + Math.random() * 1.0, vy: 0.02 + Math.random() * 0.05, ph: Math.random() * 6.28, s: 0.5 + Math.random() * 1.1 });
    readAccent();
    if (window.ResizeObserver) new ResizeObserver(resize).observe(host); else window.addEventListener('resize', resize);
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { st.vis = e[0].isIntersecting; if (st.vis) { resize(); kick(); } }, { threshold: 0.01 }).observe(host);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });

    function loc(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    cv.addEventListener('pointerdown', function (e) {
      st.drag = true; st.moved = false; st.lastX = e.clientX; st.yawVel = 0; st.lastInter = performance.now() / 1000;
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      kick();
    });
    cv.addEventListener('pointermove', function (e) {
      var now = performance.now() / 1000;
      if (st.drag) {
        var dx = e.clientX - st.lastX;
        if (Math.abs(dx) > 0) {
          if (Math.abs(dx) > 1) st.moved = true;
          st.yawBase = clamp(st.yawBase + dx * 0.009, -0.95, 0.95); st.yawVel = dx * 0.009 * 40; st.lastX = e.clientX; st.lastInter = now;
        }
        st.ptr = null;
      } else if (e.pointerType === 'mouse') { var l = loc(e); st.ptr = { x: l.x, y: l.y }; st.ptrT = now; }
      kick();
    });
    function up(e) {
      if (!st.drag) return; st.drag = false;
      var now = performance.now() / 1000;
      if (!st.moved) {
        if (now - st.lastTap < 0.32) { st.yawBase = -0.5; st.yawVel = 0; st.ptr = null; }
        else { var l = loc(e); st.ptr = { x: l.x, y: l.y, touch: e.pointerType !== 'mouse' }; st.ptrT = now; }
        st.lastTap = now;
      }
      st.yawVel = clamp(st.yawVel, -2.5, 2.5);
      kick();
    }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !st.drag) { st.ptr = null; kick(); } });
    resize();
    return true;
  }

  window.rgProfit3D = {
    supported: function () { try { return !!document.createElement('canvas').getContext('2d'); } catch (e) { return false; } },
    mount: mount,
    set: function (d) {
      st.d = d; readAccent();
      var sig = d.points.map(function (p) { return p.cum.toFixed(2); }).join('|') + (d.hasData ? 1 : 0);
      if (sig !== st.sig) { st.sig = sig; st.born = performance.now() / 1000; st.grow = 0; }
      build(); resize(); kick();
      if (reduce) { setCam(); draw(performance.now() / 1000); }
    }
  };
})();
