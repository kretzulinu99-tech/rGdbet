/* panza.mjs — căderea materialului: puncte legate cu fire care nu se întind (XPBD, pași mici), greutate, frecare pe corp și fără treceri prin sine. */
import { vecini } from './baza.mjs';
/* fire: muchiile (întindere) și perechile peste muchie (îndoire); lungimile vin din croială */
export function fire(P0, T, { usor = 1, mar } = {}) {
  const E = new Map(), n = P0.length / 3, D = (a, b) => Math.hypot(P0[a * 3] - P0[b * 3], P0[a * 3 + 1] - P0[b * 3 + 1], P0[a * 3 + 2] - P0[b * 3 + 2]);
  for (let i = 0; i < T.length; i += 3) for (let k = 0; k < 3; k++) { const a = T[i + k], b = T[i + (k + 1) % 3], c = T[i + (k + 2) % 3], q = a < b ? a * 1e6 + b : b * 1e6 + a; (E.get(q) || E.set(q, []).get(q)).push(c); }
  const s = [], b = []; for (const [q, o] of E) { const i = Math.floor(q / 1e6), j = q % 1e6; s.push([i, j, D(i, j) * usor]); if (o.length === 2) b.push([o[0], o[1], D(o[0], o[1]) * usor]); }
  /* tivul e cusut dublu: marginea se ține dreaptă pe câțiva centimetri */
  if (mar) { const N = new Map(); for (const [q, o] of E) if (o.length === 1) { const i = Math.floor(q / 1e6), j = q % 1e6; (N.get(i) || N.set(i, []).get(i)).push(j); (N.get(j) || N.set(j, []).get(j)).push(i); } for (const a of N.keys()) for (const p of N.get(a)) { let x = a, y = p; for (let k = 2; k <= 5; k++) { const z = (N.get(y) || []).find(v => v !== x); if (z === undefined || z === a) break; if (a < z) { s.push([a, z, D(a, z) * usor]); if (k < 4) s.push([a, z, D(a, z) * usor]); } x = y; y = z; } } }
  /* amestecate, ca eroarea să nu se adune într-o direcție */
  let r = 7; const am = A => { for (let i = A.length - 1; i > 0; i--) { r = r * 16807 % 2147483647; const j = r % (i + 1); [A[i], A[j]] = [A[j], A[i]]; } return A; }; am(s); am(b);
  const pk = A => ({ n: A.length, i: Uint32Array.from(A, x => x[0]), j: Uint32Array.from(A, x => x[1]), l: Float32Array.from(A, x => x[2]) });
  return { s: pk(s), b: pk(b), n };
}
/* hamuri: cât se poate depărta un punct de locurile prinse, după drumul cel mai scurt pe material; oprește alungirea dintr-un singur pas */
export function hamuri(P0, T, F, grupuri, marja = 1.0) {
  const n = F.n, V = Array.from({ length: n }, () => []); for (const C of [F.s, F.b]) for (let k = 0; k < C.n; k++) { V[C.i[k]].push([C.j[k], C.l[k]]); V[C.j[k]].push([C.i[k], C.l[k]]); }
  const I = [], A = [], L = []; for (const g of grupuri) { const d = new Float32Array(n).fill(1e9), s = new Int32Array(n).fill(-1), Q = [[], []]; const pas = .002, cos = []; const pune = (i, x) => { const c = Math.floor(x / pas); (cos[c] ||= []).push(i); }; for (const i of g) { d[i] = 0; s[i] = i; pune(i, 0); }
    for (let c = 0; c < cos.length; c++) { const q = cos[c]; if (!q) continue; for (let u = 0; u < q.length; u++) { const i = q[u]; if (Math.floor(d[i] / pas) !== c) continue; for (const [j, l] of V[i]) if (d[i] + l < d[j] - 1e-7) { d[j] = d[i] + l; s[j] = s[i]; pune(j, d[j]); } } }
    for (let i = 0; i < n; i++) if (s[i] >= 0 && d[i] > .02 && d[i] < 1.2) { I.push(i); A.push(s[i]); L.push(d[i] * marja); } }
  return { n: I.length, i: Uint32Array.from(I), a: Uint32Array.from(A), l: Float32Array.from(L) };
}
/* pasi: cadre; camp(t) → câmpul de distanțe al corpului la momentul t (0..1); prins: { i, tinta(t) → [x,y,z] } */
export function simuleaza(P, T, F, { cadre = 60, sub = 10, dt = 1 / 60, g = -9.81, gros = .003, frecare = .5, amort = 1.2, moale = 2e-7, indoire = 4e-5, camp, prins = [], sine = .0065, dupa, invM, ham, iter = 1 } = {}) {
  const n = F.n, X = P.slice(), V = new Float32Array(n * 3), O = new Float32Array(n * 3), W = invM || new Float32Array(n).fill(1), h = dt / sub, ge = [0, 0, 0], as = moale / (h * h), ab = indoire / (h * h), vec = sine ? vecini(n, T).map(v => new Set(v)) : null;
  for (const p of prins) W[p.i] = 0;
  const leg = (C, al) => { const { i: I, j: J, l: L } = C; for (let k = 0; k < C.n; k++) { const a = I[k] * 3, b = J[k] * 3, wa = W[I[k]], wb = W[J[k]], w = wa + wb; if (!w) continue; const x = X[a] - X[b], y = X[a + 1] - X[b + 1], z = X[a + 2] - X[b + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-9, m = (d - L[k]) / (d * (w + al)); X[a] -= x * m * wa; X[a + 1] -= y * m * wa; X[a + 2] -= z * m * wa; X[b] += x * m * wb; X[b + 1] += y * m * wb; X[b + 2] += z * m * wb; } };
  /* perechi apropiate care nu sunt vecine: se refac la fiecare cadru */
  let per = []; const perechi = () => { per = []; const c = sine * 1.6, M = new Map(), K = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512, cel = new Int32Array(n * 3); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) cel[i * 3 + k] = Math.floor(X[i * 3 + k] / c); const q = K(cel[i * 3], cel[i * 3 + 1], cel[i * 3 + 2]); (M.get(q) || M.set(q, []).get(q)).push(i); }
    for (let i = 0; i < n; i++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) { const L = M.get(K(cel[i * 3] + a, cel[i * 3 + 1] + b, cel[i * 3 + 2] + d)); if (L) for (const j of L) if (j > i && !vec[i].has(j)) { let ok = 1; for (const q of vec[i]) if (vec[q].has(j)) { ok = 0; break; } if (ok && Math.hypot(X[i * 3] - X[j * 3], X[i * 3 + 1] - X[j * 3 + 1], X[i * 3 + 2] - X[j * 3 + 2]) < c * 1.1) per.push(i, j); } } };
  for (let f = 0; f < cadre; f++) {
    const t0 = f / cadre, t1 = (f + 1) / cadre, C = camp(t1); if (sine) perechi();
    for (let s = 0; s < sub; s++) {
      const t = t0 + (t1 - t0) * (s + 1) / sub, fr = Math.max(0, 1 - amort * h);
      for (let i = 0; i < n; i++) { const k = i * 3; O[k] = X[k]; O[k + 1] = X[k + 1]; O[k + 2] = X[k + 2]; if (W[i]) { V[k + 1] += g * h; X[k] += V[k] * h; X[k + 1] += V[k + 1] * h; X[k + 2] += V[k + 2] * h; } }
      for (const p of prins) { const q = p.tinta(t); X[p.i * 3] = q[0]; X[p.i * 3 + 1] = q[1]; X[p.i * 3 + 2] = q[2]; }
      if (ham) for (let k = 0; k < ham.n; k++) { const i = ham.i[k], a = i * 3, b = ham.a[k] * 3; if (!W[i]) continue; const x = X[a] - X[b], y = X[a + 1] - X[b + 1], z = X[a + 2] - X[b + 2], d = Math.sqrt(x * x + y * y + z * z), l = ham.l[k]; if (d > l) { const m = (d - l) / d; X[a] -= x * m; X[a + 1] -= y * m; X[a + 2] -= z * m; } }
      for (let q = 0; q < iter; q++) leg(F.s, as); leg(F.b, ab); if (sine) for (let k = 0; k < per.length; k += 2) { const a = per[k] * 3, b = per[k + 1] * 3, x = X[a] - X[b], y = X[a + 1] - X[b + 1], z = X[a + 2] - X[b + 2], d = Math.sqrt(x * x + y * y + z * z); if (d < sine && d > 1e-7) { const m = (sine - d) / d * .5; X[a] += x * m; X[a + 1] += y * m; X[a + 2] += z * m; X[b] -= x * m; X[b + 1] -= y * m; X[b + 2] -= z * m; } }
      for (let i = 0; i < n; i++) { if (!W[i]) continue; const k = i * 3, d = C.la(X[k], X[k + 1], X[k + 2], ge) - gros; if (d < 0) { const l = Math.hypot(ge[0], ge[1], ge[2]) || 1, a = ge[0] / l, b = ge[1] / l, c = ge[2] / l; X[k] -= a * d; X[k + 1] -= b * d; X[k + 2] -= c * d; let dx = X[k] - O[k], dy = X[k + 1] - O[k + 1], dz = X[k + 2] - O[k + 2]; const nn = dx * a + dy * b + dz * c; dx -= nn * a; dy -= nn * b; dz -= nn * c; const tl = Math.hypot(dx, dy, dz) || 1e-12, m = Math.min(1, (typeof frecare === 'function' ? frecare(X[k], X[k + 1], X[k + 2]) : frecare) * -d / tl); X[k] -= dx * m; X[k + 1] -= dy * m; X[k + 2] -= dz * m; } }
      for (let k = 0; k < n * 3; k++) V[k] = (X[k] - O[k]) / h * fr;
    }
    if (dupa) dupa(f, X, V);
  }
  return X;
}
