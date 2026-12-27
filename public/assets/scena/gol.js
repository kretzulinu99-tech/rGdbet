/* gol.js — mesajul „GOL!” din litere 3D de metal și confetti la primul gol, apoi din patru în patru (1, 5, 9…) (WebGL2, fără biblioteci).
   Literele: conturul fontului devine un câmp de distanțe, iar fiecare pixel urmărește o rază prin litera groasă, cu margini rotunjite și fața adâncită; metalul oglindește
   un stadion desenat aici (nocturnă, tribune, panouri LED, gazon). Textul se citește din pagină, deci în varianta tradusă apare cuvântul tradus.
   Confetti: fiecare bucată are poziție, viteză și rotire proprii, aerul o frânează după cum stă întoarsă, cade pe iarbă și rămâne acolo puțin.
   Se desenează pe o pânză proprie, peste scenă, cu aceeași perspectivă ca în stadion.js; pânza e ascunsă când nu e nimic de arătat. */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, intre = (a, b) => a + Math.random() * (b - a);
const F = 1500, OCHI = .92, INALT = .17, ORIZONT = 84.8;                       // perspectiva din stadion.js
const HEAD = `#version 300 es
precision highp float;precision highp int;
#define ss(a,b,x) smoothstep(a,b,x)
uniform vec4 uV;uniform vec4 uS;uniform vec2 uE; // uV: lățime, înălțime, centrul mingii (px); uS: scara, …; uE: ochiul
vec4 ecran(vec3 p){float w=${OCHI}-p.z,k=${OCHI}/w;vec2 u=vec2((uE.x+(p.x-uE.x)*k)*1630.435,(uE.y+(p.y-${INALT}-uE.y)*k)*1630.435+${ORIZONT});vec2 c=vec2(uV.z+uS.x*u.x,uV.w-uS.x*u.y)/uV.xy;return vec4((c.x*2.-1.)*w,(1.-c.y*2.)*w,0.,w);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 srgb(vec3 c){return pow(c,vec3(1./2.2));}
`;
const ENV = `uniform sampler2D tE;uniform float uRot;
vec3 env(vec3 d,float l){vec3 c=textureLod(tE,vec2(atan(d.x,d.z)*.1591549+.5+uRot,acos(clamp(d.y,-1.,1.))*.3183099),l).rgb;c=c*c;float m=max(c.r,max(c.g,c.b));return c*(1.+16.*ss(.62,1.,m));}
`;
/* ── literele ── */
const LV = HEAD + `
const vec3 K[8]=vec3[](vec3(-1,-1,-1),vec3(1,-1,-1),vec3(1,1,-1),vec3(-1,1,-1),vec3(-1,-1,1),vec3(1,-1,1),vec3(1,1,1),vec3(-1,1,1));
const int I[36]=int[](4,5,6,4,6,7,1,0,3,1,3,2,5,1,2,5,2,6,0,4,7,0,7,3,7,6,2,7,2,3,0,1,5,0,5,4);
uniform mat3 uR;uniform vec3 uP;uniform float uK;uniform vec3 uH;flat out vec3 vO;out vec3 vL;
void main(){vec3 l=K[I[gl_VertexID]]*uH,p=uR*l*uK+uP;gl_Position=ecran(p);vO=(vec3(uE.x,${INALT}+uE.y,${OCHI})-uP)*uR/uK;vL=l;}`;
const LF = HEAD + ENV + `
uniform mat3 uR;uniform vec3 uH;uniform vec4 uC;uniform sampler2D tS;uniform float uA,uPx,uLum,uLed;uniform int uN;uniform vec3 uSp;flat in vec3 vO;in vec3 vL;out vec4 o;
const float RA=.030,RIM=.050,AD=.040;
float sd(vec2 p){return textureLod(tS,(p/(2.*uH.xy)+.5)*uC.zw+uC.xy,0.).r+.016;}
float ext(float s,float z,float h,float r){vec2 q=vec2(r-s,abs(z)-h+r);return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
float map(vec3 p){float s=sd(p.xy),h=uH.z-.01;return max(ext(s,p.z,h,RA),-ext(s-RIM,p.z-h,AD,.016));}
vec3 nor(vec3 p){vec2 e=vec2(.0055,-.0055);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec4 raza(vec3 ro,vec3 rd){
  vec3 iv=1./rd,a=(-uH-ro)*iv,b=(uH-ro)*iv,mi=min(a,b),ma=max(a,b);float t=max(max(mi.x,mi.y),max(mi.z,0.)),te=min(ma.x,min(ma.y,ma.z)),m=1e9,tm=t,d=1.;if(te<t)return vec4(0);
  for(int i=0;i<34;i++){d=map(ro+rd*t);float r=d/(uPx*t);if(r<m){m=r;tm=t;}if(d<.0011||t>te)break;t+=d*.94;}
  float al=d<.0011&&t<=te?1.:clamp(1.-m,0.,1.);if(al<.004)return vec4(0);if(al<1.)t=tm;
  vec3 p=ro+rd*t,n=nor(p);float s=sd(p.xy),h=uH.z-.01;bool fata=n.z>.6&&s>RIM+.014&&p.z<h-AD*.6&&p.z>0.;
  vec3 F0=vec3(1.,.62,.20)*.86;float lod=mix(3.4,1.7,ss(.15,.6,n.z));
  vec3 lum=vec3(0);
  if(fata){ // fața: sticlă mată luminată din spate de LED-uri, cu luciu deasupra
    float m=s-RIM,led=.5+.5*cos(p.x*46.)*cos(p.y*46.);lum=mix(vec3(1.,.42,.06),vec3(1.,.92,.76),ss(.0,.075,m))*(.95+1.6*ss(.0,.07,m)+.16*led)*mix(.80,1.12,ss(-.55,.55,p.y))*uLed;
    n=normalize(vec3(p.xy*vec2(.10,.22),1.));lod=1.6;F0=vec3(.045);}
  float ao=1.;for(int i=1;i<4;i++){float e=float(i)*.028;ao-=(e-map(p+n*e))*(1.3/float(i))*8.;}ao=clamp(ao,.12,1.);
  vec3 r=reflect(rd,n);float nv=clamp(-dot(rd,n),0.,1.);vec3 f=F0+(1.-F0)*pow(1.-nv,5.),W=uR*r;
  vec3 c=env(W,lod);
  /* litera se vede în ea însăși: raza oglindită merge puțin mai departe */
  {float u=.02;vec3 q=p+n*.006;float k=1.;for(int i=0;i<9;i++){float e=map(q+r*u);k=min(k,e*18./u*.12+.0);if(e<.003)break;u+=max(e,.012);if(u>.6)break;}
   float e=map(q+r*u);if(e<.005&&u<.6){vec3 n2=nor(q+r*u);c=env(uR*reflect(r,n2),2.4)*F0*.75;}}
  c*=f*mix(ao,1.,.25);
  if(fata)c+=lum*mix(.55,1.,ao);else{c+=F0*env(uR*n,6.)*.16*ao;
    /* fața luminată se vede și pe marginea dinspre ea a ramei */
    c+=vec3(1.,.58,.20)*uLed*.8*ss(RIM-.016,RIM+.010,s)*step(0.,p.z);}
  /* lumina rece din spate, pe pereții literelor */
  float sp=ss(.25,-1.,p.z/h)*(1.-abs(n.z));c+=uSp*sp*sp*(.25+.75*ao);
  c*=uLum;return vec4(c,al);}
void main(){vec4 q=vec4(0);vec3 dx=dFdx(vL),dy=dFdy(vL);
  for(int i=0;i<uN;i++){vec2 j=uN==1?vec2(0):uN==2?vec2(i==0?.25:-.25,i==0?.25:-.25):vec2(i<2?-.125-.25*float(i&1):.125+.25*float(i&1),(i&1)==0?(i<2?.375:-.375):(i<2?-.125:.125));
    vec3 l=vL+dx*j.x+dy*j.y;vec4 c=raza(vO,normalize(l-vO));q+=vec4(srgb(aces(c.rgb*.92))*c.a,c.a);}
  q/=float(uN);o=q*uA;}`;
/* ── lumina din jurul literelor ── */
const HV = HEAD + `uniform mat3 uR;uniform vec3 uP;uniform vec2 uH;out vec2 v;void main(){vec2 c=vec2((gl_VertexID&1)*2-1,(gl_VertexID&2)-1);v=c;gl_Position=ecran(uR*vec3(c*uH,0.)+uP);}`;
const HF = HEAD + `uniform sampler2D tH;uniform vec4 uA;in vec2 v;out vec4 o;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 u=v*.5+.5;vec2 g=texture(tH,u).rg;float m=ss(1.,.72,abs(v.x))*ss(1.,.6,abs(v.y));g*=m;vec3 c=vec3(.10,.55,1.)*g.g*uA.x+vec3(1.,.70,.30)*g.r*g.r*uA.y;
  float f=exp(-dot(v*vec2(1.1,2.2),v*vec2(1.1,2.2))*2.6)*m;c+=vec3(1.,.93,.80)*f*uA.z;c+=(h2(gl_FragCoord.xy)-.5)/255.;o=vec4(max(c,0.),clamp(g.g*uA.w,0.,1.));}`;
/* ── confetti: o fâșie îndoită pentru fiecare bucată; cele lungi sunt serpentine răsucite ── */
const CV = HEAD + `
layout(location=0)in vec2 g;layout(location=1)in vec3 iP;layout(location=2)in vec3 iA;layout(location=3)in vec3 iB;layout(location=4)in vec2 iS;layout(location=5)in vec3 iC;layout(location=6)in vec4 iM; // iM: îndoire, folie, opacitate, fază
uniform float uUmbra,uFoc;out vec3 vN,vC,vW;out vec2 vG;flat out vec4 vM;flat out vec2 vX;
void main(){vec3 n=cross(iA,iB);float w=max(.05,${OCHI}-iP.z),px=w/(${F}.*uS.x),coc=abs(1./w-mix(1.087,.06,uFoc))*15.*uS.x;coc=min(coc,w>4.?3.2:15.);float b=max(coc,.75)*px;if(uUmbra>.5)b=max(b,.012+iP.y*.10);
  vec2 e=1.+b/iS,h=g*e;vec3 p,N;
  if(iS.x>.2){float a=h.x*iM.x+iM.w,r=iS.x*.16;vec3 rd=cos(a)*n+sin(a)*iB;p=iA*h.x*iS.x+rd*r*(.6+.5*sin(h.x*2.+iM.w))+iA*h.y*iS.y;N=rd;}
  else{float t=h.x*iM.x,k=max(abs(iM.x),.001);p=iA*(sin(t)/iM.x)*iS.x+n*((1.-cos(t))/iM.x)*iS.x+iB*h.y*iS.y;N=normalize(n*cos(t)-iA*sin(t));}
  vec3 P=iP+p;vX=vec2(1.,0.);if(uUmbra>.5){vX.x=ss(.9,.0,iP.y)*.55;P.xz+=P.y*vec2(.12,-.10);P.y=.004;}else if(iP.y<.05)P.y=max(P.y,.004);
  vX.x*=iS.x/(iS.x+b)*iS.y/(iS.y+b)*1.6;vX.y=0.;vN=N;vC=iC;vW=P;vG=h;vM=vec4(iM.yzw,b);gl_Position=ecran(P);vG=h*iS;vX.y=iS.x;vC=iC;vM.w=iS.y;vM.z=b;}`;
const CF = HEAD + ENV + `
uniform float uUmbra,uText,uLow;uniform vec4 uB;in vec3 vN,vC,vW;in vec2 vG;flat in vec4 vM;flat in vec2 vX;out vec4 o;
void main(){float b=vM.z;vec2 q=(vec2(vX.y,vM.w)-abs(vG))/max(vec2(b),fwidth(vG)*.9)*.5+.5;float a=clamp(q.x,0.,1.)*clamp(q.y,0.,1.);a*=a*(3.-2.*a)*.0+1.;a=min(1.,a)*min(1.,vX.x)*vM.y;
  if(vW.z<uB.z&&distance(gl_FragCoord.xy,uB.xy)<uB.w)discard;
  float st=mix(1.,.45,ss(uText*1.02,uText*.55,gl_FragCoord.x)*step(1.,uText));if(uLow>1.)st*=mix(1.,.28,ss(uLow*.96,uLow*1.06,gl_FragCoord.y));   // peste textul paginii confettiul e mai șters
  if(uUmbra>.5){o=vec4(0,0,0,a*.8);return;}
  vec3 V=normalize(vec3(uE.x,${INALT}+uE.y,${OCHI})-vW),n=normalize(vN);if(dot(n,V)<0.)n=-n;
  float sus=n.y*.5+.5,l1=abs(dot(n,normalize(vec3(-.5,.75,.45)))),l2=abs(dot(n,normalize(vec3(.6,.6,-.5))));
  vec3 c=vC*(.10+.10*sus+.62*l1*l1+.34*l2*l2)*1.25,r=reflect(-V,n);float fr=pow(1.-abs(dot(n,V)),5.);
  vec3 f=mix(vec3(.04),vC,vM.x);c=mix(c,c*.22,vM.x)+env(r,mix(4.5,1.6,vM.x))*(f+(1.-f)*fr)*mix(.5,1.,vM.x);
  o=vec4(srgb(aces(c)),1.)*a*st;}`;

const neclar = (a, w, h, r) => { let s = a; for (let k = 0; k < 3; k++) for (const oriz of [1, 0]) { const o = new Float32Array(w * h), l = oriz ? w : h, m = oriz ? h : w, p = oriz ? 1 : w, q = oriz ? w : 1; for (let j = 0; j < m; j++) { let t = 0; for (let i = -r; i < l; i++) { if (i + r < l) t += s[j * q + (i + r) * p]; if (i - r - 1 >= 0) t -= s[j * q + (i - r - 1) * p]; if (i >= 0) o[j * q + i * p] = t / (Math.min(l - 1, i + r) - Math.max(0, i - r) + 1); } } s = o; } return s; };
/* distanța până la contur, în pixeli, cu semn (plus = în literă) */
const distante = (al, w, h) => {
  const n = w * h, INF = 1e12, A = new Float64Array(n), B = new Float64Array(n), m = Math.max(w, h), f = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1);
  for (let i = 0; i < n; i++) { const a = al[i * 4 + 3] / 255; if (a <= 0) { A[i] = INF; } else if (a >= 1) { B[i] = INF; } else { const d = .5 - a; A[i] = d > 0 ? d * d : 0; B[i] = d < 0 ? d * d : 0; } }
  const lin = (g, o, pas, l) => { let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; f[0] = g[o]; for (let q = 1, s; q < l; q++) { f[q] = g[o + q * pas]; const q2 = q * q; do { const r = v[k]; s = (f[q] - f[r] + q2 - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
    for (let q = 0, i = 0; q < l; q++) { while (z[i + 1] < q) i++; const r = v[i]; g[o + q * pas] = f[r] + (q - r) * (q - r); } };
  for (const g of [A, B]) { for (let x = 0; x < w; x++) lin(g, x, w, h); for (let y = 0; y < h; y++) lin(g, y * w, 1, w); }
  const r = new Float32Array(n); for (let i = 0; i < n; i++) r[i] = Math.sqrt(B[i]) - Math.sqrt(A[i]);
  return neclar(r, w, h, 3); };   // netezire, ca marginile lucioase să nu aibă trepte

/* stadionul care se oglindește în metal, văzut de jur împrejur; u = .5 e în spatele camerei, adică ce se vede în fața literelor */
const stadion = () => { const c = document.createElement('canvas'), w = c.width = 1024, h = c.height = 512, x = c.getContext('2d'); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, el = g => h * (.5 - g / 180);
  let g = x.createLinearGradient(0, 0, 0, h); [[0, '#0c1226'], [.28, '#141c36'], [.36, '#262f4c'], [.49, '#1b2340'], [.505, '#10160f'], [.62, '#20261a'], [1, '#0a0e08']].forEach(a => g.addColorStop(...a)); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const e = 3 + 24 * r(), k = r(); x.fillStyle = k > .8 ? `rgba(235,240,255,${.25 + .5 * r()})` : k > .45 ? `rgba(90,110,170,${.2 + .3 * r()})` : `rgba(8,14,34,${.5 + .4 * r()})`; x.fillRect(r() * w, el(e), 1.6 + r() * 1.6, 2 + r() * 2); }
  x.fillStyle = '#060b1a'; x.fillRect(0, el(31), w, 10); x.fillStyle = '#1f6bff'; x.fillRect(0, el(3.4), w, 9); x.fillStyle = '#9fe4ff'; for (let i = 0; i < 9; i++) x.fillRect(i * 114 + 20, el(2.9), 44, 6);
  for (let i = 0; i < 12; i++) { const X = (i + .5) * w / 12, Y = el(37); const q = x.createRadialGradient(X, Y, 4, X, Y, 60); q.addColorStop(0, 'rgba(190,215,255,.55)'); q.addColorStop(1, 'rgba(120,160,255,0)'); x.fillStyle = q; x.fillRect(X - 60, Y - 60, 120, 120); x.fillStyle = '#fff'; for (let a = 0; a < 7; a++) for (let b = 0; b < 3; b++) { x.beginPath(); x.arc(X - 24 + a * 8, Y - 8 + b * 8, 3, 0, 7); x.fill(); } }
  /* două suprafețe mari de lumină, ca la fotografiile de studio: una caldă sus, una rece jos */
  const cutie = (X, Y, a, b, k, bl) => { x.save(); x.shadowColor = k; x.shadowBlur = bl; x.fillStyle = k; x.fillRect(X - a / 2, Y - b / 2, a, b); x.restore(); };
  g = x.createLinearGradient(0, el(44), 0, el(-16)); [[0, 'rgba(255,246,228,0)'], [.16, 'rgba(255,248,236,.96)'], [.40, 'rgba(255,240,214,.86)'], [.62, 'rgba(236,206,160,.66)'], [.80, 'rgba(150,120,90,.42)'], [1, 'rgba(60,46,40,0)']].forEach(a => g.addColorStop(...a));
  x.save(); x.filter = 'blur(10px)'; x.fillStyle = g; x.fillRect(w * .5 - 235, el(44), 470, el(-16) - el(44)); x.restore();
  cutie(w * .245, el(20), 22, 130, 'rgba(255,255,255,.97)', 16); cutie(w * .765, el(14), 40, 96, 'rgba(120,205,255,.85)', 20); cutie(w * .5, el(64), 420, 22, 'rgba(255,255,255,.97)', 18); cutie(w * .5, el(-34), 520, 16, 'rgba(255,206,130,.70)', 22); cutie(w * .02, el(18), 60, 60, 'rgba(255,190,110,.7)', 24);
  return c; };

export async function creeaza({ hero, dupa, cuvant, calm, mic, gata }) {
  const cv = document.createElement('canvas'); cv.id = 'gol3d'; cv.setAttribute('aria-hidden', 'true'); const gl = cv.getContext('webgl2', { antialias: false, alpha: true, depth: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('fără WebGL2');
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); return p; };
  const uni = p => { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return u; };
  const pL = prog(LV, LF), pH = prog(HV, HF), pC = calm ? null : prog(CV, CF), x = gl.getExtension('KHR_parallel_shader_compile'), P = [pL, pH, pC].filter(Boolean);
  if (x) while (!gl.isContextLost() && !P.every(p => gl.getProgramParameter(p, x.COMPLETION_STATUS_KHR))) await new Promise(r => setTimeout(r, 40));
  const uL = uni(pL), uH = uni(pH), uC = pC && uni(pC), tex = (u, intern, w, h, f, t, d) => { const q = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, q); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, intern, w, h, 0, f, t, d); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, d); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return q; };
  tex(0, 0, 0, 0, 0, 0, stadion()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  const gol = gl.createVertexArray();

  /* ── cuvântul: fiecare literă, câmpul ei de distanțe și locul ei; scrierile legate (araba) rămân o singură bucată ── */
  let C = null, tS = null, tH = null;
  const scrie = async t => {
    t = t.trim().toUpperCase(); if (C && C.t === t) return; const FT = 190, SY = 1.24, PAD = 14, font = `700 ${FT}px Syncopate,"Segoe UI Black","Arial Black",system-ui,sans-serif`;
    try { await Promise.race([document.fonts.load(font, t), new Promise(r => setTimeout(r, 1500))]); } catch (e) { /* fontul de rezervă */ }
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); g.font = font; const U = g.measureText('H').actualBoundingBoxAscent * SY, buc = /^[\s\u0021-\u024f\u1e00-\u1eff\u0370-\u052f\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]+$/.test(t) ? [...t] : [t];
    const L = []; let pre = '', X = 0; for (const b of buc) { const m = g.measureText(b), x0 = g.measureText(pre + b).width - m.width; pre += b; if (!b.trim()) continue; const l = Math.ceil(m.actualBoundingBoxLeft) + PAD, r = Math.ceil(m.actualBoundingBoxRight) + PAD, u = Math.ceil(m.actualBoundingBoxAscent * SY) + PAD, d = Math.ceil(m.actualBoundingBoxDescent * SY) + PAD; L.push({ b, l, u, w: l + r, h: u + d, x: x0 - l, X }); X += l + r; }
    const W = X, H = Math.max(...L.map(a => a.h)); c.width = W; c.height = H; g.font = font; g.fillStyle = '#fff'; for (const a of L) { g.setTransform(1, 0, 0, SY, a.X + a.l, a.u); g.fillText(a.b, 0, 0); }
    const D = distante(g.getImageData(0, 0, W, H).data, W, H); for (let i = 0; i < D.length; i++) D[i] /= U;
    const st = Math.min(...L.map(a => a.x + PAD)), dr = Math.max(...L.map(a => a.x + a.w - PAD)), sus = Math.max(...L.map(a => a.u - PAD)), jos = Math.min(...L.map(a => a.u - a.h + PAD)), mx = (st + dr) / 2, my = (sus + jos) / 2;
    gl.deleteTexture(tS); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); tS = tex(1, gl.R16F, W, H, gl.RED, gl.FLOAT, D);
    /* strălucirea: silueta cuvântului, neclară de două ori */
    const q = 5, gw = Math.ceil((dr - st) / q) + 88, gh = Math.ceil((sus - jos) / q) + 72, S = new Float32Array(gw * gh); for (const a of L) for (let y = 0; y < a.h; y++) for (let z = 0; z < a.w; z++) if (D[y * W + a.X + z] > 0) S[((((sus - a.u + y) / q) | 0) + 36) * gw + (((a.x + z - st) / q) | 0) + 44] += 1 / q / q;
    const n1 = neclar(S, gw, gh, 3), n2 = neclar(S, gw, gh, 10), G = new Uint8Array(gw * gh * 4); for (let i = 0; i < gw * gh; i++) { G[i * 4] = Math.min(255, n1[i] * 255); G[i * 4 + 1] = Math.min(255, n2[i] * 330); }
    gl.deleteTexture(tH); tH = tex(2, gl.RGBA, gw, gh, gl.RGBA, gl.UNSIGNED_BYTE, G);
    C = { t, lat: (dr - st) / U, inalt: (sus - jos) / U, halo: [gw * q / U / 2, gh * q / U / 2], L: L.map(a => ({ x: (a.x + a.w / 2 - mx) / U, y: (a.u - a.h / 2 - my) / U, h: [a.w / U / 2, a.h / U / 2], c: [a.X / W, a.h / H, a.w / W, -a.h / H] })) }; };
  await scrie(cuvant());

  /* ── confetti ── */
  const N = calm ? 0 : mic ? 560 : 1250, SER = mic ? 14 : 30, ST = 18, SEG = 6, LSEG = 46, ZT = -7.6;   // ZT = unde stă textul în adâncime
  const CUL = [[1, .62, .16, 1], [1, .62, .16, 1], [.86, .90, .96, 1], [.05, .50, 1, 1], [.02, .72, .95, 1], [.92, .94, .98, 0], [.92, .94, .98, 0], [.03, .16, .62, 0], [1, .52, .05, 0], [.04, .55, .86, 0]];
  let bu = [], date = null, vao = null, vbo = null, tc = 0;
  if (N) {
    date = new Float32Array((N + SER) * ST); vbo = gl.createBuffer(); const fas = n => { const a = []; for (let i = 0; i <= n; i++) a.push(i / n * 2 - 1, -1, i / n * 2 - 1, 1); return a; }, m = gl.createBuffer(); vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, m); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...fas(SEG), ...fas(LSEG)]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, date.byteLength, gl.DYNAMIC_DRAW); for (let i = 1; i < 7; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
  }
  const leaga = o => { gl.bindBuffer(gl.ARRAY_BUFFER, vbo); let p = o * ST * 4; [3, 3, 3, 2, 3, 4].forEach((n, i) => { gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, ST * 4, p); p += n * 4; }); };
  const nrm = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  /* patru tunuri: două lângă poartă, două mai aproape, la marginile ecranului; câteva bucăți cad de sus */
  const arunca = v => { tc = 0; bu = []; const st = (0 - v.cx) / v.s, dr = (v.W - v.cx) / v.s, m = (z, u) => u * (OCHI - z) / F;
    for (let i = 0; i < N + SER; i++) { const ser = i >= N, f = Math.random(), jos = f < .56 || ser, prop = f < .26, lat = Math.random() < .5 ? -1 : 1, z = jos ? prop ? -13.6 + intre(-1, 1) : intre(-6.6, -3.4) : -1.5 - 11 * Math.random() ** 1.5, cul = CUL[Math.random() * CUL.length | 0], fol = cul[3] * (Math.random() < .85 ? 1 : 0);
      const marg = lat < 0 ? Math.max(m(z, st), m(z, dr) - (prop ? 9.5 : 5.4)) : m(z, dr), p = jos ? [prop ? .95 + lat * 4.1 : marg + lat * .15, prop ? .25 : .05, z] : [intre(m(z, mix(st, dr, .34)), m(z, dr)), INALT + m(z, v.cy / v.s - ORIZONT) + intre(.1, .5), z], sus = prop ? intre(9, 18) : intre(5, 13), a = nrm([intre(-1, 1), intre(-1, 1), intre(-1, 1)]), b = nrm(cr(a, [intre(-1, 1), intre(-1, 1), intre(-1, 1)]));
      bu.push({ p, v: jos ? [-lat * intre(.2, prop ? 7 : 5), sus, intre(-1.6, 1.8)] : [intre(-.4, .4), -1, 0], a, b, s: ser ? [intre(.34, .60), intre(.014, .021)] : Math.random() < .2 ? [.030, .030] : [intre(.034, .056), intre(.017, .026)], c: cul, m: [ser ? intre(9, 15) : intre(.15, 1.15) * (Math.random() < .5 ? -1 : 1), fol, 0, Math.random() * 6], ax: Math.random() < .7 ? 0 : 1, w: intre(5, 15) * (Math.random() < .5 ? -1 : 1), wy: intre(-2.5, 2.5), jet: jos ? intre(.35, .95) : 0, dt: jos ? intre(0, .16) + (prop ? 0 : .1) : .25 + 2.9 * Math.random(), stins: intre(7.6, 9.8), ser, jos: false }); } };
  /* rulează de peste o mie de ori pe cadru: numai numere simple, fără liste noi, ca memoria să nu trebuiască golită în mijlocul mișcării */
  const pasC = dt => { tc += dt; const n = Math.max(1, Math.ceil(dt / .021)), h = dt / n, s7 = tc * .7, s9 = tc * .9; let viu = 0;
    for (const b of bu) { const t = tc - b.dt; if (t <= 0) { b.m[2] = 0; viu++; continue; } b.m[2] = Math.min(1, t * 14) * (1 - ss(b.stins - .9, b.stins, tc)); if (b.m[2] <= 0) { b.gata = true; continue; } viu++; if (b.jos) continue;
      const P = b.p, V = b.v, A = b.a, B = b.b, k = b.jet ? mix(.045, 1, ss(.04, b.jet, t)) : 1, Kn = (b.ser ? 6 : 10.5) * k, Kt = (b.ser ? 3.4 : 1.9) * k, cy = Math.cos(b.wy * h), sy = Math.sin(b.wy * h); let ax = A[0], ay = A[1], az = A[2], bx = B[0], by = B[1], bz = B[2], q;
      for (let i = 0; i < n; i++) { const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, ux = .28 * Math.sin(s7 + P[2] * .5), uz = .12 * Math.cos(s9 + P[0]), rx = V[0] - ux, ry = V[1], rz = V[2] - uz, vn = rx * nx + ry * ny + rz * nz, l = Math.sqrt(rx * rx + ry * ry + rz * rz), fn = vn / (1 + Kn * Math.abs(vn) * h), ft = 1 / (1 + Kt * l * h), d = fn - vn * ft;   // aerul frânează mult pe lat și puțin pe muchie
        V[0] = rx * ft + nx * d + ux; V[1] = ry * ft + ny * d - 9.81 * h; V[2] = rz * ft + nz * d + uz;
        const w = b.w * (.55 + .3 * Math.min(3, l)) * (b.ser ? .22 : 1) * h, c = Math.cos(w), s = Math.sin(w); if (b.ax) { ax = ax * c - nx * s; ay = ay * c - ny * s; az = az * c - nz * s; } else { bx = bx * c + nx * s; by = by * c + ny * s; bz = bz * c + nz * s; }
        q = ax * cy + az * sy; az = az * cy - ax * sy; ax = q; q = bx * cy + bz * sy; bz = bz * cy - bx * sy; bx = q;
        P[0] += V[0] * h; P[1] += V[1] * h; P[2] += V[2] * h; if (P[1] < .02 && V[1] < 0) { b.jos = true; break; } }
      if (b.jos) { P[1] = b.ser ? .03 : .014 + Math.random() * .012; const y = Math.random() * 6.3, i2 = intre(-.28, .28); b.a = nrm([Math.cos(y), intre(-.28, .28), Math.sin(y)]); b.b = nrm(cr(b.a, nrm([i2, 1, i2 * .5]))); continue; }
      q = 1 / Math.sqrt(ax * ax + ay * ay + az * az); A[0] = ax *= q; A[1] = ay *= q; A[2] = az *= q; q = ax * bx + ay * by + az * bz; bx -= ax * q; by -= ay * q; bz -= az * q; q = 1 / Math.sqrt(bx * bx + by * by + bz * bz); B[0] = bx * q; B[1] = by * q; B[2] = bz * q; }
    if (!viu) bu = []; else if (tc > 7) bu = bu.filter(b => !b.gata); };

  /* ── desfășurarea ── */
  let tt = -1, fest = false, arunc = false, unde = ''; const st = { goluri: 0 };
  const arata = () => { cv.style.visibility = tt >= 0 || bu.length || arunc ? 'visible' : 'hidden'; };
  const Rm = (y, p, r) => { const a = Math.cos(y), b = Math.sin(y), c = Math.cos(p), d = Math.sin(p), e = Math.cos(r), f = Math.sin(r); return [a * e + b * d * f, c * f, -b * e + a * d * f, -a * f + b * d * e, c * e, b * f + a * d * e, b * c, -d, a * c]; };   // pe coloane: întâi rotirea în plan, apoi aplecarea, apoi întoarcerea
  const inm = (A, B) => { const o = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push(A[r] * B[c * 3] + A[3 + r] * B[c * 3 + 1] + A[6 + r] * B[c * 3 + 2]); return o; }, ap = (R, v) => [0, 1, 2].map(i => R[i] * v[0] + R[3 + i] * v[1] + R[6 + i] * v[2]);
  const pas = dt => { if (tt >= 0) { tt += dt; if (tt > (fest ? 3.05 : 2.5)) tt = -1; } if (bu.length) pasC(dt); arata(); };
  const deseneaza = v => {
    if (arunc && N) { arunc = false; arunca(v); } if (tt < 0 && !bu.length) return;
    const d = Math.min(devicePixelRatio || 1, mic ? 2 : 1.5), L = tt >= 0 && asezare(v), tot = bu.length > 0 || !L, xs = tot ? 0 : v.text ? Math.floor(v.W * .26) : 0, ys = tot ? 0 : Math.floor(Math.max(0, L.Yc - 2.8 * L.un)), wi = v.W - xs, he = tot ? v.H : Math.ceil(Math.min(v.H, L.Yc + C.halo[1] * L.un * 1.1)) - ys;   // fără confetti, pânza acoperă doar locul textului
    const X = Math.round(wi * d), Y = Math.round(he * d); if (cv.width !== X || cv.height !== Y) { cv.width = X; cv.height = Y; } const asa = `left:${xs}px;top:${ys}px;width:${wi}px;height:${he}px;`; if (asa !== unde) { unde = asa; cv.style.cssText = asa; arata(); }
    gl.viewport(-Math.round(xs * d), -Math.round((v.H - ys - he) * d), Math.round(v.W * d), Math.round(v.H * d)); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const com = u => { gl.uniform4f(u.uV, v.W, v.H, v.cx, v.cy); gl.uniform4f(u.uS, v.s, 0, 0, 0); gl.uniform2f(u.uE, v.ex, v.ey); };
    let mij = 0; if (bu.length) { bu.sort((a, b) => a.p[2] - b.p[2] || 0); const sc = bu.filter(b => !b.ser), se = bu.filter(b => b.ser), pune = (b, i) => { let o = i * ST; for (const L of [b.p, b.a, b.b]) { date[o++] = L[0]; date[o++] = L[1]; date[o++] = L[2]; } date[o++] = b.s[0]; date[o++] = b.s[1]; date[o++] = b.c[0]; date[o++] = b.c[1]; date[o++] = b.c[2]; date[o++] = b.m[0]; date[o++] = b.m[1]; date[o++] = b.m[2]; date[o] = b.m[3]; };
      sc.forEach(pune); se.forEach((b, i) => pune(b, sc.length + i)); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, date, 0, bu.length * ST); mij = sc.findIndex(b => b.p[2] > ZT); if (mij < 0) mij = sc.length;
      const w0 = OCHI - v.B[2], k0 = OCHI / w0, bx = v.cx + v.s * (v.ex + (v.B[0] - v.ex) * k0) * 1630.435, by = v.cy - v.s * ((v.ey + (v.B[1] - INALT - v.ey) * k0) * 1630.435 + ORIZONT);
      gl.useProgram(pC); com(uC); gl.uniform1i(uC.tE, 0); gl.uniform1f(uC.uRot, 0); gl.uniform1f(uC.uFoc, v.foc); gl.uniform1f(uC.uText, v.text * d); gl.uniform1f(uC.uLow, v.low * d); gl.uniform4f(uC.uB, bx * d, (v.H - by) * d, v.B[2], .1095 * F / w0 * v.s * d);
      const trage = (de, n) => { if (n > 0) { leaga(de); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, n); } }, serp = () => { if (se.length) { leaga(sc.length); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, (SEG + 1) * 2, (LSEG + 1) * 2, se.length); } };
      gl.bindVertexArray(vao); gl.uniform1f(uC.uUmbra, 1); trage(0, sc.length); gl.uniform1f(uC.uUmbra, 0); trage(0, mij); st.dupa = () => { gl.useProgram(pC); gl.bindVertexArray(vao); trage(mij, sc.length - mij); serp(); }; }
    if (L) litere(v, d, com, L); if (bu.length) st.dupa(); };
  /* locul și mărimea cuvântului: pe ecran lat deasupra porții, pe telefon sub butoane */
  const asezare = v => { const pm = F * v.s / (OCHI - ZT), st_ = v.text ? v.text + 14 : 14, lib = v.W - st_ - 14, lt = Math.min(lib * (v.text ? .90 : .84), v.text ? 760 : 520), hm = v.text ? v.H * .235 : v.low * .25, un = Math.min(lt / C.lat, hm / C.inalt);
    return { pm, un, Xc: v.text ? clamp(v.cx, st_ + un * C.lat / 2 + 8, v.W - 22 - un * C.lat / 2) : v.W / 2, Yc: v.text ? Math.max(un * .5 * C.inalt + 26, v.H * .225) : v.H - v.low + Math.max(un * .62, v.low * .16) }; };
  const litere = (v, d, com, { pm, un, Xc, Yc }) => {
    const t = tt, wz = OCHI - ZT, k = un / pm;
    const P0 = [(Xc - v.cx) / pm, ((v.cy - Yc) / v.s - ORIZONT) * wz / F + INALT, ZT], tf = fest ? 2.6 : 2.05, cal = calm ? 1 : 0, bal = calm ? -.16 : mix(-.34, .20, ss(0, tf + .3, t)) + v.mx * .10, G = Rm(bal, calm ? 0 : .05 * Math.sin(t * 2.1) - v.my * .05, 0), n = C.L.length;
    const ap0 = calm ? 1 : ss(.10, .5, t) * (1 - ss(tf, tf + .35, t)), lov = calm ? 0 : Math.exp(-Math.max(0, t - .26) * 5) * ss(.12, .28, t);
    gl.bindVertexArray(gol); gl.useProgram(pH); com(uH); gl.uniform1i(uH.tH, 2); gl.uniformMatrix3fv(uH.uR, false, G); gl.uniform3f(uH.uP, P0[0], P0[1], P0[2] - .3 * k); gl.uniform2f(uH.uH, C.halo[0] * k, C.halo[1] * k); gl.uniform4f(uH.uA, (.42 + .5 * lov) * ap0, (.34 + .55 * lov) * ap0, .34 * lov, .42 * ap0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.useProgram(pL); com(uL); gl.uniform1i(uL.tE, 0); gl.uniform1i(uL.tS, 1); gl.uniform1f(uL.uPx, 1 / (F * v.s * d)); gl.uniform1i(uL.uN, d >= 1.5 || v.q < .95 || bu.length ? 2 : 4); gl.uniform1f(uL.uRot, calm ? 0 : .035 * Math.sin(t * 1.3) - .22 * Math.exp(-t * 2.6)); gl.uniform1f(uL.uLum, 1 + .5 * lov); gl.uniform3f(uL.uSp, .10, .62, 1.25); gl.enable(gl.CULL_FACE);
    const aprins = a => a < .30 ? .04 : a < .345 ? .9 : a < .39 ? .15 : a < .43 ? 1.1 : 1 + .9 * Math.exp(-(a - .43) * 6);   // se aprinde ca un panou: clipește de două ori, apoi rămâne
    const ord = C.L.map((l, i) => i).sort((a, b) => Math.sign(bal) * (C.L[a].x - C.L[b].x));
    for (const i of ord) { const l = C.L[i], g = n > 1 ? i / (n - 1) : 0, a = t - .02 - i * .28 / Math.max(3, n), z = t - tf - i * .16 / Math.max(3, n); if (a <= 0 && !cal) continue;
      /* vine din față, răsucită, și se oprește cu un mic recul; pleacă întorcându-se pe muchie */
      const e = calm ? 0 : Math.exp(-a * 9.5) * Math.cos(a * 13), pl = calm ? 0 : z > 0 ? (z / .42) ** 2 : 0, al = calm ? 1 : ss(0, .10, a) * (1 - ss(.45, 1, pl)); if (al <= 0) continue;
      const R = inm(G, Rm(-1.25 * e * (i % 2 ? -1 : 1) + pl * 1.5, 1.5 * e - pl * .3, .5 * e * (g - .5))), o = ap(G, [l.x * k * (1 + .5 * Math.max(0, e)), (l.y + .06 * Math.sin(t * 2 + i * .9) * (calm ? 0 : .35)) * k, 0]);
      gl.uniformMatrix3fv(uL.uR, false, R); gl.uniform3f(uL.uP, P0[0] + o[0], P0[1] + o[1] + e * .5 + pl * .5, P0[2] + o[2] + e * 3.6 - pl * 2.2); gl.uniform1f(uL.uK, k); gl.uniform3f(uL.uH, l.h[0], l.h[1], .19); gl.uniform4f(uL.uC, l.c[0], l.c[1], l.c[2], l.c[3]); gl.uniform1f(uL.uA, al); gl.uniform1f(uL.uLed, calm ? 1 : aprins(a)); gl.drawArrays(gl.TRIANGLES, 0, 36); }
    gl.disable(gl.CULL_FACE); };

  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); st.pierdut = true; tt = -1; bu = []; arunc = false; arata(); }); arata(); dupa.after(cv);
  return { pas, deseneaza, st, get activ() { return tt >= 0 || arunc || bu.length > 0; }, get confetti() { return arunc || bu.length > 0; }, get bun() { return !st.pierdut; },
    /* prima desenare pregătește placa video; se face din timp, ca să nu se oprească imaginea la primul gol */
    incalzeste: v => { tt = .6; if (N) { arunca(v); pasC(.3); } deseneaza(v); gl.clear(gl.COLOR_BUFFER_BIT); tt = -1; bu = []; arata(); },
    gol: cu => { const t = cuvant(); if (C.t !== t.trim().toUpperCase()) scrie(t); tt = 0; fest = !!cu; if (cu && N) { arunc = true; } arata(); }, distruge: () => { const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); cv.remove(); } };
}
