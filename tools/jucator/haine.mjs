/* haine.mjs — croiala: tricoul și șortul ca suprafețe închise în jurul corpului din poziția inițială, tăiate la guler, mâneci și tiv.
   Fiecare rând orizontal al corpului dă o funcție de sprijin (cât iese corpul pe 72 de direcții); haina o urmează cu lejeritate și cade drept de la piept în jos. */
import { v3, Camp, suprafata, vecini, strange } from './baza.mjs';
const { sub, add, mul, dot, cross, norm, len } = v3, ND = 72, COS = [...Array(ND)].map((_, i) => Math.cos(i / ND * 2 * Math.PI)), SIN = [...Array(ND)].map((_, i) => Math.sin(i / ND * 2 * Math.PI));
const neted = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/* sprijinul unei mulțimi de puncte pe felii de-a lungul unei axe; feliile goale se umplu din vecine */
function felii(pts, y0, y1, dy, gros = dy * 1.6) {
  const n = Math.round((y1 - y0) / dy) + 1, H = Array.from({ length: n }, () => new Float32Array(ND).fill(-1e3)), plin = new Uint8Array(n);
  for (const [x, y, z] of pts) for (let i = Math.max(0, Math.ceil((y - gros - y0) / dy)); i <= Math.min(n - 1, Math.floor((y + gros - y0) / dy)); i++) { plin[i] = 1; const h = H[i]; for (let a = 0; a < ND; a++) { const s = x * COS[a] + z * SIN[a]; if (s > h[a]) h[a] = s; } }
  for (let i = 1; i < n; i++) if (!plin[i]) { H[i].set(H[i - 1]); plin[i] = plin[i - 1]; } for (let i = n - 2; i >= 0; i--) if (!plin[i]) { H[i].set(H[i + 1]); plin[i] = 1; }
  return { H, y0, dy, n };
}
const netezire = (F, it) => { for (let q = 0; q < it; q++) { const A = F.H.map(h => h.slice()); for (let i = 0; i < F.n; i++) for (let a = 0; a < ND; a++) { const u = A[Math.max(0, i - 1)][a], d = A[Math.min(F.n - 1, i + 1)][a], l = A[i][(a + 1) % ND], r = A[i][(a + ND - 1) % ND]; F.H[i][a] = A[i][a] * .4 + (u + d + l + r) * .15; } } return F; };
const semn = (F, x, y, z) => { const t = Math.max(0, Math.min(F.n - 1.001, (y - F.y0) / F.dy)), i = t | 0, k = t - i, A = F.H[i], B = F.H[i + 1]; let m = -1e9; for (let a = 0; a < ND; a++) { const s = x * COS[a] + z * SIN[a] - A[a] * (1 - k) - B[a] * k; if (s > m) m = s; } return m; };
const unire = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };

export function croieste(C, { hT = .009, hS = .0095, larg = 1, maneca = 1 } = {}) {
  const { P, G, S, B, ord } = C, brat = new Set(ord.map((n, i) => /upperarm|lowerarm|wrist|metacarpal|finger/.test(n) ? i : -1)), cap = new Set(ord.map((n, i) => /head|neck0[23]|jaw|oculi|levator|oris|risorius|orbicularis|temporalis|tongue|special|eye/.test(n) ? i : -1));
  const ids = [...new Set(G.body)], pb = i => S[i].reduce((x, [b, w]) => x + (brat.has(b) ? w : 0), 0), pc = i => S[i].reduce((x, [b, w]) => x + (cap.has(b) ? w : 0), 0), pt = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
  /* ── tricoul ── */
  const tors = ids.filter(i => pb(i) < .4 && pc(i) < .5 && P[i * 3 + 1] > .8).map(pt), dy = .01, T = felii(tors, .80, 1.64, dy), yP = 1.32;
  netezire(T, 3); for (let i = 0; i < T.n; i++) { const y = T.y0 + i * dy, e = .011 + .015 * larg * neted(1.42, 1.15, y); for (let a = 0; a < ND; a++) T.H[i][a] += e; }
  for (let i = Math.round((yP - T.y0) / dy); i >= 0; i--) for (let a = 0; a < ND; a++) T.H[i][a] = Math.max(T.H[i][a], T.H[i + 1][a] - .0010);      // cade drept: se strânge cel mult 10 cm la metru
  netezire(T, 4);
  const mane = ['L', 'R'].map(s => {
    const o = B['upperarm01.' + s].a, c = B['lowerarm01.' + s].a, d = norm(sub(c, o)), u = norm(cross(d, [0, 0, 1])), w = cross(d, u), loc = p => { const q = sub(p, o); return [dot(q, u), dot(q, d), dot(q, w)]; };
    const pts = ids.filter(i => pb(i) > .22 && (s === 'L') === (P[i * 3] > 0)).map(pt).map(loc).filter(p => p[1] < .27), F = felii(pts, -.09, .25, dy); netezire(F, 3);
    for (let i = 0; i < F.n; i++) { const y = F.y0 + i * dy, e = .009 + .014 * maneca * neted(-.02, .15, y); for (let a = 0; a < ND; a++) F.H[i][a] += e; } for (let i = Math.round(.13 / dy); i < F.n; i++) for (let a = 0; a < ND; a++) F.H[i][a] = Math.max(F.H[i][a], F.H[i - 1][a] - .0010); netezire(F, 3);
    return { o, d, loc, F, L: .196 };
  });
  const guler = p => 1.551 - .52 * Math.max(0, p[2] + .02) + 2.6 * p[0] * p[0] - p[1], peMana = (m, p) => (m.d[0] > 0) === (p[0] > 0) && Math.abs(p[0]) > .215 && p[1] > 1.12, tiv = p => p[1] - (.856 - .02 * neted(.02, -.12, p[2]) - .10 * p[0] * p[0]);
  const K = new Camp([-.46, .80, -.24], [.46, 1.66, .24], hT), fT = p => { let g = semn(T, p[0], p[1], p[2]); for (const m of mane) { const q = m.loc(p); if (q[1] > -.085) g = unire(g, Math.max(semn(m.F, q[0], q[1], q[2]), -.085 - q[1]), .035); } return g; };
  for (let k = 0; k < K.d[2]; k++) for (let j = 0; j < K.d[1]; j++) for (let i = 0; i < K.d[0]; i++) K.v[K.idx(i, j, k)] = fT([K.min[0] + i * hT, K.min[1] + j * hT, K.min[2] + k * hT]);
  const tricou = taie(suprafata(K), [p => guler(p) > 0, p => tiv(p) > 0, ...mane.map(m => p => !peMana(m, p) || m.loc(p)[1] < m.L)], K, fT);
  tricou.margine = p => ({ guler: guler(p), tiv: tiv(p), maneca: Math.min(...mane.map(m => peMana(m, p) ? m.L - m.loc(p)[1] : 9)) });
  /* ── șortul ── */
  const jos = ids.filter(i => pb(i) < .4 && P[i * 3 + 1] < 1.2 && P[i * 3 + 1] > .45).map(pt), Q = felii(jos.filter(p => p[1] > .84), .80, 1.14, dy); netezire(Q, 3); for (let i = 0; i < Q.n; i++) { const e = .006 + .010 * neted(1.05, .90, Q.y0 + i * dy); for (let a = 0; a < ND; a++) Q.H[i][a] += e; } netezire(Q, 2);
  const pic = [1, -1].map(s => { const F = felii(jos.filter(p => p[0] * s > -.004 && p[1] < 1.0), .52, .99, dy); netezire(F, 3); for (let i = 0; i < F.n; i++) { const e = .010 + .028 * neted(.86, .62, F.y0 + i * dy); for (let a = 0; a < ND; a++) F.H[i][a] += COS[a] * s < 0 ? e * .55 : e; } const ref = Q.H[Math.round((.875 - Q.y0) / dy)]; for (let i = 0; i < F.n; i++) { const y = F.y0 + i * dy; for (let a = 0; a < ND; a++) if (y < .9 && COS[a] * s > -.15) F.H[i][a] = Math.max(F.H[i][a], ref[a] - .02 * Math.max(0, .875 - y) - .06 * (COS[a] * s < .15 ? 1 : 0) * (.15 - COS[a] * s)); } for (let i = Math.round((.80 - F.y0) / dy); i >= 0; i--) for (let a = 0; a < ND; a++) F.H[i][a] = Math.max(F.H[i][a], F.H[i + 1][a] - .0004); return netezire(F, 4); });
  const Y = new Camp([-.36, .50, -.24], [.36, 1.12, .24], hS), fS = p => { const a = Math.max(semn(Q, ...p), .838 - p[1]), l = Math.max(semn(pic[0], ...p), p[1] - .975), r = Math.max(semn(pic[1], ...p), p[1] - .975); return unire(unire(l, r, .02), a, .025); };
  for (let k = 0; k < Y.d[2]; k++) for (let j = 0; j < Y.d[1]; j++) for (let i = 0; i < Y.d[0]; i++) Y.v[Y.idx(i, j, k)] = fS([Y.min[0] + i * hS, Y.min[1] + j * hS, Y.min[2] + k * hS]);
  const tivS = p => p[1] - (.628 + .012 * neted(.05, .16, Math.abs(p[0]) - .08)), sort = taie(suprafata(Y), [p => p[1] < 1.055, p => tivS(p) > 0], Y, fS); sort.margine = p => ({ talie: 1.055 - p[1], tiv: tivS(p) });
  return { tricou, sort };
}
/* taie plasa cu predicate și trage marginea exact pe linia de tăiere, apoi egalizează triunghiurile pe suprafață */
function taie(M, tai, K, f) {
  const n = M.P.length / 3, ok = new Uint8Array(n); for (let i = 0; i < n; i++) { const p = [M.P[i * 3], M.P[i * 3 + 1], M.P[i * 3 + 2]]; ok[i] = tai.every(t => t(p)) ? 1 : 0; }
  let T = []; for (let i = 0; i < M.T.length; i += 3) if (ok[M.T[i]] + ok[M.T[i + 1]] + ok[M.T[i + 2]] >= 2) T.push(M.T[i], M.T[i + 1], M.T[i + 2]);
  const P = M.P; for (const i of new Set(T)) if (!ok[i]) { /* vârful din afară se întoarce pe muchia spre un vecin dinăuntru */ let c = [0, 0, 0], k = 0; for (let t = 0; t < T.length; t += 3) if (T[t] === i || T[t + 1] === i || T[t + 2] === i) for (const j of [T[t], T[t + 1], T[t + 2]]) if (ok[j]) { c = add(c, [P[j * 3], P[j * 3 + 1], P[j * 3 + 2]]); k++; } c = mul(c, 1 / k); let a = 0, b = 1; const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; for (let q = 0; q < 12; q++) { const m = (a + b) / 2, r = v3.mix(c, p, m); if (tai.every(t => t(r))) a = m; else b = m; } const r = v3.mix(c, p, a); P[i * 3] = r[0]; P[i * 3 + 1] = r[1]; P[i * 3 + 2] = r[2]; }
  let R = strange(P, T); R = insula(R); const mar = marginea(R.T, R.P.length / 3), V = vecini(R.P.length / 3, R.T), g = [0, 0, 0];
  for (let q = 0; q < 14; q++) { const A = R.P.slice(); for (let i = 0; i < V.length; i++) { const L = mar[i] ? [...V[i]].filter(j => mar[j] === mar[i] && mar[i]) : V[i]; if (!L.length) continue; let x = 0, y = 0, z = 0; for (const j of L) { x += A[j * 3]; y += A[j * 3 + 1]; z += A[j * 3 + 2]; } R.P[i * 3] += (x / L.length - A[i * 3]) * .4; R.P[i * 3 + 1] += (y / L.length - A[i * 3 + 1]) * .4; R.P[i * 3 + 2] += (z / L.length - A[i * 3 + 2]) * .4;
      const p = [R.P[i * 3], R.P[i * 3 + 1], R.P[i * 3 + 2]], d = K.la(p[0], p[1], p[2], g), l2 = g[0] * g[0] + g[1] * g[1] + g[2] * g[2] || 1; for (let k = 0; k < 3; k++) R.P[i * 3 + k] -= g[k] * d / l2; } }
  return { P: R.P, T: R.T, mar };
}
function insula(R) { const n = R.P.length / 3, V = vecini(n, R.T), c = new Int32Array(n).fill(-1); let best = 0, bm = 0; for (let i = 0, k = 0; i < n; i++) if (c[i] < 0) { const st = [i]; c[i] = k; let m = 0; while (st.length) { const a = st.pop(); m++; for (const b of V[a]) if (c[b] < 0) { c[b] = k; st.push(b); } } if (m > bm) { bm = m; best = k; } k++; } const T = []; for (let i = 0; i < R.T.length; i += 3) if (c[R.T[i]] === best) T.push(R.T[i], R.T[i + 1], R.T[i + 2]); return strange(R.P, T); }
/* 0 = interior, altfel numărul conturului */
export function marginea(T, n) { const E = new Map(); for (let i = 0; i < T.length; i += 3) for (let k = 0; k < 3; k++) { const a = T[i + k], b = T[i + (k + 1) % 3], q = a < b ? a * 1e6 + b : b * 1e6 + a; E.set(q, (E.get(q) || 0) + 1); } const A = new Map(); for (const [q, c] of E) if (c === 1) { const a = Math.floor(q / 1e6), b = q % 1e6; (A.get(a) || A.set(a, []).get(a)).push(b); (A.get(b) || A.set(b, []).get(b)).push(a); } const m = new Uint8Array(n); let k = 0; for (const a of A.keys()) if (!m[a]) { k++; const st = [a]; m[a] = k; while (st.length) for (const b of A.get(st.pop())) if (!m[b]) { m[b] = k; st.push(b); } } return m; }
