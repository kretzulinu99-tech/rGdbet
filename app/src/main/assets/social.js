/* ═══════════════════════════════════════════════════════════════
   social.js — Modulul comunitate
   Versiune: v16.94 Apex Community Sovereign (Themes & Layout Master)
   Conține: Auth, Profile, Multi-Post Engine, Cloud Sync, Social Interactions
═══════════════════════════════════════════════════════════════ */
'use strict';

const SK = {
  user:    'rgb_user',
  users:   'rgb_users_db',
  posts:   'rgb_social_feed',
  follows: 'rgb_follows',
  gamb:    'rgb_gamb_test',
};

/* ── DATA CORE (Migrated to utils.js v14.0) ── */
// Using window.getUsers, window.getCurrentUser, window.getPosts, etc.

/* Bifa albastră: doar conturile cu abonament Premium activ (starea vine din Google Play pentru contul meu,
   iar pentru ceilalți din steagul `pro` din profilul lor public — vezi social-sync.js). */
window.getVerificationBadge = function(username) {
  if (!username) return '';
  const u = typeof window.rgPublicUser === 'function' ? window.rgPublicUser(username) : null;
  if (!u || !u.pro) return '';
  return `<span class="fb-verified-wrap" title="Abonat Premium">
            <i class="fa-solid fa-certificate fb-verified-bg"></i>
            <i class="fa-solid fa-check fb-verified-check"></i>
          </span>`;
};

window.renderAvatarContent = function(av) {
  const kind = typeof rgAvatarKind === 'function' ? rgAvatarKind(av) : null;
  if (kind === 'img') return `<img src="${rgEsc(av)}" class="avatar-img" alt="" />`;
  if (kind === 'emoji') return `<div class="avatar-emoji">${rgEsc(av)}</div>`;
  return `<div class="avatar-placeholder">👤</div>`;
};

/* ── PROFIL ENGINE ── */
const AVATARS = ['👤','⚽','🏆','👑','🔥','💎','🦁','🐉','🌟','🎯','💥','🏅'];

function _avEnsureModal() {
  let m = document.getElementById('profAvatarModal');
  if (m) return m;
  m = document.createElement('div');
  m.id = 'profAvatarModal'; m.className = 'prof-avatar-modal';
  m.addEventListener('click', (e) => { if (e.target === m) profCloseAvatarPicker(); });
  m.innerHTML = `<div class="prof-avatar-box">
    <div style="font-family:'Syncopate',sans-serif;font-size:12px;letter-spacing:2px;color:#fff;text-align:center;margin-bottom:16px;">AVATAR</div>
    <button type="button" class="main-btn" onclick="profUploadPhoto()" style="width:100%;margin-bottom:14px;"><i class="fa-solid fa-image"></i> Încarcă din telefon</button>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px;">
      ${AVATARS.map(a => `<button type="button" onclick="profSelectAvatar('${a}')" style="font-size:26px;padding:10px 0;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.15);border-radius:14px;cursor:pointer;">${a}</button>`).join('')}
    </div>
    <button type="button" onclick="profCloseAvatarPicker()" style="background:none;border:1px solid rgba(255,255,255,0.2);color:#fff;border-radius:12px;padding:10px;cursor:pointer;">Anulează</button>
  </div>`;
  document.body.appendChild(m);
  return m;
}
window.profOpenAvatarPicker = function() { _avEnsureModal().classList.add('open'); };
window.profCloseAvatarPicker = function() { document.getElementById('profAvatarModal')?.classList.remove('open'); };

window._avApply = function(user, av) {
  user.avatar = av;
  const k = String(user.username || '').toLowerCase();
  try {
    if (av === '👤' || !av) { localStorage.removeItem('rgd_persistent_avatar_' + k); }
    else { localStorage.setItem('rgd_persistent_avatar_' + k, av); }
    const db = JSON.parse(localStorage.getItem('rgb_users_db') || '{}');
    if (db[k]) { db[k].avatar = av; localStorage.setItem('rgb_users_db', JSON.stringify(db)); }
  } catch (e) {}
  saveCurrentUser(user);
  buildProfilePage(true);
  if (typeof authUpdateTopBar === 'function') authUpdateTopBar(user);
};

window.profUploadPhoto = function() {
  if (typeof Android !== 'undefined' && Android.selectAvatarFromPhone) { Android.selectAvatarFromPhone(); return; }
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = (e) => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader(); reader.onload = (re) => window.onAvatarUploaded(re.target.result); reader.readAsDataURL(file);
  };
  inp.click();
};

window.onAvatarUploaded = function(dataUrl) {
  profCloseAvatarPicker();
  const img = new Image();
  img.onerror = () => { if (typeof alert === 'function') alert('Imaginea nu a putut fi încărcată.'); };
  img.onload = () => {
    const S = 320, side = Math.min(img.width, img.height) || 1;
    const canvas = document.createElement('canvas'); canvas.width = S; canvas.height = S;
    canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, S, S);
    const compressedUrl = canvas.toDataURL('image/jpeg', 0.8);
    const user = getCurrentUser();
    if (!user) return;
    _avApply(user, compressedUrl);
  };
  img.src = dataUrl;
};

/* Reîmprospătează bara XP din profil când se schimbă XP-ul (apelat de gamification/cloud-sync) */
window.updateXPUI = function() {
  const page = document.getElementById('page-profile');
  if (page && document.body.classList.contains('page-profile-active') && typeof buildProfilePage === 'function') buildProfilePage(true);
};

window.profSelectAvatar = function(av) {
  const user = getCurrentUser();
  if (user) _avApply(user, av);
  profCloseAvatarPicker();
};

function calcUserStats() {
  let allBets = [];
  try { allBets = JSON.parse(localStorage.getItem('rgb_bets') || '[]'); } catch(e) { allBets = []; }
  const currentPortfolioId = localStorage.getItem('rgb_current_portfolio') || 'default';
  const bets = allBets.filter(b => b.portfolioId === currentPortfolioId);
  const settled = bets.filter(b => b && (b.status === 'win' || b.status === 'loss' || b.status === 'cashout'));
  let wins = 0, profit = 0;
  settled.forEach(b => {
    const s = parseFloat(b.stake || 0), o = parseFloat(b.odds || 1);
    if (b.status === 'win') { wins++; profit += (s * o) - s; }
    else if (b.status === 'loss') { profit -= s; }
    else if (b.status === 'cashout') { profit += ((b.cashoutAmount || 0) - s); wins++; }
  });
  let portfolios = [];
  try { portfolios = JSON.parse(localStorage.getItem('rgb_portfolios') || '[]'); } catch(e) {}
  const p = portfolios.find(x => x.id === currentPortfolioId);
  const offset = p ? p.offset : 0;
  return { total: bets.length, settled: settled.length, wins, wr: settled.length ? Math.round((wins / settled.length) * 100) : 0, profit: (profit - offset) };
}

window.updateProfileStatsUI = function() {
  const stats = calcUserStats();
  const pEl = document.getElementById('profStatProfitUI'), wEl = document.getElementById('profStatWRUI'), tEl = document.getElementById('profStatTotalUI');
  if (pEl) { pEl.textContent = (stats.profit >= 0 ? '+' : '') + stats.profit.toFixed(0); pEl.className = 'prof-stat-val ' + (stats.profit >= 0 ? 'pos' : 'neg'); }
  if (wEl) wEl.textContent = stats.wr + '%';
  if (tEl) tEl.textContent = stats.total;
};

function calcGlobalRank(currentUsername, currentXP) {
  try {
    const users = typeof rgPublicUsers === 'function' ? rgPublicUsers() : getUsers();
    const leaderboard = Object.values(users).map(u => ({ username: u.username, xp: u.xp || 0 }));
    leaderboard.sort((a, b) => b.xp - a.xp);
    const rankIndex = leaderboard.findIndex(u => u.username && u.username.toLowerCase() === currentUsername.toLowerCase());
    return { rank: rankIndex !== -1 ? rankIndex + 1 : leaderboard.length + 1, total: Math.max(leaderboard.length, 1) };
  } catch(e) { return { rank: '?', total: '?' }; }
}


window.buildProfilePage = function() {
  const page = document.getElementById('page-profile'); if (!page) return;
  try {
    const user = getCurrentUser();
    if (!user) { page.innerHTML = `<div style="padding:150px 20px; text-align:center;"><button class="main-btn" onclick="navigateTo('home',null)">REVENIRE ACASĂ</button></div>`; return; }

    const stats = calcUserStats();
    const savedXp = parseInt(localStorage.getItem('rgb_xp')) || 0;
    const lvl = typeof getUserLevelData === 'function' ? getUserLevelData(savedXp) : { level:1, progressPct:0, progressXP:0, requiredXP:100 };
    const avDisplay = renderAvatarContent(user.avatar);

    // Asigurăm că avem data exactă de creare a contului salvată permanent
    let userCreated = user.createdAt;
    if (!userCreated && user.username) {
      const cKey = 'rgb_user_created_' + user.username.toLowerCase();
      userCreated = localStorage.getItem(cKey);
      if (!userCreated) {
        userCreated = new Date().toISOString();
        localStorage.setItem(cKey, userCreated);
      }
      user.createdAt = userCreated;
    }
    const joinDate = new Date(userCreated || Date.now()).toLocaleDateString((window.I18N?I18N.locale():'ro-RO'), { year:'numeric', month:'long', day:'numeric' });

    const rankData = calcGlobalRank(user.username, savedXp);
    const currentThemeId = localStorage.getItem('rgb_theme') || 'neon';

    // Ensure THEMES is handled correctly
    const themesToRender = window.THEMES || [];

    page.innerHTML = `
      <div class="side-panel-close-btn" style="background:rgba(2,4,8,0.7); backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); border-bottom:1px solid rgba(255,255,255,0.05);">
        <button onclick="navigateTo('home', null)"><i class="fa-solid fa-arrow-left"></i></button>
        <span style="font-family:'Syncopate'; font-size:10px; letter-spacing:2px;">ELITE PROFILE</span>
      </div>

      <div class="prof-hero-modern">
        <div class="prof-avatar-wrap">
          <div class="prof-avatar-modern" onclick="profOpenAvatarPicker()">${avDisplay}</div>
          <div onclick="profOpenAvatarPicker()" style="position:absolute; bottom:5px; right:5px; background:var(--nb); color:#000; width:34px; height:34px; border-radius:50%; display:flex; align-items:center; justify-content:center; border:3px solid #020408; font-size:12px; z-index:10; cursor:pointer; box-shadow: 0 4px 10px rgba(0,0,0,0.5);"><i class="fa-solid fa-camera"></i></div>
        </div>
        <div class="prof-name-container">
          <div class="prof-display-name">${user.username} ${getVerificationBadge(user.username)}</div>
          <div class="prof-user-tag">@${user.username}</div>
          <div style="font-size:11px; color:var(--text2); margin-top:8px; opacity:0.6; font-family:'Rajdhani'; font-weight:600;">Membru din ${joinDate}</div>
        </div>

        <div class="xp-container" style="max-width:100%; width:calc(100% - 32px); margin:25px auto 0; padding:20px; background:rgba(255,255,255,0.02); border-radius:24px; border:1px solid rgba(255,255,255,0.05);">
          <div class="xp-header" style="display:flex; justify-content:space-between; font-family:'Syncopate'; font-size:12px; margin-bottom:12px;">
            <span style="color:var(--nb); font-weight:800; text-shadow: 0 0 10px var(--nb);">LEVEL ${lvl.level}</span>
            <span style="color:#fff; font-weight:800;">${savedXp.toLocaleString()} XP</span>
          </div>
          <div class="xp-bar-outer" style="height:18px; border-radius:9px; background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.1);">
            <div class="xp-bar-inner" style="width:${lvl.progressPct}%"></div>
          </div>
          <div style="display:flex; justify-content:space-between; margin-top:15px; font-family:'Syncopate'; font-size:9px; color:rgba(255,255,255,0.6); letter-spacing:1px; font-weight:700;">
            <span>${lvl.isMax ? 'PROGRES: LEVEL MAXIM' : 'PROGRES: ' + lvl.progressXP + ' / ' + lvl.requiredXP + ' XP'}</span>
            <span style="color:var(--gold); text-shadow: 0 0 10px rgba(255,204,0,0.3);">RANK GLOBAL: #${rankData.rank} / ${rankData.total}</span>
          </div>
        </div>
      </div>


      <div class="prof-stats-grid" style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:12px; padding:0 16px; margin-bottom:25px;">
        <div class="prof-stat-card"><div class="prof-stat-val ${stats.profit >= 0 ? 'pos' : 'neg'}" id="profStatProfitUI" style="font-size:20px; font-weight:800; font-family:'Rajdhani';">${(stats.profit >= 0 ? '+' : '') + stats.profit.toFixed(0)}</div><div class="prof-stat-lbl" style="font-size:8px; opacity:0.4; font-family:'Syncopate';">PROFIT</div></div>
        <div class="prof-stat-card"><div class="prof-stat-val" style="color:var(--nb); font-size:20px; font-weight:800; font-family:'Rajdhani';" id="profStatWRUI">${stats.wr}%</div><div class="prof-stat-lbl" style="font-size:8px; opacity:0.4; font-family:'Syncopate';">WIN RATE</div></div>
        <div class="prof-stat-card"><div class="prof-stat-val" style="font-size:20px; font-weight:800; font-family:'Rajdhani';" id="profStatTotalUI">${stats.total}</div><div class="prof-stat-lbl" style="font-size:8px; opacity:0.4; font-family:'Syncopate';">TICKETS</div></div>
      </div>

      <!-- VISUAL EXPERIENCE SECTION -->
      <div class="prof-section-card">
        <div class="prof-row theme-section-toggle" id="theme-section-toggle" onclick="toggleThemeSection()" style="margin:0;">
          <div style="display:flex; align-items:center; gap:12px;"><i class="fa-solid fa-palette" style="color:var(--nb);"></i><span>Temă</span><span class="theme-current-name" id="theme-current-name">${(themesToRender.find(t => t.id === currentThemeId) || {}).label || ''}</span></div>
          <i class="fa-solid fa-chevron-down theme-chev" id="theme-chev"></i>
        </div>
        <div class="theme-section-body" id="theme-section-body" style="display:none;">
        <div class="theme-selector-grid">
          ${themesToRender.map(t => `
            <div class="theme-option-card ${t.id === currentThemeId ? 'active' : ''}" data-theme="${t.id}" onclick="setTheme('${t.id}');updateThemeName('${t.id}')" style="--tp-a:${t.vars['--nb']};--tp-b:${t.vars['--ng']};--tp-c:${t.vars['--gold']};--tp-g:${t.vars['--glow']};--tp-bg:${(t.bgGradient || '').replace(/"/g, '')};--tp-t:${t.vars['--text']}">
              <div class="tx-scene">
                <div class="tx-art"></div><div class="tx-art2"></div>
                <svg class="tx-chart" viewBox="0 0 200 60" preserveAspectRatio="none"><defs><linearGradient id="txg-${t.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.vars['--nb']}" stop-opacity=".55"/><stop offset="1" stop-color="${t.vars['--nb']}" stop-opacity="0"/></linearGradient></defs><path d="M0 48 L25 40 L50 44 L80 24 L110 30 L140 12 L170 18 L200 4 L200 60 L0 60Z" fill="url(#txg-${t.id})"/><path d="M0 48 L25 40 L50 44 L80 24 L110 30 L140 12 L170 18 L200 4" fill="none" stroke="${t.vars['--nb']}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="200" cy="4" r="3.2" fill="#fff"/></svg>
                <div class="tx-gloss"></div>
                <span class="tx-icon">${t.icon}</span>
                <span class="tx-badge"><i class="fa-solid fa-check"></i> ACTIV</span>
              </div>
              <div class="tx-plate">
                <div class="tx-name">${t.label}</div>
                <div class="tx-tag">${({neon:'Futurist · Electric · Digital',obsidian:'Lux · Aur · Exclusivist',emerald:'Prosperitate · Smarald · Calm',inferno:'Putere · Foc · Intensitate',vortex:'Cosmic · Mistic · Infinit'})[t.id] || ''}</div>
                <div class="tx-sw"><i style="background:${t.vars['--nb']}"></i><i style="background:${t.vars['--ng']}"></i><i style="background:${t.vars['--gold']}"></i><i style="background:${t.vars['--np']}"></i></div>
              </div>
            </div>
          `).join('')}
        </div>
        </div>
      </div>

      <div class="prof-section-card">
        <div style="font-family:'Syncopate'; font-size:9px; color:rgba(255,255,255,0.3); margin-bottom:15px; letter-spacing:1px;">ACCOUNT SETTINGS</div>
        ${typeof rgVerifyRowHtml === 'function' ? rgVerifyRowHtml() : ''}
        <div class="prof-row" onclick="this.querySelector('span').textContent=(rgbFx.toggle('sound')?'Sunete: pornite':'Sunete: oprite');this.querySelector('i').className='fa-solid '+(rgbFx.isSound()?'fa-volume-high':'fa-volume-xmark')"><div style="display:flex; align-items:center; gap:12px;"><i class="fa-solid ${(window.rgbFx && !rgbFx.isSound()) ? 'fa-volume-xmark' : 'fa-volume-high'}" style="color:var(--nb);"></i><span>${(window.rgbFx && !rgbFx.isSound()) ? 'Sunete: oprite' : 'Sunete: pornite'}</span></div><i class="fa-solid fa-chevron-right"></i></div>
        <div class="prof-row" onclick="this.querySelector('span').textContent=(rgbFx.toggle('haptic')?'Vibrații: pornite':'Vibrații: oprite')"><div style="display:flex; align-items:center; gap:12px;"><i class="fa-solid fa-mobile-screen-button" style="color:var(--nb);"></i><span>${(window.rgbFx && !rgbFx.isHaptic()) ? 'Vibrații: oprite' : 'Vibrații: pornite'}</span></div><i class="fa-solid fa-chevron-right"></i></div>
        <div class="prof-row" onclick="if(window.rgThemeEngine)this.querySelector('span').textContent=rgThemeEngine.cycleLevel()"><div style="display:flex; align-items:center; gap:12px;"><i class="fa-solid fa-wand-magic-sparkles" style="color:var(--nb);"></i><span>${window.rgThemeEngine ? rgThemeEngine.levelLabel() : 'Efecte: complete'}</span></div><i class="fa-solid fa-chevron-right"></i></div>
        <div class="prof-row" onclick="showTerms()"><div style="display:flex; align-items:center; gap:12px;"><i class="fa-solid fa-file-contract" style="color:var(--nb);"></i><span>Termeni și Condiții</span></div><i class="fa-solid fa-chevron-right"></i></div>
        <div class="prof-row" onclick="showPrivacy()"><div style="display:flex; align-items:center; gap:12px;"><i class="fa-solid fa-user-shield" style="color:var(--nb);"></i><span>Confidențialitate</span></div><i class="fa-solid fa-chevron-right"></i></div>
        <div class="prof-row" onclick="openGamblingTest()"><div style="display:flex; align-items:center; gap:12px;"><i class="fa-solid fa-brain" style="color:var(--nb);"></i><span>Test Joc Responsabil</span></div><i class="fa-solid fa-chevron-right"></i></div>
        <div class="prof-row" onclick="exportAccountData()"><div style="display:flex; align-items:center; gap:12px;"><i class="fa-solid fa-cloud-download" style="color:var(--ng);"></i><span>Export Date Cont</span></div><i class="fa-solid fa-chevron-right"></i></div>
        <div class="prof-row" onclick="authLogout()" style="margin-top:20px; border-color:rgba(255,51,102,0.2);"><div style="display:flex; align-items:center; gap:12px;"><i class="fa-solid fa-power-off" style="color:var(--danger);"></i><span style="color:var(--danger);">Deconectare</span></div><i class="fa-solid fa-chevron-right"></i></div>
        <div class="prof-row" onclick="authConfirmDeleteAccount()" style="border-color:rgba(255,51,102,0.2);"><div style="display:flex; align-items:center; gap:12px;"><i class="fa-solid fa-trash" style="color:var(--danger);"></i><span style="color:var(--danger);">Șterge contul</span></div><i class="fa-solid fa-chevron-right"></i></div>
      </div>
    `;

  } catch (err) { console.error(err); }
};

/* ── SOCIAL ENGINE ── */
window.socOpenPostPicker = function() {
  const modal = document.getElementById('socPickModal');
  const list = document.getElementById('socPickList');
  if (!modal || !list) return;
  const bets = JSON.parse(localStorage.getItem('rgb_bets') || '[]').reverse();
  if (bets.length === 0) list.innerHTML = `<div class="soc-empty">Nu ai bilete în istoric.</div>`;
  else list.innerHTML = bets.map(b => `<label class="soc-pick-item" id="picker-item-${b.id}"><input type="checkbox" class="soc-pick-check" value="${b.id}" onchange="this.parentElement.classList.toggle('selected', this.checked)" /><div class="soc-pick-info"><span class="soc-pick-name">${b.name || 'Bilet'}</span><div class="soc-pick-meta"><span style="color:var(--nb); font-weight:700;">@${parseFloat(b.odds).toFixed(2)}</span></div></div></label>`).join('');
  modal.classList.add('open');
};

window.socConfirmPost = async function() {
  const user = getCurrentUser(); if (!user) return;
  const checks = document.querySelectorAll('.soc-pick-check:checked');
  if (checks.length === 0) return;
  const bets = JSON.parse(localStorage.getItem('rgb_bets') || '[]');
  const selected = Array.from(checks).map(cb => bets.find(b => b.id === parseInt(cb.value))).filter(b => b);
  const newPost = { id: 'post_' + Date.now() + '_' + user.username, author: user.username, postedAt: Date.now(), tickets: selected.map(b => ({ name: b.name, odds: b.odds, status: b.status, confidence: b.confidence || 0, events: b.events || [] })), likes: [], dislikes: [], comments: [] };
  if (typeof fbDb !== 'undefined' && fbReady) { try { await fbDb.collection('shared_feed').doc(newPost.id).set(newPost); } catch(e) {} }
  const posts = getPosts(); posts.unshift(newPost); savePosts(posts);
  document.getElementById('socPickModal').classList.remove('open');

  if (typeof updateQuestProgress === 'function') updateQuestProgress('social_post');

  socRenderFeed();
};

window.socLikePost = async function(id) {
  const user = getCurrentUser(); if(!user) return;
  let posts = getPosts(); const p = posts.find(x => x.id === id); if(!p) return;
  if(!p.likes) p.likes = []; if(!p.dislikes) p.dislikes = [];
  const idx = p.likes.indexOf(user.username);
  if(idx === -1) { p.likes.push(user.username); const dIdx = p.dislikes.indexOf(user.username); if(dIdx !== -1) p.dislikes.splice(dIdx, 1); } else { p.likes.splice(idx, 1); }
  savePosts(posts);
  if (typeof fbDb !== 'undefined' && fbReady) await fbDb.collection('shared_feed').doc(id).update({ likes: p.likes, dislikes: p.dislikes });
  socRenderFeed();
};

window.socDislikePost = async function(id) {
  const user = getCurrentUser(); if(!user) return;
  let posts = getPosts(); const p = posts.find(x => x.id === id); if(!p) return;
  if(!p.likes) p.likes = []; if(!p.dislikes) p.dislikes = [];
  const idx = p.dislikes.indexOf(user.username);
  if(idx === -1) { p.dislikes.push(user.username); const lIdx = p.likes.indexOf(user.username); if(lIdx !== -1) p.likes.splice(lIdx, 1); } else { p.dislikes.splice(idx, 1); }
  savePosts(posts);
  if (typeof fbDb !== 'undefined' && fbReady) await fbDb.collection('shared_feed').doc(id).update({ likes: p.likes, dislikes: p.dislikes });
  socRenderFeed();
};

window.socDeletePost = async function(id) {
  const user = getCurrentUser();
  if (!user) return;
  let posts = getPosts();
  const p = posts.find(x => x.id === id);
  if (!p || p.author !== user.username) return;

  if (!(window.rgAskConfirm ? await window.rgAskConfirm(currentLang === 'ro' ? 'Ștergi această postare?' : 'Delete this post?') : false)) return;

  const newPosts = posts.filter(x => x.id !== id);
  savePosts(newPosts);

  if (typeof fbDb !== 'undefined' && fbReady) {
    try { await fbDb.collection('shared_feed').doc(id).delete(); } catch(e) {}
  }
  socRenderFeed();
};

window.socAddComment = async function(id) {
  const user = getCurrentUser(); if(!user) return;
  const inp = document.getElementById(`comm-input-${id}`);
  const text = inp?.value?.trim(); if(!text) return;
  let posts = getPosts(); const p = posts.find(x => x.id === id); if(!p) return;
  if(!p.comments) p.comments = [];
  p.comments.push({ author: user.username, text: text, date: Date.now() });
  savePosts(posts);
  if (typeof fbDb !== 'undefined' && fbReady) await fbDb.collection('shared_feed').doc(id).update({ comments: p.comments });
  inp.value = ''; socRenderFeed();
};

window.socReact = async function(postId, emoji) {
  const user = getCurrentUser(); if (!user) return;
  let posts = getPosts(); const p = posts.find(x => x.id === postId); if (!p) return;
  if (!p.reactions) p.reactions = {};
  p.reactions[emoji] = (p.reactions[emoji] || 0) + 1;
  savePosts(posts);
  if (typeof fbDb !== 'undefined' && fbReady) {
    try { await fbDb.collection('shared_feed').doc(postId).update({ reactions: p.reactions }); } catch(e) {}
  }
  socRenderFeed();
};

window.socToggleComments = function(id) {
  const hiddenDiv = document.getElementById(`hidden-comms-${id}`);
  const btn = document.getElementById(`toggle-btn-${id}`);
  if (!hiddenDiv) return;
  const isHidden = hiddenDiv.style.display === 'none';
  hiddenDiv.style.display = isHidden ? 'block' : 'none';
  if (btn) {
    const totalComms = hiddenDiv.children.length;
    btn.innerHTML = isHidden ? `<i class="fa-solid fa-chevron-up"></i> Ascunde comentariile suplimentare` : `💬 Vezi încă ${totalComms} comentarii...`;
  }
};

let _feedUnsub = null;

async function socRenderFeed() {
  const list = document.getElementById('soc-feed-list'); if (!list) return;

  // Dacă avem Firebase activ, atașăm un ascultător în timp real (onSnapshot)
  if (typeof fbDb !== 'undefined' && fbReady && !_feedUnsub) {
    try {
      _feedUnsub = fbDb.collection('shared_feed').orderBy('postedAt', 'desc').limit(50)
        .onSnapshot(snapshot => {
          const cloudPosts = [];
          snapshot.forEach(doc => cloudPosts.push(doc.data()));
          if (cloudPosts.length > 0) {
            savePosts(cloudPosts);
            _renderFeedDom(cloudPosts);
          }
        }, err => {
          log("Feed snapshot error:", err);
        });
    } catch(e) {
      log("Feed snapshot setup error:", e);
    }
  }

  const posts = getPosts().sort((a,b) => b.postedAt - a.postedAt);
  _renderFeedDom(posts);
}

function _renderFeedDom(posts) {
  const list = document.getElementById('soc-feed-list'); if (!list) return;
  if (!posts.length) { list.innerHTML = `<div class="soc-empty" style="padding:40px; text-align:center; opacity:0.4;">Nu există postări globale.</div>`; return; }
  const allUsers = getUsers(); const user = getCurrentUser();
  const curr = typeof getCurrency === 'function' ? getCurrency() : 'RON';

  list.innerHTML = posts.map(p => {
    const authorUser = allUsers[p.author?.toLowerCase()];
    const tickets = p.tickets || [];
    const liked = p.likes && user && p.likes.includes(user.username);
    const disliked = p.dislikes && user && p.dislikes.includes(user.username);
    const isMyPost = user && p.author === user.username;

    const ticketsHtml = tickets.map(t => {
      const statusLabel = t.status === 'win' ? (currentLang === 'ro' ? 'CÂȘTIGĂTOR' : 'WINNER') :
                         t.status === 'loss' ? (currentLang === 'ro' ? 'PIERDUT' : 'LOST') :
                         t.status === 'cashout' ? (currentLang === 'ro' ? 'CASHOUT' : 'CASHOUT') :
                         (currentLang === 'ro' ? 'ÎN AȘTEPTARE' : 'PENDING');

      const stampClass = t.status === 'win' ? 'stamp-win' :
                        t.status === 'loss' ? 'stamp-loss' :
                        t.status === 'cashout' ? 'stamp-win' : 'stamp-pending';

      let eventsHtml = '';
      if (t.events && t.events.length > 0) {
        const grouped = {};
        t.events.forEach(ev => {
          const matchName = ev.match || ev.name || "Meci";
          if (!grouped[matchName]) grouped[matchName] = [];
          grouped[matchName].push(ev);
        });

        Object.keys(grouped).forEach(matchName => {
          const matchEvents = grouped[matchName];
          const leagueName = matchEvents[0].league || "";
          eventsHtml += `
            <div class="soc-event-row">
              ${leagueName ? `<div style="font-size:9px; color:#888; text-transform:uppercase; font-weight:700; margin-bottom:2px; letter-spacing:0.5px;">${leagueName}</div>` : ''}
              <span class="soc-ev-match" style="color:#000;">⚽ ${matchName}</span>
              ${matchEvents.map(ev => `
                <div class="soc-ev-market-line">
                  <span class="soc-ev-market" style="color:#555;">${ev.market || (currentLang === 'ro' ? 'Pronostic' : 'Market')}</span>
                  <span class="soc-ev-odds" style="color:#000;">@${(ev.odds || 0).toFixed(2)}</span>
                </div>
              `).join('')}
            </div>`;
        });
      }

      const dateStr = p.postedAt ? new Date(p.postedAt).toLocaleDateString((window.I18N?I18N.locale():'en-GB'), { day: '2-digit', month: 'short' }) : '-';
      const payoutVal = t.status === 'cashout' ? (t.cashoutAmount || 0).toFixed(2) : (t.status === 'loss' ? '0.00' : (t.stake * t.odds).toFixed(2));
      const payoutColor = t.status === 'win' || t.status === 'pending' ? '#2e7d32' : t.status === 'loss' ? '#d32f2f' : '#b8860b';

      return `
        <div class="soc-ticket-realistic" style="margin-bottom:15px; background:#fff !important; color:#000 !important;">
          <div class="soc-ticket-header">
            <span class="soc-ticket-brand sb-logo"><i class="fa-solid fa-crown sb-crown"></i><span class="logo-rgd">rGd</span><span class="logo-bet">bet</span></span>
            <div style="display:flex; align-items:center; gap:10px;">
                <button class="ticket-share-btn" onclick="if(window.openShareModal) openShareModal('${p.id}'); else alert('Loading...');">
                  <i class="fa-solid fa-share-nodes"></i>
                </button>
                <span class="soc-ticket-stamp ${stampClass}">${statusLabel}</span>
            </div>
          </div>
          ${(() => { const n = Math.max(1, Math.min(5, parseInt(t.confidence) || 0)); return t.confidence ? `<div class="sb-conf"><span class="sb-conf-lbl">${currentLang === 'ro' ? 'NIVEL ÎNCREDERE' : 'CONFIDENCE'}</span><span class="sb-stars">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span></div>` : ''; })()}
          <div class="sb-ticket-type"><b>${(t.events && t.events.length > 1) ? (currentLang === 'ro' ? 'Bilet combinat' : 'Accumulator') : (currentLang === 'ro' ? 'Bilet simplu' : 'Single')}</b><span>${(t.events && t.events.length) ? t.events.length : 1} ${currentLang === 'ro' ? 'selecții' : 'selections'}</span></div>
          <div class="soc-ticket-body">${eventsHtml}</div>
          <div class="soc-ticket-footer" style="border-top: 1px dashed #000; padding-top:15px; margin-top:15px;">
            <div class="soc-total-odds-box">
              <div class="soc-total-lbl">COTĂ TOTALĂ</div>
              <div class="soc-total-val" style="color:#000;">@${(t.odds || 0).toFixed(2)}</div>
            </div>
            <div style="text-align:right;">
              <div class="soc-total-lbl">${(currentLang === 'ro' ? 'Miză' : 'Stake').toUpperCase()}</div>
              <div style="font-weight:900; font-size:18px; color:#000;">${t.stake || '-'} ${curr}</div>
            </div>
          </div>
          <div class="soc-ticket-footer" style="border:none; margin-top:5px; padding-top:0;">
             <div class="soc-total-odds-box">
                <div class="soc-total-lbl">${currentLang === 'ro' ? 'CÂȘTIG POSIBIL' : 'POTENTIAL PAYOUT'}</div>
                <div style="font-weight:900; font-size:20px; color:${payoutColor};">
                  ${payoutVal} ${curr}
                </div>
             </div>
             <div style="text-align:right;">
                <div class="soc-total-lbl">DATA</div>
                <div style="font-weight:700; font-size:12px; color:#666;">${dateStr}</div>
             </div>
          </div>
          <div class="soc-barcode-area">
            <div class="soc-barcode"></div>
            <div class="soc-ticket-id">REF-${p.id.split('_')[1] || p.id}</div>
          </div>
        </div>`;
    }).join('');

    return `
    <div class="soc-post-card">
      <div class="soc-post-header">
        <div class="soc-post-avatar" onclick="viewUserProfile('${p.author}')">${renderAvatarContent(authorUser?.avatar)}</div>
        <div class="soc-post-meta">
          <div class="soc-post-author" onclick="viewUserProfile('${p.author}')">@${p.author} ${getVerificationBadge(p.author)}</div>
          <div class="soc-post-date">${new Date(p.postedAt).toLocaleTimeString()}</div>
        </div>
        <div class="soc-post-actions">
          ${isMyPost ? `<button class="soc-action-ico danger" onclick="socDeletePost('${p.id}')" title="Șterge"><i class="fa-solid fa-trash-can"></i></button>` : ''}
        </div>
      </div>
      <div class="soc-post-content">${ticketsHtml}</div>
      <div class="soc-interactions" style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
        <button class="soc-int-btn like ${liked ? 'active' : ''}" onclick="socLikePost('${p.id}')"><i class="fa-${liked ? 'solid' : 'regular'} fa-thumbs-up"></i> ${p.likes?.length || 0}</button>
        <button class="soc-int-btn dislike ${disliked ? 'active' : ''}" onclick="socDislikePost('${p.id}')"><i class="fa-${disliked ? 'solid' : 'regular'} fa-thumbs-down"></i> ${p.dislikes?.length || 0}</button>
        <div class="soc-int-btn"><i class="fa-regular fa-comment"></i> ${p.comments?.length || 0}</div>
        <div style="margin-left:auto; display:flex; gap:6px; background:rgba(255,255,255,0.03); padding:4px 8px; border-radius:12px; border:1px solid rgba(255,255,255,0.06);">
           <span onclick="socReact('${p.id}', '🔥')" style="cursor:pointer; font-size:13px;" title="Fire">🔥 ${p.reactions?.['🔥'] || 0}</span>
           <span onclick="socReact('${p.id}', '🚀')" style="cursor:pointer; font-size:13px;" title="Rocket">🚀 ${p.reactions?.['🚀'] || 0}</span>
           <span onclick="socReact('${p.id}', '💰')" style="cursor:pointer; font-size:13px;" title="Money">💰 ${p.reactions?.['💰'] || 0}</span>
        </div>
      </div>
      <div class="soc-comments-section">
        <div id="comm-list-${p.id}">
          ${(() => {
            const comms = p.comments || [];
            if (comms.length === 0) return '';
            const first3 = comms.slice(0, 3);
            const rest = comms.slice(3);

            let html = first3.map(c => `<div class="soc-comment-item"><span class="soc-comment-author">@${c.author}</span><span class="soc-comment-text">${c.text}</span></div>`).join('');

            if (rest.length > 0) {
              html += `
                <div id="hidden-comms-${p.id}" style="display:none;">
                  ${rest.map(c => `<div class="soc-comment-item"><span class="soc-comment-author">@${c.author}</span><span class="soc-comment-text">${c.text}</span></div>`).join('')}
                </div>
                <div id="toggle-btn-${p.id}" style="font-size:11px; color:var(--nb); font-weight:700; cursor:pointer; margin-top:6px; margin-bottom:4px;" onclick="socToggleComments('${p.id}')">
                  💬 Vezi încă ${rest.length} comentarii...
                </div>`;
            }
            return html;
          })()}
        </div>
        <div class="soc-comment-input-wrap">
          <input type="text" class="soc-comment-input" id="comm-input-${p.id}" placeholder="Comentează...">
          <button class="soc-comment-send" onclick="socAddComment('${p.id}')"><i class="fa-solid fa-paper-plane"></i></button>
        </div>
      </div>
    </div>`;
  }).join('');
}

window.socSwitchTab = function(tab) {
  document.querySelectorAll('.soc-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.soc-panel').forEach(p => p.classList.remove('active'));
  document.getElementById('soc-tab-' + tab)?.classList.add('active');
  document.getElementById('soc-panel-' + tab)?.classList.add('active');
  if (tab === 'feed') socRenderFeed();
  if (tab === 'rank') socRenderRank();
  if (tab === 'search') socRenderSearch();
};

window.socRenderRank = async function() {
  const container = document.getElementById('soc-panel-rank'); if (!container) return;
  container.innerHTML = `<div style="text-align:center; padding:40px; color:var(--text2); font-family:'Rajdhani';">Se încarcă clasamentul global...</div>`;

  const currentUser = getCurrentUser();
  let posts = getPosts();

  /* Cloud: top după XP (profiluri publice) + ultimele postări din feed */
  let cloudUsers = [];
  if (typeof fbDb !== 'undefined' && fbReady) {
    try {
      cloudUsers = typeof rgTopUsers === 'function' ? await rgTopUsers(40) : [];
      const feedSnap = await fbDb.collection('shared_feed').orderBy('postedAt', 'desc').limit(100).get();
      const cloudPosts = [];
      feedSnap.forEach(doc => cloudPosts.push(doc.data()));
      if (cloudPosts.length > 0) posts = cloudPosts;
    } catch (e) {
      log("Cloud rank sync error:", e);
    }
  }

  const pub = typeof rgPublicUsers === 'function' ? rgPublicUsers() : {};
  const leaderData = {};
  const touch = (name) => {
    const clean = rgSafeUser(name); if (!clean) return null;
    const k = clean.toLowerCase();
    if (!leaderData[k]) { const u = pub[k] || {}; leaderData[k] = { username: clean, avatar: u.avatar || '👤', xp: u.xp || 0, total: 0, wins: 0, wr: 0 }; }
    return leaderData[k];
  };
  Object.keys(pub).forEach(k => touch(pub[k].username));
  cloudUsers.forEach(u => { const d = touch(u.username); if (d) { d.xp = Math.max(d.xp, u.xp || 0); if (u.avatar && u.avatar !== '👤') d.avatar = u.avatar; } });

  posts.forEach(p => {
    const d = touch(p.author); if (!d) return;
    (p.tickets || []).forEach(t => {
      d.total++;
      if (t.status === 'win' || t.status === 'cashout') d.wins++;
    });
  });

  const ranking = Object.values(leaderData).map(u => {
    u.wr = u.total > 0 ? Math.round((u.wins / u.total) * 100) : 0;
    /* câștigurile contează cel mai mult; volumul și XP-ul doar ca departajare (anti-spam de bilete) */
    u.score = (u.wins * 12) + (Math.min(u.total, 50) * 2) + (u.wr * 2) + (u.xp * 0.05);
    return u;
  }).filter(u => u.total > 0 || u.xp > 0);

  ranking.sort((a, b) => b.score - a.score);
  const top10 = ranking.slice(0, 10);

  if (top10.length === 0) {
    container.innerHTML = `<div class="soc-empty" style="padding:40px; text-align:center; opacity:0.5;">Niciun date în clasament momentan. Fii primul care postează un bilet în feed!</div>`;
    return;
  }

  let html = `<div class="rank-list" style="padding:10px 16px 80px;"><div style="margin-bottom:20px; font-size:18px; color:#fff; text-shadow: 0 0 15px var(--nb), 0 0 30px var(--nb); text-align:center; font-family:'Syncopate'; font-weight:800; letter-spacing:2px;">TOP 10 ELITE ANALYSTS</div>`;

  top10.forEach((u, idx) => {
    const isMe = currentUser && rgSafeUser(u.username).toLowerCase() === rgSafeUser(currentUser.username).toLowerCase();
    const medal = idx === 0 ? '👑' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx+1}`;
    html += `
      <div class="rank-card" style="display:flex; align-items:center; gap:12px; background:rgba(255,255,255,0.03); border:1px solid ${isMe ? 'var(--nb)' : 'rgba(255,255,255,0.07)'}; border-radius:18px; padding:12px; margin-bottom:10px; cursor:pointer;" onclick="viewUserProfile('${u.username}')">
        <div style="width:30px; font-weight:800; text-align:center; color:var(--gold);">${medal}</div>
        <div class="rank-avatar" style="width:40px; height:40px;">${renderAvatarContent(u.avatar)}</div>
        <div style="flex:1;">
          <div style="font-weight:700; font-size:14px; color:#fff;">@${rgEsc(u.username)} ${getVerificationBadge(u.username)}</div>
          <div style="font-size:10px; opacity:0.5; font-family:'Syncopate';">${u.total} BILETE · ${u.xp} XP</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:16px; font-weight:800; color:var(--ng);">${u.wr}%</div>
          <div style="font-size:8px; opacity:0.4; font-family:'Syncopate';">WIN RATE</div>
        </div>
      </div>`;
  });

  container.innerHTML = html + `</div>`;
};

function socRenderSearch() {
  const container = document.getElementById('soc-panel-search'); if (!container) return;
  container.innerHTML = `<div style="padding:15px 16px;"><div class="auth-input-wrap" style="margin-bottom:20px; background:rgba(255,255,255,0.05); border-radius:12px; border:1px solid rgba(0,200,255,0.2); padding:2px 10px;"><i class="fa-solid fa-magnifying-glass" style="color:var(--nb); margin-right:10px;"></i><input type="text" id="socSearchInput" placeholder="Caută analist..." style="background:none; border:none; color:#fff; padding:12px 0; width:100%; outline:none; font-family:'Rajdhani';" oninput="socPerformSearch(this.value)"></div><div id="socSearchResults"></div></div>`;
}

let _socSearchT = null, _socSearchSeq = 0;
window.socPerformSearch = function(query) {
  clearTimeout(_socSearchT);
  const resultsContainer = document.getElementById('socSearchResults'); if (!resultsContainer) return;
  const q = String(query || '').trim();
  if (!q) { resultsContainer.innerHTML = ''; return; }
  _socSearchT = setTimeout(async () => {
    const box = document.getElementById('socSearchResults'); if (!box) return;
    const seq = ++_socSearchSeq;
    box.innerHTML = `<div style="text-align:center; padding:20px; opacity:0.5; font-size:13px;">Se caută…</div>`;
    const found = typeof rgSearchUsers === 'function' ? await rgSearchUsers(q) : [];
    if (seq !== _socSearchSeq) return;
    const me = getCurrentUser(), mk = me ? rgSafeUser(me.username).toLowerCase() : '';
    const matches = found.filter(u => u && u.username && u.username.toLowerCase() !== mk);
    if (matches.length === 0) { box.innerHTML = `<div style="text-align:center; padding:20px; opacity:0.5; font-size:13px;">Niciun utilizator găsit.</div>`; return; }
    box.innerHTML = matches.map(u => {
      const n = rgSafeUser(u.username);
      return `<div class="rank-card" style="display:flex; align-items:center; gap:12px; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.07); border-radius:18px; padding:12px; margin-bottom:10px; cursor:pointer;" onclick="viewUserProfile('${n}')"><div class="rank-avatar" style="width:45px; height:45px;">${renderAvatarContent(u.avatar)}</div><div style="flex:1;"><div style="font-weight:700; font-size:15px; color:#fff;">@${rgEsc(n)} ${getVerificationBadge(n)}</div><div style="font-size:10px; opacity:0.5; font-family:'Syncopate';">${u.xp || 0} XP · VEZI PROFIL</div></div><i class="fa-solid fa-chevron-right"></i></div>`;
    }).join('');
  }, 280);
};

window.buildSocialPage = function() {
  const page = document.getElementById('page-social'); if (!page) return;
  const user = getCurrentUser();
  page.innerHTML = `<div class="soc-action-bar"><button class="soc-tab active" id="soc-tab-feed" onclick="socSwitchTab('feed')"><i class="fa-solid fa-fire"></i> FEED</button><button class="soc-tab" id="soc-tab-rank" onclick="socSwitchTab('rank')"><i class="fa-solid fa-trophy"></i> RANK</button><button class="soc-tab" id="soc-tab-search" onclick="socSwitchTab('search')"><i class="fa-solid fa-magnifying-glass"></i> CAUTĂ</button></div><div id="soc-panel-feed" class="soc-panel active">${user ? `<div style="padding:12px 16px 5px;"><button class="soc-post-btn" onclick="socOpenPostPicker()" style="width:100%; height:46px; background:linear-gradient(90deg, var(--nb), #fff); color:#000; border-radius:14px; font-weight:800; font-family:'Syncopate'; font-size:10px; letter-spacing:1px; border:none; box-shadow: 0 4px 15px rgba(0, 200, 255, 0.3);"><i class="fa-solid fa-plus-circle"></i> CREAZĂ O POSTARE</button></div>` : ''}<div id="soc-feed-list"></div></div><div id="soc-panel-rank" class="soc-panel"></div><div id="soc-panel-search" class="soc-panel"></div><div class="prof-avatar-modal" id="socPickModal"><div class="prof-avatar-box"><div class="prof-edit-title">ALEGE BILETELE</div><div id="socPickList"></div><div class="prof-edit-actions"><button onclick="document.getElementById('socPickModal').classList.remove('open')">ANULEAZĂ</button><button onclick="socConfirmPost()">POSTEAZĂ</button></div></div></div>`;
  socRenderFeed();
};

(async function init() {
  const user = getCurrentUser(); if (user && typeof authUpdateTopBar === 'function') authUpdateTopBar(user);
  if (typeof fbLoadSDK === 'function') { try { await fbLoadSDK(); socRenderFeed(); } catch(e) {} }
})();

/* ── UNIFIED SHARING SYSTEM (v11.0 Apex Sovereign) ── */
window.openShareModal = async function (id) {
  log('[Share] Uni-Proces pentru ID:', id);
  const modal = document.getElementById('share-modal');
  const shareUrlInp = document.getElementById('share-url-input');
  const status = document.getElementById('share-status');

  if (modal) {
    modal.classList.add('open');
    modal.style.display = 'flex';
  }
  if (status) status.textContent = '⏳ Se generează linkul Apex...';

  let dataToShare = null;
  const isPost = String(id).startsWith('post_');

  // Căutare date (Bilete Locale sau Postări Sociale)
  if (isPost) {
    const posts = typeof getPosts === 'function' ? getPosts() : [];
    dataToShare = posts.find(p => p.id === id);
  } else {
    const bets = JSON.parse(localStorage.getItem('rgb_bets') || '[]');
    dataToShare = bets.find(b => b.id === parseInt(id));
  }

  if (!dataToShare) {
    console.error('[Share] Date negăsite pentru ID:', id);
    if (status) status.textContent = '❌ Eroare: Conținutul nu a fost găsit.';
    return;
  }

  try {
    // Încărcăm SDK-ul Firebase dacă nu e gata
    if (typeof fbLoadSDK === 'function') await fbLoadSDK();

    const finalUrl = `${window.location.origin}${window.location.pathname}?share=${id}`;
    if (shareUrlInp) shareUrlInp.value = finalUrl;
    if (status) status.textContent = '✅ Gata de trimis!';

    fbShowShareButtons(finalUrl, dataToShare);
  } catch (err) {
    console.error('[Share] Eroare:', err);
    if (status) status.textContent = '❌ Eroare: ' + err.message;
    // Fallback URL chiar și la eroare
    const fallbackUrl = `${window.location.origin}${window.location.pathname}?share=${id}`;
    if (shareUrlInp) shareUrlInp.value = fallbackUrl;
    fbShowShareButtons(fallbackUrl, dataToShare);
  }
};

function fbShowShareButtons(url, item) {
  const container = document.getElementById('share-social-btns');
  if (!container) return;
  const encoded = encodeURIComponent(url);
  const text = encodeURIComponent(`🎫 Verifică biletul meu pe rGdbet Apex!`);

  container.innerHTML = `
    <a class="share-social-btn share-whatsapp" href="https://wa.me/?text=${text}%20${encoded}" target="_blank" style="background:#25D366; color:#fff; padding:10px; border-radius:8px; text-decoration:none; display:flex; align-items:center; gap:5px;"><i class="fa-brands fa-whatsapp"></i> WhatsApp</a>
    <a class="share-social-btn share-facebook" href="https://www.facebook.com/sharer/sharer.php?u=${encoded}" target="_blank" style="background:#1877F2; color:#fff; padding:10px; border-radius:8px; text-decoration:none; display:flex; align-items:center; gap:5px;"><i class="fa-brands fa-facebook"></i> Facebook</a>
    <button class="share-social-btn share-copy" onclick="fbCopyShareUrl()" style="background:var(--nb); color:#000; padding:10px; border:none; border-radius:8px; cursor:pointer;"><i class="fa-solid fa-copy"></i> Copiază</button>
  `;
}

window.fbCopyShareUrl = function () {
  const inp = document.getElementById('share-url-input');
  if (!inp) return;
  inp.select();
  document.execCommand('copy');
  if (typeof showMsgToast === 'function') showMsgToast('Link copiat!', 'success');
  else alert('Link copiat în clipboard!');
};

window.closeShareModal = function() {
  const modal = document.getElementById('share-modal');
  if (modal) {
    modal.classList.remove('open');
    modal.style.display = 'none';
  }
};


window.toggleThemeSection = function () {
  const body = document.getElementById('theme-section-body');
  const chev = document.getElementById('theme-chev');
  if (!body) return;
  const open = body.style.display === 'none';
  body.style.display = open ? 'block' : 'none';
  if (chev) chev.style.transform = open ? 'rotate(180deg)' : '';
};
window.updateThemeName = function (id) {
  const n = document.getElementById('theme-current-name');
  const t = (window.THEMES || []).find(x => x.id === id);
  if (n && t) n.textContent = t.label;
};
