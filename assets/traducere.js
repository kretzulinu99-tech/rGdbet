/* traducere.js — butonul de limbă, pe toate paginile, și varianta tradusă a site-ului.
   Traducerea o face automat Google: butonul deschide pagina publicată prin „…translate.goog”, în limba aleasă, deci nu există texte de ținut la zi în mai multe limbi.
   Panoul cu limbi este în limbi.js. Restul fișierului lucrează doar în varianta tradusă și repară ce strică traducerea: linkurile, etichetele desenate în holograme,
   cifrele din desene, titlul și meniul care nu mai încap. Cuvintele pe care o mașină le înțelege greșit sunt în web/site/traducere.txt; construcția le pune în pagini. */
(() => {
'use strict';
const COADA = '.translate.goog', cerut = new URLSearchParams(location.search), tradus = location.hostname.endsWith(COADA), limba = tradus && cerut.get('_x_tr_tl') || 'ro';
const buton = document.querySelector('.limba'), FISIER = document.currentScript.src, $$ = (s, d = document) => [...d.querySelectorAll(s)];
const prin = (gazda, cale, cod) => { const u = new URL(cale, gazda); for (const [k, v] of [['sl', 'ro'], ['tl', cod], ['hl', cod]]) u.searchParams.set('_x_tr_' + k, v); return u.href; };

/* adresa adevărată a unui link rescris de Google, după regulile de decodare publicate de Google */
const adevarat = h => {
  let u = new URL(h, location.href); if (u.hostname === 'translate.google.com' && u.searchParams.has('u')) u = new URL(u.searchParams.get('u'));   // așa rescrie linkurile spre alte site-uri
  const p = u.searchParams;
  if (u.hostname.endsWith(COADA)) {
    const fel = (p.get('_x_tr_enc') || '').split(','); let g = (p.get('_x_tr_hp') || '') + u.hostname.slice(0, -COADA.length), idn = false;
    if (fel.includes('1') && g.startsWith('1-')) g = g.slice(2);
    if (fel.includes('0') && g.startsWith('0-')) { g = g.slice(2); idn = true; }
    u.hostname = (idn ? 'xn--' : '') + g.replace(/\b-\b/g, '.').replace(/--/g, '-');
  }
  for (const k of [...p.keys()]) if (k.startsWith('_x_tr_')) p.delete(k);
  return u;
};
/* limba scrie zecimalele cu punct? */
const stie = (() => { try { return Intl.NumberFormat.supportedLocalesOf([limba]).length > 0; } catch (e) { return false; } })(), punct = tradus && stie && new Intl.NumberFormat(limba, { numberingSystem: 'latn' }).format(1.5).includes('.');

const L = window.RGLimba = {
  tradus, limba, punct,
  /* aceeași pagină în altă limbă; „ro” înseamnă pagina originală */
  catre: cod => cod === 'ro' ? (tradus ? adevarat(location.href).href : location.href) : tradus ? prin(location.origin, location.pathname + location.hash, cod) : prin(buton.dataset.prin, location.hash, cod),
  /* o altă pagină a site-ului, în limba în care se citește acum */
  adresa: cale => tradus ? prin(location.origin, cale, limba) : cale
};

/* ── butonul: panoul se descarcă la prima atingere; dacă nu se poate, butonul rămâne un link obișnuit spre traducerea în engleză ── */
let panou = null;
const ia = () => panou = panou || new Promise((da, nu) => { const s = document.createElement('script'); s.src = FISIER.replace('traducere.js', 'limbi.js'); s.onload = () => da(window.RGLimbi(buton, L)); s.onerror = () => { panou = null; s.remove(); nu(new Error('limbi.js')); }; document.head.append(s); });
buton.setAttribute('role', 'button'); buton.setAttribute('aria-haspopup', 'dialog');
buton.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); ia().then(p => p.deschide(), () => { location.href = L.catre(tradus ? 'ro' : 'en'); }); });
buton.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); buton.click(); } });
for (const n of ['pointerenter', 'focus']) buton.addEventListener(n, () => ia().catch(() => {}), { once: true, passive: true });

if (!tradus) return;

/* ═════════ doar în varianta tradusă ═════════ */
const R = document.documentElement, cod = { iw: 'HE', jw: 'JV', tl: 'FIL' }[limba] || limba.split('-')[0].toUpperCase();
buton.querySelector('b').textContent = cod; R.classList.add('tradus');

/* cine citește trebuie să știe că textul e tradus de o mașină și unde e originalul */
{
  const p = document.createElement('p'), a = document.createElement('a'); p.className = 'trad-nota'; a.href = L.catre('ro'); a.textContent = 'Vezi originalul';
  p.append('Pagină tradusă automat de Google. Valabil este textul original, în română. ', a); document.querySelector('.sus').after(p);
}

/* linkurile: paginile site-ului rămân traduse. Contul, telefonul, e-mailul și celelalte site-uri își primesc înapoi adresa adevărată,
   pentru că prin Google nu merg nici conectarea, nici apelul, nici chatul de ajutor. */
const ACASA = adevarat(location.href).origin;
const repara = a => {
  const h = a.getAttribute('href'); if (!h) return; let u; try { u = adevarat(h); } catch (e) { return; }
  const bun = u.origin === ACASA && !u.pathname.startsWith('/rGdbet/app/') && !a.closest('.trad-nota,.limbi,.limba') ? L.adresa(u.pathname + u.search + u.hash) : u.href; if (h !== bun) a.setAttribute('href', bun);
};
$$('a[href]').forEach(repara); buton.href = L.catre('ro');
addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (a) repara(a); }, true);   // și linkurile scrise mai târziu, de exemplu în verdict

const curat = t => t.replace(/\s+/g, ' ').trim();

/* cifrele din desene și din exemplele din câmpuri: „12.454” și „93,7” se scriu ca în limba paginii */
const cifra = s => !stie ? s : s.replace(/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+,\d+/g, m => { const z = (m.split(',')[1] || '').length; return new Intl.NumberFormat(limba, { minimumFractionDigits: z, maximumFractionDigits: z, numberingSystem: 'latn' }).format(+m.replace(/\./g, '').replace(',', '.')); });
$$('input[placeholder]').forEach(c => { if (!/\p{L}/u.test(c.placeholder)) c.placeholder = cifra(c.placeholder); });

/* o etichetă mai lungă decât locul ei din desen se micșorează; locul se termină la vecinul de pe același rând, la marginea desenului sau la data-max */
const potriveste = t => {
  const s = t.ownerSVGElement, vb = s && s.viewBox.baseVal; if (!vb || !vb.width) return; t.style.fontSize = ''; t.removeAttribute('textLength');
  const b = t.getBBox(); if (!b.width) return; const mij = b.y + b.height / 2, fel = t.getAttribute('text-anchor') || 'start', x = +t.getAttribute('x'); let st = 22, dr = vb.width - 22;
  for (const v of s.querySelectorAll('text')) { if (v === t) continue; const c = v.getBBox(); if (!c.width || Math.abs(c.y + c.height / 2 - mij) > (c.height + b.height) * .32) continue; if (+v.getAttribute('x') > x) dr = Math.min(dr, c.x - 10); else st = Math.max(st, c.x + c.width + 10); }
  const loc = Math.min(+t.dataset.max || 1e9, fel === 'start' ? dr - x : fel === 'end' ? x - st : 2 * Math.min(x - st, dr - x)), k = loc / b.width;
  if (k < 1) { t.style.fontSize = (parseFloat(getComputedStyle(t).fontSize) * Math.max(.62, k)).toFixed(2) + 'px'; if (k < .62) { t.setAttribute('textLength', loc.toFixed(1)); t.setAttribute('lengthAdjust', 'spacingAndGlyphs'); } }
  const l = t.nextElementSibling, d = l && l.classList.contains('hd') && (l.getAttribute('d') || '').match(/^M[\d.]+ ([\d.]+)H(\d+)$/); if (d) { const c = t.getBBox(); l.setAttribute('d', `M${Math.min(+d[2], c.x + c.width + 12).toFixed(1)} ${d[1]}H${d[2]}`); }   // linia punctată începe după etichetă
};

/* etichetele din desene: Google nu traduce textul din SVG. Îi dăm aceleași cuvinte într-o listă nevăzută, apoi punem în desen ce scrie el acolo. */
const lista = document.createElement('div'), legat = new Map(), scris = new WeakMap(); lista.className = 'ascuns'; lista.setAttribute('aria-hidden', 'true'); document.querySelector('main').before(lista);
const leaga = t => {
  const w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    const v = curat(n.data); if (!v || scris.get(n) === n.data) continue; const c = n.parentNode.dataset.t || v.replace(/^de /, '');
    if (/\p{L}{2}/u.test(c)) { if (c === 'lei') continue; const p = document.createElement('p'); p.textContent = p.dataset.o = c; legat.set(p, [n, t]); lista.append(p); }
    else { n.data = cifra(c); scris.set(n, n.data); }
  }
};
let cere = 0; const aduna = () => { if (!cere) cere = setTimeout(() => { cere = 0; for (const [p, [n, t]] of legat) { let nou = curat(p.textContent); if (!nou || nou === p.dataset.o) continue; if (R.classList.contains('translated-rtl')) nou = '\u2067' + nou + '\u2069'; if (nou !== n.data) { n.data = nou; scris.set(n, nou); potriveste(t); } } }, 90); };
new MutationObserver(aduna).observe(lista, { childList: true, characterData: true, subtree: true });
const vede = new MutationObserver(m => {
  for (const [p, [n]] of legat) if (!n.isConnected) { legat.delete(p); p.remove(); }   // desenul vechi al verdictului
  for (const x of m) { const t = x.target.nodeType === 1 ? x.target.closest('text') : x.target.parentNode && x.target.parentNode.closest('text'); if (t) leaga(t); else x.addedNodes.forEach(n => { if (n.querySelectorAll) $$('svg text', n).forEach(leaga); }); }
});
$$('svg text').forEach(leaga); $$('svg text').forEach(potriveste);
$$('.cadran svg,#raspuns').forEach(e => vede.observe(e, { childList: true, characterData: true, subtree: true }));

/* lângă un nume netradus Google pierde uneori spațiul: „17:00.jocresponsabil.ro” */
const vecin = (a, inainte) => { const w = document.createTreeWalker(a.closest('p,li,dd,td,h1,h2,h3') || a, NodeFilter.SHOW_TEXT); w.currentNode = a; let n = inainte ? w.previousNode() : null; if (!inainte) do n = w.nextNode(); while (n && a.contains(n)); return n ? n.data : ''; };
const spatii = () => $$(':is(p,li,dd,td,h1,h2,h3) :is(a,span,em)[translate=no]').forEach(a => { if (!/[\p{L}\p{N}]/u.test(a.textContent)) return; if (/[^\s(„"]$/.test(vecin(a, true))) a.before(' '); if (/^[\p{L}\p{N}]/u.test(vecin(a, false))) a.after(' '); });
let sp = 0; new MutationObserver(() => { clearTimeout(sp); sp = setTimeout(spatii, 250); }).observe(document.body, { childList: true, subtree: true });

/* titlul mare: mărimea lui depinde de cel mai lung rând, ca la construcția paginii (--l, în site.css); un semn chinezesc ține locul a două litere */
const h1 = document.querySelector('h1'), latime = c => [...c].reduce((a, x) => a + (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(x) ? 1.7 : 1), 0);
const strans = (c, n) => { for (let l = Math.max(...c); ; l++) { let r = 1, k = -1; for (const x of c) if (k + 1 + x > l) { r++; k = x; } else k += 1 + x; if (r <= n) return l; } };
const panza = document.createElement('canvas').getContext('2d'), RUPE = /[\u0e00-\u109f\u1780-\u17ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/;   // scrierile fără spații se rup oriunde
const titlu = () => {
  const t = curat(h1.textContent), c = t.split(' ').map(latime), doi = Math.max(...c) <= 10 ? strans(c, 2) : 99; h1.style.setProperty('--l', Math.max(8, Math.min(24, doi <= 10 ? doi : strans(c, 3))));
  /* literele nu au toate aceeași lățime: dacă un cuvânt tot nu încape, titlul se micșorează exact cât trebuie */
  h1.style.fontSize = ''; const s = getComputedStyle(h1), loc = h1.clientWidth; panza.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
  const lat = Math.max(0, ...t.toUpperCase().split(' ').filter(x => !RUPE.test(x)).map(x => panza.measureText(x).width * 1.02)); if (lat > loc) h1.style.fontSize = (parseFloat(s.fontSize) * loc / lat).toFixed(1) + 'px';
};

/* meniul: dacă numele traduse nu mai încap pe un rând, trece sub butonul „Meniu”, ca pe telefon */
const sus = document.querySelector('.sus'), incape = () => { R.classList.remove('strans'); if (matchMedia('(min-width:1161px)').matches) R.classList.toggle('strans', sus.offsetHeight > 74); };
let rand = 0; const asaza = () => { if (!rand) rand = requestAnimationFrame(() => { rand = 0; incape(); if (h1) titlu(); }); };
const urmareste = new MutationObserver(asaza); for (const e of [h1, document.getElementById('meniu')]) if (e) urmareste.observe(e, { childList: true, characterData: true, subtree: true });
addEventListener('resize', asaza, { passive: true }); if (document.fonts) document.fonts.addEventListener('loadingdone', asaza); asaza();
})();
