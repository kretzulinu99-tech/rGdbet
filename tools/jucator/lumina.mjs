/* lumina.mjs — fir de lucru pentru alearga.mjs: măsoară lumina câte unui cadru. */
import { parentPort, workerData } from 'worker_threads'; import { coace } from './coace.mjs';
parentPort.on('message', m => { const L = coace(workerData.T.map((t, i) => ({ P: m.P[i], T: t })), workerData.T.map((t, i) => ({ P: m.P[i], T: t, N: m.N[i] })), { cer: 60, con: 9, px: .0034 }); parentPort.postMessage({ i: m.i, oct: L.map(l => l.oct) }); });
