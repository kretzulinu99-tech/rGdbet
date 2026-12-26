/* portar.mjs — portarul din poartă: node tools/jucator/portar.mjs [dosar]
   poziții (gardă, plonjon sus, plonjon jos, ridicare) → haine prinse de schelet → lumina măsurată pe fiecare cadru → portar.bin
   Cadrele se desenează apoi în browser, cu portar.html, într-o singură imagine (public/assets/scena/portar.*).
   Toate plonjoanele sunt spre stânga portarului (dreapta ecranului); pentru cealaltă parte scena întoarce imaginea în oglindă. */
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url'; import { Worker } from 'worker_threads';
import { v3, m3, Camp, normale, vecini, netezeste } from './baza.mjs'; import { incarca, schelet, imbraca } from './corp.mjs'; import { croieste } from './haine.mjs';
import { ponderi, triunghiuri } from './simulare.mjs'; import { jambiere, ghete, par, guler, alege } from './restul.mjs';
const { sub, add, mul, dot, cross, len, norm } = v3, G = Math.PI / 180, inv = m3.tr;
const EU = fileURLToPath(import.meta.url), H0 = 1.0;                             // bazinul stă la înălțimea asta în toate cadrele desenate

/* ── pozițiile ── unghiuri în grade. ro = înclinarea spre stânga lui (0 drept, 90 culcat), inc = aplecare în față, indoi = îndoire laterală,
   cap = [întoarcere, aplecare, înclinare], picior = [ridicat în față, depărtat, genunchi îndoit, gleznă (vârful în sus) sau null = talpa pe iarbă],
   brat = [braț, antebraț, palmă] ca direcții față de trunchi (x = stânga lui, y = spre cap, z = în față), cl = umăr ridicat */
const P = (ro, inc, indoi, cap, st, dr, bs, bd, cl = 6, ras = 0) => ({ ro, inc, indoi, cap, st, dr, bs, bd, cl, ras });
const B_GARDA = (y = 0) => [[.66, -.66 + y, .34], [.42, .02 + y, .90], [-.30, .02, .95]];
const oglinda = b => b.map(v => [-v[0], v[1], v[2]]);
const garda = (k, br = 0) => P(0, 15 + k * 3, 0, [0, -13, 0], [34 + k * 9, 14, 46 + k * 16, null], [34 + k * 9, 14, 46 + k * 16, null], B_GARDA(br), oglinda(B_GARDA(br)), 5);
export const CADRE = [
  /* 0–3: gardă, cu un mic salt pe vârfuri */
  garda(0, .04), garda(.55), garda(1.1, -.04), garda(.55, .08),
  /* 4–13: plonjon sus, spre stânga lui */
  P(5, 16, 3, [20, -12, 4], [50, 18, 76, null], [30, 22, 42, null], [[.60, -.72, .34], [.50, -.18, .85], [-.2, 0, .98]], [[-.14, -.90, .42], [.55, -.12, .83], [.25, 0, .97]], 4),
  P(18, 11, 10, [26, -12, 8], [32, 20, 56, null], [20, 28, 36, 0], [[.80, -.20, .34], [.70, .36, .62], [.1, -.2, .97]], [[.14, -.40, .91], [.74, .34, .58], [.1, -.1, .99]], 10),
  P(33, 6, 14, [30, -12, 14], [8, 10, 18, -34], [44, 10, 78, -10], [[.62, .72, .30], [.44, .86, .26], [.05, -.1, .99]], [[.40, .52, .76], [.55, .80, .24], [.1, -.2, .97]], 18),
  P(47, 2, 16, [30, -10, 18], [-6, 5, 10, -42], [34, 8, 68, -22], [[.28, .95, .12], [.18, .97, .18], [.05, -.15, .99]], [[.40, .85, .34], [.26, .94, .22], [.1, -.2, .97]], 24),
  P(58, 0, 18, [30, -8, 22], [-11, 3, 13, -40], [20, 11, 52, -24], [[.17, .98, .08], [.09, .99, .10], [0, -.15, .99]], [[.32, .92, .22], [.16, .98, .10], [.05, -.2, .98]], 27),
  P(67, -2, 18, [30, -8, 24], [-13, 2, 15, -38], [8, 15, 36, -26], [[.12, .99, .02], [.03, 1, .10], [0, -.15, .99]], [[.27, .95, .14], [.11, .99, .05], [0, -.2, .98]], 29),
  P(76, 0, 14, [28, -6, 24], [-6, 4, 26, -30], [16, 14, 46, -22], [[.20, .96, .18], [.10, .92, .38], [0, -.2, .98]], [[.26, .86, .44], [.10, .90, .42], [0, -.3, .95]], 26),
  P(85, 2, 10, [24, -4, 24], [10, 6, 36, -24], [30, 12, 56, -18], [[.38, .86, .33], [.14, .76, .63], [0, -.4, .92]], [[.14, .55, .82], [.10, .40, .91], [0, -.6, .8]], 18),
  P(92, 5, 6, [18, -2, 22], [18, 7, 46, -20], [44, 10, 74, -14], [[.45, .80, .40], [.10, .60, .79], [-.2, -.6, .77]], [[-.10, .20, .97], [.20, .30, .93], [0, -.8, .6]], 12),
  P(90, 10, 3, [14, 6, 20], [28, 8, 58, -12], [50, 8, 84, -10], [[.50, .74, .44], [0, .70, .71], [-.3, -.6, .74]], [[-.20, -.12, .97], [.35, .10, .93], [0, -.9, .4]], 8),
  /* 14–22: plonjon jos */
  P(8, 22, 3, [20, -14, 4], [62, 22, 96, null], [30, 30, 36, null], [[.58, -.74, .34], [.52, -.44, .73], [-.2, 0, .98]], [[0, -.85, .52], [.62, -.28, .73], [.2, 0, .98]], 4),
  P(27, 18, 8, [26, -14, 10], [40, 10, 102, null], [14, 36, 18, -20], [[.90, -.34, .26], [.92, -.18, .34], [.05, -.3, .95]], [[.46, -.44, .77], [.90, -.04, .43], [.1, -.2, .97]], 10),
  P(48, 12, 10, [28, -12, 16], [30, 6, 72, -10], [-4, 22, 14, -36], [[.86, .36, .36], [.76, .58, .30], [.05, -.2, .98]], [[.60, .26, .76], [.80, .44, .40], [.1, -.2, .97]], 16),
  P(68, 6, 10, [28, -10, 22], [16, 5, 42, -24], [4, 14, 20, -30], [[.42, .88, .22], [.28, .95, .14], [0, -.2, .98]], [[.50, .74, .45], [.34, .90, .26], [0, -.3, .95]], 24),
  P(81, 3, 8, [26, -8, 24], [8, 4, 24, -30], [14, 12, 28, -26], [[.20, .96, .18], [.08, .99, .12], [0, -.25, .97]], [[.36, .87, .32], [.18, .96, .20], [0, -.3, .95]], 27),
  P(89, 0, 6, [24, -6, 24], [6, 4, 16, -32], [22, 10, 36, -24], [[.12, .99, .10], [.05, 1, .07], [0, -.3, .95]], [[.30, .93, .20], [.14, .98, .11], [0, -.3, .95]], 29),
  P(91, 2, 5, [22, -4, 24], [12, 5, 26, -26], [30, 10, 46, -20], [[.20, .95, .22], [.08, .92, .38], [0, -.4, .92]], [[.22, .84, .50], [.14, .80, .58], [0, -.5, .86]], 24),
  P(92, 6, 4, [18, 0, 22], [22, 6, 42, -18], [40, 9, 66, -14], [[.36, .90, .24], [.08, .85, .52], [-.1, -.6, .8]], [[.20, .60, .77], [.30, .60, .74], [0, -.7, .7]], 16),
  P(90, 10, 3, [14, 6, 20], [28, 8, 58, -12], [50, 8, 84, -10], [[.50, .74, .44], [0, .70, .71], [-.3, -.6, .74]], [[-.20, -.12, .97], [.35, .10, .93], [0, -.9, .4]], 8),
  /* 23–27: se ridică de pe iarbă și rămâne cu capul plecat */
  P(62, 12, -12, [10, 0, 14], [42, 10, 82, -10], [62, 10, 102, -6], [[.76, -.56, .32], [.55, -.80, .22], [0, -.9, .4]], [[0, -.6, .80], [.30, -.42, .86], [.2, -.6, .77]], 6),
  P(30, 28, -8, [4, 6, 6], [72, 14, 118, -30], [80, 14, 92, null], [[.55, -.78, .30], [.30, -.86, .42], [-.3, -.8, .52]], [[-.30, -.62, .72], [.05, -.55, .83], [.1, -.9, .4]], 4),
  P(6, 26, -3, [0, 6, 2], [2, 10, 100, -55], [86, 10, 92, null], [[.36, -.88, .30], [.10, -.90, .42], [-.6, -.4, .69]], [[-.30, -.70, .65], [.05, -.60, .80], [.1, -.9, .4]], 3),
  P(0, 30, 0, [0, 8, 0], [56, 12, 82, null], [50, 12, 76, null], [[.34, -.92, .20], [.10, -.90, .42], [-.9, 0, .42]], [[-.34, -.92, .20], [-.10, -.90, .42], [.9, 0, .42]], 3),
  P(0, 7, 0, [-6, 26, -6], [6, 7, 9, null], [6, 8, 9, null], [[.24, -.97, .06], [.12, -.96, .25], [-.98, 0, .18]], [[-.24, -.97, .06], [-.12, -.96, .25], [.98, 0, .18]], 2)];

const leagan = (a, b) => { const c = cross(a, b), s = len(c); return s < 1e-6 ? m3.id() : m3.rot(c, Math.atan2(s, dot(a, b))); };
const rasucire = (L, h0, h1, d) => { const a = m3.app(L, h0), p = norm(sub(a, mul(d, dot(a, d)))), q = norm(sub(h1, mul(d, dot(h1, d)))); return Math.atan2(dot(cross(p, q), d), dot(p, q)); };

/* rotația fiecărui os pentru o poziție */
export function oase(C, q) {
  const B = C.B, R = {}, r = (ax, g) => m3.rot(ax, g * G), X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  R.root = m3.mul(r(Z, -q.ro), r(X, q.inc));
  R.spine04 = m3.mul(r(Z, -q.indoi * .35), r(X, 4)); R.spine02 = m3.mul(r(Z, -q.indoi * .35), m3.mul(r(Y, q.ras * .5), r(X, 3))); R.spine01 = m3.mul(r(Z, -q.indoi * .3), r(Y, q.ras * .5));
  const [cy, cx, cz] = q.cap; R.neck01 = m3.mul(r(Y, cy * .4), m3.mul(r(Z, cz * .4), r(X, cx * .4))); R.head = m3.mul(r(Y, cy * .6), m3.mul(r(Z, cz * .6), r(X, cx * .6)));
  for (const s of ['R', 'L']) {
    const sg = s === 'L' ? 1 : -1, n = a => a + '.' + s, [f, a, k, gl] = s === 'L' ? q.st : q.dr, [u, v, p] = s === 'L' ? q.bs : q.bd;
    R[n('upperleg01')] = m3.mul(r(Z, sg * a), m3.mul(r(X, -f), r(Y, sg * 9)));
    R[n('lowerleg01')] = r(X, k);
    R[n('foot')] = m3.mul(r(X, -(gl ?? (q.inc - f + k))), r(Z, -sg * Math.max(0, a - 4) * .8));
    R[n('clavicle')] = r(Z, sg * q.cl);
    const M0 = schelet(C, R), Rp = M0[n('shoulder01')].R, b = x => B[n(x)], T = M0.spine01.R, S0 = b('upperarm01').a, E0 = b('lowerarm01').a, W0 = b('wrist').a, du0 = norm(sub(E0, S0)), df0 = norm(sub(W0, E0)), h0 = norm(cross(du0, df0));
    const dh0 = norm(sub(b('finger3-1').a, W0)), pal0 = norm(mul(cross(sub(b('finger2-1').a, W0), sub(b('finger5-1').a, W0)), -sg)), tor = w => m3.app(T, w);
    const du = norm(tor(u)); let df = norm(tor(v));
    /* cotul rămâne măcar puțin îndoit, ca să se știe în ce parte se pliază */
    if (len(cross(du, df)) < .14) { const fata = tor([0, 0, 1]); df = norm(add(df, mul(norm(sub(fata, mul(du, dot(fata, du)))), .16))); }
    const h1 = norm(cross(du, df)), Lu = leagan(du0, du), tu = rasucire(Lu, h0, h1, du), Lf = m3.reper(df0, h0, df, h1), U1 = m3.mul(m3.rot(du, tu * .45), Lu), U2 = m3.mul(m3.rot(du, tu), Lu);
    const pal = norm(tor(p)), mana = norm(add(df, mul(pal, .05))), H = m3.reper(dh0, pal0, mana, pal);
    const dht = norm(m3.app(H, df0)), Lw = leagan(df, dht), tw = rasucire(m3.mul(Lw, Lf), h0, m3.app(H, h0), dht), F1 = m3.mul(m3.rot(df, tw * .15), Lf), F2 = m3.mul(m3.rot(df, tw * .55), Lf);
    R[n('upperarm01')] = m3.mul(inv(Rp), U1); R[n('upperarm02')] = m3.mul(inv(U1), U2); R[n('lowerarm01')] = m3.mul(inv(U2), F1); R[n('lowerarm02')] = m3.mul(inv(F1), F2); R[n('wrist')] = m3.mul(inv(F2), H);
    /* mănușile: degetele aproape întinse, ca la prinderea mingii */
    const ind = norm(cross(dh0, pal0)), st = { 2: [6, 12, 8], 3: [8, 14, 10], 4: [10, 16, 10], 5: [12, 18, 10] }; for (const d in st) st[d].forEach((g, j) => { R[n(`finger${d}-${j + 1}`)] = r(ind, g); });
    const dm = norm(sub(b('finger1-3').b, b('finger1-1').a)), am = norm(cross(dm, norm(add(pal0, mul(dh0, .3))))); [2, 8, 10].forEach((g, j) => { R[n(`finger1-${j + 1}`)] = r(am, g); });
  }
  return R;
}

const main = process.argv[1] && path.resolve(process.argv[1]) === EU;
if (main) {
  const dir = process.argv[2] || path.join(os.tmpdir(), 'rgdbet-jucator'), t0 = Date.now(), log = x => console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s ', x); fs.mkdirSync(dir, { recursive: true });
  const C = incarca(path.join(path.dirname(EU), 'sursa')), H = croieste(C, { larg: 1.1, maneca: 1.0 }), body = Uint32Array.from(C.G.body), rad = C.B.root.a; log('croiala');
  const sch = q => schelet(C, oase(C, q), { root: [-rad[0], H0 - rad[1], -rad[2]] });
  /* ── părțile: pielea, mânecile lungi și mănușile se despart după oasele care le duc ── */
  const os = re => new Set(C.ord.map((n, i) => re.test(n) ? i : -1)), brat = os(/upperarm|lowerarm/), mana = os(/wrist|metacarpal|finger/), cat = (i, s) => C.S[i].reduce((x, [b, w]) => x + (s.has(b) ? w : 0), 0);
  const eMana = i => cat(i, mana) > .55, eBrat = i => cat(i, brat) + cat(i, mana) > .5;
  const T = H.tricou, S = H.sort, y0 = i => C.P[i * 3 + 1];
  const aco = (() => { const c = .05, Mx = new Map(), Q = (x, y, z) => `${Math.floor(x / c)},${Math.floor(y / c)},${Math.floor(z / c)}`, pune = (M, lim) => { for (let i = 0; i < M.P.length / 3; i++) { const p = [M.P[i * 3], M.P[i * 3 + 1], M.P[i * 3 + 2]]; if (lim(M.margine(p))) (Mx.get(Q(...p)) || Mx.set(Q(...p), []).get(Q(...p))).push(p); } };
    pune(T, m => m.guler > .035 && m.tiv > .10 && m.maneca > .05); pune(S, m => m.tiv > .13 && m.talie > 0);
    return i => { const x = C.P[i * 3], y = C.P[i * 3 + 1], z = C.P[i * 3 + 2]; if (y < .455) return true; let b = 9; for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) for (const v of Mx.get(Q(x + p * c, y + q * c, z + r * c)) || []) b = Math.min(b, Math.hypot(v[0] - x, v[1] - y, v[2] - z)); return b < .045; }; })(), asc = new Map(), ac = i => { if (!asc.has(i)) asc.set(i, aco(i)); return asc.get(i); };
  const piele = alege(C.P, body, (a, b, c) => !(eBrat(a) || eBrat(b) || eBrat(c)) && !(ac(a) && ac(b) && ac(c)));
  const umfla = (M, g) => { const N = normale(M.P, M.T), Q = M.P.slice(); for (let i = 0; i < Q.length; i++) Q[i] += N[i] * g; return Q; };
  const margineMm = M => { const n = M.P.length / 3, V = vecini(n, M.T), E = new Map(); for (let i = 0; i < M.T.length; i += 3) for (let k = 0; k < 3; k++) { const a = M.T[i + k], b = M.T[i + (k + 1) % 3], q = a < b ? a * 1e6 + b : b * 1e6 + a; E.set(q, (E.get(q) || 0) + 1); }
    const B = new Set(); for (const [q, c] of E) if (c === 1) { B.add(Math.floor(q / 1e6)); B.add(q % 1e6); }
    const L = [...B]; return Uint8Array.from({ length: n }, (_, i) => { let d = 1; for (const j of L) d = Math.min(d, Math.hypot(M.P[i * 3] - M.P[j * 3], M.P[i * 3 + 1] - M.P[j * 3 + 1], M.P[i * 3 + 2] - M.P[j * 3 + 2])); return Math.min(255, Math.round(d * 4000)); }); };
  const maneci = alege(C.P, body, (a, b, c) => eBrat(a) && eBrat(b) && eBrat(c) && !(eMana(a) && eMana(b) && eMana(c))), manusi = alege(C.P, body, (a, b, c) => eMana(a) && eMana(b) && eMana(c));
  const me = margineMm(maneci), ge = margineMm(manusi); maneci.P = umfla(maneci, .004); manusi.P = umfla(manusi, .0085);
  const J = jambiere(C, C.P), [g1a, g2a] = ghete(C, C.P), hr = par(C, C.P); hr.h = hr.h.map((h, i) => h * (1 - .62 * Math.max(0, Math.min(1, (hr.P[i * 3 + 2] - .03) / .085))));
  const una = (...L) => { let n = 0; const P2 = [], X = []; for (const m of L) { P2.push(...m.P); for (const t of m.T) X.push(t + n); n += m.P.length / 3; } return { P: Float32Array.from(P2), T: Uint32Array.from(X) }; }, Gh = una(g1a, g2a);
  const uv = M => { const n = M.P.length / 3, N = normale(M.P, M.T), u = new Float32Array(n * 2), e = new Uint8Array(n); for (let i = 0; i < n; i++) { u[i * 2] = M.P[i * 3]; u[i * 2 + 1] = M.P[i * 3 + 1] + (N[i * 3 + 2] > 0 ? 1 : 0); const m = M.margine([M.P[i * 3], M.P[i * 3 + 1], M.P[i * 3 + 2]]); e[i] = Math.max(0, Math.min(255, Math.round((M.mar[i] ? 0 : Math.min(m.guler ?? 9, m.tiv ?? 9, m.maneca ?? 9, m.talie ?? 9)) * 4000))); } return { uv: u, e }; };
  const K0 = Camp.din(C.P, triunghiuri(C, i => y0(i) > .42 && y0(i) < 1.68 && !eMana(i)), .009, .027), gl0 = guler(T, T.P, K0);
  const parti = [{ nume: 'tricou', mat: 0, P0: T.P, T: T.T, S: ponderi(C, T.P, 9), net: 1, ...uv(T) }, { nume: 'guler', mat: 1, P0: gl0.P, T: gl0.T, S: ponderi(C, gl0.P, 12) }, { nume: 'sort', mat: 2, P0: S.P, T: S.T, S: ponderi(C, S.P, 9), net: 1, ...uv(S) },
    { nume: 'piele', mat: 3, P0: piele.P, T: piele.T, S: [...piele.O].map(i => C.S[i]) }, { nume: 'maneci', mat: 7, P0: maneci.P, T: maneci.T, S: [...maneci.O].map(i => C.S[i]), e: me }, { nume: 'manusi', mat: 8, P0: manusi.P, T: manusi.T, S: [...manusi.O].map(i => C.S[i]), e: ge },
    { nume: 'jambiere', mat: 4, P0: J.P, T: J.T, S: ponderi(C, J.P) }, { nume: 'ghete', mat: 5, P0: Gh.P, T: Gh.T, S: ponderi(C, Gh.P) }, { nume: 'par', mat: 6, P0: hr.P, T: hr.T, e: hr.h, S: ponderi(C, hr.P) }];
  for (const p of parti) if (p.net) p.V = vecini(p.P0.length / 3, p.T);
  log(`puncte: ${parti.map(p => p.nume + ' ' + p.P0.length / 3).join(', ')}`);
  /* camera scenei privește portarul din față: se întoarce cu 180°, deci x-ul modelului ajunge x-ul ecranului */
  const roti = Q => { const R2 = new Float32Array(Q.length); for (let i = 0; i < Q.length; i += 3) { R2[i] = -Q[i]; R2[i + 1] = Q[i + 1]; R2[i + 2] = -Q[i + 2]; } return R2; };
  const corp = [...new Set(C.G.body)], meta = [];
  const cadre = CADRE.map((q, k) => {
    const M = sch(q), L = parti.map(p => { let Q = imbraca(p.P0, p.S, C, M); if (p.net) Q = netezeste(Q, p.V, 2, .3); return roti(Q); });
    /* cât trebuie ridicat bazinul ca să atingă iarba, unde îi sunt mâinile și picioarele (în metri pe ecran, față de bazin) */
    const Pc = new Float32Array(corp.length * 3); corp.forEach((i, j) => { for (let x = 0; x < 3; x++) Pc[j * 3 + x] = C.P[i * 3 + x]; }); const Qc = imbraca(Pc, corp.map(i => C.S[i]), C, M); let jos = 9; for (let j = 1; j < Qc.length; j += 3) jos = Math.min(jos, Qc[j]);
    const pc = n => M[n].a, med = (a, b) => [(pc(a)[0] + pc(b)[0]) / 2, (pc(a)[1] + pc(b)[1]) / 2 - H0], r3 = v => +v.toFixed(3);
    const maini = med('finger3-2.L', 'finger3-2.R'), pic = med('foot.L', 'foot.R'), cap = [pc('head')[0], pc('head')[1] + .06 - H0];
    meta.push({ sol: r3(H0 - jos), m: maini.map(r3), p: pic.map(r3), c: cap.map(r3) });
    return { P: L, hc: [...roti(imbraca(Float32Array.from([0, 1.705, .012]), [[[C.ord.indexOf('head'), 1]]], C, M))] };
  });
  log('poziții');
  cadre.forEach(c => { c.N = c.P.map((Q, i) => normale(Q, parti[i].T)); const q = parti.length - 1; c.U = c.P.slice(); c.U[q] = c.P[q].map((v, i) => v + c.N[q][i] * .035 * hr.h[Math.floor(i / 3)] / 255); });
  let u = 0; await Promise.all([...Array(3)].map(() => new Promise((ok, rau) => { const w = new Worker(new URL('./lumina.mjs', import.meta.url), { workerData: { T: parti.map(p => p.T) } }), da = () => { if (u >= cadre.length) { w.terminate(); return ok(); } const i = u++; w.postMessage({ i, P: cadre[i].U, N: cadre[i].N }); }; w.on('message', m => { cadre[m.i].oct = m.oct; log('lumina ' + m.i); da(); }); w.on('error', rau); da(); })));
  const Bf = [], pune = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = Bf.reduce((s, x) => s + x.length, 0); Bf.push(b); if (b.length % 4) Bf.push(Buffer.alloc(4 - b.length % 4)); return [o, a.length]; };
  const capat = { cadre: cadre.length, h0: H0, meta, parti: parti.map(p => ({ nume: p.nume, mat: p.mat, P0: pune(p.P0), T: pune(Uint32Array.from(p.T)), uv: p.uv && pune(p.uv), e: p.e && pune(p.e) })), C: cadre.map(c => ({ hc: c.hc, P: c.P.map(pune), N: c.N.map(pune), L: c.oct.map(o => { const n = o.cer.length, A = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { A[i * 4] = o.cer[i]; A[i * 4 + 1] = o.cheie[i]; A[i * 4 + 2] = o.dr[i]; A[i * 4 + 3] = o.st[i]; } return pune(A); }) })) };
  const h = Buffer.from(JSON.stringify(capat)), l = Buffer.alloc(4), um = Buffer.alloc((4 - (h.length + 4) % 4) % 4, 32); l.writeUInt32LE(h.length + um.length); const f = path.join(dir, 'portar.bin'); fs.writeFileSync(f, Buffer.concat([l, h, um, ...Bf])); log(`${f}: ${(fs.statSync(f).size / 1e6).toFixed(1)} MB`);
}
