/* site.js — pentru toate paginile site-ului: linkurile vechi, meniul pe telefon, căutarea din Ajutor. Fără animații. */
(() => {
'use strict';
const acasa = /\/(index\.html)?$/.test(location.pathname);
/* linkurile partajate din aplicația de pe telefon vin pe prima pagină; biletul se deschide în aplicația web */
if (/[?&]share=/.test(location.search) && acasa) { location.replace('app/' + location.search); return; }
/* secțiunile vechii prime pagini s-au mutat pe pagina aplicației */
const vechi = { '#ecrane': '#ecrane', '#bilete': '#bilete', '#laborator': '#laborator', '#simulator': '#simulator', '#desktop': '#calculator', '#comunitate': '#comunitate', '#abonament': '#premium' };
if (acasa && vechi[location.hash]) { location.replace('aplicatia.html' + vechi[location.hash]); return; }
if (acasa && location.hash === '#responsabil') { location.replace('cand-te-opresti.html'); return; }

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
document.documentElement.classList.add('js');

/* meniul pe telefon */
const meniu = $('#meniu'), hamb = $('.hamb');
const deschide = da => { meniu.classList.toggle('deschis', da); hamb.setAttribute('aria-expanded', da); hamb.textContent = da ? 'Închide' : 'Meniu'; };
hamb.onclick = () => deschide(!meniu.classList.contains('deschis'));
addEventListener('keydown', e => { if (e.key === 'Escape' && meniu.classList.contains('deschis')) { deschide(false); hamb.focus(); } });

/* cine e deja conectat în aplicația web vede „Aplicația mea” în loc de „Intră în cont” */
try { if (JSON.parse(localStorage.getItem('rgd_session') || 'null')) $$('[data-cont]').forEach(a => { a.textContent = 'Aplicația mea'; }); } catch (e) { /* stocare blocată */ }

/* o întrebare la care duce linkul se deschide singură */
const arata = () => { const d = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (d && d.tagName === 'DETAILS') { d.open = true; d.scrollIntoView(); } };
addEventListener('hashchange', arata); arata();

/* verdictul scurt de pe prima pagină: cifrele trec mai departe după „#”, deci nu ajung la server */
const scurt = $('#scurt'); if (scurt) scurt.addEventListener('submit', e => {
  e.preventDefault(); const q = new URLSearchParams(); for (const c of scurt.elements) if (c.name && c.value.trim()) q.set(c.name, c.value.trim());
  location.href = scurt.dataset.tinta + '#' + q;
});

/* căutarea din Ajutor: fără diacritice, toate cuvintele trebuie să apară */
const q = $('#cauta'); if (q) {
  const flat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), items = $$('details').map(d => ({ d, t: flat(d.textContent + ' ' + (d.dataset.cuvinte || '')) })), info = $('#gasit');
  let auto = null;   // răspunsul deschis de căutare, nu de cititor
  const run = () => {
    const w = flat(q.value).split(/\s+/).filter(Boolean); let n = 0; if (auto) { auto.open = false; auto = null; }
    items.forEach(({ d, t }) => { const ok = w.every(x => t.includes(x)); d.hidden = !ok; if (ok) n++; });
    $$('.s').forEach(s => { if (s.querySelector('details')) s.hidden = !s.querySelector('details:not([hidden])'); });
    if (w.length && n === 1) { auto = items.find(i => !i.d.hidden).d; if (auto.open) auto = null; else auto.open = true; }
    info.textContent = !w.length ? '' : n ? (n === 1 ? 'Un răspuns găsit.' : n + (n > 19 ? ' de' : '') + ' răspunsuri găsite.') : 'Niciun răspuns. Încearcă alt cuvânt sau scrie-ne.';
  };
  q.addEventListener('input', run); q.form.addEventListener('submit', e => { e.preventDefault(); run(); });
  const s = new URLSearchParams(location.search).get('q'); if (s) { q.value = s; run(); }
}
})();
