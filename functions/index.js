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
