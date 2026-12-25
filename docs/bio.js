/* bio.js — Bio Status personalizat în pagina de profil (editabil, max 140 caractere).
   - se salvează pe contul curent (rgb_user + rgb_users_db + cheie persistentă per utilizator),
     deci se păstrează la reautentificare și intră în backup-ul cloud existent (rgb_user);
   - apare și în profilul public al utilizatorului, acolo unde datele lui sunt disponibile pe dispozitiv;
   - textul este mereu afișat ca text simplu (fără HTML, fără linkuri active). */
(function () {
  'use strict';
  var MAX = 140, editing = false, draft = '';

  function T(s) { try { return (window.I18N && I18N.tr) ? I18N.tr(s) : s; } catch (e) { return s; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clean(s) {
    return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX);
  }
  function key(u) { return 'rgd_bio_' + String((u && u.username) || '').toLowerCase(); }

  function getBio(u) {
    if (!u) return '';
    var b = u.bio;
    if (b == null) { try { b = localStorage.getItem(key(u)); } catch (e) {} }
    return clean(b);
  }

  function saveBio(text) {
    var u = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
    if (!u) return false;
    var bio = clean(text), k = String(u.username || '').toLowerCase();
    u.bio = bio;
    try {
      if (bio) localStorage.setItem(key(u), bio); else localStorage.removeItem(key(u));
      var db = JSON.parse(localStorage.getItem('rgb_users_db') || '{}');
      if (db[k]) { db[k].bio = bio; localStorage.setItem('rgb_users_db', JSON.stringify(db)); }
    } catch (e) {}
    if (typeof saveCurrentUser === 'function') saveCurrentUser(u);
    if (window.cloudSync && typeof cloudSync.push === 'function') { try { cloudSync.push(); } catch (e) {} }
    return true;
  }

  function css() {
    if (document.getElementById('bio-css')) return;
    var s = document.createElement('style'); s.id = 'bio-css';
    s.textContent =
      '.rgb-bio{margin:14px auto 0;max-width:340px;text-align:center;}' +
      '.rgb-bio-card{position:relative;padding:11px 40px 11px 14px;border-radius:14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.12);' +
      'font-family:Rajdhani,sans-serif;font-size:15px;line-height:1.3;color:var(--text,#fff);word-break:break-word;text-align:left;}' +
      '.rgb-bio-card .lbl{display:block;font-family:Syncopate,sans-serif;font-size:7px;letter-spacing:2px;color:var(--nb);opacity:.8;margin-bottom:4px;}' +
      '.rgb-bio-card.empty{color:var(--text2,#aab);opacity:.8;font-style:italic;cursor:pointer;}' +
      '.rgb-bio-edit{position:absolute;top:8px;right:8px;width:28px;height:28px;border-radius:9px;border:1px solid rgba(255,255,255,.18);' +
      'background:rgba(0,0,0,.35);color:var(--nb);font-size:12px;cursor:pointer;}' +
      '.rgb-bio-ed textarea{width:100%;min-height:76px;resize:none;padding:10px 12px;border-radius:12px;border:1px solid var(--nb);background:rgba(0,0,0,.45);' +
      'color:#fff;font-family:Rajdhani,sans-serif;font-size:15px;line-height:1.3;outline:none;box-sizing:border-box;}' +
      '.rgb-bio-row{display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:12px;color:var(--text2,#aab);}' +
      '.rgb-bio-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;}' +
      '.rgb-bio-chips button{padding:5px 10px;border-radius:14px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:var(--text,#fff);font:600 12px Rajdhani,sans-serif;cursor:pointer;text-align:left;}' +
      '.rgb-bio-act{display:flex;gap:8px;margin-top:10px;}' +
      '.rgb-bio-act button{flex:1;padding:10px;border-radius:12px;font:700 11px Syncopate,sans-serif;letter-spacing:1px;cursor:pointer;}' +
      '.rgb-bio-act .ok{border:0;background:var(--nb);color:#000;}' +
      '.rgb-bio-act .no{border:1px solid rgba(255,255,255,.2);background:transparent;color:#fff;}' +
      '.rgb-bio-pub{margin:12px auto 0;max-width:320px;padding:9px 12px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);font:15px/1.3 Rajdhani,sans-serif;color:var(--text,#fff);word-break:break-word;}';
    document.head.appendChild(s);
  }

  var CHIPS = ['Analizez datele înainte de orice decizie.', 'Disciplină și statistici, nu noroc.', 'Folosesc simulatorul doar pentru învățare.', 'Caut tipare în date și probabilități.'];

  function viewHtml(bio) {
    if (!bio) {
      return '<div class="rgb-bio-card empty" data-bio-open="1"><span class="lbl">' + T('BIO STATUS') + '</span>' + esc(T('Adaugă un bio scurt despre stilul tău de pariere.')) +
        '<button class="rgb-bio-edit" data-bio-open="1" aria-label="' + esc(T('Editează bio')) + '"><i class="fa-solid fa-pen"></i></button></div>';
    }
    return '<div class="rgb-bio-card"><span class="lbl">' + T('BIO STATUS') + '</span>' + esc(bio) +
      '<button class="rgb-bio-edit" data-bio-open="1" aria-label="' + esc(T('Editează bio')) + '"><i class="fa-solid fa-pen"></i></button></div>';
  }
  function editHtml(text) {
    return '<div class="rgb-bio-ed"><textarea maxlength="' + MAX + '" placeholder="' + esc(T('Scrie ceva despre tine…')) + '" aria-label="BIO">' + esc(text) + '</textarea>' +
      '<div class="rgb-bio-row"><span>BIO STATUS</span><span class="cnt">' + clean(text).length + ' / ' + MAX + '</span></div>' +
      '<div class="rgb-bio-chips">' + CHIPS.map(function (c) { return '<button type="button" data-bio-chip="' + esc(T(c)) + '">' + esc(T(c)) + '</button>'; }).join('') + '</div>' +
      '<div class="rgb-bio-act"><button class="no" data-bio-cancel="1">' + esc(T('Anulează')) + '</button><button class="ok" data-bio-save="1">' + esc(T('Salvează')) + '</button></div></div>';
  }

  function render(host) {
    var u = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
    host.innerHTML = editing ? editHtml(draft) : viewHtml(getBio(u));
    if (editing) { var ta = host.querySelector('textarea'); if (ta) { try { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) {} } }
  }

  function inject() {
    var page = document.getElementById('page-profile'); if (!page) return;
    var box = page.querySelector('.prof-name-container'); if (!box) return;
    css();
    var host = page.querySelector('#rgb-bio');
    if (!host) { host = document.createElement('div'); host.id = 'rgb-bio'; host.className = 'rgb-bio'; box.appendChild(host); }
    render(host);
  }

  document.addEventListener('click', function (e) {
    var host = e.target.closest && e.target.closest('#rgb-bio'); if (!host) return;
    if (e.target.closest('[data-bio-open]')) {
      var u = getCurrentUser(); draft = getBio(u); editing = true; render(host); return;
    }
    var chip = e.target.closest('[data-bio-chip]');
    if (chip) { var ta = host.querySelector('textarea'); ta.value = clean(chip.getAttribute('data-bio-chip')); ta.dispatchEvent(new Event('input')); return; }
    if (e.target.closest('[data-bio-cancel]')) { editing = false; render(host); return; }
    if (e.target.closest('[data-bio-save]')) {
      var t2 = host.querySelector('textarea');
      if (saveBio(t2 ? t2.value : '')) {
        editing = false; render(host);
        if (typeof showMsgToast === 'function') { try { showMsgToast(T('Bio salvat'), 'success'); } catch (er) {} }
      }
    }
  });
  document.addEventListener('input', function (e) {
    if (!e.target.matches || !e.target.matches('#rgb-bio textarea')) return;
    draft = e.target.value.slice(0, MAX);
    var c = document.querySelector('#rgb-bio .cnt'); if (c) c.textContent = clean(draft).length + ' / ' + MAX;
  });

  /* profilul propriu: reinjectăm după fiecare (re)construire a paginii */
  function hookProfile() {
    if (typeof window.buildProfilePage !== 'function' || window.buildProfilePage._bio) return false;
    var orig = window.buildProfilePage;
    var w = function () { var r = orig.apply(this, arguments); try { inject(); } catch (e) { console.error(e); } return r; };
    w._bio = true; window.buildProfilePage = w; return true;
  }

  /* profilul public al altui utilizator */
  function hookViewer() {
    if (typeof window.viewUserProfile !== 'function' || window.viewUserProfile._bio) return false;
    var orig = window.viewUserProfile;
    var w = function (username) {
      var r = orig.apply(this, arguments);
      try {
        var ov = document.getElementById('pv-overlay'); if (!ov || !username) return r;
        var users = typeof getUsers === 'function' ? getUsers() : {}, t = users[String(username).toLowerCase()];
        var bio = clean(t && t.bio);
        var box = ov.querySelector('.prof-name-container');
        if (bio && box && !ov.querySelector('.rgb-bio-pub')) { css(); var d = document.createElement('div'); d.className = 'rgb-bio-pub'; d.textContent = bio; box.appendChild(d); }
      } catch (e) {}
      return r;
    };
    w._bio = true; window.viewUserProfile = w; return true;
  }

  function init() {
    var tries = 0, iv = setInterval(function () {
      tries++;
      var a = hookProfile(), b = hookViewer();
      if ((window.buildProfilePage && window.buildProfilePage._bio && window.viewUserProfile && window.viewUserProfile._bio) || tries > 60) clearInterval(iv);
      if (a && document.body.classList.contains('page-profile-active')) inject();
    }, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
