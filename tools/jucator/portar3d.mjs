/* portar3d.mjs — modelul portarului desenat în timp real: node tools/jucator/portar3d.mjs
   corp și echipament → schelet redus (24 de oase), ponderi, mai puține triunghiuri, umbra din pliuri → public/assets/scena/portar.bin
   Mișcarea și desenul sunt în public/assets/scena/portar.js; pozițiile-cheie vin din portar.mjs. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { v3, m3, Camp, normale, vecini, netezeste } from './baza.mjs'; import { incarca, schelet, imbraca } from './corp.mjs'; import { croieste } from './haine.mjs';
import { ponderi, triunghiuri } from './simulare.mjs'; import { jambiere, ghete, par, guler, alege } from './restul.mjs';
import { CADRE, oase } from './portar.mjs'; import { coace } from './coace.mjs'; import { codeaza } from './codec.mjs'; import { simplifica } from './simplifica.mjs';
const { sub, cross, norm } = v3, EU = fileURLToPath(import.meta.url), RAD = path.resolve(path.dirname(EU), '../..'), t0 = Date.now(), log = x => console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s ', x);

/* ── părțile (aceleași ca la cadrele din portar.mjs) ── */
const C = incarca(path.join(path.dirname(EU), 'sursa')), H = croieste(C, { larg: 1.1, maneca: 1.0 }), body = Uint32Array.from(C.G.body);
const os = re => new Set(C.ord.map((n, i) => re.test(n) ? i : -1)), brat = os(/upperarm|lowerarm/), mana = os(/wrist|metacarpal|finger/), cat = (i, s) => C.S[i].reduce((x, [b, w]) => x + (s.has(b) ? w : 0), 0);
const eMana = i => cat(i, mana) > .55, eBrat = i => cat(i, brat) + cat(i, mana) > .5, T = H.tricou, S = H.sort, y0 = i => C.P[i * 3 + 1];
const aco = (() => { const c = .05, Mx = new Map(), Q = (x, y, z) => `${Math.floor(x / c)},${Math.floor(y / c)},${Math.floor(z / c)}`, pune = (M, lim) => { for (let i = 0; i < M.P.length / 3; i++) { const p = [M.P[i * 3], M.P[i * 3 + 1], M.P[i * 3 + 2]]; if (lim(M.margine(p))) (Mx.get(Q(...p)) || Mx.set(Q(...p), []).get(Q(...p))).push(p); } };
  pune(T, m => m.guler > .035 && m.tiv > .10 && m.maneca > .05); pune(S, m => m.tiv > .13 && m.talie > 0);
  return i => { const x = C.P[i * 3], y = C.P[i * 3 + 1], z = C.P[i * 3 + 2]; if (y < .455) return true; let b = 9; for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) for (const v of Mx.get(Q(x + p * c, y + q * c, z + r * c)) || []) b = Math.min(b, Math.hypot(v[0] - x, v[1] - y, v[2] - z)); return b < .045; }; })(), asc = new Map(), ac = i => { if (!asc.has(i)) asc.set(i, aco(i)); return asc.get(i); };
const piele = alege(C.P, body, (a, b, c) => !(eBrat(a) || eBrat(b) || eBrat(c)) && !(ac(a) && ac(b) && ac(c)));
const umfla = (M, g) => { const N = normale(M.P, M.T), Q = M.P.slice(); for (let i = 0; i < Q.length; i++) Q[i] += N[i] * g; return Q; };
const margineMm = M => { const n = M.P.length / 3, E = new Map(); for (let i = 0; i < M.T.length; i += 3) for (let k = 0; k < 3; k++) { const a = M.T[i + k], b = M.T[i + (k + 1) % 3], q = a < b ? a * 1e6 + b : b * 1e6 + a; E.set(q, (E.get(q) || 0) + 1); }
  const B = new Set(); for (const [q, c] of E) if (c === 1) { B.add(Math.floor(q / 1e6)); B.add(q % 1e6); }
  const L = [...B]; return Uint8Array.from({ length: n }, (_, i) => { let d = 1; for (const j of L) d = Math.min(d, Math.hypot(M.P[i * 3] - M.P[j * 3], M.P[i * 3 + 1] - M.P[j * 3 + 1], M.P[i * 3 + 2] - M.P[j * 3 + 2])); return Math.min(255, Math.round(d * 4000)); }); };
const margineHaina = M => Uint8Array.from({ length: M.P.length / 3 }, (_, i) => { const m = M.margine([M.P[i * 3], M.P[i * 3 + 1], M.P[i * 3 + 2]]); return Math.max(0, Math.min(255, Math.round((M.mar[i] ? 0 : Math.min(m.guler ?? 9, m.tiv ?? 9, m.maneca ?? 9, m.talie ?? 9)) * 4000))); });
const maneci = alege(C.P, body, (a, b, c) => eBrat(a) && eBrat(b) && eBrat(c) && !(eMana(a) && eMana(b) && eMana(c))), manusi = alege(C.P, body, (a, b, c) => eMana(a) && eMana(b) && eMana(c));
const me = margineMm(maneci), ge = margineMm(manusi); maneci.P = umfla(maneci, .004); manusi.P = umfla(manusi, .0085);
const J = jambiere(C, C.P), [g1a, g2a] = ghete(C, C.P), hr = par(C, C.P, .014);
const una = (...L) => { let n = 0; const P2 = [], X = []; for (const m of L) { P2.push(...m.P); for (const t of m.T) X.push(t + n); n += m.P.length / 3; } return { P: Float32Array.from(P2), T: Uint32Array.from(X) }; }, Gh = una(g1a, g2a);
const K0 = Camp.din(C.P, triunghiuri(C, i => y0(i) > .42 && y0(i) < 1.68 && !eMana(i)), .009, .027), gl0 = guler(T, T.P, K0);
/* ochii și genele modelului: stau prinse de cap */
const ochi = alege(C.P, Uint32Array.from([...C.G['helper-l-eye'], ...C.G['helper-r-eye']]), () => true), gene = alege(C.P, Uint32Array.from([...C.G['helper-l-eyelashes-2'], ...C.G['helper-r-eyelashes-2']]), () => true), peCap = M => Array.from({ length: M.P.length / 3 }, () => [[C.ord.indexOf('head'), 1]]);
log('croiala');
/* [nume, material, puncte, triunghiuri, ponderi, date pe punct, triunghiuri după reducere, se netezește] */
const parti = [['tricou', 0, T.P, T.T, ponderi(C, T.P, 9), margineHaina(T), 9000, 1], ['guler', 1, gl0.P, gl0.T, ponderi(C, gl0.P, 12), null, 900, 1], ['sort', 2, S.P, S.T, ponderi(C, S.P, 9), margineHaina(S), 4200, 1],
  ['piele', 3, piele.P, piele.T, [...piele.O].map(i => C.S[i]), null, 9500, 0], ['maneci', 7, maneci.P, maneci.T, [...maneci.O].map(i => C.S[i]), me, 2200, 0], ['manusi', 8, manusi.P, manusi.T, [...manusi.O].map(i => C.S[i]), ge, 3400, 0],
  ['jambiere', 4, J.P, J.T, ponderi(C, J.P), null, 1800, 0], ['ghete', 5, Gh.P, Gh.T, ponderi(C, Gh.P), null, 4200, 0], ['par', 6, hr.P, hr.T, ponderi(C, hr.P), hr.h, 2200, 0], ['ochi', 9, ochi.P, ochi.T, peCap(ochi), null, 900, 0], ['gene', 10, gene.P, gene.T, peCap(gene), null, 900, 0]]
  .map(([nume, mat, P, Tr, W, e, tinta, net]) => ({ nume, mat, P: Float32Array.from(P), T: Uint32Array.from(Tr), W, e, tinta, net }));

/* ── degetele stau puțin îndoite tot timpul, ca la prins: forma se trece direct în mănuși ── */
const rot0 = oase(C, CADRE[0]), deg = Object.fromEntries(Object.entries(rot0).filter(([n]) => n.startsWith('finger'))), Md = schelet(C, deg);
for (const q of parti) q.P = imbraca(q.P, q.W, C, Md);

/* ── scheletul redus: doar oasele care se rotesc; celelalte merg odată cu părintele lor ── */
const OASE = ['root', 'spine04', 'spine02', 'spine01', 'neck01', 'head']; for (const s of ['L', 'R']) for (const n of ['upperleg01', 'lowerleg01', 'foot', 'clavicle', 'upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist']) OASE.push(n + '.' + s);
const sus = n => { while (n && !OASE.includes(n)) n = C.B[n].p; return n || 'root'; }, redus = C.ord.map(n => OASE.indexOf(sus(n)));
const oaseX = OASE.map(n => { let p = C.B[n].p; return { p: n === 'root' ? -1 : OASE.indexOf(sus(p)), a: C.B[n].a.map(v => +v.toFixed(5)) }; });

/* ── ponderile: patru oase pe punct; la haine se netezesc, ca să nu facă cute la încheieturi ── */
for (const q of parti) {
  let W = q.W.map(s => { const m = new Map(); for (const [b, w] of s) m.set(redus[b], (m.get(redus[b]) || 0) + w); return m; });
  if (q.net) { const V = vecini(q.P.length / 3, q.T); for (let it = 0; it < 4; it++) W = W.map((m, i) => { if (!V[i].length) return m; const r = new Map([...m].map(([b, w]) => [b, w * .5])); for (const j of V[i]) for (const [b, w] of W[j]) r.set(b, (r.get(b) || 0) + w * .5 / V[i].length); return r; }); q.P = netezeste(q.P, V, 1, .4); }
  q.W4 = W.map(m => { const L = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4); while (L.length < 4) L.push([L[0][0], 0]); const t = L.reduce((s, x) => s + x[1], 0) || 1; const g = L.map(x => Math.round(x[1] / t * 255)); g[0] += 255 - g.reduce((a, b) => a + b, 0); return L.map((x, i) => [x[0], g[i]]); });
}

/* ── cât cer vede fiecare punct în poziția de repaus (pliurile); umbrele dintre mâini, trunchi și picioare se calculează în timp real ── */
const plase = parti.map(q => { let P = q.P; if (q.mat === 6) { const N = normale(q.P, q.T); P = q.P.map((v, i) => v + N[i] * .012 * q.e[Math.floor(i / 3)] / 255); } return { P, T: q.T }; });
const lum = coace(plase, plase, { cer: 48, con: 1, px: .004 }); log('lumina');

/* ── mai puține triunghiuri: portarul are pe ecran cam 250 de pixeli ── */
for (const [i, q] of parti.entries()) { const r = simplifica(q.P, q.T, q.tinta); q.T = r.T; q.W4 = [...r.orig].map(j => q.W4[j]); q.e = [...r.orig].map(j => q.e ? q.e[j] : 0); q.ao = [...r.orig].map(j => lum[i].oct.cer[j]); q.P = r.P; log(`${q.nume}: ${q.P.length / 3} puncte, ${q.T.length / 3} triunghiuri`); }

/* ── punctele care ating iarba: capetele fiecărei bucăți de corp, pe toate direcțiile ── */
const extreme = OASE.map(() => Array(6).fill(null));
for (const q of parti) for (let i = 0; i < q.P.length / 3; i++) { const b = q.W4[i][0][0], p = [q.P[i * 3], q.P[i * 3 + 1], q.P[i * 3 + 2]], d = [p[0], -p[0], p[1], -p[1], p[2], -p[2]]; for (let k = 0; k < 6; k++) if (!extreme[b][k] || d[k] > extreme[b][k].d) extreme[b][k] = { d: d[k], v: [...p.map(x => +x.toFixed(4)), ...q.W4[i].flatMap(([o, w]) => [o, w])] }; }
const atinge = [...new Set(extreme.flat().filter(Boolean).map(e => JSON.stringify(e.v)))].map(s => JSON.parse(s));

/* ── datele brațelor (pentru rotația lor) și pozițiile-cheie ── */
const maini = ['L', 'R'].map(s => { const b = n => C.B[n + '.' + s], W0 = b('wrist').a, du0 = norm(sub(b('lowerarm01').a, b('upperarm01').a)), df0 = norm(sub(W0, b('lowerarm01').a)), sg = s === 'L' ? 1 : -1;
  return { du0, df0, h0: norm(cross(du0, df0)), dh0: norm(sub(b('finger3-1').a, W0)), pal0: norm(v3.mul(cross(sub(b('finger2-1').a, W0), sub(b('finger5-1').a, W0)), -sg)) }; });
const plat = q => [q.ro, q.inc, q.indoi, ...q.cap, ...[q.st, q.dr].flatMap(([f, a, k, g]) => [f, a, k, g ?? (q.inc - f + k)]), ...[...q.bs, ...q.bd].flat(), q.cl, q.ras];

const R = codeaza(parti.map(q => ({ nume: q.nume, P: q.P, T: q.T, oct: Object.fromEntries([...[0, 1, 2, 3].flatMap(k => [['i' + k, Uint8Array.from(q.W4, w => w[k][0])], ['w' + k, Uint8Array.from(q.W4, w => w[k][1])]]), ['e', Uint8Array.from(q.e)], ['ao', Uint8Array.from(q.ao)]]) })),
  { mat: Object.fromEntries(parti.map(q => [q.nume, q.mat])), oase: oaseX, maini, cadre: CADRE.map(plat), atinge });
const f = path.join(RAD, 'public/assets/scena/portar.bin'); fs.writeFileSync(f, R.gz); log(`${f}: ${(R.gz.length / 1024).toFixed(0)} KB (brut ${(R.brut.length / 1024).toFixed(0)} KB)`);
