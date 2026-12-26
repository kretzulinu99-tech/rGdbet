/* shell.js — doar pe web: înlocuiește ce face partea nativă Android.
   Contul este ACELAȘI cont Firebase (email + parolă sau Google) ca în aplicația de pe telefon. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var val = function (id) { return ($(id) || {}).value || ''; };
  var toast = function (m, t) { if (typeof showMsgToast === 'function') showMsgToast(m, t || 'success'); };

  /* ── mesaje de eroare (aceleași ca în AuthManager.kt) ── */
  function why(e) {
    var c = (e && e.code) || '', m = String((e && e.message) || e || '');
    if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)) return 'Email sau parolă incorectă.';
    if (/email-already-in-use/.test(c)) return 'Există deja un cont cu această adresă. Intră în cont sau folosește „Ai uitat parola?”.';
    if (/account-exists-with-different/.test(c)) return 'Există deja un cont cu acest email, creat cu altă metodă de conectare.';
    if (/invalid-email/.test(c)) return 'Adresa de email nu este validă.';
    if (/user-disabled/.test(c)) return 'Acest cont a fost dezactivat. Contactează suportul.';
    if (/weak-password/.test(c)) return 'Parola este prea slabă. Folosește cel puțin 6 caractere.';
    if (/too-many-requests/.test(c)) return 'Prea multe încercări. Așteaptă câteva minute și încearcă din nou.';
    if (/popup-closed|cancelled-popup/.test(c)) return 'Conectare anulată.';
    if (/popup-blocked/.test(c)) return 'Browserul a blocat fereastra Google. Permite ferestrele pop-up și încearcă din nou.';
    if (/unauthorized-domain|operation-not-allowed/.test(c)) return 'Conectarea cu Google nu este activată pentru acest site.';
    if (/network|timeout|unavailable/.test(c) || /sdk-/.test(m)) return 'Fără conexiune la internet. Verifică rețeaua și încearcă din nou.';
    return 'A apărut o eroare (' + (c || m) + '). Încearcă din nou.';
  }
  function busy(id, on, label) { var b = $(id); if (!b) return; if (on) { b._h = b.innerHTML; b.disabled = true; b.textContent = label; } else { b.innerHTML = b._h || b.innerHTML; b.disabled = false; } }

  /* Enter în câmpul parolei ocolește butonul dezactivat, deci verificăm și aici acordul */
  function agreed(id) { var c = $(id); authHideError(); if (!c || c.checked) return true; authShowError('Bifează întâi că accepți Termenii și Politica de confidențialitate.'); return false; }

  /* ── sesiunea locală, exact cum o scrie MainActivity.syncUserToWebView ── */
  function startSession(fu, name) {
    var username = name || fu.displayName || String(fu.email || '').split('@')[0], key = username.toLowerCase();
    var users = {}; try { users = JSON.parse(localStorage.getItem('rgb_users_db') || '{}'); } catch (e) {}
    var old = users[key] || {}, prov = fu.providerData.map(function (p) { return p && p.providerId; });
    var user = Object.assign({}, old, {
      username: username, email: fu.email || '', passwordHash: 'firebase_auth',
      provider: prov.indexOf('google.com') >= 0 && prov.indexOf('password') < 0 ? 'google.com' : 'password',
      createdAt: old.createdAt || new Date(fu.metadata.creationTime || Date.now()).toISOString(),
      avatar: old.avatar || localStorage.getItem('rgd_persistent_avatar_' + key) || '👤', theme: old.theme || 'neon', language: old.language || 'ro'
    });
    users[key] = user;
    localStorage.setItem('rgb_users_db', JSON.stringify(users)); localStorage.setItem('rgd_users', JSON.stringify(users));
    sessionStorage.removeItem('rgb_user'); sessionStorage.removeItem('rgd_user');
    window.authStartSession(user);                       // comută datele pe acest cont (user-data.js) și poate reîncărca pagina
    if (typeof authUpdateTopBar === 'function') authUpdateTopBar(user);
    if (typeof render === 'function') render();
  }
  function accountDoc(fu, extra) {                        // document pentru contorul de jucători, fără date personale
    return fbDb.collection('users').doc(fu.uid).set(Object.assign({ uid: fu.uid, displayName: fu.displayName || '' }, extra), { merge: true })
      .catch(function (e) { console.warn('[web] cont:', e.code); });
  }
  /* Firestore așteaptă la nesfârșit când nu e rețea: după 25 s spunem utilizatorului ce se întâmplă */
  function limit(p) { return Promise.race([p, new Promise(function (_, no) { setTimeout(function () { no({ code: 'timeout' }); }, 25000); })]); }
  /* identitatea (numele revendicat) trebuie să fie gata înainte de sincronizare */
  async function finish(fu, name) {
    var claimed = await limit(fbDb.collection('uids').doc(fu.uid).get());
    if (claimed.exists && window.rgSafeUser(name || fu.displayName || '').toLowerCase() !== claimed.data().name) name = claimed.data().display;
    startSession(fu, name);
    if (window.rgIdentityRestore) { await window.rgIdentityRestore(); }
    if (window.rgIdentityOk && !window.rgIdentityOk() && window.rgIdentityState() === 'conflict') toast(window.rgIdentityMsg(), 'error');
  }

  async function login() {
    var email = rgNormEmail(val('login-user')), pass = val('login-pass');
    if (!email) return authShowError('Introdu adresa de email.');
    if (email.indexOf('@') < 0) return authShowError('Folosește adresa de email a contului, nu numele de utilizator.');
    if (!pass) return authShowError('Introdu parola.');
    if (!agreed('login-tc')) return;
    busy('btn-login', true, 'Se conectează…');
    try {
      await fbLoadSDK();
      var fu = (await fbAuth.signInWithEmailAndPassword(email, pass)).user;
      accountDoc(fu, { lastLogin: Date.now() });
      await finish(fu);
    } catch (e) { authShowError(why(e)); }
    busy('btn-login', false);
  }

  async function register() {
    var name = val('reg-username').trim(), email = rgNormEmail(val('reg-email')), pass = val('reg-pass');
    var err = rgNameCheck(name) || rgEmailCheck(email) || (pass.length < 6 ? 'Parola trebuie să aibă minim 6 caractere.' : '') || (pass !== val('reg-pass2') ? 'Parolele nu coincid.' : '');
    if (err) return authShowError(err);
    if (!agreed('reg-tc')) return;
    var sug = rgEmailSuggest(email);
    if (sug && window._rgEmailAccepted !== email) { window._rgEmailAccepted = email; return authShowError('Ai vrut ' + sug + ' ? Corectează adresa sau apasă din nou ca s-o păstrezi.'); }
    var cloud = window.rgSafeUser(name), lower = cloud.toLowerCase(), fu = null;
    if (cloud.length < 3) return authShowError('Numele trebuie să aibă cel puțin 3 litere sau cifre.');
    busy('btn-register', true, 'Se creează contul…');
    try {
      await fbLoadSDK();
      fu = (await fbAuth.createUserWithEmailAndPassword(email, pass)).user;
      await fu.updateProfile({ displayName: name });
      try {                                               // numele devine al acestui cont, atomic
        var b = fbDb.batch(), now = Date.now();
        b.set(fbDb.collection('usernames').doc(lower), { uid: fu.uid, username: cloud, createdAt: now });
        b.set(fbDb.collection('uids').doc(fu.uid), { name: lower, display: cloud, createdAt: now });
        await limit(b.commit());
      } catch (e) {
        if (e.code !== 'permission-denied') throw e;
        /* Refuzul poate însemna și că numele e deja al ACESTUI cont (răspuns pierdut pe drum, conectare din alt loc).
           Contul se șterge doar dacă numele aparține sigur altcuiva. */
        var owner = await limit(fbDb.collection('usernames').doc(lower).get());
        if (!owner.exists) throw e;
        if (owner.data().uid !== fu.uid) {
        await fu.delete(); fu = null;
        authShowError('Numele „' + name + '” este deja folosit. Alege alt nume.'); busy('btn-register', false); return;
        }
      }
      accountDoc(fu, { createdAt: Date.now() });
      var sent = true; try { await fu.sendEmailVerification(); sentAt = Date.now(); } catch (e) { sent = false; }
      window.__rgNewUser = name.toLowerCase();            // user-data.js: cont nou = date goale
      try { await finish(fu, name); } finally { window.__rgNewUser = null; }
      toast(sent ? 'Cont creat. Ți-am trimis un email de confirmare.' : 'Cont creat. Emailul de confirmare îl poți cere din Profil.');
    } catch (e) { authShowError(why(e)); }
    busy('btn-register', false);
  }

  /* numele din contul Google poate fi deja al altcuiva: atunci primește un număr la sfârșit */
  async function numeLiber(nm) {
    for (var i = 0; i < 6; i++) {
      var n = i ? nm.slice(0, 27) + (100 + Math.floor(Math.random() * 99900)) : nm;
      if (!(await limit(fbDb.collection('usernames').doc(n.toLowerCase()).get())).exists) return n;
    }
    throw { code: 'unavailable' };
  }
  /* Google acceptă conectarea doar de pe adresele autorizate în Firebase; de pe copia de pe GitHub trimitem la adresa principală */
  function peAdresaPrincipala() {
    var u = 'https://' + FIREBASE_CONFIG.projectId + '.web.app/app/' + location.search;
    if (location.hostname === FIREBASE_CONFIG.projectId + '.web.app') return authShowError(why({ code: 'auth/unauthorized-domain' }));
    rgDialog({ titlu: 'Continuă pe adresa principală', text: 'Conectarea cu Google funcționează pe ' + FIREBASE_CONFIG.projectId + '.web.app. Te ducem acolo, apoi apasă din nou „Continuă cu Google”.\nBiletele adăugate aici fără cont rămân doar pe această adresă.', da: 'Continuă' })
      .then(function (v) { if (v) location.href = u; });
  }

  async function google() {
    var reg = $('panel-register'); if (!agreed(reg && reg.classList.contains('active') ? 'reg-tc' : 'login-tc')) return;
    try {
      await fbLoadSDK();
      var fu = (await fbAuth.signInWithPopup(new firebase.auth.GoogleAuthProvider())).user;
      accountDoc(fu, { provider: 'google.com', lastLogin: Date.now() });
      var claimed = await limit(fbDb.collection('uids').doc(fu.uid).get());
      if (!claimed.exists) {
        var nm = window.rgSafeUser(fu.displayName || ''); if (nm.length < 3) nm = window.rgSafeUser(String(fu.email).split('@')[0]);
        if (nm.length < 3) nm = 'jucator';
        nm = await numeLiber(nm);
        var b = fbDb.batch(), now = Date.now();
        b.set(fbDb.collection('usernames').doc(nm.toLowerCase()), { uid: fu.uid, username: nm, createdAt: now });
        b.set(fbDb.collection('uids').doc(fu.uid), { name: nm.toLowerCase(), display: nm, createdAt: now });
        try { await limit(b.commit()); } catch (e) { console.warn('[web] nume Google:', e.code); }
      }
      await finish(fu);
    } catch (e) {
      if (e && e.code === 'auth/unauthorized-domain') return peAdresaPrincipala();
      console.warn('[web] Google:', (e && e.code) || e); authShowError(why(e));
    }
  }

  async function forgot() {
    var email = rgNormEmail(val('login-user'));
    if (email.indexOf('@') < 0) return authShowError('Scrie întâi adresa de email în câmpul de sus.');
    try { await fbLoadSDK(); await fbAuth.sendPasswordResetEmail(email); toast('Dacă există un cont cu această adresă, vei primi un email de resetare.'); }
    catch (e) { if (/user-not-found/.test(e.code)) toast('Dacă există un cont cu această adresă, vei primi un email de resetare.'); else authShowError(why(e)); }
  }

  /* ── confirmarea emailului, folosită de account-verify.js ── */
  var sentAt = 0;
  function status(note, ok) {
    var u = typeof fbAuth !== 'undefined' && fbAuth && fbAuth.currentUser;
    if (!u || u.isAnonymous) return { state: 'none', email: '', cooldown: 0 };
    var pw = u.providerData.some(function (p) { return p && p.providerId === 'password'; });
    return { state: u.emailVerified || !pw ? 'verified' : 'unverified', email: u.email || '', cooldown: Math.max(0, Math.ceil((sentAt + 60000 - Date.now()) / 1000)), note: note || '', ok: ok !== false };
  }
  var push = function (n, ok) { if (window.rgAccountUpdate) window.rgAccountUpdate(JSON.stringify(status(n, ok))); };
  window.rgWebAccount = {
    getAccountStatus: function () { return JSON.stringify(status()); },
    sendAccountVerification: function () { fbAuth.currentUser.sendEmailVerification().then(function () { sentAt = Date.now(); push('Email trimis. Verifică și Spam.'); }, function (e) { push(why(e), false); }); },
    refreshAccountStatus: function () { fbAuth.currentUser.reload().then(function () { push(status().state === 'verified' ? '' : 'Adresa nu este încă confirmată.', false); }, function (e) { push(why(e), false); }); }
  };

  /* ── Premium: abonamentul se cumpără doar prin Google Play; fereastra e în premium.js ── */
  window.rgStartPurchase = function () { window.premiumActivate(); };

  function install() {
    window.authLogin = login; window.authRegister = register; window.authGoogleLogin = google;
    var lu = $('login-user');
    if (lu) { lu.type = 'email'; lu.placeholder = 'adresa@email.com'; lu.autocomplete = 'email'; var lb = lu.closest('.auth-field').querySelector('label'); if (lb) lb.textContent = 'Email'; }
    if ($('btn-login') && !$('web-forgot')) {
      var f = document.createElement('button'); f.id = 'web-forgot'; f.type = 'button'; f.className = 'auth-skip-btn'; f.textContent = 'Ai uitat parola?'; f.onclick = forgot;
      $('btn-login').insertAdjacentElement('afterend', f);
    }
    var as = $('auth-screen');
    if (as && !as.querySelector('.web-back')) { var bk = document.createElement('a'); bk.className = 'web-back'; bk.href = '../'; bk.innerHTML = '<i class="fa-solid fa-arrow-left" aria-hidden="true"></i>Înapoi la site'; as.prepend(bk); }
    /* navigare: Mesaje și Profil au loc în meniul lateral pe ecrane late */
    var nav = $('bottomNav');
    if (nav && !nav.querySelector('.web-logo')) {
      var logo = document.createElement('a'); logo.className = 'web-logo web-only'; logo.href = '../'; logo.title = 'Pagina de prezentare';
      logo.innerHTML = '<i class="fa-solid fa-crown"></i><span><b>rGd</b>bet</span>'; nav.prepend(logo);
      [['messages', 'fa-comment-dots', 'Mesaje'], ['profile', 'fa-user', 'Profil']].forEach(function (x) {
        var b = document.createElement('button'); b.className = 'nav-btn web-only'; b.dataset.page = x[0];
        b.innerHTML = '<div class="nav-icon-wrap"><i class="fa-solid ' + x[1] + '"></i><div class="nav-active-dot"></div></div><span class="nav-label-text">' + x[2] + '</span>';
        b.onclick = function () { if (!getCurrentUser()) { rgIntentie.pune({ pagina: x[0], y: 0 }); return window.authShowScreen(); } navigateTo(x[0], b); }; nav.appendChild(b);
      });
      var ins = document.createElement('button'); ins.id = 'web-install'; ins.type = 'button'; ins.className = 'web-only'; ins.hidden = true; ins.textContent = 'Instalează pe calculator';
      ins.onclick = function () { var p = installer; installer = null; ins.hidden = true; if (p) p.prompt(); }; nav.appendChild(ins);
      var s = document.createElement('div'); s.id = 'web-sync'; s.className = 'web-only'; s.setAttribute('role', 'status'); nav.appendChild(s);
    }
    if (window.rgActiv) rgActiv();
    if (window.syncLabel) window.syncLabel();
    if ($('web-install')) $('web-install').hidden = !installer;
  }
  /* Chrome și Edge pot pune aplicația pe desktop. Butonul e doar în meniul de calculator: pe telefon e nevoie de aplicația Android */
  var installer = null;
  window.addEventListener('beforeinstallprompt', function (e) { if (innerWidth < 1000) return; e.preventDefault(); installer = e; if ($('web-install')) $('web-install').hidden = false; });
  var synced = null;
  window.syncLabel = function () {
    var s = $('web-sync'); if (!s) return;
    var u = getCurrentUser(), on = window.rgIdentityOk && window.rgIdentityOk();
    s.innerHTML = ''; s.dataset.s = !u ? '' : !on || synced === false ? 'nu' : synced ? 'da' : 'acum';
    if (!u) { var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Intră în cont'; b.onclick = function () { window.authShowScreen(); }; s.appendChild(b); return; }
    s.textContent = !on ? 'Nesincronizat' : synced === false ? 'Sincronizarea a eșuat, reîncerc' : synced ? 'Sincronizat cu telefonul' : 'Se sincronizează…';
  };
  window.addEventListener('rg-cloud-sync', function (e) { synced = e.detail.ok; window.syncLabel(); });
  window.addEventListener('rg-identity', window.syncLabel);

  /* s-a publicat o versiune nouă cât timp aplicația e deschisă: anunțăm, nu reîncărcăm peste ce se scrie */
  if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', function () {
    if ($('web-nou')) return;
    var n = document.createElement('div'); n.id = 'web-nou'; n.setAttribute('role', 'status');
    n.innerHTML = '<span>Aplicația are o versiune nouă.</span><button type="button">Reîncarcă</button>';
    n.querySelector('button').onclick = function () { location.reload(); }; document.body.appendChild(n);
  });

  /* install rulează ultimul: identity.js și user-data.js își pun învelișurile la „load” */
  install();
  window.addEventListener('load', function () { setTimeout(install, 0); setTimeout(install, 1700); });
  window.addEventListener('load', function () {
    var s = $('auth-screen'), fresh = location.hash === '#cont-nou';      // „Creează cont” de pe site deschide direct înregistrarea
    if (fresh) history.replaceState(null, '', location.pathname + location.search);
    if (s && fresh && !getCurrentUser()) { window.authShowScreen(); window.authSwitchTab('register'); }     // starea de pornire o pune boot.js
    if (window.fbLoadSDK) window.fbLoadSDK().catch(function () {});
  });
  /* taste rapide: 1–7 schimbă pagina, când nu se scrie într-un câmp */
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.altKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (document.documentElement.dataset.stare === 'login' || document.querySelector('dialog[open],.modal-overlay.active,.modal-overlay.show')) return;
    var p = { 1: 'home', 2: 'addbet', 3: 'lab', 4: 'match', 5: 'social', 6: 'messages', 7: 'profile' }[e.key];     // în ordinea din meniu
    if (p && (getCurrentUser() || e.key < 6)) navigateTo(p, null);
  });
})();
