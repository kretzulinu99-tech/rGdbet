/* ═══════════════════════════════════════════════════════════════
   user-data.js — Date separate pe cont + salvare continuă
   • Fiecare cont are propriul spațiu de date (bilete, XP, portofolii, serii, obiective…).
   • Un cont NOU pornește curat: statistici, istoric și contoare la 0.
   • Orice modificare a datelor contului este oglindită imediat în spațiul lui
     (rgd_u_<user>_d_<cheie>), iar la schimbarea contului datele sunt comutate corect.
   Datele comune (prieteni, mesaje, feed social, utilizatori) rămân partajate.
═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var PERSONAL = {
    rgb_bets: 1, rgb_portfolios: 1, rgb_current_portfolio: 1, rgb_xp: 1, rgb_xp_bonus: 1,
    rgb_unlocked_badges: 1, rgb_badges_celebrated: 1, rgb_profit_offset: 1, rgb_initial_budget: 1,
    rgb_target: 1, rgb_slots_credits: 1, rgb_login_streak: 1, rgb_last_quest_reset: 1,
    rgb_daily_quests: 1, rgb_gamb_test: 1, rgb_streak_seen: 1, rgb_manual_currency: 1,
    rgb_currency: 1, rgb_deleted_bets: 1, rgb_chart_range: 1, rgb_profile_theme: 1,
    rgb_friends: 1, rgb_friend_reqs: 1, rgb_messages: 1, rgb_unread: 1, rgb_follows: 1, rg_onboarded: 1, rgb_blocked_users: 1, rgb_blocked_synced: 1, rgb_kit: 1, rgb_weather: 1
  };
  var OWNER = 'rgd_data_owner', CLEARED = 'rgd_data_cleared';
  var blocked = false;
  var ls = window.localStorage;
  var oSet = ls.setItem.bind(ls), oRem = ls.removeItem.bind(ls), oGet = ls.getItem.bind(ls);

  function isP(k) { return typeof k === 'string' && (PERSONAL[k] === 1 || k.indexOf('rgb_goal_hit_') === 0); }
  function ns(u) { return 'rgd_u_' + u + '_d_'; }
  function active() {
    try { var s = JSON.parse(oGet('rgd_session') || oGet('rgb_session') || 'null'); return s && s.username ? String(s.username).toLowerCase() : null; } catch (e) { return null; }
  }
  function personalKeys() {
    var out = [];
    for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (isP(k)) out.push(k); }
    return out;
  }
  function flush(u) { personalKeys().forEach(function (k) { var v = oGet(k); if (v !== null) oSet(ns(u) + k, v); }); }
  function clearGlobals() { personalKeys().forEach(function (k) { oRem(k); }); }
  function clearNs(u) {
    var p = ns(u), del = [];
    for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (k && k.indexOf(p) === 0) del.push(k); }
    del.forEach(function (k) { oRem(k); });
  }
  function loadNs(u) {
    var p = ns(u), n = 0;
    for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (k && k.indexOf(p) === 0) n++; }
    for (var j = 0; j < ls.length; j++) { var kk = ls.key(j); if (kk && kk.indexOf(p) === 0) oSet(kk.slice(p.length), oGet(kk)); }
    if (!n) { var legacy = oGet('rgd_u_' + u + '_bets'); if (legacy) oSet('rgb_bets', legacy); } /* compatibilitate cu formatul vechi */
  }

  /* 1) salvare continuă: orice scriere/ștergere a datelor contului se oglindește imediat */
  var prevSet = ls.setItem, prevRem = ls.removeItem;
  ls.setItem = function (k, v) {
    if (blocked && isP(k)) return;
    prevSet.apply(ls, arguments);
    if (!blocked && isP(k)) { var u = active(); if (u && oGet(OWNER) === u) { try { oSet(ns(u) + k, String(v)); } catch (e) {} } }
  };
  ls.removeItem = function (k) {
    if (blocked && isP(k)) return;
    prevRem.apply(ls, arguments);
    if (!blocked && isP(k)) { var u = active(); if (u && oGet(OWNER) === u) oRem(ns(u) + k); }
  };

  /* 2) comutare de cont */
  /* după logout datele personale sunt scoase din spațiul global (rămân salvate în spațiul contului) */
  /* true doar când datele din spațiul global aparțin contului logat (nu în timpul unei schimbări de cont / după logout) */
  window.rgDataOwnerOk = function () { var a = active(); return !!a && oGet(OWNER) === a && !oGet(CLEARED) && !blocked; };
  /* ștergerea contului: golește tot spațiul local al contului (global + namespace) fără să-l mai „salveze" la logout */
  window.rgWipeLocalUserData = function (name) { var u = String(name || '').toLowerCase(); blocked = true; try { clearGlobals(); if (u) clearNs(u); oRem(OWNER); oRem(CLEARED); } finally { blocked = false; } };
  function clearOnLogout() {
    var owner = oGet(OWNER); if (!owner || active() || oGet(CLEARED)) return;
    blocked = true; try { flush(owner); clearGlobals(); oSet(CLEARED, '1'); } finally { blocked = false; }
  }
  function switchTo(user, isNew) {
    var u = String(user.username).toLowerCase(), owner = oGet(OWNER);
    if (oGet(CLEARED)) {            /* globalele au fost golite la logout: se reîncarcă datele contului care se loghează */
      blocked = true; if (isNew) clearNs(u); else loadNs(u);
      oSet(OWNER, u); oRem(CLEARED); return true;
    }
    if (owner === u && !isNew) return false;
    if (!owner && !isNew) { oSet(OWNER, u); flush(u); return false; } /* primul cont de pe dispozitiv: preia datele existente */
    blocked = true;
    if (owner) flush(owner); else if (personalKeys().length) flush('_orphan');
    clearGlobals();
    if (isNew) clearNs(u); else loadNs(u);
    oSet(OWNER, u);
    return true;
  }

  /* Autentificarea nativă (Android) scrie sesiunea direct, fără authStartSession: aici datele trec pe contul conectat.
     Fără acest pas, după logout + login semnul CLEARED rămânea pus: biletele nu reveneau și sincronizarea era oprită.
     Întoarce true dacă datele din spațiul global s-au schimbat (pagina trebuie reîncărcată). */
  function snapshot() { return personalKeys().sort().map(function (k) { return k + '=' + oGet(k); }).join('\n'); }
  function list(s) { try { var a = JSON.parse(s || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  window.rgAdoptSession = function () {
    var a = active(), owner = oGet(OWNER), cleared = oGet(CLEARED);
    if (!a || blocked || (owner === a && !cleared)) return false;
    var before = snapshot();
    if (!cleared) { switchTo({ username: a }, false); return snapshot() !== before; }
    blocked = true;
    try {
      var own = [];
      if (owner !== a) {
        /* bilete adăugate de contul curent cât timp semnul era blocat; dacă sunt identice cu ale proprietarului, sunt ale lui */
        var g = oGet('rgb_bets');
        if (g && !(owner && g === oGet(ns(owner) + 'rgb_bets'))) own = list(g);
        clearGlobals();
      }
      loadNs(a);
      if (own.length) {
        var have = list(oGet('rgb_bets')), ids = {}; have.forEach(function (b) { if (b) ids[b.id] = 1; });
        oSet('rgb_bets', JSON.stringify(have.concat(own.filter(function (b) { return b && !ids[b.id]; }))));
      }
      oSet(OWNER, a); oRem(CLEARED); flush(a);
    } finally { blocked = false; }
    return snapshot() !== before;
  };

  /* Contul are alt nume în cloud decât pe acest dispozitiv (ex. cont Google creat pe site): sesiunea și datele trec pe numele din cloud. */
  window.rgRenameSession = function (from, to) {
    var o = String(from || '').toLowerCase(), n = String(to || '').toLowerCase();
    if (!o || !n || blocked) return false;
    if (o !== n && oGet(OWNER) === o && !oGet(CLEARED)) { flush(o); flush(n); oSet(OWNER, n); }
    ['rgd_persistent_avatar_', 'rgd_bio_', 'rgb_user_created_'].forEach(function (p) { var v = oGet(p + o); if (v !== null && oGet(p + n) === null) oSet(p + n, v); });
    var put = function (st, k) { try { var x = JSON.parse(st.getItem(k) || 'null'); if (x && x.username) { x.username = to; if (st === ls) oSet(k, JSON.stringify(x)); else st.setItem(k, JSON.stringify(x)); } } catch (e) {} };
    ['rgd_session', 'rgb_session', 'rgb_user', 'rgd_user'].forEach(function (k) { put(ls, k); });
    ['rgb_user', 'rgd_user'].forEach(function (k) { put(window.sessionStorage, k); });
    ['rgb_users_db', 'rgd_users'].forEach(function (k) {
      try { var d = JSON.parse(oGet(k) || '{}'); if (d[o]) { d[n] = Object.assign({}, d[n], d[o], { username: to }); if (o !== n) delete d[o]; oSet(k, JSON.stringify(d)); } } catch (e) {}
    });
    return true;
  };

  function wrap() {
    if (typeof window.authStartSession !== 'function' || window.authStartSession._ud) return false;
    var orig = window.authStartSession;
    var w = function (user) {
      var changed = false;
      try { changed = switchTo(user, window.__rgNewUser === String(user.username).toLowerCase()); } catch (e) { console.error('user-data', e); blocked = false; }
      var r = orig.apply(this, arguments);
      if (changed) { blocked = false; window.rgWebHydrate(); flush(active()); }   // blocajul dintre conturi îl ridica reîncărcarea paginii /* reîncarcă starea aplicației pe datele noului cont */
      return r;
    };
    w._ud = true; window.authStartSession = w;
    var reg = window.authRegister;
    if (typeof reg === 'function' && !reg._ud) {
      var wr = function () {
        var f = document.getElementById('reg-username');
        window.__rgNewUser = f ? String(f.value || '').trim().toLowerCase() : null;
        try { return reg.apply(this, arguments); } finally { window.__rgNewUser = null; }
      };
      wr._ud = true; window.authRegister = wr;
    }
    return true;
  }
  wrap();
  (function hookLogout() {
    if (typeof window.authLogout !== 'function' || window.authLogout._ud) return;
    var o = window.authLogout;
    var w = async function () { try { return await o.apply(this, arguments); } finally { try { clearOnLogout(); } catch (e) {} } };
    w._ud = true; window.authLogout = w;
  })();
  try { clearOnLogout(); } catch (e) {}

  /* 3) la pornire: dacă există sesiune dar nu e stabilit proprietarul, datele curente aparțin contului logat */
  try { var a = active(); if (a && !oGet(OWNER)) { oSet(OWNER, a); flush(a); } else if (a && a === oGet(OWNER) && oGet(CLEARED)) window.rgAdoptSession(); } catch (e) {}
})();
