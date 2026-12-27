/* auth-continuity.js — conectarea și contul sunt două stări ale aceleiași pagini (data-stare pe <html>).
   • conectarea: datele se schimbă pe loc, fără reîncărcare; cardul de conectare devine cartela jucătorului (View Transitions)
   • după conectare rămâi pe pagina și în locul de unde ai plecat; intenția e legată de tab și expiră în 30 de minute
   • deconectarea: se închid ascultările din Firebase, se golesc cheile comune ale contului, apoi pagina pornește de la zero,
     deci nimic din memorie nu poate ajunge la contul următor. Datele salvate ale contului rămân în spațiul lui (user-data.js). */
(function () {
  'use strict';
  var H = document.documentElement, $ = function (id) { return document.getElementById(id); };
  var get = function (k) { return localStorage.getItem(k); };
  function run(f) { try { if (typeof f === 'function') return f.apply(null, [].slice.call(arguments, 1)); } catch (e) { console.error('[cont]', e); } }
  var user = function () { return typeof getCurrentUser === 'function' ? getCurrentUser() : null; };

  /* ── redesenare completă din datele contului curent (aceiași pași ca la pornirea aplicației) ── */
  window.rgWebHydrate = function () {
    try { portfolios = JSON.parse(get('rgb_portfolios') || '[]') || []; } catch (e) { portfolios = []; }
    try { bets = JSON.parse(get('rgb_bets') || '[]') || []; } catch (e) { bets = []; }
    currentPortfolioId = get('rgb_current_portfolio') || 'default';
    chartRange = get('rgb_chart_range') || 'all'; currentFilter = 'all'; currentSportFilter = 'all'; currentPagPage = 1; calDate = new Date();
    document.querySelectorAll('#page-addbet .filter-btn').forEach(function (b) { b.classList.toggle('active', b.dataset.filter === 'all' || b.dataset.sport === 'all'); });
    run(runDataMigrations); run(initPortfolios); run(window.applyThemeById, get('rgb_theme') || 'neon');
    var pt = get('rgb_profile_theme'); if (window.profileSeason) run(window.profileSeason.apply, pt === 'male' || pt === 'female' ? pt : 'none');
    run(window.initQuests); run(window.render); run(window.updateXPUI);
    var pag = document.body.getAttribute('data-page'), f = { social: window.buildSocialPage, messages: window.buildMessagesPage, profile: window.buildProfilePage }[pag];
    if (f) run(f, pag === 'profile' ? true : undefined);
    if (window.rgCartela) run(window.rgCartela);
  };

  /* ── intenția dinainte de conectare ── */
  var IK = 'rg_intentie';
  var intentie = {
    pune: function (o) { try { o.la = Date.now(); sessionStorage.setItem(IK, JSON.stringify(o)); } catch (e) {} },
    ia: function () { var o = null; try { o = JSON.parse(sessionStorage.getItem(IK) || 'null'); sessionStorage.removeItem(IK); } catch (e) {} return o && Date.now() - o.la < 18e5 ? o : null; },
    uita: function () { try { sessionStorage.removeItem(IK); } catch (e) {} }
  };
  window.rgIntentie = intentie;

  /* ── trecerea dintre stări ── */
  var redus = function () { return !window.rgMotion || rgMotion.redus; };
  function trece(stare, schimba) {
    if (H.dataset.stare === stare && !schimba) return Promise.resolve();
    var f = function () { H.dataset.stare = stare; run(schimba); window.dispatchEvent(new CustomEvent('rg-stare', { detail: stare })); };
    if (!document.startViewTransition || document.hidden || redus()) { f(); return Promise.resolve(); }
    H.dataset.trece = stare; window.dispatchEvent(new CustomEvent('rg-trece', { detail: stare }));
    var t = document.startViewTransition(f), gata = function () { delete H.dataset.trece; window.dispatchEvent(new CustomEvent('rg-trecut', { detail: stare })); };
    t.finished.then(gata, gata); t.ready.catch(function () {}); return t.updateCallbackDone.catch(function () {});
  }

  /* ecranul de conectare se arată și se ascunde numai prin data-stare; funcțiile aplicației rămân punctele de intrare */
  function inveleste() {
    window.authShowScreen = function () {
      if (H.dataset.stare === 'login') return;
      var o = intentie.ia() || {}; o.pagina = o.pagina || document.body.getAttribute('data-page') || 'home'; o.y = o.y === undefined ? scrollY : o.y; intentie.pune(o);
      motiv(true);
      trece('login', function () { var s = $('auth-screen'); s.classList.remove('hiding'); s.style.display = ''; scrollTo({ top: 0, behavior: 'instant' }); });
      setTimeout(function () { var i = $('login-user'); if (i && rgMotion.activ) i.focus({ preventScroll: true }); }, 700);
    };
    window.authSkip = function () { if (rgAge.cere()) intrat(true); };
    if (typeof window.authStartSession === 'function' && !window.authStartSession._ac) {
      var o = window.authStartSession, w = function () {
        if (!rgAge.cere()) return;
        var fara = !(get('rgb_bets') || '').length, r = o.apply(this, arguments);
        var s = $('auth-screen'); if (s) s.classList.remove('hiding');
        if (!(JSON.parse(get('rgb_bets') || '[]') || []).length && fara && !window.__rgNewUser) schelet(true);
        if (H.dataset.stare === 'login') setTimeout(function () { intrat(false); }, 0);          // după ce shell.js termină de scris contul
        return r;
      };
      w._ac = true; window.authStartSession = w;
    }
    if (typeof window.authLogout === 'function' && !window.authLogout._ac) {
      var l = window.authLogout, wl = function () { return iesi(l, this); }; wl._ac = true; window.authLogout = wl;
    }
  }
  /* cine ajunge aici în mijlocul unei acțiuni află că nu o pierde */
  function motiv(on) {
    var c = document.querySelector('.auth-card'), m = c.querySelector('.auth-motiv'); if (m) m.remove(); if (!on || user()) return;
    m = document.createElement('p'); m.className = 'auth-motiv'; m.textContent = 'Conectează-te și continui exact de unde ai rămas.'; c.prepend(m);
  }
  /* conversația, aprecierea, comentariul sau postarea cerute fără cont duc la conectare, apoi înapoi în același loc */
  function cerCont() {
    var oc = window.openConversation, tm = window.showMsgToast;
    if (typeof oc === 'function' && !oc._ac) { window.openConversation = function (n) { if (!user()) { intentie.pune({ pagina: 'messages', y: 0, dupa: { conversatie: n } }); return authShowScreen(); } return oc.apply(this, arguments); }; window.openConversation._ac = true; }
    if (typeof tm === 'function' && !tm._ac) { window.showMsgToast = function (m) { if (!user() && H.dataset.stare === 'cont' && /^\W*(Autentifică-te|Please log in|Trebuie să fii logat|Login required)/.test(m)) return authShowScreen(); return tm.apply(this, arguments); }; window.showMsgToast._ac = true; }
  }
  function intrat(vizitator) {
    var o = intentie.ia() || {}, pag = o.pagina || 'home';
    if (vizitator && !user() && (pag === 'messages' || pag === 'profile')) pag = 'home';
    trece('cont', function () {
      var s = $('auth-screen'); if (s) s.style.display = '';
      if (window.rgCartela) rgCartela();
      if (pag !== document.body.getAttribute('data-page') && typeof navigateTo === 'function') navigateTo(pag, null);
      scrollTo({ top: o.y && pag === o.pagina ? o.y : 0, behavior: 'instant' });
    }).then(function () { if (!vizitator && o.dupa) deschide(o.dupa); });
  }
  /* reia acțiunea întreruptă: conversația sau biletul deschis înainte de conectare */
  function deschide(d) {
    setTimeout(function () {
      if (d.conversatie && typeof openConversation === 'function') openConversation(d.conversatie);
      else if (d.profil && typeof viewUserProfile === 'function') viewUserProfile(d.profil);
    }, 650);
  }

  /* ── schelet: cât vin datele contului din Firebase, cardurile au forma finală, fără zerouri false ── */
  var scT = 0;
  function schelet(on) {
    clearTimeout(scT);
    if (on) { H.dataset.schelet = ''; scT = setTimeout(function () { schelet(false); }, 12000); }
    else if ('schelet' in H.dataset) { delete H.dataset.schelet; if (window.rgCartela) rgCartela(); }
  }
  window.addEventListener('rg-cloud-sync', function () { schelet(false); });
  window.addEventListener('offline', function () { schelet(false); });

  /* ── deconectarea ── */
  function inchideAscultari() {
    try { [_msgUnsub, _typingUnsub, _partnerPresenceUnsub, _inboxUnsub].forEach(function (u) { if (u) try { u(); } catch (e) {} }); _msgUnsub = _typingUnsub = _partnerPresenceUnsub = _inboxUnsub = null; } catch (e) {}
    try { FR.unsubs.forEach(function (u) { try { u(); } catch (e) {} }); FR.unsubs = []; } catch (e) {}
    try { if (_feedUnsub) { _feedUnsub(); _feedUnsub = null; } } catch (e) {}
  }
  /* cheile comune care descriu contul: tema și fundalul merg în spațiul lui (revin la următoarea conectare), emailul dispare din lista locală */
  var sters = '';
  function curata(nume) {
    var u = String(nume || '').toLowerCase(), p = 'rgd_u_' + u + '_d_';
    if (u && sters === u) {                                       // cont șters definitiv: nu rămâne nimic nici în browser
      Object.keys(localStorage).forEach(function (k) { if (k.indexOf('rgd_u_' + u + '_') === 0) localStorage.removeItem(k); });
      ['rgb_users_db', 'rgd_users'].forEach(function (k) { try { var d = JSON.parse(get(k) || '{}'); Object.keys(d).forEach(function (n) { if (n.toLowerCase() === u) delete d[n]; }); localStorage.setItem(k, JSON.stringify(d)); } catch (e) {} });
      u = '';
    }
    ['rgb_theme', 'rgb_wallpaper_mode'].forEach(function (k) { var v = get(k); if (v !== null && u) localStorage.setItem(p + k, v); localStorage.removeItem(k); });
    ['rgb_users_db', 'rgd_users'].forEach(function (k) {
      try { var d = JSON.parse(get(k) || '{}'); Object.keys(d).forEach(function (n) { if (d[n]) delete d[n].email; }); localStorage.setItem(k, JSON.stringify(d)); } catch (e) {}
    });
    ['rgb_avatar', 'rgb_social_stats'].forEach(function (k) { localStorage.removeItem(k); });
    intentie.uita();
  }
  if (typeof window.rgWipeLocalUserData === 'function') { var golire = window.rgWipeLocalUserData; window.rgWipeLocalUserData = function (n) { sters = String(n || '').toLowerCase(); return golire.apply(this, arguments); }; }
  async function iesi(orig, ctx) {
    var u = user(), nume = u && u.username; if (H.dataset.trece === 'iesire') return;
    H.dataset.trece = 'iesire';
    inchideAscultari();
    try { await orig.call(ctx); } catch (e) { console.warn('[cont] deconectare:', e); }
    /* învelișul din identity.js închide sesiunea cloud imediat după; îi lăsăm timp, apoi pornim curat */
    try { if (window.rgIdentityLogout) await Promise.race([rgIdentityLogout(), new Promise(function (r) { setTimeout(r, 1500); })]); } catch (e) {}
    curata(nume);
    location.replace(location.pathname);
  }

  window.addEventListener('load', function () { setTimeout(inveleste, 1750); });     // după învelișurile puse de user-data.js, identity.js și shell.js
  inveleste(); cerCont(); window.addEventListener('load', cerCont);
})();
