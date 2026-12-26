/* Chrome fără fereastră, cu placa video, plus un server local pentru pagina de randare; fonturile vin din public/assets.
   Totul ce se randează ajunge în IES, un dosar temporar, nu în proiect. */
import http from 'http'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { spawn } from 'child_process'; import { fileURLToPath } from 'url';
export const sleep = ms => new Promise(r => setTimeout(r, ms));
const AICI = path.dirname(fileURLToPath(import.meta.url)), ASSETS = path.join(AICI, '../../public/assets');
export const IES = path.join(os.tmpdir(), 'rgdbet-imagini').replace(/\\/g, '/'); fs.mkdirSync(IES, { recursive: true });
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', TIP = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' };

export async function porneste(pagina) {
  const srv = http.createServer((q, r) => { const n = path.basename(q.url.split('?')[0]), f = [path.join(AICI, 'pag', n), path.join(ASSETS, n)].find(x => n && fs.existsSync(x)); if (!f) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TIP[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'rgdbet-chrome-')), ch = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil, '--no-first-run', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', 'about:blank'], { stdio: 'ignore' });
  let port = 0; for (let i = 0; i < 75 && !port; i++) { await sleep(200); try { port = +fs.readFileSync(path.join(profil, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { /* încă pornește */ } }
  const ws = new WebSocket((await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
  let id = 0; const P = {}, erori = []; ws.onmessage = m => { const d = JSON.parse(m.data); if (P[d.id]) { P[d.id](d); delete P[d.id]; } if (d.method === 'Runtime.exceptionThrown') erori.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
  const S = (method, params = {}, sessionId) => new Promise(r => { P[++id] = r; ws.send(JSON.stringify({ id, method, params, sessionId })); });
  const t = (await S('Target.createTarget', { url: 'about:blank' })).result.targetId, s = (await S('Target.attachToTarget', { targetId: t, flatten: true })).result.sessionId;
  await S('Page.enable', {}, s); await S('Runtime.enable', {}, s); await S('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/${pagina}` }, s);
  const E = async x => { const r = await S('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }, s); if (r.result?.exceptionDetails) throw new Error((r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text).slice(0, 2500)); return r.result?.result?.value; };
  return { E, erori, opreste: async () => { S('Browser.close'); await sleep(500); ch.kill(); srv.close(); } };
}
