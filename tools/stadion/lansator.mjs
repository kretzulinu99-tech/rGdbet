/* lansator.mjs — Chrome cu placa video pentru randările stadionului: pagina goală, scriptul cerut și un server local cu dosarul acesta și cu cel de lucru */
import http from 'http'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { spawn, spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
export const AICI = path.dirname(fileURLToPath(import.meta.url)), IES = path.join(os.tmpdir(), 'rgdbet-stadion').replace(/\\/g, '/'); fs.mkdirSync(IES, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms)), CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', TIP = { '.js': 'text/javascript', '.png': 'image/png' };
export async function porneste(script) {
  const srv = http.createServer((q, r) => { const n = path.basename(q.url.split('?')[0]); if (n === 'p.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(`<!doctype html><meta charset=utf-8><body><script src="${script}"></script>`); } const f = [path.join(AICI, n), path.join(IES, n)].find(x => n && fs.existsSync(x)); if (!f) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TIP[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'rgdbet-st-')), ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil, '--no-first-run', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', 'about:blank'], { stdio: 'ignore' });
  let port = 0; for (let i = 0; i < 75 && !port; i++) { await sleep(200); try { port = +fs.readFileSync(path.join(profil, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { /* încă pornește */ } }
  const ws = new WebSocket((await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  let id = 0; const P = {}, erori = []; ws.onmessage = m => { const d = JSON.parse(m.data); if (P[d.id]) { P[d.id](d); delete P[d.id]; } if (d.method === 'Runtime.exceptionThrown') erori.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
  const S = (method, params = {}, sessionId) => new Promise(r => { P[++id] = r; ws.send(JSON.stringify({ id, method, params, sessionId })); });
  const t = (await S('Target.createTarget', { url: 'about:blank' })).result.targetId, s = (await S('Target.attachToTarget', { targetId: t, flatten: true })).result.sessionId;
  await S('Page.enable', {}, s); await S('Runtime.enable', {}, s); await S('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/p.html` }, s);
  const J = async x => { const r = await S('Runtime.evaluate', { expression: `(async()=>{${x}})()`, awaitPromise: true, returnByValue: true }, s); if (r.result?.exceptionDetails) throw new Error((r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text).slice(0, 2500)); return r.result?.result?.value; };
  const opreste = async () => { S('Browser.close'); await sleep(500); ch.kill(); srv.close(); };
  for (let i = 0; i < 150 && (await J('return window.ok')) !== 1 && !erori.length; i++) await sleep(150);
  if ((await J('return window.ok')) !== 1) { await opreste(); throw new Error('pagina de randare nu pornește: ' + erori.join('\n').slice(0, 2500)); }
  const salveaza = async (expr, nume) => { const [w, h, n] = JSON.parse(await J(`const r=JSON.parse(${expr});window.__d=r[2];return JSON.stringify([r[0],r[1],r[2].length])`)), parti = []; for (let i = 0; i < n; i += 1500000) parti.push(await J(`return window.__d.slice(${i},${i + 1500000})`)); await J('window.__d=null');
    const brut = `${IES}/${nume}.raw`; fs.writeFileSync(brut, Buffer.from(parti.join(''), 'base64')); const p = spawnSync('python', ['-c', `from PIL import Image\nImage.frombytes('RGBA',(${w},${h}),open(r'${brut}','rb').read()).transpose(Image.FLIP_TOP_BOTTOM).save(r'${IES}/${nume}.png',compress_level=1)`]); fs.unlinkSync(brut); if (p.status) throw new Error(String(p.stderr)); console.log('salvat', nume, w + '×' + h); };
  return { J, salveaza, erori, opreste };
}
