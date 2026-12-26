/* verdict.js — pagina „Verdictul tău”: citește formularul, cheamă calcul.js și scrie răspunsul în cuvinte. Nimic nu se trimite și nu se salvează. */
(() => {
'use strict';
const C = window.RGCalcul, f = document.getElementById('verdict'), out = document.getElementById('raspuns'); if (!C || !f) return;
const $ = s => f.querySelector(s), camp = n => f.elements[n];
let unitate = 'lei';

/* ── cifre scrise românește ── */
const nf = (x, z = 0) => Math.abs(x).toLocaleString('ro-RO', { minimumFractionDigits: z, maximumFractionDigits: z });
const de = n => { n = Math.round(Math.abs(n)); return n !== 0 && (n % 100 === 0 || n % 100 > 19) ? ' de ' : ' '; };
const bani = x => { const n = Math.round(Math.abs(x)); return n === 1 && unitate === 'lei' ? 'un leu' : nf(n) + (unitate === 'lei' ? de(n) : ' ') + unitate; };
const semnat = x => (Math.round(x) < 0 ? '−' : Math.round(x) > 0 ? '+' : '') + nf(Math.round(x)) + ' ' + unitate;
const bilete = n => n === 1 ? 'un bilet' : nf(n) + de(n) + 'bilete';
const pro = x => nf(100 * x, Math.abs(100 * x) < 10 ? 1 : 0) + '%';
/* „1.250,50”, „1250.5”, „1 250” → număr; gol → NaN */
const numar = t => { t = String(t).replace(/[\s\u00a0]|lei|ron/gi, ''); if (!t) return NaN; if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ''); return /^\d+(\.\d+)?$/.test(t) ? parseFloat(t) : NaN; };

/* ── biletele din aplicația web, dacă există pe acest dispozitiv ── */
const dinCont = (() => {
  try {
    if (!JSON.parse(localStorage.getItem('rgd_session') || 'null')) return null;
    const L = (JSON.parse(localStorage.getItem('rgb_bets') || '[]') || []).filter(b => b && ['win', 'loss', 'cashout'].includes(b.status) && +b.stake > 0 && +b.odds > 1); if (!L.length) return null;
    const zile = L.map(b => Date.parse(b.date)).filter(isFinite), luni = zile.length ? Math.max(1, Math.round((Math.max(...zile) - Math.min(...zile)) / 2629800000)) : 1, mon = localStorage.getItem('rgb_manual_currency');
    return { luni, unitate: !mon || mon === 'RON' ? 'lei' : mon, bilete: L.map(b => ({ miza: +b.stake, cota: +b.odds, sel: Math.max(1, (b.events || []).length), primit: b.status === 'win' ? b.stake * b.odds : b.status === 'cashout' ? +b.cashoutAmount || 0 : 0 })) };
  } catch (e) { return null; }
})();
const folosescCont = () => !!dinCont && camp('sursa').value === 'cont';
const arataSursa = () => { document.getElementById('manual').hidden = folosescCont(); };
if (dinCont) { document.getElementById('sursa').hidden = false; document.getElementById('cate').textContent = bilete(dinCont.bilete.length) + (dinCont.bilete.length === 1 ? ' terminat' : ' terminate'); f.addEventListener('change', e => { if (e.target.name === 'sursa') arataSursa(); }); arataSursa(); }

/* ── citirea și verificarea câmpurilor ── */
const REGULI = {
  n: [x => Number.isInteger(x) && x >= 1 && x <= 100000, 'Scrie câte bilete ai pus: un număr întreg, de la 1 la 100.000.'],
  mizat: [x => x > 0 && x <= 1e9, 'Scrie cât ai mizat în total, mai mult decât zero.'],
  primit: [x => x >= 0 && x <= 1e9, 'Scrie cât ai primit înapoi. Dacă nu ai câștigat nimic, scrie 0.'],
  luni: [x => x > 0 && x <= 600, 'Scrie în câte luni, de exemplu 6.'],
  cota: [x => x > 1 && x <= 10000, 'Cota medie trebuie să fie mai mare decât 1, de exemplu 1,85.', true],
  venit: [x => x > 0 && x <= 1e9, 'Venitul trebuie să fie mai mare decât zero. Poți lăsa câmpul gol.', true]
};
const greseala = (c, text) => { const e = document.getElementById('e-' + c.name); e.textContent = text; e.hidden = !text; if (text) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid'); };
function citeste() {
  const d = {}, rele = [];
  for (const k of folosescCont() ? ['venit'] : Object.keys(REGULI)) { const c = camp(k), x = numar(c.value), [bun, text, optional] = REGULI[k]; if (optional && !c.value.trim()) { greseala(c, ''); continue; } if (bun(x)) { d[k] = x; greseala(c, ''); } else { greseala(c, text); rele.push(c); } }
  if (rele.length) { rele[0].focus(); return null; }
  d.raspunsuri = {}; C.SEMNE.forEach(s => { const v = camp(s.id).value; if (v !== '') d.raspunsuri[s.id] = +v; });
  if (folosescCont()) { d.bilete = dinCont.bilete; d.luni = dinCont.luni; unitate = dinCont.unitate; } else { d.fel = camp('fel').value; unitate = 'lei'; }
  return d;
}

/* ── răspunsul în cuvinte ── */
const SPUS = {
  nevoie: 'Pariezi bani de care ai nevoie pentru trai.', imprumut: 'Te-ai împrumutat sau ai vândut ceva ca să pariezi.', oprire: 'Ai încercat să te oprești și nu ai reușit.',
  recuperare: 'Pariezi din nou ca să recuperezi ce ai pierdut.', ascuns: 'Ascunzi cât pariezi.', marire: 'Mărești miza ca să simți aceeași emoție.', stare: 'Pariurile îți strică starea sau somnul.', lipsa: 'Lipsești din viața ta ca să pariezi.'
};
const bilant = v => v.net < 0 ? `Ai pierdut ${bani(v.net)} din ${bani(v.mizat)} mizați, adică ${pro(v.randament)}.` : v.net > 0 ? `Ai câștigat ${bani(v.net)} la ${bani(v.mizat)} mizați, adică ${pro(v.randament)}.` : `Ai primit înapoi exact cât ai mizat: ${bani(v.mizat)}.`;
const viitor = v => `Dacă păstrezi ritmul, următoarele 12 luni te costă în medie ${bani(v.costAnual)}, la un noroc obișnuit.` + (v.net < 0 && v.n >= 30 && 12 * Math.abs(v.peLuna) > 1.1 * v.costAnual ? ` Dacă îți merge ca până acum, te costă ${bani(12 * v.peLuna)}.` : '') + ' Dacă te oprești, te costă zero.';
const usoare = v => v.semne.altele.length ? 'Ai recunoscut și ' + (v.semne.altele.length === 1 ? 'un semn' : v.semne.altele.length + ' semne') + ' de risc. ' + v.semne.altele.map(x => SPUS[x]).join(' ') + ' Ia-le în serios înainte să se adune.' : '';

function scris(v) {
  const r = { stop: false, motive: [], pasi: [], ajutor: false, axa: true };
  if (v.cod === 'semne') {
    r.titlu = 'Oprește-te acum.'; r.stop = r.ajutor = true; r.axa = false;
    r.motive = [...v.semne.grave, ...v.semne.altele].map(x => SPUS[x]);
    r.motive.push((v.net > 0 ? 'Ești pe plus, dar asta nu schimbă răspunsul. ' : bilant(v) + ' ') + (r.motive.length > 1 ? 'Semnele de mai sus arată' : 'Semnul de mai sus arată') + ' că pariul a început să decidă în locul tău.');
  } else if (v.cod === 'venit') {
    r.titlu = 'Oprește-te.'; r.stop = r.ajutor = true;
    r.motive = [`Pierzi în medie ${bani(v.peLuna)} pe lună, adică ${pro(v.dinVenit)} din venit. Pragul din ghidurile canadiene de joc cu risc redus este 1%.`, bilant(v), viitor(v)];
  } else if (v.cod === 'pierdere') {
    const tu = -v.net, la = -v.asteptat;
    r.titlu = 'Nu merită să continui.'; r.stop = true;
    r.motive = [bilant(v) + ` Pe lună, înseamnă ${bani(v.peLuna)}.`,
      `Cineva care ar fi ales la întâmplare, cu aceleași mize și cote, ar fi pierdut în medie ${bani(la)}. ` + (v.n < 30 ? '' : tu > la * 1.1 ? 'Alegerile tale nu te-au ajutat cu nimic față de noroc.' : tu < la * .9 ? 'Ai pierdut mai puțin decât media, dar tot ai plătit ca să joci.' : 'Ai ajuns aproape în același loc.'), viitor(v)];
    if (v.n < 30) r.motive.push(`${v.n === 1 ? 'Un bilet este' : bilete(v.n)[0].toUpperCase() + bilete(v.n).slice(1) + ' sunt'} prea puțin ca să judeci cât de bine alegi. Costul ascuns în cote este însă același de la primul bilet.`);
    r.pasi = [`Dacă pariezi doar ca distracție, prețul ei este ${bani(v.peLuna)} pe lună. Întreabă-te dacă ai plăti suma asta pentru alt hobby.`, 'Dacă pariezi ca să câștigi bani, cifrele tale spun că mergi în direcția opusă.'];
  } else if (v.cod === 'noroc') {
    r.titlu = v.net > 0 ? 'Ești pe plus, dar nu e un motiv să continui.' : 'Ești pe zero. Nu e un motiv să continui.';
    r.motive = [bilant(v), v.noroc <= .01 ? `Un rezultat ca al tău apare rar din noroc, cel mult la unul din 100 de jucători, dar ${bilete(v.n)} ${v.n === 1 ? 'nu dovedește' : 'nu dovedesc'} nimic. Un șir norocos la început este ce îi ține pe cei mai mulți în joc.`
      : `Din 100 de jucători care aleg la întâmplare aceleași cote, ${v.noroc > .99 ? 'aproape toți ajung' : Math.max(1, Math.round(100 * v.noroc)) + (Math.round(100 * v.noroc) <= 1 ? ' ajunge' : ' ajung')} cel puțin unde ești tu. Rezultatul se explică prin noroc.`,
      `Norocul nu se păstrează pentru biletele următoare. În același ritm, următoarele 12 luni te costă în medie ${bani(v.costAnual)}, oricât ai fi câștigat până acum.`];
    r.pasi = ['Singurul mod sigur de a rămâne pe plus este să te oprești cât ești pe plus.'];
  } else {
    r.titlu = 'Rezultatul tău e rar. Nu e o garanție.';
    r.motive = [bilant(v), `Cel mult unul din 100 de jucători care aleg la întâmplare ajunge atât de sus după ${bilete(v.n)}. Se poate să alegi mai bine decât media.`,
      'Verifică întâi dacă ai trecut toate biletele, mai ales pe cele pierdute. Ele se uită cel mai ușor.', 'Un avantaj trecut nu ține la nesfârșit: cotele se corectează, iar casele limitează des conturile care câștigă constant.'];
    r.pasi = ['Dacă mergi mai departe, hotărăște dinainte suma pe care o poți pierde și oprește-te când ai atins-o.', 'Păstrează miza fixă, cel mult 1% din suma pusă deoparte.', 'Refă verdictul după fiecare 200 de bilete. Dacă rezultatul nu mai e rar, ai primit răspunsul.'];
  }
  const u = v.cod === 'semne' ? '' : usoare(v); if (u) r.motive.push(u);
  if (v.semne.fara && v.cod !== 'semne') r.motive.push(v.semne.fara === 8 ? 'Verdictul ține cont doar de cifre. Răspunde și la cele opt întrebări: pot schimba răspunsul.' : `Ai lăsat ${v.semne.fara === 1 ? 'o întrebare' : v.semne.fara + ' întrebări'} fără răspuns. Răspunsurile pot schimba verdictul.`);
  return r;
}

const el = (n, text, atr) => { const e = document.createElement(n); if (text) e.textContent = text; for (const k in atr) e.setAttribute(k, atr[k]); return e; };
/* iconițele vin din același fișier ca în pagină */
const iconita = n => { const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', document.querySelector('.hamb use').getAttribute('href').split('#')[0] + '#' + n); s.append(u); return s; };
/* axa: unde te afli față de jucătorii care aleg la întâmplare */
function axa(v) {
  const a = Math.min(v.jos, v.net, 0), b = Math.max(v.sus, v.net, 0), l = b - a || 1, x = y => 1.5 + 97 * (y - a) / l, NS = 'http://www.w3.org/2000/svg';
  const fig = el('figure', '', { class: 'axa' }), s = document.createElementNS(NS, 'svg'); s.setAttribute('role', 'img');
  s.setAttribute('aria-label', `Tu: ${semnat(v.net)}. Nouă din zece jucători la întâmplare termină între ${semnat(v.jos)} și ${semnat(v.sus)}.`);
  const linie = (x1, x2, y1, y2, w, c) => { const e = document.createElementNS(NS, 'line'); e.setAttribute('x1', x1 + '%'); e.setAttribute('x2', x2 + '%'); e.setAttribute('y1', y1); e.setAttribute('y2', y2); e.style.cssText = `stroke:var(${c});stroke-width:${w}`; s.appendChild(e); return e; };
  const scrie = (y, t, p, gros) => { const e = document.createElementNS(NS, 'text'), q = x(p); e.setAttribute('x', q + '%'); e.setAttribute('y', y); e.setAttribute('text-anchor', q < 12 ? 'start' : q > 88 ? 'end' : 'middle'); e.textContent = t; e.style.cssText = `fill:var(${gros ? '--cerneala' : '--secundar'});font:${gros ? '700 23px' : '600 17px'} var(--text)`; s.appendChild(e); };
  linie(0, 100, 42, 42, 1, '--linie'); linie(x(v.jos), x(v.sus), 42, 42, 8, '--contur').setAttribute('class', 'banda'); linie(x(v.mijloc), x(v.mijloc), 34, 50, 3, '--cerneala'); linie(x(0), x(0), 32, 56, 1.5, '--secundar');
  const p = document.createElementNS(NS, 'circle'); p.setAttribute('cx', x(v.net) + '%'); p.setAttribute('cy', 42); p.setAttribute('r', 9); p.setAttribute('class', 'tu'); p.style.cssText = `fill:var(${v.net < 0 ? '--minus' : '--plus'});color:var(${v.net < 0 ? '--minus' : '--plus'});stroke:#fff;stroke-width:2.5`; s.appendChild(p);
  scrie(20, 'tu', v.net, true); scrie(74, 'zero', 0, false);
  const dl = el('dl'); [[semnat(v.net), 'rezultatul tău'], [semnat(v.mijloc), 'jucătorul de la mijloc: jumătate termină sub el'], [`${semnat(v.jos)} … ${semnat(v.sus)}`, 'aici termină nouă din zece jucători, cu mai mult sau mai puțin noroc']].forEach(([t, d]) => dl.append(el('dt', t), el('dd', d)));
  fig.append(el('figcaption', 'Unde te afli față de cineva care ar fi ales la întâmplare, cu aceleași mize și cote. Bara groasă cuprinde nouă din zece jucători.'), s, dl); return fig;
}
function arata(v) {
  const r = scris(v), h = el('h2', r.titlu, { tabindex: '-1', ...(r.stop ? { class: 'stop' } : {}) }), ul = el('ul', '', { class: 'motive' }); r.motive.forEach(m => ul.append(el('li', m)));
  out.replaceChildren(h, ul); if (r.axa) out.append(axa(v));
  const u = el('div', '', { class: 'urmeaza' }), baza = f.dataset.baza;
  if (r.ajutor) {
    u.append(el('h3', 'Ce faci în următoarele zece minute'), el('p', 'Sună gratuit, de luni până vineri, între 09:00 și 17:00. În restul timpului, scrie pe chatul de la jocresponsabil.ro, unde răspund psihologi zi și noapte.'));
    const p = el('p'); const nr = el('a', '', { class: 'telefon', href: 'tel:0800800099' }); nr.append(iconita('telefon'), '0800 800 099'); p.append(nr); u.append(p);
    const q = el('p', 'Apoi închide-ți accesul. '); q.append(el('a', 'Pașii pentru autoexcludere și primele 24 de ore', { href: baza + 'cand-te-opresti.html' }), '.'); u.append(q);
  } else {
    u.append(el('h3', 'Ce poți face cu răspunsul')); const l = el('ul'); r.pasi.forEach(x => l.append(el('li', x))); u.append(l);
    const q = el('p'); q.append(el('a', v.cod === 'rar' ? 'Cum îți pui limite pe care să le respecți' : 'Cum te oprești, pas cu pas', { href: baza + (v.cod === 'rar' ? 'bani-si-miza.html' : 'cand-te-opresti.html') }), '.'); u.append(q);
  }
  out.append(u); out.dataset.fel = v.cod; out.hidden = false;   // culoarea panoului, din site.css h.focus({ preventScroll: true }); out.scrollIntoView();
}

f.addEventListener('submit', e => { e.preventDefault(); const d = citeste(); if (d) arata(C.verdict(d)); });
f.addEventListener('reset', () => { out.hidden = true; out.replaceChildren(); Object.keys(REGULI).forEach(k => greseala(camp(k), '')); setTimeout(() => { if (dinCont) arataSursa(); camp('n').focus(); }); });

/* cifrele venite de pe prima pagină: le punem în câmpuri și le ștergem din adresă */
if (location.hash.includes('=')) {
  const q = new URLSearchParams(location.hash.slice(1)); history.replaceState(null, '', location.pathname);
  if (dinCont) { camp('sursa').value = 'manual'; arataSursa(); }
  let gata = true; for (const k of ['n', 'mizat', 'primit', 'luni', 'fel']) { const v = q.get(k); if (v === null) { if (k !== 'fel') gata = false; continue; } if (k !== 'fel' || C.FEL[v]) camp(k).value = v; }
  if (gata) { const d = citeste(); if (d) arata(C.verdict(d)); }
}
})();
