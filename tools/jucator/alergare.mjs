/* alergare.mjs — pașii unei alergări, ca unghiuri ale încheieturilor. p = partea din ciclu (0..1): la 0 piciorul drept atinge iarba, la .5 cel stâng.
   `k` duce din poziția modelului (0) în alergare (1), ca materialul să se așeze fără smucituri. */
import { v3, m3 } from './baza.mjs'; import { schelet, imbraca } from './corp.mjs';
const { sub, add, mul, dot, cross, len, norm, mix } = v3, G = Math.PI / 180, inv = m3.tr;
export const DURATA = .68;                                                      // secunde pe ciclu (doi pași)

/* curbă netedă, care se închide, prin punctele [p, valoare] */
const curba = L => { const n = L.length, x = i => L[((i % n) + n) % n][0] + Math.floor(i / n), y = i => L[((i % n) + n) % n][1], pan = i => (y(i + 1) - y(i - 1)) / (x(i + 1) - x(i - 1));
  return p => { p -= Math.floor(p); if (p < L[0][0]) p += 1; let i = n - 1; while (i > 0 && L[i][0] > p) i--; const h = x(i + 1) - x(i), t = (p - x(i)) / h, a = t * t * (3 - 2 * t), b = t * (1 - t) * (1 - t) * h, c = t * t * (t - 1) * h; return y(i) * (1 - a) + y(i + 1) * a + pan(i) * b + pan(i + 1) * c; }; };
/* grade; coapsa: + înainte; genunchiul: + îndoit; glezna: + vârful în sus; degetele: + îndoite pe iarbă */
const COAPSA = curba([[0, 34], [.1, 25], [.2, 9], [.3, -9], [.37, -17], [.44, -16], [.52, -2], [.61, 24], [.7, 45], [.79, 55], [.87, 50], [.94, 41]]);
const GENUNCHI = curba([[0, 17], [.07, 32], [.14, 40], [.23, 31], [.32, 17], [.38, 20], [.45, 50], [.53, 88], [.61, 112], [.69, 112], [.77, 90], [.85, 54], [.92, 24], [.965, 14]]);
const GLEZNA = curba([[0, 5], [.09, 15], [.18, 22], [.26, 8], [.34, -20], [.41, -24], [.5, -14], [.62, -2], [.75, 5], [.9, 6]]);
const DEGETE = curba([[0, 0], [.2, 0], [.27, 14], [.33, 30], [.38, 10], [.44, 0], [.7, 0]]);
/* brațul e în opoziție cu piciorul din aceeași parte: umărul (+ înainte), cotul (0 = întins) */
const UMAR = curba([[0, -54], [.12, -44], [.27, -8], [.42, 28], [.52, 36], [.64, 24], [.78, -12], [.9, -44]]);
const COT = curba([[0, 84], [.2, 88], [.4, 108], [.54, 118], [.7, 104], [.86, 86]]);

const leagan = (a, b) => { const c = cross(a, b), s = len(c); return s < 1e-6 ? m3.id() : m3.rot(c, Math.atan2(s, dot(a, b))); };
const rasucire = (L, h0, h1, d) => { const a = m3.app(L, h0), p = norm(sub(a, mul(d, dot(a, d)))), q = norm(sub(h1, mul(d, dot(h1, d)))); return Math.atan2(dot(cross(p, q), d), dot(p, q)); };

export function oase(C, p, k = 1) {
  const B = C.B, R = {}, r = (ax, g) => m3.rot(ax, g * G * k), X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], o = Math.cos(2 * Math.PI * (p - .79)), l = Math.sin(2 * Math.PI * (p - .03));   // o: +1 când coapsa dreaptă e sus
  /* bazinul se răsucește cu piciorul din față, pieptul invers; capul rămâne drept, privește înainte */
  R.root = m3.mul(r(Y, 7 * o), m3.mul(r(Z, 3 * l), r(X, 9)));
  R.spine04 = m3.mul(r(Y, -5 * o), r(X, 3)); R.spine02 = m3.mul(r(Y, -8 * o), m3.mul(r(Z, -2 * l), r(X, 2))); R.spine01 = m3.mul(r(Y, -7 * o), r(Z, -2 * l));
  R.neck01 = m3.mul(r(Y, 7 * o), r(X, -3)); R.head = m3.mul(r(Y, 6 * o), r(X, -7));
  for (const s of ['R', 'L']) {
    const sg = s === 'L' ? 1 : -1, q = s === 'R' ? p : p + .5, n = a => a + '.' + s;
    R[n('upperleg01')] = m3.mul(r(X, -COAPSA(q) - 9 + 4), m3.mul(r(Z, -sg * 7.5), r(Y, sg * 5))); R[n('lowerleg01')] = r(X, GENUNCHI(q)); R[n('foot')] = m3.mul(r(X, -GLEZNA(q)), r(Z, sg * 2));
    for (let d = 1; d <= 5; d++) R[n(`toe${d}-1`)] = r(X, -DEGETE(q));
    /* umărul merge puțin cu brațul */
    const u = UMAR(q); R[n('clavicle')] = m3.mul(r(Y, -sg * u * .10), r(Z, sg * 2));
    const M0 = schelet(C, R), Rp = M0[n('shoulder01')].R, b = x => B[n(x)], T = M0.spine01.R, S0 = b('upperarm01').a, E0 = b('lowerarm01').a, W0 = b('wrist').a, du0 = norm(sub(E0, S0)), df0 = norm(sub(W0, E0)), h0 = norm(cross(du0, df0));
    const dh0 = norm(sub(b('finger3-1').a, W0)), pal0 = norm(mul(cross(sub(b('finger2-1').a, W0), sub(b('finger5-1').a, W0)), -sg));
    const a = u * G, c = COT(q) * G, spre = u > 0 ? .20 + u * .002 : .30, tor = v => m3.app(T, v);
    /* brațul se leagănă în față-spate, depărtat puțin de corp; antebrațul vine spre piept când e în față */
    const du1 = norm(tor([sg * spre, -Math.cos(a), Math.sin(a)])), fata = norm(tor([-sg * (.10 + .30 * Math.max(0, Math.sin(a))), Math.sin(a), Math.cos(a)])), pr = norm(sub(fata, mul(du1, dot(fata, du1)))), df1 = add(mul(du1, Math.cos(c)), mul(pr, Math.sin(c)));
    const e = k * k * (3 - 2 * k), du = norm(mix(m3.app(Rp, du0), du1, e)), df = norm(mix(m3.app(Rp, df0), df1, e)), h1 = norm(cross(du, df));
    const Lu = leagan(du0, du), tu = rasucire(Lu, h0, h1, du), Lf = m3.reper(df0, h0, df, h1), U1 = m3.mul(m3.rot(du, tu * .45), Lu), U2 = m3.mul(m3.rot(du, tu), Lu);
    /* palma privește spre corp, pumnul e strâns lejer */
    const pal = norm(tor([-sg, -.25, .05])), H1 = m3.reper(dh0, pal0, norm(add(df, mul(pal, .10))), pal), H = e > .999 ? H1 : e < .001 ? Lf : m3.mul(m3.reper(dh0, pal0, norm(mix(m3.app(Lf, dh0), m3.app(H1, dh0), e)), norm(mix(m3.app(Lf, pal0), m3.app(H1, pal0), e))), m3.id());
    const dht = norm(m3.app(H, df0)), Lw = leagan(df, dht), tw = rasucire(m3.mul(Lw, Lf), h0, m3.app(H, h0), dht), F1 = m3.mul(m3.rot(df, tw * .15), Lf), F2 = m3.mul(m3.rot(df, tw * .55), Lf);
    R[n('upperarm01')] = m3.mul(inv(Rp), U1); R[n('upperarm02')] = m3.mul(inv(U1), U2); R[n('lowerarm01')] = m3.mul(inv(U2), F1); R[n('lowerarm02')] = m3.mul(inv(F1), F2); R[n('wrist')] = m3.mul(inv(F2), H);
    const ind = norm(cross(dh0, pal0)), st = { 2: [42, 58, 34], 3: [50, 62, 36], 4: [55, 64, 36], 5: [58, 62, 34] }; for (const f in st) st[f].forEach((g, j) => { R[n(`finger${f}-${j + 1}`)] = r(ind, g); });
    const dm = norm(sub(b('finger1-3').b, b('finger1-1').a)), am = norm(cross(dm, norm(add(pal0, mul(dh0, .3))))); [14, 18, 24].forEach((g, j) => { R[n(`finger1-${j + 1}`)] = r(am, g); });
  }
  return R;
}
/* cât urcă și coboară corpul: în sprijin talpa stă pe iarbă, în zbor corpul descrie un arc mic. Întoarce dy(p) și viteza cu care fuge iarba sub talpă */
export function mers(C) {
  const N = 96, F = ['R', 'L'].map(s => { const o = new Set(C.ord.map((n, i) => (/^foot|^toe/.test(n) && n.endsWith('.' + s)) ? i : -1)); return [...new Set(C.G.body)].filter(i => C.S[i].some(([b, w]) => o.has(b) && w > .5) && C.P[i * 3 + 1] < .05); });
  const jos = p => { const M = schelet(C, oase(C, p)); return F.map(v => { const P = new Float32Array(v.length * 3); v.forEach((i, j) => { for (let x = 0; x < 3; x++) P[j * 3 + x] = C.P[i * 3 + x]; }); const Q = imbraca(P, v.map(i => C.S[i]), C, M); let y = 9, z = 0, n = 0; for (let j = 0; j < v.length; j++) y = Math.min(y, Q[j * 3 + 1]); for (let j = 0; j < v.length; j++) if (Q[j * 3 + 1] < y + .012) { z += Q[j * 3 + 2]; n++; } let zc = 0; for (let j = 0; j < v.length; j++) zc += Q[j * 3 + 2] / v.length; return { y, z: z / n, zc }; }); };
  const A = [...Array(N)].map((_, i) => jos(i / N)), TO = .365, dy = new Float64Array(N);
  for (let i = 0; i < N; i++) { const p = i / N, h = p % .5; dy[i] = h <= TO ? -A[i][p < .5 ? 0 : 1].y : NaN; }
  for (let i = 0; i < N; i++) if (Number.isNaN(dy[i])) { const h = (i / N) % .5, a = Math.floor(i / (N / 2)) * N / 2 + Math.floor(TO * N), b = (Math.floor(i / (N / 2)) + 1) * N / 2 % N, t = (h - TO) / (.5 - TO); dy[i] = dy[a] * (1 - t) + dy[b] * t + .030 * 4 * t * (1 - t); }
  let D = dy; for (let q = 0; q < 5; q++) D = D.map((v, i) => v * .5 + (D[(i + 1) % N] + D[(i + N - 1) % N]) * .25);
  let v = 0, n = 0; for (let i = 0; i < N * .30; i++) { v += (A[i][0].zc - A[i + 1][0].zc) * N; n++; }
  return { dy: p => { const x = (p - Math.floor(p)) * N, i = Math.floor(x) % N, f = x - Math.floor(x); return D[i] * (1 - f) + D[(i + 1) % N] * f; }, viteza: v / n / DURATA, D: [...D] };
}
