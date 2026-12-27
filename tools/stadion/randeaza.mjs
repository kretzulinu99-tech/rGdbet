/* randeaza.mjs — stadionul din deschiderea site-ului: node tools/stadion/randeaza.mjs <minge|fire|poarta|cer> [mărime] [treceri] [stânga dreapta sus jos]
   Ecran lat: 1.4 208 1500 680 600 410 (d-…); telefon: 1.35 208 460 460 1250 330 (m-…).
   minge = privirea pe minge, fire = iarba din fața ei, poarta = privirea pe poartă (fără plasă: plasa se mișcă în timp real), cer = reflexiile din minge.
   Mai întâi trebuie rulat oameni.mjs; la sfârșit impacheteaza.py d cer și impacheteaza.py m. */
import { porneste } from './lansator.mjs';
const [, , ce, k = 1.4, n = 208, l = 1500, r = 680, t = 600, b = 410] = process.argv, C = await porneste('stadion-r.js'), { J, salveaza } = C, t0 = Date.now(), nume = (+l < 1000 ? 'm-' : 'd-') + ce, log = (...x) => console.log(...x, Math.round((Date.now() - t0) / 1000) + ' s');
try {
  await J(`await oameni('oameni.png');return 1`);
  if (ce === 'cer') { await salveaza('envOut(512,256)', 'cer'); }
  else {
    const p = ce === 'poarta', A = p ? +(process.env.A || .06) : .022, zf = p ? -16.5 : 0;
    await J(`setup({l:${l},r:${r},t:${t},b:${b},k:${k},dep:${ce === 'fire' ? 4.7 : 17.8}});return 1`); if (ce !== 'fire') { await J(`await matte(${A},${zf});return 1`); await J(`await glow(B.m,[[24,.05],[70,.035],[190,.03]],'gw');return 1`); log('fundal'); } else await J(`await matte(${A},${zf});await glow(B.m,[[24,.05],[70,.035],[190,.03]],'gw');return 1`);
    log('fire', await J(`return grass(B.V,${p ? 34000 : 60000})`));
    await J(`return await accum({to:'x',what:'${ce === 'fire' ? 'fg' : 'plate'}',n:${n},A:${A},zf:${zf},ball:${p ? 0 : 1},player:0,plasa:${p ? 0 : 1}})`); await salveaza(`out('x',{gl:1,alpha:${ce === 'fire' ? 1 : 0}})`, nume); log('gata');
  }
} catch (e) { console.log('EROARE', e.message); process.exitCode = 1; }
await C.opreste();
