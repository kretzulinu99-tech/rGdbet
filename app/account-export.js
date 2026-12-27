/* ═══ account-export.js — „Export Date Cont”: toate datele contului de pe acest dispozitiv, într-un fișier JSON ═══
   Nu include parole, hash-uri, sesiuni sau tokeni. În aplicația Android fișierul se salvează în Descărcări;
   în browser se descarcă direct. */
(function () {
  'use strict';
  /* chei care nu se exportă niciodată (secrete sau date ale altor conturi) */
  var SKIP = /^(rgb_users_db|rgd_users|rgb_user|rgd_user|rgd_session|rgb_session|rg_id_|rgb_social_feed)/;
  var SECRET = /pass|hash|token|secret|session/i;
  var BIG = 200000;           /* valorile foarte mari (ex. imagini avatar base64) se înlocuiesc cu o mențiune */

  function parse(v) { try { return JSON.parse(v); } catch (e) { return v; } }
  function clean(o) {
    if (Array.isArray(o)) return o.map(clean);
    if (o && typeof o === 'object') { var r = {}; Object.keys(o).forEach(function (k) { if (!SECRET.test(k)) r[k] = clean(o[k]); }); return r; }
    return o;
  }
  function me() {
    try { var s = (typeof authGetSession === 'function' && authGetSession()) || JSON.parse(localStorage.getItem('rgb_user') || 'null') || JSON.parse(sessionStorage.getItem('rgb_user') || 'null'); return s; } catch (e) { return null; }
  }

  window.rgBuildExport = function () {
    var u = me() || {};
    var data = {}, omitted = [];
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i); if (!k || SKIP.test(k)) continue;
      if (!/^(rgb_|rgd_|rg_|bets_)/.test(k) || SECRET.test(k)) continue;
      var raw = localStorage.getItem(k);
      if (raw == null) continue;
      if (raw.length > BIG || /^data:image/.test(raw)) { omitted.push(k + ' (imagine/valoare mare)'); continue; }
      data[k] = clean(parse(raw));
    }
    var bets = Array.isArray(data.rgb_bets) ? data.rgb_bets : [];
    var out = {
      aplicatie: 'rGdbet', versiune_export: 1, exportat_la: new Date().toISOString(),
      cont: { utilizator: u.username || null, email: u.email || null, furnizor: u.provider || (u.passwordHash === 'firebase_auth' ? 'password' : 'local') },
      rezumat: { bilete: bets.length, xp: parseInt(localStorage.getItem('rgb_xp'), 10) || 0 },
      date: data
    };
    if (omitted.length) out.omise = omitted;
    return out;
  };

  /* apelată de aplicația nativă după ce utilizatorul a ales locația (sau a renunțat) */
  window.rgExportResult = function (json) {
    var r; try { r = JSON.parse(json); } catch (e) { return; }
    var m = r.ok ? 'Export salvat: ' + r.where : r.cancelled ? 'Export anulat — nu s-a salvat nimic.' : 'Exportul nu a putut fi salvat: ' + (r.error || 'eroare');
    try { if (typeof showMsgToast === 'function') showMsgToast(m, r.ok ? 'success' : r.cancelled ? 'info' : 'error'); else alert(m); } catch (e) { alert(m); }
  };

  window.exportAccountData = function () {
    var say = function (m, t) { try { if (typeof showMsgToast === 'function') showMsgToast(m, t || 'info'); else alert(m); } catch (e) { alert(m); } };
    var u = me();
    if (!u || !u.username) { say('Autentifică-te pentru a exporta datele contului.', 'error'); return; }
    var json, name;
    try {
      json = JSON.stringify(rgBuildExport(), null, 2);
      name = 'rGdbet_' + String(u.username).replace(/[^A-Za-z0-9_.-]/g, '_') + '_' + new Date().toISOString().slice(0, 10) + '.json';
    } catch (e) { say('Exportul a eșuat: ' + e.message, 'error'); return; }
    if (window.Android && typeof Android.saveExportFile === 'function') {
      var r; try { r = JSON.parse(Android.saveExportFile(name, json)); } catch (e) { r = { ok: false, error: String(e) }; }
      /* se deschide selectorul de fișiere; rezultatul vine în rgExportResult */
      if (!r.pending) say('Exportul nu a putut fi salvat: ' + (r.error || 'eroare'), 'error');
      return;
    }
    try {
      var a = document.createElement('a'), url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      say('Export descărcat: ' + name, 'success');
    } catch (e) { say('Exportul a eșuat: ' + e.message, 'error'); }
  };
})();
