/* simulare.mjs — îmbracă jucătorul: șortul cade pe corpul din poziția finală, apoi tricoul urmează corpul din poziția inițială până când mâinile ajung pe șold. */
import { Camp, vecini, netezeste } from './baza.mjs'; import { schelet, imbraca } from './corp.mjs'; import { pozitie } from './poza.mjs'; import { fire, simuleaza, hamuri } from './panza.mjs'; import { campuri } from './campuri.mjs';
/* ponderile oaselor pentru un punct al hainei: ale celor mai apropiate vârfuri de pe corp */
export function ponderi(C, P, k = 5) {
  const ids = [...new Set(C.G.body)], c = .04, M = new Map(), K = (x, y, z) => `${Math.floor(x / c)},${Math.floor(y / c)},${Math.floor(z / c)}`; for (const i of ids) { const q = K(C.P[i * 3], C.P[i * 3 + 1], C.P[i * 3 + 2]); (M.get(q) || M.set(q, []).get(q)).push(i); }
  const R = []; for (let v = 0; v < P.length / 3; v++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], L = []; for (let r = 1; r < 5 && L.length < k; r++) { L.length = 0; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let d = -r; d <= r; d++) { const o = M.get(K(x + a * c, y + b * c, z + d * c)); if (o) for (const i of o) L.push([i, Math.hypot(C.P[i * 3] - x, C.P[i * 3 + 1] - y, C.P[i * 3 + 2] - z)]); } } L.sort((a, b) => a[1] - b[1]); const W = new Map(); let t = 0; for (const [i, d] of L.slice(0, k)) { const w = 1 / (d + .004) ** 2; t += w; for (const [b, q] of C.S[i]) W.set(b, (W.get(b) || 0) + q * w); } R.push([...W].map(([b, w]) => [b, w / t])); }
  return R;
}
export function triunghiuri(C, f) { const o = [], F = C.G.body; for (let i = 0; i < F.length; i += 3) if (f(F[i]) && f(F[i + 1]) && f(F[i + 2])) o.push(F[i], F[i + 1], F[i + 2]); return Uint32Array.from(o); }
export function imbina(A, B) { const n = A.P.length / 3, P = new Float32Array(A.P.length + B.P.length), T = new Uint32Array(A.T.length + B.T.length); P.set(A.P); P.set(B.P, A.P.length); T.set(A.T); for (let i = 0; i < B.T.length; i++) T[A.T.length + i] = B.T[i] + n; return { P, T }; }

/* un punct prins stă pe corp, între `gol` și `max` metri de piele */
export const lipeste = (p, camp, gol, max = gol) => { const g = [0, 0, 0]; for (let q = 0; q < 6; q++) { const v = camp.la(p[0], p[1], p[2], g), d = v < gol ? v - gol : v > max ? v - max : 0, l = g[0] * g[0] + g[1] * g[1] + g[2] * g[2] || 1; if (Math.abs(d) < 2e-4) break; for (let k = 0; k < 3; k++) p[k] -= g[k] * d / l; } return p; };

export async function imbracaJucatorul(C, H, { chei = 16, dir, umar = .12, log = () => {} } = {}) {
  const sch = t => schelet(C, pozitie(C, t)), la = t => imbraca(C.P, C.S, C, sch(t)), fin = la(1);
  /* ── șortul ── */
  const S = H.sort, Tj = triunghiuri(C, i => C.P[i * 3 + 1] < 1.25 && C.P[i * 3 + 1] > .4 && Math.abs(C.P[i * 3]) < .4), [cj] = await campuri([{ P: fin, T: Tj }], .008, .03, dir); log('câmp jos');
  const P1 = imbraca(S.P, ponderi(C, S.P), C, sch(1)), Fs = fire(S.P, S.T, { mar: 1 }), pr = [], ids = [];
  for (let i = 0; i < S.mar.length; i++) if (S.margine([S.P[i * 3], S.P[i * 3 + 1], S.P[i * 3 + 2]]).talie < .02) { const p = lipeste([P1[i * 3], P1[i * 3 + 1], P1[i * 3 + 2]], cj, .004); ids.push(i); pr.push({ i, tinta: () => p }); }
  let sort = simuleaza(P1, S.T, Fs, { cadre: 60, sub: 12, camp: () => cj, prins: pr, ham: hamuri(S.P, S.T, Fs, [ids]), gros: .0035, indoire: 2e-5, frecare: .35 }); log('șort');
  sort = netezeste(sort, vecini(sort.length / 3, S.T), 2, .45);
  /* ── tricoul ── */
  const M = H.tricou, n = M.P.length / 3, mana = new Set(C.ord.map((n, i) => /lowerarm|wrist|metacarpal|finger/.test(n) ? i : -1)), eMana = i => C.S[i].reduce((x, [b, w]) => x + (mana.has(b) ? w : 0), 0) > .5, sus1 = i => C.P[i * 3 + 1] > .7 && C.P[i * 3 + 1] < 1.66, Tt = triunghiuri(C, sus1), T0 = triunghiuri(C, i => sus1(i) && !eMana(i)),
    K = await campuri([...Array(chei + 1)].map((_, k) => imbina({ P: la(k / chei), T: k / chei < .6 ? T0 : Tt }, { P: sort, T: S.T })), .008, .026, dir); log('câmpuri tricou');
  const Ft = fire(M.P, M.T, { mar: 1 }), g0 = [0, 0, 0], g1 = [0, 0, 0], A = 70, B = 60, tot = A + B;
  /* prins: gulerul și cusătura umerilor (linia cea mai înaltă dintre gât și umăr) */
  const gr = { spate: [], fata: [], st: [], dr: [] }, sus = new Map(); for (let i = 0; i < n; i++) { const p = [M.P[i * 3], M.P[i * 3 + 1], M.P[i * 3 + 2]]; if (M.mar[i] && M.margine(p).guler < .012) gr[p[2] < .01 ? 'spate' : 'fata'].push(i); else if (Math.abs(p[0]) > .085 && Math.abs(p[0]) < umar && p[1] > 1.4) { const k = Math.round(p[0] / .008), o = sus.get(k); if (o === undefined || M.P[o * 3 + 1] < p[1]) sus.set(k, i); } } for (const [k, i] of sus) gr[k > 0 ? 'st' : 'dr'].push(i);
  const pid = Object.values(gr).flat(), Pp = Float32Array.from(pid.flatMap(i => [M.P[i * 3], M.P[i * 3 + 1], M.P[i * 3 + 2]])), Pw = ponderi(C, Pp, 9), drum = K.map((c, k) => { const q = imbraca(Pp, Pw, C, sch(k / chei)), o = []; for (let j = 0; j < pid.length; j++) o.push(lipeste([q[j * 3], q[j * 3 + 1], q[j * 3 + 2]], c, .0045, j < gr.spate.length + gr.fata.length ? .016 : .008)); return o; });
  const cheie = t => { const u = Math.min(1, t * tot / A) * chei, i = Math.min(chei - 1, Math.floor(u)); return [i, u - i]; };
  const prins = pid.map((i, j) => { const p0 = [M.P[i * 3], M.P[i * 3 + 1], M.P[i * 3 + 2]]; return { i, tinta: t => { const [k, f] = cheie(t), a = drum[k][j], b = drum[k + 1][j], w = Math.min(1, t * tot / 14); return [0, 1, 2].map(x => (a[x] * (1 - f) + b[x] * f) * w + p0[x] * (1 - w)); } }; });
  const camp = t => { const [i, f] = cheie(t), a = K[i], b = K[i + 1]; return f > .999 ? b : { la(x, y, z, g) { const p = a.la(x, y, z, g0), q = b.la(x, y, z, g1); for (let k = 0; k < 3; k++) g[k] = g0[k] * (1 - f) + g1[k] * f; return p * (1 - f) + q * f; } }; };
  const tricou = simuleaza(M.P, M.T, Ft, { cadre: tot, sub: 12, camp, prins, ham: hamuri(M.P, M.T, Ft, Object.values(gr)), gros: .0035, frecare: (x, y) => Math.abs(x) > .205 ? .05 : y < 1.2 ? .25 : y > 1.38 ? .15 : .4 }); log('tricou');
  return { corp: fin, sort, tricou };
}
