/* calcul.js — matematica site-ului, fără nimic legat de pagină: verdictul, marja cotelor, biletele combinate.
   Se testează cu: node tools/test-calcul.mjs. Explicațiile pentru cititori sunt pe pagina „Surse și metodă”. */
(function (g) {
'use strict';
/* fiecare selecție costă în medie 5% din miză (pe meciurile reale din „Dovada”: 3,4% la favorite, 6,3% la întâmplare) */
var COST = 0.05;
/* pentru cine completează singur: câte selecții are biletul obișnuit și ce cotă totală are de regulă */
var FEL = { simplu: { sel: 1, cota: 1.9 }, scurt: { sel: 2.5, cota: 4 }, mediu: { sel: 5, cota: 14 }, lung: { sel: 8, cota: 70 } };

function intoarce(sel) { return Math.pow(1 - COST, sel); }                         // cât se întoarce în medie dintr-un leu pus pe un bilet cu „sel” selecții
function sansa(sel, cota) { return Math.min(0.97, intoarce(sel) / cota); }        // șansa reală a biletului, la cota aceea

/* câte bilete câștigă un jucător care alege la întâmplare: distribuția binomială, calculată pornind din vârf ca să nu se piardă cifre */
function binomial(n, p) {
  var f = new Float64Array(n + 1), v = Math.min(n, Math.floor((n + 1) * p)), i, s = 0; f[v] = 1;
  for (i = v; i < n; i++) f[i + 1] = f[i] * (n - i) / (i + 1) * p / (1 - p);
  for (i = v; i > 0; i--) f[i - 1] = f[i] * i / (n - i + 1) * (1 - p) / p;
  for (i = 0; i <= n; i++) s += f[i]; for (i = 0; i <= n; i++) f[i] /= s;
  return f;
}
/* bilete egale: n bilete, miză totală, cotă, selecții, suma primită înapoi */
function dinTotaluri(n, mizat, primit, cota, sel) {
  var p = sansa(sel, cota), f = binomial(n, p), miza = mizat / n, net = function (k) { return miza * cota * k - mizat; };
  var prag = Math.floor(primit / (miza * cota) + 1e-9), a = 0, b = 0, plus = 0, i, q = {};
  for (i = 0; i <= n; i++) { a += f[i]; if (q.jos === undefined && a >= 0.05) q.jos = net(i); if (q.mijloc === undefined && a >= 0.5) q.mijloc = net(i); if (q.sus === undefined && a >= 0.95) q.sus = net(i); if (i >= prag) b += f[i]; if (net(i) > 0) plus += f[i]; }
  return { noroc: Math.min(1, b), plus: plus, jos: q.jos, mijloc: q.mijloc, sus: q.sus, asteptat: mizat * (p * cota - 1) };
}
/* funcția de repartiție normală (aproximarea Abramowitz-Stegun, eroare sub 0,0000001) */
function normala(z) { var t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989422804 * Math.exp(-z * z / 2), p = d * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - p : p; }
/* bilete diferite: le jucăm la întâmplare de mii de ori, la aceleași mize și cote. Generatorul are sămânță fixă: același istoric dă mereu același răspuns.
   Peste PREA_MULTE bilete, suma lor urmează curba normală, deci ajung media și abaterea */
var PREA_MULTE = 1500;
function dinBilete(bilete) {
  var n = bilete.length, mizat = 0, primit = 0, asteptat = 0, disp = 0, i, t, imul = Math.imul;
  bilete.forEach(function (b) { var p = sansa(b.sel, b.cota), c = b.miza * b.cota; mizat += b.miza; primit += b.primit; asteptat += p * c - b.miza; disp += p * (1 - p) * c * c; });
  var al = primit - mizat, r = { n: n, mizat: mizat, primit: primit, asteptat: asteptat };
  if (n > PREA_MULTE) { var ab = Math.sqrt(disp); r.noroc = 1 - normala((al - asteptat) / ab); r.plus = 1 - normala(-asteptat / ab); r.jos = asteptat - 1.644854 * ab; r.mijloc = asteptat; r.sus = asteptat + 1.644854 * ab; return r; }
  var T = Math.max(4000, Math.min(20000, Math.floor(6e6 / n))), net = new Float64Array(T), s = 20261226, x, sub = 0, minus = 0;
  bilete.forEach(function (b) { var p = sansa(b.sel, b.cota) * 4294967296, cu = b.miza * b.cota - b.miza, fara = -b.miza; for (t = 0; t < T; t++) { s = s + 0x6D2B79F5 | 0; x = imul(s ^ s >>> 15, 1 | s); x = x + imul(x ^ x >>> 7, 61 | x) ^ x; net[t] += ((x ^ x >>> 14) >>> 0) < p ? cu : fara; } });
  net.sort(); for (i = 0; i < T; i++) { if (net[i] < al - 1e-6) sub++; if (net[i] <= 1e-9) minus++; }
  r.noroc = (T - sub) / T; r.plus = (T - minus) / T; r.jos = net[Math.floor(T * .05)]; r.mijloc = net[Math.floor(T * .5)]; r.sus = net[Math.floor(T * .95)];
  return r;
}

/* semnele de pierdere a controlului. grav: ajunge un singur „uneori”. Restul contează împreună */
var SEMNE = [
  { id: 'nevoie', grav: true }, { id: 'imprumut', grav: true }, { id: 'oprire', grav: true },
  { id: 'recuperare' }, { id: 'ascuns' }, { id: 'marire' }, { id: 'stare' }, { id: 'lipsa' }
];
function semne(r) {   // r = { id: 0 niciodată, 1 uneori, 2 des }
  var grave = [], altele = [], total = 0, fara = 0;
  SEMNE.forEach(function (x) { var v = r ? r[x.id] : undefined; if (v === undefined || v === null) { fara++; return; } if (!v) return; total += v; (x.grav ? grave : altele).push(x.id); });
  return { grave: grave, altele: altele, total: total, fara: fara, opreste: grave.length > 0 || total >= 4 };
}

/* d: { n, mizat, primit, fel, cota, luni, venit, raspunsuri } sau { bilete, luni, venit, raspunsuri } */
function verdict(d) {
  var c, n, mizat, primit, s = semne(d.raspunsuri), luni = Math.max(1, d.luni || 1);
  if (d.bilete) { c = dinBilete(d.bilete); n = c.n; mizat = c.mizat; primit = c.primit; }
  else { var f = FEL[d.fel] || FEL.simplu; n = d.n; mizat = d.mizat; primit = d.primit; c = dinTotaluri(n, mizat, primit, d.cota || f.cota, f.sel); }
  var net = primit - mizat, r = { n: n, mizat: mizat, primit: primit, net: net, randament: net / mizat, noroc: c.noroc, plus: c.plus, jos: c.jos, mijloc: c.mijloc, sus: c.sus, asteptat: c.asteptat, luni: luni, semne: s };
  r.peLuna = net / luni; r.mizaLunara = mizat / luni; r.costAnual = -c.asteptat / luni * 12;
  r.dinVenit = d.venit > 0 && net < 0 ? -r.peLuna / d.venit : null;
  r.cod = s.opreste ? 'semne' : r.dinVenit !== null && r.dinVenit > 0.1 ? 'venit' : net < 0 ? 'pierdere' : net > 0 && n >= 300 && c.noroc <= 0.01 ? 'rar' : 'noroc';
  return r;
}

/* marja unei piețe, din cotele tuturor rezultatelor posibile */
function marja(cote) { var s = cote.reduce(function (a, o) { return a + 1 / o; }, 0); return { suma: s, marja: s - 1, inapoi: 1 / s, sanse: cote.map(function (o) { return 1 / o / s; }) }; }
/* un bilet cu „sel” selecții la aceeași cotă */
function bilet(sel, cota) { var t = Math.pow(cota, sel); return { cota: t, sansa: Math.min(1, intoarce(sel) / t), inapoi: intoarce(sel) }; }

/* cifrele scrise cu altă tastatură (arabă, persană, hindi) → 0–9; cifrele stau mereu la rând în Unicode, deci valoarea este distanța până la zero */
function cifre(t) { return String(t).replace(/[^\x00-\x7f]/g, function (c) { if (!/\p{Nd}/u.test(c)) return c; var k = c.charCodeAt(0), v = 0; while (v < 9 && /\p{Nd}/u.test(String.fromCharCode(k - v - 1))) v++; return v; }); }
/* „1.250,50”, „1250.5”, „1 250” → număr; gol sau altceva → NaN. punct: limba paginii scrie zecimalele cu punct, deci „2,400” înseamnă două mii patru sute */
function numar(t, punct) {
  t = cifre(t).replace(/[\s\u00a0\u202f'’٬]|lei|ron/gi, '').replace(/٫/g, ',');
  if (punct && /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, '');
  else if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  return /^\d+(\.\d+)?$/.test(t) ? parseFloat(t) : NaN;
}

var api = { COST: COST, FEL: FEL, SEMNE: SEMNE, intoarce: intoarce, binomial: binomial, dinTotaluri: dinTotaluri, dinBilete: dinBilete, semne: semne, verdict: verdict, marja: marja, bilet: bilet, cifre: cifre, numar: numar };
if (typeof module === 'object' && module.exports) module.exports = api; else g.RGCalcul = api;
})(typeof window === 'undefined' ? globalThis : window);
