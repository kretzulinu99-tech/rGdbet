/* Testează limita lunară de bilete: firestore.rules + cloud-sync.js reale, în emulator (nu atinge proiectul real).
   Are nevoie de Java 25+ în PATH (de ex. folderul jbr/bin din IntelliJ IDEA 2026.2; cel din Android Studio este prea vechi). Rulare din rădăcina proiectului:
   firebase emulators:exec --only firestore --project demo-rgdbet "node tools/test-bilete.mjs" */
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import assert from 'assert'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), HOST = process.env.FIRESTORE_EMULATOR_HOST;
if (!HOST) { console.error('Pornește prin „firebase emulators:exec” (vezi antetul).'); process.exit(1); }
const DB = 'projects/demo-rgdbet/databases/(default)/documents', URL_ = `http://${HOST}/v1/${DB}`;

/* ── Firestore prin REST, cu utilizatorul „uid” (sau „owner” = serverul, peste reguli) ── */
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = uid => uid === 'owner' ? 'owner' : `${b64({ alg: 'none' })}.${b64({ sub: uid, user_id: uid, aud: 'demo-rgdbet', iss: 'https://securetoken.google.com/demo-rgdbet', iat: 1, exp: 9999999999, firebase: { sign_in_provider: 'password' } })}.`;
const enc = v => v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'string' ? { stringValue: v }
  : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: fields(v) } };
const fields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const dec = v => 'integerValue' in v ? +v.integerValue : 'doubleValue' in v ? v.doubleValue : 'stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue
  : 'arrayValue' in v ? (v.arrayValue.values || []).map(dec) : 'mapValue' in v ? obj(v.mapValue.fields) : null;
const obj = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, dec(v)]));
async function api(uid, url, body) {
  const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + token(uid) }, body: body && JSON.stringify(body) }), j = await r.json();
  if (r.ok) return j;
  const e = new Error(j.error.message); e.code = j.error.status; throw e;
}
async function get(uid, p) { try { const d = await api(uid, `${URL_}/${p}`); return { exists: true, data: () => obj(d.fields), time: d.updateTime }; } catch (e) { if (e.code === 'NOT_FOUND') return { exists: false, data: () => undefined }; throw e; } }
const commit = (uid, writes) => api(uid, `${URL_}:commit`, { writes });
const put = (p, d, mask) => ({ update: { name: `${DB}/${p}`, fields: fields(d) }, ...(mask ? { updateMask: { fieldPaths: mask } } : {}) });
const del = p => ({ delete: `${DB}/${p}` });
const denied = async (what, uid, writes) => { await assert.rejects(commit(uid, writes), e => { assert.equal(e.code, 'PERMISSION_DENIED', what + ': ' + e.message); return true; }, what); ok(what); };
let n = 0; const ok = s => console.log(`  ✓ ${++n}. ${s}`);

/* ── un dispozitiv: cloud-sync.js neschimbat, cu localStorage propriu ── */
function device(uid) {
  const ls = new Map(), store = { getItem: k => ls.has(k) ? ls.get(k) : null, setItem(k, v) { ls.set(k, String(v)); }, removeItem: k => ls.delete(k) };
  const ref = p => ({ p, onSnapshot: () => () => {} });
  const fbDb = { collection: c => ({ doc: d => ref(c + '/' + d) }), async runTransaction(fn) {
    for (let i = 0; ; i++) {                                          // ca SDK-ul: precondiții pe ce s-a citit, reluare la conflict
      const seen = new Map(), w = [];
      await fn({ get: async r => { const s = await get(uid, r.p); seen.set(r.p, s); return s; }, set: (r, d, o) => w.push([r.p, d, o]) });
      if (!w.length) return;
      try { return await commit(uid, w.map(([p, d, o]) => ({ ...put(p, d, o && o.mergeFields), currentDocument: seen.get(p).exists ? { updateTime: seen.get(p).time } : { exists: false } }))); }
      catch (e) { if (i > 8 || !['FAILED_PRECONDITION', 'ABORTED', 'ALREADY_EXISTS', 'NOT_FOUND'].includes(e.code)) { e.code = String(e.code).toLowerCase().replace(/_/g, '-'); throw e; } }
    }
  } };
  const w = { localStorage: store, fbDb, fbAuth: { currentUser: { uid } }, firebase: { firestore: { FieldValue: { delete: () => null } } }, addEventListener() {}, dispatchEvent() {}, CustomEvent: class {},
    document: { addEventListener() {}, body: { getAttribute: () => '' } }, console: { warn: (...a) => { w.err = a.join(' '); } }, setTimeout: () => 0, clearTimeout() {}, toasts: [], showMsgToast: m => w.toasts.push(m) };
  w.window = w; vm.createContext(w);
  for (const f of ['entitlements.js', 'cloud-sync.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'app/src/main/assets', f), 'utf8'), w);
  w.bets = () => JSON.parse(store.getItem('rgb_bets') || '[]');
  w.add = k => store.setItem('rgb_bets', JSON.stringify(w.bets().concat(bilete(k))));
  w.remove = id => { const d = JSON.parse(store.getItem('rgb_deleted_bets') || '{}'); d[id] = '2026-01'; store.setItem('rgb_deleted_bets', JSON.stringify(d)); store.setItem('rgb_bets', JSON.stringify(w.bets().filter(b => b.id !== id))); };
  return w;
}
let id = 1.7e12; const bilete = k => Array.from({ length: k }, () => ({ id: ++id, name: 'Meci', odds: 1.5, stake: 10, status: 'pending', date: '2026-01-01' }));
const d = new Date(), M = d.getUTCFullYear() * 100 + d.getUTCMonth() + 1, OLD = 202001;
const cloud = async uid => ({ bets: ((await get('owner', 'user_data/' + uid)).data() || {}).rgb_bets || [], use: (await get('owner', 'ticket_usage/' + uid)).data() });
const both = (uid, k, use, extra) => [put('ticket_usage/' + uid, use), put('user_data/' + uid, { rgb_bets: bilete(k), ...extra })];

await fetch(`http://${HOST}/emulator/v1/${DB}`, { method: 'DELETE' });
console.log('Aplicația:');
{ const a = device('ana'); a.add(18); assert.equal(await a.cloudSync(), true, a.err); let c = await cloud('ana'); assert.equal(c.bets.length, 18); assert.deepEqual(c.use, { month: M, used: 18, total: 18 }); ok('18 bilete urcă, contorul arată 18');
  assert.equal(a.rgServerTicketsUsed(), 18);
  a.add(5); assert.equal(await a.cloudSync(), false); c = await cloud('ana'); assert.equal(c.bets.length, 20); assert.equal(a.bets().length, 23); assert.equal(a.toasts.length, 1); ok('la 23 urcă doar 20; niciunul nu se pierde de pe dispozitiv');
  await a.cloudSync(); assert.equal(a.bets().length, 23); assert.equal(a.toasts.length, 1); ok('resincronizarea nu șterge biletele în așteptare și nu repetă mesajul');
  a.remove(a.bets()[0].id); await a.cloudSync(); c = await cloud('ana'); assert.equal(c.bets.length, 19); assert.equal(c.use.used, 20); assert.equal(a.bets().length, 22); ok('ștergerea nu eliberează un loc');
  await commit('owner', [put('ticket_usage/ana', { month: OLD, used: 20, total: 20 })]); assert.equal(await a.cloudSync(), true, a.err); c = await cloud('ana'); assert.equal(c.bets.length, 22); assert.deepEqual(c.use, { month: M, used: 3, total: 23 }); ok('luna următoare urcă singure cele rămase'); }
{ const a = device('dan'), b = device('dan'); a.add(15); b.add(15); await Promise.all([a.cloudSync(), b.cloudSync()]); assert.equal((await cloud('dan')).bets.length, 20, [a.err, b.err].join()); ok('două dispozitive simultan, 15 + 15: în cloud exact 20'); }
{ const T = bilete(60); await commit('owner', [put('user_data/vechi', { rgb_bets: T, v: '12', lastSync: 1 })]); const a = device('vechi'); a.add(2); assert.equal(await a.cloudSync(), true, a.err); const c = await cloud('vechi'); assert.equal(c.bets.length, 62); assert.equal(c.use.used, 2); ok('cont existent cu 60 de bilete: istoricul rămâne, se numără doar cele noi'); }
{ await commit('owner', [put('premium_status/pro', { active: true, expiresAt: Date.now() + 1e8 })]); const a = device('pro'); a.add(50); assert.equal(await a.cloudSync(), true, a.err); assert.equal((await cloud('pro')).bets.length, 50); ok('Premium verificat: 50 de bilete');
  await commit('owner', [put('premium_status/pro', { active: true, expiresAt: Date.now() - 1 })]); a.localStorage.setItem('rgb_theme', 'x'); assert.equal(await a.cloudSync(), true, a.err); a.add(1); assert.equal(await a.cloudSync(), false); assert.equal((await cloud('pro')).bets.length, 50); ok('Premium expirat: setările se salvează, bilete noi nu'); }

console.log('Ocolirea limitei, direct prin API:');
await commit('eva', both('eva', 20, { month: M, used: 20, total: 20 }));
await denied('bilete fără contor', 'fara', [put('user_data/fara', { rgb_bets: bilete(1) })]);
await denied('bilet în plus, contor neschimbat', 'eva', [put('user_data/eva', { rgb_bets: bilete(21) })]);
await denied('al 21-lea bilet, contor corect', 'eva', both('eva', 21, { month: M, used: 21, total: 21 }));
await denied('contor care minte la used', 'eva', both('eva', 21, { month: M, used: 1, total: 21 }));
await denied('contor cu altă lună', 'eva', both('eva', 21, { month: M + 1, used: 1, total: 21 }));
await denied('contor cu total fals', 'eva', both('eva', 25, { month: M, used: 20, total: 20 }));
await denied('cont nou cu 21 de bilete', 'nou', both('nou', 21, { month: M, used: 21, total: 21 }));
await denied('cont nou cu used negativ', 'nou', both('nou', 21, { month: M, used: -5, total: 21 }));
await denied('listă înlocuită cu text', 'eva', [put('user_data/eva', { rgb_bets: 'x'.repeat(20) })]);
await denied('ștergerea contorului', 'eva', [del('ticket_usage/eva')]);
await denied('Premium scris de client', 'eva', [put('premium_status/eva', { active: true, expiresAt: 9e12 })]);
await denied('contorul altcuiva', 'dan', [put('ticket_usage/eva', { month: M, used: 0, total: 0 })]);
await assert.rejects(get('dan', 'premium_status/eva'), e => e.code === 'PERMISSION_DENIED'); ok('starea Premium a altcuiva nu se poate citi');
await commit('sterg', both('sterg', 2, { month: M, used: 3, total: 3 }, { rgb_deleted_bets: { 1: '2026-01' } }));
await denied('bilet șters înlocuit cu unul nou', 'sterg', [put('user_data/sterg', { rgb_bets: bilete(3) })]);
await commit('eva', [del('user_data/eva')]);
await denied('refacere peste limită după ștergerea copiei', 'eva', both('eva', 21, { month: M, used: 21, total: 21 }));
await commit('owner', [put('uids/eva', { name: 'eva' })]); await denied('contorul nu se șterge cât timp contul are nume', 'eva', [del('ticket_usage/eva')]);
await commit('owner', [del('uids/eva')]); await commit('eva', [del('ticket_usage/eva')]); ok('la ștergerea contului dispare și contorul');
console.log(`\nToate cele ${n} verificări au trecut.`);
