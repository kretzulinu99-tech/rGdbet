/* unifica.mjs — trece stilurile aplicației prin sistemul vizual al versiunii web. Rulează numai la construcție (tools/build-web.mjs),
   pe copia din public/app; sursele aplicației Android rămân neatinse.
     • culorile scrise de mână devin variabile din web/stil/tokens.css: accent, câștig, pierdere, așteptare, fundal
     • două fonturi, mărimi de cel puțin 13 px, colțuri dintr-o scară scurtă, fără scris cu majuscule și spații mari între litere
     • fără umbre luminoase, neclarități, filtre și animații fără sfârșit: ele făceau derularea să sacadeze
   Rezultatul stă în stratul CSS „app”, sub stilurile din web/stil, deci acelea câștigă fără lupte de specificitate. */

/* ── citire: { p: selector sau @regulă, k: copii } și { d: declarație } ── */
function parse(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, ''); let i = 0;
  const str = j => { const q = css[j++]; while (j < css.length && css[j] !== q) j += css[j] === '\\' ? 2 : 1; return j + 1; };
  const par = j => { let n = 0; for (; j < css.length; j++) { const c = css[j]; if (c === '"' || c === "'") j = str(j) - 1; else if (c === '(') n++; else if (c === ')' && !--n) return j + 1; } return j; };
  const block = () => {
    const out = []; let buf = '';
    const push = () => { const d = buf.trim(); buf = ''; if (d) out.push({ d }); };
    while (i < css.length) {
      const c = css[i];
      if (c === '"' || c === "'" || c === '(') { const e = c === '(' ? par(i) : str(i); buf += css.slice(i, e); i = e; continue; }
      i++;
      if (c === '{') { const p = buf.trim().replace(/\s+/g, ' '); buf = ''; out.push({ p, k: block() }); }
      else if (c === '}') { push(); return out; }
      else if (c === ';') push();
      else buf += c;
    }
    push(); return out;
  };
  return block();
}

/* ── culori ── */
const NUME = { white: '#fff', black: '#000', red: '#f00', gold: '#ffd700', cyan: '#0ff', lime: '#0f0', orange: '#ffa500', yellow: '#ff0', green: '#008000', blue: '#00f', gray: '#808080', grey: '#808080', silver: '#c0c0c0', purple: '#800080', magenta: '#f0f' };
const CUL = /#[0-9a-f]{8}\b|#[0-9a-f]{6}\b|#[0-9a-f]{3,4}\b|(?:rgb|hsl)a?\(\s*[\d.][^()]*\)|(?<![\w-])(?:white|black|red|gold|cyan|lime|orange|yellow|green|blue|gr[ae]y|silver|purple|magenta)(?![\w-])/gi;
function rgba(s) {
  s = s.toLowerCase(); if (NUME[s]) s = NUME[s];
  if (s[0] === '#') { let h = s.slice(1); if (h.length < 5) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).concat(h.length === 8 ? +(parseInt(h.slice(6), 16) / 255).toFixed(3) : 1); }
  const v = s.replace(/^[a-z]+\(|\)$/g, '').split(/[\s,/]+/).filter(Boolean), a = v[3] === undefined ? 1 : /%/.test(v[3]) ? parseFloat(v[3]) / 100 : +v[3];
  if (s.startsWith('rgb')) return v.slice(0, 3).map(x => /%/.test(x) ? parseFloat(x) * 2.55 : +x).concat(a);
  const h = parseFloat(v[0]) / 360, S = parseFloat(v[1]) / 100, l = parseFloat(v[2]) / 100, q = l < .5 ? l * (1 + S) : l + S - l * S, p = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255, a];
}
const n2 = x => String(+(+x).toFixed(2)).replace(/^0\./, '.'), cu = (v, a) => a >= .995 ? `rgb(var(--${v}))` : `rgb(var(--${v}) / ${n2(a)})`;
/* mod: 't' text și pictograme, 'b' margini, 'f' suprafețe */
function culoare(s, mod) {
  const [r, g, b, a] = rgba(s); if ([r, g, b, a].some(Number.isNaN)) return s; if (a === 0) return 'transparent';
  const M = Math.max(r, g, b) / 255, m = Math.min(r, g, b) / 255, l = (M + m) / 2, d = M - m, S = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  let h = !d ? 0 : M === r / 255 ? ((g - b) / 255 / d) % 6 : M === g / 255 ? (b - r) / 255 / d + 2 : (r - g) / 255 / d + 4; h = (h * 60 + 360) % 360;
  if (S < .16 || l > .93 || d < .05) {                                            // neutre
    if (l > .6) return mod === 't' ? (a > .9 ? (l > .85 ? '#fff' : cu('n', .78)) : cu('n', Math.max(a, .7))) : mod === 'b' ? cu('n', Math.min(a, .2)) : a > .9 ? '#fff' : cu('n', a);
    if (l > .3) return mod === 't' ? cu('n', .7) : cu('n', mod === 'b' ? .16 : Math.min(a, .14));
    return mod === 't' ? cu('k', 1) : mod === 'b' ? cu('n', .12) : a > .55 ? cu('k2', a) : `rgb(0 0 0 / ${n2(a)})`;
  }
  if (l < .16) return mod === 't' ? cu('k', 1) : mod === 'b' ? cu('n', .12) : a > .5 ? cu('k2', a) : `rgb(0 0 0 / ${n2(a)})`;
  const v = h >= 165 && h < 252 ? 'a' : h >= 252 && h < 330 ? 'b' : h >= 330 || h < 14 ? 'l' : h < 68 ? 'g' : 'w';
  if (mod === 't') return S < .7 && l > .6 && v === 'a' ? cu('n', .78) : cu(v, Math.max(a, .85));
  if (mod === 'b') return v === 'a' || v === 'b' ? (a > .9 ? cu(v, .55) : cu('n', Math.min(a, .2))) : cu(v, Math.min(a, .5));
  return cu(v, l < .45 ? Math.min(.8, a * Math.max(.24, l * 1.5)) : a);
}
const culori = (v, mod) => v.replace(/url\([^)]*\)|"[^"]*"|'[^']*'/g, m => '\u0001' + Buffer.from(m).toString('hex') + '\u0002').replace(CUL, c => culoare(c, mod)).replace(/\u0001([0-9a-f]*)\u0002/g, (_, x) => Buffer.from(x, 'hex').toString());

/* ── mărimi ── */
const SCARA = [13, 14, 15, 17, 20, 24, 30, 38, 48, 58];
const marime = px => px < 13 ? 13 : SCARA.reduce((a, b) => Math.abs(b - px) < Math.abs(a - px) ? b : a);
const colt = v => v.replace(/([\d.]+)px/g, (m, x) => (x = +x, x === 0 || x >= 40 ? m : (x < 6 ? 4 : x < 10 ? 8 : x < 14 ? 10 : 14) + 'px'));
const familie = v => /awesome|\bFA\b/i.test(v) ? v : /quicksand|inter|segoe|roboto|system-ui/i.test(v) ? 'var(--f-x)' : /inherit|var\(/i.test(v) ? v : 'var(--f-t)';
const RULEAZA = /\b(spin|msgSpin|msgDot|typingBounce|sfsh|reel\w+|fa-\w+)\b/;           // singurele animații fără sfârșit păstrate: așteptare și scriere
const TINTE = /soc-ticket|soc-ev|soc-total|soc-barcode|\.sb-|stamp/;                    // biletul de hârtie își păstrează culorile de hârtie

/* o declarație → declarația nouă sau null dacă dispare */
export function declaratie(d, sel = '') {
  const c = d.indexOf(':'); if (c < 1) return d;
  const P = d.slice(0, c).trim(), p = P.toLowerCase(); let v = d.slice(c + 1).trim(), imp = '';
  if (p.startsWith('--')) return /shadow|glow/i.test(p) ? null : `${P}:${/^--(ic|c|col|color|clr|acc|h|k)\w*$/i.test(p) ? culori(v, 't') : culori(v, 'f')}`;
  v = v.replace(/\s*!\s*important\s*$/i, () => (imp = ' !important', '')); const icon = /(^|[\s>+~])i(:|::|$|[.\s,])|svg|::(before|after)|\bfa-/.test(sel), hartie = TINTE.test(sel);
  if (/shadow$/.test(p)) return v === 'none' || (hartie && p === 'box-shadow') ? d : null;
  if (/^(-webkit-)?backdrop-filter$|^will-change$|^mix-blend-mode$|^(-webkit-)?background-clip$|^-webkit-text-(fill-color|stroke)|^background-attachment$|^(-webkit-)?box-reflect$/.test(p)) return null;
  if (p === 'filter' || p === '-webkit-filter') return /grayscale|^none$|invert/.test(v) ? `${P}:${/grayscale/.test(v) ? 'grayscale(1)' : v}${imp}` : null;
  if (p === 'clip-path') return /polygon/.test(v) ? null : d;
  if (p === 'animation' || p === 'animation-name') { if (/infinite/.test(v) && !RULEAZA.test(v)) return null; return d; }
  if (p === 'animation-iteration-count') return null;
  if (p === 'text-transform') return v === 'uppercase' ? `text-transform:none${imp}` : d;
  if (p === 'letter-spacing') return `letter-spacing:${/^-/.test(v) ? v : 'normal'}${imp}`;
  if (p === 'font-family') return `font-family:${familie(v)}${imp}`;
  if (p === 'font-weight') { const n = +v; return `font-weight:${n > 700 ? 700 : n < 500 ? 500 : v}${imp}`; }
  if (p === 'font-size') return `font-size:${icon ? v : v.replace(/^([\d.]+)px$/, (_, x) => marime(+x) + 'px')}${imp}`;
  if (p === 'font') { const m = v.match(/^(.*?)([\d.]+)px((?:\s*\/\s*[\d.]+(?:px|em)?)?)\s+(.+)$/); return m ? `font:${m[1].replace(/\b[89]00\b/, '700')}${icon ? m[2] : marime(+m[2])}px${m[3]} ${familie(m[4])}${imp}` : d; }
  if (/^border(-(top|bottom)-(left|right))?-radius$/.test(p)) return `${P}:${colt(v)}${imp}`;
  if (p === 'transition' && /\ball\b/.test(v)) { const t = (v.match(/[\d.]+m?s/) || ['.2s'])[0]; return `transition:${['background-color', 'border-color', 'color', 'opacity', 'transform'].map(x => x + ' ' + t).join(',')}${imp}`; }
  if (hartie) return d;
  if (/^(background|background-image)$/.test(p) && /repeating-/.test(v)) return `${P}:none${imp}`;
  const mod = /^(color|fill|stroke|caret-color|accent-color)$/.test(p) ? 't' : /^(border|outline|column-rule)/.test(p) ? 'b' : /^(background|--)/.test(p) ? 'f' : '';
  return mod ? `${P}:${culori(v, mod)}${imp}` : d;
}

/* ── foi de stil ── */
/* „!important” rămâne doar la ce e ascuns: web/stil trebuie să poată schimba orice altceva printr-o regulă obișnuită */
const slab = d => /^display\s*:\s*none/.test(d) ? d : d.replace(/\s*!\s*important\s*$/i, '');
export function foaie(css, sari = () => false) {
  const scrie = (nod, cadre) => nod.map(n => {
    if (n.d !== undefined) return '';
    if (/^@(charset|import)/.test(n.p)) return '';
    if (/^@font-face/.test(n.p)) return '';                                                   // fonturile vin din tokens.css
    if (/^@(-webkit-)?keyframes/.test(n.p)) return `${n.p}{${n.k.map(f => `${f.p}{${f.k.map(x => { const p = x.d.split(':')[0].trim(); return /shadow$|filter$/.test(p) ? '' : declaratie(x.d); }).filter(Boolean).join(';')}}`).join('')}}`;
    if (n.p[0] === '@') { const b = scrie(n.k, cadre); return b ? `${n.p}{${b}}` : ''; }
    const sel = n.p.split(/,(?![^(]*\))/).map(s => s.trim()).filter(s => s && !sari(s)); if (!sel.length) return '';
    const s = sel.join(','), D = n.k.filter(x => x.d !== undefined).map(x => x.d);
    /* ornamentele care se mișcă la nesfârșit (scanări, aure, inele) dispar cu totul */
    if (/::?(before|after)$/.test(s) && D.some(d => /^(animation|animation-name)\s*:/.test(d) && /infinite/.test(d) && !RULEAZA.test(d))) return `${s}{display:none}`;
    /* textul colorat cu gradient devine text plin */
    const grad = D.some(d => /background-clip\s*:\s*text/.test(d));
    let out = (grad ? D.filter(d => !/^(background|background-image|background-size|-webkit-text-fill-color|color)\s*:/.test(d)).concat('color:#fff') : D).map(d => declaratie(d, s)).filter(d => d && /^[-\w]+\s*:/.test(d)).map(slab);
    return out.length ? `${s}{${out.join(';')}}` : '';
  }).join('\n').replace(/\n+/g, '\n');
  return scrie(parse(css));
}

/* ── stilurile scrise direct în HTML și în șirurile din scripturi: style="…" ── */
const stil = (s, q) => {
  const parts = []; let b = '', n = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '$' && s[i + 1] === '{') n++; else if (c === '}' && n) n--; if (c === ';' && !n) { parts.push(b); b = ''; } else b += c; } parts.push(b);
  return parts.map(d => { if (!d.trim()) return ''; const c = d.indexOf(':'); if (c < 0) return d; const p = d.slice(0, c).trim(), v = d.slice(c + 1);
    if (/\$\{|['"]\s*\+|\+\s*['"]/.test(v)) return /^(text-shadow|box-shadow)$/.test(p) ? '' : /^font-size$/.test(p) || !/\$\{/.test(v) ? d : d;
    const r = declaratie(d.trim()); return r === null ? '' : q === '"' ? r.replace(/"/g, "'") : r; }).filter(Boolean).join(';');
};
export function cod(js) {
  let o = '', i = 0; const re = /style=(\\?["'])/g; let m;
  while ((m = re.exec(js))) {
    const q = m[1], s = m.index + m[0].length; let j = s, n = 0;
    for (; j < js.length; j++) { if (js[j] === '$' && js[j + 1] === '{') { n++; j++; } else if (js[j] === '}' && n) n--; else if (!n && js.startsWith(q, j)) break; else if (!n && js[j] === '\n') break; }
    if (!js.startsWith(q, j)) continue;                                                          // atribut neterminat pe linie: îl lăsăm cum e
    const val = js.slice(s, j), other = q.slice(-1) === '"' ? "'" : '"';
    if (/\\/.test(val) || (val.includes(other) && !/\$\{/.test(val) && /['"]\s*\+/.test(val))) continue; // bucăți lipite cu „+”
    o += js.slice(i, s) + stil(val, q.slice(-1)); i = j; re.lastIndex = j;
  }
  return o + js.slice(i);
}
