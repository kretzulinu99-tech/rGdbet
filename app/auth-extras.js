/* auth-extras.js — completează ecranul de autentificare web (funcții lipsă care blocau butoanele) */
'use strict';
(function () {
  /* activează butoanele doar după acceptarea Termenilor */
  window.authUpdateBtn = function (kind) {
    var cb = document.getElementById(kind === 'register' ? 'reg-tc' : 'login-tc');
    var btn = document.getElementById(kind === 'register' ? 'btn-register' : 'btn-login');
    if (btn && cb) btn.disabled = !cb.checked;
  };
  window.authTogglePw = function (id, btn) {
    var inp = document.getElementById(id); if (!inp) return;
    var show = inp.type === 'password'; inp.type = show ? 'text' : 'password';
    if (btn) { var i = btn.querySelector('i'); if (i) i.className = 'fa-solid ' + (show ? 'fa-eye-slash' : 'fa-eye'); btn.setAttribute('aria-label', show ? 'Ascunde parola' : 'Arată parola'); }
  };
  window.authShowScreen = function () {
    var s = document.getElementById('auth-screen'); if (!s) return;
    s.classList.remove('hiding'); s.style.display = 'flex';
  };
  window.authSkip = function () {
    var s = document.getElementById('auth-screen'); if (!s) return;
    s.classList.add('hiding'); setTimeout(function () { s.style.display = 'none'; s.classList.remove('hiding'); }, 400);
  };
  window.authGoogleLogin = function () {
    if (typeof authShowError === 'function') authShowError('Conectarea cu Google este disponibilă doar în aplicația Android. Folosește email și parolă.');
  };
  window.authUpdateTopBar = function (user) {
    var btn = document.getElementById('topUserBtn'), av = document.getElementById('topAvatar'), nm = document.getElementById('topUsername'), nb = document.getElementById('topNotifBtn');
    if (!btn) return;
    if (user && user.username) {
      btn.style.display = 'flex';
      if (nb) nb.style.display = 'flex';
      if (av) { try { av.innerHTML = typeof renderAvatarContent === 'function' ? renderAvatarContent(user.avatar) : user.username.charAt(0).toUpperCase(); } catch (e) { av.textContent = user.username.charAt(0).toUpperCase(); } }
      if (nm) nm.textContent = user.username.toUpperCase().substring(0, 12);
    } else { btn.style.display = 'none'; }
  };
  /* Enter în câmpul de utilizator trece la parolă */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target && e.target.id === 'login-user') { var p = document.getElementById('login-pass'); if (p) { e.preventDefault(); p.focus(); } }
  });
})();
