/* cont.js — pagina pe care se deschid linkurile din emailurile contului: confirmarea adresei, parola nouă, adresa nouă, adresa veche pusă la loc.
   • linkul nu face nimic singur: filtrele de spam deschid și ele linkurile și le-ar consuma, deci se așteaptă apăsarea unui buton
   • din adresă se iau doar codul, limba și felul emailului; cheia și continuarea din link sunt ignorate, ca pagina să nu poată fi îndreptată spre alt proiect sau alt site
   • codul dispare din adresa paginii imediat ce a fost citit
   Verificarea adresei și a parolei, pauza dintre emailuri și textele erorilor sunt cele din aplicație: /app/utils.js și /app/account-mail.js.
   Pagina se activează din consola Firebase: Authentication → Templates → Customize action URL. */
(function () {
  'use strict';
  var CHEIE = 'AIzaSyCxhvk4QcFsdP9yZdJzjvQ6uAUo1Qv7rXc', ADRESA = 'https://rgdbet-rgd1495.web.app/cont/', API = 'https://identitytoolkit.googleapis.com/v1/accounts:';
  var $ = function (id) { return document.getElementById(id); }, q = new URLSearchParams(location.search);

  /* ── codul din link: dispare din adresă, dar rezistă unei reîncărcări a paginii până e folosit ── */
  var L = { cod: q.get('oobCode') || '', fel: q.get('mode') || '', limba: q.get('lang') || '' };
  function uita() { try { sessionStorage.removeItem('rg_cod'); } catch (e) {} }
  try {
    if (L.cod) sessionStorage.setItem('rg_cod', JSON.stringify(L));
    else if (!location.search) L = JSON.parse(sessionStorage.getItem('rg_cod')) || L;
  } catch (e) {}
  if (location.search) history.replaceState(null, '', location.pathname);

  /* ── limba: cea din email, apoi cea aleasă în aplicație, apoi a browserului ── */
  var LIMBI = ['ro', 'en', 'it', 'es', 'de', 'pt', 'ru', 'zh', 'fr', 'tr', 'bg', 'cs'], aleasa = ''; try { aleasa = localStorage.getItem('rgb_lang'); } catch (e) {}
  var limba = [L.limba, aleasa, navigator.language, 'en'].map(function (l) { return String(l || '').slice(0, 2).toLowerCase(); }).find(function (l) { return LIMBI.indexOf(l) >= 0; });
  /* traducerile sunt cele din aplicație (i18n-d12.js): textul românesc este cheia, {} ține locul unei valori */
  function T(text) {
    var v = [], r = (window.I18N_DATA || []).find(function (x) {
      if (x[0] === text) return true;
      if (x[0].indexOf('{}') < 0) return false;
      var m = new RegExp('^' + x[0].split('{}').map(function (p) { return p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('(.*)') + '$').exec(text);
      if (m) v = m.slice(1); return !!m;
    });
    return ((r && r[LIMBI.indexOf(limba)]) || text).replace(/\{\}/g, function () { return v.shift(); });
  }
  window.rgT = T;                                          // și pentru numărătoarea de pe buton (account-mail.js)

  /* ── cererile către Firebase; codurile de eroare iau forma celor din SDK, ca să le înțeleagă rgAuthWhy ── */
  async function cere(ce, corp) {
    var r;
    try { r = await fetch(API + ce + '?key=' + CHEIE, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Firebase-Locale': { zh: 'zh-CN', pt: 'pt-PT' }[limba] || limba }, body: JSON.stringify(corp) }); }
    catch (e) { throw { code: 'network' }; }
    var j = await r.json().catch(function () { return {}; });
    if (!r.ok) throw { code: String((j.error && j.error.message) || 'http-' + r.status).split(' ')[0].toLowerCase().replace(/_/g, '-') };
    return j;
  }

  /* ── ce arată cardul: un titlu, o explicație, cel mult un câmp și un buton ── */
  var acum = {};
  function scrie(id, t) { $(id).textContent = t || ''; $(id).hidden = !t; }
  function arata(o) {
    acum = o;
    $('card').className = 'card ' + (o.ton || ''); $('semn').setAttribute('href', '#' + (o.semn || 'plic'));
    scrie('titlu', T(o.titlu)); scrie('text', T(o.text || '')); scrie('adresa', o.adresa); scrie('stare', o.stare && T(o.stare)); scrie('eroare', '');
    $('f').hidden = !o.da; $('r-email').hidden = o.camp !== 'email'; $('r-parola').hidden = o.camp !== 'parola';
    if (o.da) { $('da').disabled = false; $('da').textContent = T(o.da); }
    if (o.adresa) $('email').value = o.adresa;              // ascuns la parola nouă: managerul de parole află cărui cont îi aparține
    $('mai-departe').hidden = !o.iesire; $('in-web').href = '/app/' + (o.iesire === 'intra' ? '#intra' : ''); $('in-app').hidden = !/Android/i.test(navigator.userAgent);
    $(o.camp || 'titlu').focus();
  }
  function eroare(e) {
    if (/oob-code|user-not-found|email-not-found/.test(e.code)) return expirat();
    scrie('eroare', T(e.text || rgAuthWhy(e)));
  }
  $('f').onsubmit = async function (ev) {
    ev.preventDefault(); if ($('da').disabled) return;
    var o = acum; $('da').disabled = true; scrie('eroare', '');
    try { await o.face(); } catch (e) { eroare(e); }
    if (acum === o) { $('da').disabled = false; if (o.pauza) pauza(); }
  };
  $('ochi').onclick = function () { var p = $('parola'), arat = p.type === 'password'; p.type = arat ? 'text' : 'password'; this.textContent = T(arat ? 'Ascunde' : 'Arată'); };

  /* ── linkul pentru o parolă nouă; răspunsul e același dacă adresa are sau nu cont ── */
  var SPAM = 'Dacă există un cont cu această adresă, linkul ajunge în câteva minute. Caută și în Spam sau Promoții.';
  function pauza() { rgMail.pauza($('da'), rgMail.ramas('parola', $('email').value), 'Trimite linkul'); }
  async function trimite() {
    var email = rgNormEmail($('email').value), gresit = rgEmailCheck(email); scrie('stare', '');
    if (gresit) throw { text: gresit };
    await rgMail.cuPauza('parola', email, function () {
      return cere('sendOobCode', { requestType: 'PASSWORD_RESET', email: email, continueUrl: ADRESA + '?gata=parola' }).catch(function (e) { if (!/not-found/.test(e.code)) throw e; });
    });
    scrie('stare', T(SPAM));
  }
  $('email').oninput = function () { $('da')._trimis = false; scrie('stare', ''); scrie('eroare', ''); pauza(); };
  function cereLink(o) { arata(Object.assign({ semn: 'lacat', titlu: 'Ai uitat parola?', text: 'Scrie adresa contului. Îți trimitem un link cu care alegi o parolă nouă.', camp: 'email', da: 'Trimite linkul', face: trimite, pauza: true }, o)); pauza(); }

  /* ── ce urmează după fiecare link ── */
  function gata(fel, email) {
    uita();
    /* sesiunile vechi se închid când se schimbă parola sau adresa; versiunea web deschide direct conectarea, cu adresa completată */
    if (fel !== 'email' && email) try { sessionStorage.setItem('rg_intra', email); } catch (e) {}
    if (fel === 'inapoi') return arata({ ton: 'bine', semn: 'bifa', titlu: 'Adresa veche este din nou a contului', text: 'Schimbă și parola: cine a schimbat adresa o știe pe cea de acum.', adresa: email, da: 'Trimite linkul', face: trimite, pauza: true });
    arata(Object.assign({ ton: 'bine', semn: 'bifa' }, {
      email: { titlu: 'Adresa este confirmată', text: 'Postările, mesajele și cererile de prietenie sunt deschise.', iesire: 'app' },
      parola: { titlu: 'Parola este schimbată', text: 'Ai ieșit din cont pe toate dispozitivele. Intră din nou cu parola nouă.', iesire: 'intra' },
      adresa: { titlu: 'Adresa nouă este confirmată', text: 'Ai ieșit din cont pe toate dispozitivele. Intră din nou cu adresa nouă și parola ta.', iesire: 'intra' }
    }[fel], { adresa: email }));
  }
  function expirat() {
    uita(); var titlu = 'Linkul nu mai este valabil';
    if (L.fel === 'resetPassword') return cereLink({ ton: 'rau', semn: 'clepsidra', titlu: titlu, text: 'A fost folosit deja sau a expirat. Scrie adresa contului și îți trimitem altul.' });
    arata({ ton: 'rau', semn: 'clepsidra', titlu: titlu, iesire: 'app', text: L.fel === 'recoverEmail' ? 'A fost folosit deja sau a expirat. Dacă nu mai poți intra în cont, scrie-ne din pagina Ajutor.'
      : 'Dacă adresa este deja confirmată, nu mai ai nimic de făcut. Altfel, cere alt link din aplicație, la Profil.' });
  }
  function aplica(fel, email) { return async function () { await cere('update', { oobCode: L.cod }); gata(fel, email); }; }
  var VEDERI = {
    VERIFY_EMAIL: function (a) { arata({ titlu: 'Confirmă adresa de email', text: 'Apasă butonul ca să confirmi că adresa este a ta.', adresa: a.email, da: 'Confirmă adresa', face: aplica('email', a.email) }); },
    VERIFY_AND_CHANGE_EMAIL: function (a) { arata({ titlu: 'Confirmă adresa nouă', text: 'Contul trece pe adresa aceasta. Cu ea intri în cont de acum înainte.', adresa: a.newEmail, da: 'Confirmă adresa', face: aplica('adresa', a.newEmail) }); },
    RECOVER_EMAIL: function (a) { arata({ semn: 'atentie', titlu: 'Pui la loc adresa veche?', text: 'Adresa contului a fost schimbată. Dacă nu ai schimbat-o tu, apasă butonul și contul revine la adresa aceasta.', adresa: a.email, da: 'Pune la loc adresa', face: aplica('inapoi', a.email) }); },
    PASSWORD_RESET: function (a) {
      arata({ semn: 'lacat', titlu: 'Alege parola nouă', text: 'Pentru contul cu adresa:', adresa: a.email, camp: 'parola', da: 'Salvează parola', face: async function () {
        var p = $('parola').value, gresit = rgPassCheck(p); if (gresit) { $('parola').focus(); throw { text: gresit }; }
        await cere('resetPassword', { oobCode: L.cod, newPassword: p }); $('parola').value = ''; gata('parola', a.email);
      } });
    }
  };

  async function porneste() {
    var fel = q.get('gata');
    if (!L.cod) return ['email', 'parola', 'adresa'].indexOf(fel) >= 0 ? gata(fel) : cereLink();      // ?gata=… : întoarcere de pe pagina standard Firebase
    try {
      var a = await cere('resetPassword', { oobCode: L.cod });                                       // doar întreabă ce face codul, nu îl folosește
      (VEDERI[a.requestType] || expirat)(a);
    } catch (e) {
      if (/oob-code|not-found/.test(e.code)) return expirat();
      arata({ ton: 'rau', semn: 'atentie', titlu: 'Nu am putut verifica linkul', text: rgAuthWhy(e), da: 'Încearcă din nou', face: porneste });
    }
  }
  document.documentElement.lang = limba; document.title = T('Contul tău rGdbet');
  document.querySelectorAll('[data-t]').forEach(function (e) { e.textContent = T(e.textContent.trim()); });
  scrie('titlu', T('Un moment…')); scrie('text', T('Verificăm linkul din email.'));
  window.rgCont = porneste();
})();
