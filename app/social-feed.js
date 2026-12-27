/* ═══════════════════════════════════════════════════════════════
   social-feed.js — Feed social stil Facebook (izolat de restul app-ului)
   Date în Firestore `shared_feed` (aceeași schemă ca feed-ul vechi: likes[], dislikes[], comments[]).
═══════════════════════════════════════════════════════════════ */
'use strict';

(function () {
  const PAGE_SIZE = 10;
  const MAX_IMG_BYTES = 5 * 1024 * 1024;
  const IMG_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const SHARE_BASE = 'https://kretzulinu99-tech.github.io/rGdbet/app/';
  const COL = { posts: 'shared_feed', shares: 'social_shares' }; // shared_feed = colecția existentă (reguli deja permisive)

  const S = {
    posts: [], cursor: null, done: false, loading: false, error: null,
    myReact: {},            // postId -> 'like' | 'dislike'
    draft: { image: null, tickets: [] },
    legacyLoaded: false
  };

  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const ro = () => (typeof currentLang === 'undefined' ? 'ro' : currentLang) === 'ro';
  const toast = (t, type) => { if (window.showMsgToast) showMsgToast(t, type || 'info'); else alert(t); };
  const db = () => (typeof fbDb !== 'undefined' && fbReady ? fbDb : null);
  const me = () => { const u = typeof getCurrentUser === 'function' ? getCurrentUser() : null; if (!u || !u.username || !window.rgSafeUser) return u; const sn = window.rgSafeUser(u.username); return sn && sn !== u.username ? Object.assign({}, u, { username: sn }) : u; };
  const find = (id) => S.posts.find(p => p.id === id);

  function timeAgo(ts) {
    if (!ts) return '';
    const s = Math.max(1, Math.floor((Date.now() - ts) / 1000));
    if (s < 60) return ro() ? 'acum' : 'just now';
    const m = Math.floor(s / 60); if (m < 60) return m + (ro() ? ' min' : 'm');
    const h = Math.floor(m / 60); if (h < 24) return h + (ro() ? ' h' : 'h');
    const d = Math.floor(h / 24); if (d < 7) return d + (ro() ? ' z' : 'd');
    return new Date(ts).toLocaleDateString((window.I18N?I18N.locale():(ro()?'ro-RO':'en-GB')), { day: '2-digit', month: 'short', year: 'numeric' });
  }

  /* ───────── Date (local-first, sincronizare cloud când e permisă) ───────── */
  function normalize(id, d) {
    const u = me();
    const likes = (d.likes || []).slice(), dislikes = (d.dislikes || []).slice(), comments = (d.comments || []).slice();
    if (u) { if (likes.includes(u.username)) S.myReact[id] = 'like'; else if (dislikes.includes(u.username)) S.myReact[id] = 'dislike'; else delete S.myReact[id]; }
    return {
      id, legacy: false,
      author: d.author, postedAt: d.postedAt || 0,
      text: d.text || '', image: d.image || null, tickets: d.tickets || [],
      repostOf: d.repostOf || null,
      likes, dislikes, comments,
      likeCount: likes.length, dislikeCount: dislikes.length, commentCount: comments.length,
      shareCount: d.shareCount || 0
    };
  }

  function toRaw(p) {
    return { id: p.id, author: p.author, postedAt: p.postedAt, text: p.text, image: p.image, tickets: p.tickets, repostOf: p.repostOf, likes: p.likes, dislikes: p.dislikes, comments: p.comments, shareCount: p.shareCount };
  }

  /* pending = scrisă aici și încă neconfirmată de server; restul copiei locale e doar pentru afișare fără internet */
  const toLocal = (p) => (p.pending ? Object.assign(toRaw(p), { pending: true }) : toRaw(p));
  const sent = (id) => (ok) => { const p = find(id); if (ok && p && p.pending) { delete p.pending; persist(); } };
  function persist() {
    try { savePosts(S.posts.map(toLocal)); }
    catch (e) { try { savePosts(S.posts.filter((p, i) => p.pending || i < 20).map(p => (p.pending ? toLocal(p) : Object.assign(toRaw(p), { image: null })))); } catch (e2) {} }
  }

  function syncFields(p) { p.likeCount = p.likes.length; p.dislikeCount = p.dislikes.length; p.commentCount = p.comments.length; }

  /* Stare cloud: null = necunoscut, true = sincronizat, false = doar local */
  const CL = { ok: null, err: '', unsub: null, authTried: false };

  function setStatus(ok, err) {
    CL.ok = ok; CL.err = err || '';
    const el = document.getElementById('sf-status'); if (!el) return;
    if (ok === false) {
      el.innerHTML = `<div class="sf-banner sf-banner-warn"><i class="fa-solid fa-cloud-bolt"></i><div><b>${ro() ? 'Doar local' : 'Local only'}</b> — ${ro() ? 'postările tale nu sunt vizibile altor utilizatori' : 'your posts are not visible to others'}${CL.err ? ` <span class="sf-code">(${esc(CL.err)})</span>` : ''}${/permission/i.test(CL.err) ? `<br><small>${(typeof window.rgIdentityOk === 'function' && me() && !window.rgIdentityOk() && window.rgIdentityMsg) ? esc(window.rgIdentityMsg()) : (ro() ? 'Serverul nu a primit modificarea. Vezi în Profil dacă adresa de email este confirmată.' : 'The server did not accept the change. Check in Profile that your email address is confirmed.')}</small>` : ''}</div><button class="sf-chip" data-sf="resync">${ro() ? 'Reîncearcă' : 'Retry'}</button></div>`;
    } else if (ok === true) {
      el.innerHTML = `<div class="sf-banner sf-banner-ok"><i class="fa-solid fa-cloud-arrow-up"></i> ${ro() ? 'Sincronizat — feed live' : 'Synced — live feed'}</div>`;
    } else el.innerHTML = '';
  }

  async function ensureAuth() {
    if (typeof fbLoadSDK === 'function' && !db()) await fbLoadSDK();
    if (!db()) throw new Error('offline');
    try { await tryAuth(); } catch (e) { console.warn('[SocialFeed] auth indisponibil, continui fără:', errCode(e)); }
  }
  async function tryAuth() {
    if (typeof fbAuth !== 'undefined' && fbAuth && !fbAuth.currentUser) {
      // așteptăm restaurarea sesiunii, apoi autentificare anonimă
      await new Promise(res => { const un = fbAuth.onAuthStateChanged(() => { un(); res(); }); setTimeout(res, 4000); });
      if (!fbAuth.currentUser && (me() || /[?&]share=/.test(location.search))) {
        await Promise.race([fbAuth.signInAnonymously(), new Promise((_, rej) => setTimeout(() => rej(new Error('auth-timeout')), 10000))]);
      }
    }
  }

  const cloudUid = () => (typeof fbAuth !== 'undefined' && fbAuth && fbAuth.currentUser ? fbAuth.currentUser.uid : null);
  const withUid = (post) => (cloudUid() ? Object.assign({}, post, { uid: cloudUid() }) : post);
  /* prima salvare în cloud: doar aprecierile și comentariile mele (firestore.rules, newPostOk) */
  const prima = (p) => { const u = me(), eu = (x) => !!u && x === u.username; return withUid(Object.assign(toRaw(p), { likes: p.likes.filter(eu), dislikes: p.dislikes.filter(eu), comments: p.comments.filter((c) => eu(c.author)).slice(0, 3), shareCount: 0 })); };
  const errCode = (e) => (e && (e.code || e.message)) || 'unknown';
  const verified = () => (window.rgAdresaOk ? window.rgAdresaOk() : true);   // account-verify.js; altfel deschide fereastra de confirmare

  /* update; dacă documentul nu există încă în cloud (postare doar locală a mea) îl creăm întreg */
  async function upd(f, id, data, post) {
    const ref = f.collection(COL.posts).doc(id);
    try { await ref.update(data); }
    catch (e) {
      const u = me();
      if (errCode(e) === 'not-found' && post && u && post.author === u.username) await ref.set(prima(post));
      else throw e;
    }
  }

  async function cloud(fn) {
    try {
      /* acțiune de scriere fără cont social activ → cerem parola o singură dată */
      if (me() && typeof window.rgIdentityOk === 'function' && !window.rgIdentityOk() && window.rgIdentityState && window.rgIdentityState() === 'none' && window.rgIdentityUnlock) await window.rgIdentityUnlock({});
      await ensureAuth();
      await fn(db(), firebase.firestore.FieldValue);
      if (CL.ok !== true) { setStatus(true); startLive(); }
      return true;
    } catch (e) {
      console.warn('[SocialFeed] cloud:', errCode(e));
      setStatus(false, errCode(e));
      if (errCode(e) === 'permission-denied') verified();      // contul s-a activat abia acum: serverul cere și adresa confirmată
      return false;
    }
  }

  function mergeDoc(id, d) {
    const np = normalize(id, d);
    const i = S.posts.findIndex(x => x.id === id);
    if (i >= 0) S.posts[i] = np; else S.posts.push(np);
  }

  function typing() {
    const a = document.activeElement;
    return !!(a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && a.closest && a.closest('#sf-feed'));
  }

  function startLive() {
    if (CL.unsub || !db()) return;
    try {
      CL.unsub = db().collection(COL.posts).orderBy('postedAt', 'desc').limit(30).onSnapshot(snap => {
        let changed = false;
        snap.docChanges().forEach(ch => {
          /* „removed” înseamnă și că o postare a ieșit din primele 30, împinsă de una nouă: aceea nu e ștearsă */
          if (ch.type === 'removed') { if (snap.size === 30 && (ch.doc.data().postedAt || 0) < (snap.docs[29].data().postedAt || 0)) return; S.posts = S.posts.filter(x => x.id !== ch.doc.id); changed = true; }
          else if (!ch.doc.metadata.hasPendingWrites) { mergeDoc(ch.doc.id, ch.doc.data()); changed = true; }
        });
        if (changed) { S.posts.sort((a, b) => b.postedAt - a.postedAt); persist(); if (!typing()) render(); }
      }, err => { CL.unsub = null; setStatus(false, errCode(err)); });
    } catch (e) { CL.unsub = null; }
  }

  async function flushLocal() {
    const u = me(); if (!u) return;
    const mine = S.posts.filter(p => p.pending && p.author === u.username);
    for (const p of mine) {
      try {
        const ref = db().collection(COL.posts).doc(p.id);
        if (!(await ref.get()).exists) await ref.set(prima(p));   // ajunsă deja: nu-i pierdem aprecierile și comentariile
        sent(p.id)(true);
      } catch (e) { setStatus(false, errCode(e)); return; }
    }
  }

  async function loadPage(reset) {
    if (S.loading) return;
    if (reset) { S.posts = []; S.cursor = null; S.done = false; S.error = null; }
    if (S.done) return;
    S.loading = true; render();
    const first = S.posts.length === 0;
    let cloudPosts = [], cloudOk = false;
    try {
      await ensureAuth();
      let q = db().collection(COL.posts).orderBy('postedAt', 'desc').limit(PAGE_SIZE);
      if (S.cursor) q = q.startAfter(S.cursor);
      const snap = await q.get();
      snap.forEach(doc => cloudPosts.push(normalize(doc.id, doc.data())));
      S.cursor = snap.docs[snap.docs.length - 1] || S.cursor;
      if (snap.size < PAGE_SIZE) S.done = true;
      cloudOk = true;
    } catch (e) {
      console.warn('[SocialFeed] cloud read', errCode(e));
      S.done = true; setStatus(false, errCode(e));
    }
    const cloudIds = new Set(cloudPosts.map(p => p.id));
    if (first) {
      let local = []; try { local = getPosts(); } catch (e) {}
      const u = me(), migrat = localStorage.getItem('rgb_feed_v') === '2';
      const oldest = S.done ? 0 : Math.min(...cloudPosts.map(p => p.postedAt || 0));
      /* prima pornire cu versiunea nouă: postările mele vechi, nemarcate, care lipsesc din cloud au rămas poate doar aici → le urcăm o dată */
      const wait = (l) => l.pending || (cloudOk && !migrat && u && l.author === u.username && (l.postedAt || 0) >= oldest);
      /* cu internet, feedul este cel din cloud (la fel pe toate dispozitivele) plus ce așteaptă să urce; fără internet, copia locală */
      local.filter(l => l && l.id && !cloudIds.has(l.id) && (!cloudOk || wait(l))).forEach(l => { const n = normalize(l.id, l); if (wait(l)) n.pending = true; cloudPosts.push(n); });
      if (cloudOk && u) localStorage.setItem('rgb_feed_v', '2');
    }
    const have = new Set(S.posts.map(p => p.id));
    S.posts = S.posts.concat(cloudPosts.filter(p => !have.has(p.id)));
    S.posts.sort((a, b) => b.postedAt - a.postedAt);
    persist();
    S.loading = false; render();
    if (cloudOk) {
      if (first) await flushLocal();
      if (CL.ok !== false) { setStatus(true); startLive(); }
    }
  }

  /* ───────── Randare ───────── */
  function ticketHtml(t, postId) {
    if (window.rgTicketHtml) return rgTicketHtml(t);   // biletul cu cotor, ca în pagina Bilete
    const curr = typeof getCurrency === 'function' ? getCurrency() : 'RON';
    const st = t.status;
    const label = st === 'win' ? (ro() ? 'CÂȘTIGĂTOR' : 'WINNER') : st === 'loss' ? (ro() ? 'PIERDUT' : 'LOST') : st === 'cashout' ? 'CASHOUT' : (ro() ? 'ÎN AȘTEPTARE' : 'PENDING');
    const cls = st === 'win' || st === 'cashout' ? 'stamp-win' : st === 'loss' ? 'stamp-loss' : 'stamp-pending';
    const odds = parseFloat(t.odds) || 0, stake = parseFloat(t.stake) || 0;
    const payout = st === 'cashout' ? (parseFloat(t.cashoutAmount) || 0) : st === 'loss' ? 0 : stake * odds;
    const grouped = {};
    (t.events || []).forEach(ev => { const k = ev.match || ev.name || 'Meci'; (grouped[k] = grouped[k] || []).push(ev); });
    const events = Object.keys(grouped).map(k => `
      <div class="soc-event-row">
        ${grouped[k][0].league ? `<div class="sf-league">${esc(grouped[k][0].league)}</div>` : ''}
        <span class="soc-ev-match" style="color:rgb(var(--k))">⚽ ${esc(k)}</span>
        ${grouped[k].map(ev => `<div class="soc-ev-market-line"><span class="soc-ev-market" style="color:rgb(var(--n) / .7)">${esc(ev.market || (ro() ? 'Pronostic' : 'Market'))}</span><span class="soc-ev-odds" style="color:rgb(var(--k))">@${(parseFloat(ev.odds) || 0).toFixed(2)}</span></div>`).join('')}
      </div>`).join('');
    return `
      <div class="soc-ticket-realistic sf-ticket" style="background:#fff !important;color:rgb(var(--k)) !important">
        <div class="soc-ticket-header"><span class="soc-ticket-brand sb-logo"><i class="fa-solid fa-crown sb-crown"></i><span class="logo-rgd">rGd</span><span class="logo-bet">bet</span></span><span class="soc-ticket-stamp ${cls}">${label}</span></div>
        ${(() => { const n = Math.max(1, Math.min(5, parseInt(t.confidence) || 0)); return t.confidence ? `<div class="sb-conf"><span class="sb-conf-lbl">${ro() ? 'NIVEL ÎNCREDERE' : 'CONFIDENCE'}</span><span class="sb-stars">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span></div>` : ''; })()}
        <div class="sb-ticket-type"><b>${(t.events || []).length > 1 ? (ro() ? 'Bilet combinat' : 'Accumulator') : (ro() ? 'Bilet simplu' : 'Single')}</b><span>${(t.events || []).length || 1} ${ro() ? 'selecții' : 'selections'}</span></div>
        <div class="soc-ticket-body">${events}</div>
        <div class="soc-ticket-footer" style="border-top:1px dashed rgb(var(--n) / .12);padding-top:12px;margin-top:12px">
          <div class="soc-total-odds-box"><div class="soc-total-lbl">${ro() ? 'COTĂ TOTALĂ' : 'TOTAL ODDS'}</div><div class="soc-total-val" style="color:rgb(var(--k))">@${odds.toFixed(2)}</div></div>
          <div style="text-align:right"><div class="soc-total-lbl">${ro() ? 'MIZĂ' : 'STAKE'}</div><div style="font-weight:700;font-size:15px;color:rgb(var(--k))">${stake ? stake + ' ' + esc(curr) : '-'}</div></div>
        </div>
        <div class="soc-ticket-footer" style="border:none;margin-top:4px;padding-top:0">
          <div class="soc-total-odds-box"><div class="soc-total-lbl">${ro() ? 'CÂȘTIG POSIBIL' : 'POTENTIAL PAYOUT'}</div><div style="font-weight:700;font-size:17px;color:${st === 'loss' ? '#d32f2f' : '#2e7d32'}">${payout.toFixed(2)} ${esc(curr)}</div></div>
        </div>
      </div>`;
  }

  function headerHtml(author, ts, extra) {
    const au = (window.rgPublicUser && rgPublicUser(author)) || (typeof getUsers === 'function' ? getUsers() : {})[String(author || '').toLowerCase()];
    const badge = typeof getVerificationBadge === 'function' ? getVerificationBadge(author) : '';
    const av = typeof renderAvatarContent === 'function' ? renderAvatarContent(au && au.avatar) : '';
    const a = esc(author);
    return `<div class="soc-post-header">
      <div class="soc-post-avatar" data-sf-user="${a}">${av}</div>
      <div class="soc-post-meta"><div class="soc-post-author" data-sf-user="${a}">@${a} ${badge}</div><div class="soc-post-date">${timeAgo(ts)}</div></div>
      <div class="soc-post-actions">${extra || ''}</div></div>`;
  }

  function postHtml(p) {
    const u = me();
    const mine = u && p.author === u.username;
    const r = S.myReact[p.id];
    const id = esc(p.id);
    const del = mine && !p.legacy ? `<button class="soc-action-ico danger" data-sf="delpost" data-id="${id}" title="${ro() ? 'Șterge' : 'Delete'}"><i class="fa-solid fa-trash-can"></i></button>` : '';
    let body = '';
    if (p.text) body += `<div class="sf-text">${esc(p.text)}</div>`;
    if (p.repostOf) {
      const o = p.repostOf;
      body += `<div class="sf-repost"><div class="sf-repost-head"><i class="fa-solid fa-retweet"></i> @${esc(o.author)}</div>
        ${o.text ? `<div class="sf-text">${esc(o.text)}</div>` : ''}
        ${o.image ? `<img class="sf-img" data-sf="zoom" src="${esc(o.image)}" alt="">` : ''}
        ${(o.tickets || []).map(t => ticketHtml(t)).join('')}</div>`;
    }
    if (p.image) body += `<img class="sf-img" data-sf="zoom" src="${esc(p.image)}" alt="">`;
    body += (p.tickets || []).map(t => ticketHtml(t, p.id)).join('');
    return `
    <div class="soc-post-card sf-card" data-pid="${id}">
      ${headerHtml(p.author, p.postedAt, del)}
      <div class="soc-post-content">${body}</div>
      <div class="sf-counts"><span>👍 ${p.likeCount}  ·  👎 ${p.dislikeCount}</span><span data-sf="comments" data-id="${id}" style="cursor:pointer">${p.commentCount} ${ro() ? 'comentarii' : 'comments'} · ${p.shareCount} share</span></div>
      <div class="soc-interactions sf-actions">
        <button class="soc-int-btn like ${r === 'like' ? 'active' : ''}" data-sf="like" data-id="${id}"><i class="fa-${r === 'like' ? 'solid' : 'regular'} fa-thumbs-up"></i> Like</button>
        <button class="soc-int-btn dislike ${r === 'dislike' ? 'active' : ''}" data-sf="dislike" data-id="${id}"><i class="fa-${r === 'dislike' ? 'solid' : 'regular'} fa-thumbs-down"></i> Dislike</button>
        <button class="soc-int-btn" data-sf="comments" data-id="${id}"><i class="fa-regular fa-comment"></i> ${ro() ? 'Comentează' : 'Comment'}</button>
        <button class="soc-int-btn" data-sf="share" data-id="${id}"><i class="fa-solid fa-share"></i> Share</button>
      </div>
      <div class="sf-comments" id="sf-comm-${id}" style="display:none"></div>
    </div>`;
  }

  function skeleton() {
    return Array(3).fill(`<div class="soc-post-card sf-card sf-skel"><div class="sf-sk-row"><div class="sf-sk sf-sk-av"></div><div style="flex:1"><div class="sf-sk" style="width:40%;height:12px"></div><div class="sf-sk" style="width:25%;height:10px;margin-top:6px"></div></div></div><div class="sf-sk" style="height:14px;margin-top:14px"></div><div class="sf-sk" style="height:14px;width:70%;margin-top:8px"></div></div>`).join('');
  }

  function composerHtml() {
    const u = me(); if (!u) return '';
    const au = (window.rgPublicUser && rgPublicUser(u.username)) || getUsers()[u.username.toLowerCase()];
    const av = typeof renderAvatarContent === 'function' ? renderAvatarContent(au && au.avatar) : '';
    return `<div class="sf-composer soc-post-card">
      <div class="sf-comp-row"><div class="soc-post-avatar">${av}</div>
        <textarea id="sf-text" class="sf-textarea" maxlength="1000" rows="2" placeholder="${ro() ? 'Ce ai în minte, @' + esc(u.username) + '?' : 'What\'s on your mind, @' + esc(u.username) + '?'}"></textarea></div>
      <div id="sf-draft"></div>
      <div class="sf-comp-bar">
        <button class="sf-chip" data-sf="pick-ticket"><i class="fa-solid fa-ticket" style="color:var(--ng)"></i> ${ro() ? 'Bilet' : 'Ticket'}</button>
        <button class="sf-chip" data-sf="pick-image"><i class="fa-solid fa-image" style="color:var(--nb)"></i> ${ro() ? 'Imagine' : 'Image'}</button>
        <input type="file" id="sf-file" accept="image/jpeg,image/png,image/webp" style="display:none">
        <button class="sf-publish" data-sf="publish">${ro() ? 'POSTEAZĂ' : 'POST'}</button>
      </div></div>`;
  }

  function draftHtml() {
    const el = document.getElementById('sf-draft'); if (!el) return;
    let h = '';
    if (S.draft.image) h += `<div class="sf-prev"><img src="${S.draft.image}" alt=""><button data-sf="rm-image">✕</button></div>`;
    if (S.draft.tickets.length) h += `<div class="sf-prev-tix">🎫 ${S.draft.tickets.length} ${ro() ? 'bilete atașate' : 'tickets attached'} <button data-sf="rm-tickets">✕</button></div>`;
    el.innerHTML = h;
  }

  function render() {
    const list = document.getElementById('sf-feed'); if (!list) return;
    let h = S.posts.map(postHtml).join('');
    if (S.loading) h += skeleton();
    else if (S.error) h += `<div class="sf-state"><i class="fa-solid fa-triangle-exclamation"></i><div>${esc(S.error)}</div><button class="sf-chip" data-sf="retry">${ro() ? 'Reîncearcă' : 'Retry'}</button></div>`;
    else if (!S.posts.length) h += `<div class="sf-state"><i class="fa-regular fa-newspaper"></i><div>${ro() ? 'Nu există încă postări. Fii primul!' : 'No posts yet. Be the first!'}</div></div>`;
    else if (!S.done) h += `<div id="sf-sentinel" style="height:40px"></div>`;
    // păstrăm comentariile deschise
    const open = Array.from(list.querySelectorAll('.sf-comments')).filter(c => c.style.display !== 'none').map(c => ({ id: c.id, html: c.innerHTML }));
    list.innerHTML = h;
    open.forEach(o => { const c = document.getElementById(o.id); if (c) { c.style.display = 'block'; c.innerHTML = o.html; } });
    observe();
    if (window.rgPrefetchUsers) {
      const names = []; S.posts.forEach(p => { names.push(p.author); if (p.repostOf) names.push(p.repostOf.author); (p.comments || []).forEach(c => names.push(c.author)); });
      window.rgPrefetchUsers(names, () => { if (!typing()) render(); });
    }
  }

  let io = null;
  function observe() {
    const s = document.getElementById('sf-sentinel');
    if (io) io.disconnect();
    if (!s || !('IntersectionObserver' in window)) return;
    io = new IntersectionObserver(es => { if (es[0].isIntersecting) loadPage(false); }, { rootMargin: '300px' });
    io.observe(s);
  }

  /* ───────── Acțiuni ───────── */
  async function react(id, type) {
    const u = me(); if (!u) return toast(ro() ? 'Autentifică-te.' : 'Please log in.', 'error');
    const p = find(id); if (!p) return;
    const next = S.myReact[id] === type ? null : type;
    if (next && !(await verified())) return;                  // să-ți retragi aprecierea poți oricând
    p.likes = p.likes.filter(x => x !== u.username); p.dislikes = p.dislikes.filter(x => x !== u.username);
    if (next === 'like') p.likes.push(u.username); if (next === 'dislike') p.dislikes.push(u.username);
    if (next) S.myReact[id] = next; else delete S.myReact[id];
    syncFields(p); persist(); render();
    cloud((f, FV) => upd(f, id, {
      likes: next === 'like' ? FV.arrayUnion(u.username) : FV.arrayRemove(u.username),
      dislikes: next === 'dislike' ? FV.arrayUnion(u.username) : FV.arrayRemove(u.username)
    }, p));
  }

  async function deletePost(id) {
    const u = me(); const p = find(id); if (!u || !p || p.author !== u.username) return;
    if (!(await askConfirm(ro() ? 'Ștergi această postare?' : 'Delete this post?', ro() ? 'Șterge' : 'Delete', ro() ? 'Anulează' : 'Cancel'))) return;
    S.posts = S.posts.filter(x => x.id !== id); persist(); render();
    cloud((f) => f.collection(COL.posts).doc(id).delete());
    toast(ro() ? 'Postare ștearsă.' : 'Post deleted.', 'success');
  }

  window.rgAskConfirm = function (m) { return askConfirm(m, document.documentElement.lang === 'ro' || /^ro/i.test(navigator.language) ? 'Șterge' : 'Delete', document.documentElement.lang === 'ro' || /^ro/i.test(navigator.language) ? 'Anulează' : 'Cancel'); };
  /* confirm() nu merge în Android WebView fără onJsConfirm → dialog propriu */
  function askConfirm(msg, okTxt, noTxt) {
    return new Promise(function (res) {
      var old = document.getElementById('sf-confirm'); if (old) old.remove();
      var d = document.createElement('div'); d.id = 'sf-confirm';
      d.style.cssText = 'position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.7);padding:24px';
      d.innerHTML = '<div style="width:100%;max-width:320px;padding:20px;border-radius:14px;background:rgb(var(--k2));border:1px solid rgb(var(--l) / .45);text-align:center;color:#fff">' +
        '<div style="font-size:30px;color:rgb(var(--l));margin-bottom:8px"><i class="fa-solid fa-trash-can"></i></div>' +
        '<div style="font:600 15px var(--f-t);margin-bottom:16px">' + esc(msg) + '</div>' +
        '<div style="display:flex;gap:10px"><button data-r="0" style="flex:1;padding:11px;border-radius:10px;border:1px solid rgb(var(--n) / .2);background:transparent;color:#fff;font-weight:700">' + esc(noTxt) + '</button>' +
        '<button data-r="1" style="flex:1;padding:11px;border-radius:10px;border:0;background:rgb(var(--l));color:#fff;font-weight:700">' + esc(okTxt) + '</button></div></div>';
      d.addEventListener('click', function (e) {
        var r = e.target.closest && e.target.closest('[data-r]');
        if (r) { d.remove(); res(r.getAttribute('data-r') === '1'); } else if (e.target === d) { d.remove(); res(false); }
      });
      document.body.appendChild(d);
    });
  }

  /* Comentarii (array în documentul postării, ca în feed-ul vechi) */
  const cKey = (c) => c.id || (c.date + '_' + c.author);

  async function toggleComments(id) {
    const box = document.getElementById('sf-comm-' + id); if (!box) return;
    if (box.style.display !== 'none') { box.style.display = 'none'; return; }
    box.style.display = 'block';
    renderComments(id);
  }

  function renderComments(id) {
    const box = document.getElementById('sf-comm-' + id); const p = find(id); if (!box || !p) return;
    const u = me();
    box.innerHTML = (p.comments || []).map(c => `<div class="soc-comment-item sf-comm"><span class="soc-comment-author">@${esc(c.author)}</span><span class="soc-comment-text">${esc(c.text)}</span><span class="sf-comm-time">${timeAgo(c.date)}</span>${u && c.author === u.username ? `<button class="sf-comm-del" data-sf="delcomm" data-id="${esc(id)}" data-cid="${esc(cKey(c))}" title="${ro() ? 'Șterge' : 'Delete'}"><i class="fa-solid fa-xmark"></i></button>` : ''}</div>`).join('')
      + (u ? `<div class="soc-comment-input-wrap"><input type="text" class="soc-comment-input" maxlength="500" id="sf-ci-${esc(id)}" placeholder="${ro() ? 'Scrie un comentariu...' : 'Write a comment...'}"><button class="soc-comment-send" data-sf="addcomm" data-id="${esc(id)}"><i class="fa-solid fa-paper-plane"></i></button></div>` : '');
  }

  async function addComment(id) {
    const u = me(); const inp = document.getElementById('sf-ci-' + id); if (!u || !inp) return;
    const text = inp.value.trim(); if (!text) return;
    const p = find(id); if (!p || !(await verified())) return;
    const c = { id: 'c_' + Date.now() + '_' + u.username, author: u.username, text, date: Date.now() };
    p.comments.push(c); syncFields(p); persist(); render(); renderComments(id);
    cloud((f, FV) => upd(f, id, { comments: FV.arrayUnion(c) }, p));
  }

  async function deleteComment(id, cid) {
    const p = find(id); const u = me(); if (!p || !u) return;
    p.comments = p.comments.filter(c => !(cKey(c) === cid && c.author === u.username));
    syncFields(p); persist(); render(); renderComments(id);
    cloud(async (f) => {
      const ref = f.collection(COL.posts).doc(id);
      const cur = await ref.get();
      if (!cur.exists) { if (p.author === u.username) await ref.set(prima(p)); return; }
      await f.runTransaction(async (tx) => {
        const d = await tx.get(ref);
        tx.update(ref, { comments: ((d.data() || {}).comments || []).filter(c => !(cKey(c) === cid && c.author === u.username)) });
      });
    });
  }

  /* Share */
  function openShare(id) {
    const p = find(id); if (!p) return;
    closeSheet();
    const d = document.createElement('div'); d.className = 'sf-sheet'; d.id = 'sf-sheet';
    d.innerHTML = `<div class="sf-sheet-box"><div class="sf-sheet-title">SHARE</div>
      ${p.legacy ? '' : `<button class="sf-chip sf-wide" data-sf="repost" data-id="${esc(id)}"><i class="fa-solid fa-retweet"></i> ${ro() ? 'Repostează în feed-ul meu' : 'Repost to my feed'}</button>`}
      <button class="sf-chip sf-wide" data-sf="extshare" data-id="${esc(id)}"><i class="fa-brands fa-whatsapp" style="color:rgb(var(--w))"></i> <i class="fa-brands fa-facebook" style="color:rgb(var(--a))"></i> ${ro() ? 'Distribuie pe WhatsApp / Facebook' : 'Share to WhatsApp / Facebook'}</button>
      <button class="sf-chip sf-wide" data-sf="copylink" data-id="${esc(id)}"><i class="fa-solid fa-link"></i> ${ro() ? 'Copiază link-ul' : 'Copy link'}</button>
      <button class="sf-chip sf-wide" data-sf="close-sheet">${ro() ? 'Anulează' : 'Cancel'}</button></div>`;
    document.body.appendChild(d);
  }
  function closeSheet() { const s = document.getElementById('sf-sheet'); if (s) s.remove(); }

  async function copyLink(id) {
    const url = SHARE_BASE + '?share=' + encodeURIComponent(id);
    try { await navigator.clipboard.writeText(url); }
    catch (e) { const t = document.createElement('textarea'); t.value = url; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (_) {} t.remove(); }
    closeSheet(); toast(ro() ? 'Link copiat' : 'Link copied', 'success');
  }

  async function repost(id) {
    const u = me(); const p = find(id); if (!u || !p) return;
    closeSheet();
    if (!(await verified())) return;
    const src = p.repostOf ? p.repostOf : { id: p.id, author: p.author, text: p.text, image: p.image, tickets: p.tickets };
    const nid = 'post_' + Date.now() + '_' + u.username;
    const post = { id: nid, author: u.username, postedAt: Date.now(), text: '', image: null, tickets: [], repostOf: src, likes: [], dislikes: [], comments: [], shareCount: 0 };
    p.shareCount++;
    S.posts.unshift(Object.assign(normalize(nid, post), { pending: true })); persist(); render();
    toast(ro() ? 'Repostat în feed-ul tău' : 'Reposted', 'success');
    cloud(async (f, FV) => {
      await f.collection(COL.posts).doc(nid).set(withUid(post));
      try { await f.collection(COL.posts).doc(p.id).update({ shareCount: FV.increment(1) }); } catch (e) {}
      try { await f.collection(COL.shares).add({ postId: p.id, user: u.username, newPostId: nid, at: Date.now() }); } catch (e) {}
    }).then(sent(nid));
  }

  /* Composer */
  function readImage(file) {
    return new Promise((resolve, reject) => {
      if (!IMG_TYPES.includes(file.type)) return reject(new Error(ro() ? 'Format neacceptat (JPG, PNG sau WebP).' : 'Unsupported format (JPG, PNG or WebP).'));
      if (file.size > MAX_IMG_BYTES) return reject(new Error(ro() ? 'Imaginea depășește 5 MB.' : 'Image exceeds 5 MB.'));
      const fr = new FileReader();
      fr.onerror = () => reject(new Error('read'));
      fr.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error(ro() ? 'Fișier imagine invalid.' : 'Invalid image.'));
        img.onload = () => {
          let max = 1000, q = 0.72, out;
          for (let i = 0; i < 4; i++) {
            const k = Math.min(1, max / Math.max(img.width, img.height));
            const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            out = c.toDataURL('image/jpeg', q);
            if (out.length < 500000) return resolve(out);
            max *= 0.75; q -= 0.1;
          }
          reject(new Error(ro() ? 'Imaginea este prea mare.' : 'Image too large.'));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  function openTicketPicker() {
    const bets = JSON.parse(localStorage.getItem('rgb_bets') || '[]').slice().reverse();
    closeSheet();
    const d = document.createElement('div'); d.className = 'sf-sheet'; d.id = 'sf-sheet';
    d.innerHTML = `<div class="sf-sheet-box"><div class="sf-sheet-title">${ro() ? 'ALEGE BILETELE' : 'PICK TICKETS'}</div>
      <div class="sf-pick-list">${bets.length ? bets.map(b => `<label class="soc-pick-item"><input type="checkbox" class="sf-pick" value="${esc(b.id)}"><div class="soc-pick-info"><span class="soc-pick-name">${esc(b.name || 'Bilet')}</span><div class="soc-pick-meta"><span style="color:var(--nb);font-weight:700">@${(parseFloat(b.odds) || 0).toFixed(2)}</span></div></div></label>`).join('') : `<div class="sf-state">${ro() ? 'Nu ai bilete în istoric.' : 'No tickets in history.'}</div>`}</div>
      <button class="sf-chip sf-wide" data-sf="confirm-tickets">${ro() ? 'Atașează' : 'Attach'}</button>
      <button class="sf-chip sf-wide" data-sf="close-sheet">${ro() ? 'Anulează' : 'Cancel'}</button></div>`;
    document.body.appendChild(d);
  }

  function confirmTickets() {
    const ids = Array.from(document.querySelectorAll('.sf-pick:checked')).map(c => c.value);
    const bets = JSON.parse(localStorage.getItem('rgb_bets') || '[]');
    S.draft.tickets = bets.filter(b => ids.includes(String(b.id))).map(b => ({
      name: b.name || '', odds: b.odds, stake: b.stake, status: b.status, cashoutAmount: b.cashoutAmount || 0, confidence: b.confidence || 0,
      events: (b.events || []).map(e => ({ match: e.match || e.name || '', league: e.league || '', market: e.market || '', odds: e.odds }))
    }));
    closeSheet(); draftHtml();
  }

  async function publish() {
    const u = me(); if (!u) return toast(ro() ? 'Autentifică-te.' : 'Please log in.', 'error');
    const t = (((document.getElementById('sf-text') || {}).value) || '').trim();
    if (!t && !S.draft.image && !S.draft.tickets.length) return toast(ro() ? 'Scrie ceva sau atașează un bilet/imagine.' : 'Write something or attach a ticket/image.');
    if (!(await verified())) return;
    const nid = 'post_' + Date.now() + '_' + u.username;
    const post = { id: nid, author: u.username, postedAt: Date.now(), text: t, image: S.draft.image, tickets: S.draft.tickets, repostOf: null, likes: [], dislikes: [], comments: [], shareCount: 0 };
    S.posts.unshift(Object.assign(normalize(nid, post), { pending: true })); persist();
    S.draft = { image: null, tickets: [] };
    const ta = document.getElementById('sf-text'); if (ta) ta.value = '';
    draftHtml(); render();
    if (typeof updateQuestProgress === 'function') updateQuestProgress('social_post');
    cloud((f) => f.collection(COL.posts).doc(nid).set(withUid(post))).then(sent(nid));
  }

  function zoom(src) {
    const o = document.createElement('div'); o.className = 'sf-lightbox';
    o.innerHTML = `<img src="${esc(src)}" alt="">`; o.onclick = () => o.remove();
    document.body.appendChild(o);
  }

  /* ───────── Evenimente (delegare) ───────── */
  document.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-sf],[data-sf-user]'); if (!t) return;
    if (t.dataset.sfUser) return window.viewUserProfile && viewUserProfile(t.dataset.sfUser);
    const id = t.dataset.id;
    switch (t.dataset.sf) {
      case 'like': return react(id, 'like');
      case 'dislike': return react(id, 'dislike');
      case 'comments': return toggleComments(id);
      case 'addcomm': return addComment(id);
      case 'delcomm': return deleteComment(id, t.dataset.cid);
      case 'delpost': return deletePost(id);
      case 'share': return openShare(id);
      case 'repost': return repost(id);
      case 'copylink': return copyLink(id);
      case 'extshare': closeSheet(); return window.openShareModal(id);
      case 'close-sheet': return closeSheet();
      case 'close-shared': { const x = document.getElementById('sf-shared'); if (x) x.remove(); return; }
      case 'pick-ticket': return openTicketPicker();
      case 'confirm-tickets': return confirmTickets();
      case 'pick-image': return document.getElementById('sf-file').click();
      case 'rm-image': S.draft.image = null; return draftHtml();
      case 'rm-tickets': S.draft.tickets = []; return draftHtml();
      case 'publish': return publish();
      case 'retry': S.error = null; return loadPage(S.posts.length === 0);
      case 'resync': if (/permission/i.test(CL.err) && !(await verified())) return; CL.ok = null; if (CL.unsub) { CL.unsub(); CL.unsub = null; } return loadPage(true);
      case 'zoom': return zoom(t.getAttribute('src'));
    }
  });
  document.addEventListener('change', async (e) => {
    if (e.target.id !== 'sf-file') return;
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f) return;
    try { S.draft.image = await readImage(f); draftHtml(); } catch (err) { toast(err.message, 'error'); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('soc-comment-input') && e.target.id.startsWith('sf-ci-')) addComment(e.target.id.slice(6));
  });

  /* ───────── Cont Firebase "umbră" (aceleași email/parolă ca la login-ul local) ─────────
     auth.js rămâne neatins: învelim authLogin/authRegister doar ca să prindem parola o dată. */
  async function shadowSignIn(email, pass) {
    return;   /* înlocuit de identity.js (cont cloud verificat + revendicare nume) */
    try {
      if (!email || !pass) return;
      if (typeof fbLoadSDK === 'function' && !db()) await fbLoadSDK();
      if (typeof fbAuth === 'undefined' || !fbAuth) return;
      const cur = fbAuth.currentUser;
      if (cur && !cur.isAnonymous && cur.email === email) return;
      try { await fbAuth.signInWithEmailAndPassword(email, pass); }
      catch (e) {
        if (['auth/user-not-found', 'auth/invalid-credential', 'auth/invalid-login-credentials'].includes(e.code)) {
          await fbAuth.createUserWithEmailAndPassword(email, pass);
        } else throw e;
      }
      CL.ok = null;
    } catch (e) { console.warn('[SocialFeed] shadow auth:', errCode(e)); }
  }

  function wrapAuth(name, readCreds) {
    return;   /* dezactivat: identity.js */
    const orig = window[name]; if (typeof orig !== 'function' || orig._sfWrapped) return;
    const w = function () {
      let creds = null; try { creds = readCreds(); } catch (e) {}
      const r = orig.apply(this, arguments);
      setTimeout(() => {
        const u = me(); if (!u || !creds) return;
        shadowSignIn(creds.email || u.email, creds.pass);
      }, 700);
      return r;
    };
    w._sfWrapped = true; window[name] = w;
  }
  const val = (id) => ((document.getElementById(id) || {}).value || '');
  /* wrapAuth dezactivat: identity.js învelește authLogin/authRegister */
  wrapAuth('authLogin', () => {
    const raw = val('login-user').trim().toLowerCase(); const users = getUsers ? getUsers() : {};
    const f = users[raw] || Object.values(users).find(x => x.email === raw);
    return { email: f && f.email, pass: val('login-pass') };
  });
  wrapAuth('authRegister', () => ({ email: val('reg-email').trim().toLowerCase(), pass: val('reg-pass') }));

  /* ───────── Share bilet: upload în cloud + link public + vizualizare ───────── */
  function snapTicket(b) {
    return { name: b.name || '', odds: b.odds, stake: b.stake, status: b.status, cashoutAmount: b.cashoutAmount || 0, confidence: b.confidence || 0,
      events: (b.events || []).map(e => ({ match: e.match || e.name || '', league: e.league || '', market: e.market || '', odds: e.odds })) };
  }

  const shareStatus = (t) => { const el = document.getElementById('share-status'); if (el) el.textContent = t; };

  window.openShareModal = async function (id) {
    if (me() && !String(id).startsWith('post_') && !(await verified())) return;   // linkul public al unui bilet; o postare e deja publică
    const modal = document.getElementById('share-modal');
    const inp = document.getElementById('share-url-input');
    if (modal) { modal.classList.add('open'); modal.style.display = 'flex'; }
    if (inp) inp.value = '';
    const sb = document.getElementById('share-social-btns'); if (sb) sb.innerHTML = '';
    shareStatus('⏳ ' + (ro() ? 'Se pregătește linkul...' : 'Preparing link...'));
    const u = me(); if (!u) { shareStatus('❌ ' + (ro() ? 'Trebuie să fii logat.' : 'Login required.')); return; }
    id = String(id);
    let shareId = id, item = null;
    try {
      if (id.startsWith('post_')) {
        item = find(id) || (getPosts().find(p => p.id === id));
        if (!item) throw new Error(ro() ? 'Postarea nu a fost găsită.' : 'Post not found.');
        await cloud(async (f) => { const ref = f.collection(COL.posts).doc(id); const cur = await ref.get(); if (!cur.exists && item.author === u.username) await ref.set(prima(normalize(id, item))); });
      } else {
        const bet = JSON.parse(localStorage.getItem('rgb_bets') || '[]').find(b => String(b.id) === id);
        if (!bet) throw new Error(ro() ? 'Biletul nu a fost găsit.' : 'Ticket not found.');
        shareId = 'tk_' + id + '_' + u.username;
        item = { tickets: [snapTicket(bet)] };
        const doc = { id: shareId, author: u.username, postedAt: Date.now(), tickets: item.tickets };
        await ensureAuth();
        await db().collection('shared_tickets').doc(shareId).set(withUid(doc));
      }
    } catch (e) {
      console.warn('[Share]', errCode(e));
      shareStatus('❌ ' + (ro() ? 'Nu am putut urca biletul în cloud: ' : 'Upload failed: ') + errCode(e));
      return;
    }
    const url = SHARE_BASE + '?share=' + encodeURIComponent(shareId);
    if (inp) inp.value = url;
    shareStatus('✅ ' + (ro() ? 'Gata de trimis!' : 'Ready to send!'));
    if (typeof fbShowShareButtons === 'function') fbShowShareButtons(url, item);
  };

  function sharedBodyHtml(d) {
    let b = '';
    if (d.text) b += `<div class="sf-text">${esc(d.text)}</div>`;
    const o = d.repostOf;
    if (o) b += `<div class="sf-repost"><div class="sf-repost-head"><i class="fa-solid fa-retweet"></i> @${esc(o.author)}</div>${o.text ? `<div class="sf-text">${esc(o.text)}</div>` : ''}${o.image ? `<img class="sf-img" data-sf="zoom" src="${esc(o.image)}" alt="">` : ''}${(o.tickets || []).map(t => ticketHtml(t)).join('')}</div>`;
    if (d.image) b += `<img class="sf-img" data-sf="zoom" src="${esc(d.image)}" alt="">`;
    b += (d.tickets || []).map(t => ticketHtml(t)).join('');
    return b;
  }

  function showSharedView(inner) {
    const old = document.getElementById('sf-shared'); if (old) old.remove();
    const d = document.createElement('div'); d.className = 'sf-sheet'; d.id = 'sf-shared';
    d.style.alignItems = 'center';
    d.innerHTML = `<div class="sf-sheet-box" style="border-radius:14px;max-width:560px"><div class="sf-sheet-title">rGdbet · ${ro() ? 'BILET PARTAJAT' : 'SHARED'}</div>${inner}<button class="sf-chip sf-wide" data-sf="close-shared">${ro() ? 'Închide' : 'Close'}</button></div>`;
    document.body.appendChild(d);
  }

  async function openSharedFromUrl() {
    let id = null;
    try { id = new URLSearchParams(location.search).get('share'); } catch (e) {}
    if (!id) return;
    showSharedView(skeleton());
    try {
      await ensureAuth();
      const col = id.startsWith('tk_') ? 'shared_tickets' : COL.posts;
      const doc = await db().collection(col).doc(id).get();
      if (!doc.exists) return showSharedView(`<div class="sf-state">${ro() ? 'Conținutul nu mai există.' : 'Content no longer exists.'}</div>`);
      const d = doc.data();
      showSharedView(headerHtml(d.author, d.postedAt) + `<div class="soc-post-content">${sharedBodyHtml(d)}</div>`);
    } catch (e) {
      showSharedView(`<div class="sf-state"><i class="fa-solid fa-triangle-exclamation"></i><div>${ro() ? 'Nu am putut încărca biletul: ' : 'Could not load: '}${esc(errCode(e))}</div></div>`);
    }
  }
  window.addEventListener('load', () => setTimeout(openSharedFromUrl, 800));

  /* ───────── Share extern: WhatsApp / Facebook / meniul telefonului ───────── */
  function openExt(url) {
    if (window.Android && typeof Android.openExternal === 'function') Android.openExternal(url);
    else window.open(url, '_blank', 'noopener');
  }
  function nativeShare(text, url) {
    if (window.Android && typeof Android.shareText === 'function') Android.shareText(text + '\n' + url);
    else if (navigator.share) navigator.share({ text, url }).catch(() => {});
    else copyUrlText(url);
  }
  function copyUrlText(url) {
    const t = document.createElement('textarea'); t.value = url; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); } catch (e) {} t.remove(); toast(ro() ? 'Link copiat' : 'Link copied', 'success');
  }
  window.fbShowShareButtons = function (url) {
    const c = document.getElementById('share-social-btns'); if (!c) return;
    const u = esc(url);
    const b = (cls, bg, fg, ico, label, act) => `<button class="share-social-btn ${cls}" data-sf="${act}" data-url="${u}" style="background:${bg};color:${fg};padding:10px 14px;border:none;border-radius:10px;cursor:pointer;font-weight:700"><i class="${ico}"></i> ${label}</button>`;
    c.innerHTML = b('share-whatsapp', '#25D366', '#fff', 'fa-brands fa-whatsapp', 'WhatsApp', 'ext-wa')
      + b('share-facebook', '#1877F2', '#fff', 'fa-brands fa-facebook', 'Facebook', 'ext-fb')
      + b('share-more', 'rgba(255,255,255,.12)', 'inherit', 'fa-solid fa-share-nodes', ro() ? 'Altele' : 'More', 'ext-native')
      + b('share-copy', 'var(--nb)', '#000', 'fa-solid fa-copy', ro() ? 'Copiază' : 'Copy', 'ext-copy');
  };
  const shareMsg = () => (ro() ? '🎫 Uite biletul meu pe rGdbet!' : '🎫 Check out my ticket on rGdbet!');
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-sf^="ext-"]'); if (!t) return;
    const url = t.dataset.url; if (!url) return;
    switch (t.dataset.sf) {
      case 'ext-wa': return openExt('https://wa.me/?text=' + encodeURIComponent(shareMsg() + ' ' + url));
      case 'ext-fb': return openExt('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url));
      case 'ext-native': return nativeShare(shareMsg(), url);
      case 'ext-copy': return copyUrlText(url);
    }
  });
  window.fbCopyShareUrl = function () { const i = document.getElementById('share-url-input'); if (i && i.value) copyUrlText(i.value); };

  /* ───────── Integrare cu pagina Social ───────── */
  window.buildSocialPage = function () {
    const page = document.getElementById('page-social'); if (!page) return;
    if (!me()) { page.innerHTML = '<div class="soc-action-bar"></div><div class="form-card soc-vizitator"><p>Intră în cont ca să vezi noutățile și ceilalți utilizatori.</p><button type="button" class="main-btn" onclick="authShowScreen()">Intră în cont</button></div>'; return; }
    page.innerHTML = `
      <div class="soc-action-bar">
        <button class="soc-tab active" id="soc-tab-feed" onclick="socSwitchTab('feed')"><i class="fa-solid fa-fire"></i> FEED</button>
        <button class="soc-tab" id="soc-tab-search" onclick="socSwitchTab('search')"><i class="fa-solid fa-magnifying-glass"></i> CAUTĂ</button>
      </div>
      <div id="soc-panel-feed" class="soc-panel active"><div class="sf-wrap"><div id="sf-status"></div>${composerHtml()}<div id="sf-feed"></div></div></div>
      <div id="soc-panel-search" class="soc-panel"></div>`;
    draftHtml(); setStatus(CL.ok, CL.err);
    loadPage(true);
  };

  window.socSwitchTab = function (tab) {
    document.querySelectorAll('.soc-tab').forEach(x => x.classList.remove('active'));
    document.querySelectorAll('.soc-panel').forEach(x => x.classList.remove('active'));
    document.getElementById('soc-tab-' + tab)?.classList.add('active');
    document.getElementById('soc-panel-' + tab)?.classList.add('active');
    if (tab === 'search' && typeof socRenderSearch === 'function') socRenderSearch();
  };
})();
