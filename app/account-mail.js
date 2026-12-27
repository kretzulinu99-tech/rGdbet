/* account-mail.js — emailurile contului: confirmarea adresei, parola nouă, adresa nouă. Același cod în aplicație, pe site și pe pagina de cont.
   • emailul este în limba aplicației, iar linkul din el se întoarce la pagina de cont a site-ului (web/cont)
   • între două emailuri la aceeași adresă trece un minut, și după reîncărcarea paginii: planul gratuit Firebase are un număr limitat pe zi
   • la „Ai uitat parola?” răspunsul e același dacă adresa are sau nu cont: altfel oricine ar putea afla cine este înscris */
(function () {
  'use strict';
  var PAUZA = 60000;
  function cod(e) { return String((e && (e.code || e.message)) || e || ''); }

  function cheie(fel, email) { return 'rg_mail_' + fel + '_' + hashStr(rgNormEmail(email)); }      // fără adresa în clar
  function ramas(fel, email) {
    var t = 0; try { t = Number(localStorage.getItem(cheie(fel, email))) || 0; } catch (e) {}
    var ms = t + PAUZA - Date.now(); return ms > 0 && ms <= PAUZA ? Math.ceil(ms / 1000) : 0;
  }
  function noteaza(fel, email) { try { localStorage.setItem(cheie(fel, email), String(Date.now())); } catch (e) {} }

  async function cuPauza(fel, email, f) {
    var s = ramas(fel, email); if (s) throw { code: 'pauza', s: s };
    try { await f(); } catch (e) { if (/too-many/.test(cod(e))) noteaza(fel, email); throw e; }
    noteaza(fel, email);
  }
  function trimite(fel, email, f) {
    return cuPauza(fel, email, async function () {
      await fbLoadSDK();
      var l = window.I18N ? I18N.lang() : 'ro'; fbAuth.languageCode = { zh: 'zh-CN', pt: 'pt-PT' }[l] || l;
      try { await f({ url: 'https://' + FIREBASE_CONFIG.projectId + '.web.app/cont/?gata=' + fel }); }
      catch (e) { if (!/continue-uri|unauthorized-domain/.test(cod(e))) throw e; await f(); }       // mai bine fără drum de întoarcere decât deloc
    });
  }

  window.rgMail = {
    /* secunde până la următorul email de același fel la aceeași adresă; fel = email | parola | adresa */
    ramas: ramas, cuPauza: cuPauza,
    confirma: function () { var u = fbAuth.currentUser; return trimite('email', u.email, function (s) { return u.sendEmailVerification(s); }); },
    parola: function (email) {
      email = rgNormEmail(email);
      return trimite('parola', email, function (s) { return fbAuth.sendPasswordResetEmail(email, s).catch(function (e) { if (!/user-not-found/.test(cod(e))) throw e; }); });
    },
    /* adresa contului se schimbă abia după ce linkul de la adresa nouă este apăsat; dacă adresa are deja alt cont, Firebase nu trimite și nu spune */
    schimba: async function (email, parola) {
      var u = fbAuth.currentUser; email = rgNormEmail(email);
      try { await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, parola)); }
      catch (e) { if (/wrong-password|invalid-credential|invalid-login/.test(cod(e))) throw { code: 'parola-gresita' }; throw e; }
      await trimite('adresa', email, function (s) { return u.verifyBeforeUpdateEmail(email, s); });
    },
    /* butonul de trimitere: numără secundele până la următorul email, apoi se poate apăsa din nou */
    pauza: function (b, secunde, text) {
      var sfarsit = Date.now() + secunde * 1000, ultim = -1;
      clearInterval(b._pauza); if (secunde > 0) b._trimis = true;
      var bate = function () {
        var r = Math.max(0, Math.ceil((sfarsit - Date.now()) / 1000));
        if (!r || !b.isConnected) clearInterval(b._pauza);
        if (r === ultim) return; ultim = r;
        b.disabled = r > 0; b.textContent = (window.rgT || String)(r ? 'Trimite din nou în ' + r + ' s' : b._trimis ? 'Trimite din nou' : text);      // rgT: traducerea paginii de cont; în aplicație traduce i18n.js
      };
      b._pauza = setInterval(bate, 500); bate();
    }
  };

  /* erorile Firebase, pe înțelesul tuturor (aceleași ca în AuthManager.kt) */
  window.rgAuthWhy = function (e) {
    var c = cod(e);
    if (c === 'pauza') return 'Linkul tocmai a plecat. Poți cere altul peste ' + e.s + ' secunde.';
    if (c === 'parola-gresita') return 'Parola nu este corectă.';
    if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)) return 'Email sau parolă incorectă.';
    if (/email-already-in-use|email-exists/.test(c)) return 'Există deja un cont cu această adresă. Intră în cont sau folosește „Ai uitat parola?”.';
    if (/account-exists-with-different/.test(c)) return 'Există deja un cont cu acest email, creat cu altă metodă de conectare.';
    if (/invalid-email/.test(c)) return 'Adresa de email nu este validă.';
    if (/user-disabled/.test(c)) return 'Acest cont a fost dezactivat. Contactează suportul.';
    if (/weak-password|not-meet/.test(c)) return 'Parola este prea slabă. Folosește cel puțin 6 caractere.';
    if (/too-many/.test(c)) return 'Prea multe încercări. Așteaptă câteva minute și încearcă din nou.';
    if (/user-token-expired|invalid-user-token/.test(c)) return 'Adresa sau parola contului s-a schimbat. Intră din nou în cont.';
    if (/popup-closed|cancelled-popup/.test(c)) return 'Conectare anulată.';
    if (/popup-blocked/.test(c)) return 'Browserul a blocat fereastra Google. Permite ferestrele pop-up și încearcă din nou.';
    if (/unauthorized-domain|operation-not-allowed/.test(c)) return 'Conectarea cu Google nu este activată pentru acest site.';
    if (/network|timeout|unavailable|offline|sdk-/.test(c)) return 'Fără conexiune la internet. Verifică rețeaua și încearcă din nou.';
    return 'A apărut o eroare (' + c + '). Încearcă din nou.';
  };
})();
