/* Recalculează cifrele din „Dovada” pe meciuri reale și le scrie în web/site/date.json.
   Folosire: node tools/calculeaza-date.mjs <dosar cu fișierele CSV de la football-data.co.uk>
   Fișiere așteptate: E0, SP1, I1, D1, F1 (câte unul pe sezon, de exemplu E0-2425.csv) și ROU.csv. */
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const dir = process.argv[2]; if (!dir) { console.error('Lipsește dosarul cu fișiere CSV.'); process.exit(1); }
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../web/site/date.json');

const citeste = f => { const L = fs.readFileSync(path.join(dir, f), 'latin1').replace(/^\u00ef\u00bb\u00bf/, '').split(/\r?\n/).filter(l => l.replace(/,/g, '')), h = L[0].split(','); return L.slice(1).map(l => { const c = l.split(','); return n => c[h.indexOf(n)]; }); };
const cote = (r, n) => { const o = n.map(x => parseFloat(r(x))); return o.every(x => x > 1) ? o : null; };
const marja = o => o.reduce((s, x) => s + 1 / x, 0) - 1, medie = v => v.reduce((s, x) => s + x, 0) / v.length, rot = (x, z = 1) => +x.toFixed(z);
/* randamentul unui șir de pariuri [cotă, câștigat], cu marja de eroare de 95% */
const sumar = B => { const p = B.map(b => b[1] ? b[0] - 1 : -1), m = medie(p), sd = Math.sqrt(p.reduce((s, x) => s + (x - m) ** 2, 0) / (p.length - 1)); return { pariuri: B.length, cota: rot(medie(B.map(b => b[0])), 2), reusita: rot(100 * medie(B.map(b => b[1] ? 1 : 0))), randament: rot(100 * m), eroare: rot(196 * sd / Math.sqrt(p.length)) }; };

const M = []; const sezoane = new Set();
for (const f of fs.readdirSync(dir).filter(f => /^(E0|SP1|I1|D1|F1)-\d{4}\.csv$/.test(f))) { sezoane.add(f.match(/-(\d{4})/)[1]); for (const r of citeste(f)) { const rez = 'HDA'.indexOf(r('FTR') || '?'), o = cote(r, ['B365H', 'B365D', 'B365A']); if (rez >= 0 && o) M.push({ rez, o, g: +r('FTHG') + +r('FTAG'), ou: cote(r, ['B365>2.5', 'B365<2.5']) }); } }
const B = M.flatMap(m => m.o.map((o, i) => [o, i === m.rez])), S = [...sezoane].sort();
const pe = i => sumar(M.map(m => [m.o[i], m.rez === i])), OU = M.filter(m => m.ou);
const fav = sumar(M.map(m => { const i = m.o.indexOf(Math.min(...m.o)); return [m.o[i], m.rez === i]; }));

/* câți din 1.000 de jucători sunt pe plus după n pariuri simple, alese la întâmplare dintre cotele 1,50–3,00 */
let s = 7; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const U = B.filter(b => b[0] >= 1.5 && b[0] < 3), N = 20000, sold = new Float64Array(N), jucatori = []; let k = 0;
for (const n of [10, 50, 100, 250, 500, 1000, 2000, 5000]) { for (; k < n; k++) for (let j = 0; j < N; j++) { const b = U[Math.floor(rnd() * U.length)]; sold[j] += b[1] ? b[0] - 1 : -1; } const v = Float64Array.from(sold).sort(); jucatori.push({ pariuri: n, plus: Math.round(1000 * v.filter(x => x > 1e-9).length / N), mediana: Math.round(10 * v[N / 2]) }); }

const RO = citeste('ROU.csv').map(r => ({ rez: 'HDA'.indexOf(r('Res') || '?'), o: cote(r, ['AvgCH', 'AvgCD', 'AvgCA']) })).filter(m => m.rez >= 0 && m.o);
const date = {
  sursa: 'football-data.co.uk', sezoane: ['20' + S[0].slice(0, 2), '20' + S.at(-1).slice(2)], meciuri: M.length, marja: rot(100 * medie(M.map(m => marja(m.o)))),
  toate: sumar(B), gazde: pe(0), egal: pe(1), oaspeti: pe(2), favorite: fav, peste: sumar(OU.map(m => [m.ou[0], m.g > 2.5])), sub: sumar(OU.map(m => [m.ou[1], m.g < 2.5])),
  trepte: [[1, 1.3], [1.3, 1.5], [1.5, 2], [2, 3], [3, 5], [5, 10], [10, 1000]].map(([a, b]) => ({ de: a, la: b, ...sumar(B.filter(x => x[0] >= a && x[0] < b)) })),
  simple: sumar(U), jucatori,
  romania: { meciuri: RO.length, marja: rot(100 * medie(RO.map(m => marja(m.o)))), ...sumar(RO.flatMap(m => m.o.map((o, i) => [o, i === m.rez]))) }
};
fs.writeFileSync(OUT, JSON.stringify(date, null, 1) + '\n'); console.log(JSON.stringify(date));
