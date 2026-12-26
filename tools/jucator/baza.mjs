/* baza.mjs — vectori, plase de triunghiuri, câmp de distanțe și o cameră simplă pentru verificat rezultatul (PNG). Fără biblioteci. */
import fs from 'fs'; import zlib from 'zlib';
export const v3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] };
/* matrice 3×3 pe rânduri */
export const m3 = { id: () => [1, 0, 0, 0, 1, 0, 0, 0, 1], mul: (a, b) => { const r = Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; },
  app: (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]], tr: m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]],
  rot: (ax, u) => { const [x, y, z] = v3.norm(ax), c = Math.cos(u), s = Math.sin(u), t = 1 - c; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; },
  /* rotația care duce reperul (d0,h0) în (d1,h1): d = direcția osului, h = o axă perpendiculară pe el */
  reper: (d0, h0, d1, h1) => { const F = (d, h) => { d = v3.norm(d); h = v3.norm(v3.sub(h, v3.mul(d, v3.dot(d, h)))); const k = v3.cross(d, h); return [d[0], h[0], k[0], d[1], h[1], k[1], d[2], h[2], k[2]]; }; return m3.mul(F(d1, h1), m3.tr(F(d0, h0))); } };

/* plasă: P Float32Array 3n, T Uint32Array 3m */
export function normale(P, T) {
  const N = new Float32Array(P.length);
  for (let i = 0; i < T.length; i += 3) { const a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const k of [a, b, c]) { N[k] += x; N[k + 1] += y; N[k + 2] += z; } }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}
export function vecini(n, T) { const S = Array.from({ length: n }, () => new Set()); for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i], T[i + 1], T[i + 2]]; S[a].add(b).add(c); S[b].add(a).add(c); S[c].add(a).add(b); } return S.map(s => Uint32Array.from(s)); }
export function netezeste(P, V, it, k, fix) { let A = P.slice(); for (let q = 0; q < it; q++) { const B = A.slice(); for (let i = 0; i < V.length; i++) { const f = fix ? fix[i] : 1; if (!f || !V[i].length) continue; let x = 0, y = 0, z = 0; for (const j of V[i]) { x += A[j * 3]; y += A[j * 3 + 1]; z += A[j * 3 + 2]; } const n = V[i].length, w = k * f; B[i * 3] += (x / n - A[i * 3]) * w; B[i * 3 + 1] += (y / n - A[i * 3 + 1]) * w; B[i * 3 + 2] += (z / n - A[i * 3 + 2]) * w; } A = B; } return A; }
/* păstrează doar vârfurile folosite */
export function strange(P, T, alt = {}) { const M = new Int32Array(P.length / 3).fill(-1); let n = 0; const T2 = Uint32Array.from(T, i => M[i] < 0 ? M[i] = n++ : M[i]), P2 = new Float32Array(n * 3), O = new Uint32Array(n); M.forEach((j, i) => { if (j >= 0) { O[j] = i; for (let k = 0; k < 3; k++) P2[j * 3 + k] = P[i * 3 + k]; } }); return { P: P2, T: T2, O, M }; }

/* ── câmp de distanțe cu semn față de o plasă, într-o bandă din jurul ei; în afara benzii rămâne ±banda ── */
export class Camp {
  constructor(min, max, h) { this.min = min; this.h = h; this.d = [0, 1, 2].map(k => Math.ceil((max[k] - min[k]) / h) + 1); this.v = new Float32Array(this.d[0] * this.d[1] * this.d[2]).fill(1e9); }
  idx(i, j, k) { return (k * this.d[1] + j) * this.d[0] + i; }
  static din(P, T, h, banda, margine = banda + h) {
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const i of T) for (let k = 0; k < 3; k++) { const x = P[i * 3 + k]; if (x < mn[k]) mn[k] = x; if (x > mx[k]) mx[k] = x; }
    const C = new Camp(mn.map(x => x - margine), mx.map(x => x + margine), h), [nx, ny, nz] = C.d, V = C.v, S = new Float32Array(V.length), vn = normaleUnghi(P, T);
    const A = [0, 0, 0], q = [0, 0, 0];
    for (let t = 0; t < T.length; t += 3) {
      const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3, lo = [0, 0, 0], hi = [0, 0, 0];
      for (let k = 0; k < 3; k++) { lo[k] = Math.max(0, Math.floor((Math.min(P[a + k], P[b + k], P[c + k]) - banda - C.min[k]) / h)); hi[k] = Math.min(C.d[k] - 1, Math.ceil((Math.max(P[a + k], P[b + k], P[c + k]) + banda - C.min[k]) / h)); }
      for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) for (let i = lo[0]; i <= hi[0]; i++) {
        A[0] = C.min[0] + i * h; A[1] = C.min[1] + j * h; A[2] = C.min[2] + k * h; const r = aproape(A, P, a, b, c, q), e = C.idx(i, j, k);
        if (r.d < V[e]) { V[e] = r.d; const w = r.w, x = vn[a] * w[0] + vn[b] * w[1] + vn[c] * w[2], y = vn[a + 1] * w[0] + vn[b + 1] * w[1] + vn[c + 1] * w[2], z = vn[a + 2] * w[0] + vn[b + 2] * w[1] + vn[c + 2] * w[2]; S[e] = (A[0] - q[0]) * x + (A[1] - q[1]) * y + (A[2] - q[2]) * z < 0 ? -1 : 1; } } }
    /* interiorul adânc: tot ce nu se leagă de marginea grilei prin celule pozitive */
    for (let e = 0; e < V.length; e++) V[e] = V[e] > 1e8 ? 1e9 : Math.sqrt(V[e]) * S[e];
    const af = new Uint8Array(V.length), st = [0]; af[0] = 1; while (st.length) { const e = st.pop(), i = e % nx, j = (e / nx | 0) % ny, k = e / (nx * ny) | 0; for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const a = i + x, b = j + y, c = k + z; if (a < 0 || b < 0 || c < 0 || a >= nx || b >= ny || c >= nz) continue; const f = C.idx(a, b, c); if (!af[f] && V[f] > 0) { af[f] = 1; st.push(f); } } }
    for (let e = 0; e < V.length; e++) { if (V[e] > 1e8) V[e] = af[e] ? banda : -banda; else if (V[e] > 0 && !af[e]) V[e] = -V[e]; V[e] = Math.max(-banda, Math.min(banda, V[e])); }
    return C;
  }
  la(x, y, z, g) { // interpolare triliniară; g primește gradientul
    const h = this.h, fx = Math.max(0, Math.min(this.d[0] - 1.001, (x - this.min[0]) / h)), fy = Math.max(0, Math.min(this.d[1] - 1.001, (y - this.min[1]) / h)), fz = Math.max(0, Math.min(this.d[2] - 1.001, (z - this.min[2]) / h)), i = fx | 0, j = fy | 0, k = fz | 0, a = fx - i, b = fy - j, c = fz - k, e = this.idx(i, j, k), X = this.d[0], Z = X * this.d[1], V = this.v;
    const c00 = V[e] * (1 - a) + V[e + 1] * a, c10 = V[e + X] * (1 - a) + V[e + X + 1] * a, c01 = V[e + Z] * (1 - a) + V[e + Z + 1] * a, c11 = V[e + Z + X] * (1 - a) + V[e + Z + X + 1] * a, c0 = c00 * (1 - b) + c10 * b, c1 = c01 * (1 - b) + c11 * b;
    if (g) { g[2] = (c1 - c0) / h; g[1] = ((c10 - c00) * (1 - c) + (c11 - c01) * c) / h; g[0] = (((V[e + 1] - V[e]) * (1 - b) + (V[e + X + 1] - V[e + X]) * b) * (1 - c) + ((V[e + Z + 1] - V[e + Z]) * (1 - b) + (V[e + Z + X + 1] - V[e + Z + X]) * b) * c) / h; }
    return c0 * (1 - c) + c1 * c;
  }
}
function normaleUnghi(P, T) { const N = new Float32Array(P.length); for (let i = 0; i < T.length; i += 3) { const a = [0, 1, 2].map(q => [P[T[i + q] * 3], P[T[i + q] * 3 + 1], P[T[i + q] * 3 + 2]]), n = v3.norm(v3.cross(v3.sub(a[1], a[0]), v3.sub(a[2], a[0]))); for (let q = 0; q < 3; q++) { const e1 = v3.norm(v3.sub(a[(q + 1) % 3], a[q])), e2 = v3.norm(v3.sub(a[(q + 2) % 3], a[q])), u = Math.acos(Math.max(-1, Math.min(1, v3.dot(e1, e2)))), k = T[i + q] * 3; N[k] += n[0] * u; N[k + 1] += n[1] * u; N[k + 2] += n[2] * u; } } return N; }
/* cel mai apropiat punct de pe triunghi (Ericson); întoarce distanța la pătrat și ponderile */
const W = [0, 0, 0], R = { d: 0, w: W };
export function aproape(p, P, a, b, c, q) {
  const abx = P[b] - P[a], aby = P[b + 1] - P[a + 1], abz = P[b + 2] - P[a + 2], acx = P[c] - P[a], acy = P[c + 1] - P[a + 1], acz = P[c + 2] - P[a + 2], apx = p[0] - P[a], apy = p[1] - P[a + 1], apz = p[2] - P[a + 2];
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; let v = 0, w = 0;
  if (d1 <= 0 && d2 <= 0) { v = 0; w = 0; } else {
    const bpx = p[0] - P[b], bpy = p[1] - P[b + 1], bpz = p[2] - P[b + 2], d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
    if (d3 >= 0 && d4 <= d3) { v = 1; w = 0; } else { const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { v = d1 / (d1 - d3); w = 0; } else {
      const cpx = p[0] - P[c], cpy = p[1] - P[c + 1], cpz = p[2] - P[c + 2], d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
      if (d6 >= 0 && d5 <= d6) { v = 0; w = 1; } else { const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { v = 0; w = d2 / (d2 - d6); } else { const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + d5 - d6); v = 1 - w; } else { const den = 1 / (va + vb + vc); v = vb * den; w = vc * den; } } } } } }
  const u = 1 - v - w; q[0] = P[a] * u + P[b] * v + P[c] * w; q[1] = P[a + 1] * u + P[b + 1] * v + P[c + 1] * w; q[2] = P[a + 2] * u + P[b + 2] * v + P[c + 2] * w; W[0] = u; W[1] = v; W[2] = w; R.d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; return R;
}

/* ── „surface nets”: suprafața f=0 a unui câmp, ca plasă uniformă ── */
export function suprafata(C, iso = 0) {
  const [nx, ny, nz] = C.d, V = C.v, id = new Int32Array(V.length).fill(-1), P = [], T = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let x = 0, y = 0, z = 0, n = 0, s = 0; const g = []; for (let c = 0; c < 8; c++) { g[c] = V[C.idx(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))] - iso; if (g[c] < 0) s++; } if (!s || s === 8) continue;
    for (const [a, b] of MUCHII) if (g[a] < 0 !== g[b] < 0) { const t = g[a] / (g[a] - g[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; } id[C.idx(i, j, k)] = P.length / 3; P.push(C.min[0] + (i + x / n) * C.h, C.min[1] + (j + y / n) * C.h, C.min[2] + (k + z / n) * C.h); }
  const quad = (a, b, c, d, inv) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (inv) [b, d] = [d, b]; const D = (p, q) => (P[p * 3] - P[q * 3]) ** 2 + (P[p * 3 + 1] - P[q * 3 + 1]) ** 2 + (P[p * 3 + 2] - P[q * 3 + 2]) ** 2; if (D(a, c) <= D(b, d)) T.push(a, b, c, a, c, d); else T.push(a, b, d, b, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = V[C.idx(i, j, k)] - iso < 0, I = (x, y, z) => id[C.idx(i + x, j + y, k + z)];
    if (a !== V[C.idx(i + 1, j, k)] - iso < 0) quad(I(0, -1, -1), I(0, 0, -1), I(0, 0, 0), I(0, -1, 0), !a); if (a !== V[C.idx(i, j + 1, k)] - iso < 0) quad(I(-1, 0, -1), I(-1, 0, 0), I(0, 0, 0), I(0, 0, -1), !a); if (a !== V[C.idx(i, j, k + 1)] - iso < 0) quad(I(-1, -1, 0), I(0, -1, 0), I(0, 0, 0), I(-1, 0, 0), !a); }
  return { P: Float32Array.from(P), T: Uint32Array.from(T) };
}
const MUCHII = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

/* ── cameră de verificare: plase colorate, lumină simplă, PNG ── */
export function poza(fis, plase, { w = 700, h = 900, yaw = 0, pitch = 0, cx = 0, cy = .9, cz = 0, inalt = 2 } = {}) {
  const S = 2, W = w * S, H = h * S, Z = new Float32Array(W * H).fill(-1e9), C = new Float32Array(W * H * 3), sc = H / inalt, cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  for (let i = 0; i < W * H; i++) { C[i * 3] = .13; C[i * 3 + 1] = .15; C[i * 3 + 2] = .2; }
  const L1 = v3.norm([-.5, .8, .75]), L2 = v3.norm([.9, .3, -.35]);
  for (const m of plase) { const N = m.N || normale(m.P, m.T), n = m.P.length / 3, Q = new Float32Array(n * 3), M = new Float32Array(n * 3), r = (x, y, z, o, i) => { const a = x * cyw + z * syw, b = -x * syw + z * cyw; o[i] = a; o[i + 1] = y * cp - b * sp; o[i + 2] = y * sp + b * cp; };
    for (let i = 0; i < n; i++) { r(m.P[i * 3] - cx, m.P[i * 3 + 1] - cy, m.P[i * 3 + 2] - cz, Q, i * 3); r(N[i * 3], N[i * 3 + 1], N[i * 3 + 2], M, i * 3); Q[i * 3] = W / 2 + Q[i * 3] * sc; Q[i * 3 + 1] = H / 2 - Q[i * 3 + 1] * sc; }
    for (let t = 0; t < m.T.length; t += 3) { const a = m.T[t] * 3, b = m.T[t + 1] * 3, c = m.T[t + 2] * 3, ar = (Q[b] - Q[a]) * (Q[c + 1] - Q[a + 1]) - (Q[b + 1] - Q[a + 1]) * (Q[c] - Q[a]); if (!ar) continue; if (ar > 0 && !m.dublu) continue;
      const x0 = Math.max(0, Math.floor(Math.min(Q[a], Q[b], Q[c]))), x1 = Math.min(W - 1, Math.ceil(Math.max(Q[a], Q[b], Q[c]))), y0 = Math.max(0, Math.floor(Math.min(Q[a + 1], Q[b + 1], Q[c + 1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(Q[a + 1], Q[b + 1], Q[c + 1])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + .5, py = y + .5, u = ((Q[b] - px) * (Q[c + 1] - py) - (Q[b + 1] - py) * (Q[c] - px)) / ar, v = ((Q[c] - px) * (Q[a + 1] - py) - (Q[c + 1] - py) * (Q[a] - px)) / ar, q = 1 - u - v; if (u < 0 || v < 0 || q < 0) continue; const z = Q[a + 2] * u + Q[b + 2] * v + Q[c + 2] * q, e = y * W + x; if (z <= Z[e]) continue; Z[e] = z;
        let nx = M[a] * u + M[b] * v + M[c] * q, ny = M[a + 1] * u + M[b + 1] * v + M[c + 1] * q, nz = M[a + 2] * u + M[b + 2] * v + M[c + 2] * q; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (nz < 0 && m.dublu) { nx = -nx; ny = -ny; nz = -nz; }
        const li = .16 + .78 * Math.max(0, nx * L1[0] + ny * L1[1] + nz * L1[2]) + .5 * Math.max(0, nx * L2[0] + ny * L2[1] + nz * L2[2]), k = m.ao ? m.ao[m.T[t]] * u + m.ao[m.T[t + 1]] * v + m.ao[m.T[t + 2]] * q : 1; const col = m.vc ? [0, 1, 2].map(g => m.vc[a + g] * u + m.vc[b + g] * v + m.vc[c + g] * q) : m.c || [.8, .8, .8]; for (let g = 0; g < 3; g++) C[e * 3 + g] = col[g] * li * k; } } }
  const o = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let g = 0; g < 3; g++) { let s = 0; for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) s += Math.min(1, C[((y * S + b) * W + x * S + a) * 3 + g]); o[y * (w * 3 + 1) + 1 + x * 3 + g] = Math.round(255 * Math.pow(s / S / S, 1 / 2.2)); }
  const crc = b => { let c = -1; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); } return (c ^ -1) >>> 0; }, ch = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), r = Buffer.alloc(12 + d.length); r.writeUInt32BE(d.length, 0); b.copy(r, 4); r.writeUInt32BE(crc(b), 8 + d.length); return r; }, hd = Buffer.alloc(13); hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 2;
  fs.writeFileSync(fis, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', hd), ch('IDAT', zlib.deflateSync(o)), ch('IEND', Buffer.alloc(0))]));
}
