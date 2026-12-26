/* simplifica.mjs — mai puține triunghiuri: se strâng muchiile, întâi cele care schimbă cel mai puțin forma (eroare pătratică).
   Punctele rămase nu se mută, deci își păstrează ponderile și celelalte date; `orig` spune de unde vine fiecare. */
export function simplifica(P, T, tinta) {
  const nv = P.length / 3, F = []; for (let i = 0; i < T.length; i += 3) F.push([T[i], T[i + 1], T[i + 2]]);
  if (F.length <= tinta) return { P: Float32Array.from(P), T: Uint32Array.from(T), orig: Uint32Array.from({ length: nv }, (_, i) => i) };
  const V = Array.from({ length: nv }, () => new Set()); F.forEach((f, i) => f.forEach(v => V[v].add(i)));
  const Q = new Float64Array(nv * 10), ver = new Int32Array(nv);
  const p = v => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nor = (a, b, c) => cross(sub(p(b), p(a)), sub(p(c), p(a)));
  const plan = (v, n, d, w) => { const u = [n[0], n[1], n[2], d]; let k = v * 10; for (let i = 0; i < 4; i++) for (let j = i; j < 4; j++) Q[k++] += w * u[i] * u[j]; };
  const comune = (a, b) => [...V[a]].filter(i => F[i].includes(b));
  const vec = v => { const s = new Set(); for (const i of V[v]) for (const x of F[i]) if (x !== v) s.add(x); return s; };
  F.forEach((f, i) => {
    const n = nor(...f), l = Math.hypot(...n); if (!l) return; const u = n.map(x => x / l); f.forEach(v => plan(v, u, -dot(u, p(f[0])), l));
    for (let k = 0; k < 3; k++) { const a = f[k], b = f[(k + 1) % 3]; if (comune(a, b).length !== 1) continue; let m = cross(sub(p(b), p(a)), u); const q = Math.hypot(...m) || 1; m = m.map(x => x / q); const d = -dot(m, p(a)); plan(a, m, d, l * 12); plan(b, m, d, l * 12); }   // marginile hainelor rămân la locul lor
  });
  const cost = (u, v) => { const [x, y, z] = p(v), h = [x, y, z, 1]; let k = 0, s = 0; for (let i = 0; i < 4; i++) for (let j = i; j < 4; j++, k++) s += (Q[u * 10 + k] + Q[v * 10 + k]) * h[i] * h[j] * (i === j ? 1 : 2); return s; };
  const H = [], pune = e => { let i = H.push(e) - 1; while (i) { const q = (i - 1) >> 1; if (H[q][0] <= e[0]) break; H[i] = H[q]; i = q; } H[i] = e; };
  const scoate = () => { const sus = H[0], e = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= e[0]) break; H[i] = H[c]; i = c; } H[i] = e; } return sus; };
  const muchie = (u, v) => pune([cost(u, v), u, v, ver[u], ver[v]]);
  for (let u = 0; u < nv; u++) for (const v of vec(u)) muchie(u, v);
  let nf = F.length;
  const voie = (u, v) => {
    const s = comune(u, v); if (!s.length || s.length > 2) return false;
    const a = vec(u), b = vec(v);
    if (s.length === 2 && [...a].some(w => comune(u, w).length === 1)) return false;           // un punct de pe margine se mută doar de-a lungul ei
    let c = 0; for (const w of a) if (b.has(w)) c++; if (c !== s.length) return false;          // altfel plasa s-ar lipi de ea însăși
    for (const i of V[u]) { if (s.includes(i)) continue; const f = F[i], n = nor(...f), m = nor(...f.map(x => x === u ? v : x)); if (dot(n, m) <= .3 * Math.hypot(...n) * Math.hypot(...m)) return false; }
    return true;
  };
  while (nf > tinta && H.length) {
    const [, u, v, a, b] = scoate(); if (ver[u] !== a || ver[v] !== b || !voie(u, v)) continue;
    for (const i of [...V[u]]) { if (F[i].includes(v)) { for (const x of F[i]) V[x].delete(i); F[i] = null; nf--; } else { F[i] = F[i].map(x => x === u ? v : x); V[v].add(i); } }
    V[u].clear(); for (let k = 0; k < 10; k++) Q[v * 10 + k] += Q[u * 10 + k]; ver[u]++; ver[v]++;
    for (const w of vec(v)) { muchie(w, v); muchie(v, w); }
  }
  const M = new Int32Array(nv).fill(-1), orig = [], T2 = [];
  for (const f of F) if (f) for (const x of f) { if (M[x] < 0) { M[x] = orig.length; orig.push(x); } T2.push(M[x]); }
  return { P: Float32Array.from(orig.flatMap(p)), T: Uint32Array.from(T2), orig: Uint32Array.from(orig) };
}
