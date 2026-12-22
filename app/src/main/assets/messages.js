/* ═══════════════════════════════════════════════════════════════
   messages.js — Sistem Mesagerie "Apex Instant" (Facebook Style)
   rGdbet v3.5 Elite Social - Persistence & Media Fixed
═══════════════════════════════════════════════════════════════ */
'use strict';

/* ── STORAGE WRAPPERS (Migrated to utils.js v14.0) ── */
// Using window.getFriends, window.saveFriends, etc.

function convId(a, b) {
  return [a.toLowerCase(), b.toLowerCase()].sort().join('::');
}

/* ── PERSISTENCE: SYNC FROM FIRESTORE ── */
async function syncFriendsFromFirestore(silent) {
  if (silent !== true) silent = false;
  const me = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  if (!me || typeof fbDb === 'undefined' || !fbReady) return;
  const myKey = me.username.toLowerCase();

  try {
    // 1. Pull All Reqs for me
    const reqSnap = await fbDb.collection('friend_requests').where('to', '==', myKey).get();
    const allReqs = getFriendReqs();
    allReqs[myKey] = reqSnap.docs.map(d => d.data());
    saveFriendReqs(allReqs);

    // 2. Pull All Friends (accepted reqs where I am participant)
    const friendsList = new Set();
    const sentReqs = await fbDb.collection('friend_requests').where('from', '==', myKey).where('status', '==', 'accepted').get();
    sentReqs.docs.forEach(d => friendsList.add(d.data().to));

    const recvReqs = await fbDb.collection('friend_requests').where('to', '==', myKey).where('status', '==', 'accepted').get();
    recvReqs.docs.forEach(d => friendsList.add(d.data().from));

    const f = getFriends();
    f[myKey] = Array.from(friendsList);
    saveFriends(f);

    // 3. Sync Messages (pull last 50 per active conversation)
    const msgs = getMessages();
    for (const other of f[myKey]) {
      const cid = convId(myKey, other);
      try {
        const mSnap = await fbDb.collection('chat_messages').where('cid', '==', cid).orderBy('ts', 'desc').limit(30).get();
        msgs[cid] = mSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a,b) => a.ts - b.ts);
      } catch (e2) {
        /* lipsă index compus: reluăm fără orderBy și sortăm local */
        try {
          const m2 = await fbDb.collection('chat_messages').where('cid', '==', cid).limit(60).get();
          msgs[cid] = m2.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a,b) => (a.ts||0) - (b.ts||0)).slice(-30);
        } catch (e3) { console.warn('Sync conv', cid, e3); }
      }
    }
    saveMessages(msgs);
    window._msgLastSync = Date.now();

    if (!silent) showMsgToast("Cont sincronizat!", "success");
    if (document.body.getAttribute('data-page') === 'messages' && !_activeConv) buildMessagesPage();
  } catch(e) { console.error("Sync error:", e); if (!silent) showMsgToast('Sincronizare eșuată', 'error'); }
}

/* ═══ CERERI PRIETENIE ══════════════════════════════════════ */
window.sendFriendRequest = async function(toUsername) {
  const me = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  if (!me) { if (typeof authShowScreen === 'function') authShowScreen(); return; }
  const from = me.username.toLowerCase();
  const to   = toUsername.toLowerCase();
  if (from === to) return;

  if (typeof fbDb !== 'undefined' && fbReady) {
    try {
      const dup = await fbDb.collection('friend_requests').where('from', '==', from).where('to', '==', to).get();
      if (!dup.empty) { showMsgToast(dup.docs[0].data().status === 'accepted' ? 'Sunteți deja prieteni' : 'Cerere deja trimisă', 'info'); return; }
      await fbDb.collection('friend_requests').add({
        from, to, status: 'pending', ts: Date.now()
      });
      showMsgToast('Cerere trimisă! 🤝', 'success');
      sendMessage(toUsername, `👋 @${me.username} ți-a trimis o cerere de prietenie!`, true);
    } catch (e) { console.error("Req error:", e); }
  }
};

window.respondFriendRequest = async function(fromUsername, accept) {
  const me = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  if (!me || typeof fbDb === 'undefined' || !fbReady) { showMsgToast('Necesită conexiune la cloud', 'error'); return; }
  const myKey = me.username.toLowerCase();
  const fromKey = fromUsername.toLowerCase();

  try {
    const snap = await fbDb.collection('friend_requests')
      .where('from', '==', fromKey).where('to', '==', myKey).where('status', '==', 'pending').get();
    if (snap.empty) return;
    const docId = snap.docs[0].id;

    if (accept) {
      await fbDb.collection('friend_requests').doc(docId).update({ status: 'accepted' });
      sendMessage(fromUsername, `🎊 @${me.username} ți-a acceptat cererea!`, true);
      showMsgToast('Acum sunteți prieteni! 🎉', 'success');
      syncFriendsFromFirestore(true);
    } else {
      await fbDb.collection('friend_requests').doc(docId).delete();
      const rq = getFriendReqs(); rq[myKey] = (rq[myKey] || []).filter(r => r.from !== fromKey); saveFriendReqs(rq);
      buildMessagesPage();
    }
  } catch (e) { console.error("Resp error:", e); }
};

/* ═══ MESAGERIE "APEX INSTANT" ══════════════════════════════ */
let snd_send = null, snd_recv = null;
function _snd(kind) {
  try {
    if (window.rgbFx && typeof rgbFx.isSound === 'function' && !rgbFx.isSound()) return null;
    if (kind === 'send') return snd_send || (snd_send = new Audio('https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3'));
    return snd_recv || (snd_recv = new Audio('https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3'));
  } catch (e) { return null; }
}

let _msgUnsub = null;
let _typingUnsub = null;
let _partnerPresenceUnsub = null;
let _isOtherTyping = false;
let _typingTimeout = null;

function playSendSnd() { const a = _snd('send'); if (a) a.play().catch(()=>{}); }
function playRecvSnd() { const a = _snd('recv'); if (a) a.play().catch(()=>{}); }

window.sendMessage = async function(toUsername, text, isSystem = false, extra = null) {
  const r = await _sendMessage(toUsername, text, isSystem, extra); return r === 'fail' ? false : r;
};
async function _sendMessage(toUsername, text, isSystem, extra) {
  window._msgLastErr = null;
  const me = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  if (!me || (!text?.trim() && !extra)) return false;

  const from = me.username.toLowerCase();
  const to = toUsername.toLowerCase();
  const cid = convId(from, to);

  const msgData = {
    cid: cid,
    from: from,
    to: to,
    text: (text || '').trim(),
    ts: Date.now(),
    read: false,
    isSystem: isSystem,
    type: extra?.type || "text",
    data: extra?.data || null,
    reactions: {}
  };

  if (msgCloudState() !== 'on') await msgEnsureCloud();
  if (typeof fbDb !== 'undefined' && fbReady) {
    try {
      await fbDb.collection('chat_messages').add(msgData);
      if (!isSystem) playSendSnd();
      return true;
    } catch (e) {
      console.error("[Firestore] Eroare trimitere:", e);
      window._msgLastErr = (e && (e.code || e.message)) || 'unknown';
      if (!isSystem) showMsgToast('Trimitere eșuată (' + window._msgLastErr + ')', 'error');
      return 'fail';
    }
  }
  if (!isSystem) showMsgToast('Salvat doar local — celălalt utilizator nu îl primește (fără cloud)', 'info');
  /* fără cloud: salvăm local, ca mesajul să nu se piardă și conversația să rămână vizibilă */
  try {
    const all = getMessages(); const arr = all[cid] || [];
    arr.push({ ...msgData, id: 'local_' + msgData.ts + '_' + Math.random().toString(36).slice(2, 7) });
    all[cid] = arr.slice(-200); saveMessages(all);
    if (!isSystem) playSendSnd();
    if (_activeConv && convId(me.username, _activeConv) === cid) updateChatUIWithFirestoreMessages(all[cid], from);
    return true;
  } catch (e) { return false; }
}

/* ── TYPING INDICATOR ── */
window.msgHandleTyping = function() {
  const me = getCurrentUser();
  if (!me || !_activeConv || typeof fbDb === 'undefined' || !fbReady) return;
  const cid = convId(me.username, _activeConv);
  const now = Date.now();
  if (now - (window._msgTypingLast || 0) < 1500) { clearTimeout(_typingTimeout); const r0 = fbDb.collection('typing_status').doc(`${cid}_${me.username.toLowerCase()}`); _typingTimeout = setTimeout(() => { r0.set({ isTyping: false, ts: Date.now() }, { merge: true }).catch(()=>{}); }, 2000); return; }
  window._msgTypingLast = now;
  const ref = fbDb.collection('typing_status').doc(`${cid}_${me.username.toLowerCase()}`);
  ref.set({ isTyping: true, ts: Date.now() }, { merge: true }).catch(()=>{});
  clearTimeout(_typingTimeout);
  _typingTimeout = setTimeout(() => {
    ref.set({ isTyping: false, ts: Date.now() }, { merge: true });
  }, 2000);
};

/* ── IMAGE SHARING FIX ── */
window.msgTriggerImageUpload = function() {
  if (window.Android && typeof Android.selectChatImageFromPhone === 'function') {
    Android.selectChatImageFromPhone();
  } else {
    alert("Funcție disponibilă doar în aplicația mobilă rGdbet.");
  }
};

window.onChatImageUploaded = async function(base64Data) {
  if (!_activeConv || !base64Data) return;
  base64Data = String(base64Data);
  if (!/^data:|^https?:/i.test(base64Data)) base64Data = 'data:image/jpeg;base64,' + base64Data;
  if (base64Data.length > 900000) { showMsgToast('Imaginea este prea mare (max ~650 KB).', 'error'); return; }
  showMsgToast("Se trimite imaginea...", "info");

  // Trimitere ca mesaj special de tip "image"
  const ok = await sendMessage(_activeConv, "Imagine", false, {
    type: "image",
    data: base64Data
  });

  if (ok) {
    const list = document.getElementById('msgChatList');
    if (list) list.scrollTop = list.scrollHeight;
  }
};

/* ── UI RENDERING ── */
function updateChatUIWithFirestoreMessages(conv, myKey) {
  const list = document.getElementById('msgChatList');
  if (!list) return;

  // Curățăm lista și randerizăm mesajele
  // Păstrăm mesajul de "Sunteți prieteni" doar dacă nu sunt mesaje
  if (conv.length > 0) {
    let lastDay = '';
    list.innerHTML = conv.map(m => {
      const d = m.ts ? new Date(m.ts).toDateString() : ''; let sep = '';
      if (d && d !== lastDay) { lastDay = d; sep = `<div class="msg-day-sep"><span>${escMsgHtml(formatDayLabel(m.ts))}</span></div>`; }
      return sep + renderMsgBubble(m, myKey);
    }).join('');
  } else {
    // Afișăm welcome screen-ul dacă nu există istoric
    const other = _activeConv || "utilizatorul";
    list.innerHTML = `
      <div class="msg-empty" style="margin-top:40px; text-align:center;">
        <div style="font-family:Syncopate; font-size:14px; color:#fff;">@${other}</div>
        <div style="font-family:Rajdhani; color:rgba(255,255,255,0.4); font-size:13px; margin-top:5px;">Sunteți prieteni pe rGdbet. Spune-i salut!</div>
      </div>
    `;
  }

  // Forțăm scroll-ul jos la fiecare actualizare instantanee
  list.scrollTop = list.scrollHeight;
}

/* ── PAGE BUILDERS ── */
let _activeConv = null;
window.buildMessagesPage = function() {
  const page = document.getElementById('page-messages');
  const me = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  if (!page) return;
  page.style.display = 'block'; page.classList.add('active');
  if (!me) { page.innerHTML = `<div class="msg-login-prompt">💬<br/><button class="msg-action-btn" onclick="authShowScreen()">INTRĂ ÎN CONT</button></div>`; return; }
  if (_activeConv) renderChatView(page, me, _activeConv); else renderInboxView(page, me);
  msgPaintCloud();
  if (msgCloudState() !== 'on') msgEnsureCloud().then(ok => {
    if (!ok) return;
    msgStartInbox();
    if (document.body.getAttribute('data-page') === 'messages') {
      if (_activeConv) { if (!_msgUnsub) openConversation(_activeConv); } else { const m2 = getCurrentUser(); if (m2) renderInboxView(page, m2); msgPaintCloud(); }
    }
  });
};

function renderInboxView(page, me) {
  const myKey = me.username.toLowerCase();
  const reqs = getFriendReqs()[myKey] || [];
  const pending = reqs.filter(r => r.status === 'pending' && r.to === myKey);
  const users = typeof getUsers === 'function' ? getUsers() : {};
  const msgs = getMessages();
  const unread = getUnread()[myKey] || {};
  const cids = new Set([...Object.keys(msgs), ...Object.keys(unread)]);

  const list = Array.from(cids).map(cid => {
    const parts = cid.split('::'); if (parts.length < 2) return null;
    const other = parts[0] === myKey ? parts[1] : parts[0];
    const m_ = msgs[cid] || [];
    return { username: other, last: m_[m_.length-1], unread: unread[cid] || 0, ts: m_[m_.length-1]?.ts || 0 };
  }).filter(c => c && c.username !== myKey).sort((a,b) => b.ts - a.ts);

  const friendsList = (getFriends()[myKey] || []);

  page.innerHTML = `
    <div class="side-panel-close-btn" style="background:transparent;"><button onclick="closeMessagesPanel()"><i class="fa-solid fa-xmark"></i></button><span data-no-i18n>MESAJE</span></div>

    <div class="msg-sync-row"><div class="msg-cloud"></div><button class="msg-sync-btn" onclick="syncFriendsFromFirestore()"><i class="fa-solid fa-rotate"></i> SINCRONIZEAZĂ CONT</button></div>

    ${pending.length > 0 ? `<div class="msg-section"><div class="msg-section-title">CERERI PRIETENIE <span class="msg-badge-pill">${pending.length}</span></div>
      ${pending.map(r => `<div class="msg-friend-req-card">
        <div class="msg-req-info">
          <div class="msg-av">${renderAvatarContent(users[r.from]?.avatar)}</div>
          <div style="flex:1;"><strong>@${r.from}</strong></div>
        </div>
        <div class="msg-req-btns">
          <button class="msg-req-accept" onclick="respondFriendRequest('${r.from}',true)">ACCEPTĂ</button>
          <button class="msg-req-reject" onclick="respondFriendRequest('${r.from}',false)">REFUZĂ</button>
        </div>
      </div>`).join('')}</div>` : ''}

    <div class="msg-section"><div class="msg-section-title">PRIETENI</div>
    ${friendsList.length === 0 ? `<div class="msg-empty" style="padding:10px 0;">Niciun prieten. Caută mai jos!</div>` :
      `<div style="display:flex; gap:12px; overflow-x:auto; padding:10px 0; scrollbar-width:none;">
        ${friendsList.map(f => `<div onclick="openConversation('${f}')" style="text-align:center; flex-shrink:0; cursor:pointer;">
          <div class="msg-av" style="width:50px; height:50px; border:2px solid var(--nb);">${renderAvatarContent(users[f.toLowerCase()]?.avatar)}</div>
          <div style="font-size:10px; color:#fff; margin-top:5px; font-weight:600;">@${f}</div>
        </div>`).join('')}
      </div>`
    }</div>

    <div class="msg-section"><div class="msg-section-title">CONVERSAȚII</div>
    ${list.length === 0 ? `<div class="msg-empty">Nicio discuție activă.</div>` : list.map(c => `
      <div class="msg-conv-row ${c.unread > 0 ? 'msg-conv-unread' : ''}" onclick="openConversation('${c.username}')">
        <div class="msg-av">${renderAvatarContent(users[c.username.toLowerCase()]?.avatar)}</div>
        <div style="flex:1;"><div style="display:flex;justify-content:space-between;"><strong>@${escMsgHtml(c.username)}</strong><small>${c.last ? formatMsgTime(c.last.ts) : ''}</small></div>
        <div class="msg-preview-text">${c.last ? (c.last.type === 'image' ? '📷 Imagine' : c.last.type === 'ticket' ? '🎫 Bilet partajat' : escMsgHtml(c.last.text || '')) : 'Mesaj nou'}</div></div>
        ${c.unread > 0 ? `<span class="msg-unread-dot">${c.unread}</span>` : ''}
      </div>`).join('')}</div>

    <div class="msg-section"><div class="msg-section-title">CAUTĂ PARIORI</div><input class="auth-input msg-search-in" oninput="msgSearchUsers(this.value)" placeholder="Introdu username..." autocomplete="off">
    <div id="msgSearchResults" style="margin-top:10px;"></div></div>
  `;
  /* sincronizare silențioasă la deschidere (cel mult o dată pe minut) */
  if (typeof fbDb !== 'undefined' && fbReady && Date.now() - (window._msgLastSync || 0) > 60000) { window._msgLastSync = Date.now(); syncFriendsFromFirestore(true); }
}

function renderChatView(page, me, other) {
  const u = (typeof getUsers === 'function' ? getUsers() : {})[other.toLowerCase()] || { username: other };

  page.innerHTML = `
    <!-- Header chat (Style Facebook) -->
    <div class="msg-chat-header" style="background: rgba(10,15,26,0.95); border-bottom: 1px solid rgba(255,255,255,0.05); padding: 12px 16px; position:sticky; top:0; z-index:1100;">
      <button class="msg-back-btn" onclick="closeConversation()" style="background:none; border:none; color:var(--nb); font-size:20px;">
        <i class="fa-solid fa-arrow-left"></i>
      </button>
      <div style="display:flex; align-items:center; gap:12px; cursor:pointer; flex:1; margin-left:10px;"
           onclick="if(typeof viewUserProfile==='function') viewUserProfile('${other}')">
        <div class="msg-av" style="width:38px;height:38px;border: 1px solid rgba(0,200,255,0.3);">${renderAvatarContent(u.avatar)}</div>
        <div style="display:flex; flex-direction:column;">
          <div class="msg-username" style="font-size:16px; font-weight:700; color:#fff;">@${other}</div>
          <div id="chat-user-status" style="font-size:11px; color:rgba(255,255,255,0.4); margin-top:-1px;">…</div>
          <div class="msg-cloud msg-cloud-sm"></div>
        </div>
      </div>
      <button class="msg-hd-btn" onclick="if(typeof viewUserProfile==='function') viewUserProfile('${other}')" aria-label="Profil"><i class="fa-solid fa-circle-info"></i></button>
    </div>

    <!-- Mesaje (Zona Scroll) -->
    <div class="msg-chat-list fb-messenger-style" id="msgChatList" style="padding: 20px 16px 160px; min-height:85vh; background:transparent;">
      <div class="msg-empty" style="margin-top:40px; text-align:center;">
        <div class="msg-av" style="width:80px;height:80px;margin:0 auto 15px;font-size:40px;">${renderAvatarContent(u.avatar)}</div>
        <div style="font-family:Syncopate; font-size:14px; color:#fff;">@${other}</div>
        <div style="font-family:Rajdhani; color:rgba(255,255,255,0.4); font-size:13px; margin-top:5px;">Sunteți prieteni pe rGdbet</div>
      </div>
    </div>

    <!-- Zona Input + Emojis (Sticky Bottom) -->
    <div class="msg-input-container-fb" style="position:fixed; bottom:82px; left:0; right:0; max-width:500px; margin:0 auto; background:rgba(8,11,16,0.98); border-top:1px solid rgba(255,255,255,0.05); padding:10px 12px; z-index:10000; box-shadow: 0 -8px 30px rgba(0,0,0,0.6);">

      <!-- Emoji Quick Bar -->
      <div class="msg-emoji-bar" style="display:flex; gap:12px; padding:5px 0 10px; overflow-x:auto; scrollbar-width:none;">
        <span onclick="msgAddEmoji('👍')" style="font-size:22px; cursor:pointer;">👍</span>
        <span onclick="msgAddEmoji('❤️')" style="font-size:22px; cursor:pointer;">❤️</span>
        <span onclick="msgAddEmoji('😂')" style="font-size:22px; cursor:pointer;">😂</span>
        <span onclick="msgAddEmoji('🔥')" style="font-size:22px; cursor:pointer;">🔥</span>
        <span onclick="msgAddEmoji('⚽')" style="font-size:22px; cursor:pointer;">⚽</span>
        <span onclick="msgAddEmoji('🏆')" style="font-size:22px; cursor:pointer;">🏆</span>
        <span onclick="msgAddEmoji('💎')" style="font-size:22px; cursor:pointer;">💎</span>
        <span onclick="msgAddEmoji('🤝')" style="font-size:22px; cursor:pointer;">🤝</span>
      </div>

      <div class="msg-input-row" style="display:flex; align-items:center; gap:10px;">
        <button class="msg-tool-btn" onclick="msgShowTicketPicker()" aria-label="Partajează bilet"><i class="fa-solid fa-ticket"></i></button>
        <button class="msg-tool-btn" onclick="msgTriggerImageUpload()" aria-label="Trimite imagine"><i class="fa-solid fa-camera"></i></button>
        <div style="flex:1; position:relative;">
          <input class="msg-input" id="msgInputField" type="text"
                 placeholder="Scrie un mesaj…"
                 oninput="msgHandleTyping()"
                 onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();msgSendCurrent();}"
                 autocomplete="off" maxlength="500" enterkeyhint="send"/>
        </div>
        <button class="msg-send-btn" onclick="msgSendCurrent()" aria-label="Trimite">
          <i class="fa-solid fa-paper-plane"></i>
        </button>
      </div>
    </div>
  `;

  /* Scroll la jos */
  setTimeout(() => {
    const list = document.getElementById('msgChatList');
    if (list) list.scrollTop = list.scrollHeight;
    document.getElementById('msgInputField')?.focus();
  }, 100);
}

/* ── HELPERS ── */
function formatLastSeen(ts) {
  if (!ts) return "";
  const d = new Date(ts); const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const timeStr = d.getHours().toString().padStart(2, '0') + ":" + d.getMinutes().toString().padStart(2, '0');
  if (isToday) return `Văzut azi la ${timeStr}`;
  return `Văzut pe ${d.toLocaleDateString((window.I18N?I18N.locale():'ro-RO'))}`;
}

const EMOJI_LIST = ['👍','❤️','😂','🔥','😢','😡','⚽','🏆','💎','🤝','🚀','💰','📈','🎯','⭐','👏','🙌','😮','🤔','💯','⚽','🏀','🎾','🏒','🏐','🎮','🎰','🔥','✅','❌'];
function buildEmojiPicker() {
  const p = document.getElementById('emoji-picker'); if (!p) return;
  p.innerHTML = EMOJI_LIST.map(e => `<span class="emoji-item" onclick="msgAddEmoji('${e}'); msgToggleEmojiPicker();">${e}</span>`).join('');
}
window.msgToggleEmojiPicker = function() {
  const p = document.getElementById('emoji-picker'); if (!p) return;
  p.style.display = p.style.display === 'grid' ? 'none' : 'grid';
};
window.msgAddEmoji = function(e) { const i = document.getElementById('msgInputField'); if(i) { i.value += e; i.focus(); } };

/* ── CONVERSATION FLOW ── */
window.openConversation = function(username) {
  _activeConv = username;
  const me = getCurrentUser(); if (!me) return;

  // Forțăm navigarea la pagina de mesaje
  if (typeof navigateTo === 'function') navigateTo('messages', null);

  const page = document.getElementById('page-messages');
  if (page) renderChatView(page, me, username);

  const cid = convId(me.username, username);
  msgClearUnread(cid);

  if (typeof fbDb === 'undefined' || !fbReady) {
    updateChatUIWithFirestoreMessages((getMessages()[cid] || []).slice().sort((a,b) => (a.ts||0)-(b.ts||0)), me.username.toLowerCase());
    const st = document.getElementById('chat-user-status'); if (st) st.textContent = 'Offline';
    return;
  }

  // Messages Listener (WhatsApp Style Sync)
  if (_msgUnsub) _msgUnsub();
  let _msgFxReady = false;   // primul snapshot = istoricul, nu mesaj nou
  _msgUnsub = fbDb.collection('chat_messages')
    .where('cid', '==', cid)
    .limitToLast(100)
    .onSnapshot(snap => {
      if (_msgFxReady) {
        const incoming = snap.docChanges().some(ch => ch.type === 'added' && !ch.doc.metadata.hasPendingWrites &&
          (ch.doc.data().from || '') !== me.username.toLowerCase() && !ch.doc.data().isSystem);
        if (incoming && window.rgbFx) rgbFx.message();
      }
      _msgFxReady = true;
      const msgs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
        .sort((a,b) => (a.ts || 0) - (b.ts || 0));
      updateChatUIWithFirestoreMessages(msgs, me.username.toLowerCase());
      msgMarkRead(msgs, me.username.toLowerCase(), cid);
    }, err => {
      console.error("[Firestore] Listener error:", err);
    });

  // Typing Listener
  if (_typingUnsub) _typingUnsub();
  _typingUnsub = fbDb.collection('typing_status').doc(`${cid}_${username.toLowerCase()}`).onSnapshot(doc => {
    if (doc.exists) {
      const data = doc.data();
      _isOtherTyping = data.isTyping && (Date.now() - (data.ts || 0) < 5000);
      // Actualizăm UI-ul pentru indicatorul de tastare
      const list = document.getElementById('msgChatList');
      if (list) {
        const ex = list.querySelector('.typing-bubble');
        if (_isOtherTyping && !ex) {
          const div = document.createElement('div');
          div.className = 'typing-bubble';
          div.innerHTML = `<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>`;
          list.appendChild(div);
          list.scrollTop = list.scrollHeight;
        } else if (!_isOtherTyping && ex) {
          ex.remove();
        }
      }
    }
  });

  // Presence Listener (Facebook Messenger Style)
  if (_partnerPresenceUnsub) _partnerPresenceUnsub();
  _partnerPresenceUnsub = fbDb.collection('users').doc(username.toLowerCase()).onSnapshot(doc => {
    const statusEl = document.getElementById('chat-user-status');
    if (statusEl && doc.exists) {
      const data = doc.data();
      const lastSeen = data.lastSeen;
      const now = Date.now();

      if (lastSeen && (now - lastSeen < 60000)) { // 1 min threshold for "Active Now"
        statusEl.textContent = "Activ(ă) acum";
        statusEl.style.color = "var(--ng)";
      } else if (lastSeen) {
        statusEl.textContent = formatLastSeen(lastSeen);
        statusEl.style.color = "rgba(255,255,255,0.4)";
      } else {
        statusEl.textContent = "Offline"; statusEl.style.color = "rgba(255,255,255,0.4)";
      }
    }
  });
};

function renderMsgBubble(msg, myKey) {
  const isMe   = msg.from === myKey;
  const time   = formatMsgTime(msg.ts);

  if (msg.isSystem) {
    return `
      <div class="msg-bubble-row" style="justify-content:center;margin:10px 0;">
        <div style="background:rgba(255,255,255,0.05);padding:6px 16px;border-radius:20px;border:1px dashed rgba(0,200,255,0.3);font-size:12px;color:rgba(255,255,255,0.6);font-family:Rajdhani,sans-serif;">
          ${escMsgHtml(msg.text)}
        </div>
      </div>`;
  }

  // Randare bilet dacă tipul este "ticket"
  let contentHtml = escMsgHtml(msg.text);
  if (msg.type === "ticket" && msg.data) {
    const t = msg.data;
    contentHtml = `
      <div class="chat-ticket-mini" onclick="if(typeof viewFullImage==='function') viewFullImage('${escMsgHtml(t.photo || '')}')">
        <div class="t-head"><span>rGdbet Ticket</span> <span>${escMsgHtml(t.status?.toUpperCase() || '')}</span></div>
        <div class="t-event">⚽ ${escMsgHtml(t.name || 'Bilet')}</div>
        <div class="t-odds"><span>Cotă: @${(Number(t.odds) || 1).toFixed(2)}</span> <span>Miză: ${Number(t.stake) || 0} RON</span></div>
      </div>
    `;
  } else if (msg.type === "image" && msg.data) {
    contentHtml = `
      <div class="chat-img-wrap">
        <img src="${escMsgHtml(msg.data)}" class="chat-img-msg" onclick="viewFullImage(this.src)"/>
      </div>
    `;
  }

  // Calculare Reacții
  const reactions = msg.reactions || {};
  const reactionValues = Object.values(reactions).filter(v => v !== null);
  const reactionHtml = reactionValues.length > 0 ? `
    <div class="msg-reactions-wrap">
      ${[...new Set(reactionValues)].slice(0, 3).join('')} <span>${reactionValues.length}</span>
    </div>
  ` : '';

  return `
    <div class="msg-bubble-row ${isMe ? 'msg-bubble-row-me' : 'msg-bubble-row-other'}" id="msg_${msg.id}">
      <div class="msg-bubble ${isMe ? 'msg-bubble-me' : 'msg-bubble-other'}"
           onclick="msgToggleReactionMenu('${msg.id}')"
           oncontextmenu="event.preventDefault(); showMsgActions('${msg.id}', '${isMe ? 'me' : 'other'}', '${isMe ? msg.to : msg.from}')">
        ${contentHtml}
        <div class="msg-bubble-time" style="font-size:9px; opacity:0.5; margin-top:4px;">${time} ${isMe && msg.read ? '<i class="fa-solid fa-check-double" style="color:var(--ng)"></i>' : ''}</div>
        ${reactionHtml}
      </div>
      <div id="react_menu_${msg.id}" class="reaction-menu" style="display:none;">
        <span onclick="msgSetReaction('${msg.id}', '👍')">👍</span>
        <span onclick="msgSetReaction('${msg.id}', '❤️')">❤️</span>
        <span onclick="msgSetReaction('${msg.id}', '😂')">😂</span>
        <span onclick="msgSetReaction('${msg.id}', '🔥')">🔥</span>
        <span onclick="msgSetReaction('${msg.id}', '😢')">😢</span>
        <span onclick="msgSetReaction('${msg.id}', '😡')">😡</span>
      </div>
    </div>`;
}

window.msgSendCurrent = async function() {
  if (!_activeConv) return;
  const inp = document.getElementById('msgInputField');
  const text = (inp?.value || '').trim();
  if (!text) return;

  if (inp) inp.value = ''; // Clear immediately for UX

  // Trimitem mesajul
  const ok = await sendMessage(_activeConv, text);
  if (!ok) {
    if (!window._msgLastErr) showMsgToast('Eroare la trimitere mesaj', 'error');
    if (inp) inp.value = text; // Restore text on error
  }

  // Feedback vizual instantaneu: scroll jos dacă e deschis chatul
  const list = document.getElementById('msgChatList');
  if (list) list.scrollTop = list.scrollHeight;
};

window.closeConversation = function() {
  if (_msgUnsub) _msgUnsub(); if (_typingUnsub) _typingUnsub(); if (_partnerPresenceUnsub) _partnerPresenceUnsub();
  _activeConv = null; buildMessagesPage();
};

window.msgShowTicketPicker = function() {
  const bets = JSON.parse(localStorage.getItem('rgb_bets') || '[]');
  const modal = document.createElement('div'); modal.className = 'prof-edit-modal open'; modal.style.zIndex = "20000";
  modal.innerHTML = `<div class="prof-edit-box" style="max-width:400px; max-height:80vh; overflow:hidden; display:flex; flex-direction:column;"><div class="prof-edit-title">ALEGE BILETUL</div><div style="flex:1; overflow-y:auto; margin-bottom:15px;">${bets.slice().reverse().map(b => `<div onclick="msgSendTicket('${b.id}')" style="padding:12px; border-bottom:1px solid rgba(255,255,255,0.1); cursor:pointer; background:rgba(255,255,255,0.02); margin-bottom:5px; border-radius:8px;"><div style="font-weight:700; color:var(--nb);">⚽ ${b.name || 'Bilet'}</div><div style="font-size:11px; color:#aaa;">@${(Number(b.odds) || 1).toFixed(2)} | ${Number(b.stake) || 0} RON</div></div>`).join('')}</div><button class="prof-edit-cancel" onclick="this.closest('.prof-edit-modal').remove()" style="width:100%; padding:12px;">ÎNCHIDE</button></div>`;
  document.body.appendChild(modal);
};

window.msgSendTicket = async function(id) {
  const bets = JSON.parse(localStorage.getItem('rgb_bets') || '[]'); const b = bets.find(x => x.id == id);
  if (b && _activeConv) { document.querySelector('.prof-edit-modal')?.remove(); await sendMessage(_activeConv, "Bilet partajat", false, { type: "ticket", data: b }); }
};

window.msgToggleReactionMenu = function(id) {
  const m = document.getElementById('react_menu_'+id); if (!m) return;
  const was = m.style.display === 'flex'; document.querySelectorAll('.reaction-menu').forEach(x => x.style.display = 'none');
  m.style.display = was ? 'none' : 'flex';
};

window.msgSetReaction = async function(id, emoji) {
  const me = getCurrentUser(); if (!me || !fbReady) return;
  const ref = fbDb.collection('chat_messages').doc(id); const doc = await ref.get();
  if (doc.exists) {
    const reactions = doc.data().reactions || {};
    reactions[me.username] = reactions[me.username] === emoji ? null : emoji;
    if (!reactions[me.username]) delete reactions[me.username];
    await ref.update({ reactions });
  }
  document.querySelectorAll('.reaction-menu').forEach(x => x.style.display = 'none');
};

function formatDayLabel(ts) {
  const d = new Date(ts), n = new Date(), y = new Date(Date.now() - 864e5);
  if (d.toDateString() === n.toDateString()) return 'Azi';
  if (d.toDateString() === y.toDateString()) return 'Ieri';
  return d.toLocaleDateString((window.I18N ? I18N.locale() : 'ro-RO'), { day: 'numeric', month: 'long', year: d.getFullYear() === n.getFullYear() ? undefined : 'numeric' });
}
function formatMsgTime(ts) { if(!ts) return ""; const d = new Date(ts); return String(d.getHours()).padStart(2,'0') + ":" + String(d.getMinutes()).padStart(2,'0'); }
function escMsgHtml(s) { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
window.showMsgToast = function(text, type = 'info') {
  let toast = document.getElementById('msg-toast');
  if (!toast) { toast = document.createElement('div'); toast.id = 'msg-toast'; document.body.appendChild(toast); }
  toast.className = `msg-toast msg-toast-${type} msg-toast-visible`; toast.textContent = text;
  clearTimeout(toast._timer); toast._timer = setTimeout(() => toast.classList.remove('msg-toast-visible'), 3500);
}
window.viewFullImage = function(base64Str) {
  const overlay = document.createElement('div'); overlay.style.cssText = "position:fixed; inset:0; background:rgba(0,0,0,0.9); z-index:10000; display:flex; align-items:center; justify-content:center; cursor:pointer;";
  overlay.onclick = () => overlay.remove(); const img = document.createElement('img'); img.src = base64Str; img.style.cssText = "max-width:95%; max-height:95%; border-radius:10px; box-shadow:0 0 30px rgba(0,200,255,0.3);"; overlay.appendChild(img); document.body.appendChild(overlay);
}
window.msgSearchUsers = function(query) {
  const res = document.getElementById('msgSearchResults'); if (!res || !query || query.trim().length < 1) { if(res) res.innerHTML = ''; return; }
  const me = getCurrentUser(); if(!me) return; const q = query.toLowerCase().trim(); const users = typeof getUsers === 'function' ? getUsers() : {};
  const matches = Object.values(users).filter(u => u.username.toLowerCase() !== me.username.toLowerCase() && u.username.toLowerCase().includes(q));
  res.innerHTML = matches.map(u => `<div class="msg-conv-row" onclick="openConversation('${u.username}')"><div class="msg-av">${renderAvatarContent(u.avatar)}</div><div style="flex:1;"><strong>@${escMsgHtml(u.username)}</strong><br/><small>Parior rGdbet</small></div><button class="msg-req-accept" style="padding:6px 12px; font-size:11px;">CHAT</button></div>`).join('');
};

/* ═══ CLOUD: încărcare Firebase + autentificare + indicator ═══════════ */
let _cloudP = null;
function msgCloudState() {
  if (typeof fbDb === 'undefined' || !fbDb || !fbReady) return 'off';
  return (typeof fbAuth !== 'undefined' && fbAuth && fbAuth.currentUser) ? 'on' : 'wait';
}
function msgPaintCloud() {
  const st = msgCloudState();
  const txt = st === 'on' ? 'Cloud conectat' : st === 'wait' ? 'Se conectează…' : 'Doar local';
  document.querySelectorAll('.msg-cloud').forEach(el => {
    el.className = 'msg-cloud msg-cloud-' + st;
    el.innerHTML = '<i class="fa-solid ' + (st === 'on' ? 'fa-cloud' : st === 'wait' ? 'fa-cloud-arrow-up' : 'fa-cloud-bolt') + '"></i> ' + txt;
    el.title = st === 'off' ? 'Mesajele se salvează doar pe acest telefon; celălalt utilizator nu le primește.' : '';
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
        if (!fbAuth.currentUser) await Promise.race([fbAuth.signInAnonymously(), new Promise((_, rej) => setTimeout(() => rej(new Error('auth-timeout')), 10000))]);
      }
      return msgCloudState() === 'on';
    } catch (e) { window._msgLastErr = (e && (e.code || e.message)) || 'unknown'; console.warn('[Mesaje] cloud:', window._msgLastErr); return false; }
    finally { _cloudP = null; msgPaintCloud(); }
  })();
  msgPaintCloud();
  return _cloudP;
};

/* ═══ NECITITE · CITIT · ACȚIUNI · INBOX LIVE ═══════════════════════ */
function msgMyKey() { const me = typeof getCurrentUser === 'function' ? getCurrentUser() : null; return me && me.username ? me.username.toLowerCase() : null; }

window.getTotalUnread = function () {
  const k = msgMyKey(); if (!k) return 0;
  const u = (getUnread()[k]) || {};
  return Object.keys(u).reduce((n, c) => n + (u[c] || 0), 0);
};

window.updateMsgBadge = function () {
  const btn = document.getElementById('topNotifBtn'), b = document.getElementById('notifBadge');
  const logged = !!msgMyKey();
  if (btn) btn.style.display = logged ? '' : 'none';
  const n = window.getTotalUnread();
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
  if (!todo.length) return;
  try {
    const batch = fbDb.batch();
    todo.slice(0, 400).forEach(m => batch.update(fbDb.collection('chat_messages').doc(m.id), { read: true }));
    batch.commit().catch(() => {});
  } catch (e) {}
  msgClearUnread(cid);
}

/* acțiuni la apăsare lungă / click dreapta */
window.showMsgActions = function (id, who, other) {
  document.getElementById('msg-actions')?.remove();
  const el = document.getElementById('msg_' + id); const txt = el ? (el.querySelector('.msg-bubble')?.firstChild?.textContent || '').trim() : '';
  const ov = document.createElement('div'); ov.id = 'msg-actions'; ov.className = 'msg-actions-ov';
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  ov.innerHTML = `<div class="msg-actions-box">
    <div class="msg-actions-emojis">${['👍','❤️','😂','🔥','😢','😡'].map(e => `<span onclick="msgSetReaction('${id}','${e}');document.getElementById('msg-actions')?.remove()">${e}</span>`).join('')}</div>
    <button onclick="msgCopyText('${id}')"><i class="fa-regular fa-copy"></i> Copiază textul</button>
    ${who === 'me' ? `<button class="danger" onclick="msgDeleteMsg('${id}')"><i class="fa-solid fa-trash"></i> Șterge mesajul</button>` : ''}
    <button class="cancel" onclick="document.getElementById('msg-actions')?.remove()">ÎNCHIDE</button></div>`;
  document.body.appendChild(ov);
};
window.msgCopyText = function (id) {
  const el = document.getElementById('msg_' + id); const b = el && el.querySelector('.msg-bubble');
  const t = b ? Array.from(b.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim() : '';
  try { navigator.clipboard.writeText(t); showMsgToast('Copiat', 'success'); } catch (e) { showMsgToast('Nu s-a putut copia', 'error'); }
  document.getElementById('msg-actions')?.remove();
};
window.msgDeleteMsg = async function (id) {
  document.getElementById('msg-actions')?.remove();
  try {
    if (String(id).indexOf('local_') === 0) {
      const all = getMessages(); Object.keys(all).forEach(c => { all[c] = (all[c] || []).filter(m => m.id !== id); }); saveMessages(all);
      if (_activeConv) { const me = getCurrentUser(); updateChatUIWithFirestoreMessages(getMessages()[convId(me.username, _activeConv)] || [], me.username.toLowerCase()); }
    } else if (typeof fbDb !== 'undefined' && fbReady) { await fbDb.collection('chat_messages').doc(id).delete(); }
    showMsgToast('Mesaj șters', 'info');
  } catch (e) { showMsgToast('Nu s-a putut șterge', 'error'); }
};

/* inbox live: mesaje necitite primite → contor, notificare, listă actualizată */
let _inboxUnsub = null, _inboxFor = null, _inboxReady = false;
function msgStartInbox() {
  const key = msgMyKey();
  if (!key || typeof fbDb === 'undefined' || !fbReady) return;
  if (_inboxUnsub && _inboxFor === key) return;
  if (_inboxUnsub) { _inboxUnsub(); _inboxUnsub = null; }
  _inboxFor = key; _inboxReady = false;
  _inboxUnsub = fbDb.collection('chat_messages').where('to', '==', key).where('read', '==', false).onSnapshot(snap => {
    const counts = {}, store = getMessages(); let touched = false;
    snap.docs.forEach(d => {
      const m = { id: d.id, ...d.data() };
      counts[m.cid] = (counts[m.cid] || 0) + 1;
      const arr = store[m.cid] || [];
      if (!arr.some(x => x.id === m.id)) { arr.push(m); arr.sort((a, b) => (a.ts || 0) - (b.ts || 0)); store[m.cid] = arr.slice(-200); touched = true; }
    });
    if (touched) saveMessages(store);
    /* conversația deschisă se citește singură */
    if (_activeConv) { const open = convId(key, _activeConv); delete counts[open]; }
    const all = getUnread(); all[key] = counts; saveUnread(all);
    if (_inboxReady && !snap.metadata.hasPendingWrites) {
      const fresh = snap.docChanges().some(ch => ch.type === 'added' && !(ch.doc.data().isSystem) && (!_activeConv || ch.doc.data().cid !== convId(key, _activeConv)));
      if (fresh) { playRecvSnd(); if (window.rgbFx && rgbFx.message) rgbFx.message(); }
    }
    _inboxReady = true;
    updateMsgBadge();
    const pg = document.getElementById('page-messages');
    if (pg && pg.classList.contains('active') && !_activeConv && document.body.getAttribute('data-page') === 'messages') { const me = getCurrentUser(); if (me) renderInboxView(pg, me); }
  }, err => console.warn('[Mesaje] inbox live indisponibil:', err && err.message));
}

(function msgInit() {
  let lastBeat = 0;
  setInterval(() => {
    updateMsgBadge();
    const key = msgMyKey();
    if (!key) { if (_inboxUnsub) { _inboxUnsub(); _inboxUnsub = null; _inboxFor = null; } return; }
    if (!(typeof fbReady !== 'undefined' && fbReady)) { msgEnsureCloud(); return; }
    if (typeof fbDb !== 'undefined') {
      msgStartInbox();
      if (Date.now() - lastBeat > 30000) { lastBeat = Date.now(); try { fbDb.collection('users').doc(key).set({ lastSeen: Date.now() }, { merge: true }).catch(() => {}); } catch (e) {} }
    }
  }, 4000);
})();

window.msApi = { getMyFriends: window.getMyFriends, getTotalUnread: window.getTotalUnread, updateMsgBadge: window.updateMsgBadge };
