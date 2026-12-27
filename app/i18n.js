/* ═══════════════════════════════════════════════════════════════
   i18n.js — Motor de traducere pentru întreaga aplicație
   - Traduce automat textul afișat (noduri text, placeholder, title, aria-label, alt)
     în orice pagină, inclusiv conținut generat dinamic (MutationObserver).
   - Interceptează alert / confirm / prompt.
   - Dicționarul (i18n-dict.js) e un tabel: fiecare rând conține aceeași frază în toate limbile;
     orice variantă găsită pe ecran (ro, en sau alta) e transformată în limba aleasă.
   - Șabloane cu {} pentru valori dinamice (numere, nume): "NIVEL {}" ↔ "LEVEL {}".
═══════════════════════════════════════════════════════════════ */
'use strict';

(function () {
  const LANGS = ['ro', 'en', 'it', 'es', 'de', 'pt', 'ru', 'zh', 'fr', 'tr', 'bg', 'cs'];
  const LOCALES = { ro: 'ro-RO', en: 'en-GB', it: 'it-IT', es: 'es-ES', de: 'de-DE', pt: 'pt-PT', ru: 'ru-RU', zh: 'zh-CN', fr: 'fr-FR', tr: 'tr-TR', bg: 'bg-BG', cs: 'cs-CZ' };
  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'NOSCRIPT', 'SVG']);

  const exact = new Map();     // text normalizat -> index rând
  const patterns = [];         // { re, row, slots }
  let rows = [];
  let built = 0;

  const norm = (s) => String(s).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const curLang = () => {
    let l = 'en';
    try { l = (typeof currentLang !== 'undefined' && currentLang) || localStorage.getItem('rgb_lang') || 'en'; } catch (e) {}
    return LANGS.includes(l) ? l : 'en';
  };

  function build() {
    const base = (window.I18N_DATA || []);
    let T = null;
    try { T = (typeof translations !== 'undefined') ? translations : null; } catch (e) {}
    const sig = base.length + (T ? 1 : 0);
    if (built === sig) return;
    built = sig;
    // + dicționarul t() din script.js (chei -> rând cu cele 12 limbi)
    const data = base.slice();
    if (T && T.en) {
      Object.keys(T.en).forEach((k) => {
        const row = LANGS.map((l) => (T[l] && T[l][k]) || T.en[k] || '');
        if (row[0] || row[1]) data.push(row);
      });
    }
    rows = data;
    exact.clear(); patterns.length = 0;
    data.forEach((row, idx) => {
      row.forEach((txt) => {
        if (!txt) return;
        const n = norm(txt);
        if (n.includes('{}')) {
          const parts = n.split('{}');
          const src = '^' + parts.map(esc).join('(.+?)') + '$';
          patterns.push({ re: new RegExp(src, 's'), row: idx, n: parts.length - 1 });
        } else if (!exact.has(n)) exact.set(n, idx);
      });
    });
    // șabloanele cu mai multe litere fixe au prioritate
    patterns.sort((a, b) => b.re.source.length - a.re.source.length);
  }

  const targetIdx = (lang) => LANGS.indexOf(lang);

  function pick(row, lang) {
    const r = rows[row]; if (!r) return null;
    return r[targetIdx(lang)] || r[1] || r[0] || null;
  }

  /* Traduce un șir complet. Returnează același șir dacă nu există traducere. */
  function tr(str, lang) {
    if (str == null) return str;
    lang = lang || curLang();
    const s = String(str);
    if (!s.trim()) return s;
    build();
    const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0];
    const core = norm(s);
    let row = exact.get(core);
    if (row == null) {
      // ignorăm prefixul de emoji/simboluri și sufixul de punctuație
      const m = core.match(/^([^\p{L}\p{N}{}]*)(.*?)([^\p{L}\p{N}{}]*)$/su);
      if (m && m[2]) {
        const mid = m[2];
        let r2 = exact.get(mid), suf = m[3], pre = m[1];
        if (r2 == null && suf) { r2 = exact.get(mid + suf); if (r2 != null) suf = ''; }
        if (r2 == null && pre) { r2 = exact.get(pre.trim() + ' ' + mid); if (r2 != null) pre = ''; }
        if (r2 != null) {
          const out = pick(r2, lang);
          if (out) return lead + pre + out.replace(/[:!?.…]+$/, (x) => (suf ? '' : x)) + suf + trail;
        }
      }
    } else {
      const out = pick(row, lang); if (out) return lead + out + trail;
    }
    for (const p of patterns) {
      const m = core.match(p.re);
      if (m) {
        let out = pick(p.row, lang); if (!out) continue;
        let i = 1;
        out = out.replace(/\{\}/g, () => {
          const v = m[i++] || '';
          return tr(v, lang); // valorile dinamice pot fi și ele texte cunoscute
        });
        return lead + out + trail;
      }
    }
    return s;
  }

  /* ───── DOM ───── */
  const textState = new WeakMap(); // Text -> { src, out }
  const attrState = new WeakMap(); // Element -> { attr: { src, out } }

  function skip(el) {
    for (let n = el; n && n.nodeType === 1; n = n.parentNode) {
      if (SKIP_TAGS.has(n.tagName) || n.hasAttribute('data-no-i18n') || n.getAttribute('translate') === 'no') return true;
    }
    return false;
  }

  function doText(node, lang) {
    const el = node.parentNode; if (!el || skip(el)) return;
    let st = textState.get(node);
    const cur = node.nodeValue;
    if (!st || cur !== st.out) st = { src: cur, out: cur }; // text nou sau modificat de aplicație
    let out = tr(st.src, lang);
    if (out === st.src && window.I18N_AUTO) out = I18N_AUTO.get(st.src, lang, el); /* text nou, fără rând în dicționar → traducere automată */
    if (window.rgCase) out = rgCase(out, el);
    if (out !== cur) node.nodeValue = out;
    st.out = out; textState.set(node, st);
  }

  function doAttrs(el, lang) {
    if (skip(el)) return;
    let map = attrState.get(el); if (!map) { map = {}; attrState.set(el, map); }
    ATTRS.forEach((a) => {
      if (!el.hasAttribute(a)) return;
      const cur = el.getAttribute(a);
      let st = map[a];
      if (!st || cur !== st.out) st = { src: cur, out: cur };
      let out = tr(st.src, lang);
      if (out === st.src && window.I18N_AUTO) out = I18N_AUTO.get(st.src, lang, el);
      if (window.rgCase) out = rgCase(out, el);
      if (out !== cur) el.setAttribute(a, out);
      st.out = out; map[a] = st;
    });
    if (el.tagName === 'INPUT' && /^(button|submit|reset)$/i.test(el.type) && el.value) {
      const out = tr(el.value, lang); if (out !== el.value) el.value = out;
    }
  }

  function walk(root, lang) {
    if (!root) return;
    if (root.nodeType === 3) return doText(root, lang);
    if (root.nodeType !== 1) return;
    if (skip(root)) return;
    doAttrs(root, lang);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
    let n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) doText(n, lang);
      else if (n.nodeType === 1) doAttrs(n, lang);
    }
  }

  let pending = new Set(), timer = null;
  function schedule(node) {
    pending.add(node);
    if (timer) return;
    timer = 1; queueMicrotask(() => {
      timer = null;
      const lang = curLang(); const list = Array.from(pending); pending = new Set();
      obs && obs.disconnect();
      try { list.forEach((n) => { if (n.isConnected !== false) walk(n, lang); }); } catch (e) { console.warn('[i18n]', e); }
      observe();
    });
  }

  let obs = null;
  function observe() {
    if (!obs || !document.body) return;
    obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  function startObserver() {
    if (obs || !document.body) return;
    obs = new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'childList') m.addedNodes.forEach((n) => schedule(n));
        else if (m.type === 'characterData') schedule(m.target);
        else if (m.type === 'attributes') schedule(m.target);
      }
    });
    observe();
  }

  function applyAll(lang) {
    lang = lang || curLang();
    document.documentElement.setAttribute('lang', lang);
    if (obs) obs.disconnect();
    try { walk(document.body, lang); } catch (e) { console.warn('[i18n]', e); }
    observe();
  }

  /* ───── alert / confirm / prompt ───── */
  const _alert = window.alert, _confirm = window.confirm, _prompt = window.prompt;
  const trA = (m) => { const o = tr(m); return (o === String(m) && window.I18N_AUTO) ? I18N_AUTO.get(String(m), curLang()) : o; };
  window.alert = (m) => _alert.call(window, trA(m));
  window.confirm = (m) => _confirm.call(window, trA(m));
  window.prompt = (m, d) => _prompt.call(window, trA(m), d);

  /* ───── API publică ───── */
  window.I18N = {
    LANGS, LOCALES, tr, apply: applyAll,
    locale: (l) => LOCALES[l || curLang()] || 'en-GB',
    lang: curLang
  };
  window.i18nTr = tr;
  window.i18nLocale = () => window.I18N.locale();

  /* Integrare cu changeLanguage din script.js */
  function hookChangeLanguage() {
    if (typeof window.changeLanguage !== 'function' || window.changeLanguage._i18n) return;
    const orig = window.changeLanguage;
    const wrapped = function (lang) {
      const r = orig.apply(this, arguments);
      try { document.documentElement.setAttribute('lang', lang); } catch (e) {}
      setTimeout(() => applyAll(lang), 0);
      return r;
    };
    wrapped._i18n = true;
    window.changeLanguage = wrapped;
  }

  function init() {
    hookChangeLanguage();
    const sel = document.getElementById('langSelect');
    if (sel) {
      // limbile existente în aplicație dar lipsă din meniu
      [['bg', 'Български'], ['cs', 'Čeština']].forEach(([v, name]) => {
        if (!sel.querySelector('option[value="' + v + '"]')) { const o = document.createElement('option'); o.value = v; o.textContent = name; o.setAttribute('translate', 'no'); sel.appendChild(o); }
      });
      sel.value = curLang();
    }
    startObserver();
    applyAll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0));
  else setTimeout(init, 0);
  window.addEventListener('load', () => { hookChangeLanguage(); applyAll(); });
})();
