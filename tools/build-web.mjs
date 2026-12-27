/* Construiește versiunea web a aplicației în public/app din aceleași surse ca aplicația Android, apoi paginile site-ului (build-site.mjs).
   Rulează singur înainte de `firebase deploy --only hosting` (firebase.json → predeploy). Manual: node tools/build-web.mjs */
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
import vm from 'vm';
import CFG from '../web/site/config.mjs';
import { foaie, cod } from './unifica.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'app/src/main/assets'), WEB = path.join(ROOT, 'web'), OUT = path.join(ROOT, 'public/app');
const SKIP = new Set(['splash_video.mp4', 'privacy.html', 'termeni.html', 'data-deletion.html', 'upgrade/README.txt',
  'rGdbet_bg.webp', 'simulator_bg.webp', 'addbet_bg.webp', 'social_bg.webp', 'vendor/fonts.css', 'vendor/fonts-themes.css']);
const FONTURI = /^vendor\/fonts\//;                                // aplicația web folosește fonturile site-ului, din public/assets
/* foile de stil ale aplicației, în ordinea din index.html; cele de decor (meniu, scene, teme) sunt înlocuite de scena comună și de meniul din web/stil */
const STIL_APP = ['style', 'profile-futuro', 'ugc-safety', 'goal-3d', 'cal-3d', 'messages-futuro', 'home-text', 'lab-futuro', 'sim-futuro', 'upgrade', 'info'], STIL_SCOS = ['nav-neon', 'themes-futuro', 'themes-scenes', 'themes-premium3', 'profile-season', 'grafic-profit'];   // grafic-profit = copia pentru telefon a lui web/stil/grafic.css
const STIL_WEB = ['tokens', 'baza', 'asezare', 'scena', 'cont', 'carduri', 'acasa', 'grafic', 'bilete', 'lab', 'social', 'mesaje', 'profil', 'ferestre', 'premium', 'viu', 'lumini', 'holo', 'calendar', 'intrare'];
const JS_WEB = ['texte', 'motion', 'scena', 'layout-shell', 'lumini', 'holo', 'calendar-neon', 'sport-cards', 'dialoguri', 'auth-continuity', 'intrare', 'rezultate'];   // web/js → un singur web-app.js, după scripturile aplicației

fs.rmSync(OUT, { recursive: true, force: true, maxRetries: 20, retryDelay: 150 });   // în Windows un fișier poate fi deschis o clipă de server sau de antivirus
const files = [];
const walk = (dir, rel = '') => fs.readdirSync(dir, { withFileTypes: true }).forEach(e => {
  const r = rel + e.name;
  if (e.isDirectory()) return walk(path.join(dir, e.name), r + '/');
  if (!SKIP.has(r) && !FONTURI.test(r) && !(/\.css$/.test(r) && !r.includes('/'))) files.push(r);
});
walk(SRC);
for (const f of files) { const to = path.join(OUT, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(SRC, f), to); }
/* partea web: boot.js rulează înaintea aplicației, app.js (toate modulele din web/js), shell.js și premium.js după ea */
const JS = { boot: ['boot.js'], app: JS_WEB.map(n => `js/${n}.js`), shell: ['shell.js'], premium: ['premium.js'] };
for (const n in JS) { fs.writeFileSync(path.join(OUT, `web-${n}.js`), JS[n].map(f => fs.readFileSync(path.join(WEB, f), 'utf8').replace(/\r\n/g, '\n')).join('\n')); files.push(`web-${n}.js`); }

/* fiecare înlocuire trebuie să găsească exact un loc, altfel construcția se oprește */
const swap = (s, a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`index.html/sw.js: „${String(a).slice(0, 60)}” găsit de ${n} ori`); return s.replace(a, () => b); };
const edit = (f, ...pairs) => { const p = path.join(OUT, f); let s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'); for (const [a, b] of pairs) s = swap(s, a, b); fs.writeFileSync(p, s); };
/* foile de stil pe care scripturile le adaugă singure în pagină: aceeași paletă, același strat */
const stilScript = f => { const p = path.join(OUT, f); let n = 0; const s = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n').replace(/\.textContent =\s*(`[^`]*`|'(?:[^'\\\n]|\\.)*'(?:\s*\+\s*'(?:[^'\\\n]|\\.)*')*|css);/g, (m, x) => { if (x !== 'css' && !/[{][^}]*[:]/.test(x)) return m; n++; return x === 'css' ? ".textContent = '@layer app{' + css + '}';" : '.textContent = ' + JSON.stringify(`@layer app{${foaie(vm.runInNewContext(x))}}`) + ';'; }); if (n !== 1) throw new Error(`${f}: ${n} foi de stil găsite`); fs.writeFileSync(p, s); };
/* setările site-ului ajung în aplicație; biletele partajate din browser trimit la versiunea web */
edit('web-premium.js', ["{ activ: false, googlePlay: '', pret: '' }", JSON.stringify({ activ: CFG.premiumPeWeb === true, googlePlay: CFG.googlePlay, pret: CFG.pret })]);
/* imaginile comune cu site-ul stau un an în memoria browserului, deci adresa lor poartă amprenta conținutului */
const asset = n => `../assets/${n}?v=${crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'public/assets', n))).digest('hex').slice(0, 10)}`;
/* scena vie de la conectare: scriptul și imaginile ei au o amprentă comună */
const scena = crypto.createHash('sha256'); [path.join(ROOT, 'public/assets/stadion.js'), ...fs.readdirSync(path.join(ROOT, 'public/assets/scena')).sort().map(f => path.join(ROOT, 'public/assets/scena', f))].forEach(f => scena.update(fs.readFileSync(f)));
{ const p = path.join(OUT, 'web-app.js'); fs.writeFileSync(p, `window.RG_STADION = '../assets/stadion.js?v=${scena.digest('hex').slice(0, 10)}';\n` + fs.readFileSync(p, 'utf8')); }
/* un singur fișier de stil, în straturi: Font Awesome, foile aplicației trecute prin aceeași paletă (unifica.mjs), apoi web/stil.
   Regulile !important din stratul „fort” câștigă și în fața stilurilor scrise de scripturi direct pe elemente. */
const cssApp = fs.readdirSync(SRC).filter(f => f.endsWith('.css')).map(f => f.slice(0, -4)).filter(f => !STIL_APP.includes(f) && !STIL_SCOS.includes(f));
if (cssApp.length) throw new Error('foi de stil noi în aplicație, de adăugat în build-web.mjs: ' + cssApp);
const citeste = (dir, n) => fs.readFileSync(path.join(dir, n + '.css'), 'utf8').replace(/\r\n/g, '\n');
const fa = fs.readFileSync(path.join(SRC, 'vendor/fa/all.min.css'), 'utf8').replace(/url\(webfonts\//g, 'url(vendor/fa/webfonts/').replace(/,url\([^)]*\.ttf\) format\("truetype"\)/g, '');
const web = STIL_WEB.map(n => citeste(path.join(WEB, 'stil'), n)).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '\n').replace(/\.\.\/assets\/([\w./-]+)/g, (_, n) => asset(n));
/* fonturile și regulile @layer fort din web/stil rămân la nivelul de sus; restul intră în stratul „web” */
fs.writeFileSync(path.join(OUT, 'web-stil.css'), `@layer fort,fa,app,web;\n@layer fa{${fa}}\n@layer app{${STIL_APP.map(n => foaie(citeste(SRC, n))).join('\n')}}\n${web}`);
files.push('web-stil.css');
/* notificările poartă coroana rGdbet, nu o pictogramă cerută de la alt site */
const noIcon = s => { const p = s.split('https://cdn-icons-png.flaticon.com/512/5971/5971593.png'); if (p.length !== 3) throw new Error('pictograma notificărilor: format neașteptat'); return p.join(asset('icon-192.png')); };
{ const p = path.join(OUT, 'notifications.js'); fs.writeFileSync(p, noIcon(fs.readFileSync(p, 'utf8'))); }
edit('social-feed.js', ["function ticketHtml(t, postId) {\n", "function ticketHtml(t, postId) {\n    if (window.rgTicketHtml) return rgTicketHtml(t);   // biletul cu cotor, ca în pagina Bilete\n"], ["const SHARE_BASE = 'https://kretzulinu99-tech.github.io/rGdbet/';", `const SHARE_BASE = '${CFG.adresa}/app/';`]);
/* ── legăturile dintre scripturile aplicației și partea web; fiecare text înlocuit trebuie să existe exact o dată ── */
edit('user-data.js',                                              // conectarea se face pe loc, fără reîncărcarea paginii (auth-continuity.js)
  ["if (changed) setTimeout(function () { location.reload(); }, 60);", "if (changed) { blocked = false; window.rgWebHydrate(); flush(active()); }   // blocajul dintre conturi îl ridica reîncărcarea paginii"],
  ['rgb_blocked_users: 1, rgb_blocked_synced: 1', 'rgb_blocked_users: 1, rgb_blocked_synced: 1, rgb_kit: 1, rgb_weather: 1']);
edit('script.js',                                                 // înclinarea cardurilor o face motion.js, într-o singură buclă
  ["document.addEventListener('mousemove', (e) => {", '(() => {})((e) => {'], ["document.addEventListener('touchmove', (e) => {", '(() => {})((e) => {'],
  ["paginatedBets.forEach(b => {\n          let actionDockHtml = '';", "paginatedBets.forEach(b => {\n          if (window.rgTicketCard) { container.appendChild(rgTicketCard(b)); return; }\n          let actionDockHtml = '';"],
  ['const itemsPerPage = 5;', 'const itemsPerPage = 8;'],
  ['<span class="fs-badge fs-w">W</span>', "<span class=\"fs-badge fs-w\">${currentLang === 'ro' ? 'C' : 'W'}</span>"], ['<span class="fs-badge fs-l">L</span>', "<span class=\"fs-badge fs-l\">${currentLang === 'ro' ? 'P' : 'L'}</span>"],
  ['if (!el || _isWRRolling) return;\n        _isWRRolling = true;\n\n        const duration = 2000;', "if (!el || el._tinta === target) return;   // valoarea e deja pe ecran\n        el._tinta = target; const tok = el._tok = (el._tok || 0) + 1; if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = target + suffix; return; }\n        const duration = 900;"],
  ['const elapsed = currentTime - startTime;\n          const progress = Math.min(elapsed / duration, 1);\n\n          // easeOutQuart', 'if (el._tok !== tok) return;\n          const elapsed = currentTime - startTime;\n          const progress = Math.min(elapsed / duration, 1);\n\n          // easeOutQuart'],
  ['const val = parseInt(totalWr.textContent) || 0;\n        animateCounter', 'const val = totalWr._tinta || 0; totalWr._tinta = null;\n        animateCounter'], ["totalP.style.fontSize = fs + 'px';", '']);
edit('i18n.js',                                                   // textele se aranjează înainte să apară pe ecran, fără licărire
  ['if (out !== cur) node.nodeValue = out;\n    st.out = out; textState.set(node, st);', 'if (window.rgCase) out = rgCase(out, el);\n    if (out !== cur) node.nodeValue = out;\n    st.out = out; textState.set(node, st);'],
  ["if (out === st.src && window.I18N_AUTO) out = I18N_AUTO.get(st.src, lang, el);\n      if (out !== cur) el.setAttribute(a, out);", "if (out === st.src && window.I18N_AUTO) out = I18N_AUTO.get(st.src, lang, el);\n      if (window.rgCase) out = rgCase(out, el);\n      if (out !== cur) el.setAttribute(a, out);"],
  ['timer = setTimeout(() => {\n      timer = null;', 'timer = 1; queueMicrotask(() => {\n      timer = null;'], ['      observe();\n    }, 30);', '      observe();\n    });']);
edit('profile-viewer.js', ['>ELITE PROFILE<', '>Profil<']);                // profilul altcuiva nu e „Profilul tău”
edit('themes.js', ['const map = (theme.deco && theme.deco.nav) || null;', 'const map = null;   // pe web pictogramele meniului sunt aceleași în toate temele']);
edit('theme-engine.js',                                           // tema schimbă lumina scenei, fără uși, flăcări și explozii la fiecare clic
  ["if (busy || !TT[id] || getLevel() === 'off' || id === currentId()) { raw(id); fxOnTheme(id); return; }", '{ raw(id); fxOnTheme(id); return; }'], ['const id = currentId(), b = BURST[id];', 'const id = currentId(), b = null;']);
edit('themes-premium3.js',                                        // temele premium își schimbă aspectul doar pe telefon; pe web rămân în listă, ca tema aleasă acolo să nu fie înlocuită la sincronizare
  ['function checkRevert() {\n', 'function checkRevert() {\n    return;   // pe web abonamentul nu se vede mereu: revenirea la Neon ar ajunge prin cont și pe telefon\n'],
  ['function init() { mountWanted(); register();', 'function init() { register();']);     // stelele din bara de sus țin de foaia de stil a telefonului
edit('profile-season.js',                                         // zăpada și petalele cad în scena comună (scena.js)
  ['function shouldRun() { return cur !==', 'function shouldRun() { return false && cur !=='], ['  function ensureLayer() {\n    if (layer) return;', "  function ensureLayer() {\n    if (!layer) { layer = document.createElement('div'); cv = document.createElement('canvas'); ctx = cv.getContext('2d'); }\n    return;"]);
/* graficul profitului are pe web desenul lui (web/js/grafic-profit.js): o singură curbă de lumină, fără coloanele biletelor din aplicația de pe telefon */
fs.writeFileSync(path.join(OUT, 'profit-3d.js'), fs.readFileSync(path.join(WEB, 'js/grafic-profit.js'), 'utf8').replace(/\r\n/g, '\n'));
edit('simulator.js',                                              // graficul golurilor într-o singură culoare, cu scorul cel mai probabil aprins; gazdele, egalul și oaspeții cu aceleași culori ca în formular
  ["    if (i <= 1) return 'rgba(255,51,102,0.7)';\n    if (i === 2) return 'rgba(255,204,0,0.7)';\n    return 'rgba(0,200,255,0.7)';", "    var ac = getComputedStyle(document.documentElement).getPropertyValue('--a').trim().split(/\\s+/).join(',');\n    return 'rgba(' + ac + (v === Math.max.apply(null, dist) ? ',0.95)' : ',0.4)');"],
  ["borderColor: colors.map(c => c.replace('0.7','1')),\n        borderWidth: 1,", 'borderWidth: 0,'], ["font: { family: 'Rajdhani', size: 12 } }, grid: { color: 'rgba(255,255,255,0.05)' }", "font: { family: 'Rajdhani', size: 14, weight: 600 } }, grid: { display: false }"], ["font: { family: 'Rajdhani', size: 11 }, callback: v => v + '%'", "font: { family: 'Rajdhani', size: 13, weight: 600 }, maxTicksLimit: 5, callback: v => v + '%'"],
  ['s.h > s.a ? `rgba(0,200,255,${alpha})` : s.h < s.a ? `rgba(255,51,102,${alpha})` : `rgba(255,204,0,${alpha})`', "s.h > s.a ? `rgb(var(--a) / ${alpha})` : s.h < s.a ? `rgb(255 138 82 / ${alpha})` : `rgb(169 187 226 / ${alpha})`"]);
/* biblioteca 3D (aproape 1 MB) nu se mai descarcă la ecranul de conectare, ci abia când se deschide contul */
edit('script.js', ['document.head.appendChild(sc);', "if (document.documentElement.dataset.stare !== 'login') document.head.appendChild(sc);\n        else window.addEventListener('rg-stare', function f(e) { if (e.detail === 'login') return; window.removeEventListener('rg-stare', f); document.head.appendChild(sc); });"]);
/* biletele pe web (limita lunară, zilele locale și moneda sunt în codul comun) */
edit('script.js',
  [`try { renderStatsOnly(); } catch(e) { console.error("Stats error", e); }`, `const camp = document.getElementById('stake'); if (camp) camp.placeholder = 'Miză (' + getCurrency() + ')';
          try { renderStatsOnly(); } catch(e) { console.error("Stats error", e); }`],
  /* pagina următoare din listă: titlul vechi nu mai există pe web */
  [`document.querySelector('[data-i18n="active_hist"]').scrollIntoView({ behavior: 'smooth' });`, "document.getElementById('betsContainer').scrollIntoView({ behavior: 'smooth', block: 'start' });"]
);
edit('script.js',                                                 // culorile sporturilor, din aceeași paletă
  ["borderColor: ['#00ff88', '#00c8ff', '#ffcc00', '#bf5fff'],", "borderColor: ['#39d98a', '#22c4f0', '#ffcc00', '#a898ff'],"], ["updateSportChart3D(data.labels, data.datasets[0].data, ['#00ff88', '#00c8ff', '#ffcc00', '#bf5fff'])", "updateSportChart3D(data.labels, data.datasets[0].data, ['#39d98a', '#22c4f0', '#ffcc00', '#a898ff'])"],
  ["'rgba(0, 255, 136, 0.6)', // Green\n              'rgba(0, 200, 255, 0.6)', // Blue\n              'rgba(255, 204, 0, 0.6)',  // Gold\n              'rgba(191, 95, 255, 0.6)'  // Purple", "'#39d98a', '#22c4f0', '#ffcc00', '#a898ff'"]);
edit('upgrade.js',                                                // primul pas: doar pentru un cont fără bilete, sus pe prima pagină, nu peste conținut
  ["if (localStorage.getItem('rg_onboarded')) return;", "if (localStorage.getItem('rg_onboarded') || (localStorage.getItem('rgb_bets') || '[]').length > 2) return;"],
  ["if (document.body.classList.contains('splash-active') || document.getElementById('rg-up')) return;", "if (document.documentElement.dataset.stare === 'login' || document.getElementById('rg-up')) { tries--; return; } if ((localStorage.getItem('rgb_bets') || '[]').length > 2) return clearInterval(iv);"],
  ["document.body.appendChild(o);\n      requestAnimationFrame(function () { o.classList.add('rg-in'); });", "document.getElementById('page-home').prepend(o);\n      requestAnimationFrame(function () { o.classList.add('rg-in'); });"]);
edit('upgrade.js', ["t('Date locale', 'Local data')", "t('Același cont pe telefon', 'Same account on your phone')"]);      // pe web, contul ține biletele la fel pe toate dispozitivele
edit('social.js', ["if (kind === 'emoji') return", "if (kind === 'emoji' && av !== '👤') return"], ['<div class="avatar-placeholder">👤</div>', '<div class="avatar-placeholder"><i class="fa-solid fa-user"></i></div>']);
for (const f of ['streak-mode.js', 'streak-theme.js', 'streak-effects.js', 'bio.js', 'bh-info.js']) stilScript(f);
/* stilurile scrise direct în șirurile din scripturi trec prin aceeași paletă; ce iese trebuie să rămână JavaScript valid */
for (const f of files.filter(f => /^[\w-]+\.js$/.test(f) && !/^web-|^sw\.js$/.test(f))) { const p = path.join(OUT, f), a = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n'), b = cod(a); try { new vm.Script(b, { filename: f }); } catch (e) { throw new Error(f + ': ' + e.message); } fs.writeFileSync(p, b); }

/* ── reparațiile din auditul din 26.12.2026 care țin doar de versiunea web ── */
const reparate = new Set();
const repara = (f, ...perechi) => { edit(f, ...perechi); reparate.add(f); };
/* calculele (retragere, cashout, câștigate/pierdute) sunt în codul comun: app/src/main/assets */
repara('script.js',
  /* butonul de profil apare doar pentru cine are cont */
  ["if (topUserBtn) topUserBtn.style.display = 'flex';", "if (topUserBtn && typeof getCurrentUser === 'function' && getCurrentUser()) topUserBtn.style.display = 'flex';"]);
/* un vizitator nu mai primește pe ascuns un cont anonim; rămâne doar pentru un bilet deschis dintr-un link partajat */
repara('social-feed.js',
  ['if (!fbAuth.currentUser) {\n        await Promise.race([fbAuth.signInAnonymously()', 'if (!fbAuth.currentUser && (me() || /[?&]share=/.test(location.search))) {\n        await Promise.race([fbAuth.signInAnonymously()'],
  ["const page = document.getElementById('page-social'); if (!page) return;\n", "const page = document.getElementById('page-social'); if (!page) return;\n    if (!me()) { page.innerHTML = '<div class=\"soc-action-bar\"></div><div class=\"form-card soc-vizitator\"><p>Intră în cont ca să vezi noutățile și ceilalți utilizatori.</p><button type=\"button\" class=\"main-btn\" onclick=\"authShowScreen()\">Intră în cont</button></div>'; return; }\n"]);
repara('messages.js', ['if (!fbAuth.currentUser) await Promise.race([fbAuth.signInAnonymously()', 'if (!fbAuth.currentUser && getCurrentUser()) await Promise.race([fbAuth.signInAnonymously()']);
/* un cuvânt tradus la fel („Simulator”) nu mai e trimis la traducerea automată, care îl strica */
repara('i18n-auto.js', ["if (!lang || lang === 'ro') return src;\n    if (el && blocked(el)) return src;", "if (!lang || lang === 'ro') return src;\n    if (el && blocked(el)) return src;\n    if (window.rgAcelasi && rgAcelasi(src, lang)) return src;"]);
/* stilurile Premium sunt deja în web-stil.css */
repara('upgrade.js', ['\n    document.head.appendChild(l);\n  }\n\n  /* ───────── plata', '\n  }\n\n  /* ───────── plata']);
for (const f of reparate) { try { new vm.Script(fs.readFileSync(path.join(OUT, f), 'utf8'), { filename: f }); } catch (e) { throw new Error(f + ' după reparații: ' + e.message); } }

let ver = '@@VER@@';                                              // amprenta întregii construcții, calculată la final
let h = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
h = swap(h, 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no', 'width=device-width, initial-scale=1.0');
h = swap(h, '<script src="vendor/chart.umd.min.js"></script>', `<link rel="icon" href="${asset('icon.svg')}" type="image/svg+xml">\n  <script src="web-boot.js?v=${ver}"></script>\n  <script src="vendor/chart.umd.min.js"></script>`);
/* de unde are voie aplicația să încarce cod și date: propriul site, Firebase, conectarea cu Google, traducerea și sunetele */
const auth = /authDomain:\s*"([^"]+)"/.exec(fs.readFileSync(path.join(SRC, 'firebase-auth.js'), 'utf8'))[1];
const CSP = ["default-src 'self'", "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob: https:",
  "media-src 'self' data: blob: https://assets.mixkit.co", "font-src 'self' data:", `connect-src 'self' https://*.googleapis.com https://apis.google.com https://clients5.google.com https://${auth}`,
  `frame-src https://${auth}`, "worker-src 'self' blob:", "object-src 'none'", "base-uri 'self'", "form-action 'self'"].join('; ');
h = swap(h, '<meta charset="UTF-8">', `<meta charset="UTF-8">\n  <meta http-equiv="Content-Security-Policy" content="${CSP}">`);
/* titlul, descrierea și imaginea pentru linkurile trimise pe WhatsApp sau Facebook */
const ABOUT = 'Evidența și analiza biletelor tale sportive, pe telefon și pe calculator. Doar 18+.';
h = swap(h, '<title>rGdbet — Bankroll Tracker &amp; Community</title>', `<title>rGdbet, aplicația web</title>\n  <meta name="description" content="${ABOUT}">\n  <meta name="robots" content="noindex">\n  <meta name="theme-color" content="#060a14">\n  <link rel="apple-touch-icon" href="${asset('icon-180.png')}">`);
h = swap(h, '<meta property="og:title" content="rGdbet — Bankroll Tracker &amp; Community">', '<meta property="og:title" content="rGdbet: biletele tale, la vedere">\n  <meta property="og:site_name" content="rGdbet">\n  <meta name="twitter:card" content="summary_large_image">');
h = swap(h, 'content="Urmărește și partajează bilete de pariuri cu prietenii tăi."', `content="${ABOUT}"`);
h = swap(h, 'https://kretzulinu99-tech.github.io/rGdbet/rGdbet_bg.png', CFG.adresa + asset('og.jpg').slice(2));
/* linkurile din termeni arată adresa publică a site-ului */
h = h.replace(/rgdbet-rgd1495\.web\.app\/(?=(?:privacy|data-deletion)\.html)/g, new URL(CFG.adresa).host + '/');
h = h.replace(/\n\s*<link rel="stylesheet" [^>]*>/g, '');
h = swap(h, '</head>', `  <link rel="manifest" href="manifest.webmanifest">\n  <link rel="stylesheet" href="web-stil.css?v=${ver}">\n</head>`);
/* fără videoclip de pornire și fără fundaluri pe fiecare pagină: în spate stă o singură scenă, de la conectare până în cont */
const taie = (a, b, pus = '') => { const i = h.indexOf(a), j = h.indexOf(b, i); if (i < 0 || j < 0 || h.indexOf(a, i + 1) >= 0) throw new Error('index.html: nu găsesc blocul ' + a.slice(0, 50)); h = h.slice(0, i) + pus + h.slice(j); };
taie('<!-- ── ULTRA-CINEMATIC VIDEO SPLASH SCREEN ── -->', '<script>\n  // --- APEX IDENTITY GUARD');
taie('<script>\n  // HIGH-PERFORMANCE APEX SPLASH', '<div id="age-gate"', '<div id="scena" aria-hidden="true"></div>\n');
h = swap(h, 'class="theme-neon mode-standard splash-active"', 'class="theme-neon mode-standard"');
/* schimbarea paginii: imediată, cu animația din stil; fără pauza în care clicurile se pierdeau */
h = swap(h, "      prev.style.cssText = '';\n    }, 230);", "      prev.style.cssText = '';\n    }, 0);"); h = swap(h, "    next.style.cssText = 'display:block;opacity:1;';\n    _navLock = false;\n  }, 300);", "    next.style.cssText = 'display:block;opacity:1;';\n    _navLock = false;\n  }, 0);");
h = swap(h, "window.scrollTo({top:0,behavior:'smooth'});", "window.scrollTo({top:0,behavior:'instant'}); if (window.rgPage) rgPage(pageId);");
h = swap(h, '</body>', ['app', 'shell', 'premium'].map(n => `<script src="web-${n}.js?v=${ver}"></script>`).join('\n') + '\n</body>');
h = cod(h);

/* Toate scripturile vin în aceeași descărcare cu pagina: cerute pe rând, cele peste 60 de fișiere țineau prima deschidere pe loc peste 10 secunde.
   Fiecare rămâne în blocul lui <script>, în ordinea de dinainte: funcțiile comune, „use strict” și o eventuală eroare rămân ale fiecărui fișier, ceea ce o lipire cap la cap ar strica.
   Fișierele separate rămân publicate: le mai cer pagina public/cont și browserele care au încă în memorie varianta veche a paginii. */
const inPagina = new Set();
const bloc = f => {
  const a = fs.readFileSync(path.join(OUT, f), 'utf8').replace(/\r\n/g, '\n').replace(/\n\/\/# sourceMappingURL=.*\s*$/, ''), b = a.replace(/<(?=!--|\/?script)/gi, '\\x3C');      // în pagină, aceste secvențe ar închide sau ar prelungi blocul
  if (b.length !== a.length + 3 * (a.match(/<(?=!--|\/?script)/gi) || []).length) throw new Error(f + ': înlocuire neașteptată');
  try { new vm.Script(b, { filename: f }); } catch (e) { throw new Error(f + ' în pagină: ' + e.message); }
  inPagina.add(f); return `<script>${b}\n//# sourceURL=${f}\n</script>`;
};
/* biblioteca de grafice și confetti nu sunt folosite cât se desenează pagina: coboară lângă scripturile aplicației */
{ const lib = ['vendor/chart.umd.min.js', 'vendor/confetti.browser.min.js'].map(f => `<script src="${f}"></script>`); for (const l of lib) h = swap(h, l, ''); const prim = /<script src="utils\.js[^>]*><\/script>/.exec(h); if (!prim) throw new Error('index.html: utils.js'); h = swap(h, prim[0], lib.join('\n') + '\n' + prim[0]); }
h = h.replace(/<script src="([\w./-]+\.js)(?:\?v=[^"]*)?"><\/script>/g, (_, f) => bloc(f));
if (/<script[^>]+src=/.test(h) || inPagina.size < 60) throw new Error('index.html: au rămas scripturi în afara paginii');

/* instalabilă ca aplicație pe calculator, din Chrome sau Edge */
const manifest = JSON.stringify({
  name: 'rGdbet', short_name: 'rGdbet', description: 'Evidența și analiza biletelor sportive. Doar 18+.', lang: 'ro',
  start_url: './', scope: './', display: 'standalone', background_color: '#060a14', theme_color: '#060a14',
  icons: [...[192, 512].map(n => ({ src: asset(`icon-${n}.png`), sizes: `${n}x${n}`, type: 'image/png' })),
    { src: asset('icon-masca-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' }]
});
const sum = crypto.createHash('sha256').update(h).update(manifest);
files.filter(f => f !== 'index.html').sort().forEach(f => sum.update(f).update(fs.readFileSync(path.join(OUT, f))));
const TOKEN = ver; ver = sum.digest('hex').slice(0, 10);
fs.writeFileSync(path.join(OUT, 'index.html'), h.split(TOKEN).join(ver));
fs.writeFileSync(path.join(OUT, 'manifest.webmanifest'), manifest);

let sw = fs.readFileSync(path.join(SRC, 'sw.js'), 'utf8').replace(/\r\n/g, '\n');
const cached = files.filter(f => !/^sw\.js$|^index\.html$|\.txt$/.test(f) && !inPagina.has(f)).map(f => './' + f);
sw = sw.replace(/const CACHE_NAME = '[^']*';/, `const CACHE_NAME = 'rgdbet-web-${ver}';`).replace(/const ASSETS = \[[\s\S]*?\n\];/, `const ASSETS = ${JSON.stringify(['./', './index.html', ...cached])};`);
/* memoria aplicației se ocupă doar de fișierele site-ului: conexiunile lungi cu Firebase ar ține pe loc trecerea la o versiune nouă */
sw = swap(sw, "self.addEventListener('fetch', (event) => {\n", "self.addEventListener('fetch', (event) => {\n  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;\n");
if (!sw.includes(`rgdbet-web-${ver}`) || !sw.includes('./web-stil.css') || sw.includes('./web-app.js')) throw new Error('sw.js: format neașteptat');
fs.writeFileSync(path.join(OUT, 'sw.js'), noIcon(sw));
const mb = [...files, 'index.html', 'sw.js'].reduce((s, f) => s + fs.statSync(path.join(OUT, f)).size, 0) / 1048576;
console.log(`public/app: ${files.length} fișiere, ${mb.toFixed(1)} MB, versiunea ${ver}`);

/* paginile de prezentare: prima pagină, Premium, Ajutor, cele legale și 404 */
await (await import('./build-site.mjs')).buildSite(ROOT);

/* pagina pe care se deschid linkurile din emailurile contului: web/cont → public/cont. Verificările, pauza dintre emailuri și traducerile le ia din /app/ */
const simbol = n => { const m = new RegExp(`<symbol id="${n}"[\\s\\S]*?</symbol>`).exec(fs.readFileSync(path.join(ROOT, 'public/assets/icoane.svg'), 'utf8')); if (!m) throw new Error('icoane.svg: lipsește ' + n); return m[0]; };
const CONT = path.join(ROOT, 'public/cont'), valori = {
  CHEIE: /apiKey:\s*"([^"]+)"/.exec(fs.readFileSync(path.join(SRC, 'firebase-auth.js'), 'utf8'))[1], ADRESA: `https://${/projectId:\s*"([^"]+)"/.exec(fs.readFileSync(path.join(SRC, 'firebase-auth.js'), 'utf8'))[1]}.web.app`,   // ca în account-mail.js: Firebase primește mereu această adresă de întoarcere
  INTENT: `intent://deschide#Intent;scheme=rgdbet;package=com.rgdbet.app;S.browser_fallback_url=${encodeURIComponent(CFG.adresa + '/app/')};end`,      // filtrul „rgdbet://deschide” din AndroidManifest.xml
  SIMBOLURI: ['plic', 'lacat', 'bifa', 'atentie', 'clepsidra'].map(simbol).join('')
};
fs.rmSync(CONT, { recursive: true, force: true, maxRetries: 20, retryDelay: 150 }); fs.mkdirSync(CONT);
for (const f of ['index.html', 'cont.css', 'cont.js']) fs.writeFileSync(path.join(CONT, f), fs.readFileSync(path.join(WEB, 'cont', f), 'utf8').replace(/\r\n/g, '\n')
  .replace(/\{\{([A-Z]+)\}\}/g, (_, n) => { if (!valori[n]) throw new Error('web/cont/' + f + ': valoare necunoscută ' + n); return valori[n]; }));
console.log('public/cont: pagina linkurilor din emailuri');
