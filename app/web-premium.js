/* premium.js — doar pe web: abonamentul cumpărat pe telefon deblochează și versiunea din browser.
   Răspunsul vine din users/{nume}.pro, pe care îl scrie NUMAI serverul, după verificarea la Google Play (funcția verifyPremium).
   Cât timp premiumPeWeb este false în web/site/config.mjs, contul rămâne gratuit pe web, iar fereastra o spune deschis. */
(function () {
  'use strict';
  var CFG = {"activ":false,"googlePlay":"","pret":"5 €"};                      // completat de tools/build-web.mjs
  var KEY = 'rgd_web_pro', KEEP = 3 * 864e5;                               // fără internet, ultimul răspuns al serverului rămâne valabil 3 zile
  var MANAGE = 'https://play.google.com/store/account/subscriptions?sku=rgdbet_premium&package=com.rgdbet.app';
  var owner = '', shown = false, stop = null, watched = '', retry = 0;       // owner = contul cu abonament activ; shown = ce arată acum pagina

  function user() { try { return getCurrentUser(); } catch (e) { return null; } }
  function key(u) { return u && u.username ? window.rgSafeUser(u.username).toLowerCase() : ''; }
  function pro() { return !!owner && owner === key(user()); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function t(ro, en) { try { return /^en/i.test(window.I18N.locale()) ? en : ro; } catch (e) { return ro; } }

  /* ── starea abonamentului ── */
  if (CFG.activ) try {
    var c = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (c && Date.now() - c.t < KEEP) owner = String(c.n);
  } catch (e) {}
  window.premiumGetTier = function () { return pro() ? 'premium' : 'free'; };
  if (window.rgEntitlements) window.rgEntitlements.isTestUnlock = function () { return false; };

  function set(name, on) {
    owner = on ? name : '';
    try {
      if (on) localStorage.setItem(KEY, JSON.stringify({ n: name, t: Date.now() })); else localStorage.removeItem(KEY);
      if (name) localStorage.setItem('rgb_pro_' + name, on ? '1' : '0');     // bifa din Social (social-sync.js)
    } catch (e) {}
    if (pro() !== shown) changed();
  }
  function changed() {
    shown = pro();
    document.body.classList.toggle('web-pro', shown);
    try { window.onPremiumStatusChanged(shown); } catch (e) { console.warn('[web] Premium:', e); }
    if (shown && typeof showMsgToast === 'function') showMsgToast(t('Premium este activ. Laboratorul și Simulatorul sunt deblocate.', 'Premium is active. The Lab and the Simulator are unlocked.'), 'success');
    if (dlg && dlg.open) fill();
  }
  /* ascultă documentul propriu: după cumpărarea de pe telefon, pagina deschisă se deblochează singură */
  function watch() {
    var name = CFG.activ && window.rgIdentityOk && window.rgIdentityOk() ? window.rgIdentityInfo().name : '';
    if (!name && owner && !key(user())) set('', false);                      // deconectare: paginile Premium se blochează la loc
    if (name === watched) return;
    if (stop) stop();
    stop = null; watched = name; clearTimeout(retry);
    if (!name) return;
    stop = fbDb.collection('users').doc(name).onSnapshot({ includeMetadataChanges: true }, function (s) {
      /* la pornire aplicația își scrie și profilul: până confirmă serverul, copia locală poate fi incompletă, fără „pro” */
      if (s.metadata.fromCache || s.metadata.hasPendingWrites || watched !== name) return;
      set(name, s.exists && s.data().pro === true);
    }, function (e) { console.warn('[web] Premium:', e.code); stop = null; watched = ''; retry = setTimeout(watch, 60000); });
  }
  window.addEventListener('rg-identity', watch);
  window.addEventListener('load', watch);
  shown = pro();
  document.body.classList.toggle('web-pro', shown);

  /* ── fereastra „Cum activezi Premium” / „Abonamentul tău” ── */
  var dlg = null;
  function howTo(u) {
    var google = u && u.provider === 'google.com';
    return '<h2 id="wp-t">' + t('Cum activezi Premium', 'How to activate Premium') + '</h2>' +
      '<p class="wp-lead">' + t('Abonamentul se cumpără din aplicația Android, prin Google Play: ', 'The subscription is bought in the Android app, through Google Play: ') + '<b data-no-i18n>' + esc(CFG.pret) + '</b>' + t(' pe lună, anulezi oricând.', ' per month, cancel anytime.') + '</p>' +
      '<ol><li' + (u ? ' class="ok"' : '') + '><b>' + t('Contul rGdbet', 'Your rGdbet account') + '</b><span>' + (u
        ? t('Ești conectat ca ', 'You are signed in as ') + '<i data-no-i18n>' + esc(u.email || u.username) + '</i>' + (google ? t(' (cont Google).', ' (Google account).') : '.')
        : t('Creează-l gratuit aici sau în aplicație. Abonamentul se leagă de el.', 'Create it for free here or in the app. The subscription is tied to it.')) + '</span>' +
        (u ? '' : '<button type="button" class="wp-sec" data-wp="cont">' + t('Creează cont gratuit', 'Create a free account') + '</button>') + '</li>' +
      '<li><b>' + t('Aplicația pe telefon', 'The app on your phone') + '</b><span>' + (CFG.googlePlay
        ? t('Instaleaz-o și intră cu același cont. Biletele tale apar și acolo.', 'Install it and sign in with the same account. Your tickets appear there too.')
        : t('Aplicația apare în curând în Google Play. Până atunci, folosești gratuit versiunea web.', 'The app is coming soon to Google Play. Until then, use the web version for free.')) + '</span></li>' +
      '<li><b>' + t('Confirmarea', 'Confirmation') + '</b><span>' + t('În aplicație apeși „Fă-ți upgrade”. Google Play îți arată prețul final înainte să plătești.', 'In the app, tap “Go Pro”. Google Play shows the final price before you pay.') + '</span></li></ol>' +
      '<p class="wp-stare' + (CFG.activ && u ? ' viu' : '') + '" role="status">' + (CFG.activ
        ? t('După confirmare, Laboratorul și Simulatorul se deblochează singure și aici.', 'After confirmation, the Lab and the Simulator also unlock here by themselves.')
        : t('Deocamdată Premium funcționează doar în aplicația Android. În versiunea web se aplică limitele contului gratuit.', 'For now Premium works only in the Android app. The web version uses the free account limits.')) + '</p>' +
      '<div class="wp-act">' + (CFG.googlePlay ? '<a class="wp-pri" href="' + esc(CFG.googlePlay) + '" target="_blank" rel="noopener">' + t('Deschide în Google Play', 'Open in Google Play') + '</a>' : '') +
      '<button type="button" class="' + (CFG.googlePlay ? 'wp-sec' : 'wp-pri') + '" data-wp="x">' + t('Am înțeles', 'Got it') + '</button></div>';
  }
  function active() {
    return '<h2 id="wp-t">' + t('Premium este activ', 'Premium is active') + '</h2>' +
      '<p class="wp-lead">' + t('Laboratorul, Simulatorul și biletele nelimitate sunt deblocate pe telefon și aici, cu același cont.', 'The Lab, the Simulator and unlimited tickets are unlocked on your phone and here, with the same account.') + '</p>' +
      '<p class="wp-stare">' + t('Abonamentul se schimbă sau se anulează din Google Play, cu contul Google din care l-ai cumpărat. După anulare rămâne activ până la sfârșitul perioadei plătite.', 'You change or cancel the subscription in Google Play, with the Google account you bought it from. After cancelling it stays active until the end of the paid period.') + '</p>' +
      '<div class="wp-act"><a class="wp-pri" href="' + esc(MANAGE) + '" target="_blank" rel="noopener">' + t('Administrează abonamentul', 'Manage subscription') + '</a>' +
      '<button type="button" class="wp-sec" data-wp="x">' + t('Închide', 'Close') + '</button></div>';
  }
  function fill() {
    dlg.innerHTML = '<button type="button" class="wp-x" data-wp="x" aria-label="' + t('Închide', 'Close') + '"><i class="fa-solid fa-xmark"></i></button>' + (pro() ? active() : howTo(user()));
  }
  function open() {
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.id = 'web-premium'; dlg.setAttribute('aria-labelledby', 'wp-t');
      dlg.addEventListener('click', function (e) {
        var b = e.target.closest('[data-wp]');
        if (!b && e.target !== dlg) return;                                  // clic pe fundal = închide
        dlg.close();
        if (b && b.dataset.wp === 'cont') {
          var up = document.querySelector('#rg-up .rg-close'); if (up) up.click();
          window.authShowScreen(); window.authSwitchTab('register');
        }
      });
      document.body.appendChild(dlg);
    }
    fill();
    if (!dlg.open) dlg.showModal();
  }
  window.premiumActivate = open;
  var upgrade = window.openUpgradeAction;
  window.openUpgradeAction = function (f) { if (pro()) open(); else upgrade(f); };
})();
