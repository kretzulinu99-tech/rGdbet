/* ═══════════════════════════════════════════════════════════════
   premium.js — Subscription system + Premium locks
   Tiers: 'free' | 'premium'
   Premium features: LAB (Laborator Statistic), SIM (Simulare DSS)
═══════════════════════════════════════════════════════════════ */
'use strict';

/* ─── Helpers pentru tier ─── */
function premiumGetTier() {
  // Aplicația Android: sursa de adevăr e Google Play Billing / contul (podul nativ). Build-urile de debug rămân deblocate.
  if (window.Android && typeof window.Android.isPremiumUser === 'function') {
    try { return window.Android.isPremiumUser() ? 'premium' : 'free'; } catch (e) { return 'free'; }
  }
  // Versiunea web: nu există plată reală, deci nu se deblochează nimic local (Premium vine doar din Google Play Billing, în aplicația Android).
  return 'free';
}

function premiumSetTier() { /* dezactivat: nivelul Premium nu se mai poate seta local */ }

window.premiumGetTier = premiumGetTier;
window.premiumSetTier = premiumSetTier;

window.isPremium = function() {
    return premiumGetTier() === 'premium';
};

/* ─── Inject lock overlay pe o pagina ─── */
function premiumInjectLock(pageId, featureName) {
  const page = document.getElementById(pageId);
  if (!page) return;

  // Wrapuim continutul existent
  const wrap = document.createElement('div');
  wrap.className = 'locked-page-wrap';
  wrap.style.cssText = 'position:relative;min-height:60vh;';

  // Blur pe continut
  const inner = document.createElement('div');
  inner.style.cssText = 'filter:blur(6px) brightness(0.4);pointer-events:none;';
  while (page.firstChild) inner.appendChild(page.firstChild);
  wrap.appendChild(inner);

  // Overlay lock
  const overlay = document.createElement('div');
  overlay.className = 'premium-lock-overlay';
  overlay.innerHTML = `
    <div class="lock-icon"><i class="fa-solid fa-lock"></i></div>
    <div class="lock-title">FUNCȚIE PRO</div>
    <div class="lock-sub">
      ${featureName} este disponibil exclusiv utilizatorilor
      cu abonament <strong style="color:var(--gold)">Pro</strong>.
    </div>
    <button class="lock-upgrade-btn" onclick="openUpgradeAction('${pageId === 'page-match' ? 'sim' : 'lab'}')">
      ⚡ FĂ-ȚI UPGRADE
    </button>
    <div style="margin-top:12px;font-family:var(--f-t);font-size:13px;color:rgb(var(--n) / .7)">
      5 €/lună
    </div>
  `;
  wrap.appendChild(overlay);
  page.appendChild(wrap);
}

/* ─── Verificare si aplicare lock-uri ─── */
function premiumApplyLocks() {
  const tier = premiumGetTier();
  if (tier === 'premium') {
    // Curata orice lock existent
    document.querySelectorAll('.premium-lock-overlay').forEach(el => {
      const wrap = el.closest('.locked-page-wrap');
      if (wrap) {
        const page = wrap.parentElement;
        const inner = wrap.querySelector('div');
        if (inner) {
          inner.style.filter = '';
          inner.style.pointerEvents = '';
          while (inner.firstChild) page.appendChild(inner.firstChild);
        }
        wrap.remove();
      }
    });
    return;
  }
  // Free: lock LAB si SIM
  const labPage   = document.getElementById('page-lab');
  const matchPage = document.getElementById('page-match');
  if (labPage   && labPage.children.length   > 0 && !labPage.querySelector('.premium-lock-overlay'))
    premiumInjectLock('page-lab',   'Laboratorul Statistic (Dixon-Coles, Monte Carlo, EV)');
  if (matchPage && matchPage.children.length > 0 && !matchPage.querySelector('.premium-lock-overlay'))
    premiumInjectLock('page-match', 'Simulatorul de Meci DSS (Motor Stocastic Avansat)');
}

/* ─── Scroll catre planuri in pagina Profil ─── */
window.premiumScrollToPlans = function () {
  setTimeout(() => {
    const el = document.getElementById('premium-plans-section');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 400);
};

/* ─── Simulare activare abonament ─── */
window.premiumActivate = function (plan) {
  // Dacă suntem în aplicația Android, folosim Google Play Billing
  if (window.Android && typeof window.Android.purchasePremium === 'function') {
    window.Android.purchasePremium();
    return;
  }

  // Varianta web/browser: abonamentul se plătește exclusiv prin Google Play Billing (aplicația Android).
  const m = 'Abonamentul Pro se activează doar din aplicația Android, prin Google Play. Pe web nu se poate activa.';
  if (typeof showMsgToast === 'function') showMsgToast(m, 'error'); else alert(m);
};

/* ─── Hook pe buildLabUI / buildMatchUI pentru a aplica lock-urile dupa build ─── */
function premiumHookBuilders() {
  const origLab   = window.buildLabUI;
  const origMatch = window.buildMatchUI;

  if (typeof origLab === 'function' && !origLab._premiumHooked) {
    window.buildLabUI = function () {
      origLab.apply(this, arguments);
      setTimeout(() => premiumApplyLocks(), 50);
    };
    window.buildLabUI._premiumHooked = true;
  }
  if (typeof origMatch === 'function' && !origMatch._premiumHooked) {
    window.buildMatchUI = function () {
      origMatch.apply(this, arguments);
      setTimeout(() => premiumApplyLocks(), 50);
    };
    window.buildMatchUI._premiumHooked = true;
  }
}

/* ─── Injectare sectiune planuri in pagina Profil ─── */
function premiumBuildPlansSection(tier) {
  return `
    <div id="premium-plans-section" class="profile-section" style="margin-bottom:0">
      <div class="profile-section-title">ABONAMENT</div>
      <div class="premium-upgrade-card">
        <div class="premium-card-title">
          ${tier === 'premium' ? '⚡ CONT PRO ACTIV' : '⚡ FĂ-ȚI UPGRADE'}
        </div>
        <div class="premium-card-sub">
          ${tier === 'premium'
            ? 'Ai acces complet la toate funcțiile avansate rGdbet.'
            : 'Deblochează Laboratorul, Simulatorul de meci și biletele nelimitate.'}
        </div>
        <div class="premium-features">
          <div class="premium-feature"><i class="fa-solid fa-check-circle"></i> Laborator Statistic (Dixon-Coles + Monte Carlo)</div>
          <div class="premium-feature"><i class="fa-solid fa-check-circle"></i> Simulator de Meci DSS Avansat</div>
          <div class="premium-feature"><i class="fa-solid fa-check-circle"></i> Analiză EV + Kelly Fraction</div>
          <div class="premium-feature"><i class="fa-solid fa-check-circle"></i> Bilete nelimitate</div>
          <div class="premium-feature"><i class="fa-solid fa-check-circle"></i> Bifă de abonat în Social</div>
        </div>
        ${tier === 'premium' ? `
          <div style="text-align:center;padding:8px 0">
            <span style="font-family:var(--f-t);font-size:13px;color:var(--gold);letter-spacing:normal">
              ✓ PRO ACTIV
            </span>
          </div>
        ` : `
          <div class="premium-plans">
            <div class="premium-plan recommended" data-plan="monthly" onclick="premiumActivate('monthly')">
              <div class="premium-plan-name">LUNAR</div>
              <div class="premium-plan-price">5 €</div>
              <div class="premium-plan-period">/ lună</div>
            </div>
          </div>
          <div style="margin-top:10px;font-size:13px;line-height:1.4;color:rgb(var(--n) / .7)">
            Instrument de analiză și simulare — nu este joc de noroc și nu plasează pariuri. 18+. Plata se face prin Google Play; poți anula oricând.
          </div>
        `}
      </div>
    </div>
  `;
}
window.premiumBuildPlansSection = premiumBuildPlansSection;

/* ─── INIT ─── */
window.onPremiumStatusChanged = function(isPremium) {
  log("Premium status changed from Android:", isPremium);
  premiumApplyLocks();
  if (typeof window.rgUpgradeRefresh === 'function') window.rgUpgradeRefresh();   // butonul și fereastra Premium arată starea nouă

  // Re-build profil dacă e necesar
  if (typeof buildProfilePage === 'function') {
    buildProfilePage();
  }
};

function premiumInit() {
  // Hook pe builderi (poate nu sunt inca disponibili)
  let attempts = 0;
  const iv = setApexInterval(() => {
    attempts++;
    premiumHookBuilders();
    if ((window.buildLabUI && window.buildLabUI._premiumHooked) &&
        (window.buildMatchUI && window.buildMatchUI._premiumHooked)) {
      clearInterval(iv);
    }
    if (attempts > 30) clearInterval(iv);
  }, 300);

  // Apply locks after initial build
  setTimeout(premiumApplyLocks, 1200);
}

if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', premiumInit);
else
  premiumInit();
