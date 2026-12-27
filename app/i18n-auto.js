/* ═══ i18n-auto.js — traducere automată pentru ORICE text nou din aplicație ═══
   Completează dicționarul manual (i18n.js): ce nu e în dicționar se traduce automat
   (sursă: româna aplicației → limba aleasă din glob), se salvează în cache pe dispozitiv
   (fiecare text se traduce o singură dată, apoi funcționează și offline) și ecranul se actualizează singur.
   Nu se traduc: conținutul utilizatorilor (mesaje, postări, comentarii, nume, bio), numere, @utilizatori, linkuri.
   Dicționarul manual rămâne prioritar. Dacă traducerea nu e disponibilă (offline), se afișează textul original. */
(function () {
  'use strict';
  var KEY = 'rgb_i18n_auto_v1';
  var MAXPER = 6000, MAXLEN = 600, CONC = 3;
  var GOOGLE = { zh: 'zh-CN' };
  var UGC = '[data-no-i18n],[data-ugc],[contenteditable],.sf-text,.soc-comment-text,.soc-comment-author,.soc-post-author,.soc-pick-name,.soc-ticket-body,' +
    '.msg-bubble,.msg-preview-text,.msg-username,.prof-display-name,.prof-user-tag,.rgb-bio-pub,.rgb-bio-card .rgb-bio-txt,.event-item-name,.typing-bubble,.chat-ticket-mini .t-event';

  var cache = {}, dirty = false, saveT = null, applyT = null;
  try { cache = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { cache = {}; }

  var queue = {}, active = 0, pausedUntil = 0, fails = 0, inflight = {};

  function save() {
    if (!dirty || saveT) return;
    saveT = setTimeout(function () { saveT = null; dirty = false; try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) { /* plin: ignorăm */ } }, 1200);
  }
  function scheduleApply() {
    if (applyT) return;
    applyT = setTimeout(function () { applyT = null; try { if (window.I18N && I18N.apply) I18N.apply(); } catch (e) {} }, 250);
  }

  /* numerele devin {1},{2}… ca textul-șablon să fie același indiferent de valori */
  var NUM = /\d+(?:[.,:]\d+)*/g;
  function templ(core) {
    var nums = [];
    var t = core.replace(NUM, function (m) { nums.push(m); return '{' + nums.length + '}'; });
    return { t: t, nums: nums };
  }
  function fill(out, nums) {
    for (var i = 0; i < nums.length; i++) out = out.split('{' + (i + 1) + '}').join(nums[i]);
    return out;
  }
  function eligible(core) {
    if (core.length < 2 || core.length > MAXLEN) return false;
    if ((core.match(/\p{L}/gu) || []).length < 2) return false;           // fără litere (numere, simboluri)
    if (/^[@#]/.test(core) || /^https?:|^www\.|@\S+\.\S+/i.test(core)) return false; // @user, linkuri, emailuri
    if (/^[A-Za-z0-9_.-]{3,24}$/.test(core) && !/\s/.test(core) && /\d|_/.test(core)) return false; // username-uri/coduri
    return true;
  }
  function blocked(el) {
    try { return !!(el && el.closest && el.closest(UGC)); } catch (e) { return false; }
  }

  function get(src, lang, el) {
    if (!lang || lang === 'ro') return src;
    if (el && blocked(el)) return src;
    if (window.rgAcelasi && rgAcelasi(src, lang)) return src;
    var lead = src.match(/^\s*/)[0], trail = src.match(/\s*$/)[0];
    var core = src.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
    if (!eligible(core)) return src;
    var tp = templ(core), c = cache[lang];
    if (c && Object.prototype.hasOwnProperty.call(c, tp.t)) return lead + fill(c[tp.t], tp.nums) + trail;
    enqueue(tp.t, lang);
    return src;
  }

  function enqueue(t, lang) {
    var k = lang + '\u0001' + t;
    if (queue[k] || inflight[k]) return;
    var c = cache[lang]; if (c && Object.keys(c).length > MAXPER) return;
    queue[k] = { t: t, lang: lang };
    pump();
  }

  function pump() {
    if (Date.now() < pausedUntil) { setTimeout(pump, pausedUntil - Date.now() + 50); return; }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    var keys = Object.keys(queue);
    while (active < CONC && keys.length) {
      var k = keys.shift(), job = queue[k]; delete queue[k]; inflight[k] = 1; active++;
      run(k, job);
    }
  }

  /* mai multe puncte de acces: dacă unul refuză/limitează, trecem automat la următorul */
  var EP = [
    { u: function (tl, q) { return 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=ro&tl=' + tl + '&dt=t&q=' + q; },
      p: function (j) { return (j && j[0] || []).map(function (x) { return x && x[0] || ''; }).join(''); } },
    { u: function (tl, q) { return 'https://translate.googleapis.com/translate_a/t?client=gtx&sl=ro&tl=' + tl + '&dt=t&q=' + q; },
      p: function (j) { return Array.isArray(j) ? (Array.isArray(j[0]) ? j[0][0] : j[0]) : ''; } },
    { u: function (tl, q) { return 'https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=ro&tl=' + tl + '&q=' + q; },
      p: function (j) { return Array.isArray(j) ? (Array.isArray(j[0]) ? j[0][0] : j[0]) : ''; } }
  ];
  var ep = 0, lastErr = '';

  function run(k, job) {
    var ctl = ('AbortController' in window) ? new AbortController() : null;
    var to = setTimeout(function () { if (ctl) ctl.abort(); }, 9000);
    var E = EP[ep % EP.length];
    fetch(E.u(encodeURIComponent(GOOGLE[job.lang] || job.lang), encodeURIComponent(job.t)), ctl ? { signal: ctl.signal } : undefined).then(function (r) {
      if (!r.ok) throw new Error('http' + r.status);
      return r.json();
    }).then(function (j) {
      var out = String(E.p(j) || '').trim();
      var ok = !!out;
      var m = job.t.match(/\{\d+\}/g) || [];
      for (var i = 0; ok && i < m.length; i++) if (out.split(m[i]).length - 1 !== 1) ok = false; // numerele trebuie păstrate
      (cache[job.lang] = cache[job.lang] || {})[job.t] = ok ? out : job.t; // la eșec de format păstrăm originalul (fără reîncercări)
      dirty = true; save(); fails = 0; scheduleApply();
    }).catch(function (e) {
      lastErr = String(e && e.message || e);
      ep++; fails++;                                   // următorul punct de acces
      pausedUntil = Date.now() + Math.min(60000, 3000 * Math.pow(2, Math.min(fails, 4)));
      queue[k] = job;                                  // reîncercăm
      if (fails === 1 || fails % 10 === 0) console.warn('[i18n-auto] traducere indisponibilă (' + lastErr + '), reîncerc…');
    }).then(function () {
      clearTimeout(to); delete inflight[k]; active--; setTimeout(pump, 40);
    });
  }

  window.addEventListener('online', function () { pausedUntil = 0; fails = 0; pump(); });

  /* plasă de siguranță: la intervale mici și la revenirea în aplicație, re-verificăm tot ecranul */
  function curL() { try { return (window.I18N && I18N.lang && I18N.lang()) || 'ro'; } catch (e) { return 'ro'; } }
  setInterval(function () { if (!document.hidden && curL() !== 'ro' && window.I18N && I18N.apply) { try { I18N.apply(); } catch (e) {} } }, 4000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { pausedUntil = 0; pump(); scheduleApply(); } });
  window.addEventListener('pageshow', scheduleApply);

  window.I18N_AUTO = {
    debug: function () { return { endpoint: ep % EP.length, lastError: lastErr, pending: Object.keys(queue).length, active: active, fails: fails, stats: this.stats() }; },
    get: get,
    clear: function () { cache = {}; dirty = true; save(); scheduleApply(); },
    stats: function () { var o = {}; Object.keys(cache).forEach(function (l) { o[l] = Object.keys(cache[l]).length; }); return o; },
    pending: function () { return Object.keys(queue).length + active; }
  };
})();
