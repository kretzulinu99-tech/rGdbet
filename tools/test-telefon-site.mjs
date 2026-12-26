/* Telefonul și site-ul, pe același cont: cloud-sync.js real, cu regulile reale, în emulator (nu atinge proiectul real).
   Rulare (Java 25+ în PATH): firebase emulators:exec --only firestore --project demo-rgdbet "node tools/test-telefon-site.mjs" */
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import assert from 'assert'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), HOST = process.env.FIRESTORE_EMULATOR_HOST;
if (!HOST) { console.error('Pornește prin „firebase emulators:exec” (vezi antetul).'); process.exit(1); }
const DB = 'projects/demo-rgdbet/databases/(default)/documents', URL_ = `http://${HOST}/v1/${DB}`;
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = uid => `${b64({ alg: 'none' })}.${b64({ sub: uid, user_id: uid, aud: 'demo-rgdbet', iss: 'https://securetoken.google.com/demo-rgdbet', iat: 1, exp: 9999999999, firebase: { sign_in_provider: 'password' } })}.`;
const enc = v => v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'string' ? { stringValue: v }
  : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: fields(v) } };
const fields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const dec = v => 'integerValue' in v ? +v.integerValue : 'doubleValue' in v ? v.doubleValue : 'stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue
  : 'arrayValue' in v ? (v.arrayValue.values || []).map(dec) : 'mapValue' in v ? obj(v.mapValue.fields) : null;
const obj = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, dec(v)]));
async function api(uid, url, body) {
  const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + token(uid) }, body: body && JSON.stringify(body) }), j = await r.json();
  if (r.ok) return j;
  const e = new Error(j.error.message); e.code = String(j.error.status).toLowerCase().replace(/_/g, '-'); throw e;
}
async function get(uid, p) { try { const d = await api(uid, `${URL_}/${p}`); return { exists: true, data: () => obj(d.fields), time: d.updateTime }; } catch (e) { if (e.code === 'not-found') return { exists: false, data: () => undefined }; throw e; } }

const SRC = f => fs.readFileSync(path.join(ROOT, 'app/src/main/assets', f), 'utf8');
/* telefon = true: pagina rulează în aplicația Android (window.Android există) */
function device(uid, telefon) {
  const mk = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem(k, v) { m.set(k, String(v)); }, removeItem: k => m.delete(k) }; };
  const store = mk(), ses = mk();
  const fbDb = { collection: c => ({ doc: d => ({ p: c + '/' + d, onSnapshot: () => () => {} }) }), async runTransaction(fn) {
    for (let i = 0; ; i++) {
      const seen = new Map(), w = [];
      await fn({ get: async r => { const s = await get(uid, r.p); seen.set(r.p, s); return s; }, set: (r, d, o) => w.push([r.p, d, o]) });
      if (!w.length) return;
      try { return await api(uid, `${URL_}:commit`, { writes: w.map(([p, d, o]) => ({ update: { name: `${DB}/${p}`, fields: fields(d) }, ...(o ? { updateMask: { fieldPaths: o.mergeFields } } : {}), currentDocument: seen.get(p).exists ? { updateTime: seen.get(p).time } : { exists: false } })) }); }
      catch (e) { if (i > 8 || !['failed-precondition', 'aborted', 'already-exists', 'not-found'].includes(e.code)) throw e; }
    }
  } };
  const w = { localStorage: store, sessionStorage: ses, fbDb, fbAuth: { currentUser: { uid } }, firebase: { firestore: { FieldValue: { delete: () => null } } }, addEventListener() {}, dispatchEvent() {}, CustomEvent: class {}, navigator: { onLine: true },
    document: { addEventListener() {}, getElementById: () => null, body: { getAttribute: () => '', classList: { toggle() {} } } }, console: { warn: (...a) => { w.err = a.join(' '); }, error: (...a) => { w.err = a.join(' '); }, log() {} }, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, showMsgToast() {} };
  if (telefon) w.Android = {};
  w.window = w; vm.createContext(w);
  for (const f of ['utils.js', 'entitlements.js', 'cloud-sync.js']) vm.runInContext(SRC(f), w);
  w.put = (k, v) => store.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
  w.val = k => { const v = store.getItem(k); try { return JSON.parse(v); } catch { return v; } };
  w.sync = async () => { assert.equal(await w.cloudSync(), true, w.err); };
  w.user = o => w.saveCurrentUser(Object.assign({ username: 'ana', email: 'a@b.ro', theme: 'neon', language: 'ro', avatar: '👤' }, w.getCurrentUser() || {}, o));
  return w;
}
let n = 0; const ok = s => console.log(`  ✓ ${++n}. ${s}`);
let id = Date.now(); const bilet = o => Object.assign({ id: ++id, portfolioId: 'default', name: 'Meci', odds: 2.5, stake: 10, status: 'pending', date: '2026-12-26', events: [{ name: 'A - B', odds: 2.5 }] }, o);
const bilete1 = () => [bilet({})];
const banca = o => [Object.assign({ id: 'default', name: 'Banca Principală', budget: 1000, offset: 0, target: 1000 }, o)];
const zi = k => new Date(Date.now() - k * 864e5).toDateString();
await fetch(`http://${HOST}/emulator/v1/${DB}`, { method: 'DELETE' });

const T = device('u1', true), S = device('u1', false);
for (const d of [T, S]) { d.user({}); d.put('rgb_portfolios', banca()); }
const ambele = async () => { await T.sync(); await S.sync(); await T.sync(); };
const egal = (k, m) => assert.deepEqual(T.val(k), S.val(k), m || k);

T.put('rgb_bets', [bilet({ name: 'de pe telefon' })]); await T.sync(); await S.sync();
assert.equal(S.val('rgb_bets')[0].name, 'de pe telefon'); ok('bilet adăugat pe telefon → apare pe site');
S.put('rgb_bets', S.val('rgb_bets').concat(bilet({ name: 'de pe site' }))); await S.sync(); await T.sync();
assert.equal(T.val('rgb_bets').length, 2); assert.equal(T.val('rgb_bets')[1].name, 'de pe site'); ok('bilet adăugat pe site → apare pe telefon');
{ const b = S.val('rgb_bets'); b[0].status = 'win'; S.put('rgb_bets', b); const c = T.val('rgb_bets'); c[1].status = 'cashout'; c[1].cashoutAmount = 6; T.put('rgb_bets', c); await ambele();
  egal('rgb_bets'); assert.deepEqual(S.val('rgb_bets').map(x => x.status), ['win', 'cashout']); ok('rezultate marcate pe dispozitive diferite → la fel pe ambele'); }
{ const [a, c] = [T, S].map(d => d.val('rgb_bets').reduce((s, b) => s + d.rgPnl(b), 0)); assert.equal(a, c); assert.equal(a, 11); assert.deepEqual(T.val('rgb_bets').map(T.rgCastig), [true, false]); ok('profit și procent de câștig identice (cashout sub miză nu e câștig)'); }
{ const x = T.val('rgb_bets')[0].id; T.put('rgb_deleted_bets', { [x]: '2026-12' }); T.put('rgb_bets', T.val('rgb_bets').filter(b => b.id !== x)); await T.sync(); await S.sync(); assert.equal(S.val('rgb_bets').length, 1); ok('bilet șters pe telefon → dispare de pe site'); }
S.put('rgb_portfolios', banca({ budget: 500, target: 3000 })); await ambele(); egal('rgb_portfolios'); assert.equal(T.val('rgb_portfolios')[0].target, 3000); ok('banca și obiectivul schimbate pe site → pe telefon');
S.user({ avatar: '🦁' }); T.user({ bio: 'Disciplină' }); await ambele(); for (const d of [T, S]) { assert.equal(d.val('rgb_user').avatar, '🦁'); assert.equal(d.val('rgb_user').bio, 'Disciplină'); } ok('avatar de pe site și bio de pe telefon → amândouă, pe ambele');
{ const u = T.val('rgb_user'); delete u.bio; T.put('rgb_user', u); T.sessionStorage.setItem('rgb_user', JSON.stringify(u)); await ambele(); assert.equal(S.val('rgb_user').bio, 'Disciplină'); assert.equal(T.val('rgb_user').bio, 'Disciplină'); ok('un câmp lipsă pe telefon nu mai șterge bio din cont'); }
S.user({ bio: '', avatar: '👤' }); await ambele(); assert.equal(T.val('rgb_user').bio, ''); assert.equal(T.getCurrentUser().avatar, '👤'); ok('bio și avatar scoase pe site → scoase și pe telefon');
T.put('rgb_manual_currency', 'EUR'); await ambele(); assert.equal(S.localStorage.getItem('rgb_manual_currency'), 'EUR'); S.put('rgb_manual_currency', ''); await ambele(); assert.equal(T.localStorage.getItem('rgb_manual_currency'), ''); ok('moneda aleasă și revenirea la „automat”');
T.put('rgb_login_streak', { count: 5, lastDate: zi(1) }); await T.sync(); S.put('rgb_login_streak', { count: 1, lastDate: zi(0) }); await S.sync(); await T.sync(); egal('rgb_login_streak'); assert.equal(T.val('rgb_login_streak').count, 6); ok('seria de zile continuă de pe un dispozitiv pe celălalt');
for (const d of [T, S]) d.put('rgb_last_quest_reset', zi(0)); T.put('rgb_daily_quests', { place_bet: 2, social_post: 0 }); S.put('rgb_daily_quests', { place_bet: 0, social_post: 1 }); await ambele(); egal('rgb_daily_quests'); assert.deepEqual(S.val('rgb_daily_quests'), { place_bet: 2, social_post: 1 }); ok('misiunile zilei se adună de pe ambele');
{ const nou = device('u1', true); nou.user({}); nou.put('rgb_portfolios', banca()); nou.put('rgb_theme', 'neon'); S.put('rgb_theme', 'gold'); await S.sync(); await nou.sync();
  assert.deepEqual(nou.val('rgb_portfolios'), S.val('rgb_portfolios')); assert.equal(nou.val('rgb_theme'), 'gold'); assert.equal(nou.val('rgb_bets').length, 1); ok('telefon nou sau reinstalat: ia datele contului, nu le înlocuiește cu cele implicite'); }

/* ── Social și identitate: scripturile reale, cu un Firestore în memorie, comun celor două dispozitive ── */
const mem = new Map(), memo = (o) => JSON.parse(JSON.stringify(o));
function docRef(p) { const d = () => ({ id: p.split('/')[1], exists: mem.has(p), data: () => memo(mem.get(p) || null), metadata: { hasPendingWrites: false } });
  return { p, get: async () => d(), set: async (v, o) => { mem.set(p, memo(o && o.merge ? { ...mem.get(p), ...v } : v)); }, delete: async () => { mem.delete(p); }, update: async v => { if (!mem.has(p)) throw { code: 'not-found' }; mem.set(p, { ...mem.get(p), ...memo(v) }); } }; }
function memDb() {
  const col = c => { let lim = 1e9; const q = { doc: i => docRef(c + '/' + i), orderBy: () => q, limit: k => { lim = k; return q; }, startAfter: () => q, onSnapshot: () => () => {}, get: async () => {
    const docs = await Promise.all([...mem.keys()].filter(k => k.startsWith(c + '/')).sort((a, b) => (mem.get(b).postedAt || 0) - (mem.get(a).postedAt || 0)).slice(0, lim).map(k => docRef(k).get())); return { docs, size: docs.length, forEach: g => docs.forEach(g) }; } }; return q; };
  return { collection: col, batch: () => { const w = []; return { set: (r, v) => w.push([r, v]), commit: async () => { for (const [r] of w) if (r.p.startsWith('usernames/') && mem.has(r.p)) throw { code: 'permission-denied' }; for (const [r, v] of w) await r.set(v); } }; } };
}
const pauza = () => new Promise(r => setTimeout(r, 25));
function pagina(uid, email, fisiere) {
  const w = device(uid, true), els = {}; w.sessionStorage.removeItem('rgb_user');
  w.click = async a => { for (const h of w.asc) await h({ target: { closest: () => ({ dataset: { sf: a } }) } }); }; w.asc = [];
  w.document = { addEventListener: (n, h) => { if (n === 'click') w.asc.push(h); }, hidden: false, documentElement: { lang: 'ro' }, activeElement: null, getElementById: k => els[k] || (/^(page-social|sf-feed|sf-text)$/.test(k) ? (els[k] = { value: '', innerHTML: '', querySelectorAll: () => [] }) : null), querySelectorAll: () => [], body: { getAttribute: () => '', classList: { toggle() {}, contains: () => false } } };
  Object.assign(w, { fbReady: true, fbDb: memDb(), currentLang: 'ro', getUsers: () => ({}), alert() {}, URLSearchParams, location: { search: '' }, setTimeout: (g, t) => t > 5000 ? 0 : setTimeout(g, 0), clearTimeout });
  w.fbAuth = { currentUser: null, onAuthStateChanged: g => { setTimeout(g, 0); return () => {}; }, signOut: async () => { w.fbAuth.currentUser = null; }, signInWithCredential: async () => ({ user: (w.fbAuth.currentUser = { uid, email }) }) };
  w.firebase.auth = { GoogleAuthProvider: { credential: () => ({}) } };
  for (const f of fisiere) vm.runInContext(SRC(f), w); w.els = els; return w;
}
{ const mk = () => { const w = pagina('u2', 'a@b.ro', ['social-feed.js']); w.fbAuth.currentUser = { uid: 'u2' }; w.user({}); w.getUsers = () => ({}); return w; };
  const t = mk(), s = mk(), feed = w => w.getPosts().map(p => p.text), deschide = async w => { w.buildSocialPage(); await pauza(); };
  const posteaza = async (w, text) => { w.document.getElementById('sf-text').value = text; await w.click('publish'); await pauza(); };
  t.localStorage.setItem('rgb_feed_v', '2'); s.localStorage.setItem('rgb_feed_v', '2');
  await deschide(t); await posteaza(t, 'de pe telefon'); await deschide(s); assert.deepEqual(feed(s), ['de pe telefon']); ok('postare de pe telefon → apare pe site');
  await posteaza(s, 'de pe site'); await deschide(t); assert.deepEqual(feed(t).sort(), ['de pe site', 'de pe telefon']); assert.ok(![...mem.values()].some(p => 'pending' in p)); assert.ok(!t.getPosts().some(p => p.pending)); ok('postare de pe site → apare pe telefon');
  mem.delete([...mem.keys()].find(k => mem.get(k).text === 'de pe telefon')); await deschide(t); assert.deepEqual(feed(t), ['de pe site']); assert.equal(mem.size, 1); ok('postare ștearsă pe site → dispare de pe telefon și nu mai e urcată înapoi');
  const db = t.fbDb; t.fbDb = { collection: () => { throw { code: 'unavailable' }; } }; await deschide(t); await posteaza(t, 'fără internet'); assert.equal(mem.size, 1); t.fbDb = db; await deschide(t); assert.equal(mem.size, 2); await deschide(s); assert.equal(feed(s).length, 2); ok('postare scrisă fără internet → urcă la revenire și apare pe site'); }
{ mem.clear(); mem.set('uids/g1', { name: 'ana123', display: 'Ana123' }); mem.set('usernames/ana123', { uid: 'g1' });
  const w = pagina('g1', 'g@b.ro', ['user-data.js', 'identity.js']); const u = { username: 'Ana', email: 'g@b.ro', provider: 'google.com', passwordHash: 'firebase_auth', avatar: '🦊' };
  w.put('rgb_users_db', { ana: u }); w.put('rgb_user', u); w.put('rgd_session', { username: 'Ana', email: 'g@b.ro' }); w.put('rgb_bets', bilete1()); w.rgAdoptSession();
  assert.equal(await w.rgIdentityLoginGoogle('Ana', 'x', 'y'), true); assert.equal(w.rgIdentityOk(), true); assert.equal(w.rgDataOwnerOk(), true); assert.equal(w.getCurrentUser().username, 'Ana123'); assert.equal(w.getCurrentUser().avatar, '🦊'); assert.equal(w.val('rgb_bets').length, 1); ok('cont Google cu alt nume pe site → telefonul preia numele, fără să piardă bilete');
  mem.clear(); mem.set('usernames/ana', { uid: 'altcineva' }); const v = pagina('g2', 'h@b.ro', ['user-data.js', 'identity.js']); const u2 = { ...u, email: 'h@b.ro' }; v.put('rgb_users_db', { ana: u2 }); v.put('rgb_user', u2); v.put('rgd_session', { username: 'Ana', email: 'h@b.ro' }); v.rgAdoptSession();
  assert.equal(await v.rgIdentityLoginGoogle('Ana', 'x', 'y'), true); assert.match(v.getCurrentUser().username, /^Ana\d{3,5}$/); assert.equal(v.rgIdentityOk(), true); ok('nume Google ocupat de altcineva → primește un număr și se sincronizează'); }
console.log(`\nToate cele ${n} verificări au trecut.`);
