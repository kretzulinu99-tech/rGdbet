/* Contul: confirmarea adresei, parola uitată, adresa schimbată. Pagina reală (public/cont) și regulile reale, în emulatoare (nu atinge proiectul real, nu trimite emailuri).
   Rulare din rădăcina proiectului, după „node tools/build-web.mjs” (Java 25+ în PATH):
   firebase emulators:exec --only auth,firestore --project demo-rgdbet "node tools/test-cont.mjs" */
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import assert from 'assert'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST, HOST = process.env.FIRESTORE_EMULATOR_HOST;
if (!AUTH || !HOST) { console.error('Pornește prin „firebase emulators:exec” (vezi antetul).'); process.exit(1); }
const citeste = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), SITE = 'https://rgdbet-rgd1495.web.app';
let n = 0; const ok = s => console.log(`  ✓ ${++n}. ${s}`);

/* ── conturi, prin emulatorul Firebase Auth ── */
const IDT = `http://${AUTH}/identitytoolkit.googleapis.com/v1/`, ADMIN = `http://${AUTH}/emulator/v1/projects/demo-rgdbet/`;
const post = async (url, corp, h) => { const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(corp) }), j = await r.json(); if (!r.ok) throw new Error(j.error.message); return j; };
const idt = (ce, corp) => post(`${IDT}accounts:${ce}?key=test`, corp);
const cont = async (email, password = 'parolaveche') => Object.assign(await idt('signUp', { email, password, returnSecureToken: true }), { password });
const intra = (email, password) => idt('signInWithPassword', { email, password, returnSecureToken: true });
const jetonNou = async c => (await (await fetch(`http://${AUTH}/securetoken.googleapis.com/v1/token?key=test`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `grant_type=refresh_token&refresh_token=${c.refreshToken}` })).json()).id_token;
const despre = async idToken => (await idt('lookup', { idToken })).users[0];
const coduri = async (tip, email) => (await (await fetch(ADMIN + 'oobCodes')).json()).oobCodes.filter(c => c.requestType === tip && c.email === email);
/* linkul din email, cu gazda paginii noastre și cu parametrii pe care îi pune Firebase; continueUrl și apiKey sunt cele ale unui atacator */
const MOD = { VERIFY_EMAIL: 'verifyEmail', PASSWORD_RESET: 'resetPassword', VERIFY_AND_CHANGE_EMAIL: 'verifyAndChangeEmail', RECOVER_EMAIL: 'recoverEmail' };
const link = (c, lang = 'ro') => `${SITE}/cont/?mode=${MOD[c.requestType]}&oobCode=${encodeURIComponent(c.oobCode)}&apiKey=cheia-altcuiva&continueUrl=${encodeURIComponent('https://rau.example/')}&lang=${lang}`;
await fetch(ADMIN + 'accounts', { method: 'DELETE' });
for (const c of (await (await fetch(ADMIN + 'oobCodes')).json()).oobCodes) await idt(c.requestType === 'PASSWORD_RESET' ? 'resetPassword' : 'update', { oobCode: c.oobCode, newPassword: 'curatenie' }).catch(() => {});      // rămase de la o rulare anterioară
await fetch(`${IDT.replace('/v1/', '/v2/')}projects/demo-rgdbet/config?updateMask=emailPrivacyConfig.enableImprovedEmailPrivacy`, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ emailPrivacyConfig: { enableImprovedEmailPrivacy: true } }) }).then(r => assert.ok(r.ok, 'configurarea emulatorului'));

/* ── pagina /cont/ publicată, cu elementele din HTML-ul ei ── */
const depozit = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem(k, v) { m.set(k, String(v)); }, removeItem: k => m.delete(k), get size() { return m.size; }, m }; };
const HTML = citeste('public/cont/index.html');
async function pagina(adresa, { local = depozit(), sesiune = depozit(), limba = 'ro-RO', telefon = false, retea = true } = {}) {
  const el = {}, texte = [], intervale = [], cereri = [], istoric = [];
  for (const [, atr, text] of HTML.matchAll(/<\w+((?:\s[^<>]*?)?)>([^<]*)/g)) {
    const id = /\bid="([^"]+)"/.exec(atr), e = { id: id && id[1], hidden: /\shidden\b/.test(atr), href: (/\bhref="([^"]*)"/.exec(atr) || [])[1], type: (/\btype="([^"]*)"/.exec(atr) || [])[1], value: '', textContent: text, isConnected: true, disabled: false, focus() {}, setAttribute(k, v) { this[k] = v; } };
    if (id) el[id[1]] = e; if (/\sdata-t\b/.test(atr)) texte.push(e);
  }
  const u = new URL(adresa), w = { localStorage: local, sessionStorage: sesiune, navigator: { language: limba, userAgent: telefon ? 'Mozilla/5.0 (Linux; Android 14; Pixel 8)' : 'Mozilla/5.0 (Windows NT 10.0)' }, URLSearchParams, console,
    location: { search: u.search, pathname: u.pathname }, history: { replaceState(a, b, c) { istoric.push(c); } }, setInterval(f) { intervale.push(f); return intervale.length; }, clearInterval() {}, setTimeout, clearTimeout, addEventListener() {},
    document: { documentElement: {}, title: '', getElementById: id => el[id] || null, querySelectorAll: () => texte, addEventListener() {}, body: { getAttribute: () => '' } },
    fetch: async (url, o) => { cereri.push({ url: String(url), corp: JSON.parse(o.body), limba: o.headers['X-Firebase-Locale'] }); if (!w.retea) throw new TypeError('Failed to fetch'); return fetch(String(url).replace('https://identitytoolkit.googleapis.com/v1/', IDT), o); } };
  w.window = w; w.retea = retea; vm.createContext(w);
  for (const f of ['app/utils.js', 'app/account-mail.js', 'app/i18n-d12.js', 'cont/cont.js']) vm.runInContext(citeste('public/' + f), w);
  await w.rgCont;
  return Object.assign(w, { el, cereri, istoric, texte, vede: id => el[id].hidden ? '' : el[id].textContent, scrie: (id, v) => { el[id].value = v; if (el[id].oninput) el[id].oninput(); },
    apasa: () => el.f.onsubmit({ preventDefault() {} }), tot: () => Object.values(el).concat(texte).map(e => `${e.textContent}|${e.href || ''}`).join('\n') });
}
const HREF = p => p.el['in-web'].href;

console.log('Confirmarea adresei:');
const ana = await cont('ana@gmail.com'); await idt('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: ana.idToken });
{ const [c] = await coduri('VERIFY_EMAIL', 'ana@gmail.com'), scan = await pagina(link(c)); await pagina(link(c));
  assert.equal((await despre(ana.idToken)).emailVerified, false); assert.equal(scan.vede('titlu'), 'Confirmă adresa de email'); assert.equal(scan.vede('adresa'), 'ana@gmail.com');
  ok('linkul deschis de un filtru de spam nu confirmă nimic și rămâne valabil');
  assert.deepEqual(scan.istoric, ['/cont/']); assert.ok(!/cheia-altcuiva|rau\.example/.test(scan.tot() + JSON.stringify(scan.cereri))); ok('codul dispare din adresa paginii; cheia și continuarea din link sunt ignorate');
  const reincarcata = await pagina(SITE + '/cont/', { sesiune: scan.sessionStorage }); assert.equal(reincarcata.vede('da'), 'Confirmă adresa'); await reincarcata.apasa();
  assert.equal(reincarcata.vede('titlu'), 'Adresa este confirmată'); assert.equal(HREF(reincarcata), '/app/'); assert.equal((await despre(ana.idToken)).emailVerified, true); ok('pagina reîncărcată, apoi butonul apăsat: adresa este confirmată');
  const iar = await pagina(link(c), { sesiune: scan.sessionStorage }); assert.equal(iar.vede('titlu'), 'Linkul nu mai este valabil'); assert.match(iar.vede('text'), /deja confirmată/); assert.equal(iar.el.f.hidden, true); assert.equal(scan.sessionStorage.size, 0); ok('același link a doua oară: explicație, nu eroare'); }
{ const p = await pagina(link({ requestType: 'VERIFY_EMAIL', oobCode: 'inventat' })); assert.equal(p.vede('titlu'), 'Linkul nu mai este valabil'); ok('cod inventat: refuzat'); }
{ const vlad = await cont('vlad@gmail.com'); await idt('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: vlad.idToken }); const [c] = await coduri('VERIFY_EMAIL', 'vlad@gmail.com'), p = await pagina(link(c), { retea: false });
  assert.equal(p.vede('titlu'), 'Nu am putut verifica linkul'); assert.match(p.vede('text'), /internet/); p.retea = true; await p.apasa(); assert.equal(p.vede('titlu'), 'Confirmă adresa de email'); ok('fără internet: se poate încerca din nou, codul nu se pierde'); }

console.log('Parola uitată:');
{ const p = await pagina(SITE + '/cont/'); assert.equal(p.vede('titlu'), 'Ai uitat parola?'); p.scrie('email', 'nimeni@gmail.com'); await p.apasa(); const strain = p.vede('stare');
  assert.match(strain, /^Dacă există un cont/); assert.equal((await coduri('PASSWORD_RESET', 'nimeni@gmail.com')).length, 0); p.scrie('email', ' Ana@Gmail.com '); assert.equal(p.el.da.disabled, false); await p.apasa();
  assert.equal(p.vede('stare'), strain); const c = await coduri('PASSWORD_RESET', 'ana@gmail.com'); assert.equal(c.length, 1); assert.equal(new URL(c[0].oobLink).searchParams.get('continueUrl'), SITE + '/cont/?gata=parola'); ok('același răspuns pentru o adresă cu cont și una fără cont; emailul pleacă doar la cea cu cont');
  assert.match(p.vede('da'), /^Trimite din nou în \d+ s$/); assert.equal(p.el.da.disabled, true); await p.apasa(); const alta = await pagina(SITE + '/cont/', { local: p.localStorage }); alta.scrie('email', 'ana@gmail.com'); assert.equal(alta.el.da.disabled, true);
  assert.equal((await coduri('PASSWORD_RESET', 'ana@gmail.com')).length, 1); assert.ok(![...p.localStorage.m.keys()].join().includes('ana')); ok('un minut între emailuri, și după reîncărcare; adresa nu rămâne scrisă în browser');
  p.scrie('email', 'ana@gmial'); await p.apasa(); assert.match(p.vede('eroare'), /Domeniul pare incomplet/); assert.equal(p.el.da.disabled, false); ok('adresă scrisă greșit: explicație înainte de trimitere'); }
{ const [c] = await coduri('PASSWORD_RESET', 'ana@gmail.com'), p = await pagina(link(c), { telefon: true }); assert.equal(p.vede('titlu'), 'Alege parola nouă'); assert.equal(p.vede('adresa'), 'ana@gmail.com'); assert.equal(p.el['r-parola'].hidden, false);
  for (const [v, m] of [['', /obligatorie/], ['12345', /minim 6/], ['Parola1', /ușor de ghicit/], [' abcdef', /spațiu/]]) { p.scrie('parola', v); await p.apasa(); assert.match(p.vede('eroare'), m); } await intra('ana@gmail.com', 'parolaveche'); ok('parolă goală, scurtă sau ușor de ghicit: refuzată pe loc, linkul rămâne bun');
  p.scrie('parola', 'parola-noua-9'); await p.apasa(); assert.equal(p.vede('titlu'), 'Parola este schimbată'); assert.equal(HREF(p), '/app/#intra'); assert.equal(p.el['in-app'].hidden, false); assert.equal(p.sessionStorage.getItem('rg_intra'), 'ana@gmail.com'); assert.equal(p.el.parola.value, '');
  await assert.rejects(intra('ana@gmail.com', 'parolaveche'), /INVALID/); ana.nou = await intra('ana@gmail.com', 'parola-noua-9'); ok('parola nouă intră în cont, cea veche nu; urmează conectarea cu adresa completată');
  const iar = await pagina(link(c)); assert.equal(iar.vede('titlu'), 'Linkul nu mai este valabil'); assert.equal(iar.vede('da'), 'Trimite linkul'); assert.equal(iar.el['r-email'].hidden, false); ok('link de parolă folosit: din aceeași pagină se cere altul'); }

console.log('Adresa schimbată:');
{ const dan = await cont('dan@gmial.com'); await idt('sendOobCode', { requestType: 'VERIFY_AND_CHANGE_EMAIL', idToken: dan.idToken, newEmail: 'dan@gmail.com' }); const [c] = await coduri('VERIFY_AND_CHANGE_EMAIL', 'dan@gmial.com'), p = await pagina(link(c));
  assert.equal(p.vede('titlu'), 'Confirmă adresa nouă'); assert.equal(p.vede('adresa'), 'dan@gmail.com'); await intra('dan@gmial.com', 'parolaveche'); await p.apasa(); assert.equal(p.vede('titlu'), 'Adresa nouă este confirmată'); assert.equal(HREF(p), '/app/#intra'); assert.equal(p.sessionStorage.getItem('rg_intra'), 'dan@gmail.com');
  assert.equal((await despre((await intra('dan@gmail.com', 'parolaveche')).idToken)).emailVerified, true); await assert.rejects(intra('dan@gmial.com', 'parolaveche'), /INVALID/); ok('adresa greșită la înregistrare se corectează; contul trece pe cea nouă abia după buton'); }
{ const eva = await cont('eva@gmail.com'); await idt('update', { idToken: eva.idToken, email: 'hot@example.com' }); const [c] = await coduri('RECOVER_EMAIL', 'eva@gmail.com'), p = await pagina(link(c)); assert.equal(p.vede('titlu'), 'Pui la loc adresa veche?'); await p.apasa();
  assert.equal(p.vede('titlu'), 'Adresa veche este din nou a contului'); assert.match(p.vede('text'), /Schimbă și parola/); await p.apasa(); assert.equal((await coduri('PASSWORD_RESET', 'eva@gmail.com')).length, 1); ok('adresă schimbată de altcineva: se pune la loc, apoi pleacă linkul pentru o parolă nouă'); }

console.log('Site-ul, de la înregistrare la parola uitată (web/shell.js + account-verify.js):');
/* cât DOM le trebuie scripturilor contului: elemente cu id, innerHTML citit după etichete; fără așezare în pagină */
function dom() {
  const dupaId = new Map(), se_potriveste = (e, s) => s[0] === '#' ? e.id === s.slice(1) : s[0] === '.' ? e.classList.contains(s.slice(1)) : e.tag === s;
  class El {
    constructor(tag, atr = '', text = '') {
      const a = k => (new RegExp('\\s' + k + '="([^"]*)"').exec(atr) || [])[1], c = this.cls = new Set((a('class') || '').split(' ').filter(Boolean));
      Object.assign(this, { tag, copii: [], t: text, style: {}, dataset: {}, type: a('type'), value: '', checked: true, disabled: false, isConnected: true, hidden: /\shidden\b/.test(atr) }); if (a('id')) this.id = a('id');
      this.classList = { add: x => c.add(x), remove: x => c.delete(x), contains: x => c.has(x), toggle: (x, v = !c.has(x)) => { v ? c.add(x) : c.delete(x); } };
    }
    set id(v) { this._id = v; dupaId.set(v, this); } get id() { return this._id; }
    set className(v) { this.cls.clear(); v.split(' ').forEach(x => this.cls.add(x)); }
    goleste() { this.copii.slice().forEach(c => c.remove()); }
    set innerHTML(h) { this.goleste(); this.h = h; for (const [, tag, atr, text] of h.matchAll(/<(\w+)((?:\s[^<>]*)?)>([^<]*)/g)) this.pune(new El(tag, atr, text)); this.t = h.replace(/<style>.*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); } get innerHTML() { return this.h || this.t; }
    set textContent(t) { this.goleste(); this.h = ''; this.t = String(t); } get textContent() { return this.t; }
    pune(e) { e.parinte = this; this.copii.push(e); return e; } appendChild(e) { return this.pune(e); } prepend(e) { this.pune(e); } after(e) { this.parinte.pune(e); } insertAdjacentElement(_, e) { this.parinte.pune(e); }
    toti() { return this.copii.flatMap(c => [c, ...c.toti()]); } querySelector(s) { return this.toti().find(e => se_potriveste(e, s)) || null; } querySelectorAll(s) { return this.toti().filter(e => se_potriveste(e, s)); }
    remove() { for (const e of [this, ...this.toti()]) if (dupaId.get(e.id) === e) dupaId.delete(e.id); if (this.parinte) this.parinte.copii = this.parinte.copii.filter(c => c !== this); }
    closest() { return this.parinte; } setAttribute() {} getAttribute() { return ''; } addEventListener() {} focus() {}
  }
  const body = new El('body');
  return { body, documentElement: { dataset: {} }, hidden: false, createElement: t => new El(t), getElementById: id => dupaId.get(id) || null, querySelector: s => body.querySelector(s), querySelectorAll: s => body.querySelectorAll(s), addEventListener() {} };
}
/* SDK-ul Firebase, cât îl folosește contul, peste emulator */
const COD = { INVALID_LOGIN_CREDENTIALS: 'invalid-credential', INVALID_PASSWORD: 'wrong-password', EMAIL_NOT_FOUND: 'user-not-found', EMAIL_EXISTS: 'email-already-in-use', TOKEN_EXPIRED: 'user-token-expired' }, ce = p => p.catch(e => { const c = String(e.message).split(' ')[0]; throw { code: 'auth/' + (COD[c] || c) }; });
class Om {
  constructor(r) { Object.assign(this, { uid: r.localId, email: r.email, tok: r.idToken, displayName: r.displayName || '', emailVerified: false, isAnonymous: false, metadata: {}, providerData: [{ providerId: 'password' }] }); }
  async reload() { const u = await ce(despre(this.tok)).catch(e => { this.auth.currentUser = null; throw e; }); this.email = u.email; this.emailVerified = !!u.emailVerified; }
  async updateProfile(o) { Object.assign(this, o); } async getIdToken() { return this.tok; } async getIdTokenResult() { return { claims: JSON.parse(Buffer.from(this.tok.split('.')[1], 'base64url')) }; }
  sendEmailVerification(s) { return ce(idt('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: this.tok, continueUrl: s && s.url })); }
  verifyBeforeUpdateEmail(newEmail, s) { return ce(idt('sendOobCode', { requestType: 'VERIFY_AND_CHANGE_EMAIL', idToken: this.tok, newEmail, continueUrl: s && s.url })); }
  async reauthenticateWithCredential(c) { this.tok = (await ce(intra(c.email, c.parola))).idToken; }
}
const legat = async (auth, r) => { const u = auth.currentUser = Object.assign(new Om(r), { auth }); await u.reload(); return { user: u }; };
const firebaseAuth = () => ({ currentUser: null, signInWithEmailAndPassword: async function (e, p) { return legat(this, await ce(intra(e, p))); }, createUserWithEmailAndPassword: async function (e, p) { return legat(this, await ce(idt('signUp', { email: e, password: p, returnSecureToken: true }))); },
  sendPasswordResetEmail: (email, s) => ce(idt('sendOobCode', { requestType: 'PASSWORD_RESET', email, continueUrl: s && s.url })) });
/* o deschidere a paginii /app/; la reîncărcare se păstrează doar ce păstrează și browserul: local, sesiune și contul Firebase */
const NUME = new Map();
async function site({ local = depozit(), sesiune = depozit(), auth = firebaseAuth(), hash = '' } = {}) {
  const document = dom(), ev = {}, ceasuri = [], erori = [];
  document.body.innerHTML = '<div id="auth-screen"></div><div class="auth-card"></div><div class="auth-panel active" id="panel-login"></div><div class="auth-panel" id="panel-register"></div><input id="login-user"><input id="login-pass"><input id="login-tc"><button id="btn-login">Intră</button><input id="reg-username"><input id="reg-email"><input id="reg-pass"><input id="reg-pass2"><input id="reg-tc"><button id="btn-register">Creează</button>';
  document.getElementById('login-user').parinte = document.body; const lbl = document.createElement('label'); document.body.pune(lbl);
  const ref = p => ({ p, get: async () => ({ exists: NUME.has(p), data: () => NUME.get(p) }), set: async (d) => { NUME.set(p, d); } });
  const w = { document, localStorage: local, sessionStorage: sesiune, console, navigator: {}, innerWidth: 1200, location: { hash, hostname: 'x', pathname: '/app/', search: '', reload() { w.reincarcat = true; } }, history: { replaceState() {} }, CustomEvent: class { constructor(t) { this.type = t; } },
    addEventListener: (t, f) => (ev[t] = ev[t] || []).push(f), dispatchEvent: e => (ev[e.type] || []).forEach(f => f(e)), setTimeout: f => ceasuri.push(f), clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    fbAuth: auth, fbDb: { collection: c => ({ doc: d => ref(c + '/' + d) }), batch() { const s = []; return { set: (r, d) => s.push([r, d]), commit: async () => s.forEach(([r, d]) => NUME.set(r.p, d)) }; } }, fbLoadSDK: async () => {}, FIREBASE_CONFIG: { projectId: 'rgdbet-rgd1495' },
    firebase: { auth: { EmailAuthProvider: { credential: (email, parola) => ({ email, parola }) } } }, I18N: { lang: () => 'ro' }, rgSafeUser: s => s, rgAge: { ok: () => true, cere: () => true },
    authShowError: m => erori.push(m), authHideError() {}, authShowScreen() { w.ecran = 'conectare'; }, authSwitchTab: t => document.querySelectorAll('.auth-panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + t)),
    authStartSession: u => w.saveCurrentUser(u), rgIdentityOk: () => !!w.gata, rgIdentityState: () => 'ok', rgIdentityRestore: async () => { w.gata = true; w.dispatchEvent({ type: 'rg-identity' }); } };
  w.window = w; vm.createContext(w); for (const f of ['app/src/main/assets/utils.js', 'app/src/main/assets/account-mail.js', 'app/src/main/assets/account-verify.js', 'web/shell.js']) vm.runInContext(citeste(f), w, { filename: f });
  const $ = id => document.getElementById(id), sta = async () => { for (let i = 0; i < 25; i++) await new Promise(r => setTimeout(r, 4)); };
  return Object.assign(w, { $, erori, sta, scrie: o => Object.entries(o).forEach(([k, v]) => { $(k).value = v; }), porneste: () => (ev.load || []).forEach(f => f()), ceas: async () => { ceasuri.splice(0).forEach(f => f()); await sta(); }, titlu: () => $('rgv-titlu') ? $('rgv-titlu').textContent : '', spune: () => $('rgv-msg') ? $('rgv-msg').textContent : '' });
}
/* Firebase închide sesiunile emise înainte de schimbarea adresei; emulatorul nu, deci o facem noi */
const inchideSesiunile = localId => post(`${IDT}accounts:update`, { localId, validSince: String(Math.floor(Date.now() / 1000)) }, { Authorization: 'Bearer owner' });
{ const s = await site(), CONT = { 'reg-username': 'zoe', 'reg-email': 'zoe@gmial.com', 'reg-pass': 'parola-zoe-1', 'reg-pass2': 'parola-zoe-1' };
  s.scrie({ ...CONT, 'reg-email': 'zoe@mailinator.com' }); await s.authRegister(); assert.match(s.erori.pop(), /adresă permanentă/); s.scrie(CONT); await s.authRegister(); assert.match(s.erori.pop(), /Ai vrut zoe@gmail\.com/); assert.equal(s.fbAuth.currentUser, null); ok('cont nou: căsuțele de unică folosință sunt refuzate, o adresă scrisă greșit este semnalată');
  await s.authRegister(); assert.deepEqual(s.erori, []); assert.equal((await coduri('VERIFY_EMAIL', 'zoe@gmial.com')).length, 1); assert.equal(s.titlu(), '');
  /* user-data.js reîncarcă pagina la un cont nou */
  const r = await site({ local: s.localStorage, sesiune: s.sessionStorage, auth: s.fbAuth }); await r.rgIdentityRestore(); await r.ceas(); assert.equal(r.titlu(), 'Confirmă adresa de email'); assert.match(r.$('rg-verify-modal').textContent, /Contul este creat.*zoe@gmial\.com/); assert.match(r.$('rgv-send').textContent, /^Trimite din nou în \d+ s$/); assert.equal(r.$('rgv-send').disabled, true); assert.equal(r.sessionStorage.getItem('rg_confirma'), null);
  ok('după înregistrare se deschide fereastra de confirmare, și când pagina se reîncarcă; numărătoarea continuă');
  r.$('rgv-check').onclick(); await r.sta(); assert.match(r.spune(), /nu este confirmată încă/); r.$('rgv-gresit').onclick(); assert.equal(r.$('rgv-nou').value, 'zoe@gmail.com'); const f = () => r.$('rgv-f').onsubmit({ preventDefault() {} });
  await f(); assert.equal(r.spune(), 'Scrie parola contului.'); r.$('rgv-parola').value = 'alta'; f(); await r.sta(); assert.equal(r.spune(), 'Parola nu este corectă.'); r.$('rgv-parola').value = 'parola-zoe-1'; f(); await r.sta(); assert.match(r.spune(), /Dacă linkul nu ajunge/); assert.match(r.$('rg-verify-modal').textContent, /zoe@gmail\.com/);
  const [c] = await coduri('VERIFY_AND_CHANGE_EMAIL', 'zoe@gmial.com'); assert.equal(new URL(c.oobLink).searchParams.get('continueUrl'), SITE + '/cont/?gata=adresa'); await new Promise(x => setTimeout(x, 1100)); await (await pagina(link(c))).apasa(); await inchideSesiunile(r.fbAuth.currentUser.uid);
  r.$('rgv-check').onclick(); await r.sta(); assert.equal(r.titlu(), 'Adresa este confirmată'); assert.equal(r.fbAuth.currentUser.email, 'zoe@gmail.com'); assert.equal(r.ecran, undefined); assert.equal(JSON.parse(r.rgWebAccount.getAccountStatus()).state, 'verified'); assert.equal(await r.rgAdresaOk(true), true);
  ok('„Am greșit adresa”: linkul pleacă la adresa corectă, iar după confirmare site-ul intră singur cu ea');
  /* adresa sau parola schimbate din alt loc: conectare, cu explicație */
  r.fbAuth.currentUser.tok = 'x.y.z'; r.fbAuth.currentUser.reload = async () => { r.fbAuth.currentUser = null; throw { code: 'auth/user-token-expired' }; }; r.rgWebAccount.refreshAccountStatus(); await r.sta(); assert.equal(r.ecran, 'conectare'); assert.match(r.document.querySelector('.auth-motiv').textContent, /Intră din nou în cont/); ok('sesiune închisă de o parolă sau o adresă nouă: ecranul de conectare spune de ce'); }
{ const s = await site(); s.scrie({ 'login-user': 'zoe@gmail.com' }); s.$('web-forgot').onclick(); assert.equal(s.$('panel-forgot').classList.contains('active'), true); assert.equal(s.$('panel-login').classList.contains('active'), false); assert.equal(s.$('forgot-email').value, 'zoe@gmail.com');
  const f = async e => { s.$('forgot-email').value = e; s.$('forgot-email').oninput(); s.$('panel-forgot').onsubmit({ preventDefault() {} }); await s.sta(); return s.$('forgot-msg').textContent; }; const a = await f('fara-cont@gmail.com'), b = await f('zoe@gmail.com'); assert.equal(a, b); assert.match(a, /^Dacă există un cont.*Google/); assert.equal(s.$('btn-forgot').disabled, true); assert.equal((await coduri('PASSWORD_RESET', 'zoe@gmail.com')).length, 1); assert.equal((await coduri('PASSWORD_RESET', 'fara-cont@gmail.com')).length, 0);
  await f('zoe@'); assert.match(s.erori.pop(), /domeniul/i); s.$('panel-forgot').querySelector('.auth-skip-btn').onclick(); assert.equal(s.$('panel-login').classList.contains('active'), true); ok('„Ai uitat parola?” pe site: același răspuns cu sau fără cont, rămâne pe ecran');
  const p = await pagina(link((await coduri('PASSWORD_RESET', 'zoe@gmail.com'))[0])); p.scrie('parola', 'parola-zoe-2'); await p.apasa(); const t = await site({ sesiune: p.sessionStorage, hash: HREF(p).replace('/app/', '') }); t.porneste(); assert.equal(t.ecran, 'conectare'); assert.equal(t.$('login-user').value, 'zoe@gmail.com'); assert.match(t.document.querySelector('.auth-motiv').textContent, /cu datele noi/);
  t.scrie({ 'login-pass': 'parola-zoe-1' }); await t.authLogin(); assert.equal(t.erori.pop(), 'Email sau parolă incorectă.'); t.scrie({ 'login-pass': 'parola-zoe-2' }); await t.authLogin(); assert.deepEqual(t.erori, []); assert.equal(t.getCurrentUser().email, 'zoe@gmail.com'); await t.ceas(); assert.equal(t.titlu(), ''); ok('după parola nouă, site-ul deschide conectarea cu adresa completată; cea veche nu mai merge'); }
{ await cont('ion.pop@gmail.com'); const s = await site(); const intraIon = async () => { s.scrie({ 'login-user': 'ion.pop@gmail.com', 'login-pass': 'parolaveche' }); await s.authLogin(); await s.ceas(); }; await intraIon(); assert.equal(s.titlu(), 'Confirmă adresa de email'); s.$('rgv-close').onclick(); assert.equal(s.titlu(), ''); await intraIon(); assert.equal(s.titlu(), ''); assert.equal(await s.rgAdresaOk(true), false); assert.equal(s.titlu(), ''); assert.equal(await s.rgAdresaOk(), false); assert.match(s.$('rg-verify-modal').textContent, /cer o adresă confirmată/);
  s.rgPassOpen(); s.$('rgv-send').onclick(); await s.sta(); assert.match(s.spune(), /Linkul a plecat/); assert.equal((await coduri('PASSWORD_RESET', 'ion.pop@gmail.com')).length, 1); ok('amintirea apare cel mult o dată pe săptămână, dar o postare sau un mesaj cere mereu confirmarea; „Schimbă parola” trimite linkul'); }

console.log('Limbi și texte:');
const D12 = (() => { const w = {}; w.window = w; vm.createContext(w); vm.runInContext(citeste('app/src/main/assets/i18n-d12.js'), w); return w.I18N_DATA; })();
{ const alte = (() => { const w = { console: { log() {}, warn() {} } }; w.window = w; vm.createContext(w); for (const f of fs.readdirSync(path.join(ROOT, 'app/src/main/assets')).filter(f => /^i18n-d\d+\.js$/.test(f) && f !== 'i18n-d12.js')) try { vm.runInContext(citeste('app/src/main/assets/' + f), w); } catch {} return (w.I18N_DATA || []).map(r => r[0]); })();
  const are = new Set(D12.map(r => r[0])), toate = new Set([...are, ...alte]); D12.forEach(r => { assert.equal(r.length, 12, r[0]); });
  /* textele din cod: șiruri care încep cu literă mare și au spațiu ori punctuație de propoziție */
  const siruri = s => [...s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map(m => m[1]).filter(x => /^[A-ZĂÂÎȘȚ][a-zăâîșț]/.test(x) && /[ .…?]/.test(x) && !/[<>{};=]/.test(x));
  const lipsa = [], ALTELE = /^(Content-Type|Mozilla|Inter |Email confirmat: $|Linkul ajunge la $|Linkul tocmai a plecat|Trimite din nou în $|A apărut o eroare \($|Domeniul pare incomplet \(ex: $|Ai vrut $|Numele „$)/;
  const cauta = (f, set, s = citeste(f)) => siruri(s).filter(t => !set.has(t) && !ALTELE.test(t)).forEach(t => lipsa.push(f + ': ' + t));
  cauta('web/cont/cont.js', are); cauta('app/src/main/assets/account-mail.js', are); cauta('app/src/main/assets/account-verify.js', toate);
  const w = citeste('web/shell.js'); cauta('web/shell.js', toate, w.slice(0, w.indexOf('async function google()')));
  for (const m of HTML.matchAll(/data-t[^>]*>([^<]+)</g)) if (!are.has(m[1].trim())) lipsa.push('public/cont/index.html: ' + m[1]);
  const u = citeste('app/src/main/assets/utils.js'); cauta('utils.js', are, u.slice(u.indexOf('window.rgEmailCheck'), u.indexOf('window.rgPassCheck') + 1200));
  assert.deepEqual(lipsa, []); ok(`${D12.length} texte în 12 limbi; niciun text al contului fără traducere`); }
{ await idt('sendOobCode', { requestType: 'PASSWORD_RESET', email: 'dan@gmail.com' }); const c = (await coduri('PASSWORD_RESET', 'dan@gmail.com'))[0], COL = ['ro', 'en', 'it', 'es', 'de', 'pt', 'ru', 'zh', 'fr', 'tr', 'bg', 'cs'], in_ = (t, l) => D12.find(r => r[0] === t)[COL.indexOf(l)];
  for (const l of COL) { const p = await pagina(link(c, { zh: 'zh-CN', pt: 'pt-PT' }[l] || l)); assert.equal(p.vede('titlu'), in_('Alege parola nouă', l)); assert.equal(p.document.documentElement.lang, l); p.scrie('parola', '123'); await p.apasa(); assert.equal(p.vede('eroare'), in_('Parola trebuie să aibă minim 6 caractere.', l)); }
  const p = await pagina(SITE + '/cont/', { limba: 'de-DE' }); p.scrie('email', 'ana@gmail.com'); await p.apasa(); assert.match(p.vede('da'), /^Erneut senden in \d+ s$/); assert.equal(p.cereri[0].limba, 'de'); assert.equal((await pagina(SITE + '/cont/', { limba: 'ja' })).document.documentElement.lang, 'en'); ok('pagina, erorile, numărătoarea și emailul vin în limba omului'); }

console.log('Ce ajunge la alți oameni (firestore.rules, cu jetoane reale):');
const DB = 'projects/demo-rgdbet/databases/(default)/documents', FS = `http://${HOST}/v1/${DB}`; await fetch(`http://${HOST}/emulator/v1/${DB}`, { method: 'DELETE' });
const enc = v => v === null || v === undefined ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'string' ? { stringValue: v } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: fields(v) } };
const fields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const scrie = (jeton, ...w) => post(FS + ':commit', { writes: w }, { Authorization: 'Bearer ' + jeton });
const nou = (p, d) => ({ update: { name: `${DB}/${p}`, fields: fields(d) }, currentDocument: { exists: false } }), pune = (p, d) => ({ update: { name: `${DB}/${p}`, fields: fields(d) }, updateMask: { fieldPaths: Object.keys(d) }, currentDocument: { exists: true } }), sterge = p => ({ delete: `${DB}/${p}` });
const muta = (p, camp, ce, v) => ({ transform: { document: `${DB}/${p}`, fieldTransforms: [{ fieldPath: camp, [ce]: ce === 'increment' ? enc(v) : { values: [enc(v)] } }] }, currentDocument: { exists: true } });
const da = async (ce, jeton, ...w) => { await scrie(jeton, ...w).catch(e => assert.fail(`${ce}: ${e.message.slice(0, 160)}`)); }, nu = async (ce, jeton, ...w) => { await assert.rejects(scrie(jeton, ...w), /PERMISSION_DENIED|false for|evaluation error|Null value|Property/i, ce); };
const om = async nume => { const c = await cont(nume + '@gmail.com'); await da('numele ' + nume, c.idToken, nou('usernames/' + nume, { uid: c.localId, username: nume, createdAt: 1 }), nou('uids/' + c.localId, { name: nume, display: nume, createdAt: 1 })); return Object.assign(c, { nume }); };
/* ca în viața reală: linkul din email, butonul de pe pagină, apoi un jeton nou */
const confirma = async c => { await idt('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: c.idToken }); const p = await pagina(link((await coduri('VERIFY_EMAIL', c.nume + '@gmail.com'))[0])); await p.apasa(); assert.equal(p.vede('titlu'), 'Adresa este confirmată'); };
const [mia, leo, ion] = await Promise.all(['mia', 'leo', 'ion'].map(om)); await confirma(leo); const vechi = leo.idToken; leo.idToken = await jetonNou(leo);
const postare = (c, id, o) => nou('shared_feed/' + id, { id, author: c.nume, postedAt: 1, text: 'salut', image: null, tickets: [], repostOf: null, likes: [], dislikes: [], comments: [], shareCount: 0, uid: c.localId, ...o });
const mesaj = (c, catre, o) => nou('chat_messages/m' + Math.random().toString(36).slice(2), { cid: [c.nume, catre.nume].sort().join('::'), from: c.nume, to: catre.nume, text: 'salut', ts: 1, read: false, isSystem: false, type: 'text', data: null, reactions: {}, uid: c.localId, participantUids: [c.localId, catre.localId], ...o });
const cerere = (c, catre, id) => nou('friend_requests/' + id, { from: c.nume, to: catre.nume, status: 'pending', ts: 1, fromName: c.nume, fromUid: c.localId, toUid: catre.localId });
const comm = (c, id, o) => ({ id, author: c.nume, text: 'bravo', date: 1, ...o });
await da('postare', leo.idToken, postare(leo, 'p1')); await nu('jeton vechi', vechi, postare(leo, 'p0')); ok('adresă confirmată: postarea trece, după ce aplicația cere un jeton nou');
const fapte = () => Object.entries({ postare: postare(mia, 'p2'), comentariu: muta('shared_feed/p1', 'comments', 'appendMissingElements', comm(mia, 'c1')), apreciere: muta('shared_feed/p1', 'likes', 'appendMissingElements', 'mia'), distribuire: muta('shared_feed/p1', 'shareCount', 'increment', 1),
    'înregistrarea distribuirii': nou('social_shares/s1', { postId: 'p1', user: 'mia', newPostId: 'x', at: 1 }), 'link public': nou('shared_tickets/tk_1_mia', { id: 'tk_1_mia', author: 'mia', postedAt: 1, tickets: [], uid: mia.localId }), mesaj: mesaj(mia, leo), 'mesaj către un nume fără cont': mesaj(mia, { nume: 'viitor' }, { participantUids: [mia.localId], pending: true }), 'cerere de prietenie': cerere(mia, leo, 'f1'), 'scrie…': nou('typing_status/leo::mia_mia', { isTyping: true, ts: 1 }) });
{ for (const [ce, w] of fapte()) await nu(ce, mia.idToken, w); ok('adresă neconfirmată: nicio postare, niciun comentariu, mesaj, cerere, apreciere sau link public'); }
{ const t = mia.idToken, M = (d => d.getUTCFullYear() * 100 + d.getUTCMonth() + 1)(new Date()); await da('bilete', t, nou('ticket_usage/' + mia.localId, { month: M, used: 1, total: 1 }), nou('user_data/' + mia.localId, { rgb_bets: [{ id: 1 }] })); await da('profil', t, nou('users/mia', { username: 'mia', usernameLower: 'mia', uid: mia.localId, xp: 10 }));
  await da('blocare', t, nou(`blocks/${mia.localId}_${ion.localId}`, { by: mia.localId, target: ion.localId, name: 'ion', ts: 1 })); await da('raport', t, nou('reports/r1', { type: 'post', postId: 'p1', author: 'leo', reporterUid: mia.localId, reason: 'spam', ts: 1 }));
  await da('cerere primită', leo.idToken, cerere(leo, mia, 'f2')); await da('acceptare', t, pune('friend_requests/f2', { status: 'accepted' })); ok('fără confirmare merg: biletele, profilul, blocarea, raportarea, acceptarea unei cereri'); }
{ await scrie('owner', postare(mia, 'veche', { likes: ['mia', 'leo'], comments: [comm(mia, 'c1'), comm(leo, 'c2')] }), postare(leo, 'veche2', { likes: ['mia'], comments: [comm(leo, 'c3'), comm(mia, 'c4')], reactions: { mia: 'x' } })); const t = mia.idToken;
  await da('apreciere retrasă', t, muta('shared_feed/veche2', 'likes', 'removeAllFromArray', 'mia')); await da('comentariul meu', t, muta('shared_feed/veche2', 'comments', 'removeAllFromArray', comm(mia, 'c4'))); await nu('reacție schimbată', t, pune('shared_feed/veche2', { reactions: { mia: 'y' } })); await da('postarea mea', t, sterge('shared_feed/veche')); ok('fără confirmare îți poți șterge în continuare aprecierile, comentariile și postările'); }

await confirma(mia); mia.idToken = await jetonNou(mia); for (const [ce, w] of fapte()) await da(ce, mia.idToken, w); ok('exact aceleași acțiuni trec imediat după confirmare');
await confirma(ion); ion.idToken = await jetonNou(ion); await da('comentarii', leo.idToken, muta('shared_feed/p1', 'comments', 'appendMissingElements', comm(leo, 'a'))); await da('comentarii', ion.idToken, muta('shared_feed/p1', 'comments', 'appendMissingElements', comm(ion, 'b')));
await nu('comentariul altuia', ion.idToken, muta('shared_feed/p1', 'comments', 'removeAllFromArray', comm(leo, 'a'))); await da('comentariul meu', ion.idToken, muta('shared_feed/p1', 'comments', 'removeAllFromArray', comm(ion, 'b'))); await da('din nou', ion.idToken, muta('shared_feed/p1', 'comments', 'appendMissingElements', comm(ion, 'b2')));
await da('autorul postării', leo.idToken, muta('shared_feed/p1', 'comments', 'removeAllFromArray', comm(ion, 'b2'))); ok('comentariul altcuiva îl șterge doar cine l-a scris sau autorul postării');
await nu('în numele altuia', ion.idToken, muta('shared_feed/p1', 'comments', 'appendMissingElements', comm(leo, 'z'))); await nu('câmp în plus', ion.idToken, muta('shared_feed/p1', 'comments', 'appendMissingElements', comm(ion, 'z', { x: 1 }))); await nu('text prea lung', ion.idToken, muta('shared_feed/p1', 'comments', 'appendMissingElements', comm(ion, 'z', { text: 'x'.repeat(501) })));
await nu('autorul inventează un comentariu', leo.idToken, pune('shared_feed/p1', { comments: [comm(leo, 'a'), comm(ion, 'fals')] })); await nu('autorul inventează aprecieri', leo.idToken, pune('shared_feed/p1', { likes: ['ion', 'mia'] })); await nu('autorul rescrie textul', leo.idToken, pune('shared_feed/p1', { text: 'altceva' }));
for (const [ce, o] of Object.entries({ 'aprecieri din start': { likes: ['leo', 'ion'] }, 'comentariu din start': { comments: [comm(ion, 'q')] }, 'al doilea comentariu, fals': { comments: [comm(leo, 'q'), comm(ion, 'r')] }, 'distribuiri din start': { shareCount: 500 } })) await nu(ce, leo.idToken, postare(leo, 'p3', o));
await da('postare făcută fără internet', leo.idToken, postare(leo, 'p3', { likes: ['leo'], comments: [comm(leo, 'q')] })); ok('nimeni nu poate pune cuvinte sau aprecieri în numele altcuiva, nici autorul postării');
const cu = mesaj(leo, ion), M1 = cu.update.name.split('/documents/')[1]; await da('mesaj', leo.idToken, cu); await da('reacție', ion.idToken, pune(M1, { reactions: { ion: '👍' } })); await da('citit', ion.idToken, pune(M1, { read: true }));
await nu('text în loc de reacție', ion.idToken, pune(M1, { reactions: { ion: 'x'.repeat(40) } })); await nu('reacția altuia', ion.idToken, pune(M1, { reactions: { ion: '👍', leo: '👎' } })); await da('anunț de prietenie', leo.idToken, mesaj(leo, ion, { isSystem: true, text: '👋 @leo ți-a trimis o cerere de prietenie!' })); await da('anunț de acceptare', leo.idToken, mesaj(leo, ion, { isSystem: true, text: '🎊 @leo ți-a acceptat cererea!' }));
await nu('mesaj de sistem inventat', leo.idToken, mesaj(leo, ion, { isSystem: true, text: 'Echipa rGdbet: contul tău va fi șters, intră pe rau.example' })); await nu('anunț cu alt nume', leo.idToken, mesaj(leo, ion, { isSystem: true, text: '👋 @mia ți-a trimis o cerere de prietenie!' })); await nu('în numele altuia', leo.idToken, mesaj({ ...leo, nume: 'ion' }, mia)); ok('mesajele merg; un „mesaj de sistem” inventat (înșelăciune) este refuzat');

console.log('Aplicația și fișierele publicate:');
{ /* account-verify.js, cu un cont Firebase care tocmai a fost confirmat în altă parte */
  const w = { localStorage: depozit(), document: { addEventListener() {}, getElementById: () => null, body: { appendChild() { w.deschis = true; } }, createElement: () => ({ style: {}, addEventListener() {}, querySelector: () => null }) }, addEventListener() {}, setInterval: () => 0, clearInterval() {}, console }; w.window = w; vm.createContext(w);
  vm.runInContext(citeste('app/src/main/assets/utils.js') + '\n' + citeste('app/src/main/assets/account-mail.js') + '\n' + citeste('app/src/main/assets/account-verify.js'), w);
  const cu = (jeton, server, eroare) => { const u = { emailVerified: jeton, getIdTokenResult: async () => ({ claims: { email_verified: jeton } }), reload: async () => { if (eroare) throw { code: eroare }; u.emailVerified = server; }, getIdToken: async f => { u.nou = f; } }; w.fbAuth = { currentUser: u }; w.deschis = false; return u; };
  cu(true, true); assert.equal(await w.rgAdresaOk(true), true); let u = cu(false, true); assert.equal(await w.rgAdresaOk(true), true); assert.equal(u.nou, true); cu(false, false); assert.equal(await w.rgAdresaOk(true), false); assert.equal(w.deschis, false); cu(false, false, 'auth/network-request-failed'); assert.equal(await w.rgAdresaOk(true), true); w.fbAuth = { currentUser: null }; assert.equal(await w.rgAdresaOk(true), true); ok('aplicația cere singură un jeton nou după confirmare; fără internet nu blochează'); }
{ const lista = (s, r) => { const m = r.exec(s); assert.ok(m, String(r)); return [...m[1].matchAll(/["']([^"']+)["']/g)].map(x => x[1]).sort(); }, js = citeste('app/src/main/assets/utils.js'), kt = citeste('app/src/main/java/com/rgdbet/app/auth/AuthValidator.kt');
  const a = lista(js, /TEMPORARE = \[([\s\S]*?)\]/), b = lista(js, /COMUNE = \[([\s\S]*?)\]/); assert.ok(a.length > 30 && b.length > 10); assert.deepEqual(a, lista(kt, /DISPOSABLE = setOf\(([\s\S]*?)\n\s*\)/)); assert.deepEqual(b, lista(kt, /COMMON_PASSWORDS = setOf\(([\s\S]*?)\n\s*\)/)); ok('telefonul și site-ul refuză aceleași adrese temporare și aceleași parole'); }
{ const h = JSON.parse(citeste('firebase.json')).hosting.headers.find(x => x.source === '/cont/**').headers, csp = h.find(x => x.key === 'Content-Security-Policy').value; assert.match(csp, /default-src 'none'; script-src 'self'; style-src 'self';/); assert.match(csp, /frame-ancestors 'none'/); assert.equal(h.find(x => x.key === 'Cache-Control').value, 'no-store');
  assert.ok(!/<style|\sstyle=|\son\w+=|<script(?![^>]*\ssrc=)/.test(HTML), 'cod sau stil direct în pagină'); assert.ok(!/\{\{/.test(HTML + citeste('public/cont/cont.js'))); assert.match(HTML, /name="robots" content="noindex/); assert.match(citeste('app/src/main/AndroidManifest.xml'), /android:scheme="rgdbet"/); assert.match(HTML, /href="intent:\/\/deschide#Intent;scheme=rgdbet;package=com\.rgdbet\.app;/); ok('pagina de cont: fără cod străin, fără afișare în alt site, nu rămâne în memoria browserului'); }
console.log(`\nToate cele ${n} verificări au trecut.`);
