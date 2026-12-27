/* site.js — pentru toate paginile site-ului: linkurile vechi, meniul pe telefon, lumina de sub deget, căutarea din Ajutor.
   Nimic de aici nu merge de la sine: se mișcă doar ce atinge cititorul. */
(() => {
'use strict';
const acasa = /\/(index\.html)?$/.test(location.pathname);
/* linkurile partajate din aplicația de pe telefon vin pe prima pagină; biletul se deschide în aplicația web */
if (/[?&]share=/.test(location.search) && acasa) { location.replace('app/' + location.search); return; }
/* secțiunile vechii prime pagini s-au mutat pe pagina aplicației */
const vechi = { '#ecrane': '#ecrane', '#bilete': '#bilete', '#laborator': '#laborator', '#simulator': '#simulator', '#desktop': '#calculator', '#comunitate': '#comunitate', '#abonament': '#premium' };
if (acasa && vechi[location.hash]) { location.replace('aplicatia.html' + vechi[location.hash]); return; }
if (acasa && location.hash === '#responsabil') location.replace('#cazul-tau');

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
document.documentElement.classList.add('js');

/* meniul pe telefon */
const meniu = $('#meniu'), hamb = $('.hamb'), semnHamb = hamb.querySelector('use'), iconite = semnHamb.getAttribute('href').split('#')[0];
const deschide = da => { meniu.classList.toggle('deschis', da); hamb.setAttribute('aria-expanded', da); hamb.lastElementChild.textContent = da ? 'Închide' : 'Meniu'; semnHamb.setAttribute('href', iconite + (da ? '#inchide' : '#meniu')); };
hamb.onclick = () => deschide(!meniu.classList.contains('deschis'));
addEventListener('keydown', e => { if (e.key === 'Escape' && meniu.classList.contains('deschis')) { deschide(false); hamb.focus(); } });

/* cine e deja conectat în aplicația web vede „Aplicația mea” în loc de „Intră în cont” */
try { if (JSON.parse(localStorage.getItem('rgd_session') || 'null')) $$('[data-cont]').forEach(a => { (a.querySelector('span') || a).textContent = 'Aplicația mea'; }); } catch (e) { /* stocare blocată */ }

/* lumina: o pată de culoarea paginii urmează degetul sau mausul pe panoul de sticlă atins, iar holograma și biletele ghidurilor se întorc spre el.
   Totul se mută cu transform, deci panourile nu se redesenează. */
{
  const raza = document.createElement('span'), pata = document.createElement('i'); raza.className = 'raze'; raza.setAttribute('aria-hidden', 'true'); raza.append(pata);
  const cap = $('.cap'), placa = $('.placa'), linistit = matchMedia('(prefers-reduced-motion:reduce)');
  let x = 0, y = 0, pe = null, cer = 0, panou = null, bilet = null;
  const intoarce = (el, a, b, u, v) => { el.style.setProperty(a, u + 'deg'); el.style.setProperty(b, v + 'deg'); };
  const lasa = () => { raza.classList.remove('da'); if (placa) { placa.style.removeProperty('--ry'); placa.style.removeProperty('--rx'); } if (bilet) { bilet.style.removeProperty('--gx'); bilet.style.removeProperty('--gy'); bilet = null; } };
  const misca = () => {
    cer = 0; if (!pe || !pe.closest) return;
    const p = pe.closest('.s,.limbi'); if (p !== panou) { panou = p; if (p) p.append(raza); }
    raza.classList.toggle('da', !!p); if (p) { const r = p.getBoundingClientRect(); pata.style.transform = `translate(${Math.round(x - r.left)}px,${Math.round(y - r.top)}px)`; }
    if (linistit.matches) return;
    if (placa && cap.contains(pe)) { const r = placa.parentNode.getBoundingClientRect(), k = v => Math.max(-1, Math.min(1, v)); intoarce(placa, '--ry', '--rx', (15 * k((x - r.left - r.width / 2) / innerWidth * 1.6)).toFixed(1), (-7 * k((y - r.top - r.height / 2) / r.height)).toFixed(1)); }
    const g = pe.closest('.ghid'); if (bilet && g !== bilet) { bilet.style.removeProperty('--gx'); bilet.style.removeProperty('--gy'); } bilet = g;
    if (g) { const r = g.getBoundingClientRect(); intoarce(g, '--gx', '--gy', (9 * (.5 - (y - r.top) / r.height)).toFixed(1), (11 * ((x - r.left) / r.width - .5)).toFixed(1)); }
  };
  const vine = e => { x = e.clientX; y = e.clientY; pe = e.target; if (!cer) cer = requestAnimationFrame(misca); };
  addEventListener('pointermove', vine, { passive: true }); addEventListener('pointerdown', vine, { passive: true });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerType !== 'mouse') lasa(); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', lasa);
}

/* grinda de sus: lumina de reflector urmărește mouse-ul, iar fiecare segment își luminează locul atins */
/* mingile din meniu: foaia cu rotațiile se cere abia după ce pagina e gata */
addEventListener('load', () => { const b = $('.sus'), l = document.querySelector('link[href*="site.css"]'), m = b && l && /url\(["']?([^"')]+)/.exec(getComputedStyle(b).getPropertyValue('--foaie')); if (!m || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const i = new Image(); i.onload = () => document.documentElement.classList.add('mingi'); i.src = new URL(m[1], l.href).href; });
{ const b = $('.sus'); if (b && matchMedia('(hover:hover)').matches) b.addEventListener('pointermove', e => { b.style.setProperty('--mx', e.clientX + 'px'); const a = e.target.closest && e.target.closest('#meniu a'); if (a) { const r = a.getBoundingClientRect(); a.style.setProperty('--px', (e.clientX - r.left) + 'px'); a.style.setProperty('--py', (e.clientY - r.top) + 'px'); } }, { passive: true }); }

/* insigna 18+: foaia cu rotația de 360° vine tot după pagină; cine a cerut mai puțină mișcare o vede pe loc, din față */
addEventListener('load', () => { const b = $('.varsta'), l = $('link[href*="site.css"]'), m = b && l && /url\(["']?([^"')]+)/.exec(getComputedStyle(b).getPropertyValue('--foaie-v')); if (!m || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const i = new Image(); i.onload = () => b.classList.add('gata'); i.src = new URL(m[1], l.href).href; });

/* cursoarele: partea parcursă e luminată */
$$('input[type=range]').forEach(c => { const u = () => c.style.setProperty('--p', `calc(17px + ${((c.value - c.min) / (c.max - c.min)).toFixed(4)} * (100% - 34px))`); c.addEventListener('input', u); u(); });

/* subsolul își ia poza abia când te apropii de el, iar tabela LED coboară o singură dată, când ajunge pe ecran */
if ('IntersectionObserver' in window) {
  const cand = (el, f, o) => { if (!el) return; const i = new IntersectionObserver(e => { if (e.some(q => q.isIntersecting)) { i.disconnect(); f(el); } }, o); i.observe(el); };
  cand($('.jos'), el => el.classList.add('vazut'), { rootMargin: '700px' });
  const suta = $('.suta'); if (suta && !matchMedia('(prefers-reduced-motion:reduce)').matches) { suta.classList.add('plin'); cand(suta, el => setTimeout(() => el.classList.remove('plin'), 250), { threshold: .6 }); }
} else $('.jos').classList.add('vazut');

/* o întrebare la care duce linkul se deschide singură */
const arata = () => { const d = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (d && d.tagName === 'DETAILS') { d.open = true; d.scrollIntoView(); } };
addEventListener('hashchange', arata); arata();

/* căutarea din Ajutor: fără diacritice, toate cuvintele trebuie să apară; pagina tradusă se caută și în limba ei */
const q = $('#cauta'); if (q) {
  const flat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), items = $$('details').map(d => ({ d, t: flat(d.textContent + ' ' + (d.dataset.cuvinte || '')) })), info = $('#gasit');
  let auto = null;   // răspunsul deschis de căutare, nu de cititor
  const run = () => {
    const w = flat(q.value).split(/\s+/).filter(Boolean); let n = 0; if (auto) { auto.open = false; auto = null; }
    items.forEach(({ d, t }) => { const tot = window.RGLimba.tradus ? t + ' ' + flat(d.textContent) : t, ok = w.every(x => tot.includes(x)); d.hidden = !ok; if (ok) n++; });
    $$('.s').forEach(s => { if (s.querySelector('details')) s.hidden = !s.querySelector('details:not([hidden])'); });
    if (w.length && n === 1) { auto = items.find(i => !i.d.hidden).d; if (auto.open) auto = null; else auto.open = true; }
    info.textContent = !w.length ? '' : n ? (n === 1 ? 'Un răspuns găsit.' : n + (n > 19 ? ' de' : '') + ' răspunsuri găsite.') : 'Niciun răspuns. Încearcă alt cuvânt sau scrie-ne.';
  };
  q.addEventListener('input', run); q.form.addEventListener('submit', e => { e.preventDefault(); run(); });
  const s = new URLSearchParams(location.search).get('q'); if (s) { q.value = s; run(); }
}
})();
