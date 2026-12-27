/* ═══ account-verify.js — adresa confirmată și parola contului (Setări cont), plus întrebarea pusă înainte de orice ajunge la alți oameni ═══
   Starea contului vine din sesiunea nativă (MainActivity) sau, pe site, din web/shell.js. Fereastra doar explică și ajută:
   regula adevărată este pe server, în firestore.rules (isVerified). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var A = function () { return window.Android || window.rgWebAccount; };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mask(e) { return String(e || '').replace(/^(.{1,2})[^@]*(@.*)$/, '$1***$2'); }

  var VERDE = '#2dffa6', AURIU = '#ffcc00', CIAN = '#36e6f2', GRI = '#9fb0c8', ROSU = '#ff6b81';
  /* email = adresa contului; la = unde ajunge linkul de confirmare (altă adresă, dacă tocmai a fost schimbată) */
  var ST = { state: 'local', email: '', la: '', cooldown: 0, password: false, note: '', ok: true };
  function pune(j) { ST.state = j.state; ST.email = j.email || ''; ST.la = j.pending || ST.email; ST.cooldown = j.cooldown | 0; ST.password = !!j.password; ST.note = j.note || ''; ST.ok = j.ok !== false; }
  function read() {
    try { if (A() && typeof A().getAccountStatus === 'function') { pune(JSON.parse(A().getAccountStatus())); return; } } catch (e) {}
    ST.state = 'local'; ST.password = false;
  }

  /* ── rândurile din „Setări cont”; folosite de social.js la construirea paginii ── */
  var RAND = {
    verified:   { c: VERDE, ic: 'fa-circle-check', t: 'Cont verificat ✓',         s: function () { return ST.email ? 'Email confirmat: ' + mask(ST.email) : 'Identitate confirmată'; } },
    unverified: { c: AURIU, ic: 'fa-envelope',     t: 'Confirmă adresa de email', s: function () { return 'Linkul ajunge la ' + mask(ST.la); } },
    local:      { c: CIAN,  ic: 'fa-user-shield',  t: 'Cont local',               s: function () { return 'Fără email de verificat pe acest dispozitiv'; } },
    none:       { c: GRI,   ic: 'fa-user-slash',   t: 'Neautentificat',           s: function () { return ''; } }
  };
  function rand(m) {
    return '<div style="display:flex;align-items:center;gap:12px"><i class="fa-solid ' + m.ic + '" style="color:' + m.c + ';"></i><span style="line-height:1.25"><b style="color:' + m.c + ';">' + esc(m.t) + '</b>' +
      '<br><small style="opacity:.65;font-size:13px">' + esc(m.s()) + '</small></span></div>';
  }
  window.rgVerifyRowHtml = function () {
    read();
    return '<div class="prof-row" id="rg-verify-row" data-st="' + ST.state + '" onclick="rgVerifyOpen()">' + rand(RAND[ST.state] || RAND.none) + '<i class="fa-solid fa-chevron-right"></i></div>' +
      /* un cont făcut numai cu Google nu are parolă la noi */
      '<div class="prof-row" id="rg-pass-row" onclick="rgPassOpen()"' + (ST.password ? '' : ' hidden') + '><div style="display:flex;align-items:center;gap:12px"><i class="fa-solid fa-key" style="color:var(--nb)"></i><span>Schimbă parola</span></div><i class="fa-solid fa-chevron-right"></i></div>';
  };
  function vopseste() {
    var r = $('rg-verify-row'), p = $('rg-pass-row'); if (!r) return;
    var d = r.querySelector('div'), t = document.createElement('div'); t.innerHTML = rand(RAND[ST.state] || RAND.none);
    r.setAttribute('data-st', ST.state); if (d) d.innerHTML = t.firstChild.innerHTML; if (p) p.hidden = !ST.password;
  }

  /* ── fereastra ── */
  var vedere = '', motiv = '', apasat = false, sondaj = null;
  function inchide() { var d = $('rg-verify-modal'); if (d) d.remove(); clearInterval(sondaj); sondaj = null; vedere = ''; }
  function buton(id, text, c, plin) {
    return '<button type="' + (id === 'rgv-ok' ? 'submit' : 'button') + '" id="' + id + '" class="rgv-b' + (plin ? ' rgv-da' : '') + '" style="width:100%;margin-top:10px;padding:13px;border-radius:12px;font:700 14px Rajdhani,sans-serif;letter-spacing:.5px;cursor:pointer;' +
      (plin ? 'background:' + c + ';color:#02050a;border:0;' : 'background:transparent;color:' + c + ';border:1px solid ' + c + ';') + '">' + esc(text) + '</button>';
  }
  function camp(id, tip, eticheta, umple) {
    return '<input id="' + id + '" type="' + tip + '" autocomplete="' + umple + '" autocapitalize="none" spellcheck="false" aria-label="' + eticheta + '" placeholder="' + eticheta + '" style="width:100%;box-sizing:border-box;margin-top:10px;padding:12px;border-radius:10px;border:1px solid rgb(var(--n) / .2);background:rgb(var(--n) / .06);color:#fff;font-size:15px;outline:none">';
  }
  function text(t) { return '<div style="opacity:.85;font-size:14px;line-height:1.4">' + esc(t) + '</div>'; }
  function adresa(a) { return '<div data-no-i18n style="margin-top:10px;font-size:15px;font-weight:700;overflow-wrap:anywhere">' + esc(a) + '</div>'; }
  var SPUNE = '<div id="rgv-msg" role="status" style="min-height:18px;margin-top:10px;font-size:13px;line-height:1.35"></div>';
  function caseta(c, ic, titlu, corp) {
    var d = $('rg-verify-modal');
    if (!d) {
      d = document.createElement('div'); d.id = 'rg-verify-modal';
      d.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(2,5,12,.82);display:flex;align-items:center;justify-content:center;padding:22px;backdrop-filter:blur(6px);';
      d.addEventListener('click', function (e) { if (e.target === d && vedere !== 'schimba') inchide(); });
      document.body.appendChild(d);
    }
    d.innerHTML = '<style>.rgv-b:disabled{opacity:.55}</style><div role="dialog" aria-modal="true" aria-labelledby="rgv-titlu" style="width:100%;max-width:380px;max-height:100%;overflow:auto;box-sizing:border-box;background:#0a0e1a;border:1px solid ' + c + '55;border-radius:18px;padding:22px;box-shadow:0 0 30px ' + c + '33;color:#fff;font-family:Rajdhani,sans-serif;text-align:center;">' +
      '<i class="fa-solid ' + ic + '" style="font-size:38px;color:' + c + ';"></i>' +
      '<div id="rgv-titlu" style="font:700 14px/1.4 Syncopate,sans-serif;letter-spacing:1px;text-transform:uppercase;margin:12px 0 8px;color:' + c + ';">' + esc(titlu) + '</div>' + corp + '</div>';
    if ($('rgv-close')) $('rgv-close').onclick = inchide;
  }
  function spune(t, ok) { var m = $('rgv-msg'); if (m) { m.textContent = t || ''; m.style.color = ok ? VERDE : ROSU; } }
  function numara(secunde) { rgMail.pauza($('rgv-send'), secunde, 'Trimite linkul'); }

  function arataConfirma() {
    vedere = 'confirma';
    caseta(AURIU, 'fa-envelope', 'Confirmă adresa de email',
      text(motiv === 'social' ? 'Postările, comentariile și mesajele cer o adresă confirmată. Așa ținem departe conturile false.'
        : motiv === 'nou' ? 'Contul este creat. Deschide linkul din email, apoi revino aici.'
          : 'Adresa confirmată îți redă contul dacă uiți parola și îți deschide postările și mesajele.') + adresa(ST.la) + SPUNE +
      buton('rgv-send', 'Trimite linkul', AURIU, true) + buton('rgv-check', 'Am apăsat linkul', CIAN) + buton('rgv-gresit', 'Am greșit adresa', GRI) + buton('rgv-close', 'Mai târziu', GRI));
    if (ST.note) spune(ST.note, ST.ok); else if (ST.cooldown > 0) spune('Linkul a plecat. Caută și în Spam.', true);
    $('rgv-send').onclick = function () { this.disabled = true; try { A().sendAccountVerification(); } catch (e) { spune('A apărut o eroare. Încearcă din nou.'); this.disabled = false; } };
    $('rgv-check').onclick = function () { apasat = true; intreaba(); };
    $('rgv-gresit').onclick = arataSchimba;
    $('rgv-close').onclick = function () { try { localStorage.setItem('rg_adresa_amanata', String(Date.now())); } catch (e) {} inchide(); };
    numara(ST.cooldown);
  }
  /* adresa scrisă greșit la înregistrare; în aplicație o schimbă ecranul nativ, care are și sesiunea contului */
  function arataSchimba() {
    if (window.Android) { inchide(); try { window.Android.openVerifyScreen(); } catch (e) {} return; }
    vedere = 'schimba';
    caseta(AURIU, 'fa-envelope', 'Schimbă adresa de email',
      '<form id="rgv-f" novalidate>' + text('Îți trimitem linkul la adresa nouă. Contul trece pe ea după ce îl apeși.') +
      camp('rgv-nou', 'email', 'Adresa corectă', 'email') + camp('rgv-parola', 'password', 'Parola contului', 'current-password') + SPUNE +
      buton('rgv-ok', 'Trimite linkul', AURIU, true) + buton('rgv-inapoi', 'Înapoi', GRI) + '</form>');
    $('rgv-nou').value = rgEmailSuggest(ST.la) || ''; $('rgv-nou').focus();
    $('rgv-inapoi').onclick = arataConfirma;
    $('rgv-f').onsubmit = function (e) {
      e.preventDefault(); var nou = rgNormEmail($('rgv-nou').value), parola = $('rgv-parola').value;
      var gresit = rgEmailNew(nou) || (nou === ST.la ? 'Aceasta este deja adresa contului.' : '') || (parola ? '' : 'Scrie parola contului.');
      if (gresit) return spune(gresit);
      $('rgv-ok').disabled = true; spune('');
      A().changeEmail(nou, parola).then(function () { read(); ST.note = 'Dacă linkul nu ajunge în câteva minute, adresa are deja alt cont sau este scrisă greșit.'; arataConfirma(); },
        function (er) { spune(rgAuthWhy(er)); if ($('rgv-ok')) $('rgv-ok').disabled = false; });
    };
  }
  function arataGata() {
    vedere = 'gata';
    caseta(VERDE, 'fa-circle-check', 'Adresa este confirmată', text('Postările, mesajele și cererile de prietenie sunt deschise.') + adresa(ST.email) + buton('rgv-close', 'Închide', VERDE, true));
  }

  function intreaba() { try { A().refreshAccountStatus(); } catch (e) {} }
  /* cât fereastra e deschisă, întrebăm din când în când dacă linkul a fost apăsat (cel mult 10 minute) */
  function sondeaza() {
    clearInterval(sondaj); var n = 0;
    sondaj = setInterval(function () { if (++n > 120 || !$('rg-verify-modal')) { clearInterval(sondaj); sondaj = null; } else if (vedere === 'confirma' && !document.hidden) intreaba(); }, 5000);
  }
  /* de = 'social' (acțiune oprită) | 'nou' (cont abia creat); nota = eroarea de la trimiterea emailului, dacă a fost una */
  window.rgVerifyOpen = function (de, nota) {
    read(); motiv = de || ''; if (nota) { ST.note = nota; ST.ok = false; }
    if (ST.state === 'verified') return arataGata();
    if (ST.state !== 'unverified') return caseta(CIAN, 'fa-user-shield', 'Cont local', text('Intră în cont cu emailul tău ca să îl poți confirma.') + buton('rgv-close', 'Închide', CIAN, true));
    arataConfirma(); sondeaza(); if (!nota) intreaba();
  };
  /* după conectare: amintim o dată la 7 zile, ca ecranul nativ */
  window.rgVerifyAminte = function () {
    var t = 0; try { t = Number(localStorage.getItem('rg_adresa_amanata')) || 0; } catch (e) {}
    read(); if (ST.state === 'unverified' && Date.now() - t > 7 * 864e5) window.rgVerifyOpen();
  };
  /* chemată de aplicația nativă și de web/shell.js după trimitere sau reîmprospătare */
  window.rgAccountUpdate = function (json) {
    var j; try { j = JSON.parse(json); } catch (e) { return; }
    pune(j); vopseste();
    if (vedere !== 'confirma' || !$('rg-verify-modal')) return;
    if (ST.state === 'verified') return arataGata();
    if (ST.note) { spune(ST.note, ST.ok); numara(ST.cooldown); }
    else if (apasat) spune('Adresa nu este confirmată încă. Apasă linkul din email.');       // verificarea tăcută, din 5 în 5 secunde, nu spune nimic
    apasat = false;
  };
  document.addEventListener('visibilitychange', function () { if (document.hidden) return; read(); vopseste(); if (ST.state === 'unverified') intreaba(); });
  window.addEventListener('rg-identity', function () { read(); vopseste(); });

  /* ── parola: linkul ajunge la adresa contului, ca nimeni să nu o poată schimba de pe un telefon lăsat deblocat ── */
  window.rgPassOpen = function () {
    read(); vedere = 'parola';
    caseta(CIAN, 'fa-key', 'Schimbă parola', text('Îți trimitem un link. După ce alegi parola nouă, ieși din cont pe toate dispozitivele și intri din nou cu ea.') + adresa(ST.email) + SPUNE +
      buton('rgv-send', 'Trimite linkul', CIAN, true) + buton('rgv-close', 'Închide', GRI));
    numara(rgMail.ramas('parola', ST.email));
    $('rgv-send').onclick = function () {
      this.disabled = true; spune('');
      rgMail.parola(ST.email).then(function () { spune('Linkul a plecat. Caută și în Spam.', true); }, function (e) { spune(rgAuthWhy(e)); })
        .then(function () { numara(rgMail.ramas('parola', ST.email)); });
    };
  };

  /* ── înainte de o postare, un comentariu, un mesaj, o cerere de prietenie sau un link public ──
     Întoarce true dacă serverul va primi acțiunea; altfel întoarce false și, dacă nu i se cere să tacă, deschide fereastra de confirmare. */
  window.rgAdresaOk = async function (tacut) {
    var u = typeof fbAuth !== 'undefined' && fbAuth && fbAuth.currentUser;
    if (!u || u.isAnonymous) return true;                                    // fără sesiune cloud răspunde identity.js
    try {
      if ((await u.getIdTokenResult()).claims.email_verified) return true;
      await u.reload();
      if (fbAuth.currentUser && fbAuth.currentUser.emailVerified) { await fbAuth.currentUser.getIdToken(true); return true; }     // jetonul vechi ar mai spune o oră „neconfirmată”
    } catch (e) { if (/network|timeout|internal/.test(String(e && e.code))) return true; }                    // fără internet: acțiunea așteaptă, ca până acum
    if (!tacut) window.rgVerifyOpen('social');
    return false;
  };
})();
