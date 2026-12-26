/* portar.js — portarul din poartă: model 3D desenat în timp real și mișcat cu fizică (îl încarcă stadion.js).
   Modelul, portar.bin, e făcut de tools/jucator/portar3d.mjs. Lumea: metri, iarba la y = 0, camera în (0, .17, .92);
   +x = dreapta ecranului = stânga portarului. O poziție a corpului e un șir de 34 de numere (vezi POZA).
   La șut: tresare, își ia avânt, se desprinde, zboară pe o traiectorie balistică cu mâinile întinse spre minge,
   cade, alunecă, ridică iarbă, se uită după minge, se ridică și revine. Nu o prinde niciodată. */
const RAD = Math.PI / 180, GR = 9.81;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, intre = (a, b) => a + Math.random() * (b - a);
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const amesteca = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/* matrice 3×3 pe rânduri */
const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const mm = (a, b) => [a[0] * b[0] + a[1] * b[3] + a[2] * b[6], a[0] * b[1] + a[1] * b[4] + a[2] * b[7], a[0] * b[2] + a[1] * b[5] + a[2] * b[8], a[3] * b[0] + a[4] * b[3] + a[5] * b[6], a[3] * b[1] + a[4] * b[4] + a[5] * b[7], a[3] * b[2] + a[4] * b[5] + a[5] * b[8], a[6] * b[0] + a[7] * b[3] + a[8] * b[6], a[6] * b[1] + a[7] * b[4] + a[8] * b[7], a[6] * b[2] + a[7] * b[5] + a[8] * b[8]];
const ap = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]], tr = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const rot = (ax, u) => { const [x, y, z] = norm(ax), c = Math.cos(u), s = Math.sin(u), t = 1 - c; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; };
const Rx = g => { const c = Math.cos(g * RAD), s = Math.sin(g * RAD); return [1, 0, 0, 0, c, -s, 0, s, c]; }, Ry = g => { const c = Math.cos(g * RAD), s = Math.sin(g * RAD); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, Rz = g => { const c = Math.cos(g * RAD), s = Math.sin(g * RAD); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const reper = (d0, h0, d1, h1) => { const F = (d, h) => { d = norm(d); h = norm(sub(h, sc(d, dot(d, h)))); const k = cross(d, h); return [d[0], h[0], k[0], d[1], h[1], k[1], d[2], h[2], k[2]]; }; return mm(F(d1, h1), tr(F(d0, h0))); };
const leagan = (a, b) => { const c = cross(a, b), s = len(c); return s < 1e-6 ? ID : rot(c, Math.atan2(s, dot(a, b))); };
const rasucire = (L, h0, h1, d) => { const a = ap(L, h0), p = norm(sub(a, sc(d, dot(a, d)))), q = norm(sub(h1, sc(d, dot(h1, d)))); return Math.atan2(dot(cross(p, q), d), dot(p, q)); };

/* ── poziții ──
   0 înclinare spre stânga lui, 1 aplecare, 2 îndoire laterală, 3–5 cap (întoarcere, aplecare, înclinare), 6–9 picior stâng (ridicat, depărtat, genunchi, gleznă),
   10–13 picior drept, 14–22 braț stâng (braț, antebraț, palmă: direcții față de trunchi), 23–31 braț drept, 32 umăr ridicat, 33 răsucire */
const POZA = (ro, inc, indoi, cap, st, dr, bs, bd, cl = 6, rs = 0) => { const pic = ([f, a, k, g]) => [f, a, k, g ?? inc - f + k]; return [ro, inc, indoi, ...cap, ...pic(st), ...pic(dr), ...bs.flat(), ...bd.flat(), cl, rs]; };
const brate = (u, v, p) => [[u, v, p], [u, v, p].map(x => [-x[0], x[1], x[2]])], DREPT = (inc, cap, pic, b, cl) => POZA(0, inc, 0, cap, pic, pic, b[0], b[1], cl);
const TRESARIRE = DREPT(21, [0, -16, 0], [40, 22, 60], brate([.76, -.55, .35], [.52, .06, .85], [-.3, .02, .95]), 6),
  AVANT = POZA(9, 30, 9, [20, -16, 5], [62, 14, 104], [30, 42, 40], [[.55, -.78, .30], [.44, -.36, .82], [-.2, 0, .98]], [[-.34, -.78, .52], [.40, -.38, .83], [.25, 0, .97]], 4),
  MAINI_IN_CAP = DREPT(6, [0, 20, 0], [6, 8, 10], brate([.80, .40, .28], [-.74, .66, -.02], [-.2, -.92, .2]), 16),
  MAINI_IN_SOLD = DREPT(5, [0, 18, 0], [6, 9, 10], brate([.58, -.78, -.2], [-.78, -.42, .42], [-.9, 0, -.42]), 4),
  palme = d => DREPT(15, [0, -8, 0], [34, 14, 46], brate([.28 + .22 * d, -.55, .79], [-.62 + .4 * d, .2, .76], [-1, 0, .05]), 5);
const ATERIZARE = POZA(90, 8, 3, [14, 6, 16], [20, -4, 40, -14], [44, 6, 80, -12], [[.14, .97, .2], [.02, .93, .36], [-.7, 0, .7]], [[-.1, .55, .83], [.12, .78, .61], [0, -.8, .6]], 14);
/* curbă netedă prin pozițiile-cheie [secunda, poziție], fără depășiri între ele */
const curba = (K, t) => {
  const n = K.length; if (t <= K[0][0]) return K[0][1].slice(); if (t >= K[n - 1][0]) return K[n - 1][1].slice();
  let i = 0; while (K[i + 1][0] <= t) i++;
  const [t0, a] = K[i], [t1, b] = K[i + 1], h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u, A = K[i - 1], Z = K[i + 2], panta = (x, y) => x * y > 0 ? 2 * x * y / (x + y) : 0;
  return a.map((x, k) => { const d = (b[k] - x) / h, m0 = A ? panta((x - A[1][k]) / (t0 - A[0]), d) : 0, m1 = Z ? panta(d, (Z[1][k] - b[k]) / (Z[0] - t1)) : 0; return (2 * u3 - 3 * u2 + 1) * x + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * h * m1; });
};
/* aceeași curbă, în cerc: saltul pe vârfuri din poziția de gardă */
const ciclu = (L, f) => { const n = L.length, s = (f % 1) * n, i = Math.floor(s), u = s - i, p0 = L[(i + n - 1) % n], p1 = L[i % n], p2 = L[(i + 1) % n], p3 = L[(i + 2) % n]; return p1.map((x, k) => x + .5 * u * (p2[k] - p0[k] + u * (2 * p0[k] - 5 * x + 4 * p2[k] - p3[k] + u * (3 * (x - p2[k]) + p3[k] - p0[k])))); };
const oglinda = q => { const r = q.slice(); for (const i of [0, 2, 3, 5, 33]) r[i] = -q[i]; for (let k = 0; k < 4; k++) { r[6 + k] = q[10 + k]; r[10 + k] = q[6 + k]; } for (let k = 0; k < 9; k++) { const s = k % 3 ? 1 : -1; r[14 + k] = s * q[23 + k]; r[23 + k] = s * q[14 + k]; } return r; };
const pasi = (q, faza, cat) => { const l = Math.sin(faza * 2 * Math.PI); for (const [o, v] of [[6, l], [10, -l]]) if (v > 0) { q[o] += 16 * v * cat; q[o + 2] += 30 * v * cat; q[o + 3] += 10 * v * cat; } return q; };

/* ── fișierul: triunghiurile se refac din muchie în muchie (vezi tools/jucator/codec.mjs) ── */
function despacheteaza(buf) {
  const d = new DataView(buf), n = d.getUint32(4, true), A = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), S = {}, i = {}, M = {}; let o = 8 + n;
  for (const [nume, l] of A.s) { S[nume] = new Uint8Array(buf, o, l); i[nume] = 0; o += l; }
  const op = S.op, ex = S.ex, lat = S.lat, HM = (1 << 19) - 1, cit = k => { let v = S[k][i[k]++]; if (v === 255) { v = lat[i.lat] | lat[i.lat + 1] << 8; i.lat += 2; } return v & 1 ? -(v + 1) / 2 : v / 2; };
  for (const g of A.g) {
    const N = g.v, Q = new Int32Array(N * 3), at = {}, T = new Uint16Array(g.t * 3), nx = new Int32Array(N).fill(-1), pv = new Int32Array(N).fill(-1), ha = new Uint32Array(HM + 1).fill(0xffffffff), st = []; let nt = 0, cate = 0, u0 = -1;
    for (const x of g.a) at[x] = new Uint8Array(N);
    const are = (a, b, pune) => { const k = a * 65536 + b; let h = Math.imul(k, 2654435761) >>> 13; for (; ;) { const v = ha[h]; if (v === k) return true; if (v === 0xffffffff) { if (pune) ha[h] = k; return false; } h = h + 1 & HM; } };
    const nou = (a, b, c) => { const v = cate++; for (let k = 0; k < 3; k++) Q[v * 3 + k] = cit('p' + k) + (a < 0 ? (u0 < 0 ? 0 : Q[u0 * 3 + k]) : Q[a * 3 + k] + Q[b * 3 + k] - Q[c * 3 + k]); for (const x of g.a) at[x][v] = cit(x) + (a < 0 ? 128 : at[x][a] + at[x][b] >> 1); u0 = v; return v; };
    const vechi = () => { const v = ex[i.ex] | ex[i.ex + 1] << 8; i.ex += 2; return v; };
    const tri = (a, b, c) => { T[nt++] = a; T[nt++] = b; T[nt++] = c; are(a, b, 1); are(b, c, 1); are(c, a, 1); };
    while (nt < T.length) {
      const v = [0, 0, 0].map(() => op[i.op++] === 0 ? nou(-1) : vechi()); tri(v[0], v[1], v[2]);
      for (let k = 2; k >= 0; k--) st.push(v[(k + 1) % 3], v[k], v[(k + 2) % 3]);
      nx[v[1]] = v[0]; pv[v[0]] = v[1]; nx[v[0]] = v[2]; pv[v[2]] = v[0]; nx[v[2]] = v[1]; pv[v[1]] = v[2];
      while (st.length) { const c = st.pop(), b = st.pop(), a = st.pop(); if (are(a, b)) continue; const s = op[i.op++]; if (s === 4) continue; const x = s === 0 ? nou(a, b, c) : s === 1 ? nx[b] : s === 2 ? pv[a] : vechi(); tri(a, b, x); nx[a] = x; pv[x] = a; nx[x] = b; pv[b] = x; st.push(a, x, b, x, b, a); }
    }
    M[g.n] = { P: Float32Array.from(Q, q => q / A.pas), T, at, n: N };
  }
  return { A, M };
}
function normale({ P, T }) {
  const N = new Float32Array(P.length);
  for (let i = 0; i < T.length; i += 3) { const a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3, x1 = P[b] - P[a], y1 = P[b + 1] - P[a + 1], z1 = P[b + 2] - P[a + 2], x2 = P[c] - P[a], y2 = P[c + 1] - P[a + 1], z2 = P[c + 2] - P[a + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; for (const q of [a, b, c]) { N[q] += x; N[q + 1] += y; N[q + 2] += z; } }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}

/* ── desenul: piele, stofă, mănuși și păr, luminate de cele patru nocturne ale scenei; mâinile, picioarele și trunchiul își fac umbră unele altora ── */
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler3D;
const vec3 LK=vec3(.5420,.5769,.6119),L2=vec3(-.6225,.5361,.5706),L0=vec3(-.5563,.4486,-.6998),L1=vec3(.6337,.4164,-.6518);
`;
const VS = HEAD + `
layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec4 bi;layout(location=3)in vec4 bw;layout(location=4)in vec2 a;
uniform vec4 uB[72],uCA[15],uCB[15];uniform mat4 M;uniform float fir,gros;
out vec3 vp,vn,vb,vbn,vsh;out vec2 va;out float vh,vao;
void main(){
 vec3 q=p,N=n.xyz;vh=0.;
 if(gros>0.){float h=(float(gl_InstanceID)+.5)/fir;vh=h;N=normalize(mix(N,normalize(p-vec3(0,1.705,.012)),.72));float g=gros*(.08+.92*a.x)*(1.10-.20*smoothstep(1.62,1.80,p.y))*(1.+.13*sin(p.x*95.+p.y*61.)*sin(p.z*83.-p.y*47.));q+=N*g*h;}
 vec4 r0=vec4(0),r1=vec4(0),r2=vec4(0);for(int i=0;i<4;i++){int b=int(bi[i]+.5)*3;r0+=uB[b]*bw[i];r1+=uB[b+1]*bw[i];r2+=uB[b+2]*bw[i];}
 vec3 w=vec3(dot(r0.xyz,q)+r0.w,dot(r1.xyz,q)+r1.w,dot(r2.xyz,q)+r2.w),m=normalize(vec3(dot(r0.xyz,N),dot(r1.xyz,N),dot(r2.xyz,N)));
 float occ=1.;vec3 sh=vec3(1);
 for(int i=0;i<15;i++){vec3 A=uCA[i].xyz,ab=uCB[i].xyz-A;float R=uCA[i].w,L=dot(ab,ab)+1e-5;vec3 d=A+ab*clamp(dot(w-A,ab)/L,0.,1.)-w;float l=length(d)+1e-4,alt=smoothstep(R*1.02,R*1.8,l);
  occ*=1.-alt*.85*max(0.,dot(m,d/l)+.15)*min(1.,R*R*1.7/(l*l));
  for(int k=0;k<3;k++){vec3 s=k==0?LK:k==1?L1:L0;float t=max(0.,dot(A+ab*.5-w,s));vec3 x=w+s*t,e=A+ab*clamp(dot(x-A,ab)/L,0.,1.)-x;sh[k]*=1.-alt*step(.03,t)*(1.-smoothstep(R*.55,R*1.3+t*.22,length(e)))*.9;}}
 vp=w;vn=m;vb=p;vbn=n.xyz;va=a;vsh=sh;vao=occ*mix(1.,a.y,.85)*mix(.55,1.,smoothstep(-.02,.34,w.y));
 gl_Position=M*vec4(w,1);}`;
const FS = HEAD + `
in vec3 vp,vn,vb,vbn,vsh;in vec2 va;in float vh,vao;out vec4 o;uniform int mat;uniform sampler2D ts;uniform sampler3D zg;uniform float px;
const vec3 kc=vec3(1.,.197,.0023),ac=vec3(.010,.012,.020),pc=vec3(.86,.88,.92);
vec3 lum(vec3 N,vec3 V,vec3 L,vec3 C,float s,vec3 al,float ro,float f0,vec3 wr){float nl=dot(N,L);vec3 d=max(vec3(0),(nl+wr)/(1.+wr));float a=ro*ro,a2=a*a;vec3 h=normalize(L+V);float nh=max(0.,dot(N,h)),nv=max(.04,dot(N,V)),k=nh*nh*(a2-1.)+1.,D=a2/(3.1416*k*k),F=f0+(1.-f0)*pow(1.-max(0.,dot(V,h)),5.),G=.25/mix(1.,nv*max(nl,0.),1.-a*.5)/max(.12,mix(nv,1.,a));return C*s*(al*d*.3183+D*F*G*max(nl,0.));}
float zgm(vec3 q){return texture(zg,q).r;}
void main(){
 vec3 N=normalize(vn),V=normalize(vec3(0,.17,.92)-vp);bool din=!gl_FrontFacing;if(din)N=-N;
 float ao=vao,ro=.62,f0=.04,sh=0.,t=va.x*63.75,m=max(1.2,px*1000.);vec3 al=kc,wr=vec3(.10);
 if(mat==0){float d=(vb.x+vb.y*.55)*46.;al*=1.+(smoothstep(.30,.42,abs(fract(d)-.5))-.5)*.09*smoothstep(1.2,.5,px*4.1);
  bool mn=abs(vb.x)>.235&&vb.y>1.1;if(mn)al=mix(al,ac,smoothstep(.5,-.5,(t-15.)/m));al*=1.-.30*smoothstep(1.6+px*500.,.4,abs(t-(mn?20.:17.)));
  if(vbn.z>.2&&vb.y>1.12&&vb.y<1.45&&abs(vb.x)<.16){float s=texture(ts,vec2((vb.x+.16)/.32,(1.45-vb.y)/.33)).r;al=mix(al,pc,s);ro=mix(ro,.5,s);}
  al*=.94+.12*zgm(vb*9.);sh=.45;}
 else if(mat==1){al=ac;sh=.4;}
 else if(mat==2){al=mix(vec3(.012,.015,.024),kc,smoothstep(.5,-.5,(t-8.)/m));al*=1.-.28*smoothstep(1.6+px*500.,.4,abs(t-16.));al*=.94+.12*zgm(vb*9.);sh=.45;}
 else if(mat==3){float z1=zgm(vb*6.1),z2=zgm(vb*23.);al=vec3(.150,.070,.038)*(.84+.26*z1+.10*z2);ro=.54+.10*z2;f0=.028;wr=vec3(.30,.13,.08);N=normalize(N+(vec3(z2,zgm(vb*23.+.33),z1)-.5)*.10);}
 else if(mat==4){al=vb.y>.446?ac:kc*.96;al*=1.-.05*abs(fract(vb.y*110.)-.5);sh=.45;if(vb.y>.408&&vb.y<.427)al=ac;}
 else if(mat==5){al=vb.y<.004?vec3(.03):vec3(.52,.54,.58);if(vb.y>.004&&vb.y<.016)al=ac*.6;ro=.45;}
 else if(mat==6){float f=zgm(vb*3.1+.37);vec3 w=vec3(cos(vh*7.+f*19.),sin(vh*6.+f*23.),sin(vh*7.+f*17.+1.6))*.0042*vh;float a=zgm((vb+w)*15.),b=zgm((vb-w*.6)*41.+.21),k=a*.66+b*.34,pr=mix(.12,.57,pow(vh,1.3));if(smoothstep(pr-.05,pr+.07,k)<.35)discard;al=mix(vec3(.0060,.0040,.0030),vec3(.062,.034,.020),smoothstep(.40,.92,k)*(.15+.85*vh));ro=.70;f0=.022;ao*=.18+.82*vh*vh;wr=vec3(.34,.25,.18);N=normalize(N+(vec3(a,b,f)-.55)*.9);}
 else if(mat==7){al=kc*(.95+.05*step(.5,fract(vb.y*95.+vb.x*40.)));al=mix(al,ac,smoothstep(.5,-.5,(t-30.)/m));ro=.66;sh=.35;ao=max(ao,.3);}
 else{al=mix(vec3(.50,.55,.62),vec3(.012,.33,.66),smoothstep(.5,-.5,(t-26.)/m));ro=.46;f0=.05;sh=.2;ao=max(ao,.34);}
 if(din){if(mat==0&&abs(vb.x)<.215)ao*=.55;else{al*=.5;ao*=.5;}}
 ao=max(ao,mat<3?.28:.12);
 float nv=max(0.,dot(N,V)),fr=pow(1.-nv,4.);
 vec3 cer=mix(vec3(.030,.058,.020),vec3(.085,.115,.200),N.y*.5+.5);                    /* de jos vine verdele ierbii, de sus albastrul nopții */
 vec3 c=al*cer*ao*1.6*(1.-.25*fr);
 c+=lum(N,V,LK,vec3(3.6,3.45,3.25),vsh.x*mix(1.,ao,.35),al,ro,f0,wr)+lum(N,V,L2,vec3(1.3,1.4,1.6),mix(1.,ao,.6),al,ro,f0,wr*.5);
 c+=(lum(N,V,L1,vec3(5.4,5.6,6.1),vsh.y,al,ro,f0,wr*.5)+lum(N,V,L0,vec3(4.6,4.8,5.3),vsh.z,al,ro,f0,wr*.5))*(mat==6?.16:1.);
 c+=vec3(.34,.50,.85)*pow(1.-nv,3.)*(vsh.y*max(0.,dot(N,L1)+.45)+vsh.z*max(0.,dot(N,L0)+.45))*(al*.5+.07)*ao*(mat==6?.1:1.);   /* conturul de la nocturnele din spate */
 c+=cer*fr*.12*ao*(1.-sh)+sh*fr*(al*.6+.05)*cer*1.4*ao;
 c*=1.12;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(.4545));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;o=vec4(c,1);}`;
/* firele de iarbă și pământul ridicate la cădere */
const PV = `#version 300 es
layout(location=0)in vec4 d;layout(location=1)in vec3 c;uniform vec3 uFit;uniform vec2 uRes;out vec3 vc;out float va;
void main(){vc=c;va=d.w;gl_Position=vec4(((d.xy-uFit.xy)/uFit.z)/uRes*2.-1.,0,1);gl_PointSize=clamp(d.z/uFit.z,1.5,14.);}`;
const PF = `#version 300 es
precision mediump float;in vec3 vc;in float va;out vec4 o;void main(){float a=va*smoothstep(.5,.25,length(gl_PointCoord-.5));o=vec4(vc*a,a);}`;

export async function creeaza(gl, url, loc) {
  const r = await fetch(url); if (!r.ok) throw new Error('portar.bin ' + r.status);
  let bin = await r.arrayBuffer(); if (new Uint8Array(bin, 0, 1)[0] === 31) bin = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const { A, M: plase } = despacheteaza(bin), B = A.oase, cadre = A.cadre, KX = loc.x, KZ = loc.z;
  try { await Promise.race([document.fonts.load('700 100px Rajdhani', 'rGdbet1'), new Promise(ok => setTimeout(ok, 1200))]); } catch (e) { /* rămâne fontul de rezervă */ }

  /* ── scheletul: 24 de oase; 0 bazin, 1–3 trunchi, 4–5 gât și cap, apoi stânga (6–14) și dreapta (15–23): coapsă, gambă, laba, claviculă, braț ×2, antebraț ×2, mână ── */
  const schelet = (r, radacina) => { const R = [], P = []; B.forEach((b, i) => { if (b.p < 0) { R[i] = r[i] || ID; P[i] = radacina; } else { R[i] = r[i] ? mm(R[b.p], r[i]) : R[b.p]; P[i] = add(ap(R[b.p], sub(b.a, B[b.p].a)), P[b.p]); } }); return { R, P }; };
  const trunchi = q => mm(mm(mm(mm(Rz(-q[0]), Rx(q[1])), mm(Rz(-q[2] * .35), Rx(4))), mm(Rz(-q[2] * .35), mm(Ry(q[33] * .5), Rx(3)))), mm(Rz(-q[2] * .3), Ry(q[33] * .5)));
  const rotire = q => { // rotația fiecărui os pentru o poziție
    const r = [];
    r[0] = mm(Rz(-q[0]), Rx(q[1])); r[1] = mm(Rz(-q[2] * .35), Rx(4)); r[2] = mm(Rz(-q[2] * .35), mm(Ry(q[33] * .5), Rx(3))); r[3] = mm(Rz(-q[2] * .3), Ry(q[33] * .5));
    r[4] = mm(Ry(q[3] * .4), mm(Rz(q[5] * .4), Rx(q[4] * .4))); r[5] = mm(Ry(q[3] * .6), mm(Rz(q[5] * .6), Rx(q[4] * .6)));
    const T = mm(mm(mm(r[0], r[1]), r[2]), r[3]);
    for (let s = 0; s < 2; s++) {
      const sg = s ? -1 : 1, o = 6 + s * 9, l = 6 + s * 4, a = 14 + s * 9, W = A.maini[s], abd = q[l + 1];
      r[o] = mm(Rz(sg * abd), mm(Rx(-q[l]), Ry(sg * 9))); r[o + 1] = Rx(q[l + 2]); r[o + 2] = mm(Rx(-q[l + 3]), Rz(-sg * Math.max(0, abd - 4) * .8)); r[o + 3] = Rz(sg * q[32]);
      const du = norm(ap(T, [q[a], q[a + 1], q[a + 2]])); let df = norm(ap(T, [q[a + 3], q[a + 4], q[a + 5]]));
      if (len(cross(du, df)) < .14) { const fata = ap(T, [0, 0, 1]); df = norm(add(df, sc(norm(sub(fata, sc(du, dot(fata, du)))), .16))); }   // cotul rămâne măcar puțin îndoit
      const h1 = norm(cross(du, df)), Lu = leagan(W.du0, du), tu = rasucire(Lu, W.h0, h1, du), Lf = reper(W.df0, W.h0, df, h1), U1 = mm(rot(du, tu * .45), Lu), U2 = mm(rot(du, tu), Lu);
      const pal = norm(ap(T, [q[a + 6], q[a + 7], q[a + 8]])), H = reper(W.dh0, W.pal0, norm(add(df, sc(pal, .05))), pal), dht = norm(ap(H, W.df0)), Lw = leagan(df, dht), tw = rasucire(mm(Lw, Lf), W.h0, ap(H, W.h0), dht), F1 = mm(rot(df, tw * .15), Lf), F2 = mm(rot(df, tw * .55), Lf);
      r[o + 4] = mm(tr(mm(T, r[o + 3])), U1); r[o + 5] = mm(tr(U1), U2); r[o + 6] = mm(tr(U2), F1); r[o + 7] = mm(tr(F1), F2); r[o + 8] = mm(tr(F2), H);
    }
    return r;
  };
  /* punctele de la capetele corpului, în poziția dată: pentru iarbă, cadrul desenului și firele ridicate */
  const puncte = S => A.atinge.map(p => { let x = 0, y = 0, z = 0; for (let k = 3; k < 11; k += 2) { const w = p[k + 1] / 255; if (!w) continue; const b = p[k], a = B[b].a, v = ap(S.R[b], [p[0] - a[0], p[1] - a[1], p[2] - a[2]]); x += w * (v[0] + S.P[b][0]); y += w * (v[1] + S.P[b][1]); z += w * (v[2] + S.P[b][2]); } return [x, y, z]; });
  const cedeaza = A.atinge.map(p => { const o = p[3] >= 15 ? p[3] - 9 : p[3]; return o === 14 ? .15 : o >= 12 && o <= 13 ? .11 : o >= 10 && o <= 11 ? .07 : o === 9 ? .03 : 0; });   // brațele intră puțin în iarbă: corpul e cel care se sprijină
  const inalt = q => -Math.min(...puncte(schelet(rotire(q), [0, 0, 0])).map((p, i) => p[1] + cedeaza[i]));      // cât stă bazinul deasupra ierbii ca să o atingă
  const LBRAT = len(sub(B[12].a, B[10].a)) + len(sub(B[14].a, B[12].a)) + .17;

  const st = { mod: 'garda', T: 0, t: 0, x: KX, y: .9, z: KZ, q: cadre[0].slice(), sens: 1, d: null, din: null, amestec: 0, atent: 0, bate: intre(4, 8), bataie: -1, mb: [0, 0], ecran: null, S: null, yaw: 0, pit: 0, h: null, merge: false }, fire = [];

  /* privirea urmează mingea, lin: când trece prin spate, capul rămâne întors pe partea pe care era */
  const priveste = (q, tinta, cat, dt) => { if (cat <= 0) return; const T = trunchi(q), d = ap(tr(T), norm(sub(tinta, add([st.x, st.y, st.z], ap(T, [0, .64, .03]))))), lat = Math.hypot(d[0], d[2]);
    let yaw = Math.atan2(d[0], d[2]) / RAD; if (Math.abs(yaw) > 125 && st.yaw) yaw = Math.sign(st.yaw) * Math.abs(yaw);
    const f = Math.min(1, dt * 11); st.yaw += (clamp(yaw, -72, 72) * ss(.12, .5, lat) - st.yaw) * f; st.pit += (clamp(Math.atan2(-d[1], lat) / RAD, -36, 46) - st.pit) * f;
    q[3] = mix(q[3], st.yaw, cat); q[4] = mix(q[4], st.pit, cat); q[33] = mix(q[33], st.yaw * .42, cat * ss(40, 70, Math.abs(st.yaw))); };
  /* brațele se întind spre locul prin care trece mingea; cel de sus ajunge mai departe */
  const intinde = (q, C, cat) => { const Ti = tr(trunchi(q)), S = schelet(rotire(q), [st.x, st.y, st.z]), fata = ap(Ti, [0, 0, 1]);
    for (let s = 0; s < 2; s++) { const sus = (st.sens > 0) === (s === 1), d = ap(Ti, norm(sub(sus ? C : [C[0], C[1] - .2, C[2]], S.P[10 + s * 9]))), w = sus ? cat : cat * .82, o = 14 + s * 9;
      const nou = [...norm(amesteca(q.slice(o, o + 3), d, w)), ...norm(amesteca(q.slice(o + 3, o + 6), norm(add(d, [0, .07, 0])), w)), ...norm(amesteca(q.slice(o + 6, o + 9), fata, w))]; q.splice(o, 9, ...nou); } };

  const sut = (minge, tc) => {
    const C = minge(tc), o = C[0] - st.x, gresit = Math.abs(o) < 2 || Math.random() < .08, sens = (o < 0 ? -1 : 1) * (gresit ? -1 : 1), sus = C[1] > .95;   // când mingea e prea aproape de el, ghicește greșit colțul
    const M = sus ? [5, 6, 7, 8, 9, 10, 11, 12, 13] : [15, 16, 17, 18, 19, 20, 21, 21, 22], og = q => sens > 0 ? q : oglinda(q), K = n => og(cadre[n]);
    const tOff = sus ? .34 : .30, x0 = st.x + sens * .17, y0 = inalt(K(M[1])), umar = schelet(rotire(K(M[4])), [0, 0, 0]).P[sens > 0 ? 19 : 10], Tf = tc - tOff;
    /* viteza de la desprindere: cât să ajungă umărul la un braț întins (și încă puțin) de minge — deci mingea trece pe lângă mănuși */
    const n = norm(sub(C, [x0, y0 + .45, KZ])), tinta = sub(sub(C, sc(n, LBRAT + intre(.3, .44))), umar);
    let vx = (tinta[0] - x0) / Tf, vy = (tinta[1] - y0) / Tf + GR * Tf / 2;
    if (gresit) { vx = sens * intre(2, 3.1); vy = sus ? intre(1.2, 2) : intre(.2, .7); }
    vx = sens * clamp(vx * sens, 1.2, 5.8); vy = clamp(vy, .2, 3.7);
    for (let i = 0; i < 24 && len(sub(C, add([x0 + vx * Tf, Math.max(.2, y0 + vy * Tf - GR / 2 * Tf * Tf), KZ], umar))) < LBRAT + .17; i++) { vx *= .93; vy *= .95; }
    const zbor = (vy + Math.sqrt(vy * vy + 2 * GR * Math.max(.1, y0 - .2))) / GR, tJ = clamp(tOff + zbor, tc + .16, 1.3), supar = [MAINI_IN_CAP, MAINI_IN_CAP, MAINI_IN_SOLD][Math.random() * 3 | 0], R = Math.max(1.5, tJ + .5);
    const chei = [[0, st.q], [.07, og(TRESARIRE)], [.19, og(AVANT)], [tOff - .06, K(M[0])], [tOff, K(M[1])], [tOff + .09, K(M[2])], [mix(tOff + .09, tc, .55), K(M[3])], [tc - .02, K(M[4])], [tc + .09, K(M[5])],
      [tJ - .03, amesteca(K(M[6]), og(ATERIZARE), .6)], [tJ + .07, og(ATERIZARE)], [tJ + .24, og(ATERIZARE)], [tJ + .42, amesteca(og(ATERIZARE), K(M[8]), .7)], [R, K(23)], [R + .23, K(24)], [R + .45, K(25)], [R + .65, K(26)], [R + .84, K(27)], [R + 1.02, supar], [R + 1.55, cadre[0]]];
    for (let i = 1; i < chei.length; i++) chei[i][0] = Math.max(chei[i][0], chei[i - 1][0] + .035);
    st.mod = 'sut'; st.t = 0; st.h = null; st.sens = sens; st.din = null; st.bataie = -1; st.d = { chei, C, gresit, R, tc, tOff, xs: st.x, x0, y0, vx, vy, jos: null, xj: x0, xf: st.x };
  };

  const ridicaIarba = (q, x, y, z, vx) => { const jos = puncte(schelet(rotire(q), [x, y, z])).filter(p => p[1] < .18); if (!jos.length) return;
    for (let i = 0; i < 70; i++) { const p = jos[Math.random() * jos.length | 0];
      fire.push({ x: p[0] + intre(-.09, .09), y: intre(0, .05), z: p[2] + intre(-.1, .1), vx: vx * intre(.08, .42) + intre(-.6, .6), vy: intre(.4, 1.9), vz: intre(-.5, .7), t: 0, viata: intre(.35, .85), d: intre(.012, .03), c: Math.random() < .78 ? [intre(.2, .34), intre(.42, .6), intre(.1, .17)] : [.28, .21, .12] }); } };

  const pas = (dt, o) => {
    st.T += dt; const T = st.T, casa = KX + (o.calm ? 0 : .2 * Math.sin(T * .85) + .06 * Math.sin(T * 2.3)); let q, x, y, z = KZ;
    if (st.mod === 'sut') {
      const d = st.d, t = st.t += dt;
      q = curba(d.chei, t);
      priveste(q, o.minge, ss(0, .1, t) * (1 - ss(d.R - .2, d.R + .2, t)), dt);
      const cat = ss(d.tOff - .06, d.tc - .05, t) * (1 - ss(d.tc + .1, d.tc + .36, t)); if (cat > .001 && !d.gresit) intinde(q, d.C, cat);   // când a ghicit greșit, doar se uită după ea
      const h = inalt(q); z = KZ + .12 * ss(d.tOff, d.tc, t) * (1 - ss(d.R + 1, d.R + 1.5, t));
      if (t < d.tOff) { x = d.xs + st.sens * .17 * ss(.06, d.tOff, t); y = h + (t < .12 ? .035 * Math.sin(Math.PI * t / .12) : 0); }
      else if (d.jos === null) { const s = t - d.tOff; x = d.x0 + d.vx * s; y = d.y0 + d.vy * s - GR / 2 * s * s; d.xf = x; if (y <= h && s > .12) { d.jos = t; d.xj = x; ridicaIarba(q, x, h, z, d.vx); } y = Math.max(y, h); }
      else if (t < d.R + 1.1) { const s = t - d.jos; x = d.xj + d.vx * .07 * (1 - Math.exp(-s / .07)); st.h = st.h === null ? h : st.h + (h - st.h) * Math.min(1, dt * 16); y = st.h + .045 * Math.exp(-7 * s) * Math.abs(Math.sin(15 * s)); d.xf = x; }
      else { x = d.xf; y = h; }
      if (t >= d.R + 1.55) { st.mod = 'garda'; st.d = null; st.din = q.slice(); st.amestec = 0; st.bate = T + intre(3, 7); }
    } else { // gardă: salturi pe vârfuri, pași într-o parte și în alta, din când în când bate din palme; când mingea e sub mouse se ghemuiește atent
      st.atent = mix(st.atent, o.atent && !o.calm ? 1 : 0, Math.min(1, dt * 6)); const a = st.atent, ritm = mix(.74, .5, a);
      q = o.calm ? cadre[0].slice() : ciclu([cadre[0], cadre[1], cadre[2], cadre[3]], T / ritm);
      q[1] += 7 * a; for (const i of [6, 10]) { q[i] += 10 * a; q[i + 2] += 18 * a; }
      if (!o.calm && st.bataie < 0 && T > st.bate && a < .1) st.bataie = 0;
      if (st.bataie >= 0) { st.bataie += dt; const w = ss(0, .22, st.bataie) * (1 - ss(.78, 1.05, st.bataie)); q = amesteca(q, palme(.5 + .5 * Math.cos(st.bataie * 15)), w); if (st.bataie > 1.05) { st.bataie = -1; st.bate = T + intre(6, 11); } }
      x = st.x + clamp((casa - st.x) * 3.2, -1.6, 1.6) * dt; st.merge = Math.abs(casa - x) > .03 || !!st.din; if (!o.calm) { pasi(q, T * 2.6, clamp(Math.abs(x - st.x) / Math.max(dt, .001) / .3, 0, 1) * .7); priveste(q, o.minge, .85, dt || 1); }
      if (st.din) { st.amestec += dt / .35; q = amesteca(st.din, q, ss(0, 1, st.amestec)); if (st.amestec >= 1) st.din = null; }
      y = inalt(q) + (o.calm ? 0 : .022 * Math.max(0, Math.sin(2 * Math.PI * T / ritm)));
    }
    x = clamp(x, loc.stanga, loc.dreapta);
    st.q = q; st.x = x; st.y = y; st.z = z; st.S = schelet(rotire(q), [x, y, z]);
    const k = 1500 / (.92 - z), e = [x * k, (y - .17) * k]; if (dt > 0 && st.ecran) { const v = [(e[0] - st.ecran[0]) / dt * .011, (e[1] - st.ecran[1]) / dt * .011], l = Math.hypot(...v); st.mb = l > 9 ? [v[0] * 9 / l, v[1] * 9 / l] : v; } st.ecran = e;   // neclaritatea de mișcare
    for (let i = fire.length - 1; i >= 0; i--) { const f = fire[i]; f.t += dt; f.vy -= 6 * dt; f.vx *= 1 - 1.8 * dt; f.vz *= 1 - 1.8 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; if (f.y < 0) { f.y = 0; f.vx = f.vy = f.vz = 0; } if (f.t > f.viata) fire.splice(i, 1); }
  };

  /* ── placa video ── */
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return { p, u }; };
  const PK = prog(VS, FS), PP = prog(PV, PF);
  const atribut = (loc_, date, n, tip, norm_) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, date, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc_); gl.vertexAttribPointer(loc_, n, tip, norm_, 0, 0); };
  const parti = Object.entries(plase).map(([nume, g]) => {
    const vao = gl.createVertexArray(), n = g.n, N = normale(g), N8 = new Int8Array(n * 4), I = new Uint8Array(n * 4), W = new Uint8Array(n * 4), E = new Uint8Array(n * 2);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) N8[i * 4 + k] = Math.round(N[i * 3 + k] * 127); for (let k = 0; k < 4; k++) { I[i * 4 + k] = g.at['i' + k][i]; W[i * 4 + k] = g.at['w' + k][i]; } E[i * 2] = g.at.e[i]; E[i * 2 + 1] = g.at.ao[i]; }
    gl.bindVertexArray(vao); atribut(0, g.P, 3, gl.FLOAT, false); atribut(1, N8, 4, gl.BYTE, true); atribut(2, I, 4, gl.UNSIGNED_BYTE, false); atribut(3, W, 4, gl.UNSIGNED_BYTE, true); atribut(4, E, 2, gl.UNSIGNED_BYTE, true);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.T, gl.STATIC_DRAW); return { vao, n: g.T.length, mat: A.mat[nume] };
  });
  const vaoF = gl.createVertexArray(), bufF = gl.createBuffer(), dateF = new Float32Array(210 * 7);
  gl.bindVertexArray(vaoF); gl.bindBuffer(gl.ARRAY_BUFFER, bufF); gl.bufferData(gl.ARRAY_BUFFER, dateF.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16); gl.bindVertexArray(null);
  /* numărul și numele de pe tricou */
  const tipar = gl.createTexture(), zgomot = gl.createTexture();
  { const c = document.createElement('canvas'); c.width = 256; c.height = 264; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 264); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 58px Rajdhani,"Arial Narrow",sans-serif'; x.fillText('rGdbet', 128, 70); x.font = '700 180px Rajdhani,"Arial Narrow",sans-serif'; x.fillText('1', 128, 232);
    gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, tipar); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
  { const n = 32, c = 8, D = new Uint8Array(n * n * n), pt = []; let s = 11; const r2 = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < c * c * c; i++) pt.push(r2(), r2(), r2()); // zgomot care se repetă fără cusături: păr, stofă, piele
    for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n * c, Y = y / n * c, Z = z / n * c; let b = 9; for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let a = -1; a <= 1; a++) { const cx = Math.floor(X) + a, cy = Math.floor(Y) + j, cz = Math.floor(Z) + k, q = (((cz + c) % c) * c * c + ((cy + c) % c) * c + (cx + c) % c) * 3, d = (cx + pt[q] - X) ** 2 + (cy + pt[q + 1] - Y) ** 2 + (cz + pt[q + 2] - Z) ** 2; if (d < b) b = d; } D[(z * n + y) * n + x] = Math.max(0, 255 * (1 - Math.sqrt(b) * .95)); }
    gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_3D, zgomot); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, n, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, D); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.generateMipmap(gl.TEXTURE_3D); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
  /* imaginea portarului: desenată cu marginile netezite (4 eșantioane), apoi trecută într-o textură pe care o pune scena */
  const tex = gl.createTexture(), fbT = gl.createFramebuffer(), fbM = gl.createFramebuffer(), rbC = gl.createRenderbuffer(), rbD = gl.createRenderbuffer(), mostre = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  let W = 0, H = 0;
  const aloca = (w, h) => { W = w; H = h; gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rbC); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, mostre, gl.RGBA8, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, rbD); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, mostre, gl.DEPTH_COMPONENT24, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbM); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rbC); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rbD);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbT); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  aloca(64, 64);
  const U = new Float32Array(288), CA = new Float32Array(60), CB = new Float32Array(60);
  const capsule = ({ R, P }) => { let i = 0; const pct = (b, v) => add(P[b], ap(R[b], v)), c = (a, b, raza) => { CA.set([a[0], a[1], a[2], raza], i * 4); CB.set(b, i * 4); i++; };
    c(pct(0, [0, .02, 0]), P[3], .128); c(P[3], P[4], .13); c(pct(5, [0, .06, .02]), pct(5, [0, .13, .02]), .095);
    for (let s = 0; s < 2; s++) { const o = 6 + s * 9; c(P[o + 4], P[o + 6], .05); c(P[o + 6], P[o + 8], .04); c(P[o + 8], pct(o + 8, sc(A.maini[s].dh0, .11)), .045); c(P[o], P[o + 1], .082); c(P[o + 1], P[o + 2], .056); c(P[o + 2], pct(o + 2, [0, -.05, .12]), .048); } };

  /* desenează portarul în textura lui; întoarce locul ei în unitățile scenei [x, y, lățime, înălțime]. fx, fy, k: aceeași potrivire ca a scenei */
  const deseneaza = (fx, fy, k) => {
    const S = st.S, departe = .92 - st.z; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of puncte(S)) { const s = 1500 / (.92 - p[2]), x = p[0] * s, y = (p[1] - .17) * s + 84.8; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const w = Math.min(2048, Math.ceil(270 / k / 64) * 64), h = Math.min(2048, Math.ceil(250 / k / 64) * 64);      // cât portarul întins cu totul: nimic de realocat în timpul plonjonului
    if (w !== W || h !== H) aloca(w, h);
    const bx = fx + Math.floor(((x0 + x1) / 2 - fx) / k - W / 2) * k, by = fy + Math.floor(((y0 + y1) / 2 - fy) / k - H / 2) * k, bw = W * k, bh = H * k;
    const n = departe - 4, f = departe + 4, rw = [0, 0, -1, .92], rx = [3000 / bw, 0, 0, 0].map((v, i) => v - rw[i] * (2 * bx / bw + 1)), ry = [0, 3000 / bh, 0, -3000 * .17 / bh].map((v, i) => v + rw[i] * (2 * (84.8 - by) / bh - 1)), rz = rw.map((v, i) => v * (f + n) / (f - n) + (i === 3 ? -2 * f * n / (f - n) : 0));
    const M = new Float32Array(16); [rx, ry, rz, rw].forEach((l, i) => l.forEach((v, j) => { M[j * 4 + i] = v; }));
    S.R.forEach((R, i) => { const t = ap(R, B[i].a), P = S.P[i]; U.set([R[0], R[1], R[2], P[0] - t[0], R[3], R[4], R[5], P[1] - t[1], R[6], R[7], R[8], P[2] - t[2]], i * 12); });
    capsule(S);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbM); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.useProgram(PK.p);
    gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, tipar); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_3D, zgomot);
    const u = PK.u; gl.uniform1i(u.ts, 12); gl.uniform1i(u.zg, 13); gl.uniformMatrix4fv(u.M, false, M); gl.uniform4fv(u.uB, U); gl.uniform4fv(u.uCA, CA); gl.uniform4fv(u.uCB, CB); gl.uniform1f(u.px, k * departe / 1500);
    for (const p of parti) {
      const par = p.mat === 6; gl.uniform1i(u.mat, p.mat); gl.uniform1f(u.gros, par ? .072 : 0); gl.uniform1f(u.fir, par ? 10 : 1); gl.bindVertexArray(p.vao); gl.cullFace(gl.BACK);
      if (par) gl.drawElementsInstanced(gl.TRIANGLES, p.n, gl.UNSIGNED_SHORT, 0, 10); else gl.drawElements(gl.TRIANGLES, p.n, gl.UNSIGNED_SHORT, 0);
      if (p.mat < 3) { gl.cullFace(gl.FRONT); gl.drawElements(gl.TRIANGLES, p.n, gl.UNSIGNED_SHORT, 0); }          // interiorul hainelor
    }
    gl.bindVertexArray(null); gl.cullFace(gl.BACK); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fbM); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fbT); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return [bx, by, bw, bh];
  };
  /* firele ridicate se pun peste scenă */
  const praf = (fx, fy, k, cw, ch, ex) => {
    if (!fire.length) return; let n = 0;
    for (const f of fire.slice(-210)) { const d = .92 - f.z, s = 1500 / d; dateF.set([f.x * s + ex * 1630.4 * (1 - .92 / d), (f.y - .17) * s + 84.8, f.d * s, 1 - ss(.5, 1, f.t / f.viata), ...f.c], n++ * 7); }
    gl.useProgram(PP.p); gl.uniform3f(PP.u.uFit, fx, fy, k); gl.uniform2f(PP.u.uRes, cw, ch); gl.bindVertexArray(vaoF); gl.bindBuffer(gl.ARRAY_BUFFER, bufF); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dateF, 0, n * 7);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.POINTS, 0, n); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  };
  /* ce îi trebuie scenei: unde e, cât stă în picioare, umbra și neclaritatea de mișcare */
  const stare = () => { const sta = 1 - ss(18, 72, Math.abs(st.q[0])), aer = 1 - sta; return { x: st.x, z: st.z, sta, umbra: [st.x + st.sens * .25 * aer, st.z, .33 + .6 * aer, .46 * (1 - clamp((st.y - .55) * .6, 0, .55) * aer)], mb: st.mb }; };

  pas(0, { minge: [0, .118, 0], calm: true });
  return { tex, pas, sut, deseneaza, praf, stare, get x() { return st.x; }, get activ() { return st.mod === 'sut' || fire.length > 0 || st.merge; }, get st() { return st; } };
}
