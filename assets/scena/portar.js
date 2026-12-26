/* portar.js — portarul din poartă: model 3D desenat în timp real și mișcat cu fizică (îl încarcă stadion.js).
   Modelul, portar.bin, e făcut de tools/jucator/portar3d.mjs. Lumea: metri, iarba la y = 0, camera în (0, .17, .92);
   +x = dreapta ecranului = stânga portarului. O poziție a corpului e un șir de 35 de numere (vezi POZA).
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
   10–13 picior drept, 14–22 braț stâng (braț, antebraț, palmă: direcții față de trunchi), 23–31 braț drept, 32 umăr ridicat, 33 răsucirea trunchiului, 34 întoarcerea întregului corp (culcat: se rostogolește spre piept; în picioare: se întoarce spre stânga lui) */
const POZA = (ro, inc, indoi, cap, st, dr, bs, bd, cl = 6, rs = 0, yaw = 0) => { const pic = ([f, a, k, g]) => [f, a, k, g ?? inc - f + k]; return [ro, inc, indoi, ...cap, ...pic(st), ...pic(dr), ...bs.flat(), ...bd.flat(), cl, rs, yaw]; };
const brate = (u, v, p) => [[u, v, p], [u, v, p].map(x => [-x[0], x[1], x[2]])], DREPT = (inc, cap, pic, b, cl) => POZA(0, inc, 0, cap, pic, pic, b[0], b[1], cl);
const TRESARIRE = DREPT(21, [0, -16, 0], [40, 22, 60], brate([.76, -.55, .35], [.52, .06, .85], [-.3, .02, .95]), 6),
  AVANT = POZA(9, 30, 9, [20, -16, 5], [62, 14, 104], [30, 42, 40], [[.55, -.78, .30], [.44, -.36, .82], [-.2, 0, .98]], [[-.34, -.78, .52], [.40, -.38, .83], [.25, 0, .97]], 4),
  SPRE_CAP = DREPT(5, [0, 17, 0], [8, 8, 14], brate([.62, -.30, .72], [-.10, .93, .36], [-.3, -.2, -.93]), 9),
  MAINI_IN_CAP = DREPT(6, [0, 20, 0], [8, 8, 14], brate([.80, .40, .28], [-.74, .66, -.02], [-.2, -.92, .2]), 16),
  MAINI_IN_SOLD = DREPT(5, [0, 18, 0], [8, 9, 14], brate([.58, -.78, -.2], [-.78, -.42, .42], [-.9, 0, -.42]), 4),
  palme = d => DREPT(15, [0, -8, 0], [34, 14, 46], brate([.28 + .22 * d, -.55, .79], [-.62 + .4 * d, .2, .76], [-1, 0, .05]), 5);
const ATERIZARE = POZA(90, 8, 3, [14, 6, 16], [20, -4, 40, -14], [44, 6, 80, -12], [[.14, .97, .2], [.02, .93, .36], [-.7, 0, .7]], [[-.1, .55, .83], [.12, .78, .61], [0, -.8, .6]], 14);
/* ── ridicarea, după o cădere pe stânga ── [secunda, poziția, înălțimea bazinului, cât se mută bazinul în lateral, cât spre cameră]
   se strânge → se sprijină în cot și în palmă → împinge în mâini → un genunchi jos, cealaltă talpă pe iarbă → împinge în genunchi → se îndreaptă */
const RIDICARE = [
  [.34, POZA(83, 14, 2, [16, -8, 8], [50, 0, 88, -25], [60, 14, 96, -20], [[.50, .42, .76], [.22, .10, .97], [0, -.9, .4]], [[.05, .10, .99], [.55, -.05, .83], [0, -.9, .4]], 10, 0, 16), .19, 0, 0],
  [.66, POZA(66, 18, -10, [14, -14, 0], [62, 0, 108, -30], [70, 14, 104, -10], [[.94, -.05, .34], [.30, .20, .93], [0, -.9, .4]], [[.10, -.20, .97], [.45, -.35, .82], [0, -.9, .4]], 12, 0, 28), .23, .01, -.02],
  [.98, POZA(43, 26, -12, [8, -18, -4], [44, 2, 96, -35], [84, 12, 100, 0], [[.66, -.62, .42], [.42, -.80, .42], [0, -.9, .4]], [[.05, -.55, .83], [.25, -.75, .61], [0, -.9, .4]], 12, 0, 32), .36, .04, -.08],
  [1.28, POZA(20, 34, -8, [4, -16, -4], [14, 4, 96, -40], [92, 14, 96, 0], [[.40, -.84, .36], [.20, -.88, .42], [0, -.9, .4]], [[-.12, -.70, .70], [.10, -.72, .68], [0, -.9, .4]], 9, 0, 24), .475, .07, -.12],
  [1.56, POZA(7, 36, -3, [2, -8, -2], [8, 6, 94, -40], [90, 14, 92, 0], [[.36, -.88, .30], [-.10, -.76, .64], [0, -.8, .6]], [[-.26, -.72, .64], [.06, -.72, .69], [0, -.8, .6]], 7, 0, 13), .49, .05, -.10],
  [1.86, POZA(-2, 43, 0, [0, -4, 0], [30, 8, 74, -20], [70, 12, 86, 0], [[.34, -.90, .27], [.02, -.84, .54], [0, -.8, .6]], [[-.30, -.76, .58], [.04, -.80, .60], [0, -.8, .6]], 6, 0, 5), .665, -.02, -.03],
  [2.14, POZA(-3, 28, 0, [0, 2, 0], [40, 8, 56, 0], [38, 10, 50, 0], [[.28, -.95, .12], [.10, -.90, .42], [-.9, 0, .42]], [[-.32, -.88, .34], [-.04, -.86, .50], [.7, -.4, .6]], 4, 0, 1), .835, -.03, 0],
  [2.44, POZA(0, 10, 0, [0, 14, 0], [10, 8, 14, 0], [12, 8, 16, 0], [[.24, -.97, .05], [.12, -.95, .28], [-.95, 0, .3]], [[-.24, -.97, .08], [-.12, -.95, .28], [.95, 0, .3]], 3, 0, 0), .925, 0, 0],
  [2.76, POZA(1, 4, 0, [-5, 20, -3], [6, 8, 9, 0], [7, 8, 10, 0], [[.23, -.97, 0], [.13, -.96, .22], [-.96, 0, .25]], [[-.23, -.97, 0], [-.13, -.96, .22], [.96, 0, .25]], 5, 0, 0), .935, 0, 0]];
/* sprijinul: [secunda, cât ține, x, z, …] față de locul bazinului la începutul ridicării. Tălpile: + direcția vârfului, cât e ridicat călcâiul, cât e talpa în aer. */
const TALPA_ST = [[.60, 0, .14, -.42, 6, 62, 0], [1.02, 1, .15, -.40, 6, 62, 0], [1.60, 1, .15, -.40, 6, 62, 0], [1.80, 1, .15, -.38, 7, 74, .01], [2.00, 1, .19, -.08, 9, 30, .09], [2.20, 1, .225, .165, 11, 0, 0], [3.80, 1, .225, .165, 11, 0, 0], [3.95, .5, .24, .165, 11, 10, .11], [4.10, 0, .26, .165, 11, 0, 0]],
  TALPA_DR = [[.62, 0, -.24, .02, -8, 20, .10], [.92, .8, -.23, .08, -8, 14, .08], [1.16, 1, -.215, .20, -10, 0, 0], [4.08, 1, -.215, .20, -10, 0, 0], [4.23, .5, -.23, .19, -10, 10, .11], [4.38, 0, -.25, .18, -10, 0, 0]],
  PALMA_ST = [[.36, 0, .60, .24], [.76, 1, .60, .24], [1.24, 1, .60, .24], [1.48, 0, .52, .24]],
  PALMA_DR = [[.12, 0, .44, .40], [.36, 1, .44, .40], [1.06, 1, .44, .40], [1.30, 0, .30, .40]],
  PE_GENUNCHI = [[1.22, 0], [1.48, 1], [1.92, 1], [2.16, 0]];
/* curbă netedă prin pozițiile-cheie [secunda, poziție], fără depășiri între ele */
const curba = (K, t) => {
  const n = K.length; if (t <= K[0][0]) return K[0][1].slice(); if (t >= K[n - 1][0]) return K[n - 1][1].slice();
  let i = 0; while (K[i + 1][0] <= t) i++;
  const [t0, a] = K[i], [t1, b] = K[i + 1], h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u, A = K[i - 1], Z = K[i + 2], panta = (x, y) => x * y > 0 ? 2 * x * y / (x + y) : 0;
  return a.map((x, k) => { const d = (b[k] - x) / h, m0 = A ? panta((x - A[1][k]) / (t0 - A[0]), d) : 0, m1 = Z ? panta(d, (Z[1][k] - b[k]) / (Z[0] - t1)) : 0; return (2 * u3 - 3 * u2 + 1) * x + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * h * m1; });
};
/* aceeași curbă, în cerc: saltul pe vârfuri din poziția de gardă */
const ciclu = (L, f) => { const n = L.length, s = (f % 1) * n, i = Math.floor(s), u = s - i, p0 = L[(i + n - 1) % n], p1 = L[i % n], p2 = L[(i + 1) % n], p3 = L[(i + 2) % n]; return p1.map((x, k) => x + .5 * u * (p2[k] - p0[k] + u * (2 * p0[k] - 5 * x + 4 * p2[k] - p3[k] + u * (3 * (x - p2[k]) + p3[k] - p0[k])))); };
const oglinda = q => { const r = q.slice(); for (const i of [0, 2, 3, 5, 33, 34]) r[i] = -q[i]; for (let k = 0; k < 4; k++) { r[6 + k] = q[10 + k]; r[10 + k] = q[6 + k]; } for (let k = 0; k < 9; k++) { const s = k % 3 ? 1 : -1; r[14 + k] = s * q[23 + k]; r[23 + k] = s * q[14 + k]; } return r; };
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
const VT = HEAD + `
layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec4 bi;layout(location=3)in vec4 bw;layout(location=4)in vec2 a;
uniform vec4 uB[72],uCA[15],uCB[15];uniform float gros;uniform vec4 uVant;out vec4 tw,tn;out vec3 ts;
void main(){
 vec3 N=n.xyz;float g=0.;int mt=int(n.w*127.+.5);
 if(gros>0.){N=normalize(mix(N,normalize(p-vec3(0,1.705,.012)),.72));g=gros*(.08+.92*a.x)*(1.10-.20*smoothstep(1.62,1.80,p.y))*(1.+.13*sin(p.x*95.+p.y*61.)*sin(p.z*83.-p.y*47.));}
 vec4 r0=vec4(0),r1=vec4(0),r2=vec4(0);for(int i=0;i<4;i++){int b=int(bi[i]+.5)*3;r0+=uB[b]*bw[i];r1+=uB[b+1]*bw[i];r2+=uB[b+2]*bw[i];}
 vec3 w=vec3(dot(r0.xyz,p)+r0.w,dot(r1.xyz,p)+r1.w,dot(r2.xyz,p)+r2.w),m=normalize(vec3(dot(r0.xyz,N),dot(r1.xyz,N),dot(r2.xyz,N)));
 /* stofa rămâne puțin în urma corpului și flutură la tiv, la mâneci și la șort */
 if(mt==0||mt==2){float t=mt==2?smoothstep(.80,.56,p.y):max(smoothstep(1.16,.90,p.y)*step(abs(p.x),.235),smoothstep(.24,.36,abs(p.x)));float v=length(uVant.xyz);
  float f=sin(uVant.w*17.+p.x*23.+p.y*31.)*.5+sin(uVant.w*29.+p.z*37.-p.y*19.)*.5;w+=t*(uVant.xyz*(.75+.25*f)+m*f*min(v,.08)*.55);m=normalize(m+uVant.xyz*t*f*3.);}
 float occ=1.;vec3 sh=vec3(1);
 for(int i=0;i<15;i++){vec3 A=uCA[i].xyz,ab=uCB[i].xyz-A;float R=uCA[i].w,L=dot(ab,ab)+1e-5;vec3 d=A+ab*clamp(dot(w-A,ab)/L,0.,1.)-w;float l=length(d)+1e-4,alt=smoothstep(R*1.02,R*1.8,l);
  occ*=1.-alt*.85*max(0.,dot(m,d/l)+.15)*min(1.,R*R*1.7/(l*l));
  for(int k=0;k<3;k++){vec3 s=k==0?LK:k==1?L1:L0;float t=max(0.,dot(A+ab*.5-w,s));vec3 x=w+s*t,e=A+ab*clamp(dot(x-A,ab)/L,0.,1.)-x;sh[k]*=1.-alt*step(.03,t)*(1.-smoothstep(R*.55,R*1.3+t*.22,length(e)))*.9;}}
 tw=vec4(w,occ*mix(1.,a.y,.85)*mix(.55,1.,smoothstep(-.02,.34,w.y)));tn=vec4(m,g);ts=sh;gl_Position=vec4(0);gl_PointSize=1.;}`;
const FT = HEAD + 'out vec4 o;void main(){o=vec4(0);}';
const VS = HEAD + `
layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec4 tw;layout(location=3)in vec4 tn;layout(location=4)in vec2 a;layout(location=5)in vec3 ts;
uniform mat4 M;uniform float fir;out vec3 vp,vn,vb,vbn,vsh;out vec2 va;out float vh,vao;
void main(){float h=tn.w>0.?(float(gl_InstanceID)+.5)/fir:0.;vh=h;vp=tw.xyz+tn.xyz*tn.w*h;vn=tn.xyz;vb=p;vbn=n.xyz;va=a;vsh=ts;vao=tw.w;gl_Position=M*vec4(vp,1);}`;
const FS = HEAD + `
in vec3 vp,vn,vb,vbn,vsh;in vec2 va;in float vh,vao;out vec4 o;uniform int mat;uniform sampler2D ts;uniform sampler3D zg;uniform float px,clip;uniform vec2 ochi,murd;uniform float uCute;
const vec3 kc=vec3(.86,.158,.0020),ac=vec3(.010,.012,.020),pc=vec3(.86,.88,.92);
vec3 lum(vec3 N,vec3 V,vec3 L,vec3 C,float s,vec3 al,float ro,float f0,vec3 wr){float nl=dot(N,L);vec3 d=max(vec3(0),(nl+wr)/(1.+wr));float a=ro*ro,a2=a*a;vec3 h=normalize(L+V);float nh=max(0.,dot(N,h)),nv=max(.04,dot(N,V)),k=nh*nh*(a2-1.)+1.,D=a2/(3.1416*k*k),F=f0+(1.-f0)*pow(1.-max(0.,dot(V,h)),5.),G=.25/mix(1.,nv*max(nl,0.),1.-a*.5)/max(.12,mix(nv,1.,a));return C*s*(al*d*.3183+D*F*G*max(nl,0.));}
float zgm(vec3 q){return texture(zg,q).r;}
/* relief din înălțimea h (metri), fără tangente */
vec3 relief(vec3 N,vec2 dh){vec3 X=dFdx(vp),Y=dFdy(vp),r1=cross(Y,N),r2=cross(N,X);float d=dot(X,r1);if(abs(d)<1e-12)return N;return normalize(abs(d)*N-sign(d)*(dh.x*r1+dh.y*r2));}
vec3 relief(vec3 N,float h){return relief(N,vec2(dFdx(h),dFdy(h)));}
/* cutele stofei: lungi și moi de la umeri spre talie, mai dese la tiv și la subraț */
float moale(vec3 q){const float z=8.;q=q*z*1.35-.5;vec3 i=floor(q),f=q-i;f=f*f*f*(f*(f*6.-15.)+10.);return textureLod(zg,(i+f+.5)/z,log2(float(textureSize(zg,0).x)/z)).r;}   /* trecere lină între puncte */
float cute(vec3 q){float w1=moale(q*vec3(1.5,1.1,1.5)),w2=moale(q*vec3(2.3,1.6,2.3)+.4),X=sqrt(q.x*q.x+.0025),
 a=.5+.5*sin((X*.9+q.y*.42)*36.+w1*9.),b=.5+.5*sin((X*.45-q.y*.95)*31.+w2*9.),c=.5+.5*sin(q.x*34.+w2*9.+q.y*5.);
 return a*a*smoothstep(.30,.54,w2)*.0150+b*b*smoothstep(.30,.54,w1)*.0140+c*c*smoothstep(1.16,.92,q.y)*.0100+w1*.020;}
/* cutele, măsurate la pixelii vecini: umbre netede, fără pătrățele */
float cutat(inout vec3 N,vec3 q,vec3 m,float k){vec3 a=q*m,X=dFdx(q)*m,Y=dFdy(q)*m;float h=cute(a);N=relief(N,(vec2(cute(a+X),cute(a+Y))-h)*k*uCute);return h;}
float banda(float a,float b,float w,float x){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
/* linia părului: frunte, tâmple, perciuni, ceafă */
float linie(vec3 p){float x=abs(p.x),l=mix(1.632,1.690,smoothstep(-.02,.035,p.z));l=mix(l,1.739,smoothstep(.046,.066,p.z));return mix(l,1.777-4.6*x*x,smoothstep(.080,.108,p.z));}
/* fața, pictată pe forma ei: sprâncene, pleoape, buze, barbă de câteva zile, obraji */
void fata(inout vec3 al,inout float ro,inout float ao,inout vec3 N,float z1,float z2){
 float x=abs(vb.x),y=vb.y,w=max(.0009,px*.75),in_=smoothstep(.070,.100,vb.z),gol=zgm(vb*vec3(150.,60.,60.)),fir=zgm(vb*vec3(95.,210.,95.)+.2);
 al*=mix(vec3(1),vec3(1.16,.94,.86),in_*exp(-(pow((x-.040)/.020,2.)+pow((y-1.672)/.018,2.)))*.8);                                   /* obrajii */
 al*=mix(vec3(1),vec3(1.12,.92,.86),in_*exp(-(x*x/.00018+pow((y-1.667)/.013,2.)))*.7);                                             /* nasul */
 float ox=(x-.030)/.0205,oy=(y-1.706)/.0125,orb=exp(-(ox*ox+oy*oy)*.9)*in_;al*=1.-.34*orb;                                             /* adâncul ochilor */
 float pl=1.7135-7.*(x-.030)*(x-.030);al*=1.-.42*in_*banda(.017,.045,.003,x)*exp(-pow((y-pl)/(.0011+w),2.));                           /* cuta pleoapei */
 float barb=smoothstep(.0,.030,vb.z)*(1.-smoothstep(-.010,.010,y-1.6235-.9*max(0.,x-.028)-.55*max(0.,x-.052)))*smoothstep(1.572,1.594,y);
 barb=max(barb,in_*banda(1.6495,1.6590,.0022,y+.10*x)*(1.-smoothstep(.024,.033,x)));barb*=1.-.6*in_*(1.-smoothstep(.005,.012,x))*banda(1.6545,1.67,.002,y);
 al=mix(al,al*vec3(.20,.21,.25),barb*(.72+.50*fir));ro=mix(ro,.72,barb);
 float u=x/.0262,sus=1.6478-.0118*u*u-.0016*exp(-x*x/.000012),jos=1.6180+.0140*u*u,lp=in_*smoothstep(-w,w,sus-y)*smoothstep(-w,w,y-jos)*(1.-smoothstep(.94,1.04,u));
 al=mix(al,vec3(.158,.060,.046)*(y>1.6338?.70:1.)*(.88+.24*gol),lp*.86);ro=mix(ro,.36,lp);
 al*=1.-.72*in_*(1.-smoothstep(.90,1.06,u))*exp(-pow((y-1.6336-.0012*u*u)/(.0008+w*.8),2.));                                        /* linia gurii */
 float sb=1.7238+.0034*smoothstep(.010,.040,x)-.0075*smoothstep(.040,.057,x),gr=mix(.0050,.0022,smoothstep(.020,.055,x)),sp=in_*smoothstep(gr+w+.0008,gr*.35,abs(y-sb))*smoothstep(.0085,.0135,x)*(1.-smoothstep(.050,.057,x));
 al=mix(al,vec3(.012,.008,.007),sp*(.70+.30*fir));ro=mix(ro,.8,sp);
 al*=1.-.55*in_*exp(-(pow((x-.0085)/.0036,2.)+pow((y-1.6545)/.0022,2.)));                                                             /* nările */
 float d=y-linie(vb);al=mix(al,vec3(.014,.010,.009),smoothstep(-.0065,.004,d+.006*(gol-.5))*(.62+.38*smoothstep(0.,.008,d)));             /* rădăcina părului */
 float t=in_*exp(-(x*x/.0011))*(exp(-pow((y-1.752)/.016,2.))+.8*exp(-pow((y-1.672)/.010,2.)));ro=mix(ro,.40,t*.8);                      /* fruntea și nasul lucesc puțin */
 N=normalize(N+(vec3(zgm(vb*170.),zgm(vb*170.+.4),zgm(vb*170.+.7))-.5)*.10*smoothstep(.0022,.0006,px));
}
void main(){
 vec3 N=normalize(vn),V=normalize(vec3(0,.17,.92)-vp);bool din=!gl_FrontFacing;if(din)N=-N;
 float ao=vao,ro=.62,f0=.04,sh=0.,t=va.x*63.75,m=max(1.2,px*1000.);vec3 al=kc,wr=vec3(.10);
 if(mat==0){float d=(vb.x+vb.y*.55)*46.;al*=1.+(smoothstep(.30,.42,abs(fract(d)-.5))-.5)*.09*smoothstep(1.2,.5,px*4.1);
  bool mn=abs(vb.x)>.235&&vb.y>1.1;if(mn)al=mix(al,ac,smoothstep(.5,-.5,(t-15.)/m));al*=1.-.30*smoothstep(1.6+px*500.,.4,abs(t-(mn?20.:17.)));
  if(vbn.z>.2&&vb.y>1.12&&vb.y<1.45&&abs(vb.x)<.16){float s=textureLod(ts,vec2((vb.x+.16)/.32,(1.45-vb.y)/.33),max(0.,log2(px*800.))).r;al=mix(al,pc,s);ro=mix(ro,.5,s);}
  al*=.94+.12*zgm(vb*9.);sh=.45;
  float hc=cutat(N,vb,vec3(1),.85+.45*smoothstep(1.35,.95,vb.y));ao*=.70+.42*smoothstep(.006,.030,hc);al*=.86+.16*smoothstep(.006,.030,hc);                          /* cute */
  al*=1.-.20*smoothstep(.0035+px,.0,abs(abs(vb.x)-.176-.10*(vb.y-1.10)))*step(vb.y,1.36);                                                /* cusăturile laterale */
 }
 else if(mat==1){al=ac;sh=.4;}
 else if(mat==2){al=mix(vec3(.012,.015,.024),kc,smoothstep(.5,-.5,(t-8.)/m));al*=1.-.28*smoothstep(1.6+px*500.,.4,abs(t-16.));al*=.94+.12*zgm(vb*9.);sh=.45;float hc=cutat(N,vb,vec3(1.2,1.3,1.2),.8);ao*=.74+.40*smoothstep(.006,.030,hc);
  al=mix(al,kc*.9,smoothstep(.011+px,.009,abs(abs(vb.x)-.205-.14*(.95-vb.y)))*.85);}
 else if(mat==3){float z1=zgm(vb*6.1),z2=zgm(vb*23.);al=vec3(.182,.087,.049)*(.84+.26*z1+.10*z2);ro=.54+.10*z2;f0=.028;wr=vec3(.30,.13,.08);N=normalize(N+(vec3(z2,zgm(vb*23.+.33),z1)-.5)*.10);if(vb.y>1.555)fata(al,ro,ao,N,z1,z2);}
 else if(mat==4){al=vb.y>.446?ac:kc*.96;al*=1.-.05*abs(fract(vb.y*110.)-.5);sh=.45;if(vb.y>.408&&vb.y<.427)al=ac;}
 else if(mat==5){al=vb.y<.004?vec3(.03):vec3(.52,.54,.58);if(vb.y>.004&&vb.y<.016)al=ac*.6;al=mix(al,vec3(.95,.24,.02),smoothstep(.006+px,.004,abs(vb.z-.055-.55*(vb.y-.05)))*step(.02,vb.y));al=mix(al,vec3(.03),smoothstep(.070,.082,vb.y)*.8);ro=.32;f0=.05;}
 else if(mat==6){float dl=vb.y-linie(vb)+.007*(zgm(vb*60.)-.5);if(dl<.0015)discard;float f=zgm(vb*3.1+.37);vec3 w=vec3(cos(vh*5.+f*19.),sin(vh*4.+f*23.),sin(vh*5.+f*17.+1.6))*.0016*vh;float a=zgm((vb+w)*46.),b=zgm((vb-w*.6)*97.+.21),k=a*.62+b*.38,pr=mix(.05,.60,pow(vh,1.2))+.35*vh*(1.-smoothstep(0.,.016,dl));if(smoothstep(pr-.05,pr+.07,k)<.35)discard;al=mix(vec3(.0060,.0042,.0034),vec3(.040,.024,.016),smoothstep(.40,.92,k)*(.15+.85*vh));ro=.66;f0=.022;ao*=.30+.70*vh*vh;wr=vec3(.34,.25,.18);N=normalize(N+(vec3(a,b,f)-.55)*.7);}
 else if(mat==7){al=kc*(.95+.05*step(.5,fract(vb.y*95.+vb.x*40.)));al=mix(al,ac,smoothstep(.5,-.5,(t-30.)/m));ro=.66;sh=.35;ao=max(ao,.3);float w=textureLod(zg,vb*2.7,1.5).r,cu=.5+.5*sin((abs(vb.x)-vb.y)*62.+w*10.);cu=cu*cu*smoothstep(.36,.60,textureLod(zg,vb*1.9+.3,1.5).r);N=relief(N,cu*.0050*uCute);ao*=.86+.2*cu;}
 else if(mat==9){vec3 c=vec3(sign(vb.x)*.0295,1.706,.1312),d=normalize(vb-c),g=normalize(vec3(ochi.x,ochi.y,1.));float un=acos(clamp(dot(d,g),-1.,1.)),w=max(.05,px*55.),l=length(vb.xy-c.xy);   /* ochiul: alb, iris, pupilă; clip = cât e închisă pleoapa */
  al=vec3(.50,.45,.41)*(1.-.35*smoothstep(.007,.014,abs(vb.x-c.x)));al=mix(al,vec3(.070,.030,.013)*(.7+.9*zgm(d*9.)),smoothstep(.42+w,.42-w,un));al*=1.-.75*smoothstep(w+.02,0.,abs(un-.41));al=mix(al,vec3(.004),smoothstep(.19+w,.19-w,un));
  ro=.14;f0=.05;ao=max(ao,.34)*(1.-.62*smoothstep(1.7065,1.7125,vb.y));if(vb.y>1.7150-.021*clip){al=vec3(.150,.068,.038);ro=.55;ao=.55;}}
 else if(mat==10){if(clip>.5)discard;al=vec3(.006,.005,.005);ro=.8;}
 else{al=mix(vec3(.50,.55,.62),vec3(.012,.33,.66),smoothstep(.5,-.5,(t-26.)/m));ro=.46;f0=.05;sh=.2;ao=max(ao,.34);float d=textureLod(zg,vb*11.,.6).r;al*=.86+.22*smoothstep(.2,.5,d);N=relief(N,d*.0025);al=mix(al,vec3(.015,.02,.03),smoothstep(3.,.5,abs(t-31.)/m)*.7);}
 float mu=mix(murd.x,murd.y,smoothstep(-.03,.03,-vb.x));if(mu>.01&&(mat<6||mat==7)&&vb.y<1.5){float z=zgm(vb*3.7+.2)*.6+zgm(vb*13.)*.4,k=smoothstep(.62-.30*mu,.80,z+.22*smoothstep(.05,.19,abs(vb.x)));al=mix(al,mix(vec3(.030,.050,.012),vec3(.055,.038,.020),zgm(vb*5.+.6)),k*mu*.80);}   /* iarbă și pământ pe partea pe care a căzut */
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
  const { A, M: plase } = despacheteaza(bin), B = A.oase, cadre = A.cadre.map(c => [...c, 0]), KX = loc.x, KZ = loc.z;
  try { await Promise.race([document.fonts.load('700 100px Rajdhani', 'rGdbet1'), new Promise(ok => setTimeout(ok, 1200))]); } catch (e) { /* rămâne fontul de rezervă */ }

  /* ── scheletul: 24 de oase; 0 bazin, 1–3 trunchi, 4–5 gât și cap, apoi stânga (6–14) și dreapta (15–23): coapsă, gambă, laba, claviculă, braț ×2, antebraț ×2, mână ── */
  const schelet = (r, radacina) => { const R = [], P = []; B.forEach((b, i) => { if (b.p < 0) { R[i] = r[i] || ID; P[i] = radacina; } else { R[i] = r[i] ? mm(R[b.p], r[i]) : R[b.p]; P[i] = add(ap(R[b.p], sub(b.a, B[b.p].a)), P[b.p]); } }); return { R, P }; };
  const trunchi = q => mm(mm(mm(mm(Rz(-q[0]), mm(Ry(q[34]), Rx(q[1]))), mm(Rz(-q[2] * .35), Rx(4))), mm(Rz(-q[2] * .35), mm(Ry(q[33] * .5), Rx(3)))), mm(Rz(-q[2] * .3), Ry(q[33] * .5)));
  const rotire = (q, palma) => { // rotația fiecărui os pentru o poziție
    const r = [];
    r[0] = mm(Rz(-q[0]), mm(Ry(q[34]), Rx(q[1]))); r[1] = mm(Rz(-q[2] * .35), Rx(4)); r[2] = mm(Rz(-q[2] * .35), mm(Ry(q[33] * .5), Rx(3))); r[3] = mm(Rz(-q[2] * .3), Ry(q[33] * .5));
    r[4] = mm(Ry(q[3] * .4), mm(Rz(q[5] * .4), Rx(q[4] * .4))); r[5] = mm(Ry(q[3] * .6), mm(Rz(q[5] * .6), Rx(q[4] * .6)));
    const T = mm(mm(mm(r[0], r[1]), r[2]), r[3]);
    for (let s = 0; s < 2; s++) {
      const sg = s ? -1 : 1, o = 6 + s * 9, l = 6 + s * 4, a = 14 + s * 9, W = A.maini[s], abd = q[l + 1];
      r[o] = mm(Rz(sg * abd), mm(Rx(-q[l]), Ry(sg * 9))); r[o + 1] = Rx(q[l + 2]); r[o + 2] = mm(Rx(-q[l + 3]), Rz(-sg * Math.max(0, abd - 4) * .8)); r[o + 3] = Rz(sg * q[32]);
      const du = norm(ap(T, [q[a], q[a + 1], q[a + 2]])); let df = norm(ap(T, [q[a + 3], q[a + 4], q[a + 5]]));
      if (len(cross(du, df)) < .14) { const fata = ap(T, [0, 0, 1]); df = norm(add(df, sc(norm(sub(fata, sc(du, dot(fata, du)))), .16))); }   // cotul rămâne măcar puțin îndoit
      const h1 = norm(cross(du, df)), Lu = leagan(W.du0, du), tu = rasucire(Lu, W.h0, h1, du), Lf = reper(W.df0, W.h0, df, h1), U1 = mm(rot(du, tu * .45), Lu), U2 = mm(rot(du, tu), Lu);
      const pal = norm(ap(T, [q[a + 6], q[a + 7], q[a + 8]])), sp = palma && palma[s], H = sp && sp[2] > 0 ? reper(W.dh0, W.pal0, norm(amesteca(df, sp[0], sp[2])), norm(amesteca(pal, sp[1], sp[2]))) : reper(W.dh0, W.pal0, norm(add(df, sc(pal, .05))), pal), dht = norm(ap(H, W.df0)), Lw = leagan(df, dht), tw = rasucire(mm(Lw, Lf), W.h0, ap(H, W.h0), dht), F1 = mm(rot(df, tw * .15), Lf), F2 = mm(rot(df, tw * .55), Lf);
      r[o + 4] = mm(tr(mm(T, r[o + 3])), U1); r[o + 5] = mm(tr(U1), U2); r[o + 6] = mm(tr(U2), F1); r[o + 7] = mm(tr(F1), F2); r[o + 8] = mm(tr(F2), H);
    }
    return r;
  };
  /* două oase care ajung într-un punct dat: genunchiul sau cotul, îndoit în jurul balamalei h */
  const pliaza = (A0, tinta, l1, l2, h) => { const v = sub(tinta, A0), l = clamp(len(v), Math.abs(l1 - l2) + .02, (l1 + l2) * .995), n = norm(v), p = norm(cross(n, norm(sub(h, sc(n, dot(h, n)))))), a = (l1 * l1 - l2 * l2 + l * l) / (2 * l), b = Math.sqrt(Math.max(0, l1 * l1 - a * a)); return [add(A0, add(sc(n, a), sc(p, b))), add(A0, sc(n, l))]; };
  const L1C = len(sub(B[7].a, B[6].a)), L2C = len(sub(B[8].a, B[7].a)), L1B = len(sub(B[12].a, B[10].a)), L2B = len(sub(B[14].a, B[12].a));
  /* piciorul s cu talpa fixată pe iarbă: g = [cât ține, x, z, direcție, călcâi, în aer], în lume */
  const talpa = (S, s, g) => { const w = g[0]; if (w <= 0) return; const o = 6 + s * 9, a = B[o].a, k = B[o + 1].a, c = B[o + 2].a, X = [1, 0, 0], perna = [c[0], 0, c[2] + .125];
    const Rf = mm(Ry(g[3]), Rx(g[4])), glezna = add([g[1], g[5], g[2]], ap(Rf, sub(c, perna))), hin = ap(S.R[o], X), R0 = S.R[o + 2];
    const [K, G] = pliaza(S.P[o], amesteca(S.P[o + 2], glezna, w), L1C, L2C, hin), d1 = norm(sub(K, S.P[o])), d2 = norm(sub(G, K));
    S.R[o] = reper(sub(k, a), X, d1, hin); S.P[o + 1] = K; S.R[o + 1] = reper(sub(c, k), X, d2, hin); S.P[o + 2] = G;
    const F = [0, 1, 2].map(j => amesteca([R0[j], R0[3 + j], R0[6 + j]], [Rf[j], Rf[3 + j], Rf[6 + j]], w)), z = norm(F[2]), x = norm(sub(F[0], sc(z, dot(F[0], z)))), y = cross(z, x); S.R[o + 2] = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; };
  /* mâna s dusă într-un punct din lume; cotul rămâne în partea în care era */
  const mana = (q, S, s, tinta, w, iarba) => { const o = 6 + s * 9, i = 14 + s * 9, Ti = tr(trunchi(q)), Sh = S.P[o + 4], E = S.P[o + 6], Wr = S.P[o + 8], h = cross(sub(E, Sh), sub(Wr, E)), T = amesteca(Wr, tinta, w); if (w <= 0 && Wr[1] >= iarba && E[1] >= iarba) return; T[1] = Math.max(T[1], iarba);
    let [K, G] = pliaza(Sh, T, L1B, L2B, h); if (K[1] < iarba) { const n = norm(sub(T, Sh)); let u = 0, bun = K[1]; for (let a = 1.5; a <= 180 && bun < iarba; a += 1.5) for (const g of [a, -a]) { const k = pliaza(Sh, T, L1B, L2B, ap(rot(n, g * RAD), h))[0]; if (k[1] > bun) { bun = k[1]; u = g; } } [K, G] = pliaza(Sh, T, L1B, L2B, ap(rot(n, u * RAD), h)); }   // cotul se întoarce cât să stea deasupra
    const d1 = norm(ap(Ti, sub(K, Sh))), d2 = norm(ap(Ti, sub(G, K))); q.splice(i, 6, ...d1, ...d2); };
  /* poziția întreagă din timpul ridicării, cu mâinile și tălpile sprijinite; t = secunde de la începutul ei */
  const sprijinit = (q, x, y, z, t, d) => {
    const m = d.sens > 0 ? 0 : 1, sg = d.sens, la = (L, u) => curba(L.map(([a, ...v]) => [a, v]), u), lume = p => [d.xr + sg * p[1], p[2] + d.zr], pic = [[m, TALPA_ST], [1 - m, TALPA_DR]].map(([s, L]) => { const p = la(L, t); if (t < L[0][0]) p[0] = 0; const [X, Z] = lume(p); return [s, [p[0], X, Z, sg * p[3], p[4], p[5]]]; });
    let S = schelet(rotire(q), [x, y, z]), coboara = 0; const lung = (L1C + L2C) * .988;
    for (const [s, g] of pic) if (g[0] > 0) { const a = S.P[6 + s * 9], c = B[8 + s * 9].a, gl = add([g[1], g[5], g[2]], ap(mm(Ry(g[3]), Rx(g[4])), [0, c[1], -.125])), o = Math.hypot(a[0] - gl[0], a[2] - gl[2]); coboara = Math.max(coboara, g[0] * ss(.6, 1, g[0]) * (a[1] - gl[1] - Math.sqrt(Math.max(0, lung * lung - o * o)))); }
    if (coboara > 0) { y -= coboara; S = schelet(rotire(q), [x, y, z]); }
    for (const [s, g] of pic) talpa(S, s, g);
    for (let i = 0; i < 4; i++) { const jos = Math.min(S.P[7][1], S.P[16][1]), l = mix(-.02, .056, ss(0, .3, t)); if (jos >= l - .002) break; y += l - jos; S = schelet(rotire(q), [x, y, z]); for (const [s, g] of pic) talpa(S, s, g); }   // genunchiul se sprijină pe iarbă, nu intră în ea
    const palma = [null, null], G = la(PE_GENUNCHI, t)[0], gen = S.P[7 + (1 - m) * 9];
    for (const [s, L, dx] of [[m, PALMA_ST, 1], [1 - m, PALMA_DR, -1]]) { const p = la(L, t), [X, Z] = lume(p); let w = p[0], tinta = [X, .052, Z], dir = norm([sg * (.35 + .25 * dx), -.16, .75]), jos = [0, -1, -.1];
      if (G > 0) { const pg = add(gen, [sg * .035 * dx, .085, .035 - .03 * dx]); const e = G / (G + w); tinta = amesteca(amesteca(S.P[14 + s * 9], tinta, w), pg, G); w = Math.max(w, G); dir = norm(amesteca(dir, [-sg * dx * .45, -.35, .8], e)); jos = norm(amesteca(jos, [0, -.9, -.4], e)); }
      mana(q, S, s, tinta, G > 0 ? 1 : w, mix(-.16, .05, ss(0, .28, t))); palma[s] = [dir, jos, w]; }
    const S2 = schelet(rotire(q, palma), [x, y, z]); for (const [s, g] of pic) talpa(S2, s, g); S2.pic = pic; S2.y = y; return S2; };
  /* punctele de la capetele corpului, în poziția dată: pentru iarbă, cadrul desenului și firele ridicate */
  const puncte = S => A.atinge.map(p => { let x = 0, y = 0, z = 0; for (let k = 3; k < 11; k += 2) { const w = p[k + 1] / 255; if (!w) continue; const b = p[k], a = B[b].a, v = ap(S.R[b], [p[0] - a[0], p[1] - a[1], p[2] - a[2]]); x += w * (v[0] + S.P[b][0]); y += w * (v[1] + S.P[b][1]); z += w * (v[2] + S.P[b][2]); } return [x, y, z]; });
  const cedeaza = A.atinge.map(p => { const o = p[3] >= 15 ? p[3] - 9 : p[3]; return o === 14 ? .15 : o >= 12 && o <= 13 ? .11 : o >= 10 && o <= 11 ? .07 : o === 9 ? .03 : 0; });   // brațele intră puțin în iarbă: corpul e cel care se sprijină
  const inalt = q => -Math.min(...puncte(schelet(rotire(q), [0, 0, 0])).map((p, i) => p[1] + cedeaza[i]));      // cât stă bazinul deasupra ierbii ca să o atingă
  const LBRAT = len(sub(B[12].a, B[10].a)) + len(sub(B[14].a, B[12].a)) + .17;

  const st = { mod: 'garda', T: 0, t: 0, x: KX, y: .9, z: KZ, q: cadre[0].slice(), sens: 1, d: null, din: null, amestec: 0, atent: 0, bate: intre(4, 8), bataie: -1, mb: [0, 0], ecran: null, S: null, yaw: 0, pit: 0, h: null, merge: false, clip: 0, och: [0, 0], cl: 2, murd: [0, 0], vant: [0, 0, 0], vit: [0, 0, 0] }, fire = [];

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
    const zbor = (vy + Math.sqrt(vy * vy + 2 * GR * Math.max(.1, y0 - .2))) / GR, tJ = clamp(tOff + zbor, tc + .16, 1.3), supar = [MAINI_IN_CAP, MAINI_IN_CAP, MAINI_IN_SOLD][Math.random() * 3 | 0], ritm = intre(.84, .95), g0 = Math.max(1.42, tJ + .40), R = g0 + .3;
    const chei = [[0, st.q], [.07, og(TRESARIRE)], [.19, og(AVANT)], [tOff - .06, K(M[0])], [tOff, K(M[1])], [tOff + .09, K(M[2])], [mix(tOff + .09, tc, .55), K(M[3])], [tc - .02, K(M[4])], [tc + .09, K(M[5])],
      [tJ - .03, amesteca(K(M[6]), og(ATERIZARE), .6)], [tJ + .07, og(ATERIZARE)], [tJ + .24, og(ATERIZARE)], [g0, amesteca(og(ATERIZARE), K(M[8]), .7)]];
    for (let i = 1; i < chei.length; i++) chei[i][0] = Math.max(chei[i][0], chei[i - 1][0] + .035);
    /* ridicarea: aceeași curbă duce și bazinul (ultimele trei numere) */
    const rid = [[0, [...chei[chei.length - 1][1], inalt(chei[chei.length - 1][1]), 0, 0]], ...RIDICARE.map(([u, q, y, dx, dz]) => [u * ritm, [...og(q), y, sens * dx, dz]])], uE = rid[rid.length - 1][0];
    const pune = (u, q) => rid.push([uE + u * ritm, [...q, inalt(q), 0, 0]]);
    if (supar === MAINI_IN_CAP) pune(.40, SPRE_CAP); pune(.72, supar); pune(1.02, supar); if (supar === MAINI_IN_CAP) pune(1.30, SPRE_CAP); pune(1.66, cadre[0]);
    st.mod = 'sut'; st.t = 0; st.h = null; st.sens = sens; st.din = null; st.bataie = -1; st.d = { chei, rid, g0, ritm, uE, sens, xr: null, zr: 0, sare: st.y - inalt(st.q), z0: st.z - KZ, C, gresit, R, tc, tOff, xs: st.x, x0, y0, vx, vy, jos: null, xj: x0, xf: st.x };
  };

  const ridicaIarba = (q, x, y, z, vx) => { const jos = puncte(schelet(rotire(q), [x, y, z])).filter(p => p[1] < .18); if (!jos.length) return;
    for (let i = 0; i < 70; i++) { const p = jos[Math.random() * jos.length | 0];
      fire.push({ x: p[0] + intre(-.09, .09), y: intre(0, .05), z: p[2] + intre(-.1, .1), vx: vx * intre(.08, .42) + intre(-.6, .6), vy: intre(.4, 1.9), vz: intre(-.5, .7), t: 0, viata: intre(.35, .85), d: intre(.012, .03), c: Math.random() < .78 ? [intre(.2, .34), intre(.42, .6), intre(.1, .17)] : [.28, .21, .12] }); } };

  const pas = (dt, o) => {
    st.T += dt; const T = st.T, casa = KX + (o.calm ? 0 : .2 * Math.sin(T * .85) + .06 * Math.sin(T * 2.3)); let q, x, y, z = KZ, S = null;
    if (st.mod === 'sut') {
      const d = st.d, t = st.t += dt;
      const u = t - d.g0; q = curba(d.chei, t); if (u > 0) q = curba(d.rid, u).slice(0, 35);
      priveste(q, o.minge, ss(0, .1, t) * (1 - ss(d.R - .2, d.R + .2, t)), dt);
      const cat = ss(d.tOff - .06, d.tc - .05, t) * (1 - ss(d.tc + .1, d.tc + .36, t)); if (cat > .001 && !d.gresit) intinde(q, d.C, cat);   // când a ghicit greșit, doar se uită după ea
      const h = u > 0 ? 0 : inalt(q); z = KZ + .12 * ss(d.tOff, d.tc, t);
      if (t < d.tOff) { x = d.xs + st.sens * .17 * ss(.06, d.tOff, t); y = h + (t < .12 ? .035 * Math.sin(Math.PI * t / .12) : 0) + d.sare * (1 - ss(0, .16, t)); z += d.z0 * (1 - ss(0, d.tOff, t)); }   // șut nou cât încă se ridica: pornește de unde era
      else if (d.jos === null) { const s = t - d.tOff; x = d.x0 + d.vx * s; y = d.y0 + d.vy * s - GR / 2 * s * s; d.xf = x; if (y <= h && s > .12) { d.jos = t; d.xj = x; st.murd[st.sens > 0 ? 0 : 1] = 1; ridicaIarba(q, x, h, z, d.vx); } y = Math.max(y, h); }
      else if (u <= 0) { const s = t - d.jos; x = d.xj + d.vx * .07 * (1 - Math.exp(-s / .07)); st.h = st.h === null ? h : st.h + (h - st.h) * Math.min(1, dt * 16); y = st.h + .045 * Math.exp(-7 * s) * Math.abs(Math.sin(15 * s)); d.xf = x; }
      else { /* se ridică: bazinul urmează curba, mâinile și tălpile stau unde s-au sprijinit */
        if (d.xr === null) { d.xr = st.x; d.zr = z; d.dy = st.y - d.rid[0][1][35]; }
        const c = curba(d.rid, u), uP = u / d.ritm, spre = ss(d.uE + 1.02 * d.ritm, d.uE + 1.66 * d.ritm, u); x = d.xr + c[36]; y = c[35] + d.dy * Math.exp(-u * 9); z = d.zr + c[37] - .12 * spre; d.xf = x;
        q[32] += 2.2 * Math.sin(u * 7.5) * ss(0, .3, u); q[1] += .9 * Math.sin(u * 7.5 + .6);                       // respiră greu
        S = sprijinit(q, x, y, z, uP, d);
        const jos = Math.min(...puncte(S).map((p, i) => { const b = A.atinge[i][3], s = b >= 15 ? 1 : 0, o = b - s * 9; return (o >= 7 && o <= 8 && uP > .9) || o >= 10 ? 9 : p[1]; })); if (jos < 0) { y -= jos; S = sprijinit(q, x, y, z, uP, d); }   // nimic nu intră în iarbă
        y = S.y;
      }
      if (u >= d.uE + 1.66 * d.ritm) { st.mod = 'garda'; st.d = null; st.din = q.slice(); st.amestec = 0; st.bate = T + intre(3, 7); }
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
    if (dt > 0) { const v = [(x - st.x) / dt, (y - st.y) / dt, (z - st.z) / dt], f = Math.min(1, dt * 10); for (let i = 0; i < 3; i++) { st.vit[i] += (clamp(v[i], -7, 7) - st.vit[i]) * f; st.vant[i] = -st.vit[i] * .011 - (i === 1 ? 0 : 0); } st.murd = st.murd.map(m => Math.max(0, m - dt / 45)); }
    st.q = q; st.x = x; st.y = y; st.z = z; st.S = S || schelet(rotire(q), [x, y, z]);
    /* clipește; ochii o iau puțin înaintea capului */
    st.cl -= dt; if (st.cl < -.16) st.cl = Math.random() < .15 ? .12 : intre(1.8, 5); st.clip = st.cl < 0 ? ss(0, .05, -st.cl) * (1 - ss(.08, .16, -st.cl)) : 0;
    if (o.minge) { const v = ap(tr(st.S.R[5]), norm(sub(o.minge, add(st.S.P[5], [0, .05, .08])))), tx = v[2] > .1 ? clamp(Math.atan2(v[0], v[2]), -.5, .5) : 0, ty = v[2] > .1 ? clamp(v[1], -.35, .25) : 0, f = dt > 0 ? Math.min(1, dt * 22) : 1; st.och = [st.och[0] + (tx - st.och[0]) * f, st.och[1] + (ty - st.och[1]) * f]; }
    const k = 1500 / (.92 - z), e = [x * k, (y - .17) * k]; if (dt > 0 && st.ecran) { const v = [(e[0] - st.ecran[0]) / dt * .011, (e[1] - st.ecran[1]) / dt * .011], l = Math.hypot(...v); st.mb = l > 9 ? [v[0] * 9 / l, v[1] * 9 / l] : v; } st.ecran = e;   // neclaritatea de mișcare
    for (let i = fire.length - 1; i >= 0; i--) { const f = fire[i]; f.t += dt; f.vy -= 6 * dt; f.vx *= 1 - 1.8 * dt; f.vz *= 1 - 1.8 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; if (f.y < 0) { f.y = 0; f.vx = f.vy = f.vz = 0; } if (f.t > f.viata) fire.splice(i, 1); }
  };

  /* ── placa video ── */
  const prog = (v, f, iesiri) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); } if (iesiri) gl.transformFeedbackVaryings(p, iesiri, gl.INTERLEAVED_ATTRIBS); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } return { p, u }; };
  const PT = prog(VT, FT, ['tw', 'tn', 'ts']), PK = prog(VS, FS), PP = prog(PV, PF);
  /* toate părțile într-un singur rând de vârfuri; părul la urmă, fiindcă se calculează cu grosimea lui */
  const nume = Object.keys(plase).sort((x, y) => (x === 'par') - (y === 'par')), nv = nume.reduce((n, x) => n + plase[x].n, 0), nt = nume.reduce((n, x) => n + plase[x].T.length, 0);
  const aP = new Float32Array(nv * 3), aN = new Int8Array(nv * 4), aI = new Uint8Array(nv * 4), aW = new Uint8Array(nv * 4), aE = new Uint8Array(nv * 2), aT = new Uint16Array(nt), parti = []; let v0 = 0, t0 = 0;
  for (const x of nume) { const g = plase[x], N = normale(g), mat = A.mat[x]; aP.set(g.P, v0 * 3); for (let i = 0; i < g.n; i++) { const j = v0 + i; for (let k = 0; k < 3; k++) aN[j * 4 + k] = Math.round(N[i * 3 + k] * 127); aN[j * 4 + 3] = mat; for (let k = 0; k < 4; k++) { aI[j * 4 + k] = g.at['i' + k][i]; aW[j * 4 + k] = g.at['w' + k][i]; } aE[j * 2] = g.at.e[i]; aE[j * 2 + 1] = g.at.ao[i]; } for (let i = 0; i < g.T.length; i++) aT[t0 + i] = g.T[i] + v0; parti.push({ mat, v0, nv: g.n, t0: t0 * 2, n: g.T.length }); v0 += g.n; t0 += g.T.length; }
  const tampon = (tinta, date, fel = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(tinta, b); gl.bufferData(tinta, date, fel); return b; };
  const leaga = (b, loc_, n, tip, nr = false, pas = 0, o = 0) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc_); gl.vertexAttribPointer(loc_, n, tip, nr, pas, o); };
  const bP = tampon(gl.ARRAY_BUFFER, aP), bN = tampon(gl.ARRAY_BUFFER, aN), bI = tampon(gl.ARRAY_BUFFER, aI), bW = tampon(gl.ARRAY_BUFFER, aW), bE = tampon(gl.ARRAY_BUFFER, aE), bT = tampon(gl.ARRAY_BUFFER, nv * 44, gl.DYNAMIC_COPY);
  const vaoT = gl.createVertexArray(), vaoK = gl.createVertexArray(), par = parti[parti.length - 1];
  gl.bindVertexArray(vaoT); leaga(bP, 0, 3, gl.FLOAT); leaga(bN, 1, 4, gl.BYTE, true); leaga(bI, 2, 4, gl.UNSIGNED_BYTE); leaga(bW, 3, 4, gl.UNSIGNED_BYTE, true); leaga(bE, 4, 2, gl.UNSIGNED_BYTE, true);
  gl.bindVertexArray(vaoK); leaga(bP, 0, 3, gl.FLOAT); leaga(bN, 1, 4, gl.BYTE, true); leaga(bT, 2, 4, gl.FLOAT, false, 44, 0); leaga(bT, 3, 4, gl.FLOAT, false, 44, 16); leaga(bE, 4, 2, gl.UNSIGNED_BYTE, true); leaga(bT, 5, 3, gl.FLOAT, false, 44, 32); tampon(gl.ELEMENT_ARRAY_BUFFER, aT);
  gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); const tf = gl.createTransformFeedback();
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
    /* întâi corpul: o singură trecere peste vârfuri */
    gl.useProgram(PT.p); gl.uniform4fv(PT.u.uB, U); gl.uniform4fv(PT.u.uCA, CA); gl.uniform4fv(PT.u.uCB, CB); gl.uniform4f(PT.u.uVant, ...st.vant, st.T % 600); gl.bindVertexArray(vaoT); gl.enable(gl.RASTERIZER_DISCARD); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf);
    for (const [g, x, n] of [[0, 0, par.v0], [.017, par.v0, par.nv]]) { gl.uniform1f(PT.u.gros, g); gl.bindBufferRange(gl.TRANSFORM_FEEDBACK_BUFFER, 0, bT, x * 44, n * 44); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, x, n); gl.endTransformFeedback(); }
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbM); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.useProgram(PK.p);
    gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, tipar); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_3D, zgomot);
    const u = PK.u; gl.uniform1i(u.ts, 12); gl.uniform1i(u.zg, 13); gl.uniformMatrix4fv(u.M, false, M); gl.uniform1f(u.px, k * departe / 1500); gl.uniform1f(u.clip, st.clip); gl.uniform2f(u.ochi, st.och[0], st.och[1]); gl.uniform2f(u.murd, st.murd[0], st.murd[1]); gl.uniform1f(u.uCute, 1);
    gl.bindVertexArray(vaoK);
    for (const p of parti) {
      const x = p === par; gl.uniform1i(u.mat, p.mat); gl.uniform1f(u.fir, x ? 10 : 1); gl.cullFace(gl.BACK);
      if (x) gl.drawElementsInstanced(gl.TRIANGLES, p.n, gl.UNSIGNED_SHORT, p.t0, 10); else gl.drawElements(gl.TRIANGLES, p.n, gl.UNSIGNED_SHORT, p.t0);
      if (p.mat < 3 || p.mat === 10) { gl.cullFace(gl.FRONT); gl.drawElements(gl.TRIANGLES, p.n, gl.UNSIGNED_SHORT, p.t0); }          // interiorul hainelor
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
