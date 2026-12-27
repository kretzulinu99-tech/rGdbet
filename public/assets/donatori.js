/* donatori.js — podiumul donatorilor de pe prima pagină. Scena e randată dinainte (tools/donatori) pe trei straturi de lumină: fondul, reflectorul din stânga și cel din dreapta,
   fiecare cu umbrele lui. Aici se adună în timp real, deci umbrele se mută cu adevărat când se schimbă puterea reflectoarelor; mouse-ul le conduce.
   Monedele au poziție, viteză și umbră în aceeași lume 3D ca podiumul: x = X/D, y = (Y-4)/D, D = 10.5-Z. Fără WebGL sau cu mișcarea oprită rămâne imaginea fixă. */
(() => {
'use strict';
const sec = document.getElementById('donatori'), pod = sec && sec.querySelector('.podium'); if (!pod) return;
const SRC = document.currentScript.src, cale = n => new URL('donatori/' + n + new URL(SRC).search, SRC).href, but = sec.querySelector('.doneaza');
if (matchMedia('(prefers-reduced-motion:reduce)').matches || !('IntersectionObserver' in window)) return;

const LAT = 1.3112, SUS = .09, INA = .596, PX = [0, -2.17, 2.17], PH = [1.85, 1.45, 1.2], SC = [1.12, .92, .86], G = 7.5, K = 32, LP = [[-6.2, 8.6, 6.2], [6.2, 8.2, 5.4]];
const VP = `#version 300 es
in vec2 p; in vec2 u; in vec4 d; out vec2 U; out vec2 E; flat out vec4 I; void main(){U=u;E=p;I=d;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}`;
const FP = `#version 300 es
precision highp float; in vec2 U; in vec2 E; flat in vec4 I; out vec4 o; uniform sampler2D a,b,c,m; uniform vec3 w; uniform float px;
/* marginile scenei se pierd în panou */
float mar(vec2 e){return smoothstep(0.,.07,e.x)*smoothstep(1.,.93,e.x)*smoothstep(0.,.16,e.y)*smoothstep(1.,.90,e.y);}
void main(){ float t=I.x,f=mar(E);
  if(t<.5){vec3 x=texture(a,U).rgb,y=texture(b,U).rgb,z=texture(c,U).rgb;vec3 v=(x*x*w.x+y*y*w.y+z*z*w.z)*4.;v=clamp(v*(2.51*v+.03)/(v*(2.43*v+.59)+.14),0.,1.);v=pow(v,vec3(1./2.2));v+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/160.;o=vec4(clamp(v,0.,1.)*f,f);}
  else if(t<1.5){vec4 q=texture(m,U);q.a*=I.y*f;o=vec4(q.rgb*I.z*q.a,q.a);}                                              // moneda
  else if(t<2.5){float r=length(U);float k=smoothstep(1.,I.z,r)*I.y*f;o=vec4(0.,0.,0.,k);}                                 // umbra
  else if(t<3.5){vec2 q=abs(U);float r=length(U);float s=exp(-r*r*26.)+.55*exp(-q.x*42.)*exp(-q.y*3.6)+.55*exp(-q.y*42.)*exp(-q.x*3.6);s*=smoothstep(1.,.6,max(q.x,q.y));o=vec4(mix(vec3(1.,.86,.5),vec3(1.),exp(-r*9.))*s*I.y*f,0.);}   // sclipirea
  else{float r=length(U);o=vec4(mix(vec3(1.,.82,.55),vec3(.6,.82,1.),I.z)*smoothstep(1.,0.,r)*I.y*f,0.);} }`;         // praful din raze

let gl = null, cv = null, pornit = false, vis = false, raf = 0, ultim = 0, T = 0, mob = false, W = 0, H = 0, buf, prog, L = {}, tex = {}, luat = '';
const lum = { f: 0, l: 0, r: 0 }, tin = { x: .5, are: 0 }, M = [], praf = [], scl = [];
const rnd = (a, b) => a + Math.random() * (b - a), A = (v, a, b) => Math.min(b, Math.max(a, v)), lin = (a, b, x) => { const t = A((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* din lumea 3D în fracțiuni din cadru; pe telefon se vede doar mijlocul */
const pr = (x, y, z) => { const D = 10.5 - z, sx = x / D / LAT + .5; return [mob ? (sx - .225) / .55 : sx, (SUS - (y - 4) / D) / INA, 1 / D]; };
const raza = (r, d) => { const h = r * d / INA; return [h * H / W, h]; };

/* ── pornirea ── */
const img = async n => { const r = await fetch(cale(n)); if (!r.ok) throw new Error(n); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); };
const sus = (i, u, mip) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); i.close && i.close(); return t; };
const straturi = async () => { const s = mob ? 'm' : 'd'; if (luat === s) return; luat = s; const v = await Promise.all(['fond', 'stanga', 'dreapta'].map(n => img(s + '-' + n + '.webp'))); if (luat !== s) return; ['a', 'b', 'c'].forEach((k, i) => { if (tex[k]) gl.deleteTexture(tex[k]); tex[k] = sus(v[i], i); }); };
const masoara = () => { const r = pod.getBoundingClientRect(); mob = matchMedia('(max-width:760px)').matches; const d = Math.min(devicePixelRatio || 1, 2, (mob ? 1056 : 1920) / r.width); W = Math.max(1, Math.round(r.width * d)); H = Math.max(1, Math.round(r.height * d)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } if (luat && luat !== (mob ? 'm' : 'd')) straturi().catch(() => {}); };
async function incepe() {
  cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); gl = cv.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'low-power' }); if (!gl) return;
  masoara(); const [m] = await Promise.all([img('../moneda.webp'), straturi()]);
  const par = gl.getExtension('KHR_parallel_shader_compile'); prog = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VP], [gl.FRAGMENT_SHADER, FP]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(prog, x); } gl.linkProgram(prog);
  while (par && !gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 30));      // compilarea merge în fundal, pagina nu îngheață
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  tex.m = sus(m, 3, true); gl.useProgram(prog); for (const [n, u] of [['a', 0], ['b', 1], ['c', 2], ['m', 3]]) gl.uniform1i(gl.getUniformLocation(prog, n), u); L.w = gl.getUniformLocation(prog, 'w');
  buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, 32 * 6 * 260, gl.DYNAMIC_DRAW); [['p', 2, 0], ['u', 2, 8], ['d', 4, 16]].forEach(([n, k, o]) => { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 32, o); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  for (let i = 0; i < 34; i++) praf.push({ x: rnd(-4, 4), y: rnd(.4, 4.6), z: rnd(-1.5, 2.2), v: rnd(.02, .09), f: rnd(0, 6.28), s: rnd(.012, .03) });
  /* locurile de pe cupe unde lumina lovește muchia */
  PX.forEach((x, k) => { const s = SC[k]; for (const [a, b, c, u] of [[-.60, 1.71, .30, 0], [.58, 1.71, .34, 1], [-.93, 1.38, 0, 0], [.93, 1.36, 0, 1], [-.32, .10, .30, 0], [.12, 1.88, .35, 1]]) scl.push({ x: x + a * s, y: PH[k] + b * s, z: c * s, u, f: rnd(0, 6.28), p: rnd(1.6, 3.4) }); });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); pornit = false; sec.classList.remove('viu'); });
  pod.querySelector('picture').after(cv); new ResizeObserver(masoara).observe(pod); pornit = true; sec.classList.add('viu'); mergi();
}

/* ── monedele ── */
const tinta = k => { const a = rnd(0, 6.28), r = rnd(0, .34) * SC[k]; return [PX[k] + Math.cos(a) * r, PH[k] + (1.80 - r * .35) * SC[k], Math.sin(a) * r + .12]; };
const moneda = o => { if (M.length < 46) M.push(Object.assign({ r: .2, rand: Math.random() < .5 ? 0 : 1, f: rnd(0, K), w: rnd(26, 46) * (Math.random() < .5 ? -1 : 1), rot: rnd(-.4, .4), t: 0, jos: 0, a: 1, h: 0 }, o)); };
const cade = () => { if (Math.random() < .68) { const k = Math.random() < .62 ? 0 : Math.random() < .5 ? 1 : 2, q = tinta(k); moneda({ x: q[0], y: 5.4, z: q[2], vx: 0, vy: -rnd(0, 1), vz: 0, cupa: k, ty: q[1], r: .185 * SC[k] }); } else { const s = Math.random() < .5 ? -1 : 1; moneda({ x: s * rnd(.4, 3.1), y: 5.6, z: rnd(1.5, 2.5), vx: s * rnd(0, .25), vy: 0, vz: rnd(0, .1), cupa: -1 }); } };
/* din buton, în arc, spre cupe */
const arunca = n => { for (let i = 0; i < n; i++) setTimeout(() => { const k = i % 5 < 3 ? 0 : i % 5 - 2, q = tinta(k), t = rnd(.95, 1.25), x = rnd(-.5, .5), y = .15, z = 2.7; moneda({ x, y, z, vx: (q[0] - x) / t, vy: (q[1] - y) / t + G * t / 2, vz: (q[2] - z) / t, cupa: k, ty: q[1], r: .19, arc: 1 }); }, i * 45); };
let urm = .6;
function misca(dt) {
  T += dt; urm -= dt; if (urm < 0 && lum.f > .8) { cade(); urm = rnd(.45, 1.15); }
  const u = tin.are ? tin.x : .5 + .5 * Math.sin(T * .55), s = 1 - Math.pow(.0025, dt), intra = [lin(.1, .9, T), lin(.5, .75, T) * (T < 1.1 && T > .8 ? .35 : 1), lin(1.1, 1.35, T) * (T < 1.7 && T > 1.45 ? .4 : 1)];
  lum.x = lum.x === undefined ? .5 : lum.x + (u - lum.x) * s; lum.puls = Math.max(0, (lum.puls || 0) - dt * 1.6);
  lum.f = intra[0]; lum.l = intra[1] * (1.75 - 1.6 * lum.x + lum.puls * .9); lum.r = intra[2] * (.15 + 1.6 * lum.x + lum.puls * .9);
  for (let i = M.length - 1; i >= 0; i--) { const m = M[i]; m.t += dt; if (m.jos < 3) { m.vy -= G * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt; m.f += m.w * dt; }
    if (m.cupa >= 0) { if (m.vy < 0 && m.y < m.ty) { m.y = m.ty; if (!m.jos) { m.jos = 1; m.vy = rnd(.9, 1.5); m.vx = rnd(-.25, .25); m.vz = 0; m.w *= .6; m.h = 1; } else { m.jos = 3; m.f = m.rand ? 24 : 7; } } if (m.jos === 3) m.a -= dt * 2.2; }
    else { const jos = .03; if (m.vy < 0 && m.y < jos + m.r * .4 && m.jos < 3) { m.y = jos + m.r * .4; m.jos++; m.vy *= -.40; m.w *= .55; m.h = .8; if (m.jos === 3) { m.y = jos; m.t = 0; m.rand = 0; } } if (m.jos === 3) { const z = Math.exp(-m.t * 3.2); m.f = 6 + Math.sin(m.t * 22) * 1.6 * z; m.rot = Math.sin(m.t * 19) * .10 * z; if (m.t > 2.4) m.a -= dt * 1.5; } }
    m.h = Math.max(0, m.h - dt * 3.2); if (m.a <= 0) M.splice(i, 1); }
}

/* ── desenul ── */
const D = new Float32Array(8 * 6 * 260); let n = 0;
const patr = (cx, cy, hx, hy, rot, u0, v0, u1, v1, t, a, b) => { if (n > 254) return; const c = Math.cos(rot), s = Math.sin(rot), k = H / W; let o = n++ * 48; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const X = x * hx, Y = y * hy * k; D[o] = cx + X * c - Y * s; D[o + 1] = cy + (X * s + Y * c) / k; D[o + 2] = x < 0 ? u0 : u1; D[o + 3] = y < 0 ? v0 : v1; D[o + 4] = t; D[o + 5] = a; D[o + 6] = b; D[o + 7] = 0; o += 8; } };
const fata = (m, y, a, jos) => { const q = pr(m.x, y, m.z), r = raza(m.r * 1.06, q[2]), f = ((Math.floor(m.f) % K) + K) % K, e = .5 / 112 / K, l = A(.80 + .22 * (lum.l + lum.r), .6, 1.45); patr(q[0], q[1], r[0], r[1], jos ? -m.rot : m.rot, f / K + e, jos ? (m.rand + 1) / 2 : m.rand / 2, (f + 1) / K - e, jos ? m.rand / 2 : (m.rand + 1) / 2, 1, a * m.a, l); };
function deseneaza() {
  n = 0; patr(.5, .5, .5, .5, 0, 0, 0, 1, 1, 0, 1, 0);
  for (const m of M) if (m.z > 1.2 && !m.arc) { fata(m, -m.y, .20 * A(1.6 - m.y, 0, 1), true);
    LP.forEach((l, i) => { if (m.y > 3.2) return; const k = l[1] / (l[1] - m.y), x = l[0] + (m.x - l[0]) * k, z = l[2] + (m.z - l[2]) * k; if (z < 1.12 || z > 3.4) return; const q = pr(x, .004, z), r = raza(m.r * (1 + m.y * .28), q[2]); patr(q[0], q[1], r[0] * 1.15, r[1] * .5, 0, -1, -1, 1, 1, 2, .62 * m.a * A((i ? lum.r : lum.l), 0, 1) / (1 + m.y * .8), A(.75 - m.y * .3, .05, .8)); }); }
  M.sort((a, b) => a.z - b.z); for (const m of M) fata(m, m.y, 1, false);
  for (const m of M) if (m.h > 0) { const q = pr(m.x, m.y + .04, m.z + .1), r = raza(.42 * m.h + .1, q[2]); patr(q[0], q[1], r[0], r[1], 0, -1, -1, 1, 1, 3, m.h * .9, 0); }
  for (const s of scl) { const g = Math.pow(Math.max(0, Math.sin(T * 6.28 / s.p / 2 + s.f)), 26) * (s.u ? lum.r : lum.l); if (g < .02) continue; const q = pr(s.x, s.y, s.z), r = raza(.30 + .10 * g, q[2]); patr(q[0], q[1], r[0], r[1], .12, -1, -1, 1, 1, 3, A(g, 0, 1.2) * .8, 0); }
  for (const p of praf) { const y = (p.y + T * p.v) % 4.8, x = p.x + Math.sin(T * .3 + p.f) * .3, q = pr(x, y, p.z), r = raza(p.s, q[2]), st = lin(2.6, .4, Math.abs(x + 2.2 * (y - 1.7) / 4)), dr = lin(2.6, .4, Math.abs(x - 2.2 * (y - 1.7) / 4)); patr(q[0], q[1], r[0], r[1], 0, -1, -1, 1, 1, 4, .55 * A(st * lum.l + dr * lum.r, 0, 1) * lin(0, .5, y) * lin(4.8, 4, y), dr * lum.r > st * lum.l ? 1 : 0); }
  gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform3f(L.w, lum.f, lum.l, lum.r); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, n * 48); gl.drawArrays(gl.TRIANGLES, 0, n * 6);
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
if (but) { let c = 0; but.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && pornit && T - c > .8) { c = T; arunca(4); } }); but.addEventListener('click', () => { if (pornit) { lum.puls = 1; arunca(20); } }); }
})();
