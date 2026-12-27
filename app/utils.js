/* ═══════════════════════════════════════════════════════════════
   utils.js — Apex Unified Storage & Common Helpers
   v1.3 Sovereign Arhitecture - Global Core & Leak Shield
═══════════════════════════════════════════════════════════════ */
'use strict';

window.APEX_DEBUG = false; // Set to true to enable console logs
window._apexIntervals = []; // Global registry for page-specific intervals

const STORAGE_KEYS = {
    friends:  'rgb_friends',
    follows:  'rgb_follows',
    reqs:     'rgb_friend_reqs',
    msgs:     'rgb_messages',
    unread:   'rgb_unread',
    user:     'rgb_user',
    users:    'rgb_users_db',
    posts:    'rgb_social_feed',
    bets:     'rgb_bets'
};

// --- DEBUG LOGGER ---
window.log = function(...args) {
    if (window.APEX_DEBUG) {
        console.log(...args);
    }
};

// --- HASH ENGINE (djb2) ---
window.hashStr = function(str) {
    let hash = 5381;
    for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) + hash) ^ str.charCodeAt(i);
        hash = hash >>> 0;
    }
    return hash.toString(16);
};

// --- INTERVAL MANAGER (Leak Shield) ---
window.setApexInterval = function(fn, delay) {
    const id = setInterval(fn, delay);
    window._apexIntervals.push(id);
    return id;
};

window.clearApexIntervals = function() {
    window._apexIntervals.forEach(id => clearInterval(id));
    window._apexIntervals = [];
};

// --- BASIC STORAGE ACCESSORS ---
window.getFriends = function() { try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.friends) || '{}'); } catch { return {}; } };
window.saveFriends = function(data) { localStorage.setItem(STORAGE_KEYS.friends, JSON.stringify(data)); };

window.getFollows = function() { try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.follows) || '{}'); } catch { return {}; } };
window.saveFollows = function(data) { localStorage.setItem(STORAGE_KEYS.follows, JSON.stringify(data)); };

window.getFriendReqs = function() { try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.reqs) || '{}'); } catch { return {}; } };
window.saveFriendReqs = function(data) { localStorage.setItem(STORAGE_KEYS.reqs, JSON.stringify(data)); };

window.getMessages = function() { try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.msgs) || '{}'); } catch { return {}; } };
window.saveMessages = function(data) { localStorage.setItem(STORAGE_KEYS.msgs, JSON.stringify(data)); };

window.getUnread = function() { try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.unread) || '{}'); } catch { return {}; } };
window.saveUnread = function(data) { localStorage.setItem(STORAGE_KEYS.unread, JSON.stringify(data)); };

// --- USER & CONTENT CORE ---
window.getUsers = function() { try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.users) || '{}'); } catch { return {}; } };
window.saveUsers = function(u) { localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(u)); };

window.getPosts = function() { try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.posts) || '[]'); } catch { return []; } };
window.savePosts = function(p) { localStorage.setItem(STORAGE_KEYS.posts, JSON.stringify(p)); };

window.getCurrentUser = function() {
  try {
    const uStr = sessionStorage.getItem(STORAGE_KEYS.user) || localStorage.getItem(STORAGE_KEYS.user);
    if (!uStr || uStr === 'null') return null;
    let u = JSON.parse(uStr);
    if (u && u.username) {
      const pKey = 'rgd_persistent_avatar_' + u.username.toLowerCase();
      const saved = localStorage.getItem(pKey);
      if (saved && (!u.avatar || u.avatar === '👤' || u.avatar === 'default')) {
        u.avatar = saved;
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(u));
        sessionStorage.setItem(STORAGE_KEYS.user, JSON.stringify(u));
      }
    }
    return u;
  } catch { return null; }
};

window.saveCurrentUser = function(u) {
  if (!u) return;
  if (u.avatar && u.avatar !== '👤' && u.avatar !== 'default' && u.username) {
    localStorage.setItem('rgd_persistent_avatar_' + (u.username||'').toLowerCase(), u.avatar);
  }
  sessionStorage.setItem(STORAGE_KEYS.user, JSON.stringify(u));
  localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(u));
};

// --- LOGGED USER HELPERS ---
window.getMyFriends = function() {
    const user = window.getCurrentUser();
    if (!user) return [];
    return window.getFriends()[(user.username||'').toLowerCase()] || [];
};

window.getMyFollows = function() {
    const user = window.getCurrentUser();
    if (!user) return [];
    return window.getFollows()[(user.username||'').toLowerCase()] || [];
};

// --- PERFORMANCE: pauză animații + intervale când aplicația nu e vizibilă ---
document.addEventListener('visibilitychange', function() {
  if (document.body) document.body.classList.toggle('app-hidden', document.hidden);
});

/* ═══ HELPERI DE SIGURANȚĂ (v48) — folosiți de social / mesaje / profil ═══ */
/* username curat: doar litere, cifre și _ . - (același set ca la înregistrare) */
window.rgSafeUser = function (s) { return String(s == null ? '' : s).replace(/[^A-Za-z0-9_.\-]/g, '').slice(0, 32); };
/* escape pentru text și atribute HTML */
window.rgEsc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); };
/* avatar valid: imagine data:/https sau emoji scurt; orice altceva → null */
window.rgAvatarKind = function (av) {
  if (typeof av !== 'string' || !av || av === 'default' || av === '👤') return null;
  if (/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(av) && av.length < 400000) return 'img';
  if (/^https:\/\/[^\s"'<>`]+$/.test(av) && av.length < 600) return 'img';
  if (av.length <= 8 && !/[<>&"'`]/.test(av)) return 'emoji';
  return null;
};


/* ═══ Validare conturi (oglindă a AuthValidator.kt) ═══ */
window.rgNormEmail = function (v) { return String(v || '').replace(/[\s\u200B\u200C\u200D\uFEFF\u00A0]/g, '').toLowerCase().replace(/[.,;]+$/, ''); };
(function () {
  var RE = /^(?!\.)(?!.*\.\.)[a-z0-9!#$%&'*+/=?^_`{|}~.-]{1,64}(?<!\.)@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
  var DOMAINS = ['gmail.com', 'yahoo.com', 'yahoo.ro', 'outlook.com', 'hotmail.com', 'live.com', 'icloud.com', 'protonmail.com', 'proton.me', 'mail.com', 'yandex.com', 'gmx.com', 'aol.com', 'me.com', 'outlook.ro', 'hotmail.ro', 'rdslink.ro', 'clicknet.ro', 'email.ro'];
  var TLD = { con: 'com', cmo: 'com', ocm: 'com', vom: 'com', xom: 'com', comm: 'com', co: 'com', cm: 'com', om: 'com', coom: 'com', rp: 'ro', rro: 'ro', roo: 'ro' };
  function dist(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = []; d[i][0] = i; }
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  window.rgEmailSuggest = function (raw) {
    var e = rgNormEmail(raw), at = e.lastIndexOf('@');
    if (at < 1 || at === e.length - 1) return null;
    var local = e.slice(0, at), dom = e.slice(at + 1);
    if (DOMAINS.indexOf(dom) >= 0) return null;
    var dot = dom.lastIndexOf('.');
    if (dot > 0) { var fx = TLD[dom.slice(dot + 1)]; if (fx && DOMAINS.indexOf(dom.slice(0, dot) + '.' + fx) >= 0) return local + '@' + dom.slice(0, dot) + '.' + fx; }
    var best = null, bd = 99;
    DOMAINS.forEach(function (d) { var x = dist(dom, d), lim = d.length <= 9 ? 1 : 2; if (x >= 1 && x <= lim && x < bd) { best = d; bd = x; } });
    if (!best && dot > 0) { var base = dom.slice(0, dot); if (['gmail', 'yahoo', 'outlook', 'hotmail', 'icloud'].indexOf(base) >= 0) { DOMAINS.some(function (d) { if (d.split('.')[0] === base && d !== dom) { best = d; return true; } }); } }
    return best ? local + '@' + best : null;
  };
  window.rgEmailCheck = function (v) {
    if (!String(v || '').trim()) return 'Emailul este obligatoriu.';
    var e = rgNormEmail(v);
    if (e.length > 254) return 'Adresa de email este prea lungă.';
    if (e.indexOf('@') < 0) return 'Adresa trebuie să conțină @ (ex: nume@gmail.com).';
    if (e.split('@').length > 2) return 'Adresa conține mai multe @.';
    if (!RE.test(e)) { var d = e.split('@')[1] || ''; return !d ? 'Lipsește domeniul (ex: gmail.com).' : d.indexOf('.') < 0 ? 'Domeniul pare incomplet (ex: ' + d + '.com).' : 'Adresă de email invalidă.'; }
    return null;
  };
  /* căsuțe de unică folosință: cele mai multe se deschid fără parolă, deci oricine ar putea cere acolo o parolă nouă pentru cont */
  var TEMPORARE = ['10minutemail.com', '10minutemail.net', '1secmail.com', '1secmail.net', '1secmail.org', 'burnermail.io', 'discard.email',
    'dispostable.com', 'dropmail.me', 'emailondeck.com', 'fakeinbox.com', 'getnada.com', 'grr.la', 'guerrillamail.com',
    'guerrillamail.net', 'guerrillamail.org', 'inboxkitten.com', 'mailcatch.com', 'maildrop.cc', 'mailinator.com',
    'mailnesia.com', 'minuteinbox.com', 'mintemail.com', 'moakt.com', 'mohmal.com', 'mytemp.email', 'nada.email',
    'sharklasers.com', 'spam4.me', 'spamgourmet.com', 'temp-mail.io', 'temp-mail.org', 'tempail.com', 'tempinbox.com',
    'tempmail.com', 'tempmailo.com', 'throwawaymail.com', 'trashmail.com', 'trashmail.de', 'yopmail.com', 'yopmail.fr', 'yopmail.net'];
  /* adresa unui cont nou sau o adresă nouă pentru cont: validă și permanentă */
  window.rgEmailNew = function (v) {
    var gresit = rgEmailCheck(v), d = '.' + rgNormEmail(v).split('@')[1]; if (gresit) return gresit;
    return TEMPORARE.some(function (t) { return d.slice(-t.length - 1) === '.' + t; }) ? 'Folosește o adresă permanentă: pe ea îți recuperezi contul dacă uiți parola.' : null;
  };
  var COMUNE = ['123456', '1234567', '12345678', '123456789', '000000', '111111', 'password', 'parola', 'parola1',
    'qwerty', 'qwerty123', 'abc123', 'iloveyou', 'football', 'fotbal', 'rgdbet'];
  window.rgPassCheck = function (v) {
    v = String(v || '');
    if (!v.trim()) return 'Parola este obligatorie.';
    if (v.length < 6) return 'Parola trebuie să aibă minim 6 caractere.';
    if (v.length > 128) return 'Parola este prea lungă (maxim 128).';
    if (v.trim().length !== v.length) return 'Parola nu poate începe sau se termina cu spațiu.';
    if (COMUNE.indexOf(v.toLowerCase()) >= 0) return 'Parola este prea ușor de ghicit. Alege alta.';
    return null;
  };
  window.rgNameCheck = function (v) {
    var n = String(v || '').trim();
    if (!n) return 'Numele de utilizator este obligatoriu.';
    if (n.length < 3) return 'Numele trebuie să aibă minim 3 caractere.';
    if (n.length > 24) return 'Numele poate avea cel mult 24 de caractere.';
    if (/\s/.test(n)) return 'Fără spații în nume (folosește _ sau .).';
    if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{2,23}$/.test(n)) return 'Folosește doar litere, cifre și _ . - (să înceapă cu literă sau cifră).';
    if (['admin', 'administrator', 'support', 'rgdbet', 'moderator', 'root', 'system', 'null', 'undefined'].indexOf(n.toLowerCase()) >= 0) return 'Acest nume este rezervat.';
    return null;
  };
})();

/* ═══ Calcule comune: telefonul și site-ul trebuie să arate aceleași statistici ═══ */
/* Rezultatul real al unui bilet și „Retrage profitul”, folosite de aplicație și de site.
   La cashout contează suma încasată față de miză. */
(function () {
  'use strict';
  window.rgPnl = function (b) { return b.status === 'win' ? b.stake * b.odds - b.stake : b.status === 'loss' ? -b.stake : b.status === 'cashout' ? b.cashoutAmount - b.stake : 0; };
  window.rgCastig = function (b) { return b.status === 'win' || (b.status === 'cashout' && +b.cashoutAmount > +b.stake); };
  window.rgPierdut = function (b) { return b.status === 'loss' || (b.status === 'cashout' && +b.cashoutAmount < +b.stake); };
  /* scoase = biletele decise la retragere; suma = cât se scade din total; start = de unde pornește graficul.
     Pentru o retragere făcută de o versiune veche rămâne regula veche: se scade offset-ul portofoliului. */
  window.rgRetragere = function (p, bilete) {
    var offset = (p && parseFloat(p.offset)) || 0;
    if (!p || !p.retrase || p.retraseLa !== p.offset) return { scoase: new Set(), start: -offset, suma: offset };
    var scoase = new Set(p.retrase);
    return { scoase: scoase, start: 0, suma: bilete.reduce(function (s, b) { return scoase.has(b.id) ? s + window.rgPnl(b) : s; }, 0) };
  };
})();
(function () {
  'use strict';
  /* zilele sunt cele locale, nu UTC */
  window.rgZiuaLocala = function (d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  /* luna în care biletul a fost adăugat (id-ul lui e momentul adăugării); pentru alte id-uri rămâne data de pe bilet */
  window.rgLunaAdaugarii = function (b) { var t = Number(b && b.id); return t > 1e12 ? rgZiuaLocala(new Date(t)).slice(0, 7) : String((b && b.date) || '').slice(0, 7); };
})();
