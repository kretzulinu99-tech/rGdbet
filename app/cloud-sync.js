/* ═══════════════════════════════════════════════════════════════
   cloud-sync.js — Sincronizare între dispozitive (telefon ↔ web), v12
   Documentul user_data/{uid} este comun tuturor dispozitivelor contului.
   Îmbinare pe trei căi: fiecare dispozitiv păstrează amprenta ultimei stări comune („baza"),
   deci știe dacă un bilet care lipsește a fost ȘTERS sau încă nu a ajuns aici.
     • nimic nu se urcă înainte de a citi cloudul (un browser gol nu poate șterge istoricul)
     • citirea + scrierea sunt într-o tranzacție (două dispozitive nu se suprascriu)
   Versiunile vechi (v 11.5) doar urcau lista lor întreagă: de la ele o lipsă NU înseamnă ștergere.
═══════════════════════════════════════════════════════════════ */
'use strict';

const CLOUD_KEYS = [
  'rgb_bets', 'rgb_portfolios', 'rgb_current_portfolio', 'rgb_unlocked_badges', 'rgb_theme', 'rgb_lang',
  'rgb_user', 'rgb_xp', 'rgb_xp_bonus', 'rgb_badges_celebrated', 'rgb_currency', 'rgb_profile_theme', 'rgb_deleted_bets'
];
/* Cache-urile sociale (prieteni, mesaje, feed) și avatarul „global” NU se salvează în backup-ul contului: sunt partajate pe dispozitiv și ar trece de la un cont la altul. */

(function () {
  const VERSION = '12';
  const LISTS   = ['rgb_bets', 'rgb_portfolios'];                 // elemente cu id, îmbinate unul câte unul
  const DERIVED = ['rgb_xp', 'rgb_unlocked_badges'];              // recalculate local din bilete: se urcă, nu se descarcă
  const VALUES  = ['rgb_current_portfolio', 'rgb_theme', 'rgb_lang', 'rgb_currency', 'rgb_profile_theme'];
  const USER_ID = ['username', 'email', 'passwordHash', 'provider', 'createdAt', 'xp'];   // rămân ale sesiunii locale
  const isApp   = () => !!window.Android;

  const parse = raw => { if (raw === null || raw === undefined) return undefined; try { return JSON.parse(raw); } catch { return raw; } };
  const text  = v => typeof v === 'string' ? v : JSON.stringify(v);
  /* serializare cu chei ordonate: Firestore nu păstrează ordinea câmpurilor */
  const canon = v => Array.isArray(v) ? '[' + v.map(canon).join(',') + ']'
    : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
    : JSON.stringify(v === undefined ? null : v);
  const hash = v => { const s = canon(v); let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a, 33) ^ c; b = Math.imul(b, 31) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length.toString(36); };
  const same = (a, b) => canon(a) === canon(b);
  /* Pozele biletelor: documentul din cloud are limita de 1 MB, deci poza nu face parte din comparație
     și se urcă doar cât încape. Pe dispozitivul pe care a fost adăugată rămâne mereu. */
  const PHOTO_ADD = 600000, PHOTO_MAX = 850000;
  const bare  = x => { if (!x || typeof x !== 'object' || !('photo' in x)) return x; const o = { ...x }; delete o.photo; return o; };
  const withPhoto = (x, other) => !x.photo && other && other.photo ? { ...x, photo: other.photo } : x;
  function cloudBets(bets, remote) {
    const had = new Set((Array.isArray(remote) ? remote : []).filter(b => b && b.photo).map(b => String(b.id))), keep = new Set();
    let size = JSON.stringify(bets.map(bare)).length, changed = false;
    const photos = bets.filter(b => b && b.photo).reverse();       // cele mai noi întâi
    photos.filter(b => had.has(String(b.id))).forEach(b => { if (size + b.photo.length < PHOTO_MAX) { size += b.photo.length; keep.add(b.id); } else changed = true; });
    photos.filter(b => !had.has(String(b.id))).forEach(b => { if (size + b.photo.length < PHOTO_ADD) { size += b.photo.length; keep.add(b.id); changed = true; } });
    return { bets: bets.map(b => keep.has(b.id) ? b : bare(b)), changed };
  }
  const settled = b => !!b && !!b.status && b.status !== 'pending';

  /* ── îmbinare ── */
  function mergeValue(R, L, base) {
    if (R === undefined) return L;
    if (L === undefined || same(R, L)) return R;
    if (base) { if (hash(L) === base) return R; if (hash(R) === base) return L; return L; }
    return isApp() ? L : R;                                        // prima sincronizare: telefonul are datele reale, browserul doar valori implicite
  }
  function mergeList(R, L, base, remoteKnowsDeletes) {
    const lost = !Array.isArray(L);                                // lista locală lipsește complet → nu e o ștergere
    if (!Array.isArray(R)) return Array.isArray(L) ? L : undefined;
    if (lost) return R;
    const valid = a => a.filter(x => x && x.id !== undefined && x.id !== null);
    const rm = new Map(valid(R).map(x => [String(x.id), x])), lm = new Map(valid(L).map(x => [String(x.id), x]));
    const out = [];
    lm.forEach((l, id) => {
      const r = rm.get(id), b = base && base[id];
      if (r === undefined) { if (!(b && remoteKnowsDeletes && hash(bare(l)) === b)) out.push(l); return; }
      const lb = bare(l), rb = bare(r), useL = () => out.push(withPhoto(l, r)), useR = () => out.push(withPhoto(r, l));
      if (same(lb, rb)) return void useL();
      if (b && hash(lb) === b) return void useR();
      if (b && hash(rb) === b) return void useL();
      if (settled(r) !== settled(l)) return void (settled(r) ? useR() : useL());
      if (b || isApp()) useL(); else useR();
    });
    rm.forEach((r, id) => { if (!lm.has(id) && !(base && base[id] === hash(bare(r)))) out.push(r); });
    /* id-ul biletului = momentul creării; ordinea contează pentru serii și grafic */
    if (out.every(x => /^\d+$/.test(String(x.id)))) out.sort((a, b) => a.id - b.id);
    return out;
  }
  /* biletele șterse ({ id: 'YYYY-MM' }): reuniune, deci ștergerea învinge pe orice dispozitiv, inclusiv unul cu versiune veche */
  const gone = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const strip = u => { if (!u || typeof u !== 'object') return undefined; const o = { ...u }; USER_ID.forEach(k => delete o[k]); return o; };

  function readLocal() { const o = {}; CLOUD_KEYS.forEach(k => { const v = parse(localStorage.getItem(k)); if (v !== undefined && v !== null) o[k] = v; }); return o; }

  function mergeAll(remote, local, base) {
    const out = {}, trusted = String(remote.v || '') === VERSION;
    LISTS.forEach(k => { out[k] = mergeList(remote[k], local[k], base[k], trusted); });
    const del = { ...gone(remote.rgb_deleted_bets), ...gone(local.rgb_deleted_bets) };
    if (Object.keys(del).length) { out.rgb_deleted_bets = del; if (out.rgb_bets) out.rgb_bets = out.rgb_bets.filter(b => !(b.id in del)); }
    VALUES.forEach(k => { out[k] = mergeValue(remote[k], local[k], base[k]); });
    out.rgb_xp_bonus = remote.rgb_xp_bonus === undefined && local.rgb_xp_bonus === undefined ? undefined : Math.max(+remote.rgb_xp_bonus || 0, +local.rgb_xp_bonus || 0);
    out.rgb_badges_celebrated = [...new Set([].concat(remote.rgb_badges_celebrated || [], local.rgb_badges_celebrated || []))];
    const u = mergeValue(strip(remote.rgb_user), strip(local.rgb_user), base.rgb_user);
    if (local.rgb_user) { out.rgb_user = { ...u }; USER_ID.forEach(k => { if (local.rgb_user[k] !== undefined) out.rgb_user[k] = local.rgb_user[k]; }); }
    Object.keys(out).forEach(k => { if (out[k] === undefined) delete out[k]; });
    return out;
  }
  function makeBase(m) {
    const b = {};
    LISTS.forEach(k => { if (Array.isArray(m[k])) { b[k] = {}; m[k].forEach(x => { if (x && x.id != null) b[k][x.id] = hash(bare(x)); }); } });
    VALUES.forEach(k => { if (m[k] !== undefined) b[k] = hash(m[k]); });
    if (m.rgb_user) b.rgb_user = hash(strip(m.rgb_user));
    return b;
  }
  /* ce diferă pentru utilizator între două stări (fără valorile recalculate) */
  const essence = o => { const e = {}; LISTS.concat(VALUES, 'rgb_xp_bonus', 'rgb_deleted_bets').forEach(k => { if (o[k] !== undefined) e[k] = LISTS.includes(k) && Array.isArray(o[k]) ? o[k].map(bare) : o[k]; }); if (o.rgb_user) e.rgb_user = strip(o.rgb_user); return e; };

  /* ── cont activ ── */
  function account() {
    if (typeof fbAuth === 'undefined' || !fbAuth || typeof fbDb === 'undefined' || !fbDb) return null;
    const u = fbAuth.currentUser;
    if (!u || u.isAnonymous) return null;
    if (typeof window.rgIdentityOk === 'function' && !window.rgIdentityOk()) return null;
    /* Izolare: nu amestecăm date între conturi (schimbare de cont în curs / după logout) */
    if (typeof window.rgDataOwnerOk === 'function' && !window.rgDataOwnerOk()) return null;
    return u.uid;
  }

  const origSet = localStorage.setItem;
  let applying = false, running = null, again = false, retry = null, lastSeen = 0;

  function apply(merged, local) {
    const changed = [];
    applying = true;
    try {
      Object.keys(merged).forEach(k => {
        if (DERIVED.includes(k) || (local[k] !== undefined && same(merged[k], local[k]))) return;
        if (k === 'rgb_user') {
          const av = merged.rgb_user.avatar, name = String(merged.rgb_user.username || '').toLowerCase();
          if (av && av !== '👤' && name) localStorage.setItem('rgd_persistent_avatar_' + name, av);
          if (typeof window.saveCurrentUser === 'function') window.saveCurrentUser(merged.rgb_user); else localStorage.setItem(k, text(merged[k]));
        } else localStorage.setItem(k, text(merged[k]));
        changed.push(k);
      });
    } finally { applying = false; }
    return changed;
  }
  function refreshUI(changed) {
    if (!changed.length) return;
    const run = (f, ...a) => { try { if (typeof f === 'function') f(...a); } catch (e) { console.warn('[CloudSync] UI:', e); } };
    applying = true;                                               // redesenarea nu este o modificare a utilizatorului
    try {
      if (changed.includes('rgb_theme')) run(window.applyThemeById, localStorage.getItem('rgb_theme'));
      if (changed.includes('rgb_lang')) { const s = document.getElementById('langSelect'), l = localStorage.getItem('rgb_lang'); if (s) s.value = l; run(window.changeLanguage, l); }
      run(window.render);
      if (typeof getCurrentUser === 'function') { const u = getCurrentUser(); if (u) run(window.authUpdateTopBar, u); }
      run(window.updateXPUI);
      if (document.body.getAttribute('data-page') === 'profile') run(window.buildProfilePage, true);
    } finally { applying = false; }
    window.dispatchEvent(new CustomEvent('rg-cloud-applied', { detail: changed }));
  }

  async function syncOnce(uid) {
    const ref = fbDb.collection('user_data').doc(uid), baseKey = 'rgd_syncbase_' + uid;
    const base = parse(localStorage.getItem(baseKey)) || {}, local = readLocal();
    let merged = null, stamp = 0;
    await fbDb.runTransaction(async tx => {
      const snap = await tx.get(ref), remote = snap.exists ? snap.data() : {};
      merged = mergeAll(remote, local, base); stamp = remote.lastSync || 0;
      const pics = cloudBets(merged.rgb_bets || [], remote.rgb_bets);
      if (snap.exists && String(remote.v) === VERSION && remote.rgb_gamb_test === undefined && !pics.changed && same(essence(merged), essence(remote))) return;
      const out = { ...merged };
      if (out.rgb_bets) out.rgb_bets = pics.bets;
      DERIVED.forEach(k => { if (local[k] !== undefined) out[k] = local[k]; });
      if (out.rgb_user) { out.rgb_user = { ...out.rgb_user }; delete out.rgb_user.passwordHash; }
      stamp = Math.max(Date.now(), stamp + 1);
      out.lastSync = stamp; out.v = VERSION;
      /* răspunsurile la testul de joc responsabil nu se trimit; versiuni vechi le puteau urca */
      if (remote.rgb_gamb_test !== undefined) out.rgb_gamb_test = firebase.firestore.FieldValue.delete();
      tx.set(ref, out, { mergeFields: Object.keys(out) });
    });
    if (account() !== uid) return false;                           // contul s-a schimbat între timp
    if (!same(essence(readLocal()), essence(local))) { again = true; return true; }   // modificare locală în timpul cererii: reluăm cu baza veche
    lastSeen = stamp;
    const changed = apply(merged, local);
    origSet.call(localStorage, baseKey, JSON.stringify(makeBase(merged)));
    refreshUI(changed);
    return true;
  }

  /* Sincronizează acum. Rezultat: true = datele sunt la fel în cloud și aici. */
  window.cloudSync = function () {
    const uid = account();
    if (!uid) return Promise.resolve(false);
    if (running) { again = true; return running; }
    clearTimeout(retry);
    running = (async () => {
      let ok = false, n = 0;
      try { do { again = false; ok = await syncOnce(uid); } while (again && ok && ++n < 5); }
      catch (e) {
        ok = false; console.warn('[CloudSync]', (e && (e.code || e.message)) || e);
        retry = setTimeout(() => window.cloudSync(), 20000);
      }
      running = null;
      window.dispatchEvent(new CustomEvent('rg-cloud-sync', { detail: { ok } }));
      return ok;
    })();
    return running;
  };
  window.cloudPushData = window.cloudSync;                         // nume vechi, folosite de auth.js și gamification.js
  window.cloudPullData = window.cloudSync;

  function schedule(ms) { clearTimeout(window._syncTimeout); window._syncTimeout = setTimeout(() => window.cloudSync(), ms); }
  localStorage.setItem = function (key) {
    origSet.apply(this, arguments);
    if (!applying && CLOUD_KEYS.includes(key)) schedule(500);
  };

  /* ── modificări făcute pe alt dispozitiv ── */
  let stop = null, watching = null;
  function watch() {
    const uid = account();
    if (uid === watching) return;
    if (stop) { try { stop(); } catch (e) {} }
    stop = null; watching = uid;
    if (!uid) return;
    schedule(0);
    stop = fbDb.collection('user_data').doc(uid).onSnapshot(s => {
      if (s.metadata.hasPendingWrites || !s.exists) return;
      const d = s.data();
      if (d.lastSync !== lastSeen || String(d.v) !== VERSION) schedule(300);
    }, e => { console.warn('[CloudSync] ascultare:', e && e.code); stop = null; watching = null; });
  }
  window.addEventListener('rg-identity', watch);
  window.addEventListener('online', () => { watch(); schedule(500); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { watch(); schedule(300); } });

  window._cloudSyncTest = { mergeAll, makeBase, mergeList, cloudBets };
})();
