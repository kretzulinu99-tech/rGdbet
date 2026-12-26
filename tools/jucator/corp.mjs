/* corp.mjs — corpul: plasa MakeHuman (CC0), făcută bărbat atletic, așezată cu mâinile în șold.
   Axele: x spre stânga jucătorului, y în sus, z spre fața lui; metri, tălpile la y = 0. */
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { v3, m3 } from './baza.mjs';
export function incarca(dir) { const citeste = f => zlib.gunzipSync(fs.readFileSync(path.join(dir, f + '.gz'))).toString('utf8');
  const V = [], G = {}; let g = '';
  for (const l of citeste('base.obj').split('\n')) { if (l.startsWith('v ')) { const a = l.split(/\s+/); V.push(+a[1], +a[2], +a[3]); } else if (l.startsWith('g ')) { g = l.slice(2).trim(); G[g] ||= []; } else if (l.startsWith('f ')) { const a = l.trim().split(/\s+/).slice(1).map(x => parseInt(x) - 1); for (let i = 1; i + 1 < a.length; i++) if (a[i + 1] !== a[0]) G[g].push(a[0], a[i], a[i + 1]); } }
  const P = Float32Array.from(V), tinta = (f, k) => { for (const l of citeste(f).split('\n')) { if (!l || l[0] === '#') continue; const a = l.trim().split(/\s+/), i = a[0] * 3; P[i] += a[1] * k; P[i + 1] += a[2] * k; P[i + 2] += a[3] * k; } };
  tinta('african-male-young.target', 1); tinta('universal-male-young-maxmuscle-averageweight.target', .72);
  const sk = JSON.parse(citeste('default.mhskel')), we = JSON.parse(citeste('default_weights.mhw')).weights;
  let jos = 1e9; for (const i of G.body) jos = Math.min(jos, P[i * 3 + 1]); for (let i = 0; i < P.length; i++) P[i] = (i % 3 === 1 ? P[i] - jos : P[i]) * .1;
  const J = n => { const a = sk.joints[n], s = [0, 0, 0]; for (const i of a) for (let k = 0; k < 3; k++) s[k] += P[i * 3 + k] / a.length; return s; };
  const B = {}; for (const n in sk.bones) B[n] = { p: sk.bones[n].parent, a: J(sk.bones[n].head), b: J(sk.bones[n].tail) };
  const ord = [], pune = n => { if (ord.includes(n)) return; if (B[n].p) pune(B[n].p); ord.push(n); }; Object.keys(B).forEach(pune);
  /* ponderile, pe vârf: [os, pondere] */
  const S = Array.from({ length: P.length / 3 }, () => []); ord.forEach((n, bi) => (we[n] || []).forEach(([i, w]) => S[i].push([bi, w]))); S.forEach(s => { const t = s.reduce((x, y) => x + y[1], 0); if (t) s.forEach(x => x[1] /= t); else s.push([0, 1]); });
  return { P, G, B, ord, S };
}
/* rot: { os: matrice în axele lumii } → matricele tuturor oaselor; fiecare os se rotește în jurul capului său, după părinte */
export function schelet(C, rot, mut = {}) {
  const M = {}; for (const n of C.ord) { const b = C.B[n], p = b.p && M[b.p], R = rot[n] ? (p ? m3.mul(p.R, rot[n]) : rot[n]) : p ? p.R : m3.id(), a = p ? v3.add(m3.app(p.R, v3.sub(b.a, C.B[b.p].a)), p.a) : b.a; M[n] = { R, a: mut[n] ? v3.add(a, mut[n]) : a }; }
  return M;
}
export function imbraca(P, S, C, M) { // skinning liniar
  const Q = new Float32Array(P.length), O = C.ord.map(n => ({ R: M[n].R, a: M[n].a, o: C.B[n].a }));
  for (let i = 0; i < S.length; i++) { let x = 0, y = 0, z = 0; const px = P[i * 3], py = P[i * 3 + 1], pz = P[i * 3 + 2]; for (const [b, w] of S[i]) { const o = O[b], R = o.R, a = px - o.o[0], c = py - o.o[1], d = pz - o.o[2]; x += w * (R[0] * a + R[1] * c + R[2] * d + o.a[0]); y += w * (R[3] * a + R[4] * c + R[5] * d + o.a[1]); z += w * (R[6] * a + R[7] * c + R[8] * d + o.a[2]); } Q[i * 3] = x; Q[i * 3 + 1] = y; Q[i * 3 + 2] = z; }
  return Q;
}
