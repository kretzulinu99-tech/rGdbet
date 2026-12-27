/* sustine.js — scena „Susține parierea responsabilă!” de pe prima pagină. E randată dinainte (tools/sustine) pe trei straturi de lumină: neonul cu fondul, reflectorul din stânga
   și cel din dreapta, fiecare cu umbrele lui. Aici se adună în timp real, deci umbrele se mută cu adevărat când se schimbă puterea reflectoarelor; mouse-ul le conduce.
   Monedele au poziție, viteză, umbră și oglindire în aceeași lume 3D ca terenul: x = X/D, y = (Y-4)/D, D = 10.5-Z. Fără WebGL sau cu mișcarea oprită rămâne imaginea fixă.
   În pagina tradusă se încarcă scena fără litere, iar mesajul îl scrie pagina, în limba cititorului. */
(() => {
'use strict';
const sec = document.getElementById('sustine'), pod = sec && sec.querySelector('.scena-don'); if (!pod) return;
const SRC = document.currentScript.src, cale = n => new URL('sustine/' + n + new URL(SRC).search, SRC).href, but = sec.querySelector('.doneaza'), TRAD = location.hostname.endsWith('.translate.goog');
if (matchMedia('(prefers-reduced-motion:reduce)').matches || !('IntersectionObserver' in window)) return;

const LAT = 1.3112, SUS = .09, INA = .596, PAT = 1300, MONEDE = 190, ZT = -1.65, G = 7.5, K = 32, LP = [[-7.4, 9.4, 5.2], [7.4, 9, 4.6]], LA = [[.8, .9, -3.4], [-.8, .9, -3.4]].map((t, i) => { const v = t.map((q, k) => q - LP[i][k]), l = Math.hypot(...v); return v.map(q => q / l); });
const VP = `#version 300 es
in vec2 p; in vec2 u; in vec4 d; out vec2 U; out vec2 E; flat out vec4 I; void main(){U=u;E=p;I=d;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}`;
const FP = `#version 300 es
precision highp float; in vec2 U; in vec2 E; flat in vec4 I; out vec4 o; uniform sampler2D a,b,c,m; uniform vec3 w; uniform vec4 q; uniform float asp;
/* marginile scenei se pierd în panou */
float mar(vec2 e){return smoothstep(0.,.07,e.x)*smoothstep(1.,.93,e.x)*smoothstep(0.,.16,e.y)*smoothstep(1.,.90,e.y);}
void main(){ float t=I.x,f=mar(E);
  if(t<.5){vec3 x=texture(a,U).rgb,y=texture(b,U).rgb,z=texture(c,U).rgb;
    /* o undă de lumină trece din când în când prin neon; la apăsarea butonului pornește una din el */
    float d=length((E-vec2(.5,.93))*vec2(1.,1./asp)),k=1.+.34*exp(-pow((E.x-q.x)*6.,2.))+q.z*exp(-pow((d-q.y)*8.,2.));
    vec3 v=(x*x*w.x*k+y*y*w.y+z*z*w.z)*4.;v=clamp(v*(2.51*v+.03)/(v*(2.43*v+.59)+.14),0.,1.);v=pow(v,vec3(1./2.2));v+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/160.;o=vec4(clamp(v,0.,1.)*f,f);}
  else if(t<1.5){vec4 q=texture(m,U);q.a*=I.y*f;o=vec4(q.rgb*I.z*q.a,q.a);}                                              // moneda
  else if(t<2.5){float r=length(U);float k=smoothstep(1.,I.z,r)*I.y*f;o=vec4(0.,0.,0.,k);}                                 // umbra
  else if(t<3.5){vec2 q=abs(U);float r=length(U);float s=exp(-r*r*26.)+.55*exp(-q.x*42.)*exp(-q.y*3.6)+.55*exp(-q.y*42.)*exp(-q.x*3.6);s*=smoothstep(1.,.6,max(q.x,q.y));o=vec4(mix(vec3(1.,.86,.5),vec3(1.),exp(-r*9.))*s*I.y*f,0.);}   // sclipirea
  else if(t>4.5){float r=length(U),k=exp(-pow((r-.80)*13.,2.))+.30*exp(-pow((r-.52)*13.,2.));o=vec4(mix(vec3(.07,.62,1.),vec3(.75,.96,1.),k*.6)*k*smoothstep(1.,.92,r)*I.y*f,0.);}   // unda de pe sticlă
  else{float r=length(U);o=vec4(mix(vec3(1.,.82,.55),vec3(.6,.82,1.),I.z)*smoothstep(1.,0.,r)*I.y*f,0.);} }`;         // praful din raze

let gl = null, cv = null, pornit = false, vis = false, raf = 0, ultim = 0, T = 0, mob = false, W = 0, H = 0, buf, prog, L = {}, tex = {}, luat = '';
const lum = { f: 0, l: 0, r: 0 }, tin = { x: .5, are: 0 }, M = [], praf = [], scl = [], unde = [];
const rnd = (a, b) => a + Math.random() * (b - a), A = (v, a, b) => Math.min(b, Math.max(a, v)), lin = (a, b, x) => { const t = A((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* din lumea 3D în fracțiuni din cadru; pe telefon se vede doar mijlocul */
const pr = (x, y, z) => { const D = 10.5 - z, sx = x / D / LAT + .5; return [mob ? (sx - .17) / .66 : sx, (SUS - (y - 4) / D) / INA, 1 / D]; };
const raza = (r, d) => { const h = r * d / INA; return [h * H / W, h]; };

/* cât de tare bate reflectorul i într-un punct */
const con = (i, x, y, z) => { const a = x - LP[i][0], b = y - LP[i][1], c = z - LP[i][2]; return lin(.93, .985, (a * LA[i][0] + b * LA[i][1] + c * LA[i][2]) / Math.hypot(a, b, c)); };

/* ── pornirea ── */
const img = async n => { const r = await fetch(cale(n)); if (!r.ok) throw new Error(n); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); };
const sus = (i, u, mip) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); i.close && i.close(); return t; };
const straturi = async () => { const s = (mob ? 'm' : 'd') + (TRAD ? 'f' : ''); if (luat === s) return; luat = s; const v = await Promise.all(['fond', 'stanga', 'dreapta'].map(n => img(s + '-' + n + '.webp'))); if (luat !== s) return; ['a', 'b', 'c'].forEach((k, i) => { if (tex[k]) gl.deleteTexture(tex[k]); tex[k] = sus(v[i], i); }); };
const masoara = () => { const r = pod.getBoundingClientRect(); mob = matchMedia('(max-width:760px)').matches; const d = Math.min(devicePixelRatio || 1, 2, (mob ? 1267 : 1920) / r.width); W = Math.max(1, Math.round(r.width * d)); H = Math.max(1, Math.round(r.height * d)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } if (luat && luat[0] !== (mob ? 'm' : 'd')) straturi().catch(() => {}); };
async function incepe() {
  cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); gl = cv.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'low-power' }); if (!gl) return;
  masoara(); const [m] = await Promise.all([img('../moneda.webp'), straturi()]);
  const par = gl.getExtension('KHR_parallel_shader_compile'); prog = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VP], [gl.FRAGMENT_SHADER, FP]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(prog, x); } gl.linkProgram(prog);
  while (par && !gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 30));      // compilarea merge în fundal, pagina nu îngheață
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  tex.m = sus(m, 3, true); gl.useProgram(prog); for (const [n, u] of [['a', 0], ['b', 1], ['c', 2], ['m', 3]]) gl.uniform1i(gl.getUniformLocation(prog, n), u); for (const n of ['w', 'q', 'asp']) L[n] = gl.getUniformLocation(prog, n);
  buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, 32 * 6 * PAT, gl.DYNAMIC_DRAW); [['p', 2, 0], ['u', 2, 8], ['d', 4, 16]].forEach(([n, k, o]) => { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 32, o); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  for (let i = 0; i < 40; i++) praf.push({ x: rnd(-6, 6), y: rnd(.4, 4.8), z: rnd(-5, 2), v: rnd(.02, .09), f: rnd(0, 6.28), s: rnd(.012, .03) });
  /* locurile unde lumina lovește muchia: colțurile literelor, barele porților, stivele de monede */
  const L1 = 2.84, L2 = 1.16, ZF = -5.86; for (const [x, y, z, u, lit] of [[-5.5, L2, ZF, 0, 1], [-3.7, L2, ZF, 0, 1], [-1.9, L2, ZF, 1, 1], [1.92, .1, ZF, 1, 1], [3.06, L2, ZF, 1, 1], [5.5, L2, ZF, 1, 1], [-4.9, L1, ZF, 0, 1], [-1.17, L1, ZF, 0, 1], [.43, L1, ZF, 1, 1], [5.5, 1.96, ZF, 1, 1], [-6, 1.08, ZT + 1.12, 0], [6, 1.08, ZT - 1.12, 1], [-4.2, .74, .7, 0], [4, .86, .55, 1], [3.6, .62, 1.05, 1]]) if (!lit || !TRAD) scl.push({ x, y, z, u, f: rnd(0, 6.28), p: rnd(2.4, 5) });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); pornit = false; sec.classList.remove('viu'); });
  pod.querySelector('picture').after(cv); new ResizeObserver(masoara).observe(pod); pornit = true; sec.classList.add('viu'); mergi();
}

/* ── monedele ── */
const moneda = o => { if (M.length < MONEDE) M.push(Object.assign({ r: .2, rand: Math.random() < .5 ? 0 : 1, f: rnd(0, K), w: rnd(26, 46) * (Math.random() < .5 ? -1 : 1), rot: rnd(-.4, .4), t: 0, jos: 0, a: 1, h: 0, gros: rnd(.024, .034) }, o)); };
const jumat = z => (mob ? .66 : 1) * LAT / 2 * (10.5 - z);   // cât se vede din scenă, la adâncimea z
const cade = () => { const z = Math.random() < .3 ? rnd(-.1, 1.7) : rnd(-4.6, -.2), x = rnd(-1, 1) * Math.min(5.2, jumat(z) * .88, z > -.2 ? 2.9 : 9); moneda({ x, y: 4 + .09 * (10.5 - z) + .4, z, vx: rnd(-.2, .2), vy: -rnd(0, 1), vz: 0 }); };
/* din buton, în arc, peste tot terenul: o apăsare aruncă o ploaie de monede, trecerea cursorului doar un pumn */
const arunca = n => { const a0 = rnd(0, 6.28); for (let i = 0; i < n; i++) setTimeout(() => { const a = a0 + i * 2.39996, R = .35 + (n > 20 ? 3.5 : 2.3) * Math.sqrt((i * 11 % n + .5) / Math.max(n, 9)), t = rnd(1.1, 1.75), x = rnd(-.9, .9), y = .15, z = 2.7, zf = ZT + Math.sin(a) * R * .8, lim = Math.min(5.2, jumat(zf) * .9, zf > -.2 ? 2.9 : 9); moneda({ x, y, z, vx: (A(Math.cos(a) * R * 1.35, -lim, lim) - x) / t, vy: G * t / 2 - y / t, vz: (zf - z) / t, arc: 1 }); }, i * (n > 20 ? 18 : 45)); };
let urm = .6;
function misca(dt) {
  T += dt; urm -= dt; if (urm < 0 && lum.f > .8) { cade(); urm = rnd(.4, 1); }
  const u = tin.are ? tin.x : .5 + .5 * Math.sin(T * .55), s = 1 - Math.pow(.0025, dt), intra = [lin(.1, .9, T), lin(.5, .75, T) * (T < 1.1 && T > .8 ? .35 : 1), lin(1.1, 1.35, T) * (T < 1.7 && T > 1.45 ? .4 : 1)];
  lum.x = lum.x === undefined ? .5 : lum.x + (u - lum.x) * s; lum.puls = Math.max(0, (lum.puls || 0) - dt * 1.6);
  lum.und = (lum.und === undefined ? -.4 : lum.und) + dt * .34; if (lum.und > 2.2) lum.und = -.4; if (lum.raza < 2) lum.raza += dt * .95;
  lum.f = intra[0] * (1 + .035 * Math.sin(T * 1.7)); lum.l = intra[1] * (1.75 - 1.6 * lum.x + lum.puls * .9); lum.r = intra[2] * (.15 + 1.6 * lum.x + lum.puls * .9);
  for (let i = M.length - 1; i >= 0; i--) { const m = M[i]; m.t += dt; if (m.jos < 3) { m.vy -= G * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt; m.f += m.w * dt; }
    const jos = m.gros; if (m.vy < 0 && m.y < jos + m.r * .4 && m.jos < 3) { m.y = jos + m.r * .4; m.jos++; m.arc = 0; if (m.jos < 3 && unde.length < 30) unde.push({ x: m.x, z: m.z, t: 0, p: m.jos === 1 ? 1 : .45 }); m.vy *= -.40; m.vx *= .55; m.vz *= .55; m.w *= .55; m.h = .8; if (m.jos === 3) { m.y = jos; m.t = 0; m.rand = 0; } }
    if (m.jos === 3) { const z = Math.exp(-m.t * 3.2); m.f = 6 + Math.sin(m.t * 22) * 1.6 * z; m.rot = Math.sin(m.t * 19) * .10 * z; if (m.t > 3.4) m.a -= dt * 1.2; }
    m.h = Math.max(0, m.h - dt * 3.2); if (m.a <= 0) M.splice(i, 1); }
  for (let i = unde.length - 1; i >= 0; i--) if ((unde[i].t += dt * 1.15) > 1) unde.splice(i, 1);
}

/* ── desenul ── */
const D = new Float32Array(8 * 6 * PAT); let n = 0;
const patr = (cx, cy, hx, hy, rot, u0, v0, u1, v1, t, a, b) => { if (n > PAT - 2) return; const c = Math.cos(rot), s = Math.sin(rot), k = H / W; let o = n++ * 48; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const X = x * hx, Y = y * hy * k; D[o] = cx + X * c - Y * s; D[o + 1] = cy + (X * s + Y * c) / k; D[o + 2] = x < 0 ? u0 : u1; D[o + 3] = y < 0 ? v0 : v1; D[o + 4] = t; D[o + 5] = a; D[o + 6] = b; D[o + 7] = 0; o += 8; } };
const fata = (m, y, a, jos) => { const q = pr(m.x, y, m.z), r = raza(m.r * 1.06, q[2]), f = ((Math.floor(m.f) % K) + K) % K, e = .5 / 112 / K, l = A(.80 + .22 * (lum.l + lum.r), .6, 1.45); patr(q[0], q[1], r[0], r[1], jos ? -m.rot : m.rot, f / K + e, jos ? (m.rand + 1) / 2 : m.rand / 2, (f + 1) / K - e, jos ? m.rand / 2 : (m.rand + 1) / 2, 1, a * m.a, l); };
function deseneaza() {
  n = 0; patr(.5, .5, .5, .5, 0, 0, 0, 1, 1, 0, 1, 0);
  for (const u of unde) { const q = pr(u.x, .004, u.z), r = raza(.18 + 1.15 * (1 - (1 - u.t) * (1 - u.t)), q[2]); patr(q[0], q[1], r[0], r[1] * 4 * q[2], 0, -1, -1, 1, 1, 5, u.p * (1 - u.t) * (1 - u.t) * 1.3, 0); }
  for (const m of M) if (m.z < 2.5) { fata(m, -m.y, .30 * A(1.5 - m.y * .45, 0, 1), true);
    LP.forEach((l, i) => { if (m.y > 3.4) return; const k = l[1] / (l[1] - m.y), x = l[0] + (m.x - l[0]) * k, z = l[2] + (m.z - l[2]) * k; if (z < -5.6 || z > 2.6) return; const q = pr(x, .004, z), r = raza(m.r * (1 + m.y * .28), q[2]); patr(q[0], q[1], r[0] * 1.15, r[1] * 4 * q[2] * 1.05, 0, -1, -1, 1, 1, 2, .62 * m.a * A((i ? lum.r : lum.l), 0, 1) * lin(-6, -3, z) / (1 + m.y * .8), A(.75 - m.y * .3, .05, .8)); }); }
  M.sort((a, b) => a.z - b.z); for (const m of M) fata(m, m.y, 1, false);
  for (const m of M) if (m.h > 0) { const q = pr(m.x, m.y + .04, m.z + .1), r = raza(.42 * m.h + .1, q[2]); patr(q[0], q[1], r[0], r[1], 0, -1, -1, 1, 1, 3, m.h * .9, 0); }
  for (const s of scl) { const g = Math.pow(Math.max(0, Math.sin(T * 6.28 / s.p / 2 + s.f)), 26) * (s.u ? lum.r : lum.l); if (g < .02) continue; const q = pr(s.x, s.y, s.z), r = raza(.30 + .10 * g, q[2]); patr(q[0], q[1], r[0], r[1], .12, -1, -1, 1, 1, 3, A(g, 0, 1.2) * .8, 0); }
  for (const p of praf) { const y = (p.y + T * p.v) % 4.8, x = p.x + Math.sin(T * .3 + p.f) * .3, q = pr(x, y, p.z), r = raza(p.s, q[2]), st = con(0, x, y, p.z), dr = con(1, x, y, p.z); patr(q[0], q[1], r[0], r[1], 0, -1, -1, 1, 1, 4, .55 * A(st * lum.l + dr * lum.r, 0, 1) * lin(0, .5, y) * lin(4.8, 4, y), dr * lum.r > st * lum.l ? 1 : 0); }
  gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform3f(L.w, lum.f, lum.l, lum.r); gl.uniform4f(L.q, lum.und, lum.raza || 0, lum.raza < 2 ? .9 * lin(2, .2, lum.raza) : 0, 0); gl.uniform1f(L.asp, W / H); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, n * 48); gl.drawArrays(gl.TRIANGLES, 0, n * 6);
}
let sx = 99; const cadru = t => { raf = 0; if (!pornit || !vis || document.hidden) { ultim = 0; return; } const dt = ultim ? Math.min(.05, (t - ultim) / 1000) : .016; ultim = t; misca(dt); deseneaza();
  /* umbra butonului fuge și ea de reflectorul mai puternic */
  const k = Math.round((lum.l - lum.r) * 9); if (k !== sx && but) { sx = k; but.style.setProperty('--ux', k + 'px'); } raf = requestAnimationFrame(cadru); };
const mergi = () => { if (!raf && pornit && vis && !document.hidden) raf = requestAnimationFrame(cadru); };

new IntersectionObserver((e, o) => { if (e.some(q => q.isIntersecting)) { o.disconnect(); incepe().catch(() => {}); } }, { rootMargin: '600px' }).observe(pod);
new IntersectionObserver(e => { vis = e[e.length - 1].isIntersecting; mergi(); }, { threshold: .08 }).observe(pod);
document.addEventListener('visibilitychange', mergi);
sec.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = sec.getBoundingClientRect(); tin.x = A((e.clientX - r.left) / r.width, 0, 1); tin.are = 1; }, { passive: true });
sec.addEventListener('pointerleave', () => { tin.are = 0; });
if (but) { let c = 0; but.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && pornit && T - c > .8) { c = T; arunca(14); } }); but.addEventListener('click', () => { if (pornit) { lum.puls = 1; lum.raza = 0; arunca(90); } }); }
})();
