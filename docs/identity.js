/* ═══════════════════════════════════════════════════════════════════
   identity.js — IDENTITATE PE SERVER pentru funcțiile sociale (v1)

   Problema: conturile aplicației sunt locale (rgb_users_db), deci serverul nu putea ști
   cine este „Alice". Soluția:
     • fiecare cont local are un cont Firebase (email sintetic <nume>@id.rgdbet.app + ACEEAȘI parolă)
     • numele de utilizator se REVENDICĂ o singură dată, în Firestore:
         usernames/{nume}  = { uid, username }        (primul venit, imuabil)
         uids/{uid}        = { name, display }        (un cont = un nume)
     • regulile Firestore compară numele din documente (from, author, users/{nume}…) cu
       numele revendicat de request.auth.uid  →  nimeni nu mai poate scrie „în numele" altcuiva.
   Conturi create de versiunea veche (email real) sunt migrate automat la prima autentificare.
   API: rgIdentityLogin(user, pass) · rgIdentityState() · rgIdentityOk() · rgIdentityPreflight()
        rgIdentityChangePassword(old, new) · rgIdentityRelease() · rgIdentityMsg()
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var DOMAIN = 'id.rgdbet.app';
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
        if (c0 && c0.name === lower) { set({ state: 'ok', name: lower, display: c0.display || name, uid: cur.uid, err: '' }); return true; }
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
        if (!cred) {
          try { cred = await fbAuth.createUserWithEmailAndPassword(email, pass); }
          catch (e3) {
            if (code(e3) === 'auth/email-already-in-use') { set({ state: 'conflict', err: 'password' }); return false; }
            throw e3;
          }
        }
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
      if (!r.ok) { try { await fbAuth.signOut(); } catch (e) {} set({ state: 'conflict', err: r.why }); return false; }
      set({ state: 'ok', name: lower, display: r.display, uid: u.uid, err: '' });
      return true;
    } catch (e) {
      var c = code(e); console.warn('[Identity] google:', c);
      set({ state: (c === 'offline' || /network|timeout|unavailable/i.test(c)) ? 'offline' : 'none', err: c });
      return false;
    }
  }
  function loginGoogle(username, idToken, accessToken) { var p = chain.then(function () { return doLoginGoogle(username, idToken, accessToken); }); chain = p.catch(function () {}); return p; }

  function login(username, pass) { var p = chain.then(function () { return doLogin(username, pass); }); chain = p.catch(function () {}); return p; }

  /* Restaurare sesiune (fără parolă): contul Firebase persistă; verificăm că aparține utilizatorului local. */
  function restore() { var p = chain.then(doRestore); chain = p.catch(function () {}); return p; }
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

  /* Eliberează numele (la ștergerea contului local). */
  async function release() {
    try {
      await sdk(); var u = fbAuth.currentUser; if (!u || u.isAnonymous || S.state !== 'ok') return false;
      var b = fbDb.batch(); b.delete(fbDb.collection('usernames').doc(S.name)); b.delete(fbDb.collection('uids').doc(u.uid)); await b.commit();
      try { await u.delete(); } catch (e) {}
      set({ state: 'none', name: null, display: null, uid: null, err: '' });
      return true;
    } catch (e) { console.warn('[Identity] release:', code(e)); return false; }
  }
  async function logout() { try { if (typeof fbAuth !== 'undefined' && fbAuth && fbAuth.currentUser && !fbAuth.currentUser.isAnonymous) await fbAuth.signOut(); } catch (e) {} set({ state: 'none', name: null, display: null, uid: null, err: '' }); }

  /* Mesaj prietenos pentru utilizator, în funcție de stare. */
  function msg() {
    var lu = localUser(); var n = lu ? '@' + lu.username : '';
    if (S.state === 'conflict' && S.err === 'native-password') return 'Parola contului nu este corectă. Dacă ai uitat-o, apasă „Ai uitat parola?” — primești un email de resetare.';
    if (S.state === 'conflict') return S.err === 'password' ? 'Contul social ' + n + ' există deja cu altă parolă. Folosește parola cu care ai creat contul.' : 'Numele ' + n + ' este deja revendicat de alt cont. Alege alt nume (Profil → Șterge cont → înregistrează-te din nou).';
    if (S.state === 'offline') return 'Fără conexiune — contul social se activează când ești online.';
    if (S.state === 'busy') return 'Se activează contul social…';
    return 'Contul social nu este activ pe acest telefon. Deconectează-te și autentifică-te din nou cu parola.';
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
    if (lrec && lrec.provider === 'google.com') { toast('Contul tău este Google: deconectează-te și intră din nou cu Google ca să activezi mesageria.', 'info'); return Promise.resolve(false); }
    if (S.state === 'offline' && navigator.onLine === false) { toast(msg(), 'info'); return Promise.resolve(false); }
    if (unlockP) return unlockP;
    if (!opts.force && Date.now() - lastDismiss < 60000) return Promise.resolve(false);
    unlockP = new Promise(function (resolve) {
      var old = document.getElementById('rg-id-modal'); if (old) old.remove();
      var d = document.createElement('div'); d.id = 'rg-id-modal';
      d.style.cssText = 'position:fixed;inset:0;z-index:100001;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.78);padding:22px';
      var esc = function (x) { return String(x).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
      d.innerHTML = '<div style="width:100%;max-width:340px;padding:22px;border-radius:20px;background:#0b141b;border:1.5px solid rgba(0,229,160,.55);box-shadow:0 0 24px rgba(0,229,160,.18);color:#fff;text-align:center;font-family:Rajdhani,sans-serif">' +
        '<div style="font-size:30px;color:#00e5a0;margin-bottom:6px"><i class="fa-solid fa-user-shield"></i></div>' +
        '<div style="font-size:18px;font-weight:700;margin-bottom:6px">Activează contul social</div>' +
        '<div style="font-size:13px;opacity:.8;margin-bottom:14px;line-height:1.35">Pentru mesaje, prieteni și feed, confirmă parola contului <b>@' + esc(lu.username) + '</b>. O cerem o singură dată pe acest telefon.</div>' +
        '<input id="rg-id-pass" type="password" autocomplete="current-password" placeholder="Parola ta" style="width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#fff;font-size:16px;outline:none">' +
        '<div id="rg-id-err" style="min-height:18px;margin:8px 0 4px;font-size:12.5px;color:#ff6b81"></div>' +
        (localEmailFor(lu.username) ? '<div id="rg-id-forgot" style="margin:0 0 10px;font-size:13px;color:#00e5ff;text-decoration:underline;cursor:pointer">Ai uitat parola?</div>' : '') +
        '<div style="display:flex;gap:10px"><button id="rg-id-no" style="flex:1;padding:11px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:transparent;color:#fff;font-weight:700">Mai târziu</button>' +
        '<button id="rg-id-ok" style="flex:1;padding:11px;border-radius:12px;border:0;background:#00e5a0;color:#04130d;font-weight:800">Activează</button></div></div>';
      document.body.appendChild(d);
      var inp = d.querySelector('#rg-id-pass'), err = d.querySelector('#rg-id-err'), okb = d.querySelector('#rg-id-ok');
      var done = function (v) { unlockP = null; d.remove(); if (!v) lastDismiss = Date.now(); resolve(v); };
      var go = async function () {
        var pass = inp.value; if (!pass) { err.textContent = 'Introdu parola.'; return; }
        var rec = localRec(lu.username);
        if (rec && typeof hashStr === 'function' && rec.passwordHash && rec.passwordHash !== 'firebase_auth' && hashStr(pass) !== rec.passwordHash) { err.textContent = 'Parolă incorectă.'; return; }
        okb.disabled = true; okb.textContent = 'Se activează…'; err.textContent = '';
        var ok = await login(lu.username, pass);
        okb.disabled = false; okb.textContent = 'Activează';
        if (ok) { toast('Cont social activ ✓', 'success'); done(true); } else err.textContent = msg();
      };
      okb.addEventListener('click', go);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
      var fg = d.querySelector('#rg-id-forgot');
      if (fg) fg.addEventListener('click', async function () {
        var em = localEmailFor(lu.username); err.style.color = '#8aa'; err.textContent = 'Se trimite emailul…';
        try { await sdk(); await fbAuth.sendPasswordResetEmail(em); err.style.color = '#00ff88'; err.textContent = 'Email de resetare trimis la ' + em.replace(/^(.).*(@.*)$/, '$1***$2') + ' (verifică și Spam).'; }
        catch (e) { err.style.color = '#ff6b81'; err.textContent = 'Emailul nu a putut fi trimis (' + code(e) + ').'; }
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
  window.rgIdentityMsg = msg;
  window.rgIdentityPreflight = preflight;
  window.rgIdentityChangePassword = changePassword;
  window.rgIdentityRelease = release;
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
      Promise.race([release(), new Promise(function (r) { setTimeout(r, 4000); })]).then(go, go);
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
  function boot() { if (localUser()) restore(); }
  if (document.readyState === 'complete') setTimeout(boot, 300); else window.addEventListener('load', function () { setTimeout(boot, 300); });
  /* utilizator local nou (ex. altă conectare) fără sesiune cloud → reverificare */
  window.addEventListener('storage', function (e) { if (e.key === 'rgb_user') restore(); });
})();
