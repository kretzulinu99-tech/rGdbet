/* ═══════════════════════════════════════════════════════════════
   social-sync.js — profiluri publice în cloud (v1)
   • publică profilul propriu în Firestore `users/{username}` (username, avatar, xp, bio)
   • păstrează un cache local SEPARAT cu profilele altor utilizatori (`rgb_cloud_users`);
     NU se amestecă cu `rgb_users_db` (acolo sunt conturile locale cu parole)
   • căutare după prefix în cloud, preîncărcare de profile pentru liste/feed
   Folosit de: social.js (Rank/Căutare), social-feed.js (avatare), messages.js (chat),
   profile-viewer.js (profil public).
═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var CK = 'rgb_cloud_users', FRESH = 10 * 60 * 1000;

  function cloud() { return (typeof fbDb !== 'undefined' && fbDb && typeof fbReady !== 'undefined' && fbReady) ? fbDb : null; }
  function ensure() { return typeof window.msgEnsureCloud === 'function' ? window.msgEnsureCloud() : Promise.resolve(!!cloud()); }
  function lowerKey(n) { return window.rgSafeUser(n).toLowerCase(); }
  function localUsers() { try { return (typeof getUsers === 'function' ? getUsers() : {}) || {}; } catch (e) { return {}; } }
  function readC() { try { return JSON.parse(localStorage.getItem(CK) || '{}') || {}; } catch (e) { return {}; } }
  function writeC(o) {
    var keys = Object.keys(o);
    if (keys.length > 250) { keys.sort(function (a, b) { return (o[a]._ts || 0) - (o[b]._ts || 0); }); keys.slice(0, keys.length - 200).forEach(function (k) { delete o[k]; }); }
    try { localStorage.setItem(CK, JSON.stringify(o)); } catch (e) { try { localStorage.removeItem(CK); } catch (_) {} }
  }

  /* document Firestore → profil curat (orice câmp necunoscut sau periculos e ignorat) */
  function norm(id, d) {
    d = d || {};
    var name = window.rgSafeUser(d.username || id);
    if (!name) return null;
    return {
      username: name,
      avatar: window.rgAvatarKind(d.avatar) ? d.avatar : '👤',
      xp: Math.max(0, parseInt(d.xp, 10) || 0),
      bio: String(d.bio || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 300),
      createdAt: d.createdAt || null,
      lastSeen: +d.lastSeen || 0,
      pro: d.pro === true,                                  /* abonat Premium (bifa albastră) */
      _ts: Date.now()
    };
  }
  function remember(list) {
    var c = readC(), n = 0;
    list.forEach(function (u) { if (u) { c[u.username.toLowerCase()] = u; n++; } });
    if (n) writeC(c);
  }

  function meKey() { try { var m = getCurrentUser(); return m && m.username ? window.rgSafeUser(m.username).toLowerCase() : ''; } catch (e) { return ''; } }

  /* profil public = cont local (fără parole) îmbinat cu cache-ul din cloud */
  /* Bifa de abonat: o scrie DOAR serverul (Cloud Function verifyPremium, după verificarea la Google Play) în users/{nume}.pro.
     Pentru contul meu folosesc verdictul serverului primit prin pod; până răspunde (sau offline) rămâne ultima valoare cunoscută,
     deci bifa nu clipește la pornire. Fără aplicația Android (web) nu există abonament → fără bifă. */
  function myPro(k) {
    var key = 'rgb_pro_' + k, v = '';
    try { if (window.Android && typeof window.Android.getProVerified === 'function') v = window.Android.getProVerified(); } catch (e) {}
    if (v === '1' || v === '0') { try { localStorage.setItem(key, v); } catch (e) {} return v === '1'; }
    try { return localStorage.getItem(key) === '1'; } catch (e) { return false; }
  }
  window.rgPublicUser = function (name) {
    var k = lowerKey(name); if (!k) return null;
    var loc = localUsers()[k], c = readC()[k];
    if (!loc && !c) return null;
    var mine = k === meKey();
    var cav = c && c.avatar && c.avatar !== '👤' ? c.avatar : null;
    var lav = loc && window.rgAvatarKind(loc.avatar) ? loc.avatar : null;
    return {
      username: window.rgSafeUser((loc && loc.username) || (c && c.username) || name),
      displayName: loc && loc.displayName ? String(loc.displayName).slice(0, 40) : '',
      avatar: (mine ? (lav || cav) : (cav || lav)) || '👤',
      xp: Math.max(parseInt(loc && loc.xp, 10) || 0, (c && c.xp) || 0),
      bio: String((loc && loc.bio) || (c && c.bio) || '').replace(/[<>]/g, '').slice(0, 300),
      createdAt: (loc && loc.createdAt) || (c && c.createdAt) || null,
      lastSeen: (c && c.lastSeen) || 0,
      /* bifa: contul meu — starea reală din Google Play; ceilalți — steagul publicat de ei */
      pro: mine ? myPro(k) : !!(c && c.pro === true)
    };
  };
  window.rgPublicUsers = function () {
    var out = {}, keys = {};
    Object.keys(localUsers()).forEach(function (k) { keys[k] = 1; });
    Object.keys(readC()).forEach(function (k) { keys[k] = 1; });
    Object.keys(keys).forEach(function (k) { var u = window.rgPublicUser(k); if (u && u.username) out[k] = u; });
    return out;
  };

  /* citește un profil din cloud (cu deduplicare) */
  var inflight = {}, missing = {};
  window.rgFetchUser = function (name) {
    var k = lowerKey(name); if (!k) return Promise.resolve(null);
    if (inflight[k]) return inflight[k];
    inflight[k] = ensure().then(function (ok) {
      var d = cloud(); if (!ok || !d) return null;
      return d.collection('users').doc(k).get().then(function (doc) {
        if (!doc.exists) return null;
        var u = norm(doc.id, doc.data()); if (u) remember([u]); return u;
      });
    }).catch(function () { return null; }).then(function (r) { delete inflight[k]; return r; });
    return inflight[k];
  };

  /* preîncarcă profilele lipsă/vechi; apelează cb() dacă a apărut ceva nou */
  window.rgPrefetchUsers = function (names, cb) {
    var c = readC(), loc = localUsers(), need = [];
    (names || []).forEach(function (n) {
      var k = lowerKey(n);
      if (!k || need.indexOf(k) > -1 || missing[k] || k === meKey()) return;
      var e = c[k];
      if (e && Date.now() - e._ts < FRESH) return;
      if (!e && loc[k] && window.rgAvatarKind(loc[k].avatar)) return;
      need.push(k);
    });
    need = need.slice(0, 30);
    if (!need.length) return;
    Promise.all(need.map(function (k) { return window.rgFetchUser(k).then(function (u) { if (!u) missing[k] = 1; return u; }); }))
      .then(function (r) { if (r.some(Boolean) && typeof cb === 'function') cb(); });
  };

  /* căutare: local (conține) + cloud (prefix) */
  window.rgSearchUsers = function (q) {
    q = String(q || '').trim().toLowerCase().replace(/[^a-z0-9_.\-]/g, '');
    if (!q) return Promise.resolve([]);
    var out = {}, all = window.rgPublicUsers();
    Object.keys(all).forEach(function (k) { if (k.indexOf(q) > -1) out[k] = all[k]; });
    return ensure().then(function (ok) {
      var d = cloud(); if (!ok || !d) return;
      return d.collection('users').orderBy('usernameLower').startAt(q).endAt(q + '\uf8ff').limit(20).get().then(function (snap) {
        var arr = []; snap.forEach(function (doc) { var u = norm(doc.id, doc.data()); if (u) arr.push(u); });
        remember(arr);
        arr.forEach(function (u) { var k = u.username.toLowerCase(); out[k] = window.rgPublicUser(k) || u; });
      });
    }).catch(function (e) { console.warn('[Social] căutare cloud:', e && (e.code || e.message)); })
      .then(function () { return Object.keys(out).map(function (k) { return out[k]; }).slice(0, 40); });
  };

  /* top după XP din cloud (pentru Rank) */
  window.rgTopUsers = function (n) {
    return ensure().then(function (ok) {
      var d = cloud(); if (!ok || !d) return [];
      return d.collection('users').orderBy('xp', 'desc').limit(n || 30).get().then(function (snap) {
        var arr = []; snap.forEach(function (doc) { var u = norm(doc.id, doc.data()); if (u) arr.push(u); });
        remember(arr); return arr;
      });
    }).catch(function (e) { console.warn('[Social] top cloud:', e && (e.code || e.message)); return []; });
  };

  /* ───────── publicarea profilului propriu ───────── */
  var lastHash = '', lastAt = 0;
  function publish(force) {
    var d = cloud();
    if (!d || typeof getCurrentUser !== 'function') return;
    var me = getCurrentUser();
    if (!me || !me.username) return;
    if (!(typeof fbAuth !== 'undefined' && fbAuth && fbAuth.currentUser)) return;
    if (typeof window.rgDataOwnerOk === 'function' && !window.rgDataOwnerOk()) return;   /* izolare: nu publicăm date ale altui cont */
    if (typeof window.rgIdentityOk === 'function' && !window.rgIdentityOk()) return;     /* regulile cer cont cloud verificat */
    var name = window.rgSafeUser(me.username), key = name.toLowerCase();
    if (!name) return;
    var av = window.rgAvatarKind(me.avatar) ? me.avatar : '👤';
    if (av.length > 90000) av = '👤';                       /* poză prea mare pentru liste: rămâne doar local */
    var created = me.createdAt || localStorage.getItem('rgb_user_created_' + key) || null;
    var payload = {
      username: name, usernameLower: key, avatar: av,
      xp: parseInt(localStorage.getItem('rgb_xp'), 10) || 0,
      bio: String(me.bio || '').slice(0, 300),
      createdAt: created ? String(created).slice(0, 40) : null,
      uid: fbAuth.currentUser.uid
    };
    var h = JSON.stringify(payload);
    if (force !== true && h === lastHash && Date.now() - lastAt < 30 * 60 * 1000) return;
    lastHash = h; lastAt = Date.now();
    payload.updatedAt = Date.now();
    d.collection('users').doc(key).set(payload, { merge: true }).catch(function (e) {
      lastHash = ''; console.warn('[Social] publicare profil:', e && (e.code || e.message));
    });
  }
  window.rgPublishProfile = publish;
  window.addEventListener('rg-identity', function () { try { if (window.rgIdentityOk && window.rgIdentityOk()) publish(true); } catch (e) {} });
  setInterval(function () { try { publish(); } catch (e) {} }, 5000);
  window.addEventListener('load', function () { setTimeout(function () { try { if (meKey()) ensure().then(function () { publish(true); }); } catch (e) {} }, 1500); });
})();
