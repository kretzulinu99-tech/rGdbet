/* site.js — pentru toate paginile de prezentare: bara de sus, meniul pe telefon, aparițiile la derulare, căutarea din Ajutor */
(() => {
'use strict';
/* linkurile partajate din aplicația de pe telefon vin pe prima pagină; biletul se deschide în aplicația web */
if (/[?&]share=/.test(location.search) && /\/(index\.html)?$/.test(location.pathname)) { location.replace('app/' + location.search); return; }
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
document.documentElement.classList.add('js');

/* bara de sus capătă fundal după ce pagina se derulează */
const top = $('.sus'), solid = !$('.hero'); const bar = () => top.classList.toggle('plin', solid || scrollY > 30 || $('#meniu').classList.contains('deschis'));
addEventListener('scroll', bar, { passive: true }); bar();

/* meniul pe telefon */
const menu = $('#meniu'), hamb = $('.hamb');
const toggle = on => { menu.classList.toggle('deschis', on); hamb.setAttribute('aria-expanded', on); hamb.setAttribute('aria-label', on ? 'Închide meniul' : 'Meniu'); bar(); };
hamb.onclick = () => toggle(!menu.classList.contains('deschis'));
menu.addEventListener('click', e => { if (e.target.closest('a')) toggle(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('deschis')) { toggle(false); hamb.focus(); } });
document.addEventListener('click', e => { if (menu.classList.contains('deschis') && !e.target.closest('.sus')) toggle(false); });

/* cine e deja conectat în aplicația web vede „Deschide aplicația” în loc de „Cont gratuit” */
let inside = false; try { inside = !!JSON.parse(localStorage.getItem('rgd_session') || 'null'); } catch (e) { /* stocare blocată */ }
if (inside) { $$('[data-cont=nou]').forEach(a => { a.href = '/rGdbet/app/'; (a.querySelector('span') || a).textContent = a.classList.contains('mic') ? 'Aplicația mea' : 'Deschide aplicația'; }); }

/* apariții la derulare */
if (!calm && 'IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vazut'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }); $$('.rv').forEach(e => io.observe(e)); }
else $$('.rv').forEach(e => e.classList.add('vazut'));

/* farul, unda, praful și impulsul de lumină: numai pe containerele care se văd */
if (!calm && 'IntersectionObserver' in window) {
  const max = innerWidth < 1000 ? 3 : 6, vazute = new Set();
  const aprinde = () => { let n = $$('.lum-viu').length; vazute.forEach(c => {
    if (n >= max || c.querySelector(':scope>.lum-viu')) return;
    const s = document.createElement('span'); s.className = 'lum-viu'; s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<i class="scan"></i><i class="far"></i><i class="unda"></i><i class="fir f1"></i><i class="fir f2"></i><i class="fir f3"></i><i class="com"></i>';
    s.style.setProperty('--d', (-Math.random() * 6).toFixed(2) + 's'); c.appendChild(s); n++;
  }); };
  const io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) vazute.add(e.target); else { vazute.delete(e.target); const s = e.target.querySelector(':scope>.lum-viu'); if (s) s.remove(); } }); aprinde(); });
  $$('.lista>div,.masurat,.pasi li').forEach(c => io.observe(c));
}

/* fiecare container: culoarea și desenul după ce spune; se apleacă spre mouse sau deget, iar la atingere pornește un val de lumină */
{
  const retea = '<circle cx="26" cy="28" r="9"/><circle cx="76" cy="20" r="7"/><circle cx="56" cy="56" r="12"/><circle cx="22" cy="78" r="7"/><circle cx="84" cy="72" r="9"/><path d="M33 34l14 14M63 46l9-20M46 62L28 74M68 60l9 7"/>';
  const plic = '<path d="M12 26h76v52H12zM12 26l38 30 38-30"/>';
  const coroana = '<path d="M14 74l-4-46 22 18 18-30 18 30 22-18-4 46zM14 86h72"/>';
  const scut = '<path d="M50 8l32 12v24c0 22-14 36-32 44-18-8-32-22-32-44V20z"/><path d="M36 46l11 11 19-22"/>';
  const om = '<circle cx="50" cy="32" r="18"/><path d="M16 88c3-22 17-32 34-32s31 10 34 32"/>';
  const bilet = '<path d="M14 24h72v18a9 9 0 0 0 0 18v18H14V60a9 9 0 0 0 0-18zM60 28v44" stroke-dasharray="6 5"/>';
  const terenul = '<path d="M6 16h88v68H6zM50 16v68M6 34h16v32H6M94 34H78v32h16"/><circle cx="50" cy="50" r="14"/>';
  const R = [
    ['.lista.sub-doua>div:nth-child(1)', '78 164 255', '<path d="M14 80l24-26 16 12 32-40M68 26h18v18M10 92h82"/>'],
    ['.lista.sub-doua>div:nth-child(2)', '57 217 138', '<circle cx="50" cy="50" r="36"/><circle cx="50" cy="50" r="26" stroke-dasharray="4 6"/><path d="M36 50l10 10 19-21"/>'],
    ['.lista.sub-doua>div:nth-child(3)', '34 211 238', '<path d="M14 18h72v68H14zM14 36h72M32 10v16M68 10v16M30 50h8M46 50h8M62 50h8M30 66h8M46 66h8M62 66h8"/>'],
    ['.lista.sub-doua>div:nth-child(4)', '88 220 110', terenul],
    ['.lista.sub-doua>div:nth-child(5)', '255 196 44', '<path d="M12 28h68v54H12zM12 28l52-16v16M80 44H62a11 11 0 0 0 0 22h18"/>'],
    ['.lista.sub-doua>div:nth-child(6)', '168 135 255', '<path d="M26 46h48v40H26zM34 46V32a16 16 0 0 1 32 0v14M50 60v12"/>'],
    ['.lista.doua>div:nth-child(1)', '236 110 210', retea],
    ['.lista.doua>div:nth-child(2)', '45 212 220', plic],
    ['.lista.doua>div:nth-child(3)', '255 204 40', '<path d="M50 8l12 26 29 3-22 20 7 29-26-15-26 15 7-29-22-20 29-3z"/>'],
    ['.lista.doua>div:nth-child(4)', '255 120 100', scut],
    ['.lista.doua>div:nth-child(5)', '168 135 255', '<path d="M50 10a40 40 0 1 0 0 80c8 0 9-6 6-11s0-11 8-11h10c10 0 16-7 16-16 0-24-18-42-40-42z"/><circle cx="32" cy="38" r="5"/><circle cx="52" cy="28" r="5"/><circle cx="72" cy="40" r="5"/>'],
    ['.lista.doua>div:nth-child(6)', '110 190 255', '<circle cx="50" cy="50" r="38"/><ellipse cx="50" cy="50" rx="17" ry="38"/><path d="M14 38h72M14 62h72"/>'],
    ['.lab .masurat', '168 135 255', '<path d="M36 10h28M41 10v28L18 80c-3 6 0 10 6 10h52c6 0 9-4 6-10L59 38V10M28 64h44"/>'],
    ['.sim .masurat', '57 217 138', '<circle cx="50" cy="50" r="38"/><path d="M50 34l16 12-6 19H40l-6-19zM50 34V12M66 46l20-7M60 65l13 18M40 65L27 83M34 46l-20-7"/>'],
    ['.compar', '255 204 40', coroana],
    ['.pasi li:nth-child(1)', '78 164 255', om],
    ['.pasi li:nth-child(2)', '57 217 138', '<path d="M30 8h40v84H30zM44 80h12M42 16h16"/>'],
    ['.pasi li:nth-child(3)', '255 204 40', coroana],
    ['#bilete details', '255 170 60', bilet],
    ['#cont details', '78 164 255', om],
    ['#abonament details', '255 204 40', coroana],
    ['#comunitate details', '236 110 210', retea],
    ['#siguranta details', '57 217 138', scut],
    ['#contact details', '45 212 220', plic],
    ['#intrebari details', '255 196 44', '<ellipse cx="54" cy="32" rx="28" ry="10"/><path d="M26 32v18c0 6 13 10 28 10s28-4 28-10V32M26 50v18c0 6 13 10 28 10s28-4 28-10V50"/>'],
    ['details', '34 211 238', '<path d="M34 34c2-22 34-22 34 0 0 14-18 14-18 30M50 80v4"/>'],
    ['.act-legal>.text', '120 170 255', '<path d="M22 8h40l18 18v66H22zM62 8v18h18M34 44h34M34 58h34M34 72h22"/>'],
    ['.act-legal>nav', '168 135 255', '<path d="M36 24h50M36 50h50M36 76h50M16 24h4M16 50h4M16 76h4"/>'],
    ['.slip', '255 196 44', ''], ['.carte', '255 204 0', ''], ['.tel', '34 211 255', '']
  ];
  R.forEach(([s, rgb, art]) => $$(s).forEach(c => {
    if (c.hasAttribute('data-holo')) return;
    c.setAttribute('data-holo', ''); c.style.setProperty('--alba', rgb);
    if (art) c.style.setProperty('--motiv', 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="rgb(' + rgb.replace(/ /g, ',') + ')" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".45">' + art + '</svg>') + '")');
  }));
  if (!calm) $$('[data-holo]').forEach(c => {
    const fix = c.matches('.slip,.carte,.tel');                                   // acestea au deja aplecarea lor: primesc doar lumina
    const apleaca = (e, s) => {                                                   // cardurile foarte înalte și cele în care se trage de un cursor stau pe loc
      if (fix || c.offsetHeight > 700 || e.target.closest('input')) { if (!fix) c.style.transform = ''; return; }
      const b = c.getBoundingClientRect(), m = Math.max(2, Math.min(8, 2400 / Math.max(b.width, b.height, 1)));
      const x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5;
      c.style.transform = `perspective(900px) rotateX(${(-y * 2 * m).toFixed(2)}deg) rotateY(${(x * 2 * m).toFixed(2)}deg) translateY(-3px) scale(${s})`;
    };
    const drept = () => { if (!fix) c.style.transform = ''; };
    c.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') apleaca(e, 1); });
    c.addEventListener('pointerleave', drept); c.addEventListener('pointercancel', drept);
    c.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') drept(); });
    c.addEventListener('pointerdown', e => {
      if (!e.target.closest('input,a,button,summary')) apleaca(e, .98);
      const b = c.getBoundingClientRect(), v = document.createElement('span'), i = document.createElement('i');
      v.className = 'holo-val'; v.setAttribute('aria-hidden', 'true'); i.style.left = e.clientX - b.left + 'px'; i.style.top = e.clientY - b.top + 'px';
      if (getComputedStyle(c).position === 'static') c.style.position = 'relative';
      v.appendChild(i); c.appendChild(v);
      const a = i.animate([{ transform: 'scale(.08)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], { duration: 750, easing: 'cubic-bezier(.2,.7,.3,1)' });
      a.onfinish = a.oncancel = () => v.remove();
    });
  });
}

/* o întrebare la care duce linkul se deschide singură */
const open = () => { const d = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (d && d.tagName === 'DETAILS') { d.open = true; d.scrollIntoView(); } };
addEventListener('hashchange', open); open();

/* căutarea din Ajutor: fără diacritice, toate cuvintele trebuie să apară */
const q = $('#cauta'); if (q) {
  const flat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), items = $$('.teme details').map(d => ({ d, t: flat(d.textContent + ' ' + (d.dataset.cuvinte || '')) })), info = $('#gasit');
  let auto = null;   // răspunsul deschis de căutare, nu de cititor
  const run = () => { const w = flat(q.value).split(/\s+/).filter(Boolean); let n = 0; if (auto) { auto.open = false; auto = null; } items.forEach(({ d, t }) => { const ok = w.every(x => t.includes(x)); d.hidden = !ok; if (ok) n++; if (!w.length) d.open = false; });
    $$('.teme section').forEach(s => { s.hidden = !s.querySelector('details:not([hidden])') && !!s.querySelector('details'); }); info.textContent = !w.length ? '' : n ? (n === 1 ? 'Un răspuns găsit.' : n + (n > 19 ? ' de' : '') + ' răspunsuri găsite.') : 'Niciun răspuns. Încearcă alt cuvânt sau scrie-ne la adresa de mai jos.'; if (n === 1 && w.length) { const d = items.find(i => !i.d.hidden).d; if (!d.open) { d.open = true; auto = d; } } };
  q.addEventListener('input', run); q.form.addEventListener('submit', e => { e.preventDefault(); run(); }); const s = new URLSearchParams(location.search).get('q'); if (s) { q.value = s; run(); }
}
})();
