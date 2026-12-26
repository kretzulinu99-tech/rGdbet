/* codec.mjs — împachetarea plasei: legăturile dintre triunghiuri se deduc mergând din muchie în muchie, iar fiecare punct se scrie ca abatere mică față de o predicție.
   Fișier: 'RGJ1', lungimea antetului (u32), antet JSON, apoi șirurile de octeți, totul gzip. Decodorul stă în web/js/jucator.js. */
import zlib from 'zlib';
export const PAS = 8000, PASUV = 1000;        // puncte pe metru: poziție 1/8 mm, desfășurare 1 mm
const HB = 19, HM = (1 << HB) - 1;
/* grup: { nume, P: Float32Array, T, uv?: Float32Array, oct?: { nume: Uint8Array } } */
export function codeaza(grupuri, extra = {}) {
  const ant = { ...extra, pas: PAS, pasuv: PASUV, g: [], s: [] }, bufs = [], pune = (nume, a) => { const b = Buffer.from(a.buffer ? a.buffer.slice(a.byteOffset, a.byteOffset + a.byteLength) : a); ant.s.push([nume, b.length]); bufs.push(b); };
  const O = { op: [], ex: [], lat: [] }, oct = {}; const zz = v => v < 0 ? -v * 2 - 1 : v * 2, scrie = (n, v) => { v = zz(v); (O[n] ||= []); if (v < 255) O[n].push(v); else { O[n].push(255); O.lat.push(v & 255, v >> 8); } };
  for (const G of grupuri) {
    const n = G.P.length / 3, T = G.T, nt = T.length / 3, Q = new Int32Array(n * 3), U = G.uv ? new Int32Array(n * 2) : null, at = Object.keys(G.oct || {}); for (let i = 0; i < n * 3; i++) Q[i] = Math.round(G.P[i] * PAS); if (U) for (let i = 0; i < n * 2; i++) U[i] = Math.round(G.uv[i] * PASUV);
    const E = new Map(); for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) E.set(T[t * 3 + k] * 65536 + T[t * 3 + (k + 1) % 3], t);
    const nou = new Int32Array(n).fill(-1), vechi = [], fac = new Uint8Array(nt), nxt = new Int32Array(n).fill(-1), prv = new Int32Array(n).fill(-1), out = []; let cate = 0, ult = [0, 0, 0], ultu = [0, 0];
    const adauga = (v, a, b, c) => { nou[v] = cate++; vechi.push(v); for (let k = 0; k < 3; k++) scrie('p' + k, Q[v * 3 + k] - (a < 0 ? ult[k] : Q[a * 3 + k] + Q[b * 3 + k] - Q[c * 3 + k])); if (U) for (let k = 0; k < 2; k++) scrie('u' + k, U[v * 2 + k] - (a < 0 ? ultu[k] : U[a * 2 + k] + U[b * 2 + k] - U[c * 2 + k])); for (const x of at) scrie(x, G.oct[x][v] - (a < 0 ? 128 : (G.oct[x][a] + G.oct[x][b]) >> 1)); ult = [Q[v * 3], Q[v * 3 + 1], Q[v * 3 + 2]]; if (U) ultu = [U[v * 2], U[v * 2 + 1]]; };
    const leaga = (a, v, b) => { nxt[a] = v; prv[v] = a; nxt[v] = b; prv[b] = v; };
    for (let t0 = 0; t0 < nt; t0++) {
      if (fac[t0]) continue; const st = [], v = [T[t0 * 3], T[t0 * 3 + 1], T[t0 * 3 + 2]]; for (const x of v) if (nou[x] < 0) { O.op.push(0); adauga(x, -1); } else { O.op.push(3); O.ex.push(nou[x] & 255, nou[x] >> 8); } fac[t0] = 1; out.push(...v);
      for (let k = 2; k >= 0; k--) st.push([v[(k + 1) % 3], v[k], v[(k + 2) % 3]]);
      nxt[v[1]] = v[0]; prv[v[0]] = v[1]; nxt[v[0]] = v[2]; prv[v[2]] = v[0]; nxt[v[2]] = v[1]; prv[v[1]] = v[2];
      while (st.length) { const [a, b, c] = st.pop(), t = E.get(a * 65536 + b); if (t !== undefined && fac[t]) continue; if (t === undefined) { O.op.push(4); continue; } fac[t] = 1; let k = 0; while (T[t * 3 + k] !== a || T[t * 3 + (k + 1) % 3] !== b) k++; const x = T[t * 3 + (k + 2) % 3];
        if (nou[x] < 0) { O.op.push(0); adauga(x, a, b, c); } else if (nxt[b] === x) O.op.push(1); else if (prv[a] === x) O.op.push(2); else { O.op.push(3); O.ex.push(nou[x] & 255, nou[x] >> 8); }
        out.push(a, b, x); leaga(a, x, b); st.push([a, x, b], [x, b, a]); }
    }
    ant.g.push({ n: G.nume, v: cate, t: nt, u: U ? 1 : 0, a: at }); G.ordine = vechi; G.T2 = Uint32Array.from(out, x => nou[x]);
  }
  for (const k of Object.keys(O)) pune(k, Uint8Array.from(O[k])); const j = Buffer.from(JSON.stringify(ant)), h = Buffer.alloc(8); h.write('RGJ1', 0, 'latin1'); h.writeUInt32LE(j.length, 4); const brut = Buffer.concat([h, j, ...bufs]); return { brut, gz: zlib.gzipSync(brut, { level: 9, memLevel: 9 }), marimi: Object.fromEntries(Object.keys(O).map(k => [k, zlib.deflateRawSync(Uint8Array.from(O[k]), { level: 9 }).length])) };
}
