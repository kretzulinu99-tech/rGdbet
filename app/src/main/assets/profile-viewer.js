/* ═══════════════════════════════════════════════════════════════
   profile-viewer.js — Vizualizare profil public (v9.2 Elite)
   Reutilizează componentele Elite pentru un aspect unitar.
═══════════════════════════════════════════════════════════════ */
'use strict';

window.viewUserProfile = function(username) {
  const name = typeof rgSafeUser === 'function' ? rgSafeUser(username) : String(username || '').replace(/[^A-Za-z0-9_.\-]/g, '');
  if (!name) return;

  const me = typeof getCurrentUser === 'function' ? getCurrentUser() : null;

  /* Propriul profil → pagina de profil reală */
  if (me && (window.rgSafeUser ? window.rgSafeUser(me.username) : me.username).toLowerCase() === name.toLowerCase()) {
    navigateTo('profile', document.querySelector('.nav-btn[data-page="profile"]'));
    return;
  }

  const lookup = () => (typeof rgPublicUser === 'function' ? rgPublicUser(name) : (typeof getUsers === 'function' ? getUsers() : {})[name.toLowerCase()]);
  const note = (t, type) => { if (typeof showMsgToast === 'function') showMsgToast(t, type || 'info'); else alert(t); };
  const sig = (u) => u ? [u.avatar, u.xp, u.bio].join('|') : '';

  const known = lookup();
  if (known) {
    renderProfileViewerOverlay(known);
    /* reîmprospătăm în fundal din cloud (XP / avatar / bio noi) */
    if (typeof rgFetchUser === 'function') rgFetchUser(name).then(() => {
      const fresh = lookup(), ov = document.getElementById('pv-overlay');
      if (fresh && ov && ov.dataset.user === name.toLowerCase() && sig(fresh) !== sig(known)) renderProfileViewerOverlay(fresh);
    });
    return;
  }

  /* utilizator de pe alt telefon: îl aducem din cloud */
  if (typeof rgFetchUser !== 'function') { note('Utilizatorul @' + name + ' nu a fost găsit.', 'error'); return; }
  note('Se încarcă profilul…', 'info');
  rgFetchUser(name).then(u => {
    const t = lookup() || u;
    if (t) renderProfileViewerOverlay(t); else note('Utilizatorul @' + name + ' nu a fost găsit.', 'error');
  });
};

function renderProfileViewerOverlay(target) {
  target = Object.assign({}, target, { username: typeof rgSafeUser === 'function' ? rgSafeUser(target.username) : target.username });
  if (!target.username) return;
  const E = (v) => (typeof rgEsc === 'function' ? rgEsc(v) : String(v == null ? '' : v).replace(/[&<>"']/g, ''));
  /* Eliminăm overlay existent */
  const old = document.getElementById('pv-overlay');
  if (old) old.remove();

  const stats = calcTargetStats(target.username);
  const avDisplay = typeof renderAvatarContent === 'function' ? renderAvatarContent(target.avatar) : '👤';

  const xp = target.xp || 0;
  const lvl = typeof getUserLevelData === 'function' ? getUserLevelData(xp) : { level:1, progressPct:0 };

  const joinDate = new Date(target.createdAt || target.joinedAt || localStorage.getItem('rgb_user_created_' + (target.username||'').toLowerCase()) || Date.now()).toLocaleDateString((window.I18N?I18N.locale():'ro-RO'), {year:'numeric', month:'long', day:'numeric'});
  const rk = typeof calcGlobalRank === 'function' ? calcGlobalRank(target.username, xp) : { rank:'?', total:'?' };
  const overlay = document.createElement('div');
  overlay.id = 'pv-overlay';
  overlay.className = 'pv-overlay';
  overlay.dataset.user = target.username.toLowerCase();
  overlay.innerHTML = `
    <div class="pv-container">
      <div class="side-panel-close-btn" style="background:rgba(2,4,8,0.7); border-bottom:1px solid rgba(255,255,255,0.05);">
        <button onclick="closeProfileViewer()"><i class="fa-solid fa-arrow-left"></i></button>
        <span style="font-family:'Syncopate'; font-size:10px; letter-spacing:2px;">ELITE PROFILE</span>
      </div>

      <div class="prof-hero-modern">
        <div class="prof-avatar-wrap">
          <div class="prof-avatar-modern">${avDisplay}</div>
        </div>
        <div class="prof-name-container">
          <div class="prof-display-name">${E(target.displayName || target.username)} ${typeof getVerificationBadge === 'function' ? getVerificationBadge(target.username) : ''}</div>
          <div class="prof-user-tag">@${target.username}</div>
          <div style="font-size:11px; color:var(--text2); margin-top:8px; opacity:0.6; font-family:'Rajdhani'; font-weight:600;">Membru din ${joinDate}</div>
        </div>
      </div>

      <div class="prof-stats-grid" style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:12px; padding:0 16px; margin-bottom:25px;">
        <div class="prof-stat-card"><div class="prof-stat-val ${stats.profit >= 0 ? 'pos' : 'neg'}" style="font-size:20px; font-weight:800; font-family:'Rajdhani';">${stats.profit >= 0 ? '+' : ''}${stats.profit.toFixed(0)}</div><div class="prof-stat-lbl" style="font-size:8px; opacity:0.4; font-family:'Syncopate';">PROFIT</div></div>
        <div class="prof-stat-card"><div class="prof-stat-val" style="color:var(--nb); font-size:20px; font-weight:800; font-family:'Rajdhani';">${stats.wr}%</div><div class="prof-stat-lbl" style="font-size:8px; opacity:0.4; font-family:'Syncopate';">WIN RATE</div></div>
        <div class="prof-stat-card"><div class="prof-stat-val" style="font-size:20px; font-weight:800; font-family:'Rajdhani';">${stats.total}</div><div class="prof-stat-lbl" style="font-size:8px; opacity:0.4; font-family:'Syncopate';">TICKETS</div></div>
      </div>

      <div class="pf2-card">
        <div class="pf2-h"><span>ACTIVITY INSIGHTS</span></div>
        <div class="pf2-ins">
          <div class="pf2-in" style="--c:var(--nb)">
            <div class="ic"><i class="fa-solid fa-calendar-check"></i></div>
            <div class="tx"><span class="lb">Membru din</span><span class="vl">${joinDate}</span></div>
          </div>
          <div class="pf2-in" style="--c:var(--gold)">
            <div class="ic"><i class="fa-solid fa-ranking-star"></i></div>
            <div class="tx"><span class="lb">Rank Global</span><span class="vl">#${rk.rank}<small> / ${rk.total}</small></span></div>
          </div>
          <div class="pf2-in" style="--c:var(--ng)">
            <div class="ic"><i class="fa-solid fa-bolt"></i></div>
            <div class="tx"><span class="lb">Nivel</span><span class="vl">LVL ${lvl.level}</span></div>
          </div>
          <div class="pf2-in" style="--c:#bf5fff">
            <div class="ic"><i class="fa-solid fa-ticket"></i></div>
            <div class="tx"><span class="lb">Bilete postate</span><span class="vl">${stats.total}</span></div>
          </div>
        </div>
      </div>

      <div style="padding:0 16px;">
        <div id="pv-friend" class="pv-frbar" data-user="${target.username}"></div>
        <button class="pf2-msg" onclick="pvOpenChat('${target.username}')">
          <span class="ic"><i class="fa-solid fa-paper-plane"></i></span>
          <span class="tx">TRIMITE MESAJ<small>@${target.username}</small></span>
          <i class="fa-solid fa-chevron-right ar"></i>
        </button>
        <button class="ugc-pv" data-ugc="menu" data-au="${target.username}"><i class="fa-solid fa-flag"></i> Raportează sau blochează</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  /* bio public (din profilul din cloud) */
  if (target.bio && !overlay.querySelector('.rgb-bio-pub')) {
    const box = overlay.querySelector('.prof-name-container');
    if (box) { const d = document.createElement('div'); d.className = 'rgb-bio-pub'; d.textContent = String(target.bio).slice(0, 300); box.appendChild(d); }
  }
  if (typeof window.rgPvFriend === 'function') window.rgPvFriend(target.username);
  if (typeof window.pf2EnhancePublic === 'function') window.pf2EnhancePublic(overlay, { username: target.username, xp: xp });
  setTimeout(() => overlay.classList.add('pv-visible'), 10);
}

window.closeProfileViewer = function() {
  const ov = document.getElementById('pv-overlay');
  if (ov) {
    ov.classList.remove('pv-visible');
    setTimeout(() => ov.remove(), 300);
  }
};

window.pvOpenChat = function(username) {
  closeProfileViewer();
  setTimeout(() => {
    /* openConversation navighează singur la pagina Mesaje */
    if (typeof openConversation === 'function') openConversation(typeof rgSafeUser === 'function' ? rgSafeUser(username) : username);
  }, 100);
};

function calcTargetStats(username) {
  /* Statisticile publice sunt calculate din biletele POSTATE în feed. */
  const posts = typeof getPosts === 'function' ? getPosts() : [];
  const userPosts = posts.filter(p => p.author?.toLowerCase() === username.toLowerCase());
  let wins = 0, profit = 0;
  const settled = userPosts.filter(p => p.status === 'win' || p.status === 'loss' || p.status === 'cashout');
  settled.forEach(p => {
    const s = parseFloat(p.stake || 10), o = parseFloat(p.totalOdds || p.odds || 1);
    if (p.status === 'win') { wins++; profit += s * (o - 1); }
    else if (p.status === 'loss') profit -= s;
    else if (p.status === 'cashout') profit += (p.cashoutAmount - s);
  });
  return { total: userPosts.length, wr: settled.length ? Math.round((wins/settled.length)*100) : 0, profit };
}
