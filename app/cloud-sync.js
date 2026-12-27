/* ═══════════════════════════════════════════════════════════════
   cloud-sync.js — Sincronizare între dispozitive (telefon ↔ web), v12
   Documentul user_data/{uid} este comun tuturor dispozitivelor contului.
   Îmbinare pe trei căi: fiecare dispozitiv păstrează amprenta ultimei stări comune („baza"),
   deci știe dacă un bilet care lipsește a fost ȘTERS sau încă nu a ajuns aici.
     • nimic nu se urcă înainte de a citi cloudul (un browser gol nu poate șterge istoricul)
     • citirea + scrierea sunt într-o tranzacție (două dispozitive nu se suprascriu)
     • limita lunară Free se verifică pe server: aceeași tranzacție scrie și contorul ticket_usage/{uid}, iar firestore.rules
       refuză orice salvare cu mai multe bilete decât permite contorul. Biletele peste limită rămân pe dispozitiv și urcă luna următoare.
   Versiunile vechi (v 11.5) doar urcau lista lor întreagă: de la ele o lipsă NU înseamnă ștergere.
═══════════════════════════════════════════════════════════════ */
'use strict';

const CLOUD_KEYS = [
  'rgb_bets', 'rgb_portfolios', 'rgb_current_portfolio', 'rgb_unlocked_badges', 'rgb_theme', 'rgb_lang',
  'rgb_user', 'rgb_xp', 'rgb_xp_bonus', 'rgb_badges_celebrated', 'rgb_currency', 'rgb_manual_currency', 'rgb_profile_theme', 'rgb_deleted_bets',
  'rgb_login_streak', 'rgb_daily_quests', 'rgb_last_quest_reset'
];
/* Cache-urile sociale (prieteni, mesaje, feed) și avatarul „global” NU se salvează în backup-ul contului: sunt partajate pe dispozitiv și ar trece de la un cont la altul. */

(function () {
  const VERSION = '12';
  const LISTS   = ['rgb_bets', 'rgb_portfolios'];                 // elemente cu id, îmbinate unul câte unul
  const DERIVED = ['rgb_xp', 'rgb_unlocked_badges'];              // recalculate local din bilete: se urcă, nu se descarcă
  const VALUES  = ['rgb_current_portfolio', 'rgb_theme', 'rgb_lang', 'rgb_currency', 'rgb_manual_currency', 'rgb_profile_theme'];
  const DAILY   = ['rgb_login_streak', 'rgb_daily_quests', 'rgb_last_quest_reset'];   // seria de zile și misiunile: câștigă ziua cea mai nouă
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
  /* un dispozitiv fără bilete și cu portofoliul implicit nu are nimic de impus: la prima sincronizare ia tot din cont */
  const fresh = o => !(Array.isArray(o.rgb_bets) && o.rgb_bets.length) && (o.rgb_portfolios === undefined || (Array.isArray(o.rgb_portfolios) && o.rgb_portfolios.every(p => p && p.id === 'default' && +p.budget === 1000 && !+p.offset && +p.target === 1000)));
  let phoneFirst = false;                                          // telefonul are întâietate la prima sincronizare (vezi mergeAll)
  function mergeValue(R, L, base) {
    if (R === undefined) return L;
    if (L === undefined || same(R, L)) return R;
    if (base) { if (hash(L) === base) return R; if (hash(R) === base) return L; return L; }
    return phoneFirst ? L : R;                                      // prima sincronizare: telefonul are datele reale, browserul doar valori implicite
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
      if (b || phoneFirst) useL(); else useR();
    });
    rm.forEach((r, id) => { if (!lm.has(id) && !(base && base[id] === hash(bare(r)))) out.push(r); });
    /* id-ul biletului = momentul creării; ordinea contează pentru serii și grafic */
    if (out.every(x => /^\d+$/.test(String(x.id)))) out.sort((a, b) => a.id - b.id);
    return out;
  }
  /* biletele șterse ({ id: 'YYYY-MM' }): reuniune, deci ștergerea învinge pe orice dispozitiv, inclusiv unul cu versiune veche */
  const gone = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const strip = u => { if (!u || typeof u !== 'object') return undefined; const o = { ...u }; USER_ID.forEach(k => delete o[k]); return o; };

  /* datele din profil (avatar, bio…), câmp cu câmp: o poză schimbată pe site și un bio schimbat pe telefon rămân amândouă */
  const blank = (k, v) => v === undefined || v === null || (k === 'avatar' && (v === '👤' || v === 'default'));
  function mergeUser(R, L, base) {
    if (R === undefined) return L;
    if (L === undefined) return R;
    const old = typeof base === 'string';                          // baza versiunilor vechi: o singură amprentă pentru tot profilul
    if (old && hash(L) === base) return R;
    const out = {};
    new Set(Object.keys(R).concat(Object.keys(L))).forEach(k => {
      const b = base && !old ? base[k] : undefined;
      let v;
      if (L[k] === undefined) v = R[k];                            // un câmp lipsă nu e o ștergere: ștergerea se scrie ca text gol
      else if (R[k] === undefined || same(R[k], L[k])) v = L[k];
      else if (b) v = hash(L[k]) === b ? R[k] : L[k];
      else if (blank(k, L[k]) !== blank(k, R[k])) v = blank(k, L[k]) ? R[k] : L[k];
      else v = old || phoneFirst ? L[k] : R[k];
      if (v !== undefined) out[k] = v;
    });
    return out;
  }
  /* seria de zile și misiunile zilei */
  const day = s => { const t = Date.parse(s || ''); return isNaN(t) ? 0 : t; };
  function mergeStreak(R, L) {
    if (!R || typeof R !== 'object') return L;
    if (!L || typeof L !== 'object') return R;
    const r = day(R.lastDate), l = day(L.lastDate);
    if (r === l) return (+R.count || 0) > (+L.count || 0) ? R : L;
    const [nou, vechi, gap] = l > r ? [L, R, l - r] : [R, L, r - l];
    return Math.round(gap / 864e5) === 1 && (+nou.count || 0) <= (+vechi.count || 0) ? { ...nou, count: (+vechi.count || 0) + 1 } : nou;   // ieri pe un dispozitiv, azi pe celălalt
  }
  function mergeQuests(remote, local) {
    const r = day(remote.rgb_last_quest_reset), l = day(local.rgb_last_quest_reset), R = gone(remote.rgb_daily_quests), L = gone(local.rgb_daily_quests);
    if (!r && !l) return {};
    if (r !== l) { const s = r > l ? remote : local; return { rgb_last_quest_reset: s.rgb_last_quest_reset, rgb_daily_quests: gone(s.rgb_daily_quests) }; }
    const q = {}; new Set(Object.keys(R).concat(Object.keys(L))).forEach(k => { q[k] = Math.max(+R[k] || 0, +L[k] || 0); });
    return { rgb_last_quest_reset: local.rgb_last_quest_reset, rgb_daily_quests: q };
  }

  function readLocal() { const o = {}; CLOUD_KEYS.forEach(k => { const v = parse(localStorage.getItem(k)); if (v !== undefined && v !== null) o[k] = v; }); return o; }

  function mergeAll(remote, local, base) {
    const out = {}, trusted = String(remote.v || '') === VERSION;
    phoneFirst = isApp() && !fresh(local);
    LISTS.forEach(k => { out[k] = mergeList(remote[k], local[k], base[k], trusted); });
    const del = { ...gone(remote.rgb_deleted_bets), ...gone(local.rgb_deleted_bets) };
    if (Object.keys(del).length) { out.rgb_deleted_bets = del; if (out.rgb_bets) out.rgb_bets = out.rgb_bets.filter(b => !(b.id in del)); }
    VALUES.forEach(k => { out[k] = mergeValue(remote[k], local[k], base[k]); });
    out.rgb_xp_bonus = remote.rgb_xp_bonus === undefined && local.rgb_xp_bonus === undefined ? undefined : Math.max(+remote.rgb_xp_bonus || 0, +local.rgb_xp_bonus || 0);
    out.rgb_badges_celebrated = [...new Set([].concat(remote.rgb_badges_celebrated || [], local.rgb_badges_celebrated || []))];
    out.rgb_login_streak = mergeStreak(remote.rgb_login_streak, local.rgb_login_streak);
    Object.assign(out, mergeQuests(remote, local));
    const u = mergeUser(strip(remote.rgb_user), strip(local.rgb_user), base.rgb_user);
    if (local.rgb_user) { out.rgb_user = { ...u }; USER_ID.forEach(k => { if (local.rgb_user[k] !== undefined) out.rgb_user[k] = local.rgb_user[k]; }); }
    Object.keys(out).forEach(k => { if (out[k] === undefined) delete out[k]; });
    return out;
  }
  function makeBase(m) {
    const b = {};
    LISTS.forEach(k => { if (Array.isArray(m[k])) { b[k] = {}; m[k].forEach(x => { if (x && x.id != null) b[k][x.id] = hash(bare(x)); }); } });
    VALUES.forEach(k => { if (m[k] !== undefined) b[k] = hash(m[k]); });
    if (m.rgb_user) { const u = strip(m.rgb_user); b.rgb_user = {}; Object.keys(u).forEach(k => { b.rgb_user[k] = hash(u[k]); }); }
    return b;
  }
  /* ce diferă pentru utilizator între două stări (fără valorile recalculate) */
  const essence = o => { const e = {}; LISTS.concat(VALUES, DAILY, 'rgb_xp_bonus', 'rgb_deleted_bets').forEach(k => { if (o[k] !== undefined) e[k] = LISTS.includes(k) && Array.isArray(o[k]) ? o[k].map(bare) : o[k]; }); if (o.rgb_user) e.rgb_user = strip(o.rgb_user); return e; };

  /* ── limita lunară (aceleași formule ca în firestore.rules → ticket_usage) ── */
  const FREE = (window.rgEntitlements && window.rgEntitlements.limits.freeTicketsPerMonth) || 20;
  const monthNow = () => { const d = new Date(); return d.getUTCFullYear() * 100 + d.getUTCMonth() + 1; };   // UTC, ca request.time
  const total = d => (Array.isArray(d.rgb_bets) ? d.rgb_bets.length : 0) + Object.keys(gone(d.rgb_deleted_bets)).length;
  /* ce încape în cloud: întâi biletele cele mai vechi; restul (waiting) rămân doar pe dispozitiv */
  function capTickets(merged, remote, room) {
    const had = new Set((Array.isArray(remote.rgb_bets) ? remote.rgb_bets : []).map(b => String(b && b.id)));
    const hadDel = gone(remote.rgb_deleted_bets), bets = (merged.rgb_bets || []).slice(), del = { ...gone(merged.rgb_deleted_bets) };
    let over = total(merged) - total(remote) - room, waiting = 0;
    for (const id of Object.keys(del).reverse()) { if (over <= 0) break; if (!had.has(id) && !(id in hadDel)) { delete del[id]; over--; } }
    for (let i = bets.length - 1; i >= 0 && over > 0; i--) if (!had.has(String(bets[i].id))) { bets.splice(i, 1); over--; waiting++; }
    const cloud = { ...merged };
    if (merged.rgb_bets) cloud.rgb_bets = bets;
    if (merged.rgb_deleted_bets) cloud.rgb_deleted_bets = del;
    return { cloud, waiting };
  }
  let usage = null, waiting = 0;
  window.rgServerTicketsUsed = () => usage && usage.uid === account() && usage.month === monthNow() ? usage.used : 0;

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
          if (name) {                                              // copiile locale ale profilului: altfel poza veche ar reveni peste cea nouă
            if (!blank('avatar', av)) localStorage.setItem('rgd_persistent_avatar_' + name, av); else localStorage.removeItem('rgd_persistent_avatar_' + name);
            if (merged.rgb_user.bio !== undefined) { if (merged.rgb_user.bio) localStorage.setItem('rgd_bio_' + name, merged.rgb_user.bio); else localStorage.removeItem('rgd_bio_' + name); }
            const db = parse(localStorage.getItem('rgb_users_db')) || {};
            if (db[name]) { db[name].avatar = av; if (merged.rgb_user.bio !== undefined) db[name].bio = merged.rgb_user.bio; localStorage.setItem('rgb_users_db', JSON.stringify(db)); }
          }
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
      /* lista de portofolii, banca și obiectivul din câmpuri: render() citește obiectivul din câmp și l-ar scrie la loc pe cel vechi */
      if (typeof portfolios !== 'undefined' && (changed.includes('rgb_portfolios') || changed.includes('rgb_current_portfolio') || changed.includes('rgb_manual_currency'))) {
        portfolios = parse(localStorage.getItem('rgb_portfolios')) || []; currentPortfolioId = localStorage.getItem('rgb_current_portfolio') || 'default';
        if (portfolios.length) run(window.initPortfolios);
      }
      if (changed.includes('rgb_manual_currency')) run(window.applyTranslations);
      if (changed.some(k => DAILY.includes(k))) run(window.renderQuestsUI);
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
    const useRef = fbDb.collection('ticket_usage').doc(uid);
    let merged = null, stamp = 0, cloud = null, wait = 0, use = null;
    const save = () => fbDb.runTransaction(async tx => {
      const snap = await tx.get(ref), remote = snap.exists ? snap.data() : {};
      merged = mergeAll(remote, local, base); stamp = remote.lastSync || 0;
      /* contorul lunar: tranzacția îl citește și îl scrie împreună cu biletele, deci două dispozitive nu pot depăși limita */
      const us = await tx.get(useRef), old = us.exists ? us.data() : null, month = monthNow(), before = old ? old.total : total(remote);
      const used = old && old.month === month ? old.used : 0;
      let room = Math.max(0, FREE - used);
      if (total(merged) - before > room) {
        const p = await tx.get(fbDb.collection('premium_status').doc(uid)), pd = p.exists ? p.data() : {};
        if (pd.active === true && pd.expiresAt > Date.now()) room = Infinity;
      }
      const cap = capTickets(merged, remote, room + before - total(remote));
      cloud = cap.cloud; wait = cap.waiting;
      const now = total(cloud);
      use = { month, used: used + Math.max(0, now - before), total: now };
      const pics = cloudBets(cloud.rgb_bets || [], remote.rgb_bets);
      if (snap.exists && String(remote.v) === VERSION && remote.rgb_gamb_test === undefined && !pics.changed && old && old.total === now && same(essence(cloud), essence(remote))) return;
      if (!old || old.total !== now) tx.set(useRef, use);
      const out = { ...cloud };
      if (out.rgb_bets) out.rgb_bets = pics.bets;
      DERIVED.forEach(k => { if (local[k] !== undefined) out[k] = local[k]; });
      if (out.rgb_user) { out.rgb_user = { ...out.rgb_user }; delete out.rgb_user.passwordHash; }
      stamp = Math.max(Date.now(), stamp + 1);
      out.lastSync = stamp; out.v = VERSION;
      /* răspunsurile la testul de joc responsabil nu se trimit; versiuni vechi le puteau urca */
      if (remote.rgb_gamb_test !== undefined) out.rgb_gamb_test = firebase.firestore.FieldValue.delete();
      tx.set(ref, out, { mergeFields: Object.keys(out) });
    });
    /* alt dispozitiv a scris între citire și salvare: regula compară cu contorul nou și răspunde „permission-denied”,
       pe care SDK-ul nu îl reia singur; recitim și încercăm din nou */
    for (let n = 0; ; n++) {
      try { await save(); break; }
      catch (e) { if (n >= 2 || !e || e.code !== 'permission-denied' || account() !== uid) throw e; }
    }
    if (account() !== uid) return false;                           // contul s-a schimbat între timp
    if (!same(essence(readLocal()), essence(local))) { again = true; return true; }   // modificare locală în timpul cererii: reluăm cu baza veche
    lastSeen = stamp; usage = { uid, ...use };
    const changed = apply(merged, local);
    origSet.call(localStorage, baseKey, JSON.stringify(makeBase(cloud)));   // doar ce e în cloud: un bilet în așteptare nu trebuie luat drept șters
    refreshUI(changed);
    if (wait > waiting && typeof showMsgToast === 'function') showMsgToast(/^en/.test(localStorage.getItem('rgb_lang') || '')
      ? 'Monthly limit of ' + FREE + ' tickets reached. Only on this device: ' + wait + '.'
      : 'Ai atins limita de ' + FREE + ' bilete/lună. Doar pe acest dispozitiv: ' + wait + '.', 'error');
    waiting = wait;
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
      window.dispatchEvent(new CustomEvent('rg-cloud-sync', { detail: { ok, waiting: ok ? waiting : 0 } }));
      return ok && !waiting;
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

  /* ── pe telefon: un rând sus pe prima pagină când datele NU sunt la fel ca pe site (site-ul are eticheta din meniu) ── */
  let failed = false;
  function bar() {
    const home = document.getElementById('page-home'); if (!isApp() || !home) return;
    let el = document.getElementById('rg-sync-bar');
    const u = typeof getCurrentUser === 'function' ? getCurrentUser() : null, st = window.rgIdentityState ? window.rgIdentityState() : 'busy';
    const msg = !u || st === 'busy' ? '' : navigator.onLine === false || st === 'offline' ? 'Fără conexiune. Datele se sincronizează când revine internetul.'
      : !(window.rgIdentityOk && window.rgIdentityOk()) ? 'Biletele nu se sincronizează cu site-ul. Atinge aici ca să reconectezi contul.'
      : failed ? 'Sincronizarea a eșuat. Se încearcă din nou.'
      : waiting ? 'Peste limita lunară, doar pe acest telefon: ' + waiting + '.' : '';
    if (!msg) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('button'); el.id = 'rg-sync-bar'; el.type = 'button';
      el.style.cssText = 'display:block;width:calc(100% - 24px);margin:10px 12px;padding:11px 14px;border-radius:12px;border:1px solid rgba(255,204,0,.55);background:rgba(20,16,0,.72);color:#ffe08a;font:600 14px/1.35 Rajdhani,sans-serif;text-align:left';
      el.onclick = () => { if (window.rgIdentityOk && window.rgIdentityOk()) window.cloudSync(); else if (window.rgIdentityUnlock) window.rgIdentityUnlock({ force: true }); };
      home.prepend(el);
    }
    if (el.textContent !== msg) el.textContent = msg;
  }
  window.addEventListener('rg-cloud-sync', e => { failed = !(e.detail && e.detail.ok); bar(); });
  ['rg-identity', 'online', 'offline'].forEach(n => window.addEventListener(n, () => setTimeout(bar, 1500)));   // lasă timp conectării predate de telefon

  window._cloudSyncTest = { mergeAll, makeBase, mergeList, cloudBets, capTickets };
})();
