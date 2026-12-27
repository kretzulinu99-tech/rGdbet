/* entitlements.js — gating separat de UI-ul de upgrade.
   Nu schimbă premiumGetTier() (deblocarea de test rămâne controlată în premium.js). */
(function () {
  'use strict';
  var FREE_TICKETS_PER_MONTH = 20;

  window.rgEntitlements = {
    limits: { freeTicketsPerMonth: FREE_TICKETS_PER_MONTH },
    /* true numai când totul e deblocat FĂRĂ abonament (build de debug); un abonat primește false */
    isTestUnlock: function () {
      try { return !!(window.Android && typeof window.Android.isTestUnlock === 'function' && window.Android.isTestUnlock()); } catch (e) { return false; }
    },
    can: function (feature) {
      return typeof window.isPremium === 'function' ? window.isPremium() : false;
    },
    /* Deschide ecranul de upgrade pre-poziționat pe funcția care a atins limita */
    requestUpgrade: function (feature) {
      if (typeof window.openUpgradeModal === 'function') window.openUpgradeModal(feature || 'general');
      else if (typeof window.openUpgradeAction === 'function') window.openUpgradeAction();
    }
  };
})();
