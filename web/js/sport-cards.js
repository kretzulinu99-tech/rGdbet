/* sport-cards.js — biletul: rândurile de pe prima pagină și cardul cu cotor din pagina Bilete.
   Butoanele cheamă funcțiile aplicației (changeStatus, cashoutBet, makeStatusPending, deleteBet, openShareModal), deci regulile, XP-ul și sincronizarea nu se schimbă. */
(function () {
  'use strict';
  var E = function (tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  var ST = { pending: ['În așteptare', 'p'], win: ['Câștigat', 'w'], loss: ['Pierdut', 'l'], cashout: ['Retras', 'g'] };
  var IC = { football: 'fa-futbol', tennis: 'fa-table-tennis-paddle-ball', basketball: 'fa-basketball', other: 'fa-gamepad' };
  function data(b) { if (!b.date) return ''; var d = new Date(b.date), azi = new Date(); if (isNaN(d)) return ''; return d.toLocaleDateString(I18N.locale(), d.getFullYear() === azi.getFullYear() ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' }); }
  function tip(b) { var n = b.events && b.events.length || 1; return n > 1 ? rgF('bilet combinat, {} selecții', n) : 'bilet simplu'; }
  function nume(b) { return b.events && b.events.length ? b.events.map(function (e) { return e.name; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join(', ') : b.name || t('ticket'); }
  function buton(cls, ic, txt, f, doarSemn) { var b = E('button', cls); b.type = 'button'; b.innerHTML = '<i class="fa-solid ' + ic + '" aria-hidden="true"></i>'; if (doarSemn) { b.title = txt; b.setAttribute('aria-label', txt); } else { b.appendChild(E('span', '', txt)); b.title = txt; } b.onclick = function (e) { e.stopPropagation(); f(); }; return b; }
  function decide(b, scurt) {
    var d = E('div', 'decide');
    d.append(buton('dec dec-w', 'fa-check', 'Câștigat', function () { changeStatus(b.id, 'win'); }), buton('dec dec-l', 'fa-xmark', 'Pierdut', function () { changeStatus(b.id, 'loss'); }), buton('dec dec-g', 'fa-hand-holding-dollar', 'Cashout', function () { cashoutBet(b.id); }, scurt));
    return d;
  }

  /* ── prima pagină: cele mai recente bilete nedecise, cu decizia la un clic ── */
  window.rgAsteptare = function () {
    var L = document.getElementById('lista-asteptare'); if (!L) return;
    var p = getCurrentBets().filter(function (b) { return b.status === 'pending'; }).sort(function (a, b) { return b.id - a.id; });
    L.innerHTML = '';
    if (!p.length) {
      var g = E('div', 'gol'), nou = !getCurrentBets().length;
      g.append(E('p', '', nou ? 'Primul tău bilet pornește graficul și statisticile.' : 'Nu ai bilete în așteptare.'), buton('main-btn', 'fa-plus', 'Adaugă un bilet', function () { navigateTo('addbet', null); })); L.appendChild(g); return;
    }
    p.slice(0, 4).forEach(function (b) {
      var r = E('div', 'rg-rand'), m = E('i', 'fa-solid ' + (IC[b.sport] || IC.football) + ' sport'), n = E('div', 'despre'), h = E('b', 'meci', nume(b)), dt = data(b);
      m.setAttribute('aria-hidden', 'true'); h.title = h.textContent; n.append(h, E('span', '', tip(b))); if (dt) n.lastChild.after(E('span', 'cand', dt));
      var c = E('span', 'cota', rgN(b.odds, 2)), s = E('span', 'miza', rgN(b.stake) + ' ' + getCurrency()); r.append(m, n, c, s, decide(b, true)); L.appendChild(r);
    });
    if (p.length > 4) { var x = E('p', 'rest', rgF('și încă {} în așteptare', p.length - 4)); L.appendChild(x); }
  };

  /* ── pagina Bilete: bilet cu cotor perforat; starea se vede în margine, în text și în cifra câștigului ── */
  window.rgTicketCard = function (b, citit) {
    var s = ST[b.status] || ST.pending, cur = getCurrency(), c = E('article', 'rg-bilet st-' + s[1]), k = E('div', 'corp'), z = E('div', 'cotor'); c.dataset.id = b.id;
    var h = E('header'); h.append(E('span', 'stare', s[0]), E('span', 'tip', tip(b)), E('time', '', data(b)));
    var nv = Math.min(5, parseInt(b.confidence) || 0); if (nv) { var st = E('span', 'stele'); st.setAttribute('role', 'img'); st.title = rgF('Încredere: {} din 5', nv); st.setAttribute('aria-label', st.title); for (var i = 0; i < 5; i++) st.appendChild(E('i', 'fa-solid fa-star' + (i < nv ? ' on' : ''))); h.appendChild(st); }
    var ev = b.events && b.events.length ? b.events : [{ name: b.name || t('ticket'), odds: b.odds }], U = E('ul', 'meciuri'), ant = '';
    ev.forEach(function (e) {
      var li = E('li'), st2 = E('div', 'despre'); if (e.name !== ant) { st2.appendChild(E('b', 'meci', e.name)); var loc = [e.league, e.time].filter(Boolean).join(', '); if (loc) st2.appendChild(E('span', 'meci', loc)); } else li.className = 'acelasi'; ant = e.name;
      li.append(st2, E('span', 'prono meci', e.market || 'Pronostic'), E('span', 'cota', rgN(e.odds, 2))); if (!e.market) li.children[1].classList.remove('meci'); U.appendChild(li);
    });
    var a = E('div', 'fapte');
    if (b.status === 'pending') a.appendChild(decide(b)); else a.appendChild(buton('fapta undo-btn', 'fa-rotate-left', 'Readu în așteptare', function () { makeStatusPending(b.id); }));
    var d = E('div', 'unelte'); if (b.photo) d.appendChild(buton('fapta', 'fa-image', 'Poza biletului', function () { viewFullImage(b.photo); }, true));
    d.append(buton('fapta ticket-share-btn', 'fa-share-nodes', 'Distribuie biletul', function () { if (window.openShareModal) openShareModal(String(b.id)); }, true), buton('fapta ticket-del-btn', 'fa-trash-can', 'Șterge biletul', function () { deleteBet(b.id); }, true)); a.appendChild(d);
    k.append(h, U, a);
    var cs = b.status === 'cashout' ? +b.cashoutAmount || 0 : b.status === 'loss' ? 0 : b.stake * b.odds, castig = E('dd', b.status === 'loss' ? 'neg' : b.status === 'pending' ? '' : 'pos', rgN(cs, 2) + ' ' + cur);
    var dl = E('dl'); dl.append(E('dt', '', 'Miză'), E('dd', '', rgN(b.stake) + ' ' + cur), E('dt', '', b.status === 'pending' ? 'Câștig posibil' : 'Încasat'), castig);
    z.append(E('span', 'cota-mare', rgN(b.odds, 2)), E('span', 'eticheta', 'Cota totală'), dl); c.append(k, z); if (citit) a.remove(); return c;
  };
  /* același bilet, doar de citit, în postările din Social */
  window.rgTicketHtml = function (t) { return rgTicketCard(Object.assign({ id: 0, date: '' }, t, { odds: parseFloat(t.odds) || 0, stake: parseFloat(t.stake) || 0 }), true).outerHTML; };
})();
