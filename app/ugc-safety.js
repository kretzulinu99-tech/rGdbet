/* ugc-safety.js — raportare și blocare pentru conținutul generat de utilizatori din Feed, Mesaje și Profil (cerință Google Play).
   • „⋯” pe postările altor utilizatori: Raportează postarea / Raportează utilizatorul / Blochează.
   • Raportul se trimite în Firestore `reports` (doar scriere); blocarea e per cont (rgb_blocked_users)
     și se copiază în Firestore `blocks`, unde regulile opresc mesajele și cererile de prietenie ale celui blocat.
   • Postările și comentariile utilizatorilor blocați sunt ascunse; messages.js folosește rgBlockedUsers.isBlocked și evenimentul rg-block-change. */
(function () {
  'use strict';
  var KEY = 'rgb_blocked_users', REASONS = [['spam', 'Spam'], ['harassment', 'Hărțuire sau limbaj jignitor'], ['illegal', 'Conținut ilegal sau periculos'], ['gambling_ad', 'Reclamă la jocuri de noroc / operatori'], ['other', 'Altceva']];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function meName() { try { var u = typeof getCurrentUser === 'function' ? getCurrentUser() : null; return u && u.username ? String(u.username).toLowerCase() : ''; } catch (e) { return ''; } }
  function list() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string'; }) : []; } catch (e) { return []; } }
  function save(a) { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 500))); }
  function isBlocked(n) { return list().indexOf(String(n).toLowerCase()) > -1; }
  function changed() { try { document.dispatchEvent(new CustomEvent('rg-block-change')); } catch (e) {} schedule(); }

  /* ── copia din cloud a listei (blocks/{uid meu}_{uid blocat}); eșecul nu afectează blocarea locală ── */
  var SK = 'rgb_blocked_synced', syncedFor = null;
  function synced() { try { var a = JSON.parse(localStorage.getItem(SK) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function setSynced(a) { localStorage.setItem(SK, JSON.stringify(a.slice(0, 500))); }
  function cloudUid() { try { var u = fbAuth.currentUser; return (u && !u.isAnonymous && typeof fbDb !== 'undefined' && fbDb && typeof window.rgUidOf === 'function') ? u.uid : null; } catch (e) { return null; } }
  function warn(e) { console.warn('[Blocare] cloud:', e && (e.code || e.message)); }
  async function cloudBlock(n) {
    var me = cloudUid(); if (!me) return;
    try {
      var t = await window.rgUidOf(n); if (!t || t === me) return;
      await fbDb.collection('blocks').doc(me + '_' + t).set({ by: me, target: t, name: n, ts: Date.now() });
      if (cloudUid() === me) { var s = synced(); if (s.indexOf(n) < 0) { s.push(n); setSynced(s); } }
    } catch (e) { warn(e); }
  }
  async function cloudUnblock(n) {
    var me = cloudUid(); if (!me) return;
    try {
      var q = await fbDb.collection('blocks').where('by', '==', me).get();
      await Promise.all(q.docs.filter(function (d) { return d.data().name === n; }).map(function (d) { return d.ref.delete(); }));
      if (cloudUid() === me) setSynced(synced().filter(function (x) { return x !== n; }));
    } catch (e) { warn(e); }
  }
  /* la conectare: aduce blocările de pe alte telefoane și le urcă pe cele făcute fără conexiune */
  async function syncBlocks() {
    var me = cloudUid(), nm = meName(); if (!me || !nm || syncedFor === me + nm) return;
    if (typeof window.rgDataOwnerOk === 'function' && !window.rgDataOwnerOk()) return;
    syncedFor = me + nm;
    try {
      var q = await fbDb.collection('blocks').where('by', '==', me).get();
      if (cloudUid() !== me || meName() !== nm) { syncedFor = null; return; }
      var cloud = q.docs.map(function (d) { return d.data().name; }), was = synced(), loc = list();
      var keep = loc.filter(function (n) { return cloud.indexOf(n) > -1 || was.indexOf(n) < 0; });   /* deblocat pe alt telefon → dispare și aici */
      var next = keep.concat(cloud.filter(function (n) { return keep.indexOf(n) < 0; }));
      setSynced(cloud);
      if (next.slice().sort().join() !== loc.slice().sort().join()) { save(next); changed(); }
      for (var i = 0; i < next.length; i++) if (cloud.indexOf(next[i]) < 0) await cloudBlock(next[i]);
    } catch (e) { warn(e); }
  }
  setInterval(syncBlocks, 5000);

  function toast(m, t) { if (typeof showMsgToast === 'function') { try { showMsgToast(m, t || 'success'); return; } catch (e) {} } alert(m); }
  window.rgBlockedUsers = { list: list, isBlocked: isBlocked };

  function authorOf(card) { var a = card.querySelector('[data-sf-user]'); return a ? a.getAttribute('data-sf-user') : ''; }
  var pend = 0;
  function decorate() {
    pend = 0;
    var feed = document.getElementById('sf-feed'); if (!feed) return;
    var me = meName();
    feed.querySelectorAll('.sf-card[data-pid]').forEach(function (card) {
      var au = authorOf(card), low = au.toLowerCase();
      if (!au) return;
      card.style.display = isBlocked(low) ? 'none' : '';
      if (low !== me && !card.querySelector('.ugc-more')) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'ugc-more'; b.setAttribute('data-ugc', 'menu');
        b.setAttribute('data-pid', card.getAttribute('data-pid')); b.setAttribute('data-au', au); b.setAttribute('aria-label', 'Raportează sau blochează'); b.textContent = '⋯';
        card.appendChild(b);
      }
    });
    feed.querySelectorAll('.sf-comm').forEach(function (c) {
      var a = c.querySelector('.soc-comment-author'); if (!a) return;
      c.style.display = isBlocked(a.textContent.replace(/^@/, '')) ? 'none' : '';
    });
  }
  function schedule() { if (!pend) pend = requestAnimationFrame(decorate); }
  new MutationObserver(function (m) { if (document.getElementById('sf-feed')) schedule(); }).observe(document.body, { childList: true, subtree: true });

  function sheet(html) {
    close();
    var d = document.createElement('div'); d.className = 'sf-sheet'; d.id = 'ugc-sheet';
    d.innerHTML = '<div class="sf-sheet-box">' + html + '</div>'; document.body.appendChild(d);
    d.addEventListener('click', function (e) { if (e.target === d) close(); });
  }
  function close() { var s = document.getElementById('ugc-sheet'); if (s) s.remove(); }
  function menu(pid, au) {
    var bl = isBlocked(au);
    sheet('<div class="sf-sheet-title">@' + esc(au) + '</div>' +
      (pid ? '<button class="sf-chip sf-wide" data-ugc="report-post" data-pid="' + esc(pid) + '" data-au="' + esc(au) + '"><i class="fa-solid fa-flag"></i> Raportează postarea</button>' : '') +
      '<button class="sf-chip sf-wide" data-ugc="report-user" data-pid="' + esc(pid) + '" data-au="' + esc(au) + '"><i class="fa-solid fa-user-slash"></i> Raportează utilizatorul</button>' +
      '<button class="sf-chip sf-wide" data-ugc="' + (bl ? 'unblock' : 'block') + '" data-au="' + esc(au) + '"><i class="fa-solid fa-ban"></i> ' + (bl ? 'Deblochează' : 'Blochează') + ' @' + esc(au) + '</button>' +
      (list().length ? '<button class="sf-chip sf-wide" data-ugc="blocked">Utilizatori blocați (' + list().length + ')</button>' : '') +
      '<button class="sf-chip sf-wide" data-ugc="close">Anulează</button>');
  }
  function reasons(type, pid, au) {
    sheet('<div class="sf-sheet-title">Motivul raportării</div>' + REASONS.map(function (r) {
      return '<button class="sf-chip sf-wide" data-ugc="send" data-type="' + type + '" data-pid="' + esc(pid) + '" data-au="' + esc(au) + '" data-r="' + r[0] + '">' + esc(r[1]) + '</button>';
    }).join('') + '<button class="sf-chip sf-wide" data-ugc="close">Anulează</button>');
  }
  function blockedView() {
    sheet('<div class="sf-sheet-title">Utilizatori blocați</div>' + (list().map(function (n) {
      return '<button class="sf-chip sf-wide" data-ugc="unblock" data-list="1" data-au="' + esc(n) + '">Deblochează @' + esc(n) + '</button>';
    }).join('') || '<div class="sf-state">Nimeni nu este blocat.</div>') + '<button class="sf-chip sf-wide" data-ugc="close">Închide</button>');
  }
  async function send(type, pid, au, reason) {
    var u = null; try { u = (typeof fbAuth !== 'undefined' && fbAuth) ? fbAuth.currentUser : null; } catch (e) {}
    if (!u || typeof fbDb === 'undefined' || !fbDb) { close(); toast('Pentru a trimite un raport trebuie să fii conectat la contul cloud.', 'error'); return; }
    try {
      await fbDb.collection('reports').add({ type: type, postId: String(pid || 'profil').slice(0, 80), author: String(au).slice(0, 32), reporterUid: u.uid, reason: reason, ts: Date.now() });
      close(); toast('Raport trimis. Mulțumim, îl verificăm în cel mai scurt timp.');
    } catch (e) { close(); toast('Raportul nu a putut fi trimis acum. Încearcă din nou.', 'error'); }
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-ugc]'); if (!t) return;
    e.preventDefault(); e.stopPropagation();
    var a = t.getAttribute('data-ugc'), au = t.getAttribute('data-au') || '', pid = t.getAttribute('data-pid') || '';
    if (a === 'menu') return menu(pid, au);
    if (a === 'close') return close();
    if (a === 'report-post') return reasons('post', pid, au);
    if (a === 'report-user') return reasons('user', pid, au);
    if (a === 'report-msg') { var ma = document.getElementById('msg-actions'); if (ma) ma.remove(); return reasons('user', pid, au); }
    if (a === 'send') return send(t.getAttribute('data-type'), pid, au, t.getAttribute('data-r'));
    if (a === 'block') { var l = list(), k = au.toLowerCase(); if (l.indexOf(k) < 0) l.push(k); save(l); close(); changed(); cloudBlock(k); toast('@' + au + ' a fost blocat. Nu îi mai vezi postările, comentariile și mesajele.'); return; }
    if (a === 'unblock') { var uk = au.toLowerCase(), inList = t.closest('#ugc-sheet') && t.hasAttribute('data-list'); save(list().filter(function (x) { return x !== uk; })); changed(); cloudUnblock(uk); if (inList) return blockedView(); close(); toast('@' + au + ' a fost deblocat.'); return; }
    if (a === 'blocked') return blockedView();
  }, true);
})();
