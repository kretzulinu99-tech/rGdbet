/* Construiește paginile de prezentare: web/site/sablon.html + web/site/pagini/*.html + web/site/config.mjs → public/*.html,
   web/site/site.css → public/assets/site.css, apoi sitemap.xml și robots.txt. Este chemat de tools/build-web.mjs (deci și înainte de publicare). */
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { pathToFileURL } from 'url';
import { holograme } from './holograme.mjs';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/* pe Windows, serverul local sau antivirusul pot ține o pagină deschisă o clipă: mai încercăm timp de două secunde */
const scrie = async (f, s) => { for (let i = 0; ; i++) try { return fs.writeFileSync(f, s); } catch (e) { if (i > 9 || !/^(UNKNOWN|EBUSY|EPERM|EACCES)$/.test(e.code)) throw e; await new Promise(r => setTimeout(r, 200)); } };
/* adresa unei pagini a site-ului tradusă de Google: în numele gazdei, „-” devine „--”, iar „.” devine „-” */
const prinGoogle = (adresa, cale) => 'https://' + new URL(adresa).hostname.replace(/-/g, '--').replace(/\./g, '-') + '.translate.goog' + cale;
const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

/* {{x}} text, {{{x}}} HTML, {{#x}}…{{/x}} dacă x are valoare, {{^x}}…{{/x}} dacă nu are; o variabilă necunoscută oprește construcția */
export const render = (t, v) => {
  const get = n => { if (!(n in v)) throw new Error('variabilă necunoscută: {{' + n + '}}'); return v[n]; };
  let p; do { p = t; t = t.replace(/\{\{([#^])(\w+)\}\}((?:(?!\{\{[#^]\2\}\})[\s\S])*?)\{\{\/\2\}\}/g, (_, k, n, b) => (k === '#') === !!get(n) ? b : ''); } while (t !== p);
  return t.replace(/\{\{\{(\w+)\}\}\}/g, (_, n) => get(n)).replace(/\{\{(\w+)\}\}/g, (_, n) => esc(get(n)));
};

/* iconițele stau toate într-un singur fișier, assets/icoane.svg; în pagini se scrie doar <h2 ic="bilet">Titlu</h2> */
const ic = n => `<svg class="ic" aria-hidden="true"><use href="/assets/icoane.svg#${n}"/></svg>`;
/* cifrele tabelei LED: matrice de 5 × 7 becuri, ca pe stadion */
const MATRICE = ['01110 10001 10001 10001 10001 10001 01110', '00100 01100 00100 00100 00100 00100 01110', '01110 10001 00001 00010 00100 01000 11111', '11111 00010 00100 00010 00001 10001 01110', '00010 00110 01010 10010 11111 00010 00010',
  '11111 10000 11110 00001 00001 10001 01110', '00110 01000 10000 11110 10001 10001 01110', '11111 00001 00010 00100 01000 01000 01000', '01110 10001 10001 01110 10001 10001 01110', '01110 10001 10001 01111 00001 00010 01100'].map(x => x.split(' ').map(r => parseInt(r, 2)));
const led = n => { let d = '', x = 8.5 - (6 * String(n).length - 1) / 2; for (const c of String(n)) { MATRICE[c].forEach((r, y) => { for (let i = 0; i < 5; i++) if (r >> (4 - i) & 1) d += `M${x + i + .5} ${y + .5}h0`; }); x += 6; } return `<span class="ascuns">${n}</span><svg viewBox="0 0 17 7" aria-hidden="true"><path d="${d}"/></svg>`; };
const fara = s => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&\w+;/g, '-');

/* cel mai scurt rând pe care titlul încape în cel mult n rânduri */
const strans = (c, n) => { for (let L = Math.max(...c.map(x => x.length)); ; L++) { let r = 1, k = -1; for (const x of c) if (k + 1 + x.length > L) { r++; k = x.length; } else k += 1 + x.length; if (r <= n) return L; } };
const litere = t => { const c = t.split(/\s+/), doua = strans(c, 2); return Math.max(8, doua <= 10 ? doua : strans(c, 3)); };

/* pregătirea pentru traducerea automată, după lista din web/site/traducere.txt: textele înțelese greșit de o mașină primesc lângă ele formularea mai clară (data-t),
   pe care assets/traducere.js o folosește doar în pagina tradusă; numele și semnul rămas singur după ele primesc translate="no" */
const listaTraducere = t => new Map(t.split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#')).map(l => { const i = l.indexOf(' | '); if (i < 1 || !l.slice(i + 3).trim()) throw new Error('traducere.txt: rândul „' + l + '” trebuie scris „text | formulare mai clară”'); return [l.slice(0, i).trim(), l.slice(i + 3).trim()]; }));
function pentruTraducere(html, lista, folosite) {
  /* pe locurile pare stă textul, pe cele impare etichetele */
  const B = html.split(/(<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<[^>]+>)/), stiva = [], litere = /\p{L}/u;
  const pune = (i, a) => { B[i] = B[i].replace(/(\s*\/?>)$/, ' ' + a + '$1'); }; let inchisa = null;
  for (let i = 0; i < B.length; i++) {
    if (i % 2) {
      const e = B[i].match(/^<(\/?)([a-z][\w-]*)/i); if (!e || /^(script|style)$/i.test(e[2])) continue;
      if (!e[1]) { inchisa = null; if (!/\/>$/.test(B[i]) && !/^(area|base|br|col|embed|hr|img|input|link|meta|source|wbr)$/i.test(e[2])) stiva.push({ i, nume: e[2], texte: 0, t: '' }); continue; }
      inchisa = stiva.pop(); if (!inchisa || inchisa.nume !== e[2]) throw new Error('etichete nepotrivite: ' + (inchisa ? B[inchisa.i] : 'nimic') + ' … ' + B[i]);
      const { t } = inchisa; if (!t) continue; if (inchisa.texte > 1) throw new Error('traducere.txt: „' + t + '” stă lângă alt text în ' + B[inchisa.i]);
      /* „nu” dintr-un tabel se lămurește, „nu” din mijlocul unei fraze rămâne */
      if (!t.includes(' ') && (litere.test(B[inchisa.i - 1]) || litere.test(B[i + 1] || ''))) continue;
      if (lista.get(t) !== '=') pune(inchisa.i, `data-t="${esc(lista.get(t))}"`); else if (!/\stranslate=/.test(B[inchisa.i])) pune(inchisa.i, 'translate="no"');
    } else {
      const t = B[i].replace(/&nbsp;/g, '\u00a0').replace(/\s+/g, ' ').trim(), sus = stiva[stiva.length - 1]; if (!t || !sus) continue;
      if (inchisa && !/[\p{L}\p{N}]/u.test(t) && /\stranslate="no"/.test(B[inchisa.i])) { B[i] = B[i].replace(t, () => `<span translate="no">${t}</span>`); continue; }   // în germană, Google scria „Die” în locul punctului
      sus.texte++; if (lista.has(t)) { sus.t = t; folosite.add(t); }
      else if (sus.nume === 'title' && lista.has(t.split(' – ')[0])) pune(sus.i, `data-t="${esc([lista.get(t.split(' – ')[0]), ...t.split(' – ').slice(1)].join(' – '))}"`);
    }
  }
  if (stiva.length) throw new Error('etichetă neînchisă: ' + B[stiva[0].i]);
  return B.join('');
}

/* singurul script scris direct în pagină. În varianta tradusă pune formulările mai clare (data-t) în clipa în care apare textul, înainte ca Google să înceapă traducerea:
   un fișier separat ajunge uneori prea târziu și lasă meniul pe jumătate în română. Pe site-ul obișnuit nu face nimic. firebase.json trebuie să-i cunoască amprenta. */
const CLAR = String.raw`location.hostname.endsWith('.translate.goog')&&(()=>{const gata=new WeakSet,pune=()=>document.querySelectorAll('[data-t]').forEach(e=>{if(gata.has(e)||e.closest('svg'))return;let c=e;while(c&&!c.nextSibling)c=c.parentNode;if(!c&&document.readyState==='loading')return;gata.add(e);const n=[...e.childNodes].find(x=>x.nodeName==='FONT'||x.nodeType===3&&x.data.trim());if(n)n.replaceWith(n.nodeType===3?n.data.replace(/\S[\s\S]*\S|\S/,()=>e.dataset.t):e.dataset.t)}),o=new MutationObserver(pune);o.observe(document,{childList:true,subtree:true});addEventListener('DOMContentLoaded',()=>{pune();o.disconnect()})})()`;

/* date.json → cifre scrise românește și tabele gata făcute: aceeași cifră apare identic pe toate paginile */
const nr = (x, z = 0) => (x < 0 ? '−' : '') + Math.abs(x).toFixed(z).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d)(?=,|$))/g, '.');
const pro = x => nr(Math.abs(x), 1) + '%', semn = x => (x > 0 ? '+' : '') + nr(x, 1) + '%';
function cifre(d) {
  const r = d.toate.randament / 100, suta = [0, 1, 5, 10, 20, 30, 50].map(k => ({ k, n: Math.round(100 * (1 + r) ** k) }));
  const bara = (p, max, buna) => `<td class="cu-bara" aria-hidden="true"><span class="bara-p${buna ? ' buna' : ''}" style="--p:${(100 * p / max).toFixed(1)}"></span></td>`;
  const rand = (nume, x, max) => `<tr><th scope="row">${nume}</th><td class="nr doar-lat">${nr(x.pariuri)}</td><td class="nr">${pro(x.reusita)}</td><td class="nr ${x.randament < 0 ? 'minus' : ''}">${semn(x.randament)}</td><td class="nr">±${pro(x.eroare)}</td>${max ? bara(Math.abs(x.randament), max, x.randament > 0) : ''}</tr>`;
  const cota = x => nr(x, 2), trepte = d.trepte.map((x, i) => rand(i === 0 ? 'sub ' + cota(x.la) : i === d.trepte.length - 1 ? 'peste ' + cota(x.de) : cota(x.de) + '\u00a0–\u00a0' + cota(x.la), x));
  const fav = 1 + d.favorite.randament / 100;
  const jucatori = d.jucatori.map(x => `<tr><th scope="row">${nr(x.pariuri)}</th><td class="nr">${x.plus}</td>${bara(x.plus, 1000, true)}<td class="nr minus">${nr(x.mediana)} lei</td></tr>`).join('\n');
  /* tribuna: 1.000 de oameni, un telefon aprins pentru fiecare jucător pe plus; fără JavaScript rămân poza, propoziția și tabelul */
  const la = d.jucatori.findIndex(x => x.pariuri === 100), acum = d.jucatori[la], poza = (n, w, h, m) => ['avif', 'webp'].map(t => `<source media="${m}" type="image/${t}" srcset="/assets/tribuna-${n}.${t}" width="${w}" height="${h}">`).join('');
  const tribuna = `<div class="tribuna" id="tribuna" data-trepte="${d.jucatori.map(x => [x.pariuri, x.plus, Math.round(x.mediana)].join(',')).join(';')}">
  <div class="trib-ecran"><picture>${poza('m', 782, 953, '(max-width:760px)')}${poza('d', 1579, 476, '(min-width:761px)')}<img src="/assets/tribuna-d.webp" width="1579" height="476" loading="lazy" alt="Tribună cu o mie de oameni, văzută din teren, noaptea"></picture></div>
  <div class="trib-cifre" role="status"><div><b>${acum.plus}</b> <span>din 1.000 de jucători sunt pe plus după ${nr(acum.pariuri)} de pariuri</span></div> <div class="minus"><b>${nr(acum.mediana)}</b> <em translate="no">lei</em> <span>rezultatul jucătorului de la mijloc</span></div></div>
  <div class="trib-comanda" hidden><label for="t-cate">Mută cursorul: după câte pariuri ne uităm?</label><input type="range" id="t-cate" min="0" max="${d.jucatori.length - 1}" step="1" value="${la}"><div class="trepte" aria-hidden="true">${d.jucatori.map(x => `<span>${nr(x.pariuri)}</span>`).join('')}</div></div>
  <p class="nota">Jucătorul de la mijloc: jumătate dintre ceilalți stau mai bine decât el, jumătate mai rău.</p>
  <details><summary>Toate cifrele, în tabel</summary><div class="lat"><table>
   <thead><tr><th scope="col">Pariuri puse</th><th scope="col" class="nr">Pe plus, din 1.000</th><td class="cu-bara" aria-hidden="true"></td><th scope="col" class="nr">Jucătorul de la mijloc</th></tr></thead>
   <tbody>${jucatori}</tbody>
  </table></div></details>
 </div>`;
  return {
    d_meciuri: nr(d.meciuri), d_pariuri: nr(d.toate.pariuri), d_marja: pro(d.marja), d_rand: pro(d.toate.randament), d_eroare: pro(d.toate.eroare), d_ramas: nr(100 + d.toate.randament, 1), d_fav: pro(d.favorite.randament), d_simple: pro(d.simple.randament), d_ani: d.sezoane.join('–'), d_sezoane: String(d.sezoane[1] - d.sezoane[0]),
    d_ro_meciuri: nr(d.romania.meciuri), d_ro_marja: pro(d.romania.marja), d_ro_rand: pro(d.romania.randament), d_mica_cota: cota(d.trepte[0].cota), d_mica_reusita: pro(d.trepte[0].reusita), d_mica_prag: pro(100 / d.trepte[0].cota), d_mica_rand: pro(d.trepte[0].randament),
    d_dupa10: String(suta[3].n), d_dupa50: String(suta[6].n), d_plus100: String(d.jucatori.find(x => x.pariuri === 100).plus), d_plus500: String(d.jucatori.find(x => x.pariuri === 500).plus), d_plus1000: String(d.jucatori.find(x => x.pariuri === 1000).plus),
    h_suta: suta.map(x => `<li style="--n:${x.n}"><span><b>${led(x.n)}</b><i></i></span><small>${x.k ? x.k + '×' : 'start'}</small></li>`).join(''),
    t_trepte: trepte.join('\n'),
    t_strategii: [['Mereu favorita', d.favorite], ['Mereu gazdele', d.gazde], ['Mereu egalul', d.egal], ['Mereu oaspeții', d.oaspeti], ['Peste 2,5 goluri', d.peste], ['Sub 2,5 goluri', d.sub]].map(([n, x]) => rand(n, x, 10)).join('\n'),
    t_tribuna: tribuna,
    t_combinate: [1, 2, 3, 5, 8, 10].map(k => `<tr><th scope="row">${k}</th><td class="nr">${nr(100 * (d.favorite.reusita / 100) ** k, k > 5 ? 1 : 0)}%</td><td class="nr">${nr(100 * fav ** k)} lei</td><td class="nr minus">${semn(100 * (fav ** k - 1))}</td>${bara(100 * (1 - fav ** k), 40)}</tr>`).join('\n'),
    ...holograme(d, { nr, pro, semn })
  };
}

export async function buildSite(ROOT) {
  const SITE = path.join(ROOT, 'web/site'), PUB = path.join(ROOT, 'public'), PAG = path.join(SITE, 'pagini');
  const cfg = (await import(pathToFileURL(path.join(SITE, 'config.mjs')).href)).default;
  if (!/^https:\/\/[^/]+$/.test(cfg.adresa)) throw new Error('config.mjs: adresa trebuie să fie https://domeniu, fără „/” la final');
  if (cfg.googlePlay && !/^https:\/\/play\.google\.com\/store\/apps\/details\?id=com\.rgdbet\.app/.test(cfg.googlePlay)) throw new Error('config.mjs: linkul Google Play nu este al aplicației com.rgdbet.app');
  const price = parseFloat(String(cfg.pret).replace(',', '.')); if (!(price > 0) || !/€|EUR/.test(cfg.pret)) throw new Error('config.mjs: prețul trebuie scris ca „5 €”');

  /* donatorii: sumele cu același nume se adună, primii trei urcă pe podium; un loc gol rămâne gol, nu se completează cu nume inventate */
  if (cfg.donatii && !/^https:\/\/[^\s"'<>]+$/.test(cfg.donatii)) throw new Error('config.mjs: linkul pentru donații trebuie să înceapă cu https://');
  const donatori = new Map(); for (const d of (await import(pathToFileURL(path.join(SITE, 'donatori.mjs')).href)).default) { const n = String(d.nume || '').trim(); if (!n || n.length > 30 || !(d.suma > 0)) throw new Error('donatori.mjs: fiecare rând are nevoie de nume (cel mult 30 de litere) și de o sumă mai mare ca 0: ' + JSON.stringify(d)); donatori.set(n, (donatori.get(n) || 0) + d.suma); }
  const top = [...donatori].sort((a, b) => b[1] - a[1]), lei = n => n === 1 ? '1\u00a0leu' : n.toLocaleString('ro-RO', { maximumFractionDigits: 2 }) + '\u00a0' + (n >= 20 && (n % 100 < 1 || n % 100 >= 20) ? 'de\u00a0' : '') + 'lei';
  const donatii = { donatii: cfg.donatii || '', donatii_link: cfg.donatii || `mailto:${cfg.email}?subject=${encodeURIComponent('Vreau să donez pentru rGdbet')}`,
    h_podium: `<ol class="locuri" aria-label="Primii trei donatori">${[0, 1, 2].map(i => top[i] ? `<li><b>${i + 1}</b><strong translate="no">${esc(top[i][0])}</strong><span>${lei(top[i][1])}</span></li>` : `<li class="liber"><b>${i + 1}</b><strong>Loc liber</strong>${top.length || i ? '' : '<span>Fii primul</span>'}</li>`).join('')}</ol>`,
    h_donatori: top.length > 3 ? `<ol class="restul" start="4" aria-label="Ceilalți donatori">${top.slice(3, 10).map(([n, s], i) => `<li><b>${i + 4}</b><strong translate="no">${esc(n)}</strong><span>${lei(s)}</span></li>`).join('')}</ol>` : '' };

  /* versiunea = amprenta fișierelor din assets: la orice schimbare browserele descarcă din nou */
  const CSS = path.join(PUB, 'assets/site.css'), gata = new Map();   // fișierele se scriu toate la sfârșit: o greșeală nu lasă site-ul pe jumătate
  const h = crypto.createHash('sha256'), add = d => fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1).forEach(e => { const f = path.join(d, e.name); if (e.isDirectory()) add(f); else if (f !== CSS) h.update(e.name).update(fs.readFileSync(f)); });
  const css = fs.readFileSync(path.join(SITE, 'site.css'), 'utf8').replace(/\r\n/g, '\n');
  /* singurele mișcări care merg de la sine sunt scena de pe prima pagină, desenată de assets/stadion.js, și insigna +18 (varsta-x, varsta-y); restul răspunde la atingere sau se aprinde o dată, la deschidere.
     backdrop-filter ar face derularea să sacadeze pe calculatoarele mai vechi, iar sticla e deja desenată în rama-n.webp */
  { const rau = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/animation:varsta-x [\d.]+s steps\(\d+\) infinite,varsta-y [\d.]+s steps\(\d+\) infinite/, '').replace(/[^{}]*:hover[^{}]*\{[^{}]*\}/g, '').match(/\binfinite\b|backdrop-filter|(?<!over)scroll-behavior/); if (rau) throw new Error('site.css: „' + rau[0] + '” nu este permis pe site'); }
  add(path.join(PUB, 'assets')); h.update(css); const v = h.digest('hex').slice(0, 10);
  /* și imaginile sau fonturile cerute din CSS poartă versiunea, ca să poată fi ținute un an în browser */
  gata.set(CSS, css.replace(/url\((?!data:|"|'|%23|#)([^)?]+)\)/g, (_, u) => { if (!fs.existsSync(path.join(PUB, 'assets', u))) throw new Error('site.css: lipsește assets/' + u); return `url(${u}?v=${v})`; }));
  const tpl = fs.readFileSync(path.join(SITE, 'sablon.html'), 'utf8').replace(/\r\n/g, '\n'), firma = cfg.firma || {};
  const base = { adresa: cfg.adresa, googlePlay: cfg.googlePlay, pret: cfg.pret.replace(/ /g, '\u00a0'), premiumPeWeb: cfg.premiumPeWeb, email: cfg.email, v, firma_nume: firma.nume || '', firma_adresa: firma.adresa || '', firma_cui: firma.cui || '', firma_regcom: firma.regcom || '' };
  const ld = o => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...o }).replace(/</g, '\\u003c')}</script>\n`;
  const simboluri = new Set([...fs.readFileSync(path.join(PUB, 'assets/icoane.svg'), 'utf8').matchAll(/<symbol id="([a-z]+)"/g)].map(m => m[1]));
  { const a = "'sha256-" + crypto.createHash('sha256').update(CLAR).digest('base64') + "'"; if (!fs.readFileSync(path.join(ROOT, 'firebase.json'), 'utf8').includes("script-src 'self' " + a)) throw new Error('firebase.json: în Content-Security-Policy trebuie scris script-src \'self\' ' + a); }
  const lista = listaTraducere(fs.readFileSync(path.join(SITE, 'traducere.txt'), 'utf8')), folosite = new Set();
  const made = [], date = cifre(JSON.parse(fs.readFileSync(path.join(SITE, 'date.json'), 'utf8')));
  const citeste = f => { const src = fs.readFileSync(path.join(PAG, f), 'utf8').replace(/\r\n/g, '\n'), m = src.match(/^<!--\n([\s\S]*?)\n-->\n/); if (!m) throw new Error(f + ': lipsește antetul paginii');
    const meta = Object.fromEntries(m[1].split('\n').map(l => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })); for (const k of ['titlu', 'descriere', 'cale', 'lumina']) if (!meta[k]) throw new Error(f + ': lipsește „' + k + '”'); for (const k in meta) meta[k] = render(meta[k], date); return { meta, corp: src.slice(m[0].length) }; };

  for (const f of fs.readdirSync(PAG).filter(f => f.endsWith('.html')).sort()) {
    let { meta, corp } = citeste(f);
    /* paginile care cer {{{cuprins}}} îl primesc singure, din titlurile h2 */
    const toc = [], cuprins = corp.includes('{{{cuprins}}}');
    corp = corp.replace(/<h2(?: ic="([a-z]+)")?>([^<]+)<\/h2>/g, (a, i, t) => { if (i && !simboluri.has(i)) throw new Error(f + ': iconița „' + i + '” nu există în assets/icoane.svg'); const id = slug(t); if (cuprins) toc.push(`<a href="#${id}">${t}</a>`); return `<h2${cuprins ? ` id="${id}"` : ''}>${i ? ic(i) : ''}${t}</h2>`; });
    /* câte litere are cel mai lung rând din titlu hotărăște mărimea lui pe telefon (--l, în site.css): două rânduri dacă încap, altfel trei */
    corp = corp.replace(/<h1>([\s\S]*?)<\/h1>/, (a, t) => `<h1 style="--l:${litere(fara(t).trim())}">${t}</h1>`);
    const vars = { ...base, ...date, ...donatii, fisier: f, titlu: meta.titlu, descriere: meta.descriere, cale: meta.cale, ascuns: meta.ascuns === 'da', scena: meta.scena === 'da', lumina: meta.lumina, clar: `<script>${CLAR}</script>\n`, cuprins: toc.join(''), continua: '', continua_cale: '' };
    vars.prin = prinGoogle(cfg.adresa, vars.ascuns ? '/' : meta.cale); vars.traducere = vars.prin + '?_x_tr_sl=ro&_x_tr_tl=en&_x_tr_hl=en';   // butonul de limbă, din traducere.js
    if (meta.continua) { const u = citeste(meta.continua).meta; vars.continua = u.nume || u.titlu.split(' – ')[0]; vars.continua_cale = u.cale; }
    vars.js = (meta.js || '').split(/\s+/).filter(Boolean).map(j => { if (!fs.existsSync(path.join(PUB, 'assets', j))) throw new Error(f + ': lipsește assets/' + j); return `<script src="/assets/${j}?v=${v}" defer></script>\n`; }).join('');
    const app = { '@type': 'SoftwareApplication', name: 'rGdbet', url: cfg.adresa + '/aplicatia.html', description: 'Evidență, statistică și simulare pentru bilete sportive. Nu este casă de pariuri.', applicationCategory: 'SportsApplication', operatingSystem: 'Android 7.0+, Web', inLanguage: 'ro', image: cfg.adresa + '/assets/og.jpg', ...(cfg.googlePlay ? { installUrl: cfg.googlePlay } : {}),
      offers: [{ '@type': 'Offer', name: 'Gratuit', price: '0', priceCurrency: 'EUR' }, { '@type': 'Offer', name: 'Premium', price: price.toFixed(2), priceCurrency: 'EUR', priceSpecification: { '@type': 'UnitPriceSpecification', price: price.toFixed(2), priceCurrency: 'EUR', unitCode: 'MON', billingIncrement: 1 } }] };
    const drum = { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'rGdbet', item: cfg.adresa + '/' }, { '@type': 'ListItem', position: 2, name: meta.nume || meta.titlu.split(' – ')[0], item: cfg.adresa + meta.cale }] };
    const articol = { '@type': 'Article', headline: meta.titlu.split(' – ')[0], description: meta.descriere, inLanguage: 'ro', mainEntityOfPage: cfg.adresa + meta.cale, dateModified: cfg.actualizat, author: { '@type': 'Organization', name: 'rGdbet', url: cfg.adresa + '/' } };
    vars.jsonld = f === 'index.html' ? ld({ '@type': 'WebSite', url: cfg.adresa + '/', name: 'rGdbet', description: meta.descriere, inLanguage: 'ro' }) : meta.ascuns ? '' : ld({ '@graph': [drum, ...(f === 'aplicatia.html' ? [app] : meta.fel === 'ghid' ? [articol] : [])] });
    corp = corp.replace('<section class="cap">', '<section class="cap">\n <div class="foto" aria-hidden="true"><i></i></div>');   // gazonul cu proiectorul, din site.css
    vars.corp = render(corp, vars);
    let out = render(tpl, vars).replace(/\n{3,}/g, '\n\n');
    /* pagina deschisă, marcată în ambele meniuri; ghidurile care nu au buton propriu în bara de jos aprind „Ghiduri” */
    out = out.replace(/<nav (?:id="meniu"|class="bara")[\s\S]*?<\/nav>/g, n => { const a = n.replace(`href="${meta.cale}"`, `href="${meta.cale}" aria-current="page"`); return a === n && meta.fel === 'ghid' ? n.replace('href="/#ghiduri"', 'href="/#ghiduri" aria-current="true"') : a; });
    for (const m of out.matchAll(/icoane\.svg#(\w+)/g)) if (!simboluri.has(m[1])) throw new Error(f + ': iconița „' + m[1] + '” nu există în assets/icoane.svg');
    out = out.replace(/((?:src|href|srcset)="|content="[^"]*)(\/assets\/[^"?#]+)(#[^"]*)?"/g, `$1$2?v=${v}$3"`);
    out = out.replace(/<a (?![^>]*translate=)([^>]*)>(?=[\w.@-]+\.(?:ro|com|uk)<\/a>)/g, '<a $1 translate="no">');   // adresele de site și de e-mail nu se traduc
    if (/\{\{[#^/{]?\w+\}\}/.test(out)) throw new Error(f + ': a rămas o variabilă necompletată');
    try { out = pentruTraducere(out, lista, folosite); } catch (e) { throw new Error(f + ': ' + e.message); }
    gata.set(path.join(PUB, f), out); made.push(meta);
  }
  for (const t of lista.keys()) if (!folosite.has(t)) throw new Error('traducere.txt: textul „' + t + '” nu mai există în nicio pagină');
  const pages = made.filter(p => !p.ascuns);
  gata.set(path.join(PUB, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(p => ` <url><loc>${cfg.adresa}${p.cale}</loc><lastmod>${cfg.actualizat}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  gata.set(path.join(PUB, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${cfg.adresa}/sitemap.xml\n`);
  for (const [f, s] of gata) await scrie(f, s);
  console.log(`public: ${made.length} pagini, versiunea ${v}${cfg.googlePlay ? '' : ' (fără link Google Play)'}`);
}
