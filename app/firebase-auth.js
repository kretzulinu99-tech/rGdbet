/* ═══════════════════════════════════════════════════════════════
   firebase-auth.js
   Sistem Core Firebase & Cloud Connection
   v15.3 Sovereign Cleanup
═══════════════════════════════════════════════════════════════ */

'use strict';

const FIREBASE_CONFIG = {
  apiKey:            "AIzaSyCxhvk4QcFsdP9yZdJzjvQ6uAUo1Qv7rXc",
  authDomain:        "rgdbet-rgd1495.firebaseapp.com",
  projectId:         "rgdbet-rgd1495",
  storageBucket:     "rgdbet-rgd1495.firebasestorage.app",
  messagingSenderId: "679777601888",
  appId:             "1:679777601888:android:e24dd003116b52681ef605",
};

let fbApp = null, fbAuth = null, fbDb = null, fbUser = null, fbReady = false;

/* Încărcare SDK: o singură încercare activă, scripturi în ordine (app → auth+firestore),
   eroare/timeout clare (promisiunea nu mai rămâne agățată) și reîncercare după 15 s. */
let _sdkP = null, _sdkNextTry = 0;
window.fbLoadSDK = function() {
  if (fbReady) return Promise.resolve();
  if (_sdkP) return _sdkP;
  if (Date.now() < _sdkNextTry) return Promise.reject(new Error('sdk-backoff'));
  _sdkP = new Promise((resolve, reject) => {
    if (FIREBASE_CONFIG.apiKey.includes('API_KEY')) { console.warn('[Firebase] Config demo activat.'); resolve(); return; }
    // SDK-ul e inclus în aplicație (vendor/firebase) ca să funcționeze și când CDN-ul e inaccesibil; CDN-ul rămâne rezervă.
    const LOCAL = 'vendor/firebase/';
    const CDN = 'https://www.gstatic.com/firebasejs/10.12.0/';
    const added = [];
    let settled = false, timer = null;
    const fail = (why) => {
      if (settled) return; settled = true; clearTimeout(timer);
      added.forEach(n => { try { n.remove(); } catch (e) {} });
      _sdkP = null; _sdkNextTry = Date.now() + 15000;
      reject(new Error(why));
    };
    const finish = () => {
      if (settled) return;
      try {
        fbApp = (firebase.apps && firebase.apps.length) ? firebase.app() : firebase.initializeApp(FIREBASE_CONFIG);
        fbAuth = firebase.auth();
        fbDb = firebase.firestore();
        fbReady = true;
        fbAuth.onAuthStateChanged(user => { fbUser = user; });
        settled = true; clearTimeout(timer); _sdkP = null;
        resolve();
      } catch (e) { fail((e && e.message) || 'sdk-init'); }
    };
    const loadFrom = (base, file) => new Promise((res, rej) => {
      const sc = document.createElement('script');
      sc.src = base + file; sc.async = true;
      sc.onload = () => res();
      sc.onerror = () => { try { sc.remove(); } catch (e) {} rej(new Error('sdk-load:' + file)); };
      added.push(sc); document.head.appendChild(sc);
    });
    const load = (file) => loadFrom(LOCAL, file).catch(() => loadFrom(CDN, file));
    timer = setTimeout(() => fail('sdk-timeout'), 20000);
    const have = () => window.firebase && firebase.auth && firebase.firestore;
    if (have()) { finish(); return; }
    (window.firebase && firebase.initializeApp ? Promise.resolve() : load('firebase-app-compat.js'))
      .then(() => Promise.all([
        (window.firebase && firebase.auth) ? Promise.resolve() : load('firebase-auth-compat.js'),
        (window.firebase && firebase.firestore) ? Promise.resolve() : load('firebase-firestore-compat.js')
      ]))
      .then(finish)
      .catch(e => fail((e && e.message) || 'sdk-load'));
  });
  return _sdkP;
};

// NOTE: Functiile de Sharing au fost mutate in social.js (v11.0 Unification)
