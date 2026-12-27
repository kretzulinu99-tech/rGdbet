/* ═══════════════════════════════════════════════════════════════
   age-gate.js — Verificare vârstă 18+
   Aceeași regulă ca în aplicația Android (legal/AgeCheck.kt, ConsentActivity.kt):
   • se cere data nașterii, cu un pas de confirmare, ca o greșeală de scriere să nu blocheze pe nimeni
   • data nu se salvează și nu se trimite; rămâne doar rezultatul: „2” = are 18 ani, „sub:<moment>” = blocat până atunci
   • cât timp vârsta nu e confirmată, restul paginii e „inert” (nici tasta Tab nu ajunge la el),
     iar conectarea, contul nou, Google și intrarea fără cont întreabă rgAge.cere() înainte de orice
   În aplicația Android vârsta și termenii se cer nativ, înainte de cont, deci ecranul acesta nu mai apare.
═══════════════════════════════════════════════════════════════ */
'use strict';

window.rgAge = (function () {
  const KEY = 'rgb_age_verified', DA = '2', MIN = 18;      // vechiul „1” însemna doar un clic pe „DA”: se cere o dată data nașterii

  /* „ZZ.LL.AAAA” → { y, m (0..11), d }; null dacă formatul sau data (ex. 31.02.2000) nu sunt valide */
  function parse(text) {
    const p = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(String(text).trim()); if (!p) return null;
    const d = +p[1], m = +p[2] - 1, y = +p[3], t = new Date(y, m, d);
    return y >= 1000 && t.getFullYear() === y && t.getMonth() === m && t.getDate() === d ? { y: y, m: m, d: d } : null;
  }
  /* ora 00:00 a zilei în care împlinește 18 ani; 29 februarie → 1 martie în anii obișnuiți */
  const adultFrom = (b) => new Date(b.y + MIN, b.m, b.d).getTime();
  /* nu e în viitor și nu e mai veche de 120 de ani */
  function plausible(b, now) { const t = new Date(now); t.setFullYear(t.getFullYear() - 120); const n = new Date(b.y, b.m, b.d).getTime(); return n >= t.getTime() && n <= now; }

  function nativ() { try { return !!(window.Android && typeof window.Android.isAgeConfirmed === 'function' && window.Android.isAgeConfirmed()); } catch (e) { return false; } }
  function ok() { return localStorage.getItem(KEY) === DA || nativ(); }
  function blocat() { const v = /^sub:(\d+)$/.exec(localStorage.getItem(KEY) || ''); return !!v && +v[1] > Date.now(); }

  const G = document.getElementById('age-gate'), $ = (s) => G.querySelector(s);
  let paza = null, oprite = [], nascut = null;

  /* restul paginii: vizibil estompat, dar de neatins cu mouse-ul, tastatura sau cititorul de ecran */
  function opreste() { for (const e of document.body.children) if (e !== G && !e.inert && !/^(SCRIPT|STYLE|LINK)$/.test(e.tagName)) { e.inert = true; oprite.push(e); } }
  function pas(n) {
    G.dataset.pas = n; $('.age-gate-form').hidden = n !== 'data'; $('.age-gate-confirm').hidden = n !== 'confirma'; $('.age-gate-denied').hidden = n !== 'blocat';
    const f = n === 'data' ? $('.age-gate-input') : n === 'confirma' ? $('.age-gate-yes') : $('.age-gate-denied'); if (f) f.focus({ preventScroll: true });
  }
  function eroare(m) { const e = $('.age-gate-error'); e.textContent = m; e.hidden = !m; $('.age-gate-input').setAttribute('aria-invalid', m ? 'true' : 'false'); }

  function deschide() {
    if (!G) return;
    if (!G.isConnected) document.body.prepend(G);
    G.style.display = ''; G.classList.remove('hiding'); opreste();
    if (!paza) { paza = new MutationObserver(() => { if (!G.isConnected) document.body.prepend(G); opreste(); }); paza.observe(document.body, { childList: true }); }
    if (blocat()) pas('blocat'); else if (!G.dataset.pas || G.dataset.pas === 'blocat') pas('data');
  }
  function inchide() {
    if (paza) { paza.disconnect(); paza = null; }
    oprite.forEach((e) => { e.inert = false; }); oprite = [];
  }

  if (G) {
    const inp = $('.age-gate-input');
    /* scrii doar cifrele (15031990); punctele se pun singure */
    inp.addEventListener('input', () => {
      const d = inp.value.replace(/\D/g, '').slice(0, 8);
      /* la scrierea în mijloc sau cu puncte puse de mână (1.3.1990) nu ne amestecăm */
      if (inp.selectionStart === inp.value.length && !/^\d\.|\.\d\./.test(inp.value)) inp.value = d.slice(0, 2) + (d.length > 2 ? '.' + d.slice(2, 4) : '') + (d.length > 4 ? '.' + d.slice(4) : '');
      eroare('');
    });
    $('.age-gate-form').addEventListener('submit', (e) => {
      e.preventDefault(); if (blocat()) return pas('blocat');
      nascut = parse(inp.value);
      if (!nascut) return eroare('Scrie data nașterii în formatul ZZ.LL.AAAA (ex. 15.03.1990).');
      if (!plausible(nascut, Date.now())) return eroare('Data nașterii nu este validă.');
      const n2 = (n) => String(n).padStart(2, '0');
      $('.age-gate-date').textContent = n2(nascut.d) + '.' + n2(nascut.m + 1) + '.' + nascut.y; pas('confirma');
    });
    $('.age-gate-no').addEventListener('click', () => pas('data'));
    $('.age-gate-yes').addEventListener('click', () => {
      if (!nascut || blocat()) return deschide();
      const de = adultFrom(nascut); nascut = null; inp.value = ''; $('.age-gate-date').textContent = '';
      if (Date.now() < de) { localStorage.setItem(KEY, 'sub:' + de); return pas('blocat'); }
      localStorage.setItem(KEY, DA); inchide(); G.classList.add('hiding'); G.dataset.pas = '';
      setTimeout(() => { if (ok()) G.remove(); const u = document.getElementById('login-user'); if (u && u.offsetParent) u.focus({ preventScroll: true }); if (typeof window._appReady === 'function') window._appReady(); }, 420);
    });
    if (ok()) { localStorage.setItem(KEY, DA); G.remove(); } else deschide();
  }

  return { ok: ok, parse: parse, adultFrom: adultFrom, plausible: plausible,
    /* întrebarea pusă la orice intrare: true = are 18 ani; altfel deschide ecranul de vârstă */
    cere: function () { if (ok()) return true; deschide(); return false; } };
})();

// Modal helpers
window.showTerms = function () {
  const m = document.getElementById('terms-modal');
  if (m) m.style.display = 'flex';
};
window.showPrivacy = function () {
  const m = document.getElementById('privacy-modal');
  if (m) m.style.display = 'flex';
};
window.closeModal = function (id) {
  const m = document.getElementById(id);
  if (m) m.style.display = 'none';
};

// Închide modal dacă click pe overlay
document.addEventListener('click', function (e) {
  ['terms-modal','privacy-modal'].forEach(id => {
    const m = document.getElementById(id);
    if (m && m.style.display === 'flex' && e.target === m) {
      m.style.display = 'none';
    }
  });
});
