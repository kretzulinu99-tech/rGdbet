/* layout-shell.js — așază pagina: panoul jucătorului, ordinea primei pagini, meniul și pagina de bilete.
   Elementele aplicației se MUTĂ, nu se copiază: id-urile, funcțiile și explicațiile de pe carduri rămân legate de aceleași noduri. */
(function () {
  'use strict';
  var H = document.documentElement, $ = function (id) { return document.getElementById(id); };
  var q = function (s, c) { return (c || document).querySelector(s); };
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  var F = window.rgF = function (s) { var a = [].slice.call(arguments, 1); return s.replace(/\{\}/g, function () { return a.shift(); }); };
  var loc = function () { try { return I18N.locale(); } catch (e) { return 'ro-RO'; } };
  /* cifrele se scriu ca în limba aleasă: 1.175, 34,5%, −65 */
  var N = window.rgN = function (v, z) { return (+v || 0).toLocaleString(loc(), { minimumFractionDigits: z || 0, maximumFractionDigits: z === undefined ? 2 : z }).replace(/^-/, '−'); };
  var user = function () { return typeof getCurrentUser === 'function' ? getCurrentUser() : null; };
  function dupa(nume, f) {                                                   // f rulează după funcția aplicației, cu aceleași argumente
    var o = window[nume]; if (typeof o !== 'function') return;
    window[nume] = function () { var r = o.apply(this, arguments); try { f.apply(this, arguments); } catch (e) { console.error('[asezare]', nume, e); } return r; };
  }

  /* ── panoul jucătorului ── */
  var L = el('aside', '', '<section id="cartela" aria-label="Nivelul meu"><div class="cartela-corp"></div><div class="stats-grid"></div></section>');
  L.id = 'lateral'; q('.app-wrapper').insertBefore(L, q('.spa-page'));
  var corp = q('.cartela-corp', L), forma = $('form-circles').closest('.stat-card'); q('.stats-grid', L).appendChild(forma);
  window.rgCartela = function () {
    var u = user(); L.classList.toggle('vizitator-lat', !u); forma.hidden = !getCurrentBets().some(function (b) { return b.status !== 'pending'; });
    if (!u) {
      corp.innerHTML = '<h2>Vizitator</h2><p class="vizitator">Biletele tale se salvează în contul tău și apar și pe telefon.</p><button type="button" class="main-btn">Intră în cont</button>';
      q('button', corp).onclick = function () { authShowScreen(); }; return;
    }
    var xp = parseInt(localStorage.getItem('rgb_xp')) || 0, l = getUserLevelData(xp);
    if (!q('#lat-nume', corp)) corp.innerHTML = '<div class="cartela-sus"><h2 id="lat-nume" data-text-liber></h2><span class="nivel" id="lat-nivel"></span></div><div class="bara"><i id="lat-xp"></i></div><div class="cartela-xp"><b id="lat-xp-acum" data-text-liber></b><span id="lat-xp-rest"></span></div>';
    $('lat-nume').textContent = $('lat-nume').title = u.username; $('lat-nivel').textContent = F('Nivel {}', l.level);
    $('lat-xp-acum').textContent = N(xp) + ' XP'; $('lat-xp-rest').textContent = l.isMax ? '' : F('încă {} până la {}', N(l.requiredXP - l.progressXP), l.level + 1);
    requestAnimationFrame(function () { $('lat-xp').style.setProperty('--p', (l.isMax ? 1 : l.requiredXP ? l.progressXP / l.requiredXP : 0).toFixed(3)); });
    window.dispatchEvent(new CustomEvent('rg-cartela', { detail: { nume: u.username, nivel: l.level } }));
  };

  /* ── prima pagină: profitul, cifrele, biletele care așteaptă, obiectivul și banca, calendarul, restul ── */
  var A = $('page-home');
  (function () {
    var pc = q('.pc-wrap', A), bh = q('.bankroll-health-card', A), grila = q('.bh-grid', bh);
    var linie = el('div', 'pc-linie bankroll-health-card'); linie.appendChild($('bh-roi').closest('.bh-cell')); linie.appendChild(el('span', 'pc-expl')); $('pc-value').after(linie);
    q('.pc-title', pc).innerHTML = '<b>Profit net</b><span id="pc-portofoliu" data-text-liber></span>';
    q('.pc-range [data-range=all]', pc).textContent = 'Toate';
    grila.classList.add('stats-grid'); grila.prepend($('total-wr').closest('.stat-card'));
    /* banca: portofoliul, suma de start și retragerea profitului, într-un singur loc */
    var b = el('section', 'form-card', '<div class="sec-title">Bancă</div><div class="doua"><div class="camp"><span>Portofoliu</span></div><div class="camp"><span>Banca de start</span></div></div>'); b.id = 'banca'; A.appendChild(b);
    var c = b.querySelectorAll('.camp'), vechi = $('budget-input').closest('.stat-card'); c[0].appendChild($('portfolioSelect')); c[1].appendChild($('budget-input')); vechi.remove();
    $('portfolioSelect').setAttribute('aria-label', 'Portofoliu'); $('budget-input').setAttribute('aria-label', 'Banca de start');
    var co = q('.btn-cashout-glitch', A), ambalaj = co.parentNode; co.innerHTML = '<i class="fa-solid fa-hand-holding-dollar" aria-hidden="true"></i><span data-i18n="cashout_reset">Retrage profitul</span>'; b.appendChild(co); ambalaj.remove();
    var P = el('section', 'form-card', '<div class="cap"><span>Bilete în așteptare</span><button type="button" id="toate-biletele">Toate biletele</button></div><div id="lista-asteptare"></div>'); P.id = 'in-asteptare';
    q('#toate-biletele', P).onclick = function () { navigateTo('addbet', null); };
    A.appendChild(P);
    A.querySelectorAll('.sec-title').forEach(function (t) { t.childNodes.forEach(function (n) { if (n.nodeType === 3 && !/\p{L}/u.test(n.nodeValue)) n.nodeValue = ''; }); });      // semnele din fața titlurilor
    q('.btn-plasma-blast', A).firstChild.nodeValue = '';
    var cr = [].find.call(A.children, function (x) { return /©|Copyright/i.test(x.textContent) && !x.className; }); if (cr) cr.className = 'drepturi';
  })();

  /* cifrele de pe prima pagină, după fiecare calcul al aplicației */
  function cifre() {
    var r = parseFloat($('bh-roi').textContent) || 0, p = portfolios.find(function (x) { return x.id === currentPortfolioId; }), cur = getCurrency();
    $('bh-roi').textContent = N(r, 1) + '%'; $('bh-yield').textContent = N(parseFloat($('bh-yield').textContent) || 0, 1) + '%';
    ['bh-staked', 'bh-drawdown'].forEach(function (id) { var e = $(id); e.innerHTML = N(parseFloat(e.textContent), 0) + ' <span class="bh-unit">' + cur + '</span>'; });
    $('bh-drawdown').classList.toggle('pos', false);
    tinta();
    var nume = $('pc-portofoliu'); nume.textContent = p && portfolios.length > 1 ? p.name : '';
  }
  /* sub inel: cât profit s-a strâns din obiectiv, în bani; procentul e deja în inel */
  function tinta() { var o = parseFloat($('target-input').value) || 0, p = parseFloat($('total-p').textContent.replace('−', '-')) || 0; $('targetText').textContent = o > 0 ? F('Profit {} din {}', N(p, 0), N(o, 0) + ' ' + getCurrency()) : ''; }
  /* zilele săptămânii se scriu din calendarul browserului: „Sa” înseamnă sâmbătă în engleză și marți în turcă */
  function zile() {
    var w = q('.cal-weekdays', A), l = loc(), k = /^(pt|tr)/.test(l) ? 3 : 2; w.setAttribute('data-no-i18n', '');
    [].forEach.call(w.children, function (d, i) { var z = new Date(2026, 0, 5 + i).toLocaleDateString(l, { weekday: /^zh/.test(l) ? 'narrow' : 'short' }).replace('.', '').slice(0, k); d.textContent = z.charAt(0).toLocaleUpperCase(l) + z.slice(1); });
  }
  zile(); $('langSelect').addEventListener('change', function () { setTimeout(zile, 0); }); window.addEventListener('load', zile);
  function linia() {
    var v = $('pc-value'), cur = getCurrency(), t = v.textContent.replace(cur, '').trim(), retrase = rgRetragere(portfolios.find(function (x) { return x.id === currentPortfolioId; }), getCurrentBets()).scoase, dec = getCurrentBets().filter(function (b) { return b.status !== 'pending' && !retrase.has(b.id); }).length;
    v.innerHTML = '<span></span><small></small>'; v.firstChild.textContent = t; v.lastChild.textContent = cur;
    var p = portfolios.find(function (x) { return x.id === currentPortfolioId; }), tot = chartRange === 'all' || !dec, e = q('.pc-expl', A);
    var banca = p ? +p.budget || 0 : 1000;                                     // fără bancă de start nu există randament
    $('bh-roi').closest('.bh-cell').hidden = !tot || !(banca > 0);
    e.textContent = tot ? (banca > 0 ? F('randament, din {} la început', N(banca) + ' ' + cur) : F('Scrie banca de start ca să vezi randamentul.')) : F('în ultimele {} bilete decise, din {}', Math.min(dec, +chartRange), dec);
  }
  dupa('renderStatsOnly', cifre); dupa('updateTargetMeter', tinta);
  dupa('updateChart', linia);
  dupa('render', function () { var ob = $('rg-ob'); if (ob && bets.length) ob.remove(); rgCartela(); if (window.rgAsteptare) rgAsteptare(); }); dupa('updateXPUI', function () { rgCartela(); });

  /* ── biletele: formularul stă lângă listă, filtrele pe un rând, cu nume în loc de semne ── */
  (function () {
    var B = $('page-addbet'), bare = B.querySelectorAll('.filter-bar'), sp = { all: 'Toate sporturile', football: 'Fotbal', tennis: 'Tenis', basketball: 'Baschet', other: 'Altele' };
    var f = el('div', 'filtre'); bare[0].before(f); f.append(bare[0], bare[1]);
    bare[1].querySelectorAll('button').forEach(function (b) { b.textContent = sp[b.dataset.sport]; });
    bare[0].querySelector('[data-filter=win]').textContent = 'Câștigate'; bare[0].querySelector('[data-filter=loss]').textContent = 'Pierdute';
    B.querySelectorAll('.sport-pill').forEach(function (p) { p.textContent = sp[p.dataset.sportPill]; p.tabIndex = 0; p.setAttribute('role', 'button'); p.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); p.click(); } }); });
    B.querySelectorAll('.star-btn').forEach(function (s, i) { s.innerHTML = '<i class="fa-solid fa-star" aria-hidden="true"></i>'; s.setAttribute('aria-label', F('Încredere: {} din 5', i + 1)); });
    q('.sec-title[data-i18n=active_hist]', B).remove(); q('.page-top-title .icon-btn', B).setAttribute('aria-label', 'Reîmprospătează');
    var card = $('add-ticket-card'), r = card.querySelectorAll(':scope > .row'); r[3].classList.add('rand-ora'); q('.sec-title:not(:first-child)', card).classList.add('et-incredere');
    [['event-league', 'Liga'], ['event-name', 'Meciul'], ['event-market', 'Pronosticul'], ['event-odds', 'Cota'], ['ticket-date', 'Data biletului'], ['stake', 'Miză']].forEach(function (x) { $(x[0]).setAttribute('aria-label', x[1]); });
    var trimite = card.querySelector('.main-btn:not(#add-match-btn)'); trimite.id = 'pune-bilet';
    q('#totalOddsBar span', card).textContent = 'Cota totală'; $('event-time').setAttribute('aria-label', 'Ora începerii');
    q('.streak-bar', B).before(f);
  })();

  /* ── titluri de pagină și cursoare cu umplere ── */
  function titlu(p, t) { var x = el('div', 'page-top-title', '<h1></h1>'); x.firstChild.textContent = t; p.prepend(x); }
  function cursoare(r) { (r || document).querySelectorAll('input[type=range]').forEach(function (i) { i.style.setProperty('--v', ((i.value - i.min) / (i.max - i.min) * 100).toFixed(1) + '%'); }); }
  document.addEventListener('input', function (e) { if (e.target.type === 'range') setTimeout(function () { cursoare(e.target.closest('.lab-card,.form-card') || document); }, 0); });
  /* în română, forma unei echipe se scrie cu V, E, Î (victorie, egal, înfrângere) */
  function pastile() { var L = { ro: 'VEÎ', en: 'WDL', it: 'VNS', es: 'GEP', de: 'SUN', pt: 'VED', ru: 'ВНП', zh: '胜平负', fr: 'VND', tr: 'GBM', bg: 'ПРЗ', cs: 'VRP' }[currentLang] || 'WDL'; ['w', 'd', 'l'].forEach(function (k, i) { document.querySelectorAll('.form-pill.fp-' + k + ',.form-badge.fb-' + k).forEach(function (b) { if (b.textContent.trim() !== L[i]) b.textContent = L[i]; }); }); }
  dupa('buildLabUI', function () { var p = $('page-lab'); if (!q('.page-top-title', p)) titlu(p, 'Laborator'); pastile(); }); dupa('renderResults', pastile); window.addEventListener('load', pastile); $('langSelect').addEventListener('change', function () { setTimeout(pastile, 0); }); pastile();
  dupa('buildMatchUI', function () { var p = $('page-match'); if (!q('.page-top-title', p)) titlu(p, 'Simulator'); cursoare(p); });
  dupa('dssReset', function () { cursoare($('page-match')); });
  [['page-lab', 'Laborator'], ['page-match', 'Simulator']].forEach(function (x) { var p = $(x[0]); if (p.children.length && !q('.page-top-title', p)) titlu(q('.lab-card', p) ? q('.lab-card', p).parentNode : p, x[1]); }); cursoare();
  function barS() { var b = q('#page-social .soc-action-bar'); if (b && !q('.titlu', b)) b.prepend(el('h1', 'titlu', 'Social')); }
  dupa('buildSocialPage', barS); barS();

  /* ── pagina blocată: spune ce calculează și cât costă, cu pagina adevărată în spate ── */
  var LACAT = {
    'page-lab': ['Laboratorul de meciuri', 'Calculează șansele unui meci din goluri și formă, apoi le compară cu cotele tale.', ['Șanse pentru 1X2, goluri și ambele marchează', 'Zece mii de simulări pentru fiecare meci', 'Cotele care plătesc mai mult decât riscul']],
    'page-match': ['Simulatorul de meci', 'Joacă meciul minut cu minut, din puterea celor două echipe.', ['Atacul, apărarea și disciplina fiecărei echipe', 'Reprize, goluri, cornere și cartonașe', 'Raport cu șanse și cote la final']]
  };
  function lacat(p) {
    var o = q('#' + p + ' .premium-lock-overlay'), d = LACAT[p]; if (!o || !d || q('h2', o)) return;
    var pret = (/\d[\d.,]*\s*€/.exec(o.textContent) || [''])[0];
    o.innerHTML = '<h2></h2><p></p><ul></ul><button type="button" class="main-btn"><i class="fa-solid fa-crown" aria-hidden="true"></i><span>Activează Premium</span></button><p class="pret"></p>';
    q('h2', o).textContent = d[0]; q('p', o).textContent = d[1]; d[2].forEach(function (t) { var li = el('li', '', '<i class="fa-solid fa-check" aria-hidden="true"></i><span></span>'); li.lastChild.textContent = t; q('ul', o).appendChild(li); });
    q('.pret', o).textContent = pret ? F('{} pe lună, îl oprești oricând din Google Play.', pret) : ''; q('button', o).onclick = function () { openUpgradeAction(p === 'page-match' ? 'sim' : 'lab'); };
  }
  dupa('premiumInjectLock', function (p) { lacat(p); }); lacat('page-lab'); lacat('page-match');

  /* ── profilul: numele lângă poză, descrierea în dreapta, apoi „Stadionul tău”: lumina și vremea ── */
  var LUMINI = [['neon', 'Nocturnă', '#26d0ff'], ['obsidian', 'Aurie', '#ffcc00'], ['emerald', 'Smarald', '#2fd58a'], ['inferno', 'Apus', '#ff7a45'], ['vortex', 'Violet', '#a58bff']];
  var VREME = [['senin', 'Senin', 'fa-moon'], ['zapada', 'Zăpadă', 'fa-snowflake'], ['petale', 'Petale', 'fa-spa'], ['ploaie', 'Ploaie', 'fa-cloud-rain']];
  function optiune(cls, html, nume, activ, f) { var b = el('button', 'opt' + (cls ? ' ' + cls : ''), html); b.type = 'button'; if (cls === 'doar') { b.title = nume; b.setAttribute('aria-label', nume); } else b.appendChild(el('span')).textContent = nume; b.setAttribute('aria-pressed', activ); b.onclick = f; return b; }
  function grup(t, op) { var f = el('fieldset', '', '<legend></legend><div class="optiuni"></div>'); f.firstChild.textContent = t; op.forEach(function (o) { f.lastChild.appendChild(o); }); return f; }
  function stadion() {
    var c = $('stadionul-tau'); if (!c) return; c.innerHTML = '<div class="sec-title">Stadionul tău</div>';
    c.appendChild(grup('Lumina', LUMINI.map(function (l) { return optiune('', '<i class="culoare" style="--c:' + l[2] + '"></i>', l[1], (localStorage.getItem('rgb_theme') || 'neon') === l[0], function () { setTheme(l[0]); stadion(); }); })));
    c.appendChild(grup('Vremea pe stadion', VREME.map(function (v) { return optiune('', '<i class="fa-solid ' + v[2] + '" aria-hidden="true"></i>', v[1], H.dataset.vreme === v[0], function () { rgVreme(v[0]); stadion(); }); })));
  }
  /* pe telefon cartela cu nivelul nu mai apare pe Profil: nivelul stă sub nume */
  function nivelProfil() {
    var c = q('#page-profile .prof-nivel'); if (!c) return; c.hidden = !user() || !$('lat-nivel'); if (c.hidden) return;
    c.firstChild.textContent = $('lat-nivel').textContent; c.lastChild.textContent = [$('lat-xp-acum').textContent, $('lat-xp-rest').textContent].filter(Boolean).join(', ');
  }
  window.addEventListener('rg-cartela', nivelProfil);
  function profil() {
    var P = $('page-profile'), h = q('.prof-hero-modern', P); if (!h || $('stadionul-tau')) return;
    var n = q('.prof-name-container', h), b = q('.prof-nume', n) || el('div', 'prof-nume'); if (!b.parentNode) { [].slice.call(n.children).forEach(function (x) { if (x.id !== 'rgb-bio') b.appendChild(x); }); n.prepend(b); }
    if (!q('.prof-nivel', b)) b.appendChild(el('span', 'prof-nivel', '<span class="nivel"></span><span class="pn-xp"></span>')); nivelProfil();
    randEfecte();
    var s = el('section', 'form-card'); s.id = 'stadionul-tau'; P.appendChild(s); stadion();
  }
  /* „Efecte” stă la preferințe, după sunete și vibrații */
  function randEfecte() {
    var P = $('page-profile'), ef = [].find.call(P.querySelectorAll('.pf2-set>.prof-row'), function (x) { return /cycleLevel/.test(x.getAttribute('onclick')); }), vb = [].find.call(P.querySelectorAll('.pf2-srow'), function (x) { return /haptic/.test(x.getAttribute('onclick')); }); if (ef && vb && vb.nextSibling !== ef) vb.after(ef);
  }
  dupa('buildProfilePage', function () { profil(); randEfecte(); setTimeout(randEfecte, 60); });
  var pas = setInterval(function () { if (window.buildProfilePage && buildProfilePage._pf2) { clearInterval(pas); dupa('buildProfilePage', function () { profil(); randEfecte(); }); buildProfilePage._pf2 = true; } }, 250); setTimeout(function () { clearInterval(pas); }, 20000);   // profile-futuro.js se leagă mai târziu
  window.addEventListener('rg-vreme', function () { if (document.body.getAttribute('data-page') === 'profile') stadion(); });

  /* ── pagina Premium: pe calculator butonul și garanțiile stau în cardul ofertei ── */
  dupa('openUpgradeModal', function () {
    var U = $('rg-up'), l = U && q('.rg-offer .rg-legal', U); if (!l || !matchMedia('(min-width:1000px)').matches) return;
    l.before($('rg-buy'), q('.rg-trust', U));
  });

  /* ── meniul ── */
  var nav = $('bottomNav'), pr = el('button', 'web-only', '<span><i class="fa-solid fa-crown" aria-hidden="true"></i> Premium</span><i class="fa-solid fa-chevron-right" aria-hidden="true"></i>'); pr.id = 'sina-premium'; pr.type = 'button';
  pr.onclick = function () { openUpgradeAction(); }; nav.appendChild(pr); nav.setAttribute('aria-label', 'Meniul principal');
  [['home', 'Acasă'], ['lab', 'Laborator'], ['match', 'Simulator'], ['social', 'Social'], ['info', 'Info']].forEach(function (x) { var t = q('.nav-btn[data-page=' + x[0] + '] .nav-label-text', nav); t.removeAttribute('data-no-i18n'); t.textContent = x[1]; });
  q('.nav-center-lbl', nav).textContent = 'Bilete';
  /* pe telefon, abonamentul se deschide din bara de sus */
  (function () { var b = el('button', 'top-premium', '<i class="fa-solid fa-crown" aria-hidden="true"></i>'); b.type = 'button'; b.title = 'Premium'; b.setAttribute('aria-label', 'Premium'); b.onclick = function () { openUpgradeAction(); }; q('.top-bar-right').prepend(b); })();
  /* pe calculator „Mesaje” e în meniu, deci semnul cu necitite se mută acolo; jos rămân insignele și limba, cu numele lor */
  (function () {
    var ins = q('.top-badges-btn'), lim = q('.lang-selector'), cod = el('span', 'eti', ''), nb = $('notifBadge'), sel = $('langSelect'); ins.appendChild(el('span', 'eti', 'Insigne')); lim.insertBefore(cod, sel); cod.dataset.textLiber = '';
    ins.setAttribute('aria-label', 'Insigne'); sel.setAttribute('aria-label', 'Limba');
    var arata = function () {
      cod.textContent = String(sel.value || 'ro').toUpperCase();
      var m = q('.nav-btn[data-page=messages]', nav); if (!m) return; var s = q('.notif-badge', m) || m.appendChild(el('span', 'notif-badge')); s.textContent = nb.textContent; s.hidden = nb.style.display === 'none';
    };
    new MutationObserver(arata).observe(nb, { childList: true, attributes: true, characterData: true, subtree: true }); sel.addEventListener('change', arata); window.addEventListener('load', function () { setTimeout(arata, 100); setTimeout(arata, 1900); }); arata();
  })();
  function activ(p) {
    nav.querySelectorAll('.nav-btn,.nav-btn-center').forEach(function (b) { var on = (b.dataset.page || 'addbet') === p; b.classList.toggle('activ', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  }
  window.rgPage = function (p) { activ(p); window.dispatchEvent(new CustomEvent('rg-pagina', { detail: p })); };
  window.rgActiv = function () { activ(document.body.getAttribute('data-page') || 'home'); };
  rgActiv(); rgCartela();
  H.dataset.asezat = '';
})();
