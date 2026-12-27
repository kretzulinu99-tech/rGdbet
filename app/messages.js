/* ═══════════════════════════════════════════════════════════════
   messages.js — Sistem Mesagerie "Apex Instant" (Facebook Style)
   v4.0 — repararea completă:
   • chat live corect (orderBy + limitToLast), derulare la ultimul mesaj, fără salturi la reacții
   • cereri de prietenie complete (trimite / acceptă / refuză / anulează / șterge) cu ascultare live
   • căutare utilizatori în cloud, profiluri publice (social-sync.js)
   • tot conținutul din cloud este escapat; imaginile nu mai umplu localStorage
═══════════════════════════════════════════════════════════════ */
'use strict';

function convId(a, b) {
  return [String(a).toLowerCase(), String(b).toLowerCase()].sort().join('::');
}

/* ── helperi ── */
const _safeName = (s) => (window.rgSafeUser ? rgSafeUser(s) : String(s || '').replace(/[^A-Za-z0-9_.\-]/g, '').slice(0, 32));
const _esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const _safeId = (s) => String(s == null ? '' : s).replace(/[^A-Za-z0-9_\-]/g, '');
function _pub(name) {
  const k = String(name || '').toLowerCase();
  return (window.rgPublicUser && rgPublicUser(k)) || ((typeof getUsers === 'function' ? getUsers() : {})[k]) || null;
}
function _avatarOf(name) { const u = _pub(name); return renderAvatarContent(u && u.avatar); }
/* numele afișat: cu literele din profil (nu cele mici din id-ul conversației) */
function _disp(name) { const u = _pub(name); return _esc((u && u.username) || name); }
/* numele cu spații/diacritice (ex. cont nativ „calin alexandru”) → forma sigură folosită în cloud */
function _me() { const u = typeof getCurrentUser === 'function' ? getCurrentUser() : null; if (!u || !u.username) return u; const sn = _safeName(u.username); return sn && sn !== u.username ? Object.assign({}, u, { username: sn }) : u; }
function _meKey() { const m = _me(); return m && m.username ? m.username.toLowerCase() : null; }
/* utilizatori blocați (ugc-safety.js): nu văd mesajele/cererile lor și nu le pot scrie */
function _isBl(name) { return !!(window.rgBlockedUsers && rgBlockedUsers.isBlocked(_safeName(name))); }
function _otherOf(cid, myKey) { const p = String(cid || '').split('::'); return p[0] === myKey ? p[1] : p[0]; }
function _msgPageVisible() { return document.body.getAttribute('data-page') === 'messages'; }

/* mesajele păstrate local nu mai conțin imaginile (base64 depășea cota localStorage) */
function _slimMsg(m) {
  if (m && m.type === 'image' && m.data && String(m.id || '').indexOf('local_') !== 0) { const c = Object.assign({}, m); c.data = null; return c; }
  return m;
}
function _storeConv(store, cid, arr, keep) {
  store[cid] = arr.slice(-(keep || 200)).map(_slimMsg);
}
function _saveMsgs(store) {
  try { saveMessages(store); }
  catch (e) { /* cotă plină: păstrăm doar ultimele 40 de mesaje / conversație */
    try { Object.keys(store).forEach(c => { store[c] = (store[c] || []).slice(-40); }); saveMessages(store); } catch (e2) {}
  }
}

/* ═══ CERERI PRIETENIE (live) ═══════════════════════════════ */
const FR = { recv: {}, sent: {}, friends: [], recvReady: false, sentReady: false, ready: false, unsubs: [], for: null };

window.rgFriendState = function (name) {
  const k = _safeName(name).toLowerCase(), me = _meKey();
  if (!k || !me) return 'none';
  if (k === me) return 'self';
  const isFriend = FR.ready ? FR.friends.includes(k) : (getFriends()[me] || []).includes(k);
  if (isFriend) return 'friends';
  if (FR.sent[k] && FR.sent[k].status === 'pending') return 'sent';
  if (FR.recv[k] && FR.recv[k].status === 'pending') return 'received';
  return 'none';
};
function frPendingCount() { return Object.keys(FR.recv).filter(k => FR.recv[k].status === 'pending' && !_isBl(k)).length; }

function frStop() {
  FR.unsubs.forEach(u => { try { u(); } catch (e) {} });
  FR.unsubs = []; FR.recv = {}; FR.sent = {}; FR.friends = []; FR.recvReady = FR.sentReady = FR.ready = false; FR.for = null;
}
function frPersist() {
  const set = new Set();
  Object.keys(FR.recv).forEach(f => { if (FR.recv[f].status === 'accepted') set.add(f); });
  Object.keys(FR.sent).forEach(t => { if (FR.sent[t].status === 'accepted') set.add(t); });
  FR.friends = Array.from(set);
  FR.ready = FR.recvReady && FR.sentReady;
  if (FR.ready && FR.for) {
    try {
      const f = getFriends(); f[FR.for] = FR.friends.slice(); saveFriends(f);
      const rq = getFriendReqs();
      rq[FR.for] = Object.keys(FR.recv).map(k => ({ from: k, to: FR.for, status: FR.recv[k].status, ts: FR.recv[k].ts }));
      saveFriendReqs(rq);
    } catch (e) {}
  }
}
function frChanged() {
  frPersist();
  updateMsgBadge();
  if (_msgPageVisible() && !_activeConv) {
    const pg = document.getElementById('page-messages'), m = _me();
    if (pg && m) { renderInboxView(pg, m); msgPaintCloud(); }
  }
  const box = document.getElementById('pv-friend');
  if (box && typeof window.rgPvFriend === 'function') window.rgPvFriend(box.dataset.user);
}
function msgStartFriendLive() {
  const me = _meKey();
  if (!me || typeof fbDb === 'undefined' || !fbReady || msgCloudState() !== 'on') return;
  if (FR.unsubs.length && FR.for === me) return;
  frStop(); FR.for = me;
  const uid = _myUid(); if (!uid) return;
  const onErr = (e) => console.warn('[Mesaje] prieteni live:', e && (e.code || e.message));
  FR.unsubs.push(fbDb.collection('friend_requests').where('toUid', '==', uid).onSnapshot(snap => {
    const next = {};
    snap.docs.forEach(d => { const x = d.data(), f = _safeName(x.from).toLowerCase(); if (f) next[f] = { id: d.id, status: x.status || 'pending', ts: x.ts || 0 }; });
    const fresh = FR.recvReady ? Object.keys(next).filter(f => next[f].status === 'pending' && !_isBl(f) && !(FR.recv[f] && FR.recv[f].status === 'pending')) : [];
    FR.recv = next; FR.recvReady = true;
    if (fresh.length) { playRecvSnd(); showMsgToast('🤝 @' + fresh[0] + ' ți-a trimis o cerere de prietenie', 'info'); if (document.hidden && typeof window.notifyFriendRequest === 'function') window.notifyFriendRequest(fresh[0]); }
    frChanged();
  }, onErr));
  FR.unsubs.push(fbDb.collection('friend_requests').where('fromUid', '==', uid).onSnapshot(snap => {
    const next = {};
    snap.docs.forEach(d => { const x = d.data(), t = _safeName(x.to).toLowerCase(); if (t) next[t] = { id: d.id, status: x.status || 'pending', ts: x.ts || 0 }; });
    const acc = FR.sentReady ? Object.keys(next).filter(t => next[t].status === 'accepted' && !(FR.sent[t] && FR.sent[t].status === 'accepted')) : [];
    FR.sent = next; FR.sentReady = true;
    if (acc.length) { playRecvSnd(); showMsgToast('🎉 @' + acc[0] + ' ți-a acceptat cererea!', 'success'); }
    frChanged();
  }, onErr));
}

window.sendFriendRequest = async function (toUsername) {
  const me = _me();
  if (!me) { if (typeof authShowScreen === 'function') authShowScreen(); return false; }
  const from = me.username.toLowerCase(), to = _safeName(toUsername).toLowerCase();
  if (!to || from === to) return false;
  if (_isBl(to)) { showMsgToast('L-ai blocat pe @' + to + '. Deblochează-l ca să îi trimiți o cerere.', 'info'); return false; }
  if (!_idOk() && typeof window.rgIdentityUnlock === 'function') await window.rgIdentityUnlock({ force: true });
  if (!(await msgEnsureCloud())) { showMsgToast(_cloudErr(), 'error'); return false; }
  if (!(await _adresaOk())) return false;
  try {
    const q = fbDb.collection('friend_requests'), myUid = _myUid();
    const toUid = await window.rgUidOf(to);
    if (!toUid) { showMsgToast('@' + to + ' nu și-a activat încă contul social (trebuie să se autentifice o dată în aplicație).', 'info'); return false; }
    const [a, b] = await Promise.all([
      q.where('fromUid', '==', myUid).where('to', '==', to).get(),
      q.where('toUid', '==', myUid).where('from', '==', to).get()
    ]);
    if (!a.empty) { showMsgToast(a.docs[0].data().status === 'accepted' ? 'Sunteți deja prieteni' : 'Cerere deja trimisă', 'info'); return true; }
    if (!b.empty) {                                      /* cererea lui exista deja → o acceptăm direct */
      const d = b.docs[0];
      if (d.data().status === 'accepted') { showMsgToast('Sunteți deja prieteni', 'info'); return true; }
      await d.ref.update({ status: 'accepted' });
      showMsgToast('Acum sunteți prieteni cu @' + to + '! 🎉', 'success');
      return true;
    }
    await q.add({ from, to, status: 'pending', ts: Date.now(), fromName: me.username, fromUid: myUid, toUid });
    showMsgToast('Cerere trimisă! 🤝', 'success');
    sendMessage(to, `👋 @${me.username} ți-a trimis o cerere de prietenie!`, true);
    return true;
  } catch (e) {
    console.error('Req error:', e);
    showMsgToast('Cererea nu a putut fi trimisă (' + ((e && e.code) || 'eroare') + ')', 'error');
    return false;
  }
};

window.respondFriendRequest = async function (fromUsername, accept) {
  const me = _me();
  if (!me) return;
  if (!(await msgEnsureCloud())) { showMsgToast(_cloudErr(), 'error'); return; }
  const myKey = me.username.toLowerCase(), fromKey = _safeName(fromUsername).toLowerCase();
  try {
    let ref = FR.recv[fromKey] && FR.recv[fromKey].id ? fbDb.collection('friend_requests').doc(FR.recv[fromKey].id) : null;
    if (!ref) {
      const snap = await fbDb.collection('friend_requests').where('toUid', '==', _myUid()).where('from', '==', fromKey).where('status', '==', 'pending').get();
      if (snap.empty) { showMsgToast('Cererea nu mai există', 'info'); return; }
      ref = snap.docs[0].ref;
    }
    if (accept) {
      await ref.update({ status: 'accepted' });
      sendMessage(fromKey, `🎊 @${me.username} ți-a acceptat cererea!`, true);
      showMsgToast('Acum sunteți prieteni! 🎉', 'success');
    } else {
      await ref.delete();
      showMsgToast('Cerere refuzată', 'info');
    }
  } catch (e) { console.error('Resp error:', e); showMsgToast('Acțiune eșuată (' + ((e && e.code) || 'eroare') + ')', 'error'); }
};

window.cancelFriendRequest = async function (toUsername) {
  const me = _meKey(), to = _safeName(toUsername).toLowerCase();
  if (!me || !to || !(await msgEnsureCloud())) return;
  try {
    const snap = await fbDb.collection('friend_requests').where('fromUid', '==', _myUid()).where('to', '==', to).get();
    await Promise.all(snap.docs.filter(d => d.data().status !== 'accepted').map(d => d.ref.delete()));
    showMsgToast('Cerere anulată', 'info');
  } catch (e) { showMsgToast('Nu s-a putut anula', 'error'); }
};

window.removeFriend = async function (name) {
  const me = _meKey(), other = _safeName(name).toLowerCase();
  if (!me || !other || !(await msgEnsureCloud())) return;
  const ok = window.rgAskConfirm ? await window.rgAskConfirm('Elimini @' + other + ' din prieteni?') : true;
  if (!ok) return;
  try {
    const q = fbDb.collection('friend_requests');
    const myUid = _myUid();
    const [a, b] = await Promise.all([q.where('fromUid', '==', myUid).where('to', '==', other).get(), q.where('toUid', '==', myUid).where('from', '==', other).get()]);
    await Promise.all(a.docs.concat(b.docs).map(d => d.ref.delete()));
    showMsgToast('Prieten eliminat', 'info');
  } catch (e) { showMsgToast('Nu s-a putut elimina', 'error'); }
};

/* butoanele de prietenie din profilul public */
window.rgPvFriend = function (username) {
  const box = document.getElementById('pv-friend'); if (!box) return;
  const u = _safeName(username), st = rgFriendState(u);
  box.dataset.user = u;
  const btn = (cls, ico, label, act) => `<button class="pv-frbtn ${cls}" onclick="${act}"><i class="fa-solid ${ico}"></i> ${label}</button>`;
  let h = '';
  if (_isBl(u)) h = `<button class="pv-frbtn pv-fr-no" data-ugc="unblock" data-au="${u}"><i class="fa-solid fa-ban"></i> BLOCAT · DEBLOCHEAZĂ</button>`;
  else if (st === 'none') h = btn('pv-fr-add', 'fa-user-plus', 'ADAUGĂ PRIETEN', `sendFriendRequest('${u}')`);
  else if (st === 'sent') h = btn('pv-fr-sent', 'fa-clock', 'CERERE TRIMISĂ · ANULEAZĂ', `cancelFriendRequest('${u}')`);
  else if (st === 'received') h = btn('pv-fr-ok', 'fa-check', 'ACCEPTĂ', `respondFriendRequest('${u}',true)`) + btn('pv-fr-no', 'fa-xmark', 'REFUZĂ', `respondFriendRequest('${u}',false)`);
  else if (st === 'friends') h = btn('pv-fr-friend', 'fa-user-check', 'PRIETENI ✓ · ELIMINĂ', `removeFriend('${u}')`);
  box.innerHTML = h;
};

/* ── PERSISTENCE: sincronizare manuală / la deschidere ── */
async function syncFriendsFromFirestore(silent) {
  silent = silent === true;
  const me = _me(); if (!me) return;
  const myKey = me.username.toLowerCase();
  if (!(await msgEnsureCloud())) { if (!silent) showMsgToast(_cloudErr(), 'error'); return; }
  try {
    frStop(); msgStartFriendLive();                       /* repornește ascultarea cererilor/prietenilor */
    const msgs = getMessages();
    const known = new Set(Object.keys(msgs));
    (getFriends()[myKey] || []).forEach(f => known.add(convId(myKey, f)));
    const cids = Array.from(known).filter(c => c.split('::').includes(myKey)).slice(0, 25);
    for (const cid of cids) {
      try {
        const snap = await fbDb.collection('chat_messages').where('participantUids', 'array-contains', _myUid()).where('cid', '==', cid).orderBy('ts', 'desc').limit(30).get();
        _storeConv(msgs, cid, snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.ts || 0) - (b.ts || 0)), 60);
      } catch (e) { console.warn('Sync conv', cid, e && e.code); }
    }
    _saveMsgs(msgs);
    window._msgLastSync = Date.now();
    if (typeof rgPublishProfile === 'function') rgPublishProfile(true);
    if (!silent) showMsgToast('Cont sincronizat!', 'success');
    if (_msgPageVisible() && !_activeConv) buildMessagesPage();
  } catch (e) { console.error('Sync error:', e); if (!silent) showMsgToast('Sincronizare eșuată', 'error'); }
}
window.syncFriendsFromFirestore = syncFriendsFromFirestore;

/* ═══ MESAGERIE "APEX INSTANT" ══════════════════════════════ */
let snd_send = null, snd_recv = null;
function _snd(kind) {
  try {
    if (window.rgbFx && typeof rgbFx.isSound === 'function' && !rgbFx.isSound()) return null;
    if (kind === 'send') return snd_send || (snd_send = new Audio('https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3'));
    return snd_recv || (snd_recv = new Audio('https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3'));
  } catch (e) { return null; }
}

let _msgUnsub = null, _typingUnsub = null, _partnerPresenceUnsub = null;
let _attachedCid = null, _attachingCid = null;
let _isOtherTyping = false;
let _typingTimeout = null;
let _activeConv = null;

function playSendSnd() { const a = _snd('send'); if (a) a.play().catch(() => {}); }
function playRecvSnd() { const a = _snd('recv'); if (a) a.play().catch(() => {}); }

window.sendMessage = async function (toUsername, text, isSystem = false, extra = null) {
  const r = await _sendMessage(toUsername, text, isSystem, extra); return r === 'fail' ? false : r;
};
async function _sendMessage(toUsername, text, isSystem, extra) {
  window._msgLastErr = null;
  const me = _me();
  if (!me || (!text?.trim() && !extra)) return false;

  const from = me.username.toLowerCase();
  const to = _safeName(toUsername).toLowerCase();
  if (!to) return false;
  if (_isBl(to)) { if (!isSystem) showMsgToast('L-ai blocat pe @' + to + '. Deblochează-l ca să îi scrii.', 'info'); return false; }
  const cid = convId(from, to);

  const msgData = {
    cid, from, to,
    text: (text || '').trim().slice(0, 1000),
    ts: Date.now(),
    read: false,
    isSystem: !!isSystem,
    type: extra?.type || 'text',
    data: extra?.data || null,
    reactions: {},
    uid: _myUid(),
    participantUids: null
  };

  if (msgCloudState() !== 'on' && navigator.onLine !== false) await msgEnsureCloud();
  if (!_idOk() && !isSystem && typeof window.rgIdentityUnlock === 'function') { await window.rgIdentityUnlock({ force: true }); await msgEnsureCloud(); }
  if (typeof fbDb !== 'undefined' && fbReady && msgCloudState() === 'on') {
    if (!(await _adresaOk(isSystem))) return false;
    try {
      const toUid = await window.rgUidOf(to);
      msgData.uid = _myUid();                      /* după activarea contului social uid-ul s-a schimbat */
      if (!toUid) {
        /* destinatarul nu și-a activat încă contul social: mesajul așteaptă și ajunge la el când se activează */
        msgData.participantUids = [msgData.uid]; msgData.pending = true;
        if (!isSystem) showMsgToast('✓ Trimis · @' + to + ' îl primește la activare', 'success');
      } else msgData.participantUids = [msgData.uid, toUid];
      await fbDb.collection('chat_messages').add(msgData);
      if (!isSystem) playSendSnd();
      return true;
    } catch (e) {
      console.error('[Firestore] Eroare trimitere:', e);
      window._msgLastErr = (e && (e.code || e.message)) || 'unknown';
      if (!isSystem) showMsgToast('Trimitere eșuată (' + window._msgLastErr + ')', 'error');
      return 'fail';
    }
  }
  if (!isSystem) showMsgToast(_idOk() ? 'Salvat doar local — celălalt utilizator nu îl primește (fără conexiune)' : 'Salvat doar local — activează contul social (apasă „Doar local") ca mesajul să ajungă la celălalt.', 'info');
  try {
    const all = getMessages(); const arr = all[cid] || [];
    arr.push({ ...msgData, id: 'local_' + msgData.ts + '_' + Math.random().toString(36).slice(2, 7) });
    all[cid] = arr.slice(-200); _saveMsgs(all);
    if (!isSystem) playSendSnd();
    if (_activeConv && convId(me.username, _activeConv) === cid) updateChatUIWithFirestoreMessages(getMessages()[cid] || [], from, true);
    return true;
  } catch (e) { return false; }
}

/* ── TYPING INDICATOR ── */
window.msgHandleTyping = function () {
  const me = _me();
  if (!me || !_activeConv || typeof fbDb === 'undefined' || !fbReady || msgCloudState() !== 'on') return;
  const cid = convId(me.username, _activeConv);
  const ref = fbDb.collection('typing_status').doc(`${cid}_${me.username.toLowerCase()}`);
  const now = Date.now();
  clearTimeout(_typingTimeout);
  _typingTimeout = setTimeout(() => { ref.set({ isTyping: false, ts: Date.now() }, { merge: true }).catch(() => {}); }, 2000);
  if (now - (window._msgTypingLast || 0) < 1500) return;
  window._msgTypingLast = now;
  ref.set({ isTyping: true, ts: now }, { merge: true }).catch(() => {});
};

/* ── IMAGE SHARING ── */
window.msgTriggerImageUpload = function () {
  if (window.Android && typeof Android.selectChatImageFromPhone === 'function') {
    Android.selectChatImageFromPhone();
  } else {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/jpeg,image/png,image/webp';
    inp.onchange = () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      if (f.size > 8 * 1024 * 1024) { showMsgToast('Imaginea este prea mare (max 8 MB).', 'error'); return; }
      const fr = new FileReader();
      fr.onload = () => {
        const img = new Image();
        img.onload = () => {
          const k = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          window.onChatImageUploaded(c.toDataURL('image/jpeg', 0.7));
        };
        img.onerror = () => showMsgToast('Fișier imagine invalid.', 'error');
        img.src = fr.result;
      };
      fr.readAsDataURL(f);
    };
    inp.click();
  }
};

window.onChatImageUploaded = async function (base64Data) {
  if (!_activeConv || !base64Data) return;
  base64Data = String(base64Data);
  if (!/^data:|^https?:/i.test(base64Data)) base64Data = 'data:image/jpeg;base64,' + base64Data;
  if (base64Data.length > 900000) { showMsgToast('Imaginea este prea mare (max ~650 KB).', 'error'); return; }
  showMsgToast('Se trimite imaginea...', 'info');
  const ok = await sendMessage(_activeConv, 'Imagine', false, { type: 'image', data: base64Data });
  if (ok) msgScrollBottom();
};

/* ── DERULARE (pagina derulează, nu lista) ── */
function msgScrollBottom() {
  const go = () => {
    const list = document.getElementById('msgChatList');
    if (list) list.scrollTop = list.scrollHeight;
    window.scrollTo(0, Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));
  };
  go(); requestAnimationFrame(go); setTimeout(go, 120);
}
function _nearBottom() { return (window.innerHeight + window.scrollY) >= Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) - 200; }

/* ── UI RENDERING ── */
function updateChatUIWithFirestoreMessages(conv, myKey, forceBottom) {
  const list = document.getElementById('msgChatList');
  if (!list) return;
  const firstPaint = list.dataset.painted !== '1';
  const prevN = parseInt(list.dataset.n, 10) || 0;
  const wasNear = _nearBottom(), y = window.scrollY;

  if (conv.length > 0) {
    let lastDay = '';
    list.innerHTML = conv.map(m => {
      const d = m.ts ? new Date(m.ts).toDateString() : ''; let sep = '';
      if (d && d !== lastDay) { lastDay = d; sep = `<div class="msg-day-sep"><span>${_esc(formatDayLabel(m.ts))}</span></div>`; }
      return sep + renderMsgBubble(m, myKey);
    }).join('');
  } else {
    const other = _esc(_activeConv || 'utilizatorul');
    const friends = rgFriendState(_activeConv) === 'friends';
    list.innerHTML = `
      <div class="msg-empty" style="margin-top:40px;text-align:center">
        <div style="font-family:var(--f-t);font-size:14px;color:#fff">@${other}</div>
        <div style="font-family:var(--f-t);color:rgb(var(--n) / .7);font-size:13px;margin-top:5px">${friends ? 'Sunteți prieteni pe rGdbet. Spune-i salut!' : 'Începe conversația. Spune salut!'}</div>
      </div>`;
  }
  list.dataset.painted = '1'; list.dataset.n = String(conv.length);

  if (_isOtherTyping) { const t = document.createElement('div'); t.className = 'typing-bubble'; t.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>'; list.appendChild(t); }

  const last = conv[conv.length - 1];
  if (firstPaint || forceBottom || (conv.length > prevN && (wasNear || (last && last.from === myKey)))) msgScrollBottom();
  else window.scrollTo(0, y);
}

/* ── PAGE BUILDERS ── */
/* la deschiderea paginii Mesaje, dacă contul social nu e activ, cerem parola o dată (ca să poți primi/trimite) */
function _msgPromptActivation() {
  setTimeout(() => {
    if (_me() && !_idOk() && typeof window.rgIdentityState === 'function' && window.rgIdentityState() === 'none' && typeof window.rgIdentityUnlock === 'function') window.rgIdentityUnlock({});
  }, 900);
}
window.buildMessagesPage = function () {
  _msgPromptActivation();
  const page = document.getElementById('page-messages');
  const me = _me();
  if (!page) return;
  page.style.display = 'block'; page.classList.add('active');
  if (!me) { page.innerHTML = `<div class="msg-login-prompt">💬<br/><button class="msg-action-btn" onclick="authShowScreen()">INTRĂ ÎN CONT</button></div>`; return; }
  if (_activeConv) renderChatView(page, me, _activeConv); else renderInboxView(page, me);
  msgPaintCloud();
  const wasOn = msgCloudState() === 'on';
  msgEnsureCloud().then(ok => {
    if (!ok) { if (_activeConv) { const st = document.getElementById('chat-user-status'); if (st && st.textContent === '…') st.textContent = 'Offline'; } return; }
    msgStartInbox(); msgStartFriendLive();
    if (!_msgPageVisible()) return;
    if (_activeConv) { cachedChatPaint(); msgAttachChat(_activeConv); }
    else if (!wasOn) { const m2 = _me(); if (m2) { renderInboxView(page, m2); msgPaintCloud(); } }
  });
};
function cachedChatPaint() {
  const me = _me(); if (!me || !_activeConv) return;
  const list = document.getElementById('msgChatList');
  if (list && list.dataset.painted !== '1') updateChatUIWithFirestoreMessages((getMessages()[convId(me.username, _activeConv)] || []).slice().sort((a, b) => (a.ts || 0) - (b.ts || 0)), me.username.toLowerCase());
}

function renderInboxView(page, me) {
  const myKey = me.username.toLowerCase();
  /* păstrăm textul din căutare dacă pagina se redesenează în timp ce scrii */
  const oldSearch = page.querySelector('.msg-search-in');
  const keepVal = oldSearch ? oldSearch.value : '', keepFocus = oldSearch && document.activeElement === oldSearch;

  const reqs = getFriendReqs()[myKey] || [];
  const pending = (FR.recvReady
      ? Object.keys(FR.recv).filter(k => FR.recv[k].status === 'pending').map(k => ({ from: k }))
      : reqs.filter(r => r.status === 'pending' && r.to === myKey)).filter(r => _safeName(r.from) && !_isBl(r.from));
  const msgs = getMessages();
  const unread = getUnread()[myKey] || {};
  const cids = new Set([...Object.keys(msgs), ...Object.keys(unread)]);

  const list = Array.from(cids).map(cid => {
    const parts = cid.split('::'); if (parts.length < 2) return null;
    const other = _safeName(parts[0] === myKey ? parts[1] : parts[0]); if (!other) return null;
    const m_ = msgs[cid] || [];
    return { username: other, last: m_[m_.length - 1], unread: unread[cid] || 0, ts: m_[m_.length - 1]?.ts || 0 };
  }).filter(c => c && c.username.toLowerCase() !== myKey && !_isBl(c.username)).sort((a, b) => b.ts - a.ts);

  const friendsList = (FR.ready ? FR.friends : (getFriends()[myKey] || [])).map(_safeName).filter(f => f && !_isBl(f));

  page.innerHTML = `
    <div class="side-panel-close-btn" style="background:transparent"><button onclick="closeMessagesPanel()"><i class="fa-solid fa-xmark"></i></button><span data-no-i18n>MESAJE</span></div>

    <div class="msg-sync-row"><div class="msg-cloud"></div><button class="msg-sync-btn" onclick="syncFriendsFromFirestore()"><i class="fa-solid fa-rotate"></i> SINCRONIZEAZĂ CONT</button></div>

    ${pending.length > 0 ? `<div class="msg-section"><div class="msg-section-title">CERERI PRIETENIE <span class="msg-badge-pill">${pending.length}</span></div>
      ${pending.map(r => { const f = _safeName(r.from); return `<div class="msg-friend-req-card">
        <div class="msg-req-info">
          <div class="msg-av" onclick="viewUserProfile('${f}')" style="cursor:pointer">${_avatarOf(f)}</div>
          <div style="flex:1"><strong>@${_disp(f)}</strong></div>
        </div>
        <div class="msg-req-btns">
          <button class="msg-req-accept" onclick="respondFriendRequest('${f}',true)">ACCEPTĂ</button>
          <button class="msg-req-reject" onclick="respondFriendRequest('${f}',false)">REFUZĂ</button>
        </div>
      </div>`; }).join('')}</div>` : ''}

    <div class="msg-section"><div class="msg-section-title">PRIETENI ${friendsList.length ? `<span class="msg-badge-pill">${friendsList.length}</span>` : ''}</div>
    ${friendsList.length === 0 ? `<div class="msg-empty" style="padding:10px 0">Niciun prieten încă. Caută un parior mai jos și apasă „+ PRIETEN”.</div>` :
      `<div style="display:flex;gap:12px;overflow-x:auto;padding:10px 0;scrollbar-width:none">
        ${friendsList.map(f => `<div onclick="openConversation('${f}')" style="text-align:center;flex-shrink:0;cursor:pointer">
          <div class="msg-av" style="width:50px;height:50px;border:2px solid var(--nb)">${_avatarOf(f)}</div>
          <div style="font-size:13px;color:#fff;margin-top:5px;font-weight:600">@${_disp(f)}</div>
        </div>`).join('')}
      </div>`
    }</div>

    <div class="msg-section"><div class="msg-section-title">CONVERSAȚII</div>
    ${list.length === 0 ? `<div class="msg-empty">Nicio discuție activă.</div>` : list.map(c => `
      <div class="msg-conv-row ${c.unread > 0 ? 'msg-conv-unread' : ''}" onclick="openConversation('${c.username}')">
        <div class="msg-av">${_avatarOf(c.username)}</div>
        <div style="flex:1"><div style="display:flex;justify-content:space-between"><strong>@${_disp(c.username)}</strong><small>${c.last ? formatMsgTime(c.last.ts) : ''}</small></div>
        <div class="msg-preview-text">${c.last ? (c.last.type === 'image' ? '📷 Imagine' : c.last.type === 'ticket' ? '🎫 Bilet partajat' : _esc(c.last.text || '')) : 'Mesaj nou'}</div></div>
        ${c.unread > 0 ? `<span class="msg-unread-dot">${c.unread}</span>` : ''}
      </div>`).join('')}</div>

    <div class="msg-section"><div class="msg-section-title">CAUTĂ PARIORI</div><input class="auth-input msg-search-in" oninput="msgSearchUsers(this.value)" placeholder="Introdu username..." autocomplete="off" autocapitalize="none" spellcheck="false">
    <div id="msgSearchResults" style="margin-top:10px"></div></div>
    ${window.rgBlockedUsers && rgBlockedUsers.list().length ? `<button class="msg-sync-btn" data-ugc="blocked" style="margin:0 0 20px"><i class="fa-solid fa-ban"></i> Utilizatori blocați (${rgBlockedUsers.list().length})</button>` : ''}
  `;

  const ni = page.querySelector('.msg-search-in');
  if (ni && keepVal) { ni.value = keepVal; if (keepFocus) { try { ni.focus(); ni.setSelectionRange(keepVal.length, keepVal.length); } catch (e) {} } window.msgSearchUsers(keepVal, true); }

  /* profile lipsă (avatare) din cloud */
  if (window.rgPrefetchUsers) rgPrefetchUsers(friendsList.concat(list.map(c => c.username), pending.map(r => r.from)), () => { if (_msgPageVisible() && !_activeConv) { const m = _me(), pg = document.getElementById('page-messages'); if (m && pg) { renderInboxView(pg, m); msgPaintCloud(); } } });

  /* sincronizare silențioasă la deschidere (cel mult o dată pe minut) */
  if (typeof fbDb !== 'undefined' && fbReady && Date.now() - (window._msgLastSync || 0) > 60000) { window._msgLastSync = Date.now(); syncFriendsFromFirestore(true); }
}

function renderChatView(page, me, other) {
  const o = _safeName(other);
  const u = _pub(o) || { username: o };
  const fs = rgFriendState(o);
  page.dataset.chat = o.toLowerCase();
  if (_isBl(o)) {                                          /* fără listă și fără câmp de scris cât timp e blocat */
    page.innerHTML = `
    <div class="msg-chat-header" style="background:rgb(var(--k2) / .95);border-bottom:1px solid rgb(var(--n) / .05);padding: 12px 16px;position:sticky;top:0;z-index:1100">
      <button class="msg-back-btn" onclick="closeConversation()" aria-label="Înapoi" style="background:none;border:none;color:var(--nb);font-size:20px"><i class="fa-solid fa-arrow-left"></i></button>
      <div class="msg-username" style="flex:1;margin-left:10px;font-size:15px;font-weight:700;color:#fff">@${_disp(o)}</div>
      <button class="msg-hd-btn" data-ugc="menu" data-au="${o}" aria-label="Raportează sau blochează"><i class="fa-solid fa-ellipsis-vertical"></i></button>
    </div>
    <div class="msg-empty" style="margin-top:60px;text-align:center">Ai blocat acest utilizator. Nu îi vezi mesajele și nu îi poți scrie.
      <button class="msg-req-accept" data-ugc="unblock" data-au="${o}" style="display:block;margin:18px auto 0;padding:10px 18px">DEBLOCHEAZĂ</button></div>`;
    return;
  }

  page.innerHTML = `
    <div class="msg-chat-header" style="background:rgb(var(--k2) / .95);border-bottom:1px solid rgb(var(--n) / .05);padding: 12px 16px;position:sticky;top:0;z-index:1100">
      <button class="msg-back-btn" onclick="closeConversation()" style="background:none;border:none;color:var(--nb);font-size:20px">
        <i class="fa-solid fa-arrow-left"></i>
      </button>
      <div style="display:flex;align-items:center;gap:12px;cursor:pointer;flex:1;margin-left:10px"
           onclick="if(typeof viewUserProfile==='function') viewUserProfile('${o}')">
        <div class="msg-av" style="width:38px;height:38px;border:1px solid rgb(var(--n) / .2)">${renderAvatarContent(u.avatar)}</div>
        <div style="display:flex;flex-direction:column">
          <div class="msg-username" style="font-size:15px;font-weight:700;color:#fff">@${_disp(o)}</div>
          <div id="chat-user-status" style="font-size:13px;color:rgb(var(--n) / .7);margin-top:-1px">…</div>
          <div class="msg-cloud msg-cloud-sm"></div>
        </div>
      </div>
      ${fs === 'none' ? `<button class="msg-hd-btn" onclick="sendFriendRequest('${o}')" aria-label="Adaugă prieten"><i class="fa-solid fa-user-plus"></i></button>` : ''}
      <button class="msg-hd-btn" onclick="if(typeof viewUserProfile==='function') viewUserProfile('${o}')" aria-label="Profil"><i class="fa-solid fa-circle-info"></i></button>
      <button class="msg-hd-btn" data-ugc="menu" data-au="${o}" aria-label="Raportează sau blochează"><i class="fa-solid fa-ellipsis-vertical"></i></button>
    </div>

    <div class="msg-chat-list fb-messenger-style" id="msgChatList" style="padding: 20px 16px 160px;min-height:85vh;background:transparent">
      <div class="msg-empty" style="margin-top:40px;text-align:center">
        <div class="msg-av" style="width:80px;height:80px;margin:0 auto 15px;font-size:38px">${renderAvatarContent(u.avatar)}</div>
        <div style="font-family:var(--f-t);font-size:14px;color:#fff">@${_esc(o)}</div>
        <div style="font-family:var(--f-t);color:rgb(var(--n) / .7);font-size:13px;margin-top:5px">${fs === 'friends' ? 'Sunteți prieteni pe rGdbet' : 'Se încarcă conversația…'}</div>
      </div>
    </div>

    <div class="msg-input-container-fb" style="position:fixed;bottom:82px;left:0;right:0;max-width:500px;margin:0 auto;background:rgb(var(--k2) / .98);border-top:1px solid rgb(var(--n) / .05);padding:10px 12px;z-index:10000">
      <div class="msg-emoji-bar" style="display:flex;gap:12px;padding:5px 0 10px;overflow-x:auto;scrollbar-width:none">
        ${['👍', '❤️', '😂', '🔥', '⚽', '🏆', '💎', '🤝'].map(e => `<span onclick="msgAddEmoji('${e}')" style="font-size:20px;cursor:pointer">${e}</span>`).join('')}
      </div>
      <div class="msg-input-row" style="display:flex;align-items:center;gap:10px">
        <button class="msg-tool-btn" onclick="msgShowTicketPicker()" aria-label="Partajează bilet"><i class="fa-solid fa-ticket"></i></button>
        <button class="msg-tool-btn" onclick="msgTriggerImageUpload()" aria-label="Trimite imagine"><i class="fa-solid fa-camera"></i></button>
        <div style="flex:1;position:relative">
          <input class="msg-input" id="msgInputField" type="text" placeholder="Scrie un mesaj…" oninput="msgHandleTyping()"
                 onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();msgSendCurrent();}"
                 autocomplete="off" maxlength="500" enterkeyhint="send"/>
        </div>
        <button class="msg-send-btn" onclick="msgSendCurrent()" aria-label="Trimite"><i class="fa-solid fa-paper-plane"></i></button>
      </div>
    </div>
  `;
  if (window.rgPrefetchUsers) rgPrefetchUsers([o], () => { const pg = document.getElementById('page-messages'); if (pg && _activeConv && pg.dataset.chat === o.toLowerCase()) { const av = pg.querySelectorAll('.msg-chat-header .msg-av'); const nu = _pub(o); if (av[0] && nu) av[0].innerHTML = renderAvatarContent(nu.avatar); } });
  setTimeout(() => { document.getElementById('msgInputField')?.focus(); }, 100);
}

/* ── HELPERS ── */
function formatLastSeen(ts) {
  if (!ts) return '';
  const d = new Date(ts); const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const timeStr = d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0');
  if (isToday) return `Văzut azi la ${timeStr}`;
  return `Văzut pe ${d.toLocaleDateString((window.I18N ? I18N.locale() : 'ro-RO'))}`;
}

const EMOJI_LIST = ['👍', '❤️', '😂', '🔥', '😢', '😡', '⚽', '🏆', '💎', '🤝', '🚀', '💰', '📈', '🎯', '⭐', '👏', '🙌', '😮', '🤔', '💯', '🏀', '🎾', '🏒', '🏐', '🎮', '🎰', '✅', '❌'];
function buildEmojiPicker() {
  const p = document.getElementById('emoji-picker'); if (!p) return;
  p.innerHTML = EMOJI_LIST.map(e => `<span class="emoji-item" onclick="msgAddEmoji('${e}'); msgToggleEmojiPicker();">${e}</span>`).join('');
}
window.msgToggleEmojiPicker = function () {
  const p = document.getElementById('emoji-picker'); if (!p) return;
  p.style.display = p.style.display === 'grid' ? 'none' : 'grid';
};
window.msgAddEmoji = function (e) { const i = document.getElementById('msgInputField'); if (i) { i.value += e; i.focus(); } };

/* ── CONVERSATION FLOW ── */
function msgDetachChat() {
  [_msgUnsub, _typingUnsub, _partnerPresenceUnsub].forEach(u => { try { if (u) u(); } catch (e) {} });
  _msgUnsub = _typingUnsub = _partnerPresenceUnsub = null;
  _attachedCid = _attachingCid = null; _isOtherTyping = false;
  clearTimeout(_typingTimeout);
}

window.openConversation = function (username) {
  username = _safeName(username); if (!username) return;
  const me = _me();
  if (!me) { if (typeof authShowScreen === 'function') authShowScreen(); return; }
  if (username.toLowerCase() === me.username.toLowerCase()) return;
  if (_activeConv && _activeConv.toLowerCase() !== username.toLowerCase()) msgDetachChat();
  _activeConv = username;

  if (typeof navigateTo === 'function') navigateTo('messages', null);
  const page = document.getElementById('page-messages');
  if (page && (!document.getElementById('msgChatList') || page.dataset.chat !== username.toLowerCase())) renderChatView(page, me, username);
  /* dacă navigarea a fost blocată de animația anterioară, o repetăm */
  setTimeout(() => { if (_activeConv === username && !_msgPageVisible() && typeof navigateTo === 'function') { navigateTo('messages', null); } }, 380);

  msgClearUnread(convId(me.username, username));
  cachedChatPaint();
  msgAttachChat(username);
};

async function msgAttachChat(username) {
  const me = _me(); if (!me || _isBl(username)) return;
  const cid = convId(me.username, username), key = me.username.toLowerCase();
  if ((_msgUnsub && _attachedCid === cid) || _attachingCid === cid) return;
  msgDetachChat(); _attachingCid = cid;
  const setStatus = (t, color) => { const el = document.getElementById('chat-user-status'); if (el) { el.textContent = t; el.style.color = color || 'rgba(255,255,255,0.4)'; } };

  if (msgCloudState() !== 'on') {
    const ok = await msgEnsureCloud();
    if (!ok) { if (_attachingCid === cid) _attachingCid = null; setStatus('Offline'); const l = document.getElementById('msgChatList'); if (l && l.dataset.painted !== '1') updateChatUIWithFirestoreMessages([], key); return; }
  }
  if (_attachingCid !== cid || _activeConv !== username) return;     /* utilizatorul a plecat între timp */
  _attachingCid = null; _attachedCid = cid;

  let fxReady = false;
  try {
    _msgUnsub = fbDb.collection('chat_messages').where('participantUids', 'array-contains', _myUid()).where('cid', '==', cid).orderBy('ts').limitToLast(100).onSnapshot(snap => {
      if (_activeConv !== username) return;
      if (fxReady) {
        const incoming = snap.docChanges().some(ch => ch.type === 'added' && !ch.doc.metadata.hasPendingWrites && (ch.doc.data().from || '') !== key && !ch.doc.data().isSystem);
        if (incoming) { if (window.rgbFx && rgbFx.message) rgbFx.message(); else playRecvSnd(); }
      }
      fxReady = true;
      const msgs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a, b) => (a.ts || 0) - (b.ts || 0));
      const store = getMessages(); _storeConv(store, cid, msgs, 100); _saveMsgs(store);
      updateChatUIWithFirestoreMessages(msgs, key);
      if (_msgPageVisible()) msgMarkRead(msgs, key, cid);
    }, err => {
      console.error('[Firestore] Listener error:', err);
      showMsgToast('Conversația nu s-a putut încărca (' + ((err && err.code) || 'eroare') + ')', 'error');
      setStatus('Eroare cloud');
    });
  } catch (e) {
    console.error('[Mesaje] listener:', e); _attachedCid = null;
    showMsgToast('Conversația nu s-a putut încărca', 'error'); return;
  }

  _typingUnsub = fbDb.collection('typing_status').doc(`${cid}_${username.toLowerCase()}`).onSnapshot(doc => {
    const data = doc.exists ? doc.data() : null;
    _isOtherTyping = !!(data && data.isTyping && (Date.now() - (data.ts || 0) < 5000));
    const list = document.getElementById('msgChatList'); if (!list) return;
    const ex = list.querySelector('.typing-bubble');
    if (_isOtherTyping && !ex) {
      const div = document.createElement('div'); div.className = 'typing-bubble';
      div.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
      list.appendChild(div); if (_nearBottom()) msgScrollBottom();
    } else if (!_isOtherTyping && ex) ex.remove();
  }, () => {});

  _partnerPresenceUnsub = fbDb.collection('users').doc(username.toLowerCase()).onSnapshot(doc => {
    const lastSeen = doc.exists ? doc.data().lastSeen : 0;
    if (lastSeen && (Date.now() - lastSeen < 60000)) setStatus('Activ(ă) acum', 'var(--ng)');
    else if (lastSeen) setStatus(formatLastSeen(lastSeen));
    else setStatus('Offline');
  }, () => setStatus('Offline'));
}

/* bilet atașat: poza se păstrează într-o hartă, nu în atribute HTML */
window._msgPhotos = window._msgPhotos || {};
window.msgViewTicketPhoto = function (id) { const p = window._msgPhotos[id]; if (p) viewFullImage(p); };

function renderMsgBubble(msg, myKey) {
  const isMe = msg.from === myKey;
  const time = formatMsgTime(msg.ts);
  const sid = _safeId(msg.id);

  if (msg.isSystem) {
    return `
      <div class="msg-bubble-row" style="justify-content:center;margin:10px 0">
        <div style="background:rgb(var(--n) / .05);padding:6px 16px;border-radius:14px;border:1px dashed rgb(var(--n) / .2);font-size:13px;color:rgb(var(--n) / .7);font-family:var(--f-t)">
          ${_esc(msg.text)}
        </div>
      </div>`;
  }

  let contentHtml = _esc(msg.text);
  if (msg.type === 'ticket' && msg.data && typeof msg.data === 'object') {
    const t = msg.data;
    const photoOk = typeof t.photo === 'string' && /^(data:image\/(png|jpe?g|webp);base64,|https:\/\/)/.test(t.photo);
    if (photoOk) window._msgPhotos[sid] = t.photo;
    contentHtml = `
      <div class="chat-ticket-mini" ${photoOk ? `onclick="msgViewTicketPhoto('${sid}')"` : ''}>
        <div class="t-head"><span>rGdbet Ticket</span> <span>${_esc(String(t.status || '').toUpperCase())}</span></div>
        <div class="t-event">⚽ ${_esc(t.name || 'Bilet')}</div>
        <div class="t-odds"><span>Cotă: @${(Number(t.odds) || 1).toFixed(2)}</span> <span>Miză: ${Number(t.stake) || 0} RON</span></div>
      </div>`;
  } else if (msg.type === 'image') {
    const ok = typeof msg.data === 'string' && /^(data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+\/=]+|https:\/\/[^\s"'<>]+)$/.test(msg.data);
    contentHtml = ok
      ? `<div class="chat-img-wrap"><img src="${_esc(msg.data)}" class="chat-img-msg" onclick="viewFullImage(this.src)"/></div>`
      : `<div class="chat-img-wrap" style="opacity:.6">📷 Imagine</div>`;
  }

  const reactions = msg.reactions && typeof msg.reactions === 'object' ? msg.reactions : {};
  const reactionValues = Object.values(reactions).filter(v => typeof v === 'string' && v && v.length <= 8 && !/[<>&"']/.test(v));
  const reactionHtml = reactionValues.length > 0 ? `
    <div class="msg-reactions-wrap">
      ${_esc([...new Set(reactionValues)].slice(0, 3).join(''))} <span>${reactionValues.length}</span>
    </div>` : '';

  const who = isMe ? 'me' : 'other', otherName = _safeName(isMe ? msg.to : msg.from);
  return `
    <div class="msg-bubble-row ${isMe ? 'msg-bubble-row-me' : 'msg-bubble-row-other'}" id="msg_${sid}">
      <div class="msg-bubble ${isMe ? 'msg-bubble-me' : 'msg-bubble-other'}"
           onclick="msgToggleReactionMenu('${sid}')"
           oncontextmenu="event.preventDefault(); showMsgActions('${sid}', '${who}', '${otherName}')">
        ${contentHtml}
        <div class="msg-bubble-time" style="font-size:13px;opacity:0.5;margin-top:4px">${time} ${isMe && msg.read ? '<i class="fa-solid fa-check-double" style="color:var(--ng)"></i>' : ''}</div>
        ${reactionHtml}
      </div>
      <div id="react_menu_${sid}" class="reaction-menu" style="display:none">
        ${['👍', '❤️', '😂', '🔥', '😢', '😡'].map(e => `<span onclick="msgSetReaction('${sid}', '${e}')">${e}</span>`).join('')}
      </div>
    </div>`;
}

window.msgSendCurrent = async function () {
  if (!_activeConv) return;
  const inp = document.getElementById('msgInputField');
  const text = (inp?.value || '').trim();
  if (!text) return;
  if (inp) inp.value = '';
  const ok = await sendMessage(_activeConv, text);
  if (!ok) {
    if (!window._msgLastErr) showMsgToast('Eroare la trimitere mesaj', 'error');
    if (inp && !inp.value) inp.value = text;
  } else msgScrollBottom();
};

window.closeConversation = function () {
  msgDetachChat();
  _activeConv = null; buildMessagesPage();
};

window.msgShowTicketPicker = function () {
  const bets = JSON.parse(localStorage.getItem('rgb_bets') || '[]');
  const modal = document.createElement('div'); modal.className = 'prof-edit-modal open'; modal.style.zIndex = '20000';
  modal.innerHTML = `<div class="prof-edit-box" style="max-width:400px;max-height:80vh;overflow:hidden;display:flex;flex-direction:column"><div class="prof-edit-title">ALEGE BILETUL</div><div style="flex:1;overflow-y:auto;margin-bottom:15px">${bets.length ? bets.slice().reverse().map(b => `<div onclick="msgSendTicket('${_safeId(b.id)}')" style="padding:12px;border-bottom:1px solid rgb(var(--n) / .1);cursor:pointer;background:rgb(var(--n) / .02);margin-bottom:5px;border-radius:8px"><div style="font-weight:700;color:var(--nb)">⚽ ${_esc(b.name || 'Bilet')}</div><div style="font-size:13px;color:rgb(var(--n) / .78)">@${(Number(b.odds) || 1).toFixed(2)} | ${Number(b.stake) || 0} RON</div></div>`).join('') : '<div class="msg-empty">Nu ai bilete în istoric.</div>'}</div><button class="prof-edit-cancel" onclick="this.closest('.prof-edit-modal').remove()" style="width:100%;padding:12px">ÎNCHIDE</button></div>`;
  document.body.appendChild(modal);
};

window.msgSendTicket = async function (id) {
  const bets = JSON.parse(localStorage.getItem('rgb_bets') || '[]'); const b = bets.find(x => _safeId(x.id) === _safeId(id));
  if (b && _activeConv) {
    document.querySelector('.prof-edit-modal')?.remove();
    const slim = {
      name: String(b.name || '').slice(0, 120), odds: Number(b.odds) || 1, stake: Number(b.stake) || 0, status: String(b.status || ''),
      cashoutAmount: Number(b.cashoutAmount) || 0, confidence: Number(b.confidence) || 0,
      events: (b.events || []).slice(0, 20).map(e => ({ match: String(e.match || e.name || '').slice(0, 100), league: String(e.league || '').slice(0, 60), market: String(e.market || '').slice(0, 60), odds: Number(e.odds) || 0 }))
    };
    if (typeof b.photo === 'string' && b.photo.length < 250000 && /^data:image\//.test(b.photo)) slim.photo = b.photo;
    await sendMessage(_activeConv, 'Bilet partajat', false, { type: 'ticket', data: slim });
  }
};

window.msgToggleReactionMenu = function (id) {
  const m = document.getElementById('react_menu_' + _safeId(id)); if (!m) return;
  const was = m.style.display === 'flex'; document.querySelectorAll('.reaction-menu').forEach(x => x.style.display = 'none');
  m.style.display = was ? 'none' : 'flex';
};

window.msgSetReaction = async function (id, emoji) {
  const me = _me(); id = _safeId(id);
  if (!me || !id || typeof fbDb === 'undefined' || !fbReady) { document.querySelectorAll('.reaction-menu').forEach(x => x.style.display = 'none'); return; }
  document.querySelectorAll('.reaction-menu').forEach(x => x.style.display = 'none');
  try {
    const ref = fbDb.collection('chat_messages').doc(id); const doc = await ref.get();
    if (!doc.exists) return;
    const mine = ((doc.data().reactions || {})[me.username]);
    /* FieldPath: numele cu „.” nu mai sunt tratate ca cale imbricată; fără suprascrierea reacțiilor altora */
    await ref.update(new firebase.firestore.FieldPath('reactions', me.username), mine === emoji ? firebase.firestore.FieldValue.delete() : emoji);
  } catch (e) { showMsgToast('Reacția nu s-a salvat', 'error'); }
};

function formatDayLabel(ts) {
  const d = new Date(ts), n = new Date(), y = new Date(Date.now() - 864e5);
  if (d.toDateString() === n.toDateString()) return 'Azi';
  if (d.toDateString() === y.toDateString()) return 'Ieri';
  return d.toLocaleDateString((window.I18N ? I18N.locale() : 'ro-RO'), { day: 'numeric', month: 'long', year: d.getFullYear() === n.getFullYear() ? undefined : 'numeric' });
}
function formatMsgTime(ts) { if (!ts) return ''; const d = new Date(ts); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
function escMsgHtml(s) { return _esc(s); }
window.showMsgToast = function (text, type = 'info') {
  let toast = document.getElementById('msg-toast');
  if (!toast) { toast = document.createElement('div'); toast.id = 'msg-toast'; document.body.appendChild(toast); }
  toast.className = `msg-toast msg-toast-${type} msg-toast-visible`; toast.textContent = text;
  clearTimeout(toast._timer); toast._timer = setTimeout(() => toast.classList.remove('msg-toast-visible'), 3500);
};
window.viewFullImage = function (src) {
  src = String(src || '');
  if (!/^(data:image\/(png|jpe?g|webp|gif);base64,|https:\/\/)/.test(src)) return;
  const overlay = document.createElement('div'); overlay.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,0.9); z-index:100002; display:flex; align-items:center; justify-content:center; cursor:pointer;';
  overlay.onclick = () => overlay.remove(); const img = document.createElement('img'); img.src = src; img.style.cssText = 'max-width:95%; max-height:95%; border-radius:10px; box-shadow:0 0 30px rgba(0,200,255,0.3);'; overlay.appendChild(img); document.body.appendChild(overlay);
};

/* căutare utilizatori: local + cloud (cu debounce) */
let _searchT = null, _searchSeq = 0;
window.msgSearchUsers = function (query, immediate) {
  const res = document.getElementById('msgSearchResults');
  if (!res) return;
  const q = String(query || '').trim();
  clearTimeout(_searchT);
  if (!q) { res.innerHTML = ''; return; }
  const run = async () => {
    const me = _me(); if (!me) return;
    const seq = ++_searchSeq;
    res.innerHTML = '<div class="msg-empty">Se caută…</div>';
    const found = window.rgSearchUsers ? await rgSearchUsers(q) : Object.values(getUsers()).filter(u => u.username.toLowerCase().includes(q.toLowerCase()));
    if (seq !== _searchSeq) return;
    const mk = me.username.toLowerCase();
    const matches = found.filter(u => u && u.username && u.username.toLowerCase() !== mk && !_isBl(u.username));
    if (!matches.length) { res.innerHTML = '<div class="msg-empty">Niciun utilizator găsit.</div>'; return; }
    res.innerHTML = matches.map(u => {
      const n = _safeName(u.username), st = rgFriendState(n);
      const fr = st === 'none' ? `<button class="msg-req-accept" style="padding:6px 10px;font-size:13px;margin-right:6px" onclick="event.stopPropagation(); sendFriendRequest('${n}')">+ PRIETEN</button>`
        : st === 'friends' ? '<small style="color:var(--ng);margin-right:8px">PRIETEN ✓</small>'
        : st === 'sent' ? '<small style="opacity:.6;margin-right:8px">CERERE TRIMISĂ</small>'
        : st === 'received' ? `<button class="msg-req-accept" style="padding:6px 10px;font-size:13px;margin-right:6px" onclick="event.stopPropagation(); respondFriendRequest('${n}',true)">ACCEPTĂ</button>` : '';
      return `<div class="msg-conv-row" onclick="openConversation('${n}')"><div class="msg-av" onclick="event.stopPropagation(); viewUserProfile('${n}')">${renderAvatarContent(u.avatar)}</div><div style="flex:1"><strong>@${_esc(n)}</strong><br/><small>Parior rGdbet</small></div>${fr}<button class="msg-req-accept" style="padding:6px 12px;font-size:13px">CHAT</button></div>`;
    }).join('');
  };
  if (immediate === true) run(); else _searchT = setTimeout(run, 280);
};

/* ═══ CLOUD: încărcare Firebase + autentificare + indicator ═══════════ */
let _cloudP = null;
function _myUid() { return (typeof fbAuth !== 'undefined' && fbAuth && fbAuth.currentUser) ? fbAuth.currentUser.uid : null; }
/* identitatea pe server (identity.js): fără ea regulile Firestore refuză orice scriere/citire privată */
function _idOk() { return typeof window.rgIdentityOk !== 'function' || !_me() || window.rgIdentityOk(); }
/* mesajele și cererile de prietenie cer adresa de email confirmată; altfel se deschide fereastra de confirmare (account-verify.js) */
async function _adresaOk(tacut) { return typeof window.rgAdresaOk === 'function' ? window.rgAdresaOk(tacut) : true; }
function _cloudErr() { return (typeof window.rgIdentityMsg === 'function' && !_idOk()) ? window.rgIdentityMsg() : 'Necesită conexiune la cloud'; }
function msgCloudState() {
  if (typeof fbDb === 'undefined' || !fbDb || !fbReady) return 'off';
  if (!(typeof fbAuth !== 'undefined' && fbAuth && fbAuth.currentUser)) return 'wait';
  if (!_idOk()) return (typeof window.rgIdentityState === 'function' && window.rgIdentityState() === 'busy') ? 'wait' : 'off';
  return 'on';
}
function msgPaintCloud() {
  const st = msgCloudState();
  const txt = st === 'on' ? 'Cloud conectat' : st === 'wait' ? 'Se conectează…' : 'Doar local';
  document.querySelectorAll('.msg-cloud').forEach(el => {
    el.className = 'msg-cloud msg-cloud-' + st + (el.classList.contains('msg-cloud-sm') ? ' msg-cloud-sm' : '');
    el.innerHTML = '<i class="fa-solid ' + (st === 'on' ? 'fa-cloud' : st === 'wait' ? 'fa-cloud-arrow-up' : 'fa-cloud-bolt') + '"></i> ' + txt;
    el.title = st === 'off' ? (_idOk() ? 'Mesajele se salvează doar pe acest telefon; celălalt utilizator nu le primește.' : _cloudErr()) : '';
  });
}
window.msgEnsureCloud = function () {
  if (msgCloudState() === 'on') { msgPaintCloud(); return Promise.resolve(true); }
  if (_cloudP) return _cloudP;
  _cloudP = (async () => {
    try {
      if ((typeof fbDb === 'undefined' || !fbDb || !fbReady) && typeof fbLoadSDK === 'function') await fbLoadSDK();
      if (typeof fbDb === 'undefined' || !fbDb || !fbReady) return false;
      if (typeof fbAuth !== 'undefined' && fbAuth && !fbAuth.currentUser) {
        await new Promise(res => { const un = fbAuth.onAuthStateChanged(() => { un(); res(); }); setTimeout(res, 4000); });
        if (!fbAuth.currentUser && getCurrentUser()) await Promise.race([fbAuth.signInAnonymously(), new Promise((_, rej) => setTimeout(() => rej(new Error('auth-timeout')), 10000))]);
      }
      return msgCloudState() === 'on';
    } catch (e) { window._msgLastErr = (e && (e.code || e.message)) || 'unknown'; console.warn('[Mesaje] cloud:', window._msgLastErr); return false; }
    finally { _cloudP = null; msgPaintCloud(); }
  })();
  msgPaintCloud();
  return _cloudP;
};

/* ═══ NECITITE · CITIT · ACȚIUNI · INBOX LIVE ═══════════════════════ */
function msgMyKey() { return _meKey(); }

window.getTotalUnread = function () {
  const k = msgMyKey(); if (!k) return 0;
  const u = (getUnread()[k]) || {};
  return Object.keys(u).reduce((n, c) => n + (_isBl(_otherOf(c, k)) ? 0 : (u[c] || 0)), 0);
};

window.updateMsgBadge = function () {
  const btn = document.getElementById('topNotifBtn'), b = document.getElementById('notifBadge');
  const logged = !!msgMyKey();
  if (btn) btn.style.display = logged ? '' : 'none';
  const n = window.getTotalUnread() + frPendingCount();       /* mesaje necitite + cereri de prietenie */
  if (b) { b.textContent = n > 99 ? '99+' : String(n); b.style.display = n > 0 ? '' : 'none'; }
};

function msgClearUnread(cid) {
  const k = msgMyKey(); if (!k) return;
  const all = getUnread(); if (all[k] && all[k][cid]) { delete all[k][cid]; saveUnread(all); }
  updateMsgBadge();
}

function msgMarkRead(msgs, myKey, cid) {
  if (typeof fbDb === 'undefined' || !fbReady) return;
  const todo = msgs.filter(m => m.to === myKey && !m.read && m.id && String(m.id).indexOf('local_') !== 0);
  if (todo.length) {
    try {
      const batch = fbDb.batch();
      todo.slice(0, 400).forEach(m => batch.update(fbDb.collection('chat_messages').doc(m.id), { read: true }));
      batch.commit().catch(() => {});
    } catch (e) {}
  }
  msgClearUnread(cid);
}

/* acțiuni la apăsare lungă / click dreapta */
window.showMsgActions = function (id, who, other) {
  id = _safeId(id);
  document.getElementById('msg-actions')?.remove();
  const ov = document.createElement('div'); ov.id = 'msg-actions'; ov.className = 'msg-actions-ov';
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  ov.innerHTML = `<div class="msg-actions-box">
    <div class="msg-actions-emojis">${['👍', '❤️', '😂', '🔥', '😢', '😡'].map(e => `<span onclick="msgSetReaction('${id}','${e}');document.getElementById('msg-actions')?.remove()">${e}</span>`).join('')}</div>
    <button onclick="msgCopyText('${id}')"><i class="fa-regular fa-copy"></i> Copiază textul</button>
    ${who === 'me' ? `<button class="danger" onclick="msgDeleteMsg('${id}')"><i class="fa-solid fa-trash"></i> Șterge mesajul</button>` : ''}
    ${who !== 'me' ? `<button class="danger" data-ugc="report-msg" data-pid="msg:${id}" data-au="${_safeName(other)}"><i class="fa-solid fa-flag"></i> Raportează mesajul</button>` : ''}
    <button class="cancel" onclick="document.getElementById('msg-actions')?.remove()">ÎNCHIDE</button></div>`;
  document.body.appendChild(ov);
};
window.msgCopyText = function (id) {
  const el = document.getElementById('msg_' + _safeId(id)); const b = el && el.querySelector('.msg-bubble');
  const t = b ? Array.from(b.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim() : '';
  const done = () => showMsgToast('Copiat', 'success');
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, () => { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { showMsgToast('Nu s-a putut copia', 'error'); } ta.remove(); });
    else { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done(); }
  } catch (e) { showMsgToast('Nu s-a putut copia', 'error'); }
  document.getElementById('msg-actions')?.remove();
};
window.msgDeleteMsg = async function (id) {
  id = _safeId(id);
  document.getElementById('msg-actions')?.remove();
  try {
    if (id.indexOf('local_') === 0) {
      const all = getMessages(); Object.keys(all).forEach(c => { all[c] = (all[c] || []).filter(m => _safeId(m.id) !== id); }); _saveMsgs(all);
      if (_activeConv) { const me = _me(); updateChatUIWithFirestoreMessages(getMessages()[convId(me.username, _activeConv)] || [], me.username.toLowerCase()); }
    } else if (typeof fbDb !== 'undefined' && fbReady) { await fbDb.collection('chat_messages').doc(id).delete(); }
    showMsgToast('Mesaj șters', 'info');
  } catch (e) { showMsgToast('Nu s-a putut șterge', 'error'); }
};

/* inbox live: mesaje necitite primite → contor, notificare, listă actualizată */
let _inboxUnsub = null, _inboxFor = null, _inboxReady = false;
/* mesaje trimise înainte ca eu să-mi activez contul: le „adopt" (devin vizibile în conversațiile mele) */
let _adoptFor = null;
async function msgAdoptPending() {
  const key = msgMyKey(), uid = _myUid();
  if (!key || !uid || _adoptFor === uid || msgCloudState() !== 'on') return;
  _adoptFor = uid;
  try {
    const snap = await fbDb.collection('chat_messages').where('to', '==', key).where('pending', '==', true).limit(200).get();
    if (snap.empty) return;
    const batch = fbDb.batch();
    snap.docs.forEach(d => { const p = d.data().participantUids || []; batch.update(d.ref, { participantUids: [p[0], uid], pending: false }); });
    await batch.commit();
    showMsgToast('📨 Ai ' + snap.size + ' mesaj(e) primite cât contul tău nu era activ', 'info');
  } catch (e) { _adoptFor = null; console.warn('[Mesaje] adoptare:', e && (e.code || e.message)); }
}
window.msgAdoptPending = msgAdoptPending;

function msgStartInbox() {
  const key = msgMyKey();
  if (!key || typeof fbDb === 'undefined' || !fbReady || msgCloudState() !== 'on') return;
  if (_inboxUnsub && _inboxFor === key) return;
  if (_inboxUnsub) { _inboxUnsub(); _inboxUnsub = null; }
  _inboxFor = key; _inboxReady = false;
  _inboxUnsub = fbDb.collection('chat_messages').where('participantUids', 'array-contains', _myUid()).where('to', '==', key).where('read', '==', false).limit(100).onSnapshot(snap => {
    const counts = {}, store = getMessages(); let touched = false;
    const visibleCid = (_activeConv && _msgPageVisible()) ? convId(key, _activeConv) : null;
    snap.docs.forEach(d => {
      const m = { id: d.id, ...d.data() };
      if (!m.cid || _isBl(m.from)) return;
      counts[m.cid] = (counts[m.cid] || 0) + 1;
      const arr = store[m.cid] || [];
      if (!arr.some(x => x.id === m.id)) { arr.push(m); arr.sort((a, b) => (a.ts || 0) - (b.ts || 0)); _storeConv(store, m.cid, arr, 200); touched = true; }
    });
    if (touched) _saveMsgs(store);
    if (visibleCid) delete counts[visibleCid];                 /* conversația deschisă se citește singură */
    const all = getUnread(); all[key] = counts; saveUnread(all);
    if (_inboxReady && !snap.metadata.hasPendingWrites) {
      const fresh = snap.docChanges().some(ch => ch.type === 'added' && !(ch.doc.data().isSystem) && !_isBl(ch.doc.data().from) && ch.doc.data().cid !== visibleCid);
      if (fresh) {
        playRecvSnd(); if (window.rgbFx && rgbFx.message) rgbFx.message();
        if (document.hidden && typeof window.notifyNewMessage === 'function') {
          const ch = snap.docChanges().find(c => c.type === 'added' && !c.doc.data().isSystem && !_isBl(c.doc.data().from));
          if (ch) { const m = ch.doc.data(); window.notifyNewMessage(m.from || 'cineva', m.type === 'image' ? '📷 Imagine' : (m.type === 'ticket' ? '🎫 Bilet' : (m.text || ''))); }
        }
      }
    }
    _inboxReady = true;
    updateMsgBadge();
    const pg = document.getElementById('page-messages');
    if (pg && pg.classList.contains('active') && !_activeConv && _msgPageVisible()) { const me = _me(); if (me) { renderInboxView(pg, me); msgPaintCloud(); } }
  }, err => console.warn('[Mesaje] inbox live indisponibil:', err && (err.code || err.message)));
}

/* blocare / deblocare: reîmprospătăm imediat contorul, inboxul și conversația deschisă */
document.addEventListener('rg-block-change', () => {
  if (_inboxUnsub) { _inboxUnsub(); _inboxUnsub = null; _inboxFor = null; }
  if (_activeConv) msgDetachChat();
  msgStartInbox(); updateMsgBadge();
  if (_msgPageVisible()) window.buildMessagesPage();
  const box = document.getElementById('pv-friend'); if (box) window.rgPvFriend(box.dataset.user);
});

(function msgInit() {
  let lastBeat = 0;
  setInterval(() => {
    updateMsgBadge();
    const key = msgMyKey();
    if (!key) {
      if (_inboxUnsub) { _inboxUnsub(); _inboxUnsub = null; _inboxFor = null; }
      if (FR.unsubs.length) frStop();
      if (_activeConv) { msgDetachChat(); _activeConv = null; }
      return;
    }
    if (FR.for && FR.for !== key) frStop();
    if (_inboxFor && _inboxFor !== key && _inboxUnsub) { _inboxUnsub(); _inboxUnsub = null; _inboxFor = null; }
    if (msgCloudState() !== 'on') { if (navigator.onLine !== false) msgEnsureCloud().catch(() => {}); return; }
    msgStartInbox(); msgStartFriendLive(); msgAdoptPending();
    if (Date.now() - lastBeat > 30000) { lastBeat = Date.now(); try { fbDb.collection('users').doc(key).set({ lastSeen: Date.now() }, { merge: true }).catch(() => {}); } catch (e) {} }
    /* ieșit din pagina Mesaje → închidem conversația și ascultătorii ei */
    if (_activeConv && !_msgPageVisible()) { msgDetachChat(); _activeConv = null; }
  }, 4000);
})();

window.msApi = { getMyFriends: window.getMyFriends, getTotalUnread: window.getTotalUnread, updateMsgBadge: window.updateMsgBadge };
