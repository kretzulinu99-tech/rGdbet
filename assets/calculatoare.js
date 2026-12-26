/* calculatoare.js — cele două calculatoare de pe pagina „Cote și șanse”: marja unei piețe și costul unui bilet combinat */
(() => {
'use strict';
const C = window.RGCalcul; if (!C) return;
const nf = (x, z) => x.toLocaleString('ro-RO', { minimumFractionDigits: z, maximumFractionDigits: z }), pro = (x, z = 1) => nf(100 * x, z) + '%';
const cota = t => { const x = parseFloat(String(t).trim().replace(',', '.')); return x > 1 && x <= 10000 ? x : NaN; };

const m = document.getElementById('calc-marja'); if (m) {
  const out = document.getElementById('r-marja'), N = ['1', 'X', '2'], run = () => {
    const brut = ['c1', 'cx', 'c2'].map(n => m.elements[n].value), o = brut.map(cota);
    if (!(o[0] > 1 && o[2] > 1) || (brut[1].trim() && !(o[1] > 1))) { out.textContent = 'Scrie cotele cu virgulă sau punct, mai mari decât 1. Dacă nu există egal, lasă X gol.'; return; }
    const are = o.map((x, i) => i).filter(i => o[i] > 1), r = C.marja(are.map(i => o[i]));
    out.textContent = r.marja <= 0 ? `Suma șanselor este ${pro(r.suma)}. Cotele aceleiași case nu coboară sub 100%, deci verifică dacă le-ai scris corect.`
      : `Marja este ${pro(r.marja)}. Din 100 de lei puși pe rezultate alese la întâmplare se întorc în medie ${nf(100 * r.inapoi, 1)} lei. Șansele fără marjă: ${are.map((i, j) => `${N[i]} ${pro(r.sanse[j], 0)}`).join(', ')}.`;
  };
  m.addEventListener('input', run); m.addEventListener('submit', e => { e.preventDefault(); run(); }); run();
}
const b = document.getElementById('calc-bilet'); if (b) {
  const out = document.getElementById('r-bilet'), run = () => {
    const sel = Math.round(+b.elements.sel.value), c = cota(b.elements.cota.value); document.getElementById('v-sel').textContent = sel === 1 ? 'o selecție' : sel + ' selecții';
    if (!(c > 1)) { out.textContent = 'Scrie cota medie a unei selecții, de exemplu 1,60.'; return; }
    const r = C.bilet(sel, c), la = 1 / r.sansa;
    out.textContent = `Cota totală este ${nf(r.cota, r.cota < 100 ? 2 : 0)}. Șansa reală este în jur de ${pro(r.sansa, r.sansa < .1 ? 1 : 0)}, adică un bilet câștigat din ${nf(la, la < 10 ? 1 : 0)}. Din 100 de lei jucați pe astfel de bilete se întorc în medie ${nf(100 * r.inapoi, 0)}.`;
  };
  b.addEventListener('input', run); b.addEventListener('submit', e => { e.preventDefault(); run(); }); run();
}
})();
