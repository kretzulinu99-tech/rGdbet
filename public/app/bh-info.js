/* bh-info.js — casuță informativă pentru fiecare indicator din „Bankroll Health & Analytics”.
   Atingi un sub-container (ROI, Yield, Total mizat, Max drawdown) sau cardurile Profit net, Rată câștig, Formă recentă, Obiectiv și apare o explicație scurtă,
   cu formula, un exemplu și interpretarea valorii tale curente. Fără animații continue. */
(function () {
  'use strict';
  var pop = null, openCell = null;

  /* Textele sunt scrise în română și traduse în limba aleasă cu motorul i18n (i18n-d7.js). */
  function T(s) {
    var o = s;
    try { o = (window.I18N && I18N.tr) ? I18N.tr(s) : s; } catch (e) {}
    /* ca în restul aplicației, RON se înlocuiește cu moneda aleasă */
    try { if (typeof getCurrency === 'function') o = String(o).replace(/RON/g, getCurrency()); } catch (e) {}
    return o;
  }
  function num(id) { var n = document.getElementById(id); return n ? parseFloat(String(n.textContent).replace(/[^\d.\-−+]/g, '').replace('−', '-')) || 0 : 0; }
  function sign3(v, p, n, z) { return v > 0 ? p : v < 0 ? n : z; }

  var INFO = {
    'bh-roi': function (v) { return {
      icon: 'fa-chart-line', title: 'ROI', fh: 'FORMULĂ',
      sub: 'Randamentul față de banca de start',
      what: 'Arată cu cât la sută a crescut sau a scăzut banca ta față de suma cu care ai început.',
      formula: 'Profit net ÷ Balanța de start × 100',
      ex: 'Start 1000 RON, profit net 150 RON → ROI = 15%.',
      read: sign3(v, 'ROI pozitiv: banca ta a crescut față de start.', 'ROI negativ: banca ta este sub suma de start.', 'ROI 0%: ești la zero, nici câștig, nici pierdere.'),
      cls: sign3(v, 'pos', 'neg', '')
    }; },
    'bh-yield': function (v) { return {
      icon: 'fa-percent', title: 'YIELD', fh: 'FORMULĂ',
      sub: 'Randamentul față de banii mizați efectiv',
      what: 'Spune cât câștigi sau pierzi, în medie, la fiecare 100 RON mizați. Măsoară calitatea pariurilor, indiferent de mărimea băncii.',
      formula: 'Profit net ÷ Total mizat × 100',
      ex: 'Ai mizat 2000 RON în total și ai profit 100 RON → Yield = 5%.',
      read: sign3(v, 'Yield pozitiv: pe termen lung, mizele tale aduc profit.', 'Yield negativ: pierzi bani în raport cu cât mizezi.', 'Yield 0%: mizele tale se echilibrează.'),
      cls: sign3(v, 'pos', 'neg', '')
    }; },
    'bh-staked': function () { return {
      icon: 'fa-coins', title: T('TOTAL MIZAT'), fh: 'FORMULĂ',
      sub: 'Suma tuturor mizelor din biletele decise',
      what: 'Adună mizele biletelor câștigate, pierdute și cu cashout. Biletele în așteptare nu sunt incluse până nu se decid.',
      formula: 'Σ mize (bilete decise)',
      ex: '10 bilete a câte 50 RON → Total mizat = 500 RON.',
      read: 'Nu este profit sau pierdere, ci volumul tău de joc. Este baza de calcul pentru Yield.',
      cls: ''
    }; },
    'bh-drawdown': function (v) { return {
      icon: 'fa-arrow-trend-down', title: T('MAX DRAWDOWN'), fh: 'FORMULĂ',
      sub: 'Cea mai mare scădere de la un vârf al băncii',
      what: 'Măsoară cea mai grea perioadă: cât ai pierdut, în RON, de la cel mai înalt sold atins până la cel mai de jos punct de după el.',
      formula: 'Sold curent − Vârf anterior (cea mai mare scădere)',
      ex: 'Banca a urcat la 1200 RON, apoi a scăzut la 900 RON → Drawdown = −300 RON.',
      read: v < 0 ? 'Cu cât e mai aproape de 0, cu atât riscul tău a fost mai controlat. Dacă nu ai putea suporta din nou o asemenea scădere, redu mizele.'
                  : 'Încă nu ai avut nicio scădere de la un vârf. Rezultat bun, dar apare de obicei odată cu mai multe bilete.',
      cls: v < 0 ? 'neg' : ''
    }; },
    'target': function (v, ctx) { return {
      icon: 'fa-flag-checkered', title: T('OBIECTIV'), fh: 'FORMULĂ',
      sub: 'Suma de profit pe care vrei să o atingi',
      what: 'Tu alegi o sumă-țintă de profit. Bara arată cât din ea ai realizat până acum din profitul net. La 100% ai atins obiectivul.',
      formula: 'Profit net ÷ Obiectiv × 100',
      ex: 'Obiectiv 1000 RON, profit net 250 RON → 25% realizat.',
      read: v >= 100 ? 'Obiectiv atins! Poți seta unul nou, realist, fără să mărești riscul.'
          : v > 0 ? 'Ești pe drum. Un obiectiv realist te ține disciplinat; unul prea mare poate împinge la mize riscante.'
          : 'Profitul net este încă la 0% din obiectiv. Fiecare bilet câștigător te apropie de țintă.',
      cls: v >= 100 ? 'pos' : '', extra: ctx.left
    }; },
    /* carduri din grila principală */
    'total-p': function (v) { return {
      icon: 'fa-sack-dollar', title: T('PROFIT NET'), fh: 'FORMULĂ',
      sub: 'Câștigul sau pierderea ta totală',
      what: 'Suma tuturor câștigurilor minus suma tuturor pierderilor de pe biletele decise (câștigate, pierdute, cashout).',
      formula: 'Σ câștiguri − Σ pierderi',
      ex: 'Un bilet câștigat cu +80 RON și unul pierdut cu −30 RON → Profit net = +50 RON.',
      read: sign3(v, 'Ești pe plus: câștigurile depășesc pierderile.', 'Ești pe minus: pierderile depășesc câștigurile.', 'Ești la zero: câștigurile egalează pierderile.'),
      cls: sign3(v, 'pos', 'neg', '')
    }; },
    'total-wr': function (v, ctx) { return {
      icon: 'fa-bullseye', title: T('RATĂ CÂȘTIG'), fh: 'FORMULĂ',
      sub: 'Procentul biletelor câștigătoare',
      what: 'Arată câte din biletele decise au fost câștigătoare (inclusiv cashout). Nu spune cât ai câștigat, ci cât de des ai nimerit.',
      formula: 'Bilete câștigate ÷ Bilete decise × 100',
      ex: '6 câștigate din 10 decise → Rată câștig = 60%.',
      read: ctx.settled === 0 ? 'Încă nu ai bilete decise, deci nu există o rată de calculat.'
          : v >= 50 ? 'Peste 50%: nimerești mai des decât greșești. Verifică și cotele: o rată mare cu cote mici poate aduce profit mic.'
          : 'Sub 50%: nu e neapărat rău dacă joci cote mari, dar verifică Yield-ul ca să vezi dacă ești profitabil.',
      cls: ctx.settled === 0 ? '' : v >= 50 ? 'pos' : ''
    }; },
    'form-circles': function (v, ctx) { return {
      icon: 'fa-fire-flame-curved', title: T('FORMĂ RECENTĂ'), fh: 'CUM SE CITEȘTE',
      sub: 'Rezultatul ultimelor bilete decise',
      what: 'Fiecare literă este un bilet decis, de la cel mai vechi la cel mai nou: W = câștigat, L = pierdut. Arată rapid cum te descurci în ultima perioadă.',
      formula: 'Ultimele 3 bilete decise · plus seria curentă: flacără = câștiguri consecutive, fulg = pierderi consecutive',
      ex: 'W W L → 2 câștigate din ultimele 3, iar ultimul bilet a fost pierdut.',
      read: ctx.letters.length === 0 ? 'Încă nu ai bilete decise. Formele apar după primul bilet câștigat sau pierdut.'
          : ctx.win ? 'Ești pe o serie de câștiguri. Atenție: seriile bune nu garantează următorul bilet — păstrează miza disciplinată.'
          : ctx.lose ? 'Ești pe o serie de pierderi. Fă o pauză, nu urmări pierderile și nu crește miza ca să recuperezi.'
          : 'Formă mixtă: nicio serie activă. Urmărește tendința pe mai multe bilete, nu doar pe ultimele.',
      cls: ctx.win ? 'pos' : ctx.lose ? 'neg' : ''
    }; }
  };

  /* identifică cardul și citește valoarea curentă (înainte ca animațiile existente să o modifice) */
  function resolve(card) {
    var key = null;
    if (card.classList.contains('bh-cell')) { var ve = card.querySelector('.bh-cell-val'); key = ve && ve.id; }
    else if (card.classList.contains('target-card')) key = 'target';
    else if (card.querySelector('#total-p')) key = 'total-p';
    else if (card.querySelector('#total-wr')) key = 'total-wr';
    else if (card.querySelector('#form-circles')) key = 'form-circles';
    if (!key || !INFO[key]) return null;
    var ctx = {}, v = 0, shown = '';
    if (key === 'form-circles') {
      var fc = document.getElementById('form-circles'), badges = fc ? fc.querySelectorAll('.fs-badge') : [];
      ctx.letters = Array.prototype.map.call(badges, function (b) { return b.textContent.trim(); });
      var wsb = fc && fc.querySelector('.win-streak-badge'), lsb = fc && fc.querySelector('.lose-streak-badge');
      ctx.win = !!wsb; ctx.lose = !!lsb;
      shown = ctx.letters.length ? ctx.letters.join(' ') + (wsb ? '  🔥 ' + wsb.textContent.trim() : lsb ? '  ❄ ' + lsb.textContent.trim() : '') : '—';
    } else if (key === 'target') {
      var tp = parseFloat(String((document.getElementById('total-p') || {}).textContent || '0').replace(/[^\d.\-−]/g, '').replace('−', '-')) || 0;
      var tg = parseFloat((document.getElementById('target-input') || {}).value) || 0;
      v = tg > 0 ? tp / tg * 100 : 0; if (v < 0) v = 0;
      var cur = typeof getCurrency === 'function' ? getCurrency() : 'RON';
      ctx.left = tg > 0 ? Math.max(0, tg - tp).toFixed(2) + ' ' + cur : '';
      shown = Math.round(v) + '%' + (tg > 0 ? ' (' + tg.toFixed(0) + ' ' + cur + ')' : '');
    } else if (key === 'total-wr') {
      var settled = 0, wins = 0;
      try { (typeof getCurrentBets === 'function' ? getCurrentBets() : []).forEach(function (b) { if (b.status === 'win' || b.status === 'cashout') { wins++; settled++; } else if (b.status === 'loss') settled++; }); } catch (e) {}
      ctx.settled = settled; v = settled ? wins / settled * 100 : 0; shown = Math.round(v) + '%';
    } else {
      v = num(key); var el = document.getElementById(key); shown = el ? (el.textContent || '').trim() : '';
    }
    return { key: key, data: INFO[key](v, ctx), shown: shown };
  }

  function css() {
    if (document.getElementById('bhi-css')) return;
    var s = document.createElement('style'); s.id = 'bhi-css';
    s.textContent =
      '.bhi-card{position:relative;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .15s ease,box-shadow .15s ease;}' +
      '.bhi-card:active,.bhi-card.bhi-on{background:rgba(0,200,255,.1);box-shadow:inset 0 0 0 1px rgba(0,200,255,.45);}' +
      '.bh-i{position:absolute;top:6px;right:7px;width:15px;height:15px;border-radius:50%;border:1px solid rgba(0,200,255,.55);' +
      'color:var(--nb);font:700 9px/13px Rajdhani,sans-serif;text-align:center;opacity:.8;pointer-events:none;}' +
      '#bhi-pop{position:fixed;z-index:100002;width:min(320px,calc(100vw - 24px));padding:14px;border-radius:16px;' +
      'background:linear-gradient(180deg,#0d171e,#081015);border:1px solid rgba(0,200,255,.45);' +
      'box-shadow:0 12px 32px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,255,255,.07);color:#dbe9ef;font-family:Rajdhani,sans-serif;' +
      'opacity:0;transform:translateY(6px);transition:opacity .16s ease,transform .16s ease;pointer-events:none;}' +
      '#bhi-pop.on{opacity:1;transform:none;pointer-events:auto;}' +
      '#bhi-pop .bhi-h{display:flex;align-items:center;gap:9px;margin-bottom:8px;}' +
      '#bhi-pop .bhi-ic{width:30px;height:30px;flex:0 0 30px;border-radius:9px;display:flex;align-items:center;justify-content:center;background:rgba(0,200,255,.12);color:var(--nb);font-size:13px;}' +
      '#bhi-pop .bhi-t{font-family:Syncopate,sans-serif;font-size:11px;font-weight:700;letter-spacing:1.5px;color:#fff;}' +
      '#bhi-pop .bhi-s{font-size:12px;color:#8fa8b4;line-height:1.2;}' +
      '#bhi-pop .bhi-x{margin-left:auto;align-self:flex-start;border:0;background:transparent;color:#8fa8b4;font-size:16px;cursor:pointer;padding:2px 4px;}' +
      '#bhi-pop p{font-size:14px;line-height:1.3;margin:0 0 8px;color:#c3d6de;}' +
      '#bhi-pop .bhi-f{padding:7px 9px;border-radius:9px;background:rgba(0,200,255,.08);border:1px solid rgba(0,200,255,.2);font-size:13px;margin-bottom:6px;color:#fff;}' +
      '#bhi-pop .bhi-f b{display:block;font-family:Syncopate,sans-serif;font-size:7px;letter-spacing:2px;color:var(--nb);margin-bottom:2px;font-weight:700;}' +
      '#bhi-pop .bhi-v{margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,.1);font-size:13px;line-height:1.3;}' +
      '#bhi-pop .bhi-v.pos{color:#2dffa6;}#bhi-pop .bhi-v.neg{color:#ff5c7a;}' +
      '@media (prefers-reduced-motion:reduce){#bhi-pop,.bhi-card{transition:none!important;}}';
    document.head.appendChild(s);
  }

  function close() {
    if (!pop) return;
    pop.classList.remove('on');
    if (openCell) { openCell.classList.remove('bhi-on'); openCell.setAttribute('aria-expanded', 'false'); }
    openCell = null;
  }

  function show(cell) {
    if (openCell === cell) return close();
    var rs = resolve(cell);
    if (!rs) return;
    close();
    var d = rs.data;
    if (!pop) { pop = document.createElement('div'); pop.id = 'bhi-pop'; pop.setAttribute('role', 'dialog'); document.body.appendChild(pop); }
    pop.innerHTML =
      '<div class="bhi-h"><div class="bhi-ic"><i class="fa-solid ' + d.icon + '"></i></div><div><div class="bhi-t">' + d.title + '</div><div class="bhi-s">' + T(d.sub) + '</div></div>' +
      '<button class="bhi-x" aria-label="' + T('Închide') + '">✕</button></div>' +
      '<p>' + T(d.what) + '</p>' +
      '<div class="bhi-f"><b>' + T(d.fh) + '</b>' + T(d.formula) + '</div>' +
      '<div class="bhi-f"><b>' + T('EXEMPLU') + '</b>' + T(d.ex) + '</div>' +
      '<div class="bhi-v ' + d.cls + '"><b>' + T('Valoarea ta acum:') + ' ' + rs.shown.replace(/</g, '&lt;') + '</b>' + (d.extra ? '<br>' + T('Rămas până la obiectiv:') + ' ' + d.extra : '') + '<br>' + T(d.read) + '</div>';
    cell.classList.add('bhi-on'); cell.setAttribute('aria-expanded', 'true'); openCell = cell;

    /* poziționare: sub card, sau deasupra dacă nu încape; limitat la ecran */
    var r = cell.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight;
    pop.style.visibility = 'hidden'; pop.classList.add('on');
    var w = pop.offsetWidth, h = pop.offsetHeight;
    var left = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), vw - w - 12);
    var top = r.bottom + 8; if (top + h > vh - 12) top = Math.max(12, r.top - h - 8);
    pop.style.left = left + 'px'; pop.style.top = top + 'px'; pop.style.visibility = '';
    pop.classList.remove('on'); void pop.offsetWidth; pop.classList.add('on');
  }

  var SEL = '.bankroll-health-card .bh-cell, .stats-grid .stat-card, .target-card';
  function isInfoCard(c) {
    return c.classList.contains('bh-cell') || c.classList.contains('target-card') || !!(c.querySelector('#total-p, #total-wr, #form-circles'));
  }
  function decorate() {
    document.querySelectorAll(SEL).forEach(function (c) {
      if (!isInfoCard(c) || c.querySelector('.bh-i')) return;
      if (!c.classList.contains('target-card')) { c.setAttribute('role', 'button'); c.setAttribute('tabindex', '0'); }
      c.setAttribute('aria-expanded', 'false');
      c.classList.add('bhi-card');
      var i = document.createElement('span'); i.className = 'bh-i'; i.textContent = 'i'; c.appendChild(i);
    });
  }

  function init() {
    css(); decorate();
    /* faza de captură: citim valoarea înainte ca animațiile existente (roll) să o schimbe */
    document.addEventListener('click', function (e) {
      if (e.target.closest('.bhi-x')) return close();
      var cell = e.target.closest(SEL);
      if (cell && isInfoCard(cell) && !e.target.closest('select,input,button,a')) return show(cell);
      if (pop && !e.target.closest('#bhi-pop')) close();
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') return close();
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('bhi-card')) { e.preventDefault(); show(e.target); }
    });
    window.addEventListener('scroll', close, { passive: true, capture: true });
    window.addEventListener('resize', close);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
