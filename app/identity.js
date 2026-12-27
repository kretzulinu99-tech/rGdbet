/* ═══════════════════════════════════════════════════════════════════
   identity.js — IDENTITATE PE SERVER pentru funcțiile sociale (v1)

   Problema: conturile aplicației sunt locale (rgb_users_db), deci serverul nu putea ști
   cine este „Alice". Soluția:
     • contul din aplicație este contul Firebase (email + parolă sau Google). Versiunile vechi creau conturi cu adresă inventată
       (<nume>@id.rgdbet.app); ele încă funcționează, dar nu se mai creează: o astfel de adresă nu poate primi un link de parolă nouă
     • numele de utilizator se REVENDICĂ o singură dată, în Firestore:
         usernames/{nume}  = { uid, username }        (primul venit, imuabil)
         uids/{uid}        = { name, display }        (un cont = un nume)
     • regulile Firestore compară numele din documente (from, author, users/{nume}…) cu
       numele revendicat de request.auth.uid  →  nimeni nu mai poate scrie „în numele" altcuiva.
   Conturi create de versiunea veche (email real) sunt migrate automat la prima autentificare.
   API: rgIdentityLogin(user, pass) · rgIdentityState() · rgIdentityOk() · rgIdentityPreflight()
        rgIdentityChangePassword(old, new) · rgIdentityMsg()
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var DOMAIN = 'id.rgdbet.app', SINTETIC = /@id\.rgdbet\.app$/;
  var S = { state: 'none', name: null, display: null, uid: null, err: '' };
  /* state: none (fără cont cloud activ) | busy | ok | conflict (nume ocupat / parolă cloud diferită) | offline */
  var chain = Promise.resolve();

  function safe(s) { return typeof window.rgSafeUser === 'function' ? window.rgSafeUser(s) : String(s || '').replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 32); }
  function hash32(s, seed) { var h = seed >>> 0; for (var i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 2654435761) >>> 0; h ^= h >>> 15; } return ('00000000' + h.toString(16)).slice(-8); }
  /* email sintetic determinist; '.' și '_' sunt codate ca să nu apară puncte consecutive/la margine */
  function synthEmail(lower) {
    var enc = lower.replace(/_/g, '__').replace(/\./g, '_p');
    var local = enc.length <= 56 ? 'u-' + enc : 'h-' + hash32(lower, 1) + hash32(lower, 7) + hash32(lower, 13) + '-' + enc.slice(0, 16);
    return local + '@' + DOMAIN;
  }
  function set(patch) { for (var k in patch) S[k] = patch[k]; try { window.dispatchEvent(new CustomEvent('rg-identity', { detail: S })); } catch (e) {} paint(); }
  function paint() { try { if (typeof msgPaintCloud === 'function') msgPaintCloud(); if (typeof window.updateMsgBadge === 'function') window.updateMsgBadge(); } catch (e) {} }
  function localUser() { try { return typeof getCurrentUser === 'function' ? getCurrentUser() : null; } catch (e) { return null; } }
  /* înregistrarea locală a unui utilizator (cheia poate conține spații, ex. „calin alexandru”) */
  function localRec(username) {
    try {
      var db = JSON.parse(localStorage.getItem('rgb_users_db') || '{}'), k = String(username || '').toLowerCase();
      var r = db[k] || null;
      if (!r) { var s = safe(username).toLowerCase(); Object.keys(db).forEach(function (x) { if (!r && safe(x).toLowerCase() === s) r = db[x]; }); }
      if (!r) { var lu = localUser(); if (lu && safe(lu.username).toLowerCase() === safe(username).toLowerCase()) r = lu; }
      return r;
    } catch (e) { return null; }
  }
  function localEmailFor(username) { var r = localRec(username); return r && r.email ? String(r.email).trim().toLowerCase() : ''; }
  /* cont creat prin autentificarea NATIVĂ (Firebase email+parolă): fără parolă locală; identitatea = contul Firebase real */
  function isNative(username) { var r = localRec(username); return !!r && r.passwordHash === 'firebase_auth' && !!r.email; }
  function toast(m, t) { try { if (typeof showMsgToast === 'function') showMsgToast(m, t || 'error'); else console.warn('[Identity]', m); } catch (e) {} }
  function code(e) { return (e && (e.code || e.message)) || 'unknown'; }

  async function sdk() {
    if ((typeof fbAuth === 'undefined' || !fbAuth || typeof fbDb === 'undefined' || !fbDb) && typeof fbLoadSDK === 'function') await fbLoadSDK();
    if (typeof fbAuth === 'undefined' || !fbAuth || typeof fbDb === 'undefined' || !fbDb) throw new Error('offline');
  }
  function waitAuthReady() {
    return new Promise(function (res) { var un = fbAuth.onAuthStateChanged(function () { un(); res(); }); setTimeout(res, 4000); });
  }
  async function readClaimOf(uid) { var d = await fbDb.collection('uids').doc(uid).get(); return d.exists ? d.data() : null; }

  /* Revendică numele pentru contul curent (batch atomic: usernames + uids). */
  async function claim(user, name, lower) {
    var existing = await readClaimOf(user.uid);
    if (existing) {
      if (existing.name === lower) return { ok: true, display: existing.display || name };
      return { ok: false, why: 'uid-has-other-name' };
    }
    try {
      var b = fbDb.batch(), now = Date.now();
      b.set(fbDb.collection('usernames').doc(lower), { uid: user.uid, username: name, createdAt: now });
      b.set(fbDb.collection('uids').doc(user.uid), { name: lower, display: name, createdAt: now });
      await b.commit();
      return { ok: true, display: name };
    } catch (e) {
      if (code(e) === 'permission-denied') return { ok: false, why: 'name-taken' };
      throw e;
    }
  }

  /* Contul Firebase are deja un nume (ales pe site sau pe alt telefon): dispozitivul îl preia, nu invers.
     Doar când emailul arată că e același cont; altfel ar amesteca datele a doi oameni. */
  function adopt(user, username, display) {
    var le = localEmailFor(username), ue = String((user && user.email) || '').toLowerCase();
    if (!display || !le || le !== ue || !window.rgRenameSession) return false;
    if (!window.rgRenameSession(username, display)) return false;
    try { localStorage.setItem('rgd_cloud_name', JSON.stringify({ email: ue, display: display })); } catch (e) {}   // citit de MainActivity.syncUserToWebView
    set({ state: 'ok', name: safe(display).toLowerCase(), display: display, uid: user.uid, err: '' });
    try { var u = localUser(); if (typeof authUpdateTopBar === 'function') authUpdateTopBar(u); if (typeof render === 'function') render(); if (document.body.getAttribute('data-page') === 'profile' && typeof buildProfilePage === 'function') buildProfilePage(true); } catch (e) {}
    return true;
  }
  async function claimedName(user) { var c = await readClaimOf(user.uid); return c ? (c.display || c.name) : ''; }

  async function doLogin(username, pass) {
    var name = safe(username), lower = name.toLowerCase();
    if (!name || name.length < 3 || !pass) { set({ state: 'none', err: 'missing' }); return false; }
    set({ state: 'busy', err: '' });
    try {
      await sdk(); await waitAuthReady();
      var cur = fbAuth.currentUser;
      /* sesiune deja corectă? */
      if (cur && !cur.isAnonymous) {
        var c0 = await readClaimOf(cur.uid);
        /* adresa contului s-a schimbat între timp: sesiunea veche nu mai poate fi reînnoită, deci intrăm din nou cu cea nouă */
        var alta = isNative(username) && !SINTETIC.test(cur.email) && String(cur.email).toLowerCase() !== localEmailFor(username);
        if (c0 && c0.name === lower && !alta) { set({ state: 'ok', name: lower, display: c0.display || name, uid: cur.uid, err: '' }); return true; }
        await fbAuth.signOut();
      }
      var email = synthEmail(lower), cred = null;
      var NF = ['auth/user-not-found', 'auth/invalid-credential', 'auth/invalid-login-credentials', 'auth/wrong-password'];
      if (isNative(username)) {
        /* contul nativ există deja în Firebase (același proiect): ne autentificăm cu emailul real și parola lui.
           NU creăm niciodată un cont sintetic aici (o parolă greșită ar bloca numele). */
        try { cred = await fbAuth.signInWithEmailAndPassword(localEmailFor(username), pass); }
        catch (en) { if (NF.indexOf(code(en)) >= 0) { set({ state: 'conflict', err: 'native-password' }); return false; } throw en; }
        var nu = cred.user || fbAuth.currentUser;
        var rn = await claim(nu, name, lower);
        if (!rn.ok && rn.why === 'uid-has-other-name' && adopt(nu, username, await claimedName(nu))) return true;
        if (!rn.ok) { try { await fbAuth.signOut(); } catch (e5) {} set({ state: 'conflict', err: rn.why }); return false; }
        set({ state: 'ok', name: lower, display: rn.display, uid: nu.uid, err: '' });
        return true;
      }
      try { cred = await fbAuth.signInWithEmailAndPassword(email, pass); }
      catch (e) {
        if (NF.indexOf(code(e)) < 0) throw e;
        /* migrare: contul „umbră" vechi folosea emailul real */
        var legacy = localEmailFor(username);
        if (legacy) { try { cred = await fbAuth.signInWithEmailAndPassword(legacy, pass); } catch (e2) { if (NF.indexOf(code(e2)) < 0) throw e2; } }
        if (!cred) { set({ state: 'conflict', err: 'local' }); return false; }
      }
      var user = cred.user || fbAuth.currentUser;
      var r = await claim(user, name, lower);
      if (!r.ok) { try { await fbAuth.signOut(); } catch (e4) {} set({ state: 'conflict', err: r.why }); return false; }
      set({ state: 'ok', name: lower, display: r.display, uid: user.uid, err: '' });
      return true;
    } catch (e) {
      var c = code(e);
      console.warn('[Identity] login:', c);
      set({ state: (c === 'offline' || /network|timeout|unavailable/i.test(c)) ? 'offline' : 'none', err: c });
      return false;
    }
  }
  /* Cont Google (fără parolă): tokenul Google primit de la autentificarea nativă → același cont Firebase (același uid) în pagină */
  async function doLoginGoogle(username, idToken, accessToken) {
    var name = safe(username);
    if (name.length < 3) { var em = localEmailFor(username); name = safe(em.split('@')[0]); }
    var lower = name.toLowerCase();
    if (name.length < 3) { set({ state: 'none', err: 'missing' }); return false; }
    set({ state: 'busy', err: '' });
    try {
      await sdk(); await waitAuthReady();
      var cur = fbAuth.currentUser;
      if (cur && !cur.isAnonymous) {
        var c0 = await readClaimOf(cur.uid);
        if (c0 && c0.name === lower) { set({ state: 'ok', name: lower, display: c0.display || name, uid: cur.uid, err: '' }); return true; }
        await fbAuth.signOut();
      }
      var res = await fbAuth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(idToken || null, accessToken || null));
      var u = res.user || fbAuth.currentUser;
      var r = await claim(u, name, lower);
      if (!r.ok && r.why === 'uid-has-other-name' && adopt(u, username, await claimedName(u))) return true;
      /* numele din contul Google e al altcuiva: primește un număr la sfârșit, ca pe site */
      for (var i = 0; !r.ok && r.why === 'name-taken' && i < 5; i++) {
        var alt = name.slice(0, 27) + (100 + Math.floor(Math.random() * 99900));
        r = await claim(u, alt, alt.toLowerCase());
        if (r.ok && adopt(u, username, alt)) return true;
      }
      if (!r.ok) { try { await fbAuth.signOut(); } catch (e) {} set({ state: 'conflict', err: r.why }); return false; }
      set({ state: 'ok', name: lower, display: r.display, uid: u.uid, err: '' });
      return true;
    } catch (e) {
      var c = code(e); console.warn('[Identity] google:', c);
      set({ state: (c === 'offline' || /network|timeout|unavailable/i.test(c)) ? 'offline' : 'none', err: c });
      return false;
    }
  }
  /* fără internet la pornire sau la conectare: aceeași cerere se reia singură când revine (datele stau doar în memorie) */
  var redo = null, redoT = 0;
  function keep(p, again) {
    return p.then(function (r) { clearTimeout(redoT); if (S.state === 'offline') { redo = again; redoT = setTimeout(retry, 30000); } else redo = null; return r; });
  }
  function retry() { if (!redo || S.state !== 'offline') return; if (navigator.onLine === false || document.hidden) return; var f = redo; redo = null; clearTimeout(redoT); f(); }
  window.addEventListener('online', function () { setTimeout(retry, 1000); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(retry, 500); });

  function loginGoogle(username, idToken, accessToken) { var p = keep(chain.then(function () { return doLoginGoogle(username, idToken, accessToken); }), function () { return loginGoogle(username, idToken, accessToken); }); chain = p.catch(function () {}); return p; }

  function login(username, pass) { var p = keep(chain.then(function () { return doLogin(username, pass); }), function () { return login(username, pass); }); chain = p.catch(function () {}); return p; }

  /* Restaurare sesiune (fără parolă): contul Firebase persistă; verificăm că aparține utilizatorului local. */
  function restore() { var p = keep(chain.then(doRestore), restore); chain = p.catch(function () {}); return p; }
  async function doRestore() {
    if (S.state === 'ok' && window.rgIdentityOk && window.rgIdentityOk()) return;
    var lu = localUser();
    try {
      await sdk(); await waitAuthReady();
      var cur = fbAuth.currentUser;
      if (!lu || !lu.username) { if (cur && !cur.isAnonymous) { try { await fbAuth.signOut(); } catch (e) {} } set({ state: 'none', name: null, display: null, uid: null, err: '' }); return; }
      if (!cur || cur.isAnonymous) { set({ state: 'none', err: 'no-session' }); return; }
      var c = await readClaimOf(cur.uid), lower = safe(lu.username).toLowerCase();
      if (c && c.name === lower) { set({ state: 'ok', name: lower, display: c.display || lu.username, uid: cur.uid, err: '' }); return; }
      /* sesiune creată de versiunea veche (cont „umbră" cu emailul real al acestui utilizator) → migrare automată */
      var le = localEmailFor(lu.username);
      if (!c && le && cur.email && String(cur.email).toLowerCase() === le) {
        var r = await claim(cur, safe(lu.username), lower);
        if (r.ok) { set({ state: 'ok', name: lower, display: r.display, uid: cur.uid, err: '' }); return; }
        set({ state: 'conflict', err: r.why }); return;
      }
      if (c && adopt(cur, lu.username, c.display || c.name)) return;
      try { await fbAuth.signOut(); } catch (e) {}
      set({ state: 'none', err: 'other-account' });
    } catch (e) { set({ state: 'offline', err: code(e) }); }
  }

  /* Poate numele să fie folosit (la înregistrare)? 'free' | 'mine' | 'taken' | 'offline' */
  async function preflight(username, pass) {
    var name = safe(username), lower = name.toLowerCase();
    try {
      await sdk(); await waitAuthReady();
      var d = await fbDb.collection('usernames').doc(lower).get();
      if (!d.exists) return 'free';
      if (await login(name, pass)) return 'mine';
      return 'taken';
    } catch (e) { return 'offline'; }
  }

  /* Schimbare parolă în cloud (înainte de cea locală, ca să nu se desincronizeze). */
  async function changePassword(oldPass, newPass) {
    var lu = localUser(); if (!lu) return { ok: false, why: 'no-user' };
    if (!(await login(lu.username, oldPass))) { return S.state === 'offline' ? { ok: false, why: 'offline' } : { ok: true, skipped: true }; }
    try {
      var u = fbAuth.currentUser;
      await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, oldPass));
      await u.updatePassword(newPass);
      return { ok: true };
    } catch (e) { return { ok: false, why: code(e) }; }
  }

  async function logout() { redo = null; clearTimeout(redoT); try { if (typeof fbAuth !== 'undefined' && fbAuth && fbAuth.currentUser && !fbAuth.currentUser.isAnonymous) await fbAuth.signOut(); } catch (e) {} set({ state: 'none', name: null, display: null, uid: null, err: '' }); }

  /* Mesaj prietenos pentru utilizator, în funcție de stare. */
  function msg() {
    var lu = localUser(); var n = lu ? '@' + lu.username : '';
    if (S.state === 'conflict' && S.err === 'native-password') return 'Parola nu este corectă. Dacă ți-ai schimbat adresa de email, ieși din cont și intră cu cea nouă.';
    if (S.state === 'conflict') return S.err === 'local' ? 'Parola nu este corectă sau contul există doar pe acest dispozitiv. Creează un cont cu emailul tău ca să îl ai peste tot.' : 'Numele ' + n + ' este deja revendicat de alt cont. Alege alt nume (Profil → Șterge cont → înregistrează-te din nou).';
    if (S.state === 'offline') return 'Fără conexiune — contul social se activează când ești online.';
    if (S.state === 'busy') return 'Se activează contul social…';
    return 'Contul social nu este activ pe acest telefon. Introdu parola în fereastra care se deschide (o cerem o singură dată).';
  }

  var uidCache = {};
  /* uid-ul contului care deține un nume (null = nume nerevendicat) */
  window.rgUidOf = async function (name) {
    var lower = safe(name).toLowerCase(); if (!lower) return null;
    if (uidCache[lower]) return uidCache[lower];
    await sdk();
    var d = await fbDb.collection('usernames').doc(lower).get();
    if (d.exists && d.data().uid) { uidCache[lower] = d.data().uid; return uidCache[lower]; }
    return null;
  };
  /* ───────── Dialog „Activează contul social" ─────────
     Sesiunile locale păstrate de la o rulare la alta nu au parola în memorie; o cerem o singură dată. */
  var unlockP = null, lastDismiss = 0;
  function unlock(opts) {
    opts = opts || {};
    if (window.rgIdentityOk && window.rgIdentityOk()) return Promise.resolve(true);
    var lu = localUser(); if (!lu || !lu.username) return Promise.resolve(false);
    var lrec = localRec(lu.username);
    var isGoogle = !!(lrec && lrec.provider === 'google.com');
    if (S.state === 'offline' && navigator.onLine === false) { toast(msg(), 'info'); return Promise.resolve(false); }
    if (unlockP) return unlockP;
    if (!opts.force && Date.now() - lastDismiss < 60000) return Promise.resolve(false);
    unlockP = new Promise(function (resolve) {
      var old = document.getElementById('rg-id-modal'); if (old) old.remove();
      var d = document.createElement('div'); d.id = 'rg-id-modal';
      d.style.cssText = 'position:fixed;inset:0;z-index:100001;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.78);padding:22px';
      var esc = function (x) { return String(x).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
      d.innerHTML = '<div style="width:100%;max-width:340px;padding:22px;border-radius:14px;background:rgb(var(--k2));border:1.5px solid rgb(var(--w) / .5);color:#fff;text-align:center;font-family:var(--f-t)">' +
        '<div style="font-size:30px;color:rgb(var(--w));margin-bottom:6px"><i class="fa-solid fa-user-shield"></i></div>' +
        '<div style="font-size:17px;font-weight:700;margin-bottom:6px">Reconectează contul</div>' +
        '<div style="font-size:13px;opacity:.8;margin-bottom:14px;line-height:1.35">Ca biletele, statisticile și postările să fie la fel pe telefon și pe site, ' + (isGoogle ? 'intră din nou cu Google în contul' : 'confirmă parola contului') + ' <b>@' + esc(lu.username) + '</b>. O dată e destul pe acest dispozitiv.</div>' +
        (localEmailFor(lu.username) ? '<div data-no-i18n style="font-size:14px;font-weight:700;margin-bottom:12px;overflow-wrap:anywhere">' + esc(localEmailFor(lu.username)) + '</div>' : '') +
        '<input id="rg-id-pass" ' + (isGoogle ? 'hidden ' : '') + 'type="password" autocomplete="current-password" placeholder="Parola ta" style="width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid rgb(var(--n) / .2);background:rgb(var(--n) / .06);color:#fff;font-size:15px;outline:none">' +
        '<div id="rg-id-err" style="min-height:18px;margin:8px 0 4px;font-size:13px;color:rgb(var(--l))"></div>' +
        (localEmailFor(lu.username) && !isGoogle ? '<div id="rg-id-forgot" style="margin:0 0 10px;font-size:13px;color:rgb(var(--a));text-decoration:underline;cursor:pointer">Ai uitat parola?</div>' : '') +
        '<div style="display:flex;gap:10px"><button id="rg-id-no" style="flex:1;padding:11px;border-radius:10px;border:1px solid rgb(var(--n) / .2);background:transparent;color:#fff;font-weight:700">Mai târziu</button>' +
        '<button id="rg-id-ok" style="flex:1;padding:11px;border-radius:10px;border:0;background:rgb(var(--w) / .67);color:rgb(var(--k));font-weight:700">' + (isGoogle ? 'Continuă cu Google' : 'Conectează') + '</button></div></div>';
      document.body.appendChild(d);
      var inp = d.querySelector('#rg-id-pass'), err = d.querySelector('#rg-id-err'), okb = d.querySelector('#rg-id-ok');
      var done = function (v) { unlockP = null; d.remove(); if (!v) lastDismiss = Date.now(); resolve(v); };
      var go = async function () {
        if (isGoogle) {                                            // telefon: conectarea Google nativă predă apoi sesiunea paginii; site: ecranul de conectare
          done(false);
          if (window.Android && typeof window.Android.reconnectGoogle === 'function') window.Android.reconnectGoogle(); else if (typeof authShowScreen === 'function') authShowScreen();
          return;
        }
        var pass = inp.value; if (!pass) { err.textContent = 'Introdu parola.'; return; }
        var rec = localRec(lu.username);
        if (rec && typeof hashStr === 'function' && rec.passwordHash && rec.passwordHash !== 'firebase_auth' && hashStr(pass) !== rec.passwordHash) { err.textContent = 'Parolă incorectă.'; return; }
        okb.disabled = true; okb.textContent = 'Se conectează…'; err.textContent = '';
        var ok = await login(lu.username, pass);
        okb.disabled = false; okb.textContent = 'Conectează';
        if (ok) { toast('Cont conectat ✓', 'success'); done(true); } else err.textContent = msg();
      };
      okb.addEventListener('click', go);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
      var fg = d.querySelector('#rg-id-forgot');
      if (fg) fg.addEventListener('click', async function () {
        err.style.color = '#8aa'; err.textContent = 'Se trimite emailul…';
        try { await window.rgMail.parola(localEmailFor(lu.username)); err.style.color = '#00ff88'; err.textContent = 'Linkul a plecat. Caută și în Spam.'; }
        catch (e) { err.style.color = '#ff6b81'; err.textContent = window.rgAuthWhy(e); }
      });
      d.querySelector('#rg-id-no').addEventListener('click', function () { done(false); });
      setTimeout(function () { try { inp.focus(); } catch (e) {} }, 150);
    });
    return unlockP;
  }
  window.rgIdentityUnlock = unlock;
  /* atingerea indicatorului „Doar local" deschide dialogul */
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('.msg-cloud');
    if (t && !(window.rgIdentityOk && window.rgIdentityOk()) && localUser()) unlock({ force: true });
  });

  window.rgIdentityLogin = login;
  window.rgIdentityLoginGoogle = loginGoogle;
  window.rgIdentityState = function () { return S.state; };
  window.rgIdentityInfo = function () { return S; };
  window.rgIdentityOk = function () {
    var lu = localUser();
    return S.state === 'ok' && !!lu && safe(lu.username).toLowerCase() === S.name && !!(typeof fbAuth !== 'undefined' && fbAuth && fbAuth.currentUser && !fbAuth.currentUser.isAnonymous);
  };
  /* Când o funcție socială eșuează fiindcă sesiunea cloud lipsește (ex. „Sincronizează cont”), mesajul de eroare
     deschide singur dialogul de activare cu parola — fără deconectare. Respectă pauza de 60 s după „Mai târziu”. */
  window.rgIdentityMsg = function () {
    var m = msg();
    if (S.state === 'none' && !unlockP && localUser()) setTimeout(function () { try { unlock(); } catch (e) {} }, 350);
    return m;
  };
  window.rgIdentityPreflight = preflight;
  window.rgIdentityChangePassword = changePassword;
  window.rgIdentityLogout = logout;
  window.rgIdentityRestore = restore;

  /* ───────── învelirea fluxurilor de autentificare locale (auth.js rămâne neschimbat) ───────── */
  var $ = function (id) { return (document.getElementById(id) || {}).value || ''; };
  function wrap() {
    if (wrap.done) return; if (typeof window.authLogin !== 'function' || typeof window.authRegister !== 'function') return;
    wrap.done = true;

    var oLogin = window.authLogin;
    window.authLogin = function () {
      var pass = $('login-pass'); var r = oLogin.apply(this, arguments);
      setTimeout(function () { var u = localUser(); if (u && u.username && pass) login(u.username, pass).then(function (ok) { if (!ok && S.state === 'conflict') toast(msg(), 'error'); }); }, 400);
      return r;
    };

    var oReg = window.authRegister;
    window.authRegister = function () {
      var self = this, args = arguments, name = $('reg-username').trim(), pass = $('reg-pass');
      if (!name || pass.length < 6 || pass !== $('reg-pass2')) return oReg.apply(self, args);   /* validările locale se ocupă */
      preflight(name, pass).then(function (st) {
        if (st === 'taken') { if (typeof authShowError === 'function') authShowError('Acest nume este deja folosit în cloud de alt cont. Alege alt nume.'); return; }
        var r = oReg.apply(self, args);
        setTimeout(function () { var u = localUser(); if (u && u.username) login(u.username, pass); }, 400);
        return r;
      });
    };

    var oOut = window.authLogout;
    if (typeof oOut === 'function') window.authLogout = function () { var p = oOut.apply(this, arguments); Promise.resolve(p).then(function () { return logout(); }); return p; };

    var oDel = window.authConfirmDeleteAccount;
    if (typeof oDel === 'function') window.authConfirmDeleteAccount = function () {
      var self = this, args = arguments;
      var s = null; try { s = typeof authGetSession === 'function' ? authGetSession() : null; } catch (e) {}
      if (!s) return oDel.apply(self, args);
      if (!window.confirm('Ești sigur că vrei să ștergi contul "' + s.username + '"?\n\nAceastă acțiune este ireversibilă și va șterge toate datele tale.')) return;
      var go = function () { var oc = window.confirm; window.confirm = function () { return true; }; try { oDel.apply(self, args); } finally { window.confirm = oc; } };
      go();   /* rgCloudDeleteAccount șterge întâi datele, apoi numele și contul (altfel regulile ar refuza ștergerea datelor) */
    };

    var oEdit = window.authSaveEdit;
    if (typeof oEdit === 'function') window.authSaveEdit = function () {
      var self = this, args = arguments;
      var type = null; try { type = _currentEditType; } catch (e) {}
      var showErr = function (m) { var el = document.getElementById('edit-error'); if (el) { el.textContent = m; el.classList.add('show'); } };
      var sess = null; try { sess = authGetSession(); } catch (e) {}
      if (type === 'username' && sess && (S.state === 'ok' || S.err === 'no-session')) {
        var nn = ($('edit-input-1') || '').trim();
        if (nn && nn.toLowerCase() !== String(sess.username).toLowerCase() && S.state === 'ok') return showErr('Numele nu mai poate fi schimbat după activarea contului social.');
      }
      if (type === 'password' && sess) {
        var o = $('edit-input-0'), n1 = $('edit-input-1'), n2 = $('edit-input-2');
        var users = {}; try { users = authGetUsers(); } catch (e) {}
        var lu = users[String(sess.username).toLowerCase()];
        if (lu && typeof hashStr === 'function' && hashStr(o) === lu.passwordHash && n1.length >= 6 && n1 === n2) {
          changePassword(o, n1).then(function (r) {
            if (!r.ok) return showErr(r.why === 'offline' || /network/.test(r.why) ? 'Necesită conexiune la internet pentru a schimba parola contului social.' : 'Parola nu a putut fi schimbată în cloud (' + r.why + ').');
            oEdit.apply(self, args);
          });
          return;
        }
      }
      return oEdit.apply(self, args);
    };
  }
  wrap();
  document.addEventListener('DOMContentLoaded', wrap);
  window.addEventListener('load', wrap);
  setTimeout(wrap, 1500);

  /* la pornire: verifică sesiunea cloud doar dacă există utilizator local */
  function boot() {
    if (!localUser()) return;
    restore();
    /* sesiunea din pagină s-a pierdut (telefonul e conectat, pagina nu): fără întrebare, sincronizarea ar rămâne oprită pe ascuns */
    setTimeout(function () { var u = localUser(); if (window.Android && u && u.email && S.state === 'none' && S.err === 'no-session') unlock(); }, 9000);
  }
  if (document.readyState === 'complete') setTimeout(boot, 300); else window.addEventListener('load', function () { setTimeout(boot, 300); });
  /* utilizator local nou (ex. altă conectare) fără sesiune cloud → reverificare */
  window.addEventListener('storage', function (e) { if (e.key === 'rgb_user') restore(); });
})();
