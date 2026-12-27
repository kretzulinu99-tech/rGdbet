/* randeaza.mjs — node tools/sporturi/randeaza.mjs [mingi|meniu|metal|teren]: piesele 3D ale barei de sus și ale containerului de conectare → public/assets */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { spawnSync } from 'child_process'; import { porneste, IES } from '../stadion/lansator.mjs';
const AICI = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(AICI, '../../public/assets').replace(/\\/g, '/'), ce = process.argv[2];
fs.copyFileSync(path.join(AICI, 'randari.js'), path.join(IES, 'randari.js'));
const N = 84, foaie = K => [N * K, N * 7, [0, 1, 2, 3, 4, 5, 6].flatMap(t => Array.from({ length: K }, (_, i) => ({ p: 'MINGI', x: i * N, y: t * N, w: N, h: N, t, a: i / K * 2 * Math.PI })))], LISTA = {
  mingi: { 'sporturi': foaie(24) },          // conectarea din aplicația web (web/stil/intrare.css)
  meniu: { 'mingi-meniu': foaie(48) },       // bara de sus a site-ului: rotire continuă, deci mai multe cadre
  metal: { 'rama': [600, 612, [{ p: 'METAL', x: 0, y: 0, w: 600, h: 612, t: 10, d: [300, 306] }]], 'tava': [240, 128, [{ p: 'METAL', x: 0, y: 0, w: 240, h: 128, t: 11, d: [120, 64] }]], 'grinda': [1280, 144, [{ p: 'METAL', x: 0, y: 0, w: 1280, h: 144, t: 12, d: [640, 72] }]] },
  teren: { 'terenuri': [1040, 280, [0, 1, 2, 3, 4].map(i => ({ p: 'TEREN', x: 0, y: i * 56, w: 1040, h: 56, t: 20 + i, d: [520, 28] }))] }
};
const R = await porneste('randari.js');
try { for (const g in LISTA) if (!ce || ce === g) for (const n in LISTA[g]) { const [w, h, c] = LISTA[g][n]; await R.salveaza(`window.randeaza(${w},${h},${JSON.stringify(c)})`, n);
  const p = spawnSync('python', ['-c', `from PIL import Image\nImage.open(r'${IES}/${n}.png').save(r'${OUT}/${n}.webp',quality=${n === 'sporturi' ? 80 : n === 'mingi-meniu' ? 74 : 84},method=6,alpha_quality=95)`]); if (p.status) throw new Error(String(p.stderr)); if (n === 'sporturi') spawnSync('python', ['-c', `from PIL import Image\nImage.open(r'${IES}/${n}.png').crop((0,0,${N},${N * 7})).save(r'${OUT}/sporturi-mic.webp',quality=84,method=6)`]); /* primul cadru al fiecărei mingi, până vine foaia mare */ console.log(n + '.webp', (fs.statSync(`${OUT}/${n}.webp`).size / 1024).toFixed(1) + ' KB'); } }
finally { await R.opreste(); }
