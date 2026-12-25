/* Construiește versiunea web a aplicației în public/app din aceleași surse ca aplicația Android.
   Rulează singur înainte de `firebase deploy --only hosting` (firebase.json → predeploy). Manual: node tools/build-web.mjs */
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'app/src/main/assets'), WEB = path.join(ROOT, 'web'), OUT = path.join(ROOT, 'public/app');
const SKIP = new Set(['splash_video.mp4', 'privacy.html', 'termeni.html', 'data-deletion.html', 'upgrade/README.txt']);

fs.rmSync(OUT, { recursive: true, force: true });
const files = [];
const walk = (dir, rel = '') => fs.readdirSync(dir, { withFileTypes: true }).forEach(e => {
  const r = rel + e.name;
  if (e.isDirectory()) return walk(path.join(dir, e.name), r + '/');
  if (!SKIP.has(r)) files.push(r);
});
walk(SRC);
for (const f of files) { const to = path.join(OUT, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(SRC, f), to); }
for (const f of ['boot.js', 'shell.js', 'desktop.css']) { fs.copyFileSync(path.join(WEB, f), path.join(OUT, 'web-' + f)); files.push('web-' + f); }

/* fiecare înlocuire trebuie să găsească exact un loc, altfel construcția se oprește */
const swap = (s, a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`index.html/sw.js: „${String(a).slice(0, 60)}” găsit de ${n} ori`); return s.replace(a, () => b); };
const v = crypto.createHash('sha256'); [...files].sort().forEach(f => v.update(f).update(fs.readFileSync(path.join(OUT, f))));
const ver = v.digest('hex').slice(0, 10);

let h = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
h = swap(h, 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no', 'width=device-width, initial-scale=1.0');
h = swap(h, '<script src="vendor/chart.umd.min.js"></script>', `<link rel="icon" href="../assets/icon.svg" type="image/svg+xml">\n  <script src="web-boot.js?v=${ver}"></script>\n  <script src="vendor/chart.umd.min.js"></script>`);
h = swap(h, '</head>', `  <link rel="manifest" href="manifest.webmanifest">\n  <link rel="stylesheet" href="web-desktop.css?v=${ver}"/>\n</head>`);
h = swap(h, '<source src="splash_video.mp4" type="video/mp4">', '');
h = swap(h, 'const duration = 10000;', 'const duration = 600;');
h = swap(h, '</body>', `<script src="web-shell.js?v=${ver}"></script>\n</body>`);
fs.writeFileSync(path.join(OUT, 'index.html'), h);

/* instalabilă ca aplicație pe calculator, din Chrome sau Edge */
fs.writeFileSync(path.join(OUT, 'manifest.webmanifest'), JSON.stringify({
  name: 'rGdbet', short_name: 'rGdbet', description: 'Evidența și analiza biletelor sportive. Doar 18+.', lang: 'ro',
  start_url: './', scope: './', display: 'standalone', background_color: '#060a14', theme_color: '#060a14',
  icons: [{ src: '../assets/icon.svg', sizes: 'any', type: 'image/svg+xml' }]
}));

let sw = fs.readFileSync(path.join(SRC, 'sw.js'), 'utf8').replace(/\r\n/g, '\n');
const cached = files.filter(f => !/^sw\.js$|^index\.html$|\.txt$/.test(f)).map(f => './' + f);
sw = sw.replace(/const CACHE_NAME = '[^']*';/, `const CACHE_NAME = 'rgdbet-web-${ver}';`).replace(/const ASSETS = \[[\s\S]*?\n\];/, `const ASSETS = ${JSON.stringify(['./', './index.html', ...cached])};`);
if (!sw.includes(`rgdbet-web-${ver}`) || !sw.includes('./web-shell.js')) throw new Error('sw.js: format neașteptat');
fs.writeFileSync(path.join(OUT, 'sw.js'), sw);
const mb = [...files, 'index.html', 'sw.js'].reduce((s, f) => s + fs.statSync(path.join(OUT, f)).size, 0) / 1048576;
console.log(`public/app: ${files.length} fișiere, ${mb.toFixed(1)} MB, versiunea ${ver}`);
