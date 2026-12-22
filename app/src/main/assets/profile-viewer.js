/* ═══════════════════════════════════════════════════════════════
   profile-viewer.js — Vizualizare profil public (v9.2 Elite)
   Reutilizează componentele Elite pentru un aspect unitar.
═══════════════════════════════════════════════════════════════ */
'use strict';

window.viewUserProfile = function(username) {
  if (!username) return;

  const me = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
  const users = typeof getUsers === 'function' ? getUsers() : {};
  const target = users[username.toLowerCase()];

  if (!target) {
    alert('Utilizatorul @' + username + ' nu a fost găsit.');
    return;
  }

  /* Dacă e propriul profil → navigăm la pagina profil reală */
  if (me && me.username.toLowerCase() === username.toLowerCase()) {
    navigateTo('profile', document.querySelector('.nav-btn[data-page="profile"]'));
    return;
  }

  renderProfileViewerOverlay(target);
};

function renderProfileViewerOverlay(target) {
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
          <div class="prof-display-name">${target.displayName || target.username} ${typeof getVerificationBadge === 'function' ? getVerificationBadge(target.username) : ''}</div>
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
        <button class="pf2-msg" onclick="pvOpenChat('${target.username}')">
          <span class="ic"><i class="fa-solid fa-paper-plane"></i></span>
          <span class="tx">TRIMITE MESAJ<small>@${target.username}</small></span>
          <i class="fa-solid fa-chevron-right ar"></i>
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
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
    if (typeof openMessagesPanel === 'function') openMessagesPanel();
    // Presupunem că openConversation există în messages.js
    if (typeof openConversation === 'function') openConversation(username.toLowerCase());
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
