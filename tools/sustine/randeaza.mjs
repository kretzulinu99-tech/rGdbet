/* randeaza.mjs — node tools/sustine/randeaza.mjs [scena|piese] [lățime] [eșantioane]: scena „Susține parierea responsabilă!”, moneda și butonul → public/assets.
   Scena (Scena.java) cere un Java 17+; calea lui se poate da în JAVA. La 1920 și 49 durează cam zece minute pe un procesor cu două nuclee, pentru ambele variante (cu litere și fără). */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { spawnSync } from 'child_process'; import { porneste, IES } from '../stadion/lansator.mjs';
const AICI = path.dirname(fileURLToPath(import.meta.url)), PUB = path.join(AICI, '../../public/assets').replace(/\\/g, '/'), OUT = (process.env.IESIRE || PUB).replace(/\\/g, '/'), ce = process.argv[2], W = process.argv[3] || '1920', N = process.argv[4] || '49';
const py = c => { const p = spawnSync('python', ['-c', 'from PIL import Image\n' + c]); if (p.status) throw new Error(String(p.stderr)); }, kb = n => console.log(n, (fs.statSync(`${OUT}/${n}`).size / 1024).toFixed(0) + ' KB');
if (ce !== 'scena') {
  fs.copyFileSync(path.join(AICI, 'randari.js'), path.join(IES, 'randari.js')); const R = await porneste('randari.js');
  try { await R.salveaza('window.moneda(112,32)', 'moneda'); await R.salveaza('window.lingou()', 'lingou'); } finally { await R.opreste(); }
  for (const n of ['moneda', 'lingou']) { py(`Image.open(r'${IES}/${n}.png').save(r'${OUT}/${n}.webp',quality=82,method=6,alpha_quality=95)`); kb(n + '.webp'); }
  py(`Image.open(r'${IES}/moneda.png').crop((0,0,112,112)).save(r'${OUT}/moneda-mic.webp',quality=86,method=6)`); kb('moneda-mic.webp');
}
if (ce !== 'piese') {
  /* literele mesajului au fontul site-ului */
  py(`from fontTools.ttLib import TTFont\nf=TTFont(r'${PUB}/raj-700.woff2');f.flavor=None;f.save(r'${IES}/raj-700.ttf')`);
  fs.mkdirSync(OUT + '/sustine', { recursive: true });
  /* „f” = fără litere: paginile traduse scriu mesajul în limba lor, peste scenă */
  for (const f of ['', 'f']) {
    const D = `${IES}/sustine${f}`; fs.mkdirSync(D, { recursive: true });
    const j = spawnSync(process.env.JAVA || 'java', ['-Xmx1500m', path.join(AICI, 'Scena.java'), D, W, N, `${IES}/raj-700.ttf`, ...(f ? ['fara'] : [])], { stdio: 'inherit' }); if (j.status) throw new Error('Scena.java nu a pornit; dă calea spre java în variabila JAVA');
    const taie = '.crop((int(w*.17),0,int(w*.83),h))';   // pe telefon intră doar mijlocul
    /* imaginea fixă, pentru cine a oprit mișcarea sau nu are WebGL */
    { const p = spawnSync('python', [path.join(AICI, 'arata.py'), D, D + '/fix.png', '1', '.95', '.95']); if (p.status) throw new Error(String(p.stderr)); for (const [s, t] of [['d', ''], ['m', taie]]) { py(`i=Image.open(r'${D}/fix.png');w,h=i.size\ni${t}.save(r'${OUT}/sustine/${s}${f}-fix.webp',quality=80,method=6)`); kb(`sustine/${s}${f}-fix.webp`); } }
    /* straturile sunt codate ca rădăcină pătrată din lumină / 4: pagina le ridică la pătrat, deci umbrele nu fac trepte */
    for (const n of ['fond', 'stanga', 'dreapta']) for (const [s, t] of [['d', ''], ['m', taie]]) { py(`i=Image.open(r'${D}/scena-${n}.png').convert('RGB');w,h=i.size\ni${t}.save(r'${OUT}/sustine/${s}${f}-${n}.webp',quality=${s === 'd' ? 90 : 87},method=6)`); kb(`sustine/${s}${f}-${n}.webp`); }
  }
}
