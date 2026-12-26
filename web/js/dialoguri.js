/* dialoguri.js — întrebările și confirmările apar în pagină, nu în ferestrele browserului.
   Funcțiile aplicației rămân neschimbate: își primesc răspunsul prin prompt/confirm, ca pe telefon, dar întrebarea o pune acest dialog. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, deschis = null;
  function E(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }

  /* o = { titlu, text, campuri: [{ nume, eticheta, tip, valoare, sufix }], da, pericol, verifica(valori) → mesaj } → Promise cu valorile, sau null la renunțare */
  window.rgDialog = function (o) {
    if (deschis) deschis(null);
    return new Promise(function (r) {
      var d = E('dialog', 'rg-dlg'), f = E('form'), h = E('h2', '', o.titlu), er = E('p', 'eroare'), jos = E('div', 'jos'), nu = E('button', 'cts-btn cts-btn-cancel', o.nu || 'Anulează'), da = E('button', 'cts-btn cts-btn-confirm' + (o.pericol ? ' pericol' : ''), o.da), inp = {};
      f.method = 'dialog'; f.noValidate = true; h.id = 'rg-dlg-t'; d.setAttribute('aria-labelledby', h.id); nu.type = 'button'; er.hidden = true; er.setAttribute('role', 'alert'); f.appendChild(h);
      if (o.text) String(o.text).split(/\n+/).forEach(function (p) { f.appendChild(E('p', 'text', p)); });
      (o.campuri || []).forEach(function (c) {
        var l = E('label', 'camp'), w = E('span', 'cu-sufix'), i = inp[c.nume] = E('input'); l.appendChild(E('span', 'et', c.eticheta)); i.type = c.tip || 'text'; i.value = c.valoare || ''; i.autocomplete = 'off';
        if (c.tip === 'number') { i.step = 'any'; i.min = 0; i.inputMode = 'decimal'; } else i.maxLength = 40;
        w.appendChild(i); if (c.sufix) { var s = E('i', '', c.sufix); s.setAttribute('data-no-i18n', ''); w.appendChild(s); } l.appendChild(w); f.appendChild(l);
      });
      jos.append(nu, da); f.append(er, jos); d.appendChild(f); document.body.appendChild(d);
      var gata = function (v) { if (!deschis) return; deschis = null; d.classList.add('pleaca'); setTimeout(function () { if (d.open) d.close(); d.remove(); }, 140); r(v); };
      deschis = gata;
      nu.onclick = function () { gata(null); }; d.addEventListener('cancel', function (e) { e.preventDefault(); gata(null); });
      d.addEventListener('pointerdown', function (e) { if (e.target === d) gata(null); });
      f.addEventListener('submit', function (e) {
        e.preventDefault(); var v = {}; Object.keys(inp).forEach(function (k) { v[k] = inp[k].value.trim(); });
        var m = o.verifica ? o.verifica(v) : ''; if (m) { er.textContent = m; er.hidden = false; var p = Object.keys(inp)[0]; if (p) inp[p].focus(); return; }
        gata(v);
      });
      d.showModal(); var p = Object.keys(inp)[0]; if (p) inp[p].select(); else (o.pericol ? nu : da).focus();
    });
  };

  /* f rulează cu prompt sau confirm înlocuite de răspunsul deja primit */
  function cu(nume, val, f) { var v = window[nume]; window[nume] = function () { return typeof val === 'function' ? val.apply(null, arguments) : val; }; try { return f(); } finally { window[nume] = v; } }

  var incaseaza = window.cashoutBet, retrage = window.globalCashoutReset, portofoliu = window.createNewPortfolio;
  window.cashoutBet = function (id) {
    var b = bets.find(function (x) { return x.id === id; }), c = getCurrency(); if (!b) return;
    rgDialog({ titlu: 'Cât ai încasat?', text: rgF('Miză {}, câștig posibil {}', rgN(b.stake) + ' ' + c, rgN(b.stake * b.odds, 2) + ' ' + c), da: 'Închide biletul',
      campuri: [{ nume: 'suma', eticheta: 'Suma încasată', tip: 'number', sufix: c }], verifica: function (v) { var s = parseFloat(v.suma); return !(s > 0) ? 'Scrie o sumă mai mare decât zero.' : s > Math.round(b.stake * b.odds * 100) / 100 ? 'Suma nu poate depăși câștigul posibil.' : ''; }
    }).then(function (v) { if (v) cu('prompt', v.suma, function () { incaseaza(id); }); });
  };
  window.globalCashoutReset = function () {
    rgDialog({ titlu: 'Retragi profitul?', text: 'Profitul afișat pornește din nou de la zero, iar banca de start devine 0. Biletele rămân în istoric.', da: 'Retrage' })
      .then(function (v) { if (v) cu('alert', undefined, retrage); });
  };
  window.createNewPortfolio = function () {
    $('portfolioSelect').value = currentPortfolioId;
    rgDialog({ titlu: 'Portofoliu nou', da: 'Creează', campuri: [{ nume: 'nume', eticheta: 'Numele portofoliului' }, { nume: 'banca', eticheta: 'Banca de start', tip: 'number', valoare: '1000', sufix: getCurrency() }],
      verifica: function (v) {
        var n = v.nume.toLowerCase(); if (!n) return 'Dă-i un nume portofoliului.';
        if (portfolios.some(function (x) { return String(x.name).trim().toLowerCase() === n; })) return 'Ai deja un portofoliu cu acest nume.';
        return parseFloat(v.banca) < 0 ? 'Scrie o sumă mai mare decât zero.' : '';
      }
    }).then(function (v) { if (!v) return; var r = [v.nume, v.banca || '1000']; cu('prompt', function () { return r.shift(); }, portofoliu); });
  };
  /* ștergerea unui bilet sau a unei postări: prima propoziție e întrebarea, restul spune ce urmează */
  window.rgAskConfirm = function (m) {
    var i = m.indexOf('?'), ro = document.documentElement.lang === 'ro';
    return rgDialog({ titlu: i > 0 ? m.slice(0, i + 1) : m, text: i > 0 ? m.slice(i + 1).trim() : '', da: ro ? 'Șterge' : 'Delete', pericol: true }).then(function (v) { return !!v; });
  };
  /* funcțiile care întreabă prin confirm(): aflăm întrebarea, o punem aici, apoi le chemăm din nou cu răspunsul „da” */
  function confirmat(nume, titlu, da) {
    var o = window[nume]; if (typeof o !== 'function' || o._dlg) return;
    var w = function () {
      var t = this, a = arguments, m = ''; cu('confirm', function (x) { m = String(x); return false; }, function () { return o.apply(t, a); });
      if (m) rgDialog({ titlu: titlu, text: m, da: da, pericol: true }).then(function (v) { if (v) cu('confirm', true, function () { o.apply(t, a); }); });
    };
    w._dlg = true; window[nume] = w;
  }
  window.addEventListener('load', function () { setTimeout(function () { confirmat('authConfirmDeleteAccount', 'Șterge contul', 'Șterge contul'); }, 1800); });

  /* mesajele de eroare ale formularelor apar jos pe ecran și duc cursorul în câmpul cu problema */
  var vechi = window.alert;
  window.alert = function (m) {
    if (typeof showMsgToast !== 'function') return vechi.call(window, m); m = String(m); showMsgToast(m, 'error');
    var c = m === t('err_stake') ? 'stake' : m === t('err_odds') ? 'event-odds' : m === t('err_event') ? 'event-name' : ''; if (c) $(c).focus();
  };
  /* confirmarea biletului: sumele în moneda contului, scrise ca în restul paginii */
  var cere = window.requestPlaceTicket;
  window.requestPlaceTicket = function () {
    cere.apply(this, arguments); var c = ' ' + getCurrency(); if ($('confirm-ticket-modal').style.display !== 'flex') return;
    $('ctsOdds').textContent = rgN(parseFloat($('ctsOdds').textContent), 2); ['ctsStake', 'ctsPayout'].forEach(function (i) { $(i).textContent = rgN(parseFloat($(i).textContent), 2) + c; });
  };
})();
