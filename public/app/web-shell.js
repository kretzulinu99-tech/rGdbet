/* shell.js — doar pe web: înlocuiește ce face partea nativă Android.
   Contul este ACELAȘI cont Firebase (email + parolă sau Google) ca în aplicația de pe telefon. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var val = function (id) { return ($(id) || {}).value || ''; };
  var toast = function (m, t) { if (typeof showMsgToast === 'function') showMsgToast(m, t || 'success'); };

  var why = window.rgAuthWhy;                              // erorile, pe înțelesul tuturor: account-mail.js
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
      schimb = null; accountDoc(fu, { lastLogin: Date.now() });
      confirmaApoi('');
      await finish(fu);
    } catch (e) { authShowError(why(e)); }
    busy('btn-login', false);
  }

  async function register() {
    var name = val('reg-username').trim(), email = rgNormEmail(val('reg-email')), pass = val('reg-pass');
    var err = rgNameCheck(name) || rgEmailNew(email) || rgPassCheck(pass) || (pass !== val('reg-pass2') ? 'Parolele nu coincid.' : '');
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
      schimb = null; var nota = ''; try { await rgMail.confirma(); } catch (e) { nota = why(e); }
      window.__rgNewUser = name.toLowerCase();            // user-data.js: cont nou = date goale
      confirmaApoi('nou', nota);                           // aici se vede adresa: o greșeală de scriere se repară imediat
      try { await finish(fu, name); } finally { window.__rgNewUser = null; }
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

  /* ── „Ai uitat parola?” ── în cardul de conectare; răspunsul e același dacă adresa are sau nu cont și rămâne pe ecran */
  function panouUitat() {
    var p = document.createElement('form'); p.id = 'panel-forgot'; p.className = 'auth-panel'; p.noValidate = true;
    p.innerHTML = '<h2 class="auth-titlu">Ai uitat parola?</h2><p class="auth-lamurire">Scrie adresa contului. Îți trimitem un link cu care alegi o parolă nouă.</p>' +
      '<div class="auth-field"><label for="forgot-email">Email</label><div class="auth-input-wrap"><i class="fa-solid fa-envelope auth-field-icon"></i>' +
      '<input class="auth-input" id="forgot-email" type="email" placeholder="adresa@email.com" autocomplete="username" autocapitalize="none" spellcheck="false"></div></div>' +
      '<div id="forgot-msg" role="status"></div><button type="submit" class="auth-btn" id="btn-forgot">Trimite linkul</button>' +
      '<button type="button" class="auth-skip-btn">Înapoi la conectare</button>';
    p.onsubmit = function (e) { e.preventDefault(); trimiteParola(); };
    p.querySelector('input').oninput = function () { var b = $('btn-forgot'); b._trimis = false; $('forgot-msg').innerHTML = ''; rgMail.pauza(b, rgMail.ramas('parola', this.value), 'Trimite linkul'); };     // pauza e pe adresă
    p.querySelector('.auth-skip-btn').onclick = function () { $('login-user').value = val('forgot-email'); window.authSwitchTab('login'); };
    $('panel-login').after(p);
  }
  function forgot() {
    var email = rgNormEmail(val('login-user')); authHideError();
    document.querySelectorAll('.auth-panel').forEach(function (p) { p.classList.toggle('active', p.id === 'panel-forgot'); });
    $('forgot-msg').innerHTML = ''; $('forgot-email').value = email.indexOf('@') > 0 ? email : ''; $('forgot-email').focus();
  }
  async function trimiteParola() {
    var email = rgNormEmail(val('forgot-email')), err = rgEmailCheck(email), b = $('btn-forgot'), m = $('forgot-msg'); authHideError();
    if (err) return authShowError(err);
    if (b.disabled) return;
    b.disabled = true; m.innerHTML = '';
    try {
      await rgMail.parola(email);
      m.innerHTML = '<p class="auth-raspuns">Dacă există un cont cu această adresă, linkul ajunge în câteva minute. Caută și în Spam sau Promoții.</p><p class="auth-lamurire">Ai făcut contul cu Google? Nu ai parolă la noi: intră cu „Continuă cu Google”.</p>';
    } catch (e) { authShowError(why(e)); }
    rgMail.pauza(b, rgMail.ramas('parola', email), 'Trimite linkul');
  }

  /* ── confirmarea adresei, folosită de account-verify.js ── */
  /* fereastra de după înregistrare („nou”) sau amintirea de după conectare. Schimbarea contului reîncarcă pagina (user-data.js),
     deci cererea se pune înainte de finish(), trece prin sessionStorage și se deschide abia când contul este gata */
  function confirmaApoi(de, nota) { try { sessionStorage.setItem('rg_confirma', JSON.stringify([de, nota || ''])); } catch (e) {} setTimeout(confirmaAcum, 1200); }
  function confirmaAcum() {
    var c = null; try { c = JSON.parse(sessionStorage.getItem('rg_confirma')); } catch (e) {}
    if (!c || !cont() || !(window.rgIdentityOk && window.rgIdentityOk())) return;
    sessionStorage.removeItem('rg_confirma');
    if (c[0]) window.rgVerifyOpen(c[0], c[1]); else window.rgVerifyAminte();
  }
  window.addEventListener('rg-identity', function () { setTimeout(confirmaAcum, 1200); });
  var schimb = null;                                       // adresa nouă care își așteaptă confirmarea și parola tocmai scrisă, doar în memorie
  var cont = function () { var u = typeof fbAuth !== 'undefined' && fbAuth && fbAuth.currentUser; return u && !u.isAnonymous ? u : null; };
  function status(note, ok) {
    var u = cont(); if (!u) return { state: 'none', email: '', cooldown: 0 };
    var pw = u.providerData.some(function (p) { return p && p.providerId === 'password'; });
    return { state: u.emailVerified || !pw ? 'verified' : 'unverified', email: u.email || '', pending: schimb ? schimb.email : '', password: pw,
      cooldown: schimb ? rgMail.ramas('adresa', schimb.email) : rgMail.ramas('email', u.email), note: note || '', ok: ok !== false };
  }
  var push = function (n, ok) { if (window.rgAccountUpdate) window.rgAccountUpdate(JSON.stringify(status(n, ok))); };
  var schimba = function (email, parola) { return rgMail.schimba(email, parola).then(function () { schimb = { email: email, parola: parola }; }); };
  /* adresa sau parola s-au schimbat prin linkul din email: Firebase închide sesiunile vechi. Cu adresa nouă și parola abia scrisă
     intrăm singuri; altfel, ecranul de conectare spune ce s-a întâmplat */
  async function sesiuneInchisa(e) {
    var s = schimb; schimb = null; if (sesiuneInchisa.acum) return; sesiuneInchisa.acum = true;
    try {
      if (s) try { await finish((await fbAuth.signInWithEmailAndPassword(s.email, s.parola)).user); return push(''); } catch (er) {}
      var d = $('rg-verify-modal'); if (d) d.remove();
      laConectare(why(e));
    } finally { sesiuneInchisa.acum = false; }
  }
  /* ecranul de conectare, cu explicația deasupra (rămâne pe ecran, spre deosebire de mesajele de eroare) */
  function laConectare(text) {
    window.authShowScreen(); window.authSwitchTab('login');
    var c = document.querySelector('.auth-card'), v = c.querySelector('.auth-motiv'), m = document.createElement('p'); if (v) v.remove();
    m.className = 'auth-motiv'; m.textContent = text; c.prepend(m);
  }
  window.rgWebAccount = {
    getAccountStatus: function () { return JSON.stringify(status()); },
    changeEmail: schimba,
    sendAccountVerification: function () { (schimb ? schimba(schimb.email, schimb.parola) : rgMail.confirma()).then(function () { push('Linkul a plecat. Caută și în Spam.'); }, function (e) { push(why(e), false); }); },
    refreshAccountStatus: function () {
      var u = cont(); if (!u) return;
      u.reload().then(function () { if (schimb && u.email === schimb.email) schimb = null; if (u.emailVerified) return u.getIdToken(true); }).then(function () { push(''); },       // jetonul nou spune și regulilor Firestore că adresa e confirmată
        function (e) { if (/user-token-expired|invalid-user-token/.test(e.code)) return sesiuneInchisa(e); push(why(e), false); });
    }
  };

  /* ── Premium: abonamentul se cumpără doar prin Google Play; fereastra e în premium.js ── */
  window.rgStartPurchase = function () { window.premiumActivate(); };

  function install() {
    window.authLogin = login; window.authRegister = register; window.authGoogleLogin = google;
    var lu = $('login-user');
    if (lu) { lu.type = 'email'; lu.placeholder = 'adresa@email.com'; lu.autocomplete = 'email'; var lb = lu.closest('.auth-field').querySelector('label'); if (lb) lb.textContent = 'Email'; }
    if ($('btn-login') && !$('web-forgot')) {
      var f = document.createElement('button'); f.id = 'web-forgot'; f.type = 'button'; f.className = 'auth-skip-btn'; f.textContent = 'Ai uitat parola?'; f.onclick = forgot;
      $('btn-login').insertAdjacentElement('afterend', f); panouUitat();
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
  var synced = null, asteapta = 0;                                        // asteapta = bilete peste limita lunară, doar pe acest dispozitiv
  window.syncLabel = function () {
    var s = $('web-sync'); if (!s) return;
    var u = getCurrentUser(), on = window.rgIdentityOk && window.rgIdentityOk();
    s.innerHTML = ''; s.dataset.s = !u ? '' : !on || synced === false ? 'nu' : synced ? 'da' : 'acum';
    if (!u) { var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Intră în cont'; b.onclick = function () { window.authShowScreen(); }; s.appendChild(b); return; }
    s.onclick = on ? null : function () { if (!(window.rgIdentityOk && rgIdentityOk()) && getCurrentUser() && window.rgIdentityUnlock) rgIdentityUnlock({ force: true }); };
    s.textContent = !on ? 'Nesincronizat. Reconectează contul' : synced === false ? 'Sincronizarea a eșuat, reîncerc' : asteapta ? 'Limită lunară atinsă, doar aici: ' + asteapta : synced ? 'Sincronizat cu telefonul' : 'Se sincronizează…';
  };
  window.addEventListener('rg-cloud-sync', function (e) { synced = e.detail.ok; asteapta = e.detail.waiting || 0; window.syncLabel(); });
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
    var s = $('auth-screen'), fresh = location.hash === '#cont-nou', intra = location.hash === '#intra';      // „Creează cont” de pe site deschide direct înregistrarea
    if (fresh || intra) history.replaceState(null, '', location.pathname + location.search);
    if (s && fresh && !getCurrentUser()) { window.authShowScreen(); window.authSwitchTab('register'); }     // starea de pornire o pune boot.js
    if (s && intra) {                                       // venit de pe pagina de cont (web/cont) cu o parolă sau o adresă nouă: sesiunea veche nu mai e bună
      laConectare('Intră din nou în cont, cu datele noi.');
      try { $('login-user').value = sessionStorage.getItem('rg_intra') || ''; sessionStorage.removeItem('rg_intra'); } catch (e) {}
    }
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
