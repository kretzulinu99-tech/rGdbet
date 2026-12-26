/* Randează fotografiile site-ului cu placa video (comenzile sunt în CITESTE.md):
   node randeaza.mjs proiector <nume> <mărime> <treceri imagine> <treceri lumină> <stânga> <dreapta> <sus> <jos> <fire de iarbă>
   node randeaza.mjs tribuna <nume> <coloane> <rânduri> <culoar> <pixeli pe metru> <treceri> <expunere> */
import fs from 'fs'; import { spawnSync } from 'child_process'; import { porneste, sleep, IES } from './chrome.mjs';
const [, , fel, ...a] = process.argv; if (!['proiector', 'tribuna'].includes(fel) || !a.length) { console.log('folosire: node randeaza.mjs proiector|tribuna … (vezi CITESTE.md)'); process.exit(1); }
const C = await porneste(fel + '.html'); for (let i = 0; i < 200 && (await C.E('window.ok')) !== 1 && !C.erori.length; i++) await sleep(150);
if ((await C.E('window.ok')) !== 1) { console.log('pagina de randare nu pornește:', C.erori.join('\n').slice(0, 2500)); await C.opreste(); process.exit(1); }
const J = x => C.E(`(async()=>{${x}})()`), t0 = Date.now(), log = (...x) => console.log(...x, Math.round((Date.now() - t0) / 1000) + ' s');
const salveaza = async (expr, nume) => {
  const [w, h, n] = JSON.parse(await J(`const r=JSON.parse(${expr});window.__d=r[2];return JSON.stringify([r[0],r[1],r[2].length])`)), parti = []; for (let i = 0; i < n; i += 1500000) parti.push(await J(`return window.__d.slice(${i},${i + 1500000})`)); await J('window.__d=null');
  const brut = `${IES}/${nume}.raw`; fs.writeFileSync(brut, Buffer.from(parti.join(''), 'base64'));
  const p = spawnSync('python', ['-c', `from PIL import Image\nImage.frombytes('RGBA',(${w},${h}),open(r'${brut}','rb').read()).transpose(Image.FLIP_TOP_BOTTOM).save(r'${IES}/${nume}.png',compress_level=1)`]); fs.unlinkSync(brut); if (p.status) throw new Error(String(p.stderr)); log('salvat', `${IES}/${nume}.png`, w + '×' + h);
};
try {
  if (fel === 'tribuna') { const [nume, ...b] = a; await J(`return await tribuna(${b.join()})`); await salveaza('scoate()', nume); fs.writeFileSync(`${IES}/${nume}.json`, await J('return JSON.stringify(POZ)')); }
  else {
    const [nume, k, n, n2, l, r, t, b, iarba] = a, A = .022;
    await J(`await panouri();setup({l:${l},r:${r},t:${t},b:${b},k:${k}});return 1`); await J(`return await matte(${A},0)`); await J(`await glow(B.m,[[20,.05],[60,.035],[170,.03]],'gw');return 1`); await J(`return grass(B.V,${iarba})`); log('iarba e gata');
    await J(`return await accum({to:'p',what:'plate',n:${n},A:${A},zf:0,ledE:1.6})`); await salveaza(`out('p',{gl:1})`, nume + '-plate');
    await J(`return await accum({to:'l',what:'lumina',n:${n2},A:${A},zf:0})`); await J(`await glow(accT('l').t,[[5,.20],[18,.13],[60,.10]],'gl');return 1`); await salveaza(`out('l',{gl:1,gw:'gl',gri:1})`, nume + '-lumina');
  }
} catch (e) { console.log('EROARE', e.message); process.exitCode = 1; }
await C.opreste();
