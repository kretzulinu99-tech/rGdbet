/* ═══ account-verify.js — statusul verificării contului (Setări cont) + verificare din aplicație ═══
   Se bazează pe interfața nativă Android (getAccountStatus / sendAccountVerification / refreshAccountStatus).
   În browser (fără aplicație) contul este local și nu are email de verificat. */
(function () {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mask(e) { return String(e || '').replace(/^(.{1,2})[^@]*(@.*)$/, '$1***$2'); }
  var A = function () { return window.Android || window.rgWebAccount; };   // pe web: contul Firebase (web/shell.js)
  var ST = { state: 'local', email: '', cooldown: 0, note: '', ok: true };

  function read() {
    try {
      if (A() && typeof A().getAccountStatus === 'function') { var j = JSON.parse(A().getAccountStatus()); ST.state = j.state; ST.email = j.email || ''; ST.cooldown = j.cooldown | 0; }
      else { ST.state = 'local'; }
    } catch (e) { ST.state = 'local'; }
    return ST;
  }
  var META = {
    verified:   { c: '#2dffa6', ic: 'fa-circle-check',        t: 'Cont verificat ✓',        s: function () { return ST.email ? 'Email confirmat: ' + mask(ST.email) : 'Identitate confirmată'; } },
    self:       { c: '#ffcc00', ic: 'fa-triangle-exclamation', t: 'Cont neverificat',        s: function () { return 'Adresa ' + mask(ST.email) + ' nu a fost confirmată prin email — apasă pentru a o verifica'; } },
    unverified: { c: '#ff3366', ic: 'fa-circle-xmark',         t: 'Cont neverificat',        s: function () { return 'Confirmă adresa ' + mask(ST.email) + ' — apasă pentru a verifica'; } },
    local:      { c: '#36e6f2', ic: 'fa-user-shield',          t: 'Cont local',              s: function () { return 'Fără email de verificat pe acest dispozitiv'; } },
    none:       { c: '#8aa',    ic: 'fa-user-slash',           t: 'Neautentificat',          s: function () { return ''; } }
  };

  /* rândul din „Setări cont”; folosit de social.js la construirea paginii */
  window.rgVerifyRowHtml = function (keep) {
    if (!keep) read(); var m = META[ST.state] || META.none;
    return '<div class="prof-row" id="rg-verify-row" data-st="' + ST.state + '" onclick="rgVerifyOpen()"><div style="display:flex; align-items:center; gap:12px;">' +
      '<i class="fa-solid ' + m.ic + '" style="color:' + m.c + ';"></i><span style="line-height:1.25;"><b style="color:' + m.c + ';">' + esc(m.t) + '</b>' +
      '<br><small style="opacity:.65;font-size:11px;">' + esc(m.s()) + '</small></span></div><i class="fa-solid fa-chevron-right"></i></div>';
  };
  function paintRow() {
    var row = document.getElementById('rg-verify-row'); if (!row) return;
    var tmp = document.createElement('div'); tmp.innerHTML = window.rgVerifyRowHtml(true);
    var n = tmp.firstChild, i1 = row.querySelector('div'), i2 = n.querySelector('div'); row.setAttribute('data-st', ST.state); if (i1 && i2) i1.innerHTML = i2.innerHTML;
  }

  var tm = null;
  function dialog() {
    var d = document.getElementById('rg-verify-modal');
    if (!d) {
      d = document.createElement('div'); d.id = 'rg-verify-modal';
      d.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(2,5,12,.82);display:flex;align-items:center;justify-content:center;padding:22px;backdrop-filter:blur(6px);';
      d.addEventListener('click', function (e) { if (e.target === d) close(); });
      document.body.appendChild(d);
    }
    return d;
  }
  function close() { var d = document.getElementById('rg-verify-modal'); if (d) d.remove(); if (tm) { clearInterval(tm); tm = null; } }
  function btn(id, label, c, solid) {
    return '<button id="' + id + '" style="width:100%;margin-top:10px;padding:13px;border-radius:12px;font:700 14px Rajdhani,sans-serif;letter-spacing:.5px;cursor:pointer;' +
      (solid ? 'background:' + c + ';color:#02050a;border:0;' : 'background:transparent;color:' + c + ';border:1px solid ' + c + ';') + '">' + label + '</button>';
  }
  function render() {
    var d = dialog(), m = META[ST.state] || META.none, h;
    h = '<div style="width:100%;max-width:380px;background:#0a0e1a;border:1px solid ' + m.c + '55;border-radius:18px;padding:22px;box-shadow:0 0 30px ' + m.c + '33;color:#fff;font-family:Rajdhani,sans-serif;text-align:center;">' +
      '<i class="fa-solid ' + m.ic + '" style="font-size:38px;color:' + m.c + ';"></i>' +
      '<div style="font:700 14px Syncopate,sans-serif;letter-spacing:1px;margin:12px 0 6px;color:' + m.c + ';">' + esc(m.t.toUpperCase()) + '</div>';
    if (ST.state === 'verified') {
      h += '<div style="opacity:.8;font-size:14px;">' + (ST.email ? 'Adresa <b>' + esc(ST.email) + '</b> este confirmată.' : 'Contul tău este verificat.') + '</div>' + btn('rgv-close', 'Închide', m.c, true);
    } else if (ST.state === 'self' || ST.state === 'unverified') {
      h += '<div style="opacity:.85;font-size:14px;line-height:1.35;">Adresa <b>' + esc(ST.email) + '</b> nu a fost confirmată prin email.' +
        (ST.state === 'self' ? ' Ai declarat tu că este a ta.' : '') + '<br>Îți trimitem un link; apasă-l din emailul primit (verifică și Spam / Promoții), apoi revino aici.</div>' +
        '<div id="rgv-msg" style="min-height:18px;margin-top:10px;font-size:13px;"></div>' +
        btn('rgv-send', 'Trimite emailul de verificare', m.c, true) + btn('rgv-check', 'Am apăsat linkul — verifică', '#36e6f2', false) + btn('rgv-close', 'Mai târziu', '#8aa', false);
    } else {
      h += '<div style="opacity:.8;font-size:14px;">' + (ST.state === 'local' ? 'Acest cont este local și nu folosește email de verificare. Verificarea este disponibilă pentru conturile create în aplicația Android.' : 'Autentifică-te pentru a vedea starea contului.') + '</div>' + btn('rgv-close', 'Închide', m.c, true);
    }
    d.innerHTML = h + '</div>';
    var $ = function (id) { return document.getElementById(id); };
    if ($('rgv-close')) $('rgv-close').onclick = close;
    if ($('rgv-send')) $('rgv-send').onclick = function () { setMsg('Se trimite…', '#8aa'); try { A().sendAccountVerification(); } catch (e) { setMsg('Funcția nu este disponibilă.', '#ff6b81'); } };
    if ($('rgv-check')) $('rgv-check').onclick = function () { setMsg('Se verifică…', '#8aa'); try { A().refreshAccountStatus(); } catch (e) {} };
    cooldownTick();
  }
  function setMsg(t, c) { var m = document.getElementById('rgv-msg'); if (m) { m.textContent = t; m.style.color = c || '#fff'; } }
  function cooldownTick() {
    if (tm) { clearInterval(tm); tm = null; }
    var b = document.getElementById('rgv-send'); if (!b) return;
    var left = ST.cooldown | 0;
    if (left <= 0) { b.disabled = false; b.style.opacity = 1; b.textContent = 'Trimite emailul de verificare'; return; }
    var end = Date.now() + left * 1000;
    var tick = function () {
      var s = Math.ceil((end - Date.now()) / 1000), bb = document.getElementById('rgv-send');
      if (!bb) { clearInterval(tm); tm = null; return; }
      if (s <= 0) { clearInterval(tm); tm = null; bb.disabled = false; bb.style.opacity = 1; bb.textContent = 'Trimite emailul de verificare'; }
      else { bb.disabled = true; bb.style.opacity = .5; bb.textContent = 'Retrimite în ' + s + 's'; }
    };
    tick(); tm = setInterval(tick, 500);
  }
  window.rgVerifyOpen = function () {
    read(); render();
    /* la deschidere reîmprospătăm din Firebase, ca statusul să fie corect și după ce linkul a fost apăsat în afara aplicației */
    try { if (A() && A().refreshAccountStatus && (ST.state === 'self' || ST.state === 'unverified')) A().refreshAccountStatus(); } catch (e) {}
  };
  /* apelată de aplicația nativă după trimitere / reîmprospătare */
  window.rgAccountUpdate = function (json) {
    var j; try { j = JSON.parse(json); } catch (e) { return; }
    ST.state = j.state; ST.email = j.email || ''; ST.cooldown = j.cooldown | 0; ST.note = j.note || ''; ST.ok = j.ok !== false;
    paintRow();
    var open = document.getElementById('rg-verify-modal');
    if (!open) return;
    if (ST.state === 'verified') { render(); if (typeof toast === 'function') try { toast('Cont verificat ✓', 'success'); } catch (e) {} return; }
    render(); if (ST.note) setMsg(ST.note, ST.ok ? '#2dffa6' : '#ff6b81');
  };
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { paintRow(); } });
})();
