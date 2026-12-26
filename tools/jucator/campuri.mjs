/* campuri.mjs — câmpurile de distanțe ale corpului pe drumul spre poziția finală; se calculează pe mai multe fire și se păstrează pe disc. */
import { Worker, isMainThread, parentPort, workerData } from 'worker_threads'; import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { fileURLToPath } from 'url'; import { Camp } from './baza.mjs';
const EU = fileURLToPath(import.meta.url);
/* lista: [{ P, T }] → câmpuri; dir = dosarul de păstrare */
export async function campuri(lista, h, banda, dir, fire = 3) {
  const k = crypto.createHash('sha1').update(`${h} ${banda} 1`); lista.forEach(m => k.update(Buffer.from(m.P.buffer)).update(Buffer.from(m.T.buffer))); const f = path.join(dir, `camp-${k.digest('hex').slice(0, 12)}.bin`);
  if (!fs.existsSync(f)) {
    const R = Array(lista.length); let u = 0; await Promise.all([...Array(fire)].map(() => new Promise((ok, rau) => { const w = new Worker(EU, { workerData: { h, banda } }), da = () => { if (u >= lista.length) { w.terminate(); return ok(); } const i = u++; w.postMessage({ i, P: lista[i].P, T: lista[i].T }); }; w.on('message', m => { R[m.i] = m; da(); }); w.on('error', rau); da(); })));
    const hd = JSON.stringify(R.map(m => ({ min: m.min, d: m.d }))), b = [Buffer.from(hd.padEnd(Math.ceil((hd.length + 8) / 4) * 4 - 8)), ...R.map(m => Buffer.from(m.v.buffer))]; const l = Buffer.alloc(8); l.writeUInt32LE(b[0].length, 0); fs.writeFileSync(f, Buffer.concat([l, ...b]));
  }
  const B = fs.readFileSync(f), n = B.readUInt32LE(0), H = JSON.parse(B.subarray(8, 8 + n)); let o = 8 + n; return H.map(x => { const C = Object.create(Camp.prototype), m = x.d[0] * x.d[1] * x.d[2]; C.min = x.min; C.d = x.d; C.h = h; C.v = new Float32Array(B.buffer.slice(B.byteOffset + o, B.byteOffset + o + m * 4)); o += m * 4; return C; });
}
if (!isMainThread) parentPort.on('message', m => { const C = Camp.din(m.P, m.T, workerData.h, workerData.banda); parentPort.postMessage({ i: m.i, min: C.min, d: C.d, v: C.v }, [C.v.buffer]); });
