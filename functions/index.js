/* ═══════════════════════════════════════════════════════════════
   Cloud Functions — notificări push (FCM)
   • mesaj nou 1-la-1            → notificare către destinatar
   • cerere de prietenie nouă    → notificare către destinatar
   • cerere de prietenie acceptată → notificare către cel care a trimis-o
   • raport nou de conținut      → notificare către administratori (ADMIN_UIDS)
   Mesajele FCM sunt „data-only"; aplicația Android le afișează (RgdbetMessagingService).
   Regiunea europe-west1 se potrivește cu baza Firestore (eur3).
═══════════════════════════════════════════════════════════════ */
'use strict';

const { onDocumentCreated, onDocumentUpdated } = require('firebase-functions/v2/firestore');
const logger = require('firebase-functions/logger');
const admin = require('firebase-admin');

admin.initializeApp();
const db = admin.firestore();

const OPTS = { region: 'europe-west1', retry: false };
const DEAD = new Set(['messaging/registration-token-not-registered', 'messaging/invalid-registration-token']);

/** Trimite o notificare tuturor dispozitivelor unui utilizator și curăță tokenurile expirate. */
async function pushToUid(uid, { title, body, type }) {
  if (!uid) return;
  const ref = db.collection('push_tokens').doc(uid);
  const snap = await ref.get();
  const tokens = (snap.exists && Array.isArray(snap.data().tokens)) ? snap.data().tokens.filter(t => typeof t === 'string' && t) : [];
  if (!tokens.length) return;

  const res = await admin.messaging().sendEachForMulticast({
    tokens,
    data: { title: String(title).slice(0, 80), body: String(body).slice(0, 200), type: String(type) },
    android: { priority: 'high', ttl: 24 * 3600 * 1000 }
  });

  const dead = [];
  res.responses.forEach((r, i) => { if (!r.success && r.error && DEAD.has(r.error.code)) dead.push(tokens[i]); });
  if (dead.length) await ref.update({ tokens: admin.firestore.FieldValue.arrayRemove(...dead) });
  logger.info('push', { uid, type, sent: res.successCount, failed: res.failureCount, cleaned: dead.length });
}

function preview(m) {
  if (m.type === 'image') return '📷 Imagine';
  if (m.type === 'ticket') return '🎫 Bilet partajat';
  return String(m.text || '').slice(0, 120) || 'Mesaj nou';
}

exports.onNewMessage = onDocumentCreated({ ...OPTS, document: 'chat_messages/{id}' }, async (event) => {
  const m = event.data && event.data.data();
  if (!m || m.isSystem) return;
  // participantUids = [expeditor, destinatar]; mesajele „în așteptare" (destinatar neactivat) nu au încă destinatar
  const to = Array.isArray(m.participantUids) && m.participantUids.length === 2 ? m.participantUids[1] : null;
  if (!to || to === m.uid) return;
  await pushToUid(to, { title: '💬 @' + (m.from || 'mesaj nou'), body: preview(m), type: 'message' });
});

exports.onNewFriendRequest = onDocumentCreated({ ...OPTS, document: 'friend_requests/{id}' }, async (event) => {
  const r = event.data && event.data.data();
  if (!r || r.status !== 'pending' || !r.toUid) return;
  await pushToUid(r.toUid, { title: '🤝 Cerere de prietenie', body: '@' + (r.fromName || r.from || 'cineva') + ' ți-a trimis o cerere de prietenie', type: 'friend' });
});

exports.onFriendRequestAccepted = onDocumentUpdated({ ...OPTS, document: 'friend_requests/{id}' }, async (event) => {
  const before = event.data && event.data.before.data();
  const after = event.data && event.data.after.data();
  if (!before || !after || before.status === 'accepted' || after.status !== 'accepted' || !after.fromUid) return;
  await pushToUid(after.fromUid, { title: '🎉 Cerere acceptată', body: '@' + (after.to || 'cineva') + ' ți-a acceptat cererea de prietenie', type: 'friend' });
});


/* Raport nou de conținut (reports/{id}): te anunță, ca să-l verifici repede (cerință Google Play: moderare).
   • push către conturile din ADMIN_UIDS (variabilă în functions/.env, UID-uri Firebase separate prin virgulă);
   • log de nivel WARNING „content_report" — poți crea o alertă în Cloud Logging/Monitoring (email) pe acest mesaj. */
exports.onNewReport = onDocumentCreated({ ...OPTS, document: 'reports/{id}' }, async (event) => {
  const r = event.data && event.data.data();
  if (!r) return;
  logger.warn('content_report', { id: event.params.id, type: r.type, author: r.author, reason: r.reason, postId: r.postId });
  const admins = String(process.env.ADMIN_UIDS || '').split(',').map(s => s.trim()).filter(Boolean);
  await Promise.all(admins.map(uid => pushToUid(uid, {
    title: '🚩 Raport nou',
    body: (r.type === 'post' ? 'Postare' : 'Utilizator') + ' @' + String(r.author || '?') + ' · motiv: ' + String(r.reason || '?'),
    type: 'report'
  })));
});


/* ═══════════════ ABONAMENT PREMIUM — verificare pe server (bifa albastră) ═══════════════
   Aplicația trimite tokenul de achiziție după ce Google Play Billing îl confirmă; funcția îl verifică la Google Play
   (Android Publisher API, subscriptionsv2), potrivește contul (obfuscatedExternalAccountId = sha256("rgdbet:"+uid)) și scrie
   `pro` în profilul public users/{nume} cu Admin SDK. Clienții NU pot scrie `pro` (firestore.rules), deci bifa nu poate fi falsificată.
   Configurare unică: activează „Google Play Android Developer API" în Google Cloud și, în Play Console → Setări → Acces API,
   dă contului de serviciu al funcțiilor (PROJECT_ID@appspot.gserviceaccount.com) permisiunea „Vizualizează date financiare". */
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const functionsV1 = require('firebase-functions/v1');
const crypto = require('crypto');

const PLAY_PACKAGE = 'com.rgdbet.app', PLAY_PRODUCT = 'rgdbet_premium';
const LIVE_STATES = new Set(['SUBSCRIPTION_STATE_ACTIVE', 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD', 'SUBSCRIPTION_STATE_CANCELED']);   /* „canceled" = acces până la expirare */

function accountTag(uid) { return crypto.createHash('sha256').update('rgdbet:' + uid).digest('hex').slice(0, 48); }

async function playLookup(token) {
  const { google } = require('googleapis');
  const auth = new google.auth.GoogleAuth({ scopes: ['https://www.googleapis.com/auth/androidpublisher'] });
  const api = google.androidpublisher({ version: 'v3', auth });
  const r = await api.purchases.subscriptionsv2.get({ packageName: PLAY_PACKAGE, token });
  return r.data;
}

/** → { active, expiresAt(ms) } pentru un răspuns Google Play și contul cerut. */
function evaluateSubscription(data, uid) {
  const item = (data.lineItems || []).find(li => li.productId === PLAY_PRODUCT);
  const ext = data.externalAccountIdentifiers && data.externalAccountIdentifiers.obfuscatedExternalAccountId;
  const expiresAt = item && item.expiryTime ? Date.parse(item.expiryTime) : 0;
  const active = !!item && ext === accountTag(uid) && LIVE_STATES.has(data.subscriptionState) && expiresAt > Date.now();
  return { active, expiresAt: active ? expiresAt : 0 };
}

/** Scrie starea (premium_status, premium_tokens — doar server) și steagul public `pro` din profilul utilizatorului. */
async function applyPremium(uid, active, expiresAt, token) {
  const batch = db.batch();
  batch.set(db.collection('premium_status').doc(uid), { active, expiresAt, checkedAt: Date.now() });
  if (active && token) batch.set(db.collection('premium_tokens').doc(uid), { token, at: Date.now() });
  else batch.delete(db.collection('premium_tokens').doc(uid));
  await batch.commit();
  const own = await db.collection('uids').doc(uid).get();
  const name = own.exists ? own.data().name : null;
  if (name) { try { await db.collection('users').doc(name).update({ pro: active }); } catch (e) { logger.warn('pro flag', { name, code: e.code }); } }
}

exports.verifyPremium = onCall({ ...OPTS, region: 'europe-west1' }, async (request) => {
  const uid = request.auth && request.auth.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Autentifică-te.');
  const token = request.data && typeof request.data.token === 'string' ? request.data.token.slice(0, 4096) : null;
  if (!token) { await applyPremium(uid, false, 0, null); return { active: false }; }
  let res;
  try { res = evaluateSubscription(await playLookup(token), uid); }
  catch (e) { logger.error('verifyPremium', { code: e.code, msg: e.message }); throw new HttpsError('unavailable', 'Verificarea abonamentului nu este disponibilă acum.'); }
  await applyPremium(uid, res.active, res.expiresAt, token);
  return { active: res.active, expiresAt: res.expiresAt };
});

/* la fiecare oră: reverifică abonamentele care expiră în curând (reînnoire) sau au expirat, ca bifa să rămână corectă fără ca utilizatorul să deschidă aplicația */
exports.premiumRecheck = onSchedule({ region: 'europe-west1', schedule: 'every 60 minutes', retryCount: 0 }, async () => {
  const soon = Date.now() + 2 * 3600 * 1000;
  const snap = await db.collection('premium_status').where('expiresAt', '<=', soon).limit(200).get();
  for (const d of snap.docs) {
    if (d.data().active !== true) continue;
    const uid = d.id;
    try {
      const t = await db.collection('premium_tokens').doc(uid).get();
      const token = t.exists ? t.data().token : null;
      const res = token ? evaluateSubscription(await playLookup(token), uid) : { active: false, expiresAt: 0 };
      await applyPremium(uid, res.active, res.expiresAt, token);
    } catch (e) { logger.warn('premiumRecheck', { uid, msg: e.message }); }
  }
});

/* ștergerea contului: curăță și datele de abonament (clienții nu au acces la aceste colecții) */
exports.cleanupPremiumOnDelete = functionsV1.region('europe-west1').auth.user().onDelete(async (user) => {
  await Promise.all(['premium_status', 'premium_tokens', 'ticket_usage'].map(c => db.collection(c).doc(user.uid).delete()));
});

/* ── rezultatele meciurilor pentru validarea automată a biletelor ──
   O singură descărcare pentru toți utilizatorii: results/{AAAA-LL-ZZ} = { at, data: JSON [[id, ora, ligă, gazde, oaspeți, stare, pg, po, g, o]] }.
   Nu se trimite nimic despre utilizatori. Planul gratuit API-Football: 100 de cereri/zi și doar ieri–mâine; aici se folosesc cel mult ~64.
   Cheia: firebase functions:secrets:set API_FOOTBALL_KEY */
const { onSchedule: programat } = require('firebase-functions/v2/scheduler');
const { defineSecret } = require('firebase-functions/params');
const API_FOOTBALL_KEY = defineSecret('API_FOOTBALL_KEY');

const curat = s => String(s || '').replace(/[<>&"]/g, ' ').slice(0, 60);
const scor = v => Number.isInteger(v) ? v : null;

exports.fetchResults = programat({ region: 'europe-west1', schedule: 'every 30 minutes', retryCount: 0, secrets: [API_FOOTBALL_KEY] }, async () => {
  for (const off of [0, -1, 1]) {
    const day = new Date(Date.now() + off * 86400000).toISOString().slice(0, 10), ref = db.collection('results').doc(day);
    if (off) { const old = await ref.get(); if (old.exists && Date.now() - old.data().at < 3 * 3600000) continue; }   // ieri și mâine: o dată la 3 ore
    const res = await fetch(`https://v3.football.api-sports.io/fixtures?date=${day}`, { headers: { 'x-apisports-key': API_FOOTBALL_KEY.value() } });
    const body = res.ok ? await res.json() : null;
    const errors = body && body.errors && Object.keys(body.errors).length ? body.errors : null;
    if (!body || errors || !Array.isArray(body.response)) { logger.warn('fetchResults', { day, status: res.status, errors }); continue; }   // păstrăm ce aveam
    const list = body.response.map(m => [m.fixture.id, m.fixture.date, curat(`${m.league.country} · ${m.league.name}`), curat(m.teams.home.name), curat(m.teams.away.name), m.fixture.status.short,
      scor(m.score.halftime.home), scor(m.score.halftime.away), scor(m.score.fulltime.home), scor(m.score.fulltime.away)]);
    let data = JSON.stringify(list);
    while (Buffer.byteLength(data) > 900000) { list.length = Math.floor(list.length * 0.9); data = JSON.stringify(list); }   // limita unui document
    await ref.set({ at: Date.now(), data });
  }
});
