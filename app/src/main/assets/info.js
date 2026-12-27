/* info.js — pagina INFO din bara de jos: ghidul din site (bani, mize, verdict, capcane, dovada, tipuri de pariuri, mentalitate).
   Conținutul vine din info-data.js, generat din paginile site-ului (tools/build-info.py). Doar citire; nimic nu se trimite nicăieri. */
(function () {
  'use strict';
  var DATA = window.RG_INFO || [], view = 'home', openId = null, q = '';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function plain(h) { return String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function topic(id) { return DATA.filter(function (t) { return t.id === id; })[0]; }
  function root() { return document.getElementById('page-info'); }

  function home() {
    var cards = DATA.map(function (t, i) {
      return '<button class="inf-card" style="--c:' + t.color + ';--i:' + i + '" data-open="' + t.id + '"><span class="ic"><i class="fa-solid ' + t.icon + '"></i></span>' +
        '<b>' + esc(t.title) + '</b><small>' + esc(plain(t.lead)) + '</small><em>' + t.sections.length + ' secțiuni <i class="fa-solid fa-chevron-right"></i></em></button>';
    }).join('');
    return '<div class="inf-hero"><div class="inf-k">INFO</div><h1>Ghid pentru jucători</h1><p>Tot ce spune site-ul rGdbet, în aplicație: bani, mize, verdict, capcane, dovada, tipuri de pariuri și mentalitate.</p></div>' +
      '<div class="inf-search"><i class="fa-solid fa-magnifying-glass"></i><input id="inf-q" type="search" placeholder="Caută: martingală, cash-out, impozit…" value="' + esc(q) + '" autocomplete="off"></div>' +
      '<div id="inf-res"></div><div class="inf-grid" id="inf-grid">' + cards + '</div>' +
      '<div class="inf-foot">rGdbet este un instrument de analiză, nu o casă de pariuri. 18+. Ajutor gratuit: <a href="tel:0800800099">0800 800 099</a> · <a href="https://jocresponsabil.ro" target="_blank" rel="noopener">jocresponsabil.ro</a></div>';
  }

  function page(t) {
    var secs = t.sections.map(function (s, i) {
      return '<details class="inf-s ' + s.cls.join(' ') + '" id="inf-' + esc(s.id) + '"' + (s.id === openId || (openId == null && i === 0) ? ' open' : '') + '><summary><span>' + esc(s.title) + '</span><i class="fa-solid fa-chevron-down"></i></summary><div class="inf-b">' + s.html + '</div></details>';
    }).join('');
    return '<div class="inf-top" style="--c:' + t.color + '"><button class="inf-back" data-back aria-label="Înapoi"><i class="fa-solid fa-arrow-left"></i></button>' +
      '<span class="ic"><i class="fa-solid ' + t.icon + '"></i></span><div><div class="inf-k">INFO</div><h1>' + esc(t.title) + '</h1></div></div>' +
      '<p class="inf-lead">' + t.lead + '</p><div class="inf-secs" style="--c:' + t.color + '">' + secs + '</div>' +
      '<div class="inf-next">' + DATA.map(function (x) { return x.id === t.id ? '' : '<button data-open="' + x.id + '" style="--c:' + x.color + '"><i class="fa-solid ' + x.icon + '"></i>' + esc(x.title) + '</button>'; }).join('') + '</div>';
  }

  function results() {
    var box = document.getElementById('inf-res'), grid = document.getElementById('inf-grid'); if (!box) return;
    var k = norm(q.trim());
    if (k.length < 2) { box.innerHTML = ''; if (grid) grid.style.display = ''; return; }
    var hits = [];
    DATA.forEach(function (t) { t.sections.forEach(function (s) {
      var tx = norm(s.title + ' ' + plain(s.html)), p = tx.indexOf(k);
      if (p >= 0) { var raw = plain(s.html), at = norm(raw).indexOf(k); hits.push({ t: t, s: s, snip: at >= 0 ? raw.substr(Math.max(0, at - 40), 120) : plain(s.html).substr(0, 110), w: norm(s.title).indexOf(k) >= 0 ? 0 : 1 }); }
    }); });
    hits.sort(function (a, b) { return a.w - b.w; });
    if (grid) grid.style.display = 'none';
    box.innerHTML = hits.length ? '<div class="inf-cnt">' + hits.length + ' rezultate</div>' + hits.slice(0, 30).map(function (h) {
      return '<button class="inf-hit" style="--c:' + h.t.color + '" data-open="' + h.t.id + '" data-sec="' + esc(h.s.id) + '"><b>' + esc(h.s.title) + '</b><small>' + esc(h.t.title) + '</small><span>…' + esc(h.snip) + '…</span></button>';
    }).join('') : '<div class="inf-cnt">Niciun rezultat pentru „' + esc(q) + '”.</div>';
  }

  function render() {
    var r = root(); if (!r) return;
    var t = view !== 'home' ? topic(view) : null;
    r.innerHTML = '<div class="inf-wrap">' + (t ? page(t) : home()) + '</div>';
    if (t && openId) setTimeout(function () { var n = document.getElementById('inf-' + openId); if (n) n.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
    else window.scrollTo(0, 0);
    if (!t) results();
  }
  function go(id, sec) { view = id; openId = sec || null; render(); }

  window.rgInfoBack = function () { if (view === 'home') return false; q = ''; go('home'); return true; };

  window.buildInfoPage = function () {
    var r = root(); if (!r) return;
    if (!r._wired) {
      r._wired = true;
      r.addEventListener('click', function (e) {
        var o = e.target.closest('[data-open]'); if (o) return go(o.getAttribute('data-open'), o.getAttribute('data-sec'));
        if (e.target.closest('[data-back]')) { q = ''; return go('home'); }
        var a = e.target.closest('a[data-info]');
        if (a) { e.preventDefault(); var m = { bani: 'bani', mentalitate: 'mentalitate', capcane: 'capcane', dovada: 'dovada', tipuri: 'tipuri' }; return go(m[a.getAttribute('data-info')] || 'bani'); }
      });
      r.addEventListener('input', function (e) { if (e.target.id === 'inf-q') { q = e.target.value; results(); } });
    }
    render();
  };
})();
