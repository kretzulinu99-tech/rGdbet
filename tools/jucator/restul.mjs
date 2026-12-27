/* restul.mjs — ce se vede din corp în afara hainelor (cap, gât, brațe, genunchi), jambierele, ghetele și părul. */
import { Camp, suprafata, normale, vecini, netezeste, strange } from './baza.mjs'; import { marginea } from './haine.mjs';
/* împarte fiecare triunghi în patru și rotunjește (Loop, simplificat) */
export function rotunjeste(P, T) {
  const n = P.length / 3, V = vecini(n, T), E = new Map(), Q = [...P], T2 = [], op = new Map(); for (let i = 0; i < T.length; i += 3) for (let k = 0; k < 3; k++) { const a = T[i + k], b = T[i + (k + 1) % 3], q = a < b ? a * 1e6 + b : b * 1e6 + a; (op.get(q) || op.set(q, []).get(q)).push(T[i + (k + 2) % 3]); }
  const mij = (a, b) => { const q = a < b ? a * 1e6 + b : b * 1e6 + a; if (E.has(q)) return E.get(q); const o = op.get(q), i = Q.length / 3; for (let k = 0; k < 3; k++) Q.push(o.length === 2 ? (P[a * 3 + k] + P[b * 3 + k]) * .375 + (P[o[0] * 3 + k] + P[o[1] * 3 + k]) * .125 : (P[a * 3 + k] + P[b * 3 + k]) / 2); E.set(q, i); return i; };
  for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i], T[i + 1], T[i + 2]], x = mij(a, b), y = mij(b, c), z = mij(c, a); T2.push(a, x, z, x, b, y, z, y, c, x, y, z); }
  const marg = new Uint8Array(n); for (const [q, o] of op) if (o.length === 1) { marg[Math.floor(q / 1e6)] = 1; marg[q % 1e6] = 1; }
  for (let i = 0; i < n; i++) { if (marg[i] || !V[i].length) continue; const m = V[i].length, b = m === 3 ? 3 / 16 : 3 / (8 * m); for (let k = 0; k < 3; k++) { let s = 0; for (const j of V[i]) s += P[j * 3 + k]; Q[i * 3 + k] = P[i * 3 + k] * (1 - m * b) + s * b; } }
  return { P: Float32Array.from(Q), T: Uint32Array.from(T2) };
}
export const alege = (P, T, f) => { const o = []; for (let i = 0; i < T.length; i += 3) if (f(T[i], T[i + 1], T[i + 2])) o.push(T[i], T[i + 1], T[i + 2]); return strange(P, o); };
const umfla = (P, T, g) => { const N = normale(P, T), Q = P.slice(); for (let i = 0; i < Q.length / 3; i++) { const e = typeof g === 'function' ? g(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) : g; for (let k = 0; k < 3; k++) Q[i * 3 + k] += N[i * 3 + k] * e; } return Q; };
const nt = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/* închidere: golurile dintre degete dispar, conturul rămâne */
function inchide(P, T, h, mare, fin) { const A = Camp.din(P, T, h, mare + 2.5 * h), B = suprafata(A, mare), C = Camp.din(B.P, B.T, h, mare + 2.5 * h), D = suprafata(C, fin - mare); return D; }

export function jambiere(C, fin) {
  const T = Uint32Array.from(C.G.body), y = i => fin[i * 3 + 1], M = alege(fin, T, (a, b, c) => [a, b, c].every(i => y(i) > .045 && y(i) < .487)), V = vecini(M.P.length / 3, M.T);
  M.P = umfla(M.P, M.T, (x, Y) => .0045 + .0030 * nt(.436, .444, Y) + .0030 * nt(.16, .24, Y) * nt(.44, .36, Y)); M.P = netezeste(M.P, V, 2, .3); const R = rotunjeste(M.P, M.T), m = marginea(R.T, R.P.length / 3); for (let i = 0; i < m.length; i++) if (m[i] && R.P[i * 3 + 1] > .4) R.P[i * 3 + 1] = .474; return R;   // marginea de sus, dreaptă
}
export function ghete(C, fin) {
  const T = Uint32Array.from(C.G.body), L = []; for (const s of [1, -1]) { const M = alege(fin, T, (a, b, c) => [a, b, c].every(i => fin[i * 3 + 1] < .15 && fin[i * 3] * s > 0)), D = inchide(M.P, M.T, .0055, .024, .0075); L.push(D); }
  return L.map(D => { /* taie la gleznă și îngroașă talpa */ const P = D.P; for (let i = 0; i < P.length / 3; i++) if (P[i * 3 + 1] < .012) P[i * 3 + 1] = Math.max(-.010, P[i * 3 + 1] < .004 ? -.010 : P[i * 3 + 1]); const V = vecini(P.length / 3, D.T), Q = netezeste(P, V, 3, .45), tai = i => { const y = Q[i * 3 + 1], z = Q[i * 3 + 2]; return y < .098 - .16 * Math.max(0, z - .02); }; return alege(Q, D.T, (a, b, c) => tai(a) && tai(b) && tai(c)); });
}
/* calota părului: pielea capului de la ceafă până la frunte; `h` = cât de lung e părul acolo (scurt la margine);
   `peste` = cu cât coboară plasa sub linia părului, când marginea o taie desenul (portarul) */
export function par(C, fin, peste = 0) {
  const T = Uint32Array.from(C.G.body), S0 = C.P, y = i => S0[i * 3 + 1], z = i => S0[i * 3 + 2], x = i => Math.abs(S0[i * 3]);
  const intra = i => { const Y = y(i), Z = z(i), X = x(i); if (Y < 1.60) return false; const lin = Z > .10 ? 1.782 - .02 * (X / .06) : Z > .055 ? 1.735 : Z > .035 ? 1.70 : 1.628 + Math.max(0, Z + .03) * .5; return Y > lin - peste; };
  const M = alege(fin, T, (a, b, c) => intra(a) && intra(b) && intra(c)), R = rotunjeste(M.P, M.T), n = R.P.length / 3, V = vecini(n, R.T), P = netezeste(R.P, V, 4, .45), m = marginea(R.T, n), B = []; for (let i = 0; i < n; i++) if (m[i]) B.push(i);
  const h = new Uint8Array(n); for (let i = 0; i < n; i++) { let d = 1; for (const j of B) d = Math.min(d, Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2])); h[i] = Math.round(255 * nt(-.004, .06, d)); }
  return { P, T: R.T, h };
}
/* banda gulerului: urmează conturul tricoului și se ridică pe gât */
export function guler(M, P, camp, { lat = .016, randuri = 4 } = {}) {
  const n = P.length / 3, N = normale(P, M.T), nr = {}; for (let i = 0; i < n; i++) if (M.mar[i]) (nr[M.mar[i]] ||= []).push(i); const k = Object.keys(nr).map(q => [q, nr[q].reduce((s, i) => s + M.P[i * 3 + 1], 0) / nr[q].length]).sort((a, b) => b[1] - a[1])[0][0];
  const E = new Map(), cat = new Map(); for (let i = 0; i < M.T.length; i += 3) for (let q = 0; q < 3; q++) { const a = M.T[i + q], b = M.T[i + (q + 1) % 3], c = a < b ? a * 1e6 + b : b * 1e6 + a; cat.set(c, (cat.get(c) || 0) + 1); } for (let i = 0; i < M.T.length; i += 3) for (let q = 0; q < 3; q++) { const a = M.T[i + q], b = M.T[i + (q + 1) % 3]; if (M.mar[a] == k && M.mar[b] == k && cat.get(a < b ? a * 1e6 + b : b * 1e6 + a) === 1) E.set(a, b); }
  const ord = []; let a = E.keys().next().value, s0 = a; do { ord.push(a); a = E.get(a); } while (a !== undefined && a !== s0 && ord.length < 5000);
  /* 140 de puncte la distanțe egale, netezite */
  let L = ord.map(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]); const net = (A, it) => { for (let q = 0; q < it; q++) A = A.map((p, i) => p.map((v, x) => v * .5 + (A[(i + 1) % A.length][x] + A[(i + A.length - 1) % A.length][x]) * .25)); return A; }; L = net(L, 6);
  const lung = [0]; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length]; lung.push(lung[i] + Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); } const m = 140, tot = lung[L.length]; let R = []; for (let i = 0, j = 0; i < m; i++) { const d = i / m * tot; while (lung[j + 1] < d) j++; const f = (d - lung[j]) / (lung[j + 1] - lung[j]), p = L[j], q = L[(j + 1) % L.length]; R.push(p.map((v, x) => v * (1 - f) + q[x] * f)); } R = net(R, 5);
  const Q = [], T = [], uv = [], g = [0, 0, 0], ax = R.reduce((s, p) => [s[0] + p[0] / m, s[1] + p[1] / m, s[2] + p[2] / m], [0, 0, 0]);
  for (let i = 0; i < m; i++) { const p = R[i], q = R[(i + 1) % m], o = R[(i + m - 1) % m]; let t = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], l = Math.hypot(...t); t = t.map(v => v / l); let nn = [p[3], p[4], p[5]]; l = Math.hypot(...nn); nn = nn.map(v => v / l); let d = [t[1] * nn[2] - t[2] * nn[1], t[2] * nn[0] - t[0] * nn[2], t[0] * nn[1] - t[1] * nn[0]]; if (d[0] * (ax[0] - p[0]) + (d[1] - .3) * 0 + d[2] * (ax[2] - p[2]) + d[1] * .05 < 0) d = d.map(v => -v);
    d = [d[0] * .75, d[1] * .75 + .55, d[2] * .75]; l = Math.hypot(...d); d = d.map(v => v / l);
    for (let r = 0; r < randuri; r++) { const f = r / (randuri - 1), e = -.005 + f * lat, u = .0022 * (1 - f) + .001; const c = [p[0] + d[0] * e + nn[0] * u, p[1] + d[1] * e + nn[1] * u, p[2] + d[2] * e + nn[2] * u]; for (let w = 0; w < 4; w++) { const v = camp.la(c[0], c[1], c[2], g) - .0045, l2 = g[0] * g[0] + g[1] * g[1] + g[2] * g[2] || 1; if (v < 0) for (let x = 0; x < 3; x++) c[x] -= g[x] * v / l2; } Q.push(...c); } }
  for (let i = 0; i < m; i++) for (let r = 0; r < randuri - 1; r++) { const a = i * randuri + r, b = ((i + 1) % m) * randuri + r; T.push(a, b, a + 1, b, b + 1, a + 1); }
  const Z = { P: Float32Array.from(Q), T: Uint32Array.from(T) }, NZ = normale(Z.P, Z.T); let s = 0; for (let i = 0; i < m; i++) { const j = i * randuri + 1, c = R[i]; s += NZ[j * 3] * c[3] + NZ[j * 3 + 1] * c[4] + NZ[j * 3 + 2] * c[5]; } if (s < 0) for (let i = 0; i < Z.T.length; i += 3) { const x = Z.T[i + 1]; Z.T[i + 1] = Z.T[i + 2]; Z.T[i + 2] = x; } return Z;
}
