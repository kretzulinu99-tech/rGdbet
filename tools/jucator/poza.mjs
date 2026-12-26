/* poza.mjs — jucătorul cu mâinile în șold. t: 0 = poziția modelului, 1 = poziția finală; pe drum mâinile vin din lateral, ca să prindă tricoul din afară. */
import { v3, m3 } from './baza.mjs';
import { schelet, imbraca } from './corp.mjs';
import { Camp } from './baza.mjs';
const { sub, add, mul, dot, cross, len, norm, mix } = v3, G = Math.PI / 180;
const leagan = (d0, d1) => { const c = cross(d0, d1), s = len(c), k = dot(d0, d1); return s < 1e-6 ? m3.id() : m3.rot(c, Math.atan2(s, k)); };
/* răsucirea lui h0 (dus de leagăn) până la h1, în jurul lui d1 */
const rasucire = (L, h0, h1, d1) => { const a = m3.app(L, h0), p = norm(sub(a, mul(d1, dot(a, d1)))), q = norm(sub(h1, mul(d1, dot(h1, d1)))); return Math.atan2(dot(cross(p, q), d1), dot(p, q)); };
const slerp = (A, B, t) => { const D = m3.mul(B, m3.tr(A)), c = Math.max(-1, Math.min(1, (D[0] + D[4] + D[8] - 1) / 2)), u = Math.acos(c); if (u < 1e-5) return A; return m3.mul(m3.rot([D[7] - D[5], D[2] - D[6], D[3] - D[1]], u * t), A); };
const neted = t => t * t * (3 - 2 * t), prag = (a, b, t) => neted(Math.max(0, Math.min(1, (t - a) / (b - a))));

export const TINTA = {
  /* încheietura, cotul și palma stângă în poziția finală; dreapta e oglindită, cu mici abateri ca să nu pară copiată */
  L: { w: [.2426, 1.118, -.062], cot: [.93, .1, -.40], deget: [-.44, -.50, .74], palma: [-.78, -.60, -.20], unghi: { 'finger2-1': -44, 'finger2-2': -10, 'finger2-3': -5, 'finger3-1': -38, 'finger3-2': 2, 'finger3-3': 12, 'finger4-1': -20, 'finger4-2': -4, 'finger4-3': 0, 'finger5-1': -10, 'finger5-2': 12, 'finger5-3': 8, 'finger1-1': -31, 'finger1-2': -1, 'finger1-3': -1 } },
  R: { w: [-.2443, 1.110, -.056], cot: [-.93, .06, -.42], deget: [.42, -.54, .73], palma: [.80, -.57, -.20], unghi: { 'finger2-1': -44, 'finger2-2': -12, 'finger2-3': 14, 'finger3-1': -33, 'finger3-2': -6, 'finger3-3': 18, 'finger4-1': -16, 'finger4-2': -6, 'finger4-3': 0, 'finger5-1': -10, 'finger5-2': 12, 'finger5-3': 8, 'finger1-1': -31, 'finger1-2': -1, 'finger1-3': -1 } }
};
export function pozitie(C, t) {
  const B = C.B, R = {}, tr = prag(0, .8, t), ap = prag(.55, 1, t);
  /* trunchiul: pieptul puțin deschis, capul întors spre teren, greutatea pe piciorul drept */
  const r = (ax, g) => m3.rot(ax, g * G * tr);
  R.spine04 = r([1, 0, 0], -1.5); R.spine02 = m3.mul(r([0, 1, 0], 2.5), r([0, 0, 1], -1)); R.spine01 = r([1, 0, 0], -1.5);
  R.neck01 = r([1, 0, 0], 4); R.neck02 = m3.mul(r([0, 1, 0], -5), r([0, 0, 1], 1.5)); R.head = m3.mul(r([0, 1, 0], -9), r([1, 0, 0], 2));
  R['clavicle.L'] = m3.mul(r([0, 0, 1], 4), r([0, 1, 0], 5)); R['clavicle.R'] = m3.mul(r([0, 0, 1], -3.4), r([0, 1, 0], -5));
  R['upperleg01.L'] = m3.mul(r([0, 0, 1], -2.2), r([0, 1, 0], 5)); R['upperleg01.R'] = m3.mul(r([0, 0, 1], 2.6), r([0, 1, 0], -4)); R['foot.L'] = r([0, 0, 1], 2.2); R['foot.R'] = r([0, 0, 1], -2.6);
  for (const s of ['L', 'R']) {
    const b = n => B[n + '.' + s], sg = s === 'L' ? 1 : -1, M0 = schelet(C, R), Rp = M0['shoulder01.' + s].R, T = TINTA[s];
    const S0 = b('upperarm01').a, E0 = b('lowerarm01').a, W0 = b('wrist').a, S = M0['upperarm01.' + s].a, l1 = len(sub(E0, S0)), l2 = len(sub(W0, E0));
    const du0 = norm(sub(E0, S0)), df0 = norm(sub(W0, E0)), h0 = norm(cross(du0, df0));
    const dh0 = norm(sub(b('finger3-1').a, W0)), pal0 = norm(mul(cross(sub(b('finger2-1').a, W0), sub(b('finger5-1').a, W0)), -sg));   // direcția degetelor și fața palmei în modelul inițial
    /* ținta de pe drum: întâi mâna coboară la 14 cm în lateral, apoi se lipește de șold */
    const lat = add(T.w, [sg * .13, .0, -.02]), Wt = ap > 0 ? mix(lat, T.w, ap) : lat, W = mix(add(W0, sub(S, S0)), Wt, tr);
    const ax = sub(W, S), d = Math.min(len(ax), (l1 + l2) * .999), a = norm(ax), cs = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sn = Math.sqrt(1 - cs * cs);
    const c0 = norm(sub(sub(E0, S0), mul(norm(sub(W0, S0)), dot(sub(E0, S0), norm(sub(W0, S0)))))), ct = norm(mix(c0, norm(T.cot), tr)), o = norm(sub(ct, mul(a, dot(ct, a))));
    const E = add(S, add(mul(a, l1 * cs), mul(o, l1 * sn))), W1 = add(S, mul(a, d)), du = norm(sub(E, S)), df = norm(sub(W1, E)), h1 = norm(cross(du, df));
    const Lu = leagan(du0, du), tu = rasucire(Lu, h0, h1, du), Lf = m3.reper(df0, h0, df, h1), U1 = m3.mul(m3.rot(du, tu * .45), Lu), U2 = m3.mul(m3.rot(du, tu), Lu);
    const Hf = m3.reper(dh0, pal0, T.deget, T.palma), H = tr < 1 ? slerp(Lf, Hf, tr) : Hf, dht = m3.app(H, df0), Lw = leagan(df, norm(dht)), tw = rasucire(m3.mul(Lw, Lf), h0, m3.app(H, h0), norm(dht));
    const F2 = m3.mul(m3.rot(df, tw * .55), Lf), inv = m3.tr;
    R['upperarm01.' + s] = m3.mul(inv(Rp), U1); R['upperarm02.' + s] = m3.mul(inv(U1), U2); R['lowerarm01.' + s] = m3.mul(inv(U2), m3.mul(m3.rot(df, tw * .15), Lf)); R['lowerarm02.' + s] = m3.mul(inv(m3.mul(m3.rot(df, tw * .15), Lf)), F2); R['wrist.' + s] = m3.mul(inv(F2), H);
    /* degetele se așază pe șold: unghiurile vin din prinde(), axa de îndoire e muchia palmei */
    const ind = norm(cross(dh0, pal0)), D = T.unghi || {}, dm = norm(sub(b('finger1-3').b, b('finger1-1').a)); T.axaMare = norm(m3.app(m3.tr(Hf), cross(m3.app(Hf, dm), [-sg, -.1, .15]))); for (const n in D) R[n + '.' + s] = m3.rot(n[6] === '1' ? T.axaMare : ind, D[n] * G * tr);
  }
  return R;
}

/* închide mâna pe șold: fiecare falangă se îndoaie până ajunge la `gol` metri de piele, loc în care intră tricoul */
export function prinde(C, gol = .007) {
  const brat = new Set(C.ord.map((n, i) => /upperarm|lowerarm|wrist|metacarpal|finger|shoulder01/.test(n) ? i : -1)), T = [], F = C.G.body, a = i => C.S[i].reduce((x, [b, w]) => x + (brat.has(b) ? w : 0), 0);
  for (let i = 0; i < F.length; i += 3) if (a(F[i]) < .3 && a(F[i + 1]) < .3 && a(F[i + 2]) < .3) T.push(F[i], F[i + 1], F[i + 2]);
  const din = new Set(F);
  for (const s of ['L', 'R']) {
    const K = TINTA[s]; K.unghi = {};
    const corp = () => imbraca(C.P, C.S, C, schelet(C, pozitie(C, 1))), Pc = corp(), camp = Camp.din(Pc, Uint32Array.from(T), .008, .05), gr = re => { const o = new Set(C.ord.map((n, i) => re.test(n) && n.endsWith('.' + s) ? i : -1)); return [...din].filter(i => C.S[i].some(([b, w]) => o.has(b) && w > .55)); };
    const V = {}, mi = v => { const P = v.map(i => i), S = P.map(i => C.S[i]), Q = new Float32Array(P.length * 3); P.forEach((i, k) => { Q[k * 3] = C.P[i * 3]; Q[k * 3 + 1] = C.P[i * 3 + 1]; Q[k * 3 + 2] = C.P[i * 3 + 2]; }); const R = imbraca(Q, S, C, schelet(C, pozitie(C, 1))); let m = 1; for (let k = 0; k < R.length; k += 3) m = Math.min(m, camp.la(R[k], R[k + 1], R[k + 2])); return m; };
    const palma = gr(/wrist|metacarpal/); for (let k = 0; k < 40; k++) { const m = mi(palma); if (Math.abs(m - gol) < .0006) break; K.w[0] += (s === 'L' ? 1 : -1) * (gol - m) * .8; }
    for (const f of ['2', '3', '4', '5']) { const st = [-46, -12, -8], mx = [40, 60, 50]; for (let j = 0; j < 3; j++) K.unghi[`finger${f}-${j + 1}`] = st[j]; for (let j = 0; j < 3; j++) { const g = gr(new RegExp(`finger${f}-[${'123'.slice(j)}]`)), q = `finger${f}-${j + 1}`; for (let u = st[j]; u <= mx[j]; u += 1.5) { K.unghi[q] = u; if (mi(g) < gol) { K.unghi[q] = u - 1.5; break; } } if (K.unghi[q] >= mx[j] - 2) K.unghi[q] = [0, 18, 12][j]; } }
    for (let j = 0; j < 3; j++) K.unghi[`finger1-${j + 1}`] = [-30, 0, 0][j]; for (let j = 0; j < 3; j++) { const q = `finger1-${j + 1}`, g = gr(new RegExp(`finger1-[${'123'.slice(j)}]`)); let ok = 0; for (let u = K.unghi[q]; u <= [35, 25, 30][j]; u += 1.5) { K.unghi[q] = u; if (mi(g) < gol) { K.unghi[q] = u - 1.5; ok = 1; break; } } if (!ok) K.unghi[q] = [10, 6, 6][j]; }
    console.log(s, K.w.map(x => +x.toFixed(4)).join(' '), JSON.stringify(K.unghi));
  }
}
