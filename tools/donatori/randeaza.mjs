/* randeaza.mjs — node tools/donatori/randeaza.mjs [scena|piese] [lățime] [eșantioane]: podiumul donatorilor, moneda și butonul → public/assets.
   Podiumul (Podium.java) cere un Java 17+; calea lui se poate da în JAVA. La 1920 și 64 durează câteva minute pe un procesor cu două nuclee. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { spawnSync } from 'child_process'; import { porneste, IES } from '../stadion/lansator.mjs';
const AICI = path.dirname(fileURLToPath(import.meta.url)), OUT = (process.env.IESIRE || path.join(AICI, '../../public/assets')).replace(/\\/g, '/'), ce = process.argv[2], W = process.argv[3] || '1920', N = process.argv[4] || '64', GATA = process.env.STRATURI;   // STRATURI = dosar cu podium-*.png deja randate
const py = c => { const p = spawnSync('python', ['-c', 'from PIL import Image\n' + c]); if (p.status) throw new Error(String(p.stderr)); }, kb = n => console.log(n, (fs.statSync(`${OUT}/${n}`).size / 1024).toFixed(0) + ' KB');
if (ce !== 'scena') {
  fs.copyFileSync(path.join(AICI, 'randari.js'), path.join(IES, 'randari.js')); const R = await porneste('randari.js');
  try { await R.salveaza('window.moneda(112,32)', 'moneda'); await R.salveaza('window.lingou()', 'lingou'); } finally { await R.opreste(); }
  for (const n of ['moneda', 'lingou']) { py(`Image.open(r'${IES}/${n}.png').save(r'${OUT}/${n}.webp',quality=82,method=6,alpha_quality=95)`); kb(n + '.webp'); }
  py(`Image.open(r'${IES}/moneda.png').crop((0,0,112,112)).save(r'${OUT}/moneda-mic.webp',quality=86,method=6)`); kb('moneda-mic.webp');
}
if (ce !== 'piese') {
  const D = GATA || IES; if (!GATA) { const j = spawnSync(process.env.JAVA || 'java', ['-Xmx1500m', path.join(AICI, 'Podium.java'), IES, W, N], { stdio: 'inherit' }); if (j.status) throw new Error('Podium.java nu a pornit; dă calea spre java în variabila JAVA'); }
  fs.mkdirSync(OUT + '/donatori', { recursive: true });
  /* imaginea fixă, pentru cine a oprit mișcarea sau nu are WebGL */
  { const p = spawnSync('python', [path.join(AICI, 'arata.py'), D, IES + '/fix.png', '1', '.95', '.95']); if (p.status) throw new Error(String(p.stderr)); py(`i=Image.open(r'${IES}/fix.png');w,h=i.size\ni.save(r'${OUT}/donatori/d-fix.webp',quality=80,method=6)\ni.crop((int(w*.225),0,int(w*.775),h)).save(r'${OUT}/donatori/m-fix.webp',quality=80,method=6)`); kb('donatori/d-fix.webp'); }
  /* straturile sunt codate ca rădăcină pătrată din lumină / 4: pagina le ridică la pătrat, deci umbrele nu fac trepte; pe telefon intră doar mijlocul */
  for (const n of ['fond', 'stanga', 'dreapta']) for (const [s, taie] of [['d', ''], ['m', '.crop((int(w*.225),0,int(w*.775),h))']]) { py(`i=Image.open(r'${D}/podium-${n}.png').convert('RGB');w,h=i.size\ni${taie}.save(r'${OUT}/donatori/${s}-${n}.webp',quality=${s === 'd' ? 92 : 88},method=6)`); kb(`donatori/${s}-${n}.webp`); }
}
