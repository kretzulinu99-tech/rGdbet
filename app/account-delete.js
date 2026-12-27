/* account-delete.js — ștergerea datelor din cloud la ștergerea contului (cerință Google Play: ștergere în aplicație).
   Șterge, pentru uid-ul curent: copia de siguranță, tokenurile push, postările și biletele partajate, cererile de prietenie,
   mesajele trimise, profilul public, revendicarea numelui și, la final, contul Firebase. Local-only (fără cont cloud): nu face nimic. */
(function () {
  'use strict';
  function cloud() { try { return (typeof fbAuth !== 'undefined' && fbAuth && fbAuth.currentUser && typeof fbDb !== 'undefined' && fbDb) ? { u: fbAuth.currentUser, db: fbDb } : null; } catch (e) { return null; } }

  async function wipeQuery(q) {
    var snap = await q.get(), n = 0, docs = snap.docs;
    for (var i = 0; i < docs.length; i += 20) {
      await Promise.all(docs.slice(i, i + 20).map(function (d) { return d.ref.delete().then(function () { n++; }, function () {}); }));
    }
    return n;
  }
  /* delete pe un document care poate să nu mai existe / să nu fie permis: erorile nu opresc procesul */
  function tryDel(ref, warn, label) { return ref.delete().catch(function (e) { if (!e || e.code !== 'permission-denied') warn.push(label + ': ' + ((e && e.code) || 'eroare')); }); }

  window.rgCloudDeleteAccount = async function (username) {
    var c = cloud();
    if (!c) return { ok: true, local: true };
    var uid = c.u.uid, db = c.db, name = String(username || '').toLowerCase(), warn = [];
    try {
      /* Firebase cere autentificare recentă (5 min) la ștergerea contului: verificăm ÎNAINTE, ca să nu rămână contul fără date */
      var tk = await c.u.getIdTokenResult();
      if (Date.now() - new Date(tk.authTime).getTime() > 270000)
        return { ok: false, reauth: true, message: 'Din motive de securitate, ieși din cont, intră din nou și repetă ștergerea în cel mult 4 minute. Nu s-a șters nimic încă.' };
      var own = await db.collection('uids').doc(uid).get();
      if (own.exists && own.data().name) name = own.data().name;   /* numele real din cloud (fără spații/diacritice) */
      await tryDel(db.collection('user_data').doc(uid), warn, 'user_data');
      await tryDel(db.collection('push_tokens').doc(uid), warn, 'push_tokens');
      var qs = [
        db.collection('shared_feed').where('uid', '==', uid),
        db.collection('shared_tickets').where('uid', '==', uid),
        db.collection('friend_requests').where('fromUid', '==', uid),
        db.collection('friend_requests').where('toUid', '==', uid),
        db.collection('chat_messages').where('uid', '==', uid),
        db.collection('blocks').where('by', '==', uid)
      ];
      if (name) qs.push(db.collection('social_shares').where('user', '==', name));
      for (var i = 0; i < qs.length; i++) { try { await wipeQuery(qs[i]); } catch (e) { warn.push('interogare ' + i + ': ' + ((e && e.code) || 'eroare')); } }
      if (name) await tryDel(db.collection('users').doc(name), warn, 'profil');   /* înainte de uids/{uid}: regula verifică numele */
      if (name) await tryDel(db.collection('usernames').doc(name), warn, 'nume');
      await tryDel(db.collection('uids').doc(uid), warn, 'uids');
      await tryDel(db.collection('users').doc(uid), warn, 'cont');
      await tryDel(db.collection('ticket_usage').doc(uid), warn, 'contor bilete');   /* după user_data și uids: așa cere regula */
      await c.u.delete();
      return { ok: true, warnings: warn };
    } catch (e) {
      if (e && e.code === 'auth/requires-recent-login') return { ok: false, reauth: true, message: 'Din motive de securitate, reautentifică-te (ieși din cont și intră din nou), apoi repetă ștergerea contului. Datele din cloud au fost deja șterse.' };
      return { ok: false, message: 'Contul nu a putut fi șters acum (' + ((e && (e.code || e.message)) || 'eroare') + '). Verifică conexiunea și încearcă din nou.' };
    }
  };
})();
