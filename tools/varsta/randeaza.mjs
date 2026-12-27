/* randeaza.mjs — node tools/varsta/randeaza.mjs: insigna +18 din bara de sus → public/assets/varsta.webp (12 × 6 cadre, o jumătate de tur) și varsta-mic.webp (primul cadru) */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { spawnSync } from 'child_process'; import { porneste, IES } from '../stadion/lansator.mjs';
const AICI = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(AICI, '../../public/assets').replace(/\\/g, '/'), L = 150, H = 120, X = 12, Y = 6;
fs.copyFileSync(path.join(AICI, 'randari.js'), path.join(IES, 'randari.js'));
const R = await porneste('randari.js');
try { await R.salveaza(`window.insigna(${L},${H},${X},${Y})`, 'varsta'); } finally { await R.opreste(); }
const p = spawnSync('python', ['-c', `from PIL import Image\ni=Image.open(r'${IES}/varsta.png')\ni.save(r'${OUT}/varsta.webp',quality=74,method=6,alpha_quality=90)\ni.crop((0,0,${L},${H})).save(r'${OUT}/varsta-mic.webp',quality=88,method=6)`]); if (p.status) throw new Error(String(p.stderr));
for (const n of ['varsta', 'varsta-mic']) console.log(n + '.webp', (fs.statSync(`${OUT}/${n}.webp`).size / 1024).toFixed(1) + ' KB');
