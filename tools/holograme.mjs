/* holograme.mjs — instrumentele care plutesc deasupra proiectorului, câte unul pentru fiecare pagină. Se desenează la construcție, ca SVG,
   din aceleași cifre ca tabelele (web/site/date.json), deci o hologramă nu poate arăta altceva decât pagina.
   Desenul are 500 × 340 unități; culoarea vine din --h, lumina paginii. Clasele sunt în web/site/site.css, la „holograma”. */

const n1 = x => (Math.round(x * 100) / 100).toString();
/* max: cât loc are eticheta în varianta tradusă (traducere.js), când lângă ea e un desen, nu alt text */
const text = (x, y, t, c = 'hl', a = '', max = 0) => `<text x="${x}" y="${y}" class="${c}"${a ? ` text-anchor="${a}"` : ''}${max ? ` data-max="${max}"` : ''}>${t}</text>`;
/* litera mică nu există în Syncopate: unitatea se scrie cu fontul de text */
const lei = n => n + '<tspan class="hu"> lei</tspan>';
/* arc de cerc între două fracțiuni de tur, pornind de sus, în sensul ceasului */
const arc = (cx, cy, r, a, b) => { const p = k => { const u = 2 * Math.PI * k - Math.PI / 2; return n1(cx + r * Math.cos(u)) + ' ' + n1(cy + r * Math.sin(u)); }; b = Math.min(b, a + .9999); return `M${p(a)}A${r} ${r} 0 ${b - a > .5 ? 1 : 0} 1 ${p(b)}`; };
const inel = (cx, cy, r, seg, gol = .006) => `<circle class="hk" cx="${cx}" cy="${cy}" r="${r + 15}"/><circle class="hb" cx="${cx}" cy="${cy}" r="${r}"/><circle class="hs" cx="${cx}" cy="${cy}" r="${r - 15}"/>` +
  seg.map(([a, b, c = '', dr = 0]) => `<path class="ha ${c}" pathLength="100" d="${arc(cx, cy, r + dr, a + gol / 2, b - gol / 2)}"/>`).join('');

const rama = (titlu, corp, eticheta) => `<div class="holo"${eticheta ? '' : ' aria-hidden="true"'}><div class="placa"><svg viewBox="0 0 500 340"${eticheta ? ` role="img" aria-label="${eticheta}"` : ''}>` +
  '<path class="hr" d="M1.500 46V15.500Q1.500 1.500 15.500 1.500H78M422 1.500H484.500Q498.500 1.500 498.500 15.500V46M498.500 294V324.500Q498.500 338.500 484.500 338.500H422M78 338.500H15.500Q1.500 338.500 1.500 324.500V294"/>'.replace(/\.500/g, '.5') +
  text(24, 39, titlu, 'ht') + '<path class="h1" d="M24 55H476"/><path class="h2" d="M24 55H104"/>' + corp + '</svg></div></div>';

/* cifrele: nr/pro/semn vin din build-site.mjs, ca scrierea să fie aceeași peste tot */
export function holograme(d, { nr, pro, semn }) {
  const rest = 100 + d.toate.randament, k = rest / 100;

  const dovada = rama('Din 100 de lei pariați', inel(132, 200, 84, [[0, k], [k, 1, 'mi']]) + text(132, 205, nr(rest, 1), 'hn', 'middle') + text(132, 232, 'se întorc', 'hl', 'middle', 112) +
    [[nr(d.meciuri), 'de meciuri reale'], [nr(d.toate.pariuri), 'de pariuri verificate'], [semn(d.toate.randament), 'rezultatul mediu', ' mi']].map(([a, b, c = ''], i) => text(268, 112 + i * 80, a, 'hm' + c) + text(268, 138 + i * 80, b)).join(''));

  /* clopotul: unde termină jucătorii care aleg la întâmplare; coada verde este ultimul 1% */
  const X = z => 250 + z * 70, Y = z => 262 - 158 * Math.exp(-z * z / 2), curba = (a, b) => { let s = ''; for (let i = 0; i <= 48; i++) { const z = a + (b - a) * i / 48; s += (i ? 'L' : 'M') + n1(X(z)) + ' ' + n1(Y(z)); } return s; }, prag = 2.326;
  const verdict = rama('Până unde ajunge norocul', `<path class="hz" d="${curba(-3.1, prag)}L${n1(X(prag))} 262L${n1(X(-3.1))} 262Z"/><path class="hz pl" d="${curba(prag, 3.1)}L${n1(X(3.1))} 262L${n1(X(prag))} 262Z"/><path class="ha fin" pathLength="100" d="${curba(-3.1, prag)}"/><path class="ha fin pl" pathLength="100" d="${curba(prag, 3.1)}"/>` +
    `<path class="h1" d="M24 262H476"/><path class="hd" d="M${n1(X(prag))} 262V152"/>` + text(250, 214, 'NOROC', 'hm', 'middle') + text(476, 122, '1 din 100', 'hx pl', 'end', 150) + text(476, 145, 'rezultat rar', 'hl', 'end', 150) + text(250, 304, '99 din 100 de jucători care aleg la întâmplare', 'hl', 'middle'));

  const bare = (titlu, L, max) => rama(titlu, L.map(([n, v, t, c = ''], i) => { const y = 92 + i * 62; return text(24, y, n) + text(476, y, t, 'hx ' + c, 'end') + `<path class="hg" d="M24 ${y + 20}H476"/><path class="hv ${c}" pathLength="100" d="M24 ${y + 20}H${n1(24 + 452 * v / max)}"/>`; }).join(''));
  const tipuri = bare('Prețul ascuns în fiecare', [['Handicap asiatic, marja', 2.9, '2,9%'], ['1X2, marja', d.marja, pro(d.marja)], ['Bilet cu 5 selecții, costul', 23, '23%', 'mi'], ['Bilet cu 10 selecții, costul', 40, '40%', 'mi']], 40);

  const o = [2.5, 3.3, 2.75], s = o.map(x => 100 / x), t = s.reduce((a, b) => a + b, 0), f = s.map(x => x / 100);
  const cote = rama('Șansele din cote, adunate', inel(132, 200, 84, [[0, f[0]], [f[0], f[0] + f[1], 'al'], [f[0] + f[1], 1, 'vi'], [0, t / 100 - 1, 'mi', 15]]) + text(132, 205, nr(t, 1), 'hn', 'middle') + text(132, 232, 'la sută', 'hl', 'middle', 112) +
    ['1 la 2,50', 'X la 3,30', '2 la 2,75'].map((x, i) => `<rect class="hp ${['', 'al', 'vi'][i]}" x="268" y="${91 + i * 50}" width="13" height="13" rx="3"/>` + text(292, 105 + i * 50, x) + text(476, 105 + i * 50, nr(s[i], 1) + '%', 'hx', 'end')).join('') + '<path class="h1" d="M268 232H476"/>' + text(268, 266, 'peste 100%', 'hl') + text(476, 268, nr(t - 100, 1) + '%', 'hm mi', 'end') + text(476, 296, 'marja casei', 'hl', 'end', 210));

  const pasi = [10, 20, 40, 80, 160, 320, 640, 1280];
  const bani = rama('Dublezi după fiecare pierdere', pasi.map((v, i) => { const x = 47 + i * 58, h = Math.max(3, 172 * v / 1280); return `<path class="hw${i > 5 ? ' mi' : ''}" pathLength="100" d="M${x} 288V${n1(288 - h)}"/>` + text(x, 317, i + 1, 'hl', 'middle'); }).join('') + '<path class="h1" d="M24 288H476"/>' +
    text(24, 104, lei('1.280'), 'hm mi') + text(24, 131, 'miza la pasul 8', 'hl', '', 390) + text(24, 182, '10 lei', 'hx pl') + text(24, 206, 'câștigul urmărit'));

  const bifa = (y, da) => `<circle class="hc ${da ? 'pl' : 'mi'}" cx="42" cy="${y}" r="15"/><path class="hh ${da ? 'pl' : 'mi'}" d="${da ? `M35 ${y}l5 6 9-11` : `M36 ${y - 6}l12 12m0-12l-12 12`}"/>`;
  const mental = rama('Era să iasă', [1, 2, 3, 4, 5].map(i => bifa(50 + i * 47 - 5, i < 5) + text(72, 52 + i * 47, i < 5 ? 'ghicită' : 'greșită')).join('') + '<path class="hd" d="M208 80V312"/>' + text(236, 132, '4 DIN 5', 'hm') + text(236, 160, 'selecții ghicite') + text(236, 244, lei('0'), 'hn mi') + text(236, 274, 'primești pe bilet'));

  const palnie = [1024, 512, 256, 128, 64, 32];
  const capcane = rama('Cum pare că știe', palnie.map((v, i) => { const w = Math.max(14, 452 * v / 1024), y = 84 + i * 42; return `<path class="hw lat${i === 5 ? ' au' : ''}" pathLength="100" d="M${n1(250 - w / 2)} ${y}H${n1(250 + w / 2)}"/>` + (i < 2 ? text(250, y + 7, nr(v), 'hx in', 'middle') : text(n1(250 + w / 2 + 14), y + 8, i === 5 ? '32 au văzut 5 din 5' : nr(v), i === 5 ? 'hx au' : 'hx')); }).join(''));

  const stop = rama('Primele 24 de ore', inel(122, 200, 78, [0, 1, 2, 3, 4].map(i => [i / 5, (i + 1) / 5]), .02) + text(122, 213, '24h', 'hn', 'middle') + ['Spune unei persoane', 'Șterge aplicațiile', 'Dă cardul cuiva', 'Sună sau scrie', 'Plănuiește seara'].map((x, i) => text(240, 105 + i * 47, i + 1, 'hx') + text(270, 105 + i * 47, x)).join(''));

  const rand = (y, a, b, c = '') => text(48, y, a) + `<path class="hd" d="M${n1(60 + a.length * 10)} ${y - 6}H330"/>` + text(452, y, b, 'hx ' + c, 'end');
  const dictionar = rama('Citește un bilet', '<path class="hf" d="M26 76H474V150a13 13 0 0 0 0 26V318H26V176a13 13 0 0 0 0-26Z"/>' + rand(112, 'Miză', '10 lei') + rand(142, 'Cotă', '2,50') + '<path class="hd" d="M52 163H448"/>' + rand(208, 'Primești', '25 lei') + rand(244, 'Câștig', '15 lei', 'pl') + rand(284, 'Șansă implicită', '40%'));

  const strat = (y, i) => `<path class="hy" style="--i:${i}" d="M122 ${y - 30}L208 ${y}L122 ${y + 30}L36 ${y}Z"/><path class="hd" d="M208 ${y}H250"/>`;
  const surse = rama('Pe ce se bazează', [252, 188, 124].map((y, i) => strat(y, i)).join('') + [[nr(d.meciuri), 'de meciuri, 5 campionate'], [nr(d.romania.meciuri), 'de meciuri din Superligă'], ['20.000', 'de istorice simulate']].map(([a, b], i) => text(262, 118 + i * 70, a, 'hm') + text(262, 143 + i * 70, b)).join(''));

  const simbol = i => `<div class="holo simbol" aria-hidden="true"><div class="placa"><svg class="ic"><use href="/assets/icoane.svg#${i}"/></svg></div></div>`;
  return { h_dovada: dovada, h_verdict: verdict, h_tipuri: tipuri, h_cote: cote, h_bani: bani, h_mental: mental, h_capcane: capcane, h_stop: stop, h_dictionar: dictionar, h_surse: surse,
    h_termeni: simbol('document'), h_date: simbol('scut'), h_sterge: simbol('sterge'),
    h_404: rama('În afara terenului', text(250, 226, '404', 'hz4', 'middle') + text(250, 286, 'pagina nu e aici', 'hl', 'middle')) };
}
