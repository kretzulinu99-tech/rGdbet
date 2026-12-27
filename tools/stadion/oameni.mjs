/* node tools/stadion/oameni.mjs — spectatorii pentru tribune, în dosarul de lucru */
import { porneste } from './lansator.mjs'; const C = await porneste('oameni.js'); try { console.log(await C.J('return await oameni(128,96,.95)')); await C.salveaza('scoate()', 'oameni'); } catch (e) { console.log('EROARE', e.message); process.exitCode = 1; } await C.opreste();
