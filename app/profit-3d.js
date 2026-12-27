/* grafic-profit.js — graficul din „Profit net”, numai pe web: la construcție ia locul fișierului profit-3d.js al aplicației de pe telefon.
   O singură curbă, profitul adunat bilet cu bilet, ca un tub de lumină deasupra unei podele de sticlă.
   • desenul stă pe două pânze (podeaua cu scara; curba cu perdeaua de raze) și se reface doar când se schimbă datele, mărimea, tema sau unghiul
   • lumina care aleargă pe curbă, farul de la ultimul bilet și undele lui sunt elemente mutate prin transform și opacitate, deci nu cer redesenare
   • textele sunt elemente obișnuite, așezate să nu acopere curba, datele sau titlul cardului
   • mouse-ul, degetul și săgețile arată biletul cel mai apropiat; tras în lateral rotește scena, dublu clic o readuce
   • „reduce motion” și efectele oprite din Profil lasă desenul întreg, nemișcat; dacă desenul dă greș, rămâne graficul simplu al aplicației */
(function () {
  'use strict';
  var TAU = Math.PI * 2, UNGHI = .24, ROTIRE = .62, CAM = 3.2, OCHI = .95, ZF = -.8, ZS = 1.8;   // unghiul de pornire și cât se poate roti; depărtarea și înălțimea ochiului; marginile podelei
  var H = document.documentElement, redus = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  /* elementele */
  var gazda = null, panza = null, stricat = false, faraFx = false, etich = [];
  var rad, cvF, cvC, f, c, fx, txt, mira, nod, indiciu, info, zi, lProfit, vProfit, rBilet, lBilet, vBilet;
  /* datele, geometria, măsurile și culorile */
  var D = null, G = null, W = 0, Hg = 0, dpr = 1, e = 1, mic = false, M = null, zone = [], sus = 16, cul = null, sprite = {}, cheie = '', serie = '';
  /* camera */
  var yaw = UNGHI, baza = UNGHI, vit = 0, cy = 1, sy = 0, ox = 0, oy = 0, kx = 1, ky = 1;
  /* mișcarea și atingerea */
  var cer = 0, rafM = 0, tPrec = 0, tras = null, ales = -1, tap = 0, anim = [], intrari = [], deIntrat = false, prima = true, aprinde = false;
  var vizibil = !window.IntersectionObserver, destul = vizibil;

  function T(x) { try { return I18N.tr(x); } catch (er) { return x; } }
  function lim(v, a, b) { return v < a ? a : v > b ? b : v; }
  function el(t, k, p) { var x = document.createElement(t); if (k) x.className = k; if (p) p.appendChild(x); return x; }
  function rgba(k, a) { return 'rgba(' + k + ',' + a + ')'; }
  function amestec(a, b, t) { var p = a.split(','), q = b.split(','); return p.map(function (v, i) { return Math.round(+v + (q[i] - v) * t); }).join(','); }
  /* sumele, scrise ca în restul paginii */
  function limba() { return (D && D.locale) || 'ro-RO'; }
  function bani(v) { return (v < 0 ? '−' : '+') + Math.abs(v).toLocaleString(limba(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + (D.cur || ''); }
  function scurt(v) {
    var a = Math.abs(v), mii = a >= 10000; if (mii) a /= 1000;
    return (v < 0 ? '−' : '') + a.toLocaleString(limba(), { maximumFractionDigits: a < 1 ? 2 : mii || a < 100 ? 1 : 0 }) + (mii ? 'k' : '');
  }
  /* animațiile sunt oprite de sistem, din Profil sau de un browser vechi */
  function merge() { var n = null; try { n = localStorage.getItem('rgb_fx_level'); } catch (er) {} return !faraFx && !redus.matches && n !== 'off' && !!cvC.animate; }

  /* ───────── măsuri și culori ───────── */
  function culori() {
    var s = getComputedStyle(H), v = function (n, d) { var x = s.getPropertyValue(n).trim().split(/[\s,]+/); return x.length === 3 && x.every(function (y) { return y !== '' && isFinite(y); }) ? x.join(',') : d; };
    cul = { alb: v('--alb', '236,246,255'), lum: v('--alba', '78,164,255'), ros: v('--l', '255,107,127'), n: v('--n', '190,212,255'), k: v('--k', '5,11,28') };
  }
  function masoara() {
    W = rad.clientWidth; Hg = rad.clientHeight; mic = W < 560; e = lim(W / 900, .74, 1.12); dpr = lim(window.devicePixelRatio || 1, 1, 2);
    M = mic ? { s: 16, d: 56, j: 36 } : { s: 26, d: 78, j: 42 };                                 // loc în stânga, în dreapta pentru scară și jos pentru date
    /* titlul și butoanele cardului stau peste grafic: curba nu urcă sub ele */
    zone = []; sus = 16; var cap = gazda.parentNode.querySelector('.pc-head');
    if (cap) [].forEach.call(cap.children, function (b) {
      var z = { x: cap.offsetLeft + b.offsetLeft - gazda.offsetLeft - rad.offsetLeft, y: cap.offsetTop + b.offsetTop - gazda.offsetTop - rad.offsetTop, w: b.offsetWidth, h: b.offsetHeight, r: b.classList.contains('pc-range') ? 1 : 0 };
      if (z.w && z.y + z.h > 0) { zone.push(z); if (z.r) sus = Math.max(sus, z.y + z.h + 14); }
    });
    [cvF, cvC].forEach(function (p) {
      var w = Math.round(W * dpr), h = Math.round(Hg * dpr); if (p.width !== w || p.height !== h) { p.width = w; p.height = h; }
      p.style.width = W + 'px'; p.style.height = Hg + 'px';
    });
  }
  function limita(x) { var l = sus; zone.forEach(function (z) { if (x > z.x - 16 && x < z.x + z.w + 20) l = Math.max(l, z.y + z.h + 14); }); return l; }

  /* ───────── datele → curba ───────── */
  function treapta(r) { var p = Math.pow(10, Math.floor(Math.log(r) / Math.LN10)), q = r / p; return (q < 1.5 ? 1 : q < 3.5 ? 2 : q < 7.5 ? 5 : 10) * p; }
  function construieste() {
    var P = [], ult = 0, i, j, t;
    D.points.forEach(function (p) { var v = +p.cum, b = +p.pnl; if (!isFinite(v)) v = ult; ult = v; P.push({ v: v, pnl: isFinite(b) ? b : 0, et: p.label == null ? '' : String(p.label) }); });
    while (P.length < 2) P.push({ v: ult, pnl: 0, et: '' });
    var n = P.length, val = P.map(function (p) { return p.v; }), lo = Math.min.apply(null, val), hi = Math.max.apply(null, val), min = Math.min(lo, 0), max = Math.max(hi, 0);
    /* ultimele bilete, toate departe de zero: scara se strânge în jurul lor, altfel curba ar fi aproape dreaptă */
    if (lo > 0 && hi - lo < hi * .5) min = Math.max(0, lo - Math.max(hi - lo, hi * .04) * .4);
    if (max - min < 1e-6) max = min + 1;
    var r = max - min; max += r * .08; if (min < 0) min -= r * .1;
    function X(k) { return k / (n - 1) * 2 - 1; }
    function Y(v) { return (v - min) / (max - min); }
    P.forEach(function (p, k) { p.x = X(k); p.y = Y(p.v); });

    /* curba trece prin fiecare bilet și nu depășește valorile dintre ele (interpolare monotonă) */
    var d = [], m = [], C = [], sub = lim(Math.ceil((W - M.s - M.d) / (n - 1) / 5), 1, 28);
    for (i = 0; i < n - 1; i++) d[i] = val[i + 1] - val[i];
    for (i = 0; i < n; i++) m[i] = i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    for (i = 0; i < n - 1; i++) for (j = 0; j < sub; j++) {
      t = j / sub; var t2 = t * t, t3 = t2 * t;
      C.push({ x: X(i + t), v: (2 * t3 - 3 * t2 + 1) * val[i] + (t3 - 2 * t2 + t) * m[i] + (3 * t2 - 2 * t3) * val[i + 1] + (t3 - t2) * m[i + 1] });
    }
    C.push({ x: 1, v: val[n - 1] });
    /* foarte multe bilete: din fiecare fâșie rămân minimul și maximul */
    if (C.length > 640) {
      var R = [C[0]], pasC = (C.length - 2) / 300;
      for (i = 0; i < 300; i++) {
        var a = 1 + Math.floor(i * pasC), b = Math.max(a + 1, 1 + Math.floor((i + 1) * pasC)), jm = a, jM = a;
        for (j = a; j < b && j < C.length - 1; j++) { if (C[j].v < C[jm].v) jm = j; if (C[j].v > C[jM].v) jM = j; }
        R.push(C[Math.min(jm, jM)]); if (jm !== jM) R.push(C[Math.max(jm, jM)]);
      }
      R.push(C[C.length - 1]); C = R;
    }
    /* unde curba trece prin zero apare un punct în plus: de acolo își schimbă culoarea */
    var Q = []; C.forEach(function (o, k) { var u = C[k + 1]; Q.push(o); if (u && o.v * u.v < 0) Q.push({ x: o.x + (u.x - o.x) * o.v / (o.v - u.v), v: 0 }); }); C = Q;
    C.forEach(function (o) { o.y = Y(o.v); });
    var buc = [], ini = 0, semn = 0, s;
    for (i = 0; i < C.length - 1; i++) { s = Math.sign(C[i].v + C[i + 1].v) || semn || 1; if (semn && s !== semn) { buc.push({ a: ini, b: i, s: semn }); ini = i; } semn = s; }
    buc.push({ a: ini, b: C.length - 1, s: semn || 1 });

    /* scara valorilor */
    var pas = treapta((max - min) / 4), trepte = [];
    for (i = 0, t = Math.ceil(min / pas - 1e-9) * pas; i < 40 && t <= max + pas * 1e-6; i++, t += pas) trepte.push(Math.abs(t) < pas * 1e-6 ? 0 : t);
    /* cel mai sus și cel mai jos, dacă nu sunt chiar la capete */
    var im = 0, il = 0; for (i = 1; i < n; i++) { if (val[i] > val[im]) im = i; if (val[i] < val[il]) il = i; }
    im = D.hasData && im > 0 && im < n - 1 && val[im] > 0 ? im : -1; il = D.hasData && il > 0 && il < n - 1 && val[il] < 0 ? il : -1;
    /* datele scrise jos: câteva, fără repetări */
    var date = [], nr = Math.min(mic ? 3 : 5, n - 1), vechi = '';
    for (i = 0; i < nr; i++) { j = nr === 1 ? n - 1 : Math.round(1 + i * (n - 2) / (nr - 1)); if (P[j].et && P[j].et !== 'START' && P[j].et !== vechi) { date.push(j); vechi = P[j].et; } }
    G = { P: P, n: n, C: C, buc: buc, Y: Y, y0: lim(Y(0), 0, 1), min: min, max: max, pas: pas, trepte: trepte, im: im, il: il, date: date, ax: mic ? 1.05 : 1.035, cap: val[n - 1] < 0 ? cul.ros : cul.lum, mari: [] };
    rad.style.setProperty('--gp', val[n - 1] < 0 ? 'var(--l)' : 'var(--alba)');
  }

  /* ───────── camera ─────────
     Privește drept înainte, de deasupra podelei: verticalele rămân verticale, iar capătul din dreapta, ultimul bilet, vine spre noi.
     Scena se potrivește singură în card: pe lățime între margini, pe înălțime cât se poate fără să intre sub titlu. */
  function pj(x, y, z) { var s = CAM / (CAM + z * cy - x * sy); return [ox + (x * cy + z * sy) * s * kx, oy - (y - OCHI) * s * ky]; }
  function peLinie(L, x) { return L[0][1] + (L[1][1] - L[0][1]) * (x - L[0][0]) / (L[1][0] - L[0][0] || 1); }
  function camera() {
    cy = Math.cos(yaw); sy = Math.sin(yaw);
    var sS = CAM / (CAM + sy), sD = CAM / (CAM - sy), sm = Math.max(sS, sD), jos = Hg - M.j, k = 1e9, vm = G.im < 0 ? null : G.P[G.im].v;
    kx = (W - M.s - M.d) / (cy * (sS + sD)); ox = M.s + cy * sS * kx;
    G.C.forEach(function (p) {
      p.s = CAM / (CAM - p.x * sy); p.px = ox + p.x * cy * p.s * kx;
      k = Math.min(k, (jos - limita(p.px) - (p.v === vm ? 38 : 10)) / Math.max(.02, OCHI * (sm - p.s) + p.y * p.s));
    });
    ky = D.hasData ? lim(k, 40, Hg * 1.1) : Hg * .58; oy = jos - OCHI * sm * ky;
    G.C.forEach(function (p) { p.py = oy - (p.y - OCHI) * p.s * ky; });
    G.P.forEach(function (p) { var q = pj(p.x, p.y, 0); p.px = q[0]; p.py = q[1]; });
    G.F = [pj(-1, 0, 0), pj(1, 0, 0)]; G.Z = [pj(-1, G.y0, 0), pj(1, G.y0, 0)];                    // linia podelei și linia de zero, sub curbă
    G.des = (G.P[G.n - 1].px - G.P[0].px) / (G.n - 1);                                           // distanța dintre două bilete
  }

  /* ───────── unelte de desen ───────── */
  function linie(x, a, b, stil, gros) { x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.strokeStyle = stil; x.lineWidth = gros; x.stroke(); }
  function cerc(x, a, b, r) { x.beginPath(); x.arc(a, b, r, 0, TAU); }
  function trece(x, x0, y0, x1, y1, L) { var g = x.createLinearGradient(x0, y0, x1, y1); L.forEach(function (q) { g.addColorStop(q[0], q[1]); }); return g; }
  /* o pată de lumină; „miez” o face incandescentă la mijloc */
  function pata(k, miez) {
    var nume = k + (miez ? 'm' : 'p'), p = sprite[nume]; if (p) return p;
    p = document.createElement('canvas'); p.width = p.height = 128; var x = p.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    (miez ? [[0, rgba('255,255,255', .95)], [.07, rgba('255,255,255', .8)], [.17, rgba(amestec(k, '255,255,255', .5), .5)], [.4, rgba(k, .17)], [.7, rgba(k, .045)], [1, rgba(k, 0)]]
      : [[0, rgba(k, .55)], [.35, rgba(k, .26)], [.7, rgba(k, .07)], [1, rgba(k, 0)]]).forEach(function (q) { g.addColorStop(q[0], q[1]); });
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return (sprite[nume] = p);
  }
  /* o rază din perdea, întinsă apoi la orice înălțime: 0 coboară din curbă, 1 urcă din curbă (sub zero), 2 lumina căzută pe podea */
  function raza(k, fel) {
    var nume = k + fel, p = sprite[nume]; if (p) return p;
    p = document.createElement('canvas'); p.width = 4; p.height = 128; var x = p.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
    (fel === 2 ? [[0, .5], [.3, .22], [1, 0]] : [[0, .64], [.06, .47], [.25, .28], [.6, .12], [1, .045]]).forEach(function (q) { g.addColorStop(fel === 1 ? 1 - q[0] : q[0], rgba(k, q[1])); });
    x.fillStyle = g; x.fillRect(0, 0, 4, 128); return (sprite[nume] = p);
  }

  /* ───────── podeaua de sticlă și scara valorilor ───────── */
  function podea() {
    var i, j, a, b, t, z, g, al;
    f.setTransform(dpr, 0, 0, dpr, 0, 0); f.globalAlpha = 1; f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, W, Hg);
    /* umbra din spatele scenei: curba și cifrele se citesc peste orice tapet */
    f.fillStyle = trece(f, 0, 0, 0, Hg, [[0, rgba(cul.k, 0)], [.4, rgba(cul.k, .2)], [1, rgba(cul.k, .52)]]); f.fillRect(0, 0, W, Hg);
    f.globalCompositeOperation = 'lighter';
    /* lumina căzută pe podea: sub toată curba și, mai tare, sub ultimul bilet */
    a = pj(0, 0, 0); f.globalAlpha = .5; f.drawImage(pata(cul.lum), a[0] - W * .6, a[1] - 70 * e, W * 1.2, 140 * e);
    if (D.hasData) { b = pj(1, 0, 0); f.globalAlpha = .85; f.drawImage(pata(G.cap), b[0] - 170 * e, b[1] - 42 * e, 340 * e, 84 * e); }
    f.globalAlpha = 1;
    /* grila: linii groase și fine, stinse spre depărtare și spre margini */
    for (i = -22; i <= 22; i++) {
      if (mic && i % 2) continue; t = i % 2 ? .1 : .25; a = pj(i * .1, 0, ZF); b = pj(i * .1, 0, ZS);
      linie(f, a, b, trece(f, a[0], a[1], b[0], b[1], [[0, rgba(cul.lum, t)], [.45, rgba(cul.lum, t * .62)], [1, rgba(cul.lum, 0)]]), 1);
    }
    for (i = 0; i <= 26; i++) {
      if (mic && i % 2) continue; z = ZF + i * .1; al = (i % 2 ? .1 : .25) * Math.pow(1 - i / 26, 1.3); if (al < .004) continue;
      linie(f, pj(-2.2, 0, z), pj(2.2, 0, z), trece(f, 0, 0, W, 0, [[0, rgba(cul.lum, al * .25)], [.22, rgba(cul.lum, al)], [.8, rgba(cul.lum, al)], [1, rgba(cul.lum, al * .25)]]), 1);
    }
    /* luminițe la întretăierea liniilor groase */
    for (i = -10; i <= 10; i++) for (j = 0; j < 9; j++) {
      a = pj(i * .2, 0, -.6 + j * .2); if (a[0] < 0 || a[0] > W || a[1] > Hg) continue;
      f.fillStyle = rgba(cul.alb, (.62 * Math.pow(1 - j / 9, 1.4)).toFixed(3)); f.fillRect(a[0] - .8, a[1] - .6, 1.6, 1.2);
    }
    f.globalCompositeOperation = 'source-over';

    /* nivelurile, exact în planul curbei, și scara din dreapta cu gradații */
    if (D.hasData) {
      var jx = pj(G.ax, 0, 0), xa = Math.round(jx[0]) + .5, ya = Math.max(sus, pj(G.ax, 1, 0)[1]);
      G.trepte.forEach(function (v) {
        var y = G.Y(v), p = pj(-1, y, 0), q = pj(G.ax, y, 0), h; if (q[1] < sus + 2) return;
        if (v === 0 && y > .01) {                                                                // pragul dintre câștig și pierdere: o linie de lumină
          h = trece(f, p[0], 0, q[0], 0, [[0, rgba(cul.lum, .35)], [1, rgba(cul.alb, .95)]]);
          f.globalAlpha = .1; linie(f, p, q, h, 9); f.globalAlpha = .22; linie(f, p, q, h, 4); f.globalAlpha = .85; linie(f, p, q, h, 1.3); f.globalAlpha = 1;
        } else if (y > .01) linie(f, p, q, trece(f, p[0], 0, q[0], 0, [[0, rgba(cul.n, 0)], [.35, rgba(cul.n, .07)], [1, rgba(cul.n, .26)]]), 1);
        linie(f, [xa, q[1]], [xa + 7, q[1]], rgba(cul.alb, .85), 1.4);
      });
      linie(f, [xa, jx[1]], [xa, ya], trece(f, 0, jx[1], 0, ya, [[0, rgba(cul.alb, .75)], [.7, rgba(cul.lum, .4)], [1, rgba(cul.lum, 0)]]), 1);
      for (i = 0, t = Math.ceil(G.min / (G.pas / 5)) * G.pas / 5; i < 80 && t < G.max; i++, t += G.pas / 5) { b = pj(G.ax, G.Y(t), 0); if (b[1] > ya + 6) linie(f, [xa, b[1]], [xa + 3.5, b[1]], rgba(cul.lum, .45), 1); }
    }

    /* banda de lumină de la baza curbei */
    a = pj(-1.03, 0, 0); b = pj(D.hasData ? G.ax : 1.1, 0, 0); al = G.y0 > .01 ? .5 : 1;
    g = trece(f, a[0], 0, b[0], 0, [[0, rgba(cul.lum, .3)], [.5, rgba(cul.lum, .95)], [1, rgba(cul.alb, 1)]]);
    f.globalCompositeOperation = 'lighter'; [[20, .05], [11, .09], [5.5, .2]].forEach(function (q) { f.globalAlpha = q[1] * al; linie(f, a, b, g, q[0] * e); });
    f.globalCompositeOperation = 'source-over'; f.globalAlpha = al; linie(f, a, b, g, 1.7); f.globalAlpha = 1;
    /* câte un marcaj pe podea pentru fiecare bilet, mai lung unde e scrisă data */
    if (D.hasData) G.P.forEach(function (p, i) {
      var m = G.date.indexOf(i) >= 0; if (!m && G.des < 5) return;
      linie(f, pj(p.x, 0, -.012), pj(p.x, 0, m ? -.13 : -.055), rgba(m ? cul.alb : cul.lum, m ? .95 : .6), m ? 1.6 : 1);
    });
  }

  /* ───────── curba de lumină ───────── */
  var STRAT = [[46, .022], [35, .028], [26, .036], [18.5, .052], [12.5, .085], [8.2, .16], [5.2, .42]];   // strălucirea tubului: straturi tot mai înguste și mai aprinse
  function curba() {
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, cvC.width, cvC.height); if (!D.hasData) return;
    perdea(); c.setTransform(dpr, 0, 0, dpr, 0, 0); tulpini(); tub(); noduri(); far();
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  /* perdeaua de raze dintre curbă și linia de zero, plus lumina ei pe podea; se desenează pe pixeli întregi, ca între raze să nu rămână dungi */
  function perdea() {
    var C = G.C, u = C.length - 1, pas = Math.max(2, Math.round(2.4 * dpr)), x0 = Math.round(C[0].px * dpr), x1 = Math.round(C[u].px * dpr), k = 0, j = 0, inalt = 1, x, w, mx, A, B, q, y, z, p, a, b, al, r;
    var lumR = raza(cul.lum, 0), lumO = raza(cul.lum, 2), rosR = raza(cul.ros, 1), rosO = raza(cul.ros, 2);
    C.forEach(function (o) { inalt = Math.max(inalt, peLinie(G.F, o.px) - Math.min(o.py, peLinie(G.Z, o.px))); });
    var kr = Math.min(.3, (M.j - 2) / inalt);                                                    // oglindirea încape sub bandă
    for (x = x0; x < x1; x += pas, j++) {
      w = Math.min(pas, x1 - x); mx = (x + w / 2) / dpr;
      while (k < u - 1 && C[k + 1].px < mx) k++;
      A = C[k]; B = C[k + 1]; q = lim((mx - A.px) / (B.px - A.px || 1), 0, 1); y = A.py + (B.py - A.py) * q; r = A.v + (B.v - A.v) * q < 0;
      z = peLinie(G.Z, mx); p = peLinie(G.F, mx); a = Math.min(y, z); b = Math.max(y, z);
      q = Math.sin(j * 12.9898) * 43758.5453; q -= Math.floor(q);                                // țesătura razelor, aceeași la fiecare desen
      al = lim((.56 + .2 * Math.sin(mx * .043 + .6) + .1 * Math.sin(mx * .13 + 2.1) + .2 * q) * (.68 + .32 * (x - x0) / (x1 - x0)), .12, 1);
      if (b - a > .4) { c.globalAlpha = al; c.drawImage(r ? rosR : lumR, 1, 0, 2, 128, x, a * dpr, w, (b - a) * dpr); }
      c.globalAlpha = al * .55; c.drawImage(r ? rosO : lumO, 1, 0, 2, 128, x, (p + (p - b) * kr) * dpr, w, Math.max(1, (b - a) * kr * dpr));
    }
    c.globalAlpha = 1;
  }
  /* firul de lumină de la fiecare bilet până la bază */
  function tulpini() {
    if (G.des < 10) return;
    G.P.forEach(function (p, i) { var z = peLinie(G.Z, p.px); if (i && Math.abs(z - p.py) > 6) linie(c, [p.px, p.py], [p.px, z], trece(c, 0, p.py, 0, z, [[0, rgba(cul.alb, .5)], [1, rgba(p.v < 0 ? cul.ros : cul.lum, 0)]]), 1); });
  }
  function tub() {
    var C = G.C, x0 = C[0].px, x1 = C[C.length - 1].px; c.lineJoin = c.lineCap = 'round';
    G.buc.forEach(function (b) {
      var r = b.s < 0, k = r ? cul.ros : cul.lum, i;
      c.beginPath(); for (i = b.a; i <= b.b; i++) { if (i === b.a) c.moveTo(C[i].px, C[i].py); else c.lineTo(C[i].px, C[i].py); }
      c.globalCompositeOperation = 'lighter'; c.strokeStyle = trece(c, x0, 0, x1, 0, [[0, rgba(k, .8)], [1, rgba(amestec(k, cul.alb, r ? .1 : .3), 1)]]);
      STRAT.forEach(function (s) { c.globalAlpha = s[1]; c.lineWidth = s[0] * e; c.stroke(); });
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      c.strokeStyle = trece(c, x0, 0, x1, 0, [[0, rgba(amestec(k, cul.alb, .3), 1)], [1, rgba(amestec(k, cul.alb, r ? .45 : .8), 1)]]); c.lineWidth = Math.max(2.6, 3.2 * e); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.93)'; c.lineWidth = 1.2; c.stroke();                      // miezul incandescent
    });
  }
  /* biletele, ca niște becuri pe tub; cel mai sus și cel mai jos au un inel în plus */
  function noduri() {
    G.P.forEach(function (p, i) {
      if (i === G.n - 1) return; var k = p.v < 0 ? cul.ros : cul.lum, varf = i === G.im || i === G.il; if (G.des < 8 && !varf && i) return;
      if (G.des < 15 && !varf) { cerc(c, p.px, p.py, 1.9); c.fillStyle = rgba(cul.alb, .95); c.fill(); return; }
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = .6; c.drawImage(pata(k, 1), p.px - 13, p.py - 13, 26, 26); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      cerc(c, p.px, p.py, 3.8); c.fillStyle = rgba(cul.k, .92); c.fill(); c.strokeStyle = rgba(cul.alb, .96); c.lineWidth = 1.5; c.stroke();
      cerc(c, p.px, p.py, 1.4); c.fillStyle = rgba(amestec(k, cul.alb, .4), 1); c.fill();
      if (varf) { cerc(c, p.px, p.py, 8.2); c.strokeStyle = rgba(k, .8); c.lineWidth = 1.1; c.stroke(); }
    });
  }
  /* ultimul bilet: un far cu halou, sclipire de nocturnă, rază până la podea și unde pe sticlă */
  function far() {
    var p = G.P[G.n - 1], k = G.cap, x = p.px, y = p.py, j = peLinie(G.F, x), m = Math.max(.9, e), q, L = [[0, rgba(k, 0)], [.35, rgba(k, .35)], [.5, 'rgba(255,255,255,.95)'], [.65, rgba(k, .35)], [1, rgba(k, 0)]];
    c.globalCompositeOperation = 'lighter';
    if (Math.abs(j - y) > 8) {
      c.fillStyle = trece(c, 0, y, 0, j, [[0, rgba(k, .3)], [1, rgba(k, .05)]]); c.fillRect(x - 7, Math.min(y, j), 14, Math.abs(j - y));
      c.fillStyle = trece(c, 0, y, 0, j, [[0, 'rgba(255,255,255,.95)'], [1, rgba(k, .35)]]); c.fillRect(x - .9, Math.min(y, j), 1.8, Math.abs(j - y));
    }
    [[11, .8], [23, .45], [38, .22]].forEach(function (o) { c.beginPath(); c.ellipse(x, j, o[0] * m, o[0] * m * .27, 0, 0, TAU); c.strokeStyle = rgba(amestec(k, cul.alb, .5), o[1]); c.lineWidth = 1.2; c.stroke(); });
    c.globalAlpha = .9; c.drawImage(pata(k, 1), x - 62 * m, y - 62 * m, 124 * m, 124 * m); c.globalAlpha = 1;
    q = 120 * m; c.fillStyle = trece(c, x - q, 0, x + q, 0, L); c.fillRect(x - q, y - .8, q * 2, 1.6); c.globalAlpha = .28; c.fillRect(x - q * .7, y - 2.6, q * 1.4, 5.2); c.globalAlpha = 1;
    q = 30 * m; c.fillStyle = trece(c, 0, y - q, 0, y + q, L); c.fillRect(x - .7, y - q, 1.4, q * 2);
    c.globalCompositeOperation = 'source-over';
    for (q = 0; q < 4; q++) { c.beginPath(); c.arc(x, y, 13 * m, q * TAU / 4 + .3, (q + 1) * TAU / 4 - .3); c.strokeStyle = rgba(cul.alb, .75); c.lineWidth = 1.4; c.stroke(); }
    cerc(c, x, y, 7.6 * m); c.strokeStyle = rgba(k, .95); c.lineWidth = 1.6; c.stroke();
    cerc(c, x, y, 4.3 * m); c.fillStyle = '#fff'; c.fill();
  }
  function deseneaza() { camera(); podea(); curba(); texte(); }

  /* ───────── textele ───────── */
  function pune(i, k, t, x, y) {
    var s = etich[i] || (etich[i] = el('span', '', txt));
    if (s.className !== k) s.className = k; if (s.textContent !== t) s.textContent = t; if (s.hidden) s.hidden = false;
    s.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)'; return s;
  }
  /* alege, în jurul unui punct, locul care acoperă cel mai puțin din curbă și din celelalte texte */
  function aseaza(w, h, x, y, d, ocupat) {
    var bun = [0, 0], cost = 1e9;
    [[x - w / 2, y - d - h], [x - w / 2, y + d], [x + d, y - h / 2], [x - d - w, y - h / 2], [x + d * .6, y - d - h], [x - w - d * .6, y - d - h], [x + d * .6, y + d], [x - w - d * .6, y + d]].forEach(function (q, i) {
      var a = lim(q[0], 6, Math.max(6, W - w - 6)), b = lim(q[1], 6, Math.max(6, Hg - h - 4)), p = i * .8 + (Math.abs(a - q[0]) + Math.abs(b - q[1])) * .6;
      ocupat.forEach(function (o) { var ix = Math.min(a + w, o.x + o.w) - Math.max(a, o.x), iy = Math.min(b + h, o.y + o.h) - Math.max(b, o.y); if (ix > 0 && iy > 0) p += 24 + ix * iy * .05; });
      G.C.forEach(function (k) { if (k.px > a - 5 && k.px < a + w + 5 && k.py > b - 5 && k.py < b + h + 5) p += 4; });
      if (p < cost) { cost = p; bun = [a, b]; }
    });
    return bun;
  }
  function texte() {
    var i = 0, ocupat = zone.slice(), u = G.P[G.n - 1];
    if (D.hasData) {
      G.trepte.forEach(function (v) { var q = pj(G.ax, G.Y(v), 0); if (q[1] >= sus + 4) pune(i++, 'v', scurt(v), q[0] + 11, q[1]); });
      G.date.forEach(function (d) {
        var q = pj(G.P[d].x, 0, -.2), x = lim(q[0], 28, W - 28), y = Math.min(q[1] + 6, Hg - 11);
        pune(i++, 'z', G.P[d].et, x, y); ocupat.push({ x: x - 27, y: y - 10, w: 54, h: 20 });
      });
      ocupat.push({ x: u.px - 22, y: u.py - 22, w: 44, h: 44 }, { x: pj(G.ax, 0, 0)[0] - 3, y: 0, w: W, h: Hg });
      [[G.im, 'sus', 'maxim'], [G.il, 'jos', 'minim']].forEach(function (r, k) {
        if (r[0] < 0) return; var p = G.P[r[0]], s = pune(i++, 'e ' + r[1], T(r[2]) + ' ' + scurt(p.v), 0, 0), m = G.mari[k] || (G.mari[k] = [s.offsetWidth, s.offsetHeight]), q = aseaza(m[0], m[1], p.px, p.py, 13, ocupat);
        s.style.transform = 'translate(' + Math.round(q[0]) + 'px,' + Math.round(q[1]) + 'px)'; ocupat.push({ x: q[0], y: q[1], w: m[0], h: m[1] });
      });
    }
    for (; i < etich.length; i++) etich[i].hidden = true;
  }
  /* textele care nu țin de unghi: descrierea pentru cititoarele de ecran, casetele și indiciul de rotire */
  function numeste() {
    var u = G.P[G.n - 1], a = T('Profit net') + (D.hasData ? ': ' + bani(u.v) : ''), g = zone.filter(function (z) { return z.r; })[0], h = zone.filter(function (z) { return !z.r; })[0];
    if (G.im >= 0) a += ', ' + T('maxim') + ' ' + bani(G.P[G.im].v); if (G.il >= 0) a += ', ' + T('minim') + ' ' + bani(G.P[G.il].v);
    rad.setAttribute('aria-label', a); lProfit.textContent = T('Profit'); lBilet.textContent = T('Bilet');
    indiciu.textContent = T('Trage ca să rotești graficul'); indiciu.hidden = !(D.hasData && g && g.x - (h ? h.x + h.w : 0) > 270);
    if (!indiciu.hidden) indiciu.style.transform = 'translate(' + (g.x - 16) + 'px,' + Math.round(g.y + g.h / 2) + 'px)';
  }

  /* ───────── valorile biletului ales ───────── */
  function apropiat(x) { var b = 0, d = 1e9; G.P.forEach(function (p, i) { var q = Math.abs(p.px - x); if (q < d) { d = q; b = i; } }); return b; }
  function arata(i) {
    if (!G || !D.hasData) return; i = lim(i, 0, G.n - 1); if (i === ales) return; ales = i;
    var p = G.P[i], j = peLinie(G.F, p.px), q;
    zi.textContent = p.et === 'START' ? T('Început') : p.et; vProfit.textContent = bani(p.v); rBilet.hidden = !i;
    if (i) { vBilet.textContent = bani(p.pnl); rBilet.className = 'gp-bilet ' + (p.pnl < 0 ? 'jos' : 'sus'); }
    mira.style.transform = 'translate(' + p.px.toFixed(1) + 'px,' + sus + 'px) scaleY(' + (Math.max(1, j - sus) / 100).toFixed(3) + ')';
    nod.style.transform = 'translate(' + p.px.toFixed(1) + 'px,' + p.py.toFixed(1) + 'px)';
    q = aseaza(info.offsetWidth, info.offsetHeight, p.px, p.py, 20, zone); info.style.transform = 'translate(' + Math.round(q[0]) + 'px,' + Math.round(q[1]) + 'px)';
    rad.classList.add('gp-arata');
  }
  function ascunde() { ales = -1; clearTimeout(tap); rad.classList.remove('gp-arata'); }

  /* ───────── luminile în mișcare ───────── */
  function opreste() { anim.concat(intrari).forEach(function (a) { try { a.cancel(); } catch (er) {} }); anim = []; intrari = []; fx.textContent = ''; rad.classList.remove('gp-intra'); }
  function pauza() { rad.classList.toggle('gp-stop', !vizibil); anim.forEach(function (a) { if (!vizibil) a.pause(); else if (a.playState === 'paused') a.play(); }); }
  function la(x, y) { return 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'; }
  /* intrarea: lumina scrie curba de la primul bilet la ultimul */
  function intrare() {
    opreste(); var C = G.C, u = C.length - 1, x0 = C[0].px, x1 = C[u].px, rar = Math.max(1, Math.floor(C.length / 90)), pasi = [], ult = 0;
    var o = { duration: lim(760 + G.n * 22, 950, 1500), delay: prima ? 320 : 60, easing: 'cubic-bezier(.5,.05,.2,1)', fill: 'backwards' }, cap = el('i', 'gp-cap', fx), a; prima = false;
    C.forEach(function (p, i) { if (i % rar && i !== u) return; ult = i === u ? 1 : lim((p.px - x0) / (x1 - x0), ult, 1); pasi.push({ offset: ult, transform: la(p.px, p.py) }); });
    rad.classList.add('gp-intra');
    a = cvC.animate([{ clipPath: 'inset(0px ' + (W - x0).toFixed(1) + 'px 0px 0px)' }, { clipPath: 'inset(0px ' + (W - x1).toFixed(1) + 'px 0px 0px)' }], o);
    intrari = [a, cap.animate(pasi, o), cap.animate([{ opacity: 0, offset: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .95 }, { opacity: 0, offset: 1 }], o)];
    a.onfinish = function () { opreste(); aprinde = true; porneste(); };
  }
  /* bucla: un impuls aleargă pe curbă cu coada după el, luminează perdeaua și podeaua, iar la capăt aprinde farul și undele */
  function efecte() {
    var C = G.C, u = C.length - 1, lung = [0], K = [], u1 = G.P[G.n - 1], jos = peLinie(G.F, u1.px), foc = aprinde, i, j, k = 0, q, n, h, tot, mers, timp, F, N, drum, bucla;
    opreste(); aprinde = false;
    for (i = 1; i <= u; i++) lung[i] = lung[i - 1] + Math.sqrt(Math.pow(C[i].px - C[i - 1].px, 2) + Math.pow(C[i].py - C[i - 1].py, 2));
    tot = lung[u] || 1; mers = lim(tot / 320, 1.5, 3.4); timp = mers + 2.3; F = mers / timp; N = lim(u, 2, 72); bucla = { duration: timp * 1000, iterations: Infinity };
    for (j = 0; j <= N; j++) {                                                                   // puncte la distanțe egale pe curbă, deci viteză constantă
      while (k < u - 1 && lung[k + 1] < tot * j / N) k++;
      q = lim((tot * j / N - lung[k]) / (lung[k + 1] - lung[k] || 1), 0, 1); K.push([C[k].px + (C[k + 1].px - C[k].px) * q, C[k].py + (C[k + 1].py - C[k].py) * q]);
    }
    function cale(fn) { var r = K.map(function (p, i) { return { offset: i / N * F, transform: fn(p[0], p[1]) }; }); r.push({ offset: 1, transform: r[N].transform }); return r; }
    function pe(nume, cadre, dupa, al) {
      var x = el('i', nume, fx), t = { duration: bucla.duration, iterations: Infinity, delay: dupa };
      anim.push(x.animate(cadre, t), x.animate([{ opacity: 0, offset: 0 }, { opacity: al, offset: F * .07 }, { opacity: al, offset: F * .95 }, { opacity: 0, offset: F }, { opacity: 0, offset: 1 }], t)); return x;
    }
    function fix(nume, x, y, cadre, t) { var s = el('i', nume, fx); s.style.left = x.toFixed(1) + 'px'; s.style.top = y.toFixed(1) + 'px'; if (cadre) anim.push(s.animate(cadre, t)); return s; }
    pe('gp-podea', cale(function (x) { return la(x, peLinie(G.F, x)); }), 0, .9);
    pe('gp-scan', cale(function (x, y) { return la(x, y) + ' scaleY(' + ((peLinie(G.Z, x) - y) / 100).toFixed(3) + ')'; }), 0, .85);
    drum = cale(la); for (i = 6; i > 0; i--) pe('gp-coada', drum, i * 38, .86 - i * .1).style.setProperty('--m', (1.06 - i * .11).toFixed(2));
    pe('gp-cap', drum, 0, 1);
    fix('gp-inima', u1.px, u1.py);
    fix('gp-far', u1.px, u1.py, [{ offset: 0, opacity: 0, transform: 'scale(.6)' }, { offset: F - .015, opacity: 0, transform: 'scale(.6)' }, { offset: F + .03, opacity: 1, transform: 'scale(1.15)' }, { offset: F + .24, opacity: 0, transform: 'scale(.9)' }, { offset: 1, opacity: 0, transform: 'scale(.6)' }], bucla);
    [0, .07].forEach(function (d) { fix('gp-unda', u1.px, jos, [{ offset: 0, opacity: 0, transform: 'scale(.12)' }, { offset: F + d, opacity: 0, transform: 'scale(.12)' }, { offset: F + d + .02, opacity: .9, transform: 'scale(.2)' }, { offset: F + d + .3, opacity: 0, transform: 'scale(1)' }, { offset: 1, opacity: 0, transform: 'scale(1)' }], bucla); });
    if (foc) fix('gp-far', u1.px, u1.py, [{ offset: 0, opacity: 0, transform: 'scale(.4)' }, { offset: .25, opacity: 1, transform: 'scale(1.3)' }, { offset: 1, opacity: 0, transform: 'scale(.9)' }], { duration: 950, easing: 'ease-out' });
    /* praf de lumină care se ridică din perdea; pe plăcile video care nu țin pasul lipsește */
    if (!(window.rgMotion && rgMotion.incet)) for (i = 0, n = mic ? 5 : 10; i < n; i++) {
      q = K[Math.round(N * (.1 + .86 * i / (n - 1)))]; h = peLinie(G.Z, q[0]) - q[1];
      j = fix('gp-fir', q[0] + Math.sin(i * 7.3) * 14, q[1] + h * (.35 + .5 * Math.abs(Math.sin(i * 3.1))));
      j.style.setProperty('--t', (5 + i * 37 % 40 / 10).toFixed(1) + 's'); j.style.setProperty('--d', (-i * 1.37).toFixed(2) + 's'); j.style.setProperty('--m', (.7 + i * 13 % 7 / 10).toFixed(2));
    }
    pauza();
  }
  function porneste() {
    if (!G || stricat) return;
    try {
      if (!merge() || !D.hasData) { deIntrat = false; opreste(); return; }
      if (rafM) return;                                                                          // la sfârșitul rotirii, cadru() cheamă din nou
      if (H.dataset.stare === 'login' || H.hasAttribute('data-schelet')) { opreste(); return; }  // cardul încă nu se vede
      if (deIntrat) { if (destul) { deIntrat = false; intrare(); } return; }
      if (vizibil && !intrari.length && !anim.length) efecte();
    } catch (er) { console.error('[grafic]', er); faraFx = true; opreste(); }                       // fără animații, desenul rămâne întreg
  }

  /* ───────── redesenarea ───────── */
  function cere() { if (!cer) cer = requestAnimationFrame(refa); }
  function refa() {
    cer = 0; if (!D || !gazda || stricat || rad.clientWidth < 160 || rad.clientHeight < 120) return;    // pagina e ascunsă: ResizeObserver anunță când apare
    try {
      culori(); masoara();
      var k = [W, Hg, dpr, D.cur, D.locale, serie, T('maxim'), T('Profit'), JSON.stringify(zone), cul.alb, cul.lum, cul.ros, cul.n, cul.k, D.points.map(function (p) { return p.label; }).join()].join('|');
      if (k !== cheie) { cheie = k; if (intrari.length) deIntrat = true; opreste(); ascunde(); construieste(); deseneaza(); numeste(); }
    } catch (er) { rezerva(er); return; }
    porneste();
  }
  /* desenul a dat greș: rămâne graficul simplu al aplicației */
  function rezerva(er) {
    console.error('[grafic]', er); stricat = true; try { opreste(); } catch (x) {} rad.remove(); panza.style.display = '';
    if (typeof window.updateChart === 'function') try { window.updateChart(); } catch (x) { console.error('[grafic]', x); }
  }

  /* ───────── rotirea ───────── */
  function roteste() { if (rafM) return; tPrec = performance.now(); deIntrat = false; opreste(); ascunde(); rad.classList.add('gp-tras'); rafM = requestAnimationFrame(cadru); }
  function cadru(t) {
    rafM = 0; if (stricat || !G) return;
    var dt = lim((t - tPrec) / 1000, .001, .05), vechi = yaw; tPrec = t;
    if (!tras && vit) { baza = lim(baza + vit * dt, -ROTIRE, ROTIRE); vit *= Math.pow(.03, dt); if (Math.abs(vit) < .03) vit = 0; }
    yaw += (baza - yaw) * Math.min(1, dt * 16); if (Math.abs(baza - yaw) < .0012) yaw = baza;
    if (yaw !== vechi) try { deseneaza(); } catch (er) { rezerva(er); return; }
    if (tras || vit || yaw !== baza) rafM = requestAnimationFrame(cadru);
    else { rad.classList.remove('gp-tras'); porneste(); }
  }
  function apasa(ev) { if (ev.button || !G || !D.hasData) return; tras = { id: ev.pointerId, x0: ev.clientX, x: ev.clientX, t: performance.now(), mutat: false }; vit = 0; try { rad.setPointerCapture(ev.pointerId); } catch (er) {} }
  function muta(ev) {
    if (!G) return;
    if (!tras) { if (ev.pointerType === 'mouse') arata(apropiat(ev.offsetX)); return; }
    if (ev.pointerId !== tras.id) return; var acum = performance.now(), dx = ev.clientX - tras.x;
    if (!tras.mutat) { if (Math.abs(ev.clientX - tras.x0) < 5) return; tras.mutat = true; rad.classList.add('gp-stie'); }
    baza = lim(baza - dx * .0042, -ROTIRE, ROTIRE); vit = lim(-dx * .0042 / Math.max(.008, (acum - tras.t) / 1000), -2, 2) * .5; tras.x = ev.clientX; tras.t = acum; roteste();
  }
  function ridica(ev) {
    if (!tras || ev.pointerId !== tras.id) return; var tr = tras; tras = null;
    if (tr.mutat) { if (ev.type !== 'pointerup' || performance.now() - tr.t > 90) vit = 0; roteste(); return; }
    if (ev.type === 'pointerup' && ev.pointerType !== 'mouse') { arata(apropiat(ev.offsetX)); clearTimeout(tap); tap = setTimeout(ascunde, 4200); }
  }
  function tasta(ev) {
    if (!G || !D.hasData) return; var k = ev.key, u = G.n - 1, i = ales < 0 ? u : ales;
    if (k === 'Escape') { ascunde(); return; }
    if (k === 'ArrowLeft') i = ales < 0 ? u : i - 1; else if (k === 'ArrowRight') i = ales < 0 ? u : i + 1; else if (k === 'Home') i = 0; else if (k === 'End') i = u; else return;
    ev.preventDefault(); arata(i);
  }

  /* ───────── montarea ───────── */
  function monteaza(p) {
    if (stricat) return false; if (gazda) return true; if (!p || !p.parentNode) return false;
    rad = el('div', 'gp'); cvF = el('canvas', 'gp-fundal', rad); cvC = el('canvas', 'gp-curba', rad); f = cvF.getContext('2d'); c = cvC.getContext('2d'); if (!f || !c) return false;
    fx = el('div', 'gp-fx', rad); mira = el('div', 'gp-mira', rad); txt = el('div', 'gp-text', rad); nod = el('div', 'gp-nod', rad); indiciu = el('div', 'gp-indiciu', rad); indiciu.hidden = true;
    [cvF, cvC, fx, mira, txt, nod, indiciu].forEach(function (x) { x.setAttribute('aria-hidden', 'true'); });
    info = el('div', 'gp-info', rad); info.setAttribute('aria-live', 'polite'); zi = el('span', 'gp-zi', info);
    var a = el('p', 'gp-prof', info); lProfit = el('span', '', a); vProfit = el('b', '', a); rBilet = el('p', 'gp-bilet', info); lBilet = el('span', '', rBilet); vBilet = el('b', '', rBilet);
    rad.tabIndex = 0; rad.setAttribute('role', 'group'); rad.setAttribute('data-no-i18n', '');
    panza = p; gazda = p.parentNode; p.style.display = 'none'; gazda.appendChild(rad);

    rad.addEventListener('pointerdown', apasa); rad.addEventListener('pointermove', muta); rad.addEventListener('pointerup', ridica); rad.addEventListener('pointercancel', ridica); rad.addEventListener('lostpointercapture', ridica);
    rad.addEventListener('pointerleave', function (ev) { if (ev.pointerType === 'mouse' && !tras) ascunde(); });
    rad.addEventListener('dblclick', function () { if (!G || !D.hasData) return; baza = UNGHI; vit = 0; roteste(); });
    rad.addEventListener('keydown', tasta); rad.addEventListener('blur', ascunde);
    rad.addEventListener('focus', function () { var v = false; try { v = rad.matches(':focus-visible'); } catch (er) {} if (v && G) arata(G.n - 1); });

    if (window.ResizeObserver) { var ro = new ResizeObserver(cere), cap = gazda.parentNode.querySelector('.pc-head'); ro.observe(rad); if (cap) [].forEach.call(cap.children, function (b) { ro.observe(b); }); }
    else window.addEventListener('resize', cere);
    if (window.IntersectionObserver) new IntersectionObserver(function (L) { var x = L[L.length - 1]; vizibil = x.isIntersecting; destul = x.intersectionRatio >= .2; pauza(); porneste(); }, { threshold: [0, .2] }).observe(rad);
    if (window.MutationObserver) new MutationObserver(cere).observe(H, { attributes: true, attributeFilter: ['data-tema', 'data-stare', 'data-schelet', 'data-fara-efecte'] });
    if (redus.addEventListener) redus.addEventListener('change', cere);
    document.addEventListener('change', function (ev) { if (ev.target && ev.target.id === 'langSelect') setTimeout(cere, 60); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { cheie = ''; cere(); });      // etichetele se măsoară cu literele adevărate
    return true;
  }

  window.rgProfit3D = {
    supported: function () { if (stricat) return false; try { return !!document.createElement('canvas').getContext('2d'); } catch (er) { return false; } },
    mount: monteaza,
    set: function (d) {
      D = d; var s = (d.hasData ? 1 : 0) + '|' + d.points.map(function (p) { return (+p.cum).toFixed(2); }).join('|');
      if (s !== serie) { serie = s; deIntrat = true; }
      cere();
    }
  };
})();
