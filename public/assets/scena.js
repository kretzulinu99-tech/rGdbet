/* scena.js — pagina de prezentare: terenul și mingea 3D (WebGL2, fără biblioteci), tabla tactică și reacțiile la mouse.
   Se oprește când nu e pe ecran, își scade singură rezoluția pe plăci video slabe și respectă „reduce motion”.
   Fără WebGL2 sau fără JavaScript pagina rămâne completă, cu fundalul din CSS. */
(() => {
'use strict';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
document.documentElement.classList.add('js');

/* ───────── scena din deschidere ───────── */
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uC,uRes; uniform float uS,uT,uHover,uNet; uniform vec3 uEye,uB,uRip,uSpot; uniform mat3 uR; out vec4 o;
const float F=1.9,GZ=-14.,GX=5.,GY=4.2,P=1.618034,Q=.618034;
const vec3 PAGE=vec3(.0196,.0431,.1098);
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ln(float d,float w,float a){return (1.-smoothstep(w-a,w+a,abs(d)))*min(1.,w/a*1.4);}
float box(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}
/* minge: trunchiul de icosaedru; x = 1 pentru pentagon, y = distanța până la cusătură */
vec2 panel(vec3 n){
  n=abs(n);float a=0.,b=0.,five=0.,v;
  vec3 p5[6]=vec3[6](vec3(0,1,P),vec3(1,P,0),vec3(P,0,1),vec3(0,-1,P),vec3(-1,P,0),vec3(P,0,-1));
  vec3 p6[7]=vec3[7](vec3(1),vec3(Q,0,P),vec3(0,P,Q),vec3(P,Q,0),vec3(-Q,0,P),vec3(0,P,-Q),vec3(P,-Q,0));
  for(int i=0;i<6;i++){v=dot(n,p5[i])/1.902113/2.32744;if(v>a){b=a;a=v;five=1.;}else if(v>b)b=v;}
  for(int i=0;i<7;i++){v=dot(n,p6[i])/1.732051/2.26728;if(v>a){b=a;a=v;five=0.;}else if(v>b)b=v;}
  return vec2(five,a-b);
}
void main(){
  vec2 p=(gl_FragCoord.xy-uC)/uS;
  vec3 ro=uEye,f=normalize(vec3(0,1.2,0)-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f),rd=normalize(p.x*r+p.y*u+F*f);
  float h=rd.y;
  vec3 col=mix(vec3(.03,.10,.27),vec3(.012,.028,.075),smoothstep(0.,.42,h));
  /* tribune: luminițe care clipesc */
  if(h>.012&&h<.17){vec2 g=vec2(atan(rd.x,-rd.z)*120.,h*150.),id=floor(g);float k=hash(id);
    if(k>.72){float tw=.45+.55*sin(uT*(.6+k*2.)+k*60.);col+=mix(vec3(.45,.65,1.),vec3(1.,.85,.5),step(.95,k))*smoothstep(.42,.05,length(fract(g)-.5))*tw*.55*smoothstep(.17,.1,h);}}
  /* nocturna */
  for(int i=0;i<2;i++){vec3 L=normalize(vec3(i==0?-.62:.62,.36,-1.));float d=max(dot(rd,L),0.);col+=vec3(.55,.78,1.)*(pow(d,1400.)*1.6+pow(d,90.)*.22+pow(d,9.)*.09);}
  float tg=1e4;
  if(h<0.){
    tg=-ro.y/h;vec3 g=ro+rd*tg;float px=tg/uS/F,a=clamp(px/max(-h,.1),.004,.5);vec2 q=g.xz;
    float st=smoothstep(-.12,.12,sin(q.y*1.2566));
    vec3 gr=mix(vec3(.012,.115,.075),vec3(.02,.17,.10),st);
    gr*=.85+.3*hash(floor(q*26.))*exp(-tg*.12);
    float l=ln(q.y,.05,a);
    l=max(l,ln(length(q)-3.3,.05,a));
    l=max(l,ln(box(q-vec2(0,GZ+3.),vec2(8.,3.)),.05,a));
    l=max(l,ln(box(q-vec2(0,GZ+1.2),vec2(6.2,1.2)),.045,a));
    l=max(l,ln(abs(q.x)-13.,.05,a));
    if(q.y<GZ-.06)l=0.;
    gr+=vec3(.55,.92,1.)*l*.75;
    /* grila holografică apare sub mouse */
    float near=exp(-dot(q-uSpot.xy,q-uSpot.xy)*.16)*uSpot.z;
    vec2 c=abs(fract(q*1.25)-.5)/1.25;float gd=max(ln(.4-c.x,.012,a),ln(.4-c.y,.012,a));
    gr+=vec3(.1,.75,1.)*(gd*.55+.10)*near;
    float rr=length(q-uRip.xy)-uRip.z*7.;
    gr+=vec3(.2,.85,1.)*exp(-rr*rr*9.)*max(0.,1.-uRip.z)*1.1*step(.001,uRip.z);
    float bd=length(q-uB.xz),hi=max(uB.y-1.,0.);
    gr*=1.-.85*exp(-bd*bd*(1.7/(1.+hi*.8)))/(1.+hi*.5);
    gr+=vec3(.10,.35,.5)*exp(-bd*bd*.12)*.22;
    col=mix(gr,vec3(.03,.10,.27),1.-exp(-max(tg-7.,0.)*.035));
  }
  /* poarta */
  float t2=(GZ-ro.z)/rd.z;
  if(t2>0.&&t2<tg+.4){vec3 q=ro+rd*t2;float a=t2/uS/F;
    q.xy+=uNet*.35*sin(vec2(q.y,q.x)*3.+uT*22.);
    if(abs(q.x)<GX&&q.y<GY&&q.y>0.){vec2 c=abs(fract(q.xy*2.4)-.5)/2.4;col+=vec3(.5,.8,1.)*max(ln(.2083-c.x,.012,a),ln(.2083-c.y,.012,a))*(.2+uNet*.8);}
    float d=1e3;if(q.y<GY&&q.y>0.)d=abs(abs(q.x)-GX);if(abs(q.x)<GX)d=min(d,abs(q.y-GY));
    col=mix(col,vec3(.93,.98,1.),1.-smoothstep(.09-a,.09+a,d));col+=vec3(.15,.6,1.)*exp(-d*2.6)*(.22+uNet*.7);}
  /* mingea */
  vec3 oc=uB-ro;float tc=dot(oc,rd),d=sqrt(max(dot(oc,oc)-tc*tc,0.)),a=tc/uS/F*1.2;
  col+=vec3(.08,.45,.8)*exp(-max(d-1.,0.)*3.2)*.16*(1.+uHover);
  if(d<1.+a&&tc>0.){
    vec3 n=normalize(ro+rd*(tc-sqrt(max(1.-d*d,0.)))-uB),m=uR*n;vec2 k=panel(m);
    float w=a*.34,seam=1.-smoothstep(.0035,.0085+w,k.y),puff=smoothstep(0.,.05,k.y);
    vec3 alb=mix(vec3(.86,.90,.96),vec3(.022,.04,.10),k.x);
    float ring=k.x*ln(k.y-.034,.0022,w);
    vec3 L1=normalize(vec3(.55,.85,.55)),L2=normalize(vec3(-.8,.35,.25)),v=-rd;
    float df=max(dot(n,L1),0.)*(.72+.28*puff),d2=max(dot(n,L2),0.);
    vec3 c=alb*(vec3(.075,.10,.17)+vec3(1.,.98,.94)*df*.95+vec3(.12,.32,.75)*d2*.7+vec3(.03,.24,.14)*max(-n.y,0.)*.9);
    c*=1.-seam*.75;
    c+=pow(max(dot(n,normalize(L1+v)),0.),70.)*.55*(1.-seam)+pow(max(dot(n,normalize(L2+v)),0.),40.)*vec3(.2,.5,1.)*.3;
    float fr=pow(1.-max(dot(n,v),0.),3.);
    c+=vec3(.12,.72,1.)*fr*.85;
    c+=vec3(.13,.83,1.)*(seam*(.12+.75*uHover)+ring*(.55+.45*sin(uT*1.6)+uHover));
    col=mix(col,c,1.-smoothstep(1.-a,1.+a*.5,d));
  }
  float y=gl_FragCoord.y/uRes.y;
  col=mix(PAGE,col,smoothstep(0.,.16,y));
  col+=(hash(gl_FragCoord.xy+fract(uT))-.5)/160.;
  o=vec4(col,1);
}`;

function scene() {
  const hero = $('.hero'), cv = $('#teren'); if (!cv) return;
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram();
  try {
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  } catch (e) { console.warn('[scena]', e.message); return; }
  gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
  const U = {}; ['uC', 'uRes', 'uS', 'uT', 'uHover', 'uNet', 'uEye', 'uB', 'uRip', 'uSpot', 'uR'].forEach(n => U[n] = gl.getUniformLocation(pr, n));

  let W = 1, H = 1, S = 1, cx = 0, cy = 0, q = 1, vis = true, raf = 0, last = 0, T = 0, slow = 0;
  let R = [1, 0, 0, 0, 1, 0, 0, 0, 1], vx = 0, vy = .35, hov = 0, over = false, drag = null, net = 0, rip = 0;
  let mx = 0, my = 0, ex = 0, ey = 0, spot = 0, sx = 0, sz = 0;
  let B = [0, 1, 0], act = null;
  const F = 1.9, HOME = [0, 1, 0];

  const turn = (x, y) => { // rotire pe orizontală (y) și verticală (x)
    const a = Math.cos(y), b = Math.sin(y), c = Math.cos(x), d = Math.sin(x), r = R;
    const m = [a, 0, b, d * b, c, -d * a, -c * b, d, c * a];
    R = [0, 1, 2].flatMap(i => [0, 1, 2].map(j => m[i * 3] * r[j] + m[i * 3 + 1] * r[3 + j] + m[i * 3 + 2] * r[6 + j]));
    const n = i => { const l = Math.hypot(R[i], R[i + 1], R[i + 2]); R[i] /= l; R[i + 1] /= l; R[i + 2] /= l; }; n(0); n(3); n(6);
  };
  const size = () => {
    const r = hero.getBoundingClientRect(); W = r.width; H = r.height;
    const wide = W > 960; S = wide ? Math.min(H * 1.02, W * .56) : Math.min(W * 1.12, 620);
    cx = wide ? W * .73 : W * .5; cy = wide ? H * .50 : H - S * .54;             // cy de sus în jos
    const d = Math.min(devicePixelRatio || 1, 1.25) * q; cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    gl.viewport(0, 0, cv.width, cv.height); if (!raf) paint();
  };
  const paint = () => {
    const d = cv.width / W;
    gl.uniform2f(U.uC, cx * d, (H - cy) * d); gl.uniform2f(U.uRes, cv.width, cv.height); gl.uniform1f(U.uS, S * d);
    gl.uniform1f(U.uT, T % 1000); gl.uniform1f(U.uHover, hov); gl.uniform1f(U.uNet, net);
    gl.uniform3f(U.uEye, ex * .9, 1.9 - ey * .45, 6); gl.uniform3f(U.uB, ...B); gl.uniform3f(U.uRip, 0, 0, rip); gl.uniform3f(U.uSpot, sx, sz, spot);
    gl.uniformMatrix3fv(U.uR, false, R); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const bounce = k => { const n = 7.5625, d = 2.75; return k < 1 / d ? n * k * k : k < 2 / d ? n * (k -= 1.5 / d) * k + .75 : k < 2.5 / d ? n * (k -= 2.25 / d) * k + .9375 : n * (k -= 2.625 / d) * k + .984375; };
  const step = dt => {
    T += dt;
    ex += (mx - ex) * Math.min(1, dt * 4); ey += (my - ey) * Math.min(1, dt * 4);
    hov += ((over || drag ? 1 : 0) - hov) * Math.min(1, dt * 7); net = Math.max(0, net - dt * 1.1); if (rip) { rip += dt * .75; if (rip >= 1) rip = 0; }
    if (!drag) { const k = Math.exp(-dt * 1.4); vx *= k; vy = .35 + (vy - .35) * k; turn(vx * dt, vy * dt); }
    if (!act) { B = [0, 1 + (calm ? 0 : .05 + .05 * Math.sin(T * 1.7)), 0]; return; }
    act.t += dt;
    if (act.k === 'sut') {
      const k = Math.min(1, act.t / .7), e = 1 - Math.pow(1 - k, 1.7);
      B = [act.x * e, 1 + (act.y - 1) * e + Math.sin(k * Math.PI) * 1.1, -12.9 * e];
      if (k === 1) { net = 1; goal(); act = { k: 'plasa', t: 0, x: act.x, y: act.y }; }
    } else if (act.k === 'plasa') {
      const k = Math.min(1, act.t / .5); B = [act.x, act.y + (1 - act.y) * bounce(k), -12.9];
      if (act.t > 1.1) { act = { k: 'revine', t: 0 }; vy = 3; vx = 2; }
    } else {
      const k = Math.min(1, act.t / 1.25); B = [0, 9 - 8 * bounce(k), 0];
      if (k > .36 && !act.r) { act.r = 1; rip = .01; } if (k === 1) act = null;
    }
  };
  const loop = now => {
    raf = 0; if (!vis || document.hidden) { last = 0; return; }
    const dt = last ? Math.min(.05, (now - last) / 1000) : .016;
    if (last) { slow = slow * .92 + (now - last) * .08; if (slow > 30 && q > .5) { q = Math.max(.5, q - .2); slow = 16; size(); } }
    last = now; step(dt); paint();
    if (!calm || drag || act || Math.abs(vx) + Math.abs(vy - .35) > .05) raf = requestAnimationFrame(loop); else last = 0;
  };
  const go = () => { if (!raf && vis && !document.hidden) raf = requestAnimationFrame(loop); };

  const badge = $('#gol'); let gt = 0;
  const goal = () => { if (!badge) return; badge.classList.add('on'); clearTimeout(gt); gt = setTimeout(() => badge.classList.remove('on'), 1100); };
  const kick = (dx, dy) => { if (act) return; act = { k: 'sut', t: 0, x: clamp(-dx * 4.6, -3.7, 3.7), y: clamp(2.1 + dy * 1.4, 1.1, 3.1) }; vx = -14; vy = -dx * 10; rip = .01; go(); };

  const at = e => { const r = hero.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const rel = ([x, y]) => { const k = S * F / 6; return [(x - cx) / k, (y - cy + S * .02) / k]; };
  const free = e => !e.target.closest('a,button');
  hero.addEventListener('pointermove', e => {
    const p = at(e), [a, b] = rel(p); mx = p[0] / W * 2 - 1; my = p[1] / H * 2 - 1;
    if (drag) { const k = S * F / 6, dx = (p[0] - drag.x) / k, dy = (p[1] - drag.y) / k, dt = Math.max(.008, (e.timeStamp - drag.ts) / 1000); turn(dy, dx); vx = clamp(dy / dt, -12, 12); vy = clamp(dx / dt, -12, 12); drag.m += Math.abs(dx) + Math.abs(dy); drag.x = p[0]; drag.y = p[1]; drag.ts = e.timeStamp; }
    over = !act && free(e) && Math.hypot(a, b) < 1.02; hero.style.cursor = drag ? 'grabbing' : over ? 'grab' : '';
    /* punctul de pe teren aflat sub mouse */
    const ux = (p[0] - cx) / S, uy = (cy - p[1]) / S, tl = Math.hypot(.7, 6), fy = -.7 / tl, fz = -6 / tl, ry = uy * -fz + F * fy, rz = uy * fy + F * fz;
    if (ry < -.03 && e.pointerType !== 'touch') { const t = 1.9 / -ry; sx = ux * t; sz = 6 + rz * t; spot = 1; } else spot = 0;
    go();
  });
  hero.addEventListener('pointerdown', e => { const p = at(e), [a, b] = rel(p); if (act || !free(e) || e.button || Math.hypot(a, b) > 1.02) return; drag = { x: p[0], y: p[1], ts: e.timeStamp, m: 0, a, b }; if (e.pointerType === 'mouse') { hero.setPointerCapture(e.pointerId); e.preventDefault(); } go(); });
  hero.addEventListener('pointerup', () => { if (drag && drag.m < .06) kick(drag.a, drag.b); drag = null; hero.style.cursor = ''; });
  hero.addEventListener('pointercancel', () => { drag = null; });
  hero.addEventListener('pointerleave', () => { over = false; spot = 0; mx = my = 0; });
  const b = $('#sut'); if (b) { b.hidden = false; b.onclick = () => kick(Math.random() * 1.4 - .7, Math.random() - .5); }
  new IntersectionObserver(e => { vis = e[0].isIntersecting; go(); }).observe(hero);
  document.addEventListener('visibilitychange', go);
  new ResizeObserver(size).observe(hero);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); vis = false; cv.style.display = 'none'; });
  turn(.35, .5); size(); hero.classList.add('viu'); go();
}

/* ───────── tabla tactică din secțiunea Simulator ───────── */
function board() {
  const g = $('#jucatori'); if (!g) return; const NS = 'http://www.w3.org/2000/svg';
  const mk = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); g.append(e); return e; };
  const L = [[60, 300], [230, 110], [200, 230], [200, 370], [230, 490], [420, 190], [380, 300], [420, 410], [640, 110], [700, 300], [640, 490]];
  const line = mk('path', { fill: 'none', stroke: '#22d3ff', 'stroke-width': 5, 'stroke-dasharray': '4 12', 'stroke-linecap': 'round' });
  const P = [];
  L.forEach(([x, y], i) => P.push({ x, y, i, t: 0 })); L.forEach(([x, y], i) => P.push({ x: 1200 - x * .93, y: 600 - y, i: i + 11, t: 1 }));
  P.forEach(p => { p.e = mk('circle', { r: 17, fill: p.t ? '#ffcc00' : '#22d3ff', stroke: '#04112a', 'stroke-width': 5 }); });
  const ball = mk('circle', { r: 10, fill: '#fff', stroke: '#04112a', 'stroke-width': 4 });
  let from = 0, to = 2, k = 0, t = 0, last = 0, on = false, raf = 0;
  const place = dt => {
    t += dt; k += dt * .85;
    P.forEach(p => { const run = p.i % 11 ? 1 : .25; p.cx = p.x + Math.sin(t * .5 + p.i * 1.7) * 44 * run + (p.t ? -1 : 1) * Math.sin(t * .22) * 60 * run; p.cy = p.y + Math.cos(t * .43 + p.i * 2.3) * 30 * run; p.e.setAttribute('cx', p.cx.toFixed(1)); p.e.setAttribute('cy', p.cy.toFixed(1)); });
    if (k >= 1.35) { k = 0; from = to; const c = P.filter(p => !p.t && p.i !== from).sort((a, b) => Math.hypot(a.cx - P[from].cx, a.cy - P[from].cy) - Math.hypot(b.cx - P[from].cx, b.cy - P[from].cy)); to = c[Math.floor(Math.random() * 4)].i; }
    const a = P[from], b = P[to], e = 1 - Math.pow(1 - Math.min(1, k), 2.2);
    ball.setAttribute('cx', (a.cx + (b.cx - a.cx) * e + 20).toFixed(1)); ball.setAttribute('cy', (a.cy + (b.cy - a.cy) * e + 12).toFixed(1));
    line.setAttribute('d', `M${a.cx.toFixed(1)} ${a.cy.toFixed(1)}L${b.cx.toFixed(1)} ${b.cy.toFixed(1)}`);
  };
  const loop = n => { raf = 0; if (!on || document.hidden) { last = 0; return; } place(last ? Math.min(.05, (n - last) / 1000) : .016); last = n; raf = requestAnimationFrame(loop); };
  place(0); if (calm) return;
  const go = () => { if (!raf) raf = requestAnimationFrame(loop); };
  new IntersectionObserver(e => { on = e[0].isIntersecting; if (on) go(); }).observe(g.ownerSVGElement); document.addEventListener('visibilitychange', go);
}

/* ───────── înclinare 3D și lumină după mouse ───────── */
function tilt() {
  if (!fine || calm) return;
  $$('[data-tilt]').forEach(el => {
    const max = +el.dataset.tilt || 7; let r = null, f = 0, x = 0, y = 0;
    el.addEventListener('pointerenter', () => { r = el.getBoundingClientRect(); el.classList.add('sub'); });
    el.addEventListener('pointermove', e => { if (!r) return; x = clamp((e.clientX - r.left) / r.width, 0, 1); y = clamp((e.clientY - r.top) / r.height, 0, 1);
      if (!f) f = requestAnimationFrame(() => { f = 0; const s = el.style; s.setProperty('--ry', ((x - .5) * 2 * max).toFixed(2) + 'deg'); s.setProperty('--rx', ((.5 - y) * 2 * max).toFixed(2) + 'deg'); s.setProperty('--mx', (x * 100).toFixed(1) + '%'); s.setProperty('--my', (y * 100).toFixed(1) + '%'); }); });
    el.addEventListener('pointerleave', () => { r = null; cancelAnimationFrame(f); f = 0; el.classList.remove('sub'); el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });
  $$('a.btn').forEach(b => { b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.translate = `${((e.clientX - r.left) / r.width - .5) * 10}px ${((e.clientY - r.top) / r.height - .5) * 8}px`; }); b.addEventListener('pointerleave', () => { b.style.translate = ''; }); });
}

/* ───────── apariții la derulare, fereastra care se ridică, bara de sus ───────── */
function scroll() {
  const top = $('header'), win = $('.win'); let f = 0;
  const run = () => { f = 0; top.classList.toggle('plin', scrollY > 30); if (win && !calm) { const r = win.parentElement.getBoundingClientRect(), k = clamp((innerHeight * 1.05 - (r.bottom - win.offsetHeight)) / (innerHeight * .75), 0, 1); win.style.setProperty('--up', ((1 - k) * 34).toFixed(2) + 'deg'); } };
  addEventListener('scroll', () => { if (!f) f = requestAnimationFrame(run); }, { passive: true }); addEventListener('resize', run); run();
  if (calm) return;
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vazut'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rv').forEach(e => io.observe(e));
}

[scroll, tilt, board, scene].forEach(f => { try { f(); } catch (e) { console.warn('[scena]', e); $$('.rv').forEach(x => x.classList.add('vazut')); } });
})();
