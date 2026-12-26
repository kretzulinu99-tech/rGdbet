/* obiecte.js — obiectele 3D din pagini, în timp real (WebGL2, fără biblioteci): telefoanele, laptopul, coloanele de scor,
   terenul simulatorului și cardul Premium.
   Un singur context grafic desenează toate scenele; fiecare <canvas> din [data-scena] primește copia lui.
   Se desenează doar ce este pe ecran și doar când se mișcă ceva. Dacă WebGL2 lipsește, rămâne varianta simplă din HTML. */
(() => {
'use strict';
const boxes = [...document.querySelectorAll('[data-scena]')]; if (!boxes.length) return;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, SRC = document.currentScript ? document.currentScript.src : '';
const DIR = SRC.replace(/[^/]*$/, '') || 'assets/', VER = (SRC.match(/\?v=[\w-]+/) || [''])[0];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), PI = Math.PI;

/* ───────── matrice (pe coloane) și vectori ───────── */
const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const all = (...m) => m.reduce(mul), T = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], S3 = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
const RX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
const RY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
const RZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const look = (e, t) => { const z = unit(sub(e, t)), x = unit(cross([0, 1, 0], z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; };
const persp = (fov, as, n, f) => { const k = 1 / Math.tan(fov / 2); return [k / as, 0, 0, 0, 0, k, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
const ortho = (r, n, f) => [1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1];

/* ───────── forme: v = poziție, normală, u, v, partea (0 cant, 1 față, 2 spate) ───────── */
const shape = () => ({ v: [], i: [] });
const join = (o, g, m, part) => { const n = o.v.length / 9; for (let k = 0; k < g.v.length; k += 9) { const [x, y, z, a, b, c, u, w, p] = g.v.slice(k, k + 9);
  o.v.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], m[0] * a + m[4] * b + m[8] * c, m[1] * a + m[5] * b + m[9] * c, m[2] * a + m[6] * b + m[10] * c, u, w, part === undefined ? p : part); } g.i.forEach(k => o.i.push(k + n)); return o; };
/* placă cu colțuri rotunjite (raza r) și muchii teșite rotund (raza b), grosimea pe z */
const slab = (w, h, d, r, b, n = 6, m = 3) => { const o = shape(), pts = [], prof = [], put = (x, y, z, a, c, e, p) => o.v.push(x, y, z, a, c, e, x / w + .5, y / h + .5, p);
  for (let q = 0; q < 4; q++) for (let k = 0; k <= n; k++) { const a = (q + k / n) * PI / 2, c = Math.cos(a), s = Math.sin(a); pts.push([(q === 0 || q === 3 ? 1 : -1) * (w / 2 - r) + c * r, (q < 2 ? 1 : -1) * (h / 2 - r) + s * r, c, s]); }
  for (let j = 0; j <= m; j++) { const f = j / m * PI / 2; prof.push([b * (1 - Math.sin(f)), d / 2 - b * (1 - Math.cos(f)), Math.sin(f), Math.cos(f)]); }
  for (let j = m; j >= 0; j--) { const f = j / m * PI / 2; prof.push([b * (1 - Math.sin(f)), -d / 2 + b * (1 - Math.cos(f)), Math.sin(f), -Math.cos(f)]); }
  const N = pts.length; prof.forEach(([c, z, s, e]) => pts.forEach(([x, y, a, l]) => put(x - a * c, y - l * c, z, a * s, l * s, e, 0)));
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, c = j * N + (i + 1) % N; o.i.push(a, a + N, c, c, a + N, c + N); }
  [[prof[0], 1], [prof[prof.length - 1], 2]].forEach(([[c, z], p]) => { const k = o.v.length / 9, s = p === 1 ? 1 : -1; put(0, 0, z, 0, 0, s, p); pts.forEach(([x, y, a, l]) => put(x - a * c, y - l * c, z, 0, 0, s, p)); for (let i = 0; i < N; i++) { const a = k + 1 + i, e = k + 1 + (i + 1) % N; p === 1 ? o.i.push(k, a, e) : o.i.push(k, e, a); } });
  return o; };
/* corp de rotație în jurul axei y; profil [rază, înălțime] de jos în sus */
const turned = (prof, n = 24) => { const o = shape(); prof.forEach(([r, y], j) => { const a = prof[Math.max(0, j - 1)], b = prof[Math.min(prof.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nr = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; for (let i = 0; i <= n; i++) { const t = i / n * 2 * PI, c = Math.cos(t), s = Math.sin(t); o.v.push(r * c, y, r * s, nr * c, ny, nr * s, i / n, j / (prof.length - 1), 0); } });
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; o.i.push(a, b, a + 1, a + 1, b, b + 1); } return o; };
const arc = (r, cy, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = mix(a, b, i / n); return [Math.max(0, Math.cos(t) * r), cy + Math.sin(t) * r]; });

/* ───────── culori și lumini ───────── */
const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\nfloat ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}\n';
const VERT = HEAD + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aU;layout(location=3)in vec4 aI;layout(location=4)in vec4 aC;
uniform mat4 uV,uM;uniform vec4 uFl;uniform float uMir;out vec3 P,Q;centroid out vec3 N;out vec2 U;flat out float K;flat out vec4 C;
void main(){vec3 p=aP;if(aP.y>.2)p.y+=aI.w;Q=p;C=aC;U=aU.xy;K=aU.z;N=mat3(uM)*aN;P=(uM*vec4(p+aI.xyz,1.)).xyz;
 if(uFl.w>0.)P-=uFl.xyz*((P.y-uFl.w)/uFl.y);gl_Position=uV*vec4(P.x,P.y*uMir,P.z,1.);}`;
const COM = HEAD + `in vec3 P,Q;centroid in vec3 N;in vec2 U;flat in float K;flat in vec4 C;out vec4 o;
uniform vec3 uE,uKd,uKc;uniform mat4 uS,uM;uniform float uT,uMir,uFd,uSf,uPe;uniform vec2 uRes;uniform sampler2D tS;uniform sampler2DShadow tC;
const float PI=3.14159265;const vec2 D[12]=vec2[12](vec2(-.326,-.406),vec2(-.840,-.074),vec2(-.696,.457),vec2(-.203,.621),vec2(.962,-.195),vec2(.473,-.480),vec2(.519,.767),vec2(.185,-.893),vec2(.507,.064),vec2(.896,.412),vec2(-.322,-.933),vec2(-.792,-.598));
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
vec3 ton(vec3 x){x=max(x,0.)*.62;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(.4545));}
float sd(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
/* panou luminos dreptunghiular văzut în direcția r; w = cât de neclară e reflexia */
float pan(vec3 r,vec3 c,vec2 h,float ra,float w){float z=dot(r,c);if(z<.06)return 0.;vec3 u=normalize(cross(vec3(0,1,0),c)),t=cross(c,u);vec2 q=vec2(dot(r,u),dot(r,t))/z;float k=w*(1.+.5*dot(q,q))+.004;
 return smoothstep(k,-k,sd(q,h,ra))*ss(.06,.42,z)*min(1.,h.x*2./(w+h.x))*min(1.,h.y*2./(w+h.y));}
float noct(vec3 r,float w){float s=0.;for(int i=0;i<2;i++){vec3 c=normalize(vec3(i==0?-.60:.66,.40,-.75));float z=dot(r,c);if(z<.1)continue;vec3 u=normalize(cross(vec3(0,1,0),c)),t=cross(c,u);vec2 q=vec2(dot(r,u),dot(r,t))/z;
 q.x-=clamp(floor(q.x/.16+.5),-3.,3.)*.16;float k=w*.8+.008;s+=smoothstep(k,-k,length(q)-.055)*min(1.,.11/(w+.055));}return s;}
vec3 env(vec3 r,float a){float w=.012+a*.72;vec3 c=mix(vec3(.006,.009,.016),vec3(.020,.036,.078),smoothstep(-.25-w,.3+w,r.y));
 float h=r.y/(.13+w*.8);c+=vec3(.05,.12,.28)*exp(-h*h)*.55;
 c+=vec3(1.,1.02,1.07)*5.2*pan(r,vec3(0,.9285,.3714),vec2(.95,.32),.08,w);
 c+=vec3(.52,.84,1.)*6.*pan(r,vec3(-.9487,.2108,.2354),vec2(.15,.80),.10,w);
 c+=vec3(1.,.79,.48)*5.*pan(r,vec3(.9654,.1631,.2035),vec2(.11,.75),.08,w);
 c+=vec3(.75,.88,1.)*.9*pan(r,vec3(-.3903,.5204,.7596),vec2(.42,.26),.05,w);
 return c+vec3(.95,.98,1.)*9.*noct(r,w);}
/* lumină directă + mediul din jur, după modelul GGX */
vec3 lit(vec3 al,float ro,float me,vec3 n,vec3 v,float ao,float sh){vec3 dx=dFdx(n),dy=dFdy(n);ro=sqrt(sqrt(min(1.,ro*ro*ro*ro+min(.75*(dot(dx,dx)+dot(dy,dy)),.30))));vec3 F0=mix(vec3(.04),al,me),d=al*(1.-me);float nv=max(dot(n,v),.03),pf=pow(1.-nv,5.);
 vec3 F=F0+(max(vec3(1.-ro),F0)-F0)*pf,c=d*mix(vec3(.020,.032,.050),vec3(.105,.150,.260),n.y*.5+.5)*ao+env(reflect(-v,n),ro)*F*mix(ao,1.,.25);
 vec3 h=normalize(uKd+v);float nl=max(dot(n,uKd),0.),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.),a=max(ro*ro,.05),a2=a*a,q=nh*nh*(a2-1.)+1.;
 return c+sh*uKc*nl*(d/PI+a2/(PI*q*q)*.25/max(.06,mix(2.*nl*nv,nl+nv,a)*.5)*(F0+(1.-F0)*pow(1.-vh,5.)));}
/* sticlă cu strat antireflex: aproape clară din față, oglindă pe muchii */
vec3 sticla(vec3 n,vec3 v,float m){return env(reflect(-v,n),.05)*(.011+.05*m+.95*pow(1.-max(dot(n,v),0.),5.));}
float umbra(vec3 p){if(uMir<0.)return 1.;vec3 q=(uS*vec4(p,1.)).xyz*.5+.5;if(q.x<.01||q.x>.99||q.y<.01||q.y>.99||q.z>.999)return 1.;
 float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));
 float b=0.,k=0.;for(int i=0;i<6;i++){float z=texture(tS,q.xy+m*D[i*2]*uSf).r;if(z<q.z-.003){b+=z;k+=1.;}}if(k<.5)return 1.;
 float r=clamp((q.z-b/k)*uPe,.0010,uSf),s=0.;for(int i=0;i<12;i++)s+=texture(tC,vec3(q.xy+m*D[i]*r,q.z-.0018));return s/12.;}
void gata(vec3 c,float a){if(uMir<0.)a*=exp(-max(P.y,0.)*uFd);o=vec4(c*a,a);}
`;
const FRAG = {
umbra: HEAD + 'out vec4 o;uniform float uA;void main(){o=vec4(0,0,0,uA);}',
/* pardoseală lustruită: baltă de lumină, umbre și reflexia obiectelor */
podea: COM + `uniform sampler2D tR;uniform vec4 uPl;uniform vec3 uFc;uniform float uRf;
void main(){vec3 v=normalize(uE-P);vec2 q=(P.xz-uPl.xy)/uPl.zw,e=gl_FragCoord.xy/uRes;float r=length(q),a=ss(1.,.2,r)*smoothstep(0.,.16,e.y)*smoothstep(0.,.10,e.x)*smoothstep(0.,.10,1.-e.x);if(a<=0.)discard;
 float g=vn(P.xz*2.1)*.6+vn(P.xz*9.)*.4,sh=umbra(P);vec2 s=e+(g-.5)*vec2(.006,.003);vec4 m=vec4(0);for(int i=0;i<8;i++)m+=textureLod(tR,s+D[i]*vec2(.007,.013),2.);m/=8.;
 vec3 c=uFc*(.22+1.5*exp(-r*r*2.6)*(.10+.90*sh))*(.92+.16*g)*(1.-.55*m.a);float F=uRf*(.55+.45*g)+.55*pow(1.-max(v.y,0.),4.);vec3 k=ton(c);k=k*(1.-m.a*F*.5)+m.rgb*F;o=vec4(k*a,a);}`,
/* piesă simplă: plastic sau metal */
piesa: COM + 'uniform vec3 uAl,uEm;uniform float uRo,uMe;void main(){gata(ton(lit(uAl,uRo,uMe,normalize(N),normalize(uE-P),1.,1.)+uEm),1.);}',
/* telefon: ramă de titan, sticlă cu margine rotunjită, ecran aprins, cameră în ecran */
telefon: COM + `uniform sampler2D tI;uniform vec4 uA;uniform vec3 uH;uniform float uOn;
void main(){vec3 n=normalize(N),v=normalize(uE-P);
 if(K<.5){bool lat=abs(Q.x)>uH.x-.35;float s=lat?Q.y:Q.x,b=ss(.05,.03,abs(abs(s)-(lat?uH.y-1.6:uH.x-1.5))),g=vn(vec2(s*46.,Q.z*150.))-.5;gata(ton(lit(mix(vec3(.46,.485,.53),vec3(.13,.14,.17),b),mix(.26+g*.16,.5,b),1.-b,n,v,1.,1.)),1.);return;}
 if(K>1.5){gata(ton(lit(vec3(.016,.030,.070),.32,0.,n,v,1.,1.)),1.);return;}
 float e=sd(Q.xy,uH.xy,uH.z);vec2 g=normalize(vec2(sd(Q.xy+vec2(.01,0),uH.xy,uH.z)-e,sd(Q.xy+vec2(0,.01),uH.xy,uH.z)-e)+1e-5);n=normalize(n+mat3(uM)*vec3(g,0)*smoothstep(-.20,0.,e)*.75);
 float s=sd(Q.xy,uA.xy,uA.z),w=fwidth(s)*.7+.001,on=smoothstep(w,-w,s);vec3 t=texture(tI,Q.xy/uA.xy*.5+.5).rgb*on*uOn;
 vec2 c=Q.xy-vec2(0,uA.w);float r=length(c),ho=smoothstep(.17+w,.17-w,r);t*=1.-ho;
 vec3 k=ton(sticla(n,v,smoothstep(-.20,0.,e))+ho*(vec3(.010,.018,.05)*ss(.12,.05,r)+vec3(.10,.16,.30)*ss(.035,.0,length(c-vec2(-.04,.045)))));gata(1.-(1.-k)*(1.-t),1.);}`,
/* laptop: capac cu ecran, punte cu tastatură */
laptop: COM + `uniform sampler2D tI,tL;uniform vec4 uA,uKb;uniform vec3 uH;uniform float uOn,uTip;
void main(){vec3 n=normalize(N),v=normalize(uE-P),al=vec3(.30,.32,.36);float gr=K<.5?0.:hs(floor(Q.xy*70.))-.5;
 if(uTip<.5){ /* capacul */
  if(K>.5&&K<1.5){float s=sd(Q.xy-vec2(0,uA.w),uA.xy,uA.z),w=fwidth(s)*.7+.001;vec3 t=texture(tI,(Q.xy-vec2(0,uA.w))/uA.xy*.5+.5).rgb*smoothstep(w,-w,s)*uOn;float r=length(Q.xy-vec2(0,uH.y-.36));
   vec3 k=ton(sticla(n,v,0.)+vec3(.0012)+vec3(.02,.03,.07)*ss(.12,.05,r));gata(1.-(1.-k)*(1.-t),1.);return;}
  float lg=K>1.5?texture(tL,vec2(.5-Q.x*.055,.5+Q.y*.11)).a:0.;gata(ton(lit(mix(al,vec3(1.,.70,.20),lg),mix(.40+gr*.10,.16,lg),1.,n,v,1.,1.)),1.);return;}
 float sh=umbra(P+n*.05);vec3 d=P-vec3(0,1.2,-10.),lu=uOn*vec3(.10,.24,.44)*ss(26.,2.,length(d))*max(0.,dot(n,normalize(vec3(0,.75,-1.))));
 if(uTip>1.5){ /* tastele */
  vec2 k=(Q.xy-uKb.xy)/uKb.zw+.5;float le=K>.5&&K<1.5?texture(tL,k).a:0.;vec3 c=lit(vec3(.012,.013,.016),.48+gr*.1,0.,n,v,1.,sh)+vec3(.030)*lu*6.;gata(ton(c+le*vec3(.45,.62,.80)*(.35+uOn)),1.);return;}
 float w=fwidth(Q.x)+.004,well=smoothstep(w,-w,sd(Q.xy-uKb.xy,uKb.zw*.5+.16,.35)),tp=sd(Q.xy-vec2(0,-5.9),vec2(5.6,3.55),.45),pad=smoothstep(w,-w,tp),ln=smoothstep(w*1.4,0.,abs(tp));
 vec2 h=vec2(abs(Q.x)-14.95,Q.y-uKb.y);float gz=ss(.02,-.02,sd(h,vec2(.55,uKb.w*.5),.1));vec2 f=fract(Q.xy/.24)-.5;float hole=gz*mix(ss(.30,.22,length(f)),.20,clamp(w*7.-.3,0.,1.));
 al=mix(al,vec3(.02),max(well*.92,hole*.9));float ro=mix(.42+gr*.10,.30,pad);vec3 c=lit(al,ro,1.-well,n,v,1.-.5*well,mix(sh,1.,.12))+al*lu*2.4;c*=1.-.45*ln;gata(ton(c),1.);}`,
/* coloanele de scor: sticlă acrilică, cu procentul scris pe capăt */
coloana: COM + `uniform sampler2D tI;uniform float uHi;
void main(){vec3 n=normalize(N),v=normalize(uE-P);float hi=step(abs(uHi-C.a),.5),b=smoothstep(0.,1.6,Q.y),sh=umbra(P+n*.06);vec3 al=C.rgb*mix(.30,.92,b);
 float ed=pow(1.-max(dot(n,v),0.),2.);vec3 c=lit(al,.20,0.,n,v,mix(.45,1.,b),mix(.18,1.,sh))+C.rgb*(.05+.16*ed+.10*b+.32*hi);
 if(K>.5&&K<1.5){vec2 g=vec2(mod(C.a,6.),5.-floor(C.a/6.+.01));float t=texture(tI,(g+clamp(U,.02,.98))/6.).r;c=mix(c,vec3(.004,.010,.030),t*.93);}gata(ton(c),1.);}`,
placa: COM + `uniform sampler2D tI;void main(){vec3 n=normalize(N),v=normalize(uE-P);float g=hs(floor(Q.xy*60.))-.5,sh=umbra(P+n*.04);vec4 t=K>.5&&K<1.5?texture(tI,U):vec4(0);
 vec3 c=lit(vec3(.040,.070,.165),.34+g*.06,.55,n,v,1.,sh)+t.rgb*t.a*(.30+.35*sh);gata(ton(c),1.);}`,
/* terenul: iarbă tunsă în dungi, linii vopsite, secțiune de pământ */
gazon: COM + `float ln(float d,float w,float a){return (1.-smoothstep(w-a,w+a,abs(d)))*min(1.,w/a*1.3);}
void main(){vec3 n=normalize(N),v=normalize(uE-P);if(K<.5||K>1.5){float y=.5-Q.z,s=vn(vec2((Q.x+Q.y)*5.,y*9.))*.6+vn(vec2((Q.x-Q.y)*19.,y*31.))*.4;vec3 al=mix(vec3(.10,.062,.034),vec3(.030,.018,.011),s);al=mix(al,vec3(.045,.17,.03),ss(.20,.10,y+s*.10));gata(ton(lit(al,.9,0.,n,v,1.,.8)),1.);return;}
 vec2 q=vec2(Q.x,-Q.y);float a=max(length(fwidth(q))*.7,.012),f=clamp(1.3-a*22.,0.,1.);bool in_=abs(q.x)<10.9&&abs(q.y)<7.2;
 float st=smoothstep(-.06-a,.06+a,sin(q.x*PI/1.5)),g=(vn(q*vec2(38.,24.))-.5)*f+(vn(q*3.1)-.5)*.5;
 vec3 al=mix(vec3(.026,.105,.018),vec3(.048,.160,.027),in_?st:.35)*(1.+.55*g);
 float l=ln(sd(q,vec2(10.5,6.8),0.),.034,a);if(abs(q.x)<10.54&&abs(q.y)<6.84){vec2 m=vec2(abs(q.x),q.y);l=max(l,ln(q.x,.034,a));l=max(l,ln(length(q)-1.83,.034,a));l=max(l,smoothstep(.07+a,.07-a,length(q)));
  l=max(l,ln(sd(m-vec2(10.5,0),vec2(3.3,4.03),0.),.034,a));l=max(l,ln(sd(m-vec2(10.5,0),vec2(1.1,1.83),0.),.034,a));l=max(l,smoothstep(.06+a,.06-a,length(m-vec2(8.3,0))));if(m.x<7.2)l=max(l,ln(length(m-vec2(8.3,0))-1.83,.034,a));l=max(l,ln(length(vec2(10.5,6.8)-abs(q))-.30,.03,a));}
 al=mix(al,vec3(.72,.78,.74),l*(.86+.3*g));n=normalize(n+vec3(g*.25,0.,(vn(q*31.+9.)-.5)*.25*f));
 float sp=exp(-dot(q*vec2(.080,.115),q*vec2(.080,.115)));vec3 c=al*(vec3(.16,.20,.27)+uKc*max(dot(n,uKd),0.)*(.35+.65*sp)*.62)+vec3(.02,.03,.03)*pow(1.-max(dot(n,v),0.),3.);gata(ton(c),1.);}`,
pion: COM + `uniform float uHi;void main(){vec3 n=normalize(N),v=normalize(uE-P);float jos=ss(.135,.115,Q.y),ine=ss(.02,.0,abs(Q.y-.128)-.012);vec3 al=mix(C.rgb,vec3(.03,.045,.09),jos);al=mix(al,vec3(.9,.92,.95),ine);
 vec3 c=lit(al,mix(.22,.35,jos),0.,n,v,mix(.55,1.,smoothstep(0.,.5,Q.y)),1.)+C.rgb*.05+vec3(.05,.10,.02)*max(-n.y,0.)*C.rgb;if(abs(uHi-C.a)<.5)c+=C.rgb*.35;gata(ton(c),1.);}`,
linie: COM + 'uniform vec4 uCo;void main(){float y=abs(U.y-.5)*2.,d=smoothstep(.35,.65,abs(fract(U.x*uCo.a)-.5)*2.);gata(uCo.rgb,(1.-smoothstep(.5,1.,y))*mix(.25,.95,U.x)*(1.-d*.75));}',
plasa: COM + 'uniform float uUm;void main(){vec2 g=abs(fract(U*uKg())-.5);float w=fwidth(U.x*uKg().x)*.8+.05,k=1.-smoothstep(0.,w,.5-max(g.x,g.y));gata(vec3(.92,.96,1.),k*.55*min(1.,.18/w)+.05+uUm*.12);}'.replace(/uKg\(\)/g, 'vec2(26.,9.)'),
/* card: aur periat cu gravură, pe spate oțel negru. Șanțurile sunt orizontale, deci reflexia se întinde pe verticală și rămâne clară pe orizontală;
   lumina se aduce spre neutru înainte de culoarea metalului, altfel panourile albastre din jur fac aurul verzui */
card: COM + `uniform sampler2D tI,tL;
vec3 neu(vec3 e){return mix(vec3(dot(e,vec3(.34,.50,.16))),e,.22);}
vec3 per(vec3 v,vec3 b,vec3 ty,float br,float ro){vec3 s=vec3(0);float W=0.;for(int i=0;i<7;i++){float k=(float(i)-3.+br)*.34,w=exp(-k*k*1.5);vec3 r=reflect(-v,normalize(b+ty*k*.27));
 float q=(fract((atan(r.x,max(r.z,.02))+r.y*.45)/.56+.80)-.5)*.56;   // tuburi de lumină înclinate, din 32 în 32 de grade: pe card cade mereu măcar o parte dintr-unul
 s+=w*neu(env(r,ro)+vec3(1.,.95,.88)*((3.4*exp(-q*q/.0007)+1.15*exp(-q*q/.0042))*ss(.05,.55,r.z)+.30*exp(-q*q/.020)+.07));W+=w;}s/=W;return s*1.30/(1.+s*.50);}
vec3 cald(vec3 c){return c*mix(vec3(1.,.80,.50),vec3(1.),smoothstep(0.,1.1,c.r));}
void main(){vec3 n=normalize(N),v=normalize(uE-P);vec3 aur=vec3(1.,.615,.155);if(K<.5){gata(ton(cald(neu(lit(vec3(1),.14,1.,n,v,1.,1.))*aur)),1.);return;}
 bool f=K<1.5;mat3 m=mat3(uM);vec3 tx=normalize(m*vec3(f?1.:-1.,0,0)),ty=normalize(m*vec3(0,1,0));vec2 u=f?U:vec2(1.-U.x,U.y),e=vec2(1./2048.,1./1292.)*1.4;
 vec3 a=f?texture(tI,u).rgb:texture(tL,u).rgb,x1=f?texture(tI,u+vec2(e.x,0)).rgb:texture(tL,u+vec2(e.x,0)).rgb,x0=f?texture(tI,u-vec2(e.x,0)).rgb:texture(tL,u-vec2(e.x,0)).rgb,y1=f?texture(tI,u+vec2(0,e.y)).rgb:texture(tL,u+vec2(0,e.y)).rgb,y0=f?texture(tI,u-vec2(0,e.y)).rgb:texture(tL,u-vec2(0,e.y)).rgb;
 vec2 g=vec2((x1.r-x0.r)*.8+(x1.g-x0.g)*.30,(y1.r-y0.r)*.8+(y1.g-y0.g)*.30);vec2 z=vec2(u.x*.6,u.y*.31);float br=a.b-.5+.8*((f?texture(tI,z).b:texture(tL,z).b)-.5);vec3 b=normalize(n+tx*g.x+ty*g.y);
 vec3 al=f?mix(aur,vec3(.82,.46,.11),a.g*.5):vec3(.055,.060,.075),F=al+(1.-al)*pow(1.-max(dot(n,v),0.),5.);
 vec3 l=per(v,b,ty,br,(f?.13:.17)+a.g*.05)+neu(lit(vec3(1),.42,1.,b,v,1.,1.))*.26,c=l*F*(1.+br*.30);if(f)c=cald(c);
 vec3 sm=f?lit(vec3(.006,.012,.034),.10,0.,normalize(n+tx*g.x*.4+ty*g.y*.4),v,1.,1.):(l*.75+.30)*aur;c=mix(c,sm,smoothstep(.35,.65,a.r));gata(ton(c),1.);}`
};

/* ───────── partea grafică ───────── */
const host = document.createElement('canvas'); let gl = null, aniso = null, par = null, lost = false, shFB, shT, smR, smC, floorG; const progs = {}, UNIT = { tS: 0, tC: 1, tR: 2, tI: 3, tL: 4 };
const boot = () => {
  if (gl) return true; gl = host.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!gl) return false;
  aniso = gl.getExtension('EXT_texture_filter_anisotropic'); par = gl.getExtension('KHR_parallel_shader_compile');
  shT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shT); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1024, 1024); shFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shFB); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shT, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const smp = (f, c) => { const s = gl.createSampler(); gl.samplerParameteri(s, gl.TEXTURE_MIN_FILTER, f); gl.samplerParameteri(s, gl.TEXTURE_MAG_FILTER, f); gl.samplerParameteri(s, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.samplerParameteri(s, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (c) { gl.samplerParameteri(s, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.samplerParameteri(s, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); } return s; };
  smR = smp(gl.NEAREST); smC = smp(gl.LINEAR, 1);
  host.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; list.forEach(s => s.box.classList.remove('gl')); });
  const q = shape(); q.v.push(-1, 0, -1, 0, 1, 0, 0, 0, 1, 1, 0, -1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, -1, 0, 1, 0, 1, 0, 0, 1, 1); q.i.push(0, 2, 1, 0, 3, 2); floorG = mesh(q);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); return true;
};
const need = n => { if (progs[n]) return progs[n]; const p = gl.createProgram(), s = [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG[n]]].map(([t, c]) => { const x = gl.createShader(t); gl.shaderSource(x, c); gl.compileShader(x); gl.attachShader(p, x); return x; }); gl.linkProgram(p); return progs[n] = { p, s, n, u: null, id: 0 }; };
const built = p => !par || gl.getProgramParameter(p.p, par.COMPLETION_STATUS_KHR);
const finish = p => { if (p.u) return; if (!gl.getProgramParameter(p.p, gl.LINK_STATUS)) throw new Error(p.n + ': ' + (p.s.map(x => gl.getShaderInfoLog(x)).join('') || gl.getProgramInfoLog(p.p))); p.u = {}; for (let i = gl.getProgramParameter(p.p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(p.p, i); p.u[a.name] = [gl.getUniformLocation(p.p, a.name), a.type]; } gl.useProgram(p.p); for (const n in UNIT) if (p.u[n]) gl.uniform1i(p.u[n][0], UNIT[n]); };
const set = (p, o) => { for (const n in o) { const u = p.u[n], v = o[n]; if (!u) continue; if (typeof v === 'number') gl.uniform1f(u[0], v); else if (v.length === 16) gl.uniformMatrix4fv(u[0], false, v); else gl['uniform' + v.length + 'fv'](u[0], v); } };
const mesh = (g, inst) => { const m = { va: gl.createVertexArray(), n: g.i.length, c: 0 }; gl.bindVertexArray(m.va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.v), gl.STATIC_DRAW);
  [[0, 3, 0], [1, 3, 12], [2, 3, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 36, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.i), gl.STATIC_DRAW);
  if (inst) { m.c = inst; m.d = new Float32Array(inst * 8); m.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.bufferData(gl.ARRAY_BUFFER, m.d.byteLength, gl.DYNAMIC_DRAW); [3, 4].forEach((l, i) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(l, 1); }); }
  gl.bindVertexArray(null); return m; };
const feed = m => { gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.d); };
const tex = (src, t) => { const k = t || gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, k); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
  if (!t) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); } return k; };
const paper = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const photo = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('lipsește ' + n)); i.src = DIR + n + VER; });
const FONT = 'Rajdhani,"Arial Narrow",sans-serif';
const crown = (x, cx, cy, s) => { x.beginPath(); [[-11, 8], [-13, -5], [-6, 0], [0, -11], [6, 0], [13, -5], [11, 8]].forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](cx + a * s, cy + b * s)); x.closePath(); x.fill(); x.fillRect(cx - 11 * s, cy + 9.6 * s, 22 * s, 2.6 * s); };

let stamp = 0;
const put = (i, p, U) => { finish(p); gl.useProgram(p.p); if (p.id !== stamp) { p.id = stamp; set(p, U); } set(p, { uM: i.M }); if (i.u) set(p, i.u); for (const n in i.t) if (p.u[n]) { gl.activeTexture(gl.TEXTURE0 + UNIT[n]); gl.bindTexture(gl.TEXTURE_2D, i.t[n]); }
  gl.bindVertexArray(i.m.va); if (i.m.c) gl.drawElementsInstanced(gl.TRIANGLES, i.m.n, gl.UNSIGNED_SHORT, 0, i.n === undefined ? i.m.c : i.n); else gl.drawElements(gl.TRIANGLES, i.m.n, gl.UNSIGNED_SHORT, 0); };
const draw = s => {
  const o = s.o, W = s.cv.width, H = s.cv.height; if (host.width < W || host.height < H) { host.width = Math.max(host.width, W); host.height = Math.max(host.height, H); }
  const c = s.c = o.cam(W / H), V = s.V = mul(persp(c.fov, W / H, c.near || 4, c.far || 160), look(c.eye, c.at)), items = o.list(), k = o.key;
  const sm = k.r ? mul(ortho(k.r, 0, k.r * 4), look(k.at.map((v, i) => v + k.d[i] * k.r * 2), k.at)) : S3(0), base = { uE: c.eye, uKd: k.d, uKc: k.c, uT: s.t, uSf: k.soft || .02, uPe: k.pen || .5, uRes: [W, H], uMir: 1, uFl: [0, 0, 0, 0], uFd: 0, uV: V, uS: sm };
  gl.vertexAttrib4f(3, 0, 0, 0, 0); gl.vertexAttrib4f(4, 1, 1, 1, 0); gl.depthMask(true);
  [[0, null], [1, null]].forEach(([u]) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, null); });
  if (k.r) { stamp++; gl.bindFramebuffer(gl.FRAMEBUFFER, shFB); gl.viewport(0, 0, 1024, 1024); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); items.forEach(i => { if (!i.bl && !i.fara) put(i, need('umbra'), { ...base, uV: sm }); }); gl.disable(gl.POLYGON_OFFSET_FILL); }
  if (o.floor) { const w = Math.max(2, W >> 1), h = Math.max(2, H >> 1); if (!s.rf || s.rf.w !== w || s.rf.h !== h) { if (s.rf) { gl.deleteTexture(s.rf.t); gl.deleteFramebuffer(s.rf.f); gl.deleteRenderbuffer(s.rf.d); } const t = gl.createTexture(), f = gl.createFramebuffer(), d = gl.createRenderbuffer(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 4, gl.RGBA8, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); s.rf = { t, f, d, w, h }; } }
  if (k.r) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shT); gl.bindSampler(0, smR); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shT); } gl.bindSampler(1, smC); if (!k.r) { [0, 1].forEach(u => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, shT); }); }
  if (o.floor) { stamp++; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, s.rf.f); gl.viewport(0, 0, s.rf.w, s.rf.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.frontFace(gl.CW); items.forEach(i => { if (!i.bl) put(i, need(i.p), { ...base, uMir: -1, uFd: o.floor.fade, uE: [c.eye[0], -c.eye[1], c.eye[2]], uRes: [s.rf.w, s.rf.h] }); }); gl.frontFace(gl.CCW); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, s.rf.t); gl.generateMipmap(gl.TEXTURE_2D); }
  stamp++; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  if (o.floor) put({ m: floorG, M: all(T(o.floor.c[0], 0, o.floor.c[1]), S3(o.floor.r[0], 1, o.floor.r[1])), u: { uPl: [...o.floor.c, ...o.floor.r], uFc: o.floor.col, uRf: o.floor.rf } }, need('podea'), base);
  items.forEach(i => { if (!i.bl) put(i, need(i.p), base); }); gl.depthMask(false); items.forEach(i => { if (i.bl) { if (i.scrie) gl.depthMask(true); if (i.dublu) gl.disable(gl.CULL_FACE); put(i, need(i.p), { ...base }); gl.enable(gl.CULL_FACE); gl.depthMask(false); } });
  s.x.clearRect(0, 0, W, H); s.x.drawImage(host, 0, host.height - H, W, H, 0, 0, W, H);
};

/* ───────── scenele ───────── */
const SC = {};
/* bara de stare de deasupra capturii, ca pe un telefon adevărat */
const phoneScreen = i => paper(640, 1443, x => { x.fillStyle = '#040916'; x.fillRect(0, 0, 640, 1443); x.drawImage(i, 0, 58, 640, 1385); const g = x.createLinearGradient(0, 40, 0, 90); g.addColorStop(0, '#040916'); g.addColorStop(1, '#04091600'); x.fillStyle = g; x.fillRect(0, 40, 640, 50);
  x.fillStyle = '#dfe8ff'; x.font = '700 27px Quicksand,system-ui,sans-serif'; x.textBaseline = 'middle'; x.fillText('20:45', 44, 32); [6, 10, 15, 20].forEach((h, k) => x.fillRect(508 + k * 7, 42 - h, 4.500, h)); x.lineWidth = 2.5; x.strokeStyle = '#dfe8ff'; x.beginPath(); x.roundRect(552, 21, 38, 21, 6); x.stroke(); x.fillRect(556, 25, 23, 13); x.fillRect(592.500, 27.500, 3, 8); });
const PH = { w: 7.15, h: 15.57, half: [3.575, 7.785, 1.15], act: [3.36, 7.576, .98, 7.27] };
const phoneShape = () => { const g = slab(PH.w, PH.h, .82, 1.15, .15, 10, 4); join(g, slab(.26, 3.1, .16, .12, .05, 4, 2), all(T(PH.w / 2 + .02, 2.7, 0), RY(PI / 2)), 0); join(g, slab(.26, 1.7, .16, .12, .05, 4, 2), all(T(PH.w / 2 + .02, -.4, 0), RY(PI / 2)), 0); return g; };
const phoneItem = (m, M, t, on = 1) => ({ m, M, p: 'telefon', t: { tI: t }, u: { uH: PH.half, uA: PH.act, uOn: on } });
const DAY = { d: unit([-.45, .88, .62]), c: [3.3, 3.4, 3.65], r: 24, at: [0, 5, -4], soft: .030, pen: .55 };

/* cinci telefoane pe un cerc; cel ales vine în față */
SC.telefoane = async (s) => {
  need('telefon'); const N = 5, pics = await Promise.all(['bilete', 'acasa', 'laborator', 'simulator', 'profil'].map(n => photo('ecran-' + n + '.webp'))), t = pics.map(p => tex(phoneScreen(p))), m = mesh(phoneShape());
  let to = +s.box.dataset.ales || 0, pos = calm ? to : to - 1.25, mx = 0, my = 0, v = 0, R = 13;
  const wrap = k => ((k + N / 2) % N + N) % N - N / 2;
  s.box.addEventListener('ales', () => { to = pos + wrap(+s.box.dataset.ales - pos); wake(s); });
  const pick = i => { s.box.dispatchEvent(new CustomEvent('alege', { detail: ((i % N) + N) % N })); };
  let d = null; s.box.addEventListener('pointerdown', e => { if (e.button) return; d = { x: e.clientX, p: pos, m: 0 }; });
  addEventListener('pointermove', e => { if (!d) return; const k = (e.clientX - d.x) / s.box.clientWidth; d.m = Math.max(d.m, Math.abs(e.clientX - d.x)); if (d.m > 8) { pos = to = d.p - k * 2.6; s.cv.style.cursor = 'grabbing'; wake(s); } });
  const up = e => { if (!d) return; s.cv.style.cursor = ''; if (d.m > 8) { const k = pos - d.p, i = Math.abs(k) > .18 ? (k > 0 ? Math.ceil(pos - .18) : Math.floor(pos + .18)) : Math.round(pos); to = i; pick(i); }
    else if (e.type === 'pointerup' && e.target === s.cv) { const r = s.cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5; if (Math.abs(x) > .13) pick(Math.round(to) + (x > 0 ? 1 : -1)); } d = null; };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  return { key: DAY, floor: { c: [0, -2], r: [34, 26], col: [.030, .054, .125], rf: .52, fade: .12 },
    cam: as => { const w = as < 1.35; R = w ? 9.6 : 13; const h = w ? 19.2 : 18.6; return { eye: [mx * 2.2, 9.4 - my * 1.2, h / 2 / Math.tan(.225)], at: [0, 7.0, 0], fov: .45, near: 10, far: 120 }; },
    step: dt => { const f = r => Math.min(1, dt * r); mx += (s.mx - mx) * f(4); my += (s.my - my) * f(4); const a = (to - pos) * 34 - v * 10.5; if (!d) { v += a * dt; pos += v * dt; } else v = 0; if (calm) { pos = to; v = 0; } return !!d || Math.abs(to - pos) > .0008 || Math.abs(v) > .002 || Math.abs(s.mx - mx) + Math.abs(s.my - my) > .004; },
    list: () => t.map((q, j) => { const k = wrap(j - pos), a = k * 2 * PI / N, lift = 1 - Math.min(1, Math.abs(k)); return phoneItem(m, all(T(R * Math.sin(a), PH.h / 2 + .02, R * (Math.cos(a) - 1)), RY(-a * .30 + mx * .16 * (.4 + .6 * lift)), RX(-.02 - my * .05)), q, mix(.70, 1, ease(clamp(1.35 - Math.abs(k), 0, 1)))); }) };
};

/* laptopul care se deschide la derulare, cu telefonul alături */
SC.laptop = async (s) => {
  need('laptop'); need('telefon'); const [a, b] = await Promise.all([photo('ecran-desktop.webp'), photo('ecran-bilete.webp')]), ts = tex(a), tt = tex(phoneScreen(b)), W = 32.6, DP = 21.8, H0 = 1.15, LH = 20.9, KB = [0, 3.35, 27.7, 10.5];
  const rows = [[1.05, Array(14).fill(1), ['esc', ...'123456789'.split('').map(n => 'F' + n), 'F10', 'F11', 'F12', '⏻']], [1.86, [...Array(13).fill(1), 1.75], [...'`1234567890-=', '⌫']], [1.86, [1.5, ...Array(13).fill(1)], ['⇥', ...'QWERTYUIOP[]\\']], [1.86, [1.8, ...Array(11).fill(1), 1.95], ['⇪', ...'ASDFGHJKL;\'', '⏎']], [1.86, [2.35, ...Array(10).fill(1), 2.4], ['⇧', ...'ZXCVBNM,./', '⇧']], [1.86, [1.2, 1.2, 1.2, 1.3, 5.4, 1.3, 1.05, 1.05, 1.05], ['fn', 'ctrl', '⊞', 'alt', '', 'alt', '◂', '▴▾', '▸']]];
  const keys = [], gap = .24; let y = KB[3] / 2; rows.forEach(([h, w, l]) => { const k = (KB[2] - gap * (w.length - 1)) / w.reduce((p, q) => p + q); let x = -KB[2] / 2; w.forEach((q, i) => { keys.push([x + q * k / 2, y - (h - gap) / 2, q * k, h - gap, l[i]]); x += q * k + gap; }); y -= h + .012; });
  const kg = shape(); keys.forEach(([x, y, w, h]) => join(kg, slab(w, h, .24, .17, .05, 2, 1), T(KB[0] + x, KB[1] + y, H0 / 2 + .05)));
  const lg = tex(paper(1440, 546, (x, w, h) => { x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; keys.forEach(([a, b, , q, l]) => { x.font = `600 ${l.length > 1 ? 21 : q < 1 ? 20 : 34}px Quicksand,"Segoe UI Symbol",system-ui,sans-serif`; x.fillText(l, (a / KB[2] + .5) * w, (.5 - b / KB[3]) * h); }); }));
  const logo = tex(paper(512, 256, x => { x.fillStyle = '#fff'; crown(x, 256, 124, 6.4); })), bm = mesh(slab(W, DP, H0, 1.2, .34, 8, 4)), cm = mesh(slab(W, LH, .46, 1.1, .10, 8, 3)), km = mesh(kg), pm = mesh(phoneShape());
  let k = calm ? 1 : 0, mx = 0, my = 0; const goal = () => { const r = s.box.getBoundingClientRect(); return calm ? 1 : clamp((innerHeight * .92 - r.top) / (r.height * .62), 0, 1); };
  return { key: { d: unit([-.42, .9, .5]), c: [3.0, 3.1, 3.3], r: 30, at: [0, 3, 0], soft: .028, pen: .5 }, floor: { c: [2, 1], r: [46, 32], col: [.018, .034, .082], rf: .30, fade: .16 }, scroll: 1,
    cam: as => { const h = Math.max(31, 55 / as); return { eye: [mx * 5 + 1, 17 - my * 2.5, h / 2 / Math.tan(.21) * .98], at: [as < 1.2 ? 2 : 2.4, 8.6, 0], fov: .42, near: 20, far: 170 }; },
    step: dt => { const f = r => Math.min(1, dt * r), g = goal(); mx += (s.mx - mx) * f(4); my += (s.my - my) * f(4); k += (g - k) * f(6); return Math.abs(g - k) > .0006 || Math.abs(s.mx - mx) + Math.abs(s.my - my) > .004; },
    list: () => { const e = ease(k), on = ease(clamp(k * 2.2 - .75, 0, 1)), B = all(RY(-.10 + (1 - e) * .28), T(0, H0 / 2 + .02, 0), RX(-PI / 2)), L = all(RY(-.10 + (1 - e) * .28), T(0, mix(H0 + .26, H0 - .02, Math.min(1, e * 4)), -DP / 2 + .75), RX(mix(1.555, -.30, e)), T(0, LH / 2, 0)), u = { uKb: KB, uOn: on, uH: [W / 2, LH / 2, 1.1], uA: [15.75, 9.19, .25, .42] };
      return [{ m: bm, M: B, p: 'laptop', t: { tI: ts, tL: lg }, u: { ...u, uTip: 1 } }, { m: km, M: B, p: 'laptop', t: { tI: ts, tL: lg }, u: { ...u, uTip: 2 }, fara: 1 }, { m: cm, M: L, p: 'laptop', t: { tI: ts, tL: logo }, u: { ...u, uTip: 0 } }, phoneItem(pm, all(T(mix(27, 20.6, e), PH.h / 2 + .02, 8.5), RY(-.46), RX(-.02)), tt, on)]; } };
};

/* 36 de coloane: câte una pentru fiecare scor de la 0–0 la 5–5 */
SC.scoruri = async (s) => {
  need('coloana'); need('placa'); const G = 1.17, HM = 4.4, bar = mesh(join(shape(), slab(1, 1, .4, .16, .07, 4, 3), all(T(0, .2, 0), RX(-PI / 2))), 36), PL = 9.5, OF = .42, sl = mesh(slab(PL, PL, .5, .55, .09, 8, 3)), COL = [[.015, .62, 1], [1, .56, .004], [1, .19, .34]];
  const lab = tex(paper(1024, 1024, (x, w) => { const u = w / PL, at = i => w / 2 + ((i - 2.5) * G - OF) * u, m = at(2.5); x.strokeStyle = '#3c62b8'; x.lineWidth = 2; for (let i = 0; i <= 6; i++) { const p = at(i - .5); x.beginPath(); x.moveTo(p, at(-.5)); x.lineTo(p, at(5.5)); x.moveTo(at(-.5), p); x.lineTo(at(5.5), p); x.stroke(); }
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 58px ${FONT}`; for (let i = 0; i < 6; i++) { x.fillText(i, at(i), w - 104); x.fillText(i, w - 104, at(i)); } x.font = `700 50px ${FONT}`; x.fillStyle = '#ff9db4'; x.fillText('GOLURI OASPEȚI', m, w - 42); x.fillStyle = '#7fe3ff'; x.translate(w - 42, m); x.rotate(-PI / 2); x.fillText('GOLURI GAZDE', 0, 0); }));
  let num = null, h = new Float32Array(36), to = new Float32Array(36), hi = -1, mx = 0, my = 0, first = true;
  const ink = paper(1080, 1080, () => {}), values = m => { const top = Math.max(...m.flat()); m.forEach((r, i) => r.forEach((p, j) => { to[i * 6 + j] = Math.max(.02, p / top * HM - .4); })); const x = ink.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1080, 1080); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 82px ${FONT}`; m.forEach((r, i) => r.forEach((p, j) => x.fillText((p * 100).toFixed(1).replace('.', ','), j * 180 + 90, i * 180 + 96))); num = tex(ink, num); if (calm) h = to.slice(); wake(s); };
  s.box.addEventListener('valori', e => values(e.detail)); if (s.box.valori) values(s.box.valori);
  /* ce coloană e sub mouse: rază prin fiecare cutie */
  const under = (px, py) => { if (!s.c) return -1; const c = s.c, z = unit(sub(c.eye, c.at)), x = unit(cross([0, 1, 0], z)), y = cross(z, x), k = Math.tan(c.fov / 2), a = s.cv.width / s.cv.height, d = z.map((v, i) => -v + x[i] * px * k * a - y[i] * py * k); let best = 1e9, id = -1;
    for (let i = 0; i < 36; i++) { const b = [(i % 6 - 2.5) * G, .5, (Math.floor(i / 6) - 2.5) * G], lo = [b[0] - .5, .5, b[2] - .5], up = [b[0] + .5, .9 + h[i], b[2] + .5]; let n = 0, f = 1e9; for (let q = 0; q < 3; q++) { const u = (lo[q] - c.eye[q]) / d[q], w = (up[q] - c.eye[q]) / d[q]; n = Math.max(n, Math.min(u, w)); f = Math.min(f, Math.max(u, w)); } if (n < f && n < best) { best = n; id = i; } } return id; };
  /* pe ecran tactil, coloana atinsă rămâne aleasă */
  let pin = -1; s.box.addEventListener('click', e => { if (s.over) return; const r = s.cv.getBoundingClientRect(), u = under((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1); pin = u === pin ? -1 : u; wake(s); });
  return { key: { d: unit([-.62, .80, .34]), c: [3.5, 3.55, 3.7], r: 8.6, at: [0, 1.4, 0], soft: .035, pen: .42 }, floor: { c: [0, 0], r: [13.5, 11.5], col: [.018, .034, .085], rf: .26, fade: .5 },
    cam: as => { const a = .50 + mx * .30, p = .68 - my * .13, d = Math.max(10.8, 14 / as) / 2 / Math.tan(.21); return { eye: [Math.sin(a) * Math.cos(p) * d, Math.sin(p) * d + 1, Math.cos(a) * Math.cos(p) * d], at: [.40, .85, .40], fov: .42, near: 8, far: 60 }; },
    step: dt => { const f = r => Math.min(1, dt * r); let go = false; mx += (s.mx - mx) * f(4); my += (s.my - my) * f(4); for (let i = 0; i < 36; i++) { const d = to[i] - h[i]; if (Math.abs(d) > .004) { h[i] += d * f(first ? 3.2 : 9); go = true; } else h[i] = to[i]; } if (!go) first = false;
      const u = s.over ? under(s.mx, s.my) : pin; if (u !== hi) { hi = u; go = true; s.box.dispatchEvent(new CustomEvent('scor', { detail: u })); } return go || Math.abs(s.mx - mx) + Math.abs(s.my - my) > .004; },
    list: () => { for (let i = 0; i < 36; i++) { const a = i % 6, b = Math.floor(i / 6); bar.d.set([(a - 2.5) * G, .5, (b - 2.5) * G, h[i], ...COL[b > a ? 0 : b === a ? 1 : 2], i], i * 8); } feed(bar); return [{ m: sl, M: all(T(OF, .25, OF), RX(-PI / 2)), p: 'placa', t: { tI: lab } }, ...(num ? [{ m: bar, M: S3(1), p: 'coloana', t: { tI: num }, u: { uHi: hi } }] : [])]; } };
};

/* terenul simulatorului: 22 de pioni, pase, șuturi; posesia vine din cursorul din pagină */
SC.teren = async (s) => {
  ['gazon', 'pion', 'piesa', 'linie', 'plasa', 'umbra'].forEach(need);
  const body = turned([[0, 0], [.34, 0], [.40, .03], [.42, .07], [.38, .12], [.24, .15], [.15, .20], [.13, .30], [.17, .46], [.23, .64], [.25, .76], [.20, .86], [.10, .91], [.08, .93], ...arc(.165, 1.07, -1.05, PI / 2, 9)], 22), pm = mesh(join(shape(), body, S3(1.16)), 22), field = mesh(slab(22.8, 15.2, 1, .6, .10, 8, 3)), ballM = mesh(turned(arc(.17, .17, -PI / 2, PI / 2, 12), 18)), post = mesh(turned([[.05, 0], [.05, 1]], 10)), quad = mesh((() => { const q = shape(); q.v.push(0, 0, -.5, 0, 1, 0, 0, 0, 1, 1, 0, -.5, 0, 1, 0, 1, 0, 1, 1, 0, .5, 0, 1, 0, 1, 1, 1, 0, 0, .5, 0, 1, 0, 0, 1, 1); q.i.push(0, 2, 1, 0, 3, 2); return q; })());
  const L = [[60, 300], [230, 110], [200, 230], [200, 370], [230, 490], [420, 190], [380, 300], [420, 410], [640, 110], [700, 300], [640, 490]], X = x => (x - 600) / 1152 * 21, Z = y => (y - 300) / 552 * 13.6, TEAM = [[.02, .42, 1], [1, .55, .004]], rnd = (a, b) => mix(a, b, Math.random());
  const P = [...L.map(([x, y], i) => ({ t: 0, i, hx: X(x), hz: Z(y), x: X(x), z: Z(y) })), ...L.map(([x, y], i) => ({ t: 1, i, hx: -X(x) * .97, hz: -Z(y), x: -X(x) * .97, z: -Z(y) }))];
  const LT = [[-.62, .72, -.5], [.66, .72, -.46], [-.58, .72, .56], [.60, .72, .52]].map(unit);
  let t = 0, own = P[6], to = P[9], k = 0, dur = .8, hold = .35, side = 0, B = [own.x + .35, 0, own.z], from = B.slice(), shot = null, tm = [1, 1], mx = 0, my = 0, um = [0, 0], spin = 0; const ratio = () => clamp((+s.box.dataset.posesie || 50) / 100, .1, .9), foot = p => [p.x + (p.t ? -.36 : .36), 0, p.z + .12];
  const next = () => { const me = own.t, share = tm[0] / (tm[0] + tm[1]), want = ratio(), lose = me === 0 ? share > want + .02 : share < want - .02, dir = me ? -1 : 1, near = own.x * dir;
    if (!lose && near > 5.2 && Math.random() < .55) { shot = { t: 0, g: Math.random() < .6, z: rnd(-.8, .8), y: rnd(.12, .66), a: B.slice(), d: dir }; return; }
    const c = P.filter(p => p !== own && (lose ? p.t !== me : p.t === me && p.i)).map(p => [p, Math.hypot(p.x - own.x, p.z - own.z) - (lose ? 0 : (p.x - own.x) * dir * .45)]).sort((a, b) => a[1] - b[1]); to = c[Math.floor(Math.random() * (lose ? 2 : 4))][0]; from = B.slice(); const l = Math.hypot(to.x - own.x, to.z - own.z); dur = clamp(l * .11, .38, 1.15); k = 0; hold = 0; };
  const step = dt => { t += dt; tm[own.t] += dt; const d = Math.exp(-dt / 14); tm = tm.map(v => v * d + .0001); side += ((own.t ? -1 : 1) - side) * Math.min(1, dt * .9); um = um.map(v => Math.max(0, v - dt * .9));
    P.forEach((p, n) => { const r = p.i ? 1 : .22, s1 = p.t ? -1 : 1, bx = B[0], tx = p.hx + side * 1.9 * r + Math.sin(t * .5 + n * 1.7) * .75 * r + (bx - p.hx) * .10 * r, tz = p.hz * (1 - .10 * r) + Math.cos(t * .43 + n * 2.3) * .55 * r + (B[2] - p.hz) * .16 * r, mk = p === to && hold <= 0 && !shot ? 0 : 1; p.x += (clamp(tx, -10.1, 10.1) - p.x) * Math.min(1, dt * 1.5) * mk; p.z += (clamp(tz, -6.4, 6.4) - p.z) * Math.min(1, dt * 1.5) * mk; void s1; });
    for (let i = 0; i < 22; i++) for (let j = i + 1; j < 22; j++) { const a = P[i], b = P[j], x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z); if (l < .95 && l > .001) { const q = (.95 - l) / l * .5 * Math.min(1, dt * 8); a.x -= x * q; a.z -= z * q; b.x += x * q; b.z += z * q; } }
    const o = B.slice();
    if (shot) { shot.t += dt; const e = Math.min(1, shot.t / .5), gx = 10.62 * shot.d; if (shot.g) B = [mix(shot.a[0], gx, e), mix(0, shot.y, e) + Math.sin(e * PI) * .35, mix(shot.a[2], shot.z, e)]; else B = [mix(shot.a[0], gx - shot.d * .55, e), mix(0, .5, e), mix(shot.a[2], shot.z * .5, e)]; if (e === 1 && shot.g && !shot.o) { shot.o = 1; um[shot.d > 0 ? 1 : 0] = 1; } if (shot.t > .5 && shot.g) B[1] = Math.max(0, shot.y - (shot.t - .5) * 2.2); if (shot.t > (shot.g ? 1.7 : .75)) { own = P[shot.d > 0 ? 11 : 0]; shot = null; hold = .5; from = B.slice(); } }
    else if (hold > 0) { hold -= dt; const f = foot(own); B = B.map((v, i) => v + (f[i] - v) * Math.min(1, dt * 14)); if (hold <= 0) next(); }
    else { k = Math.min(1, k + dt / dur); const e = 1 - Math.pow(1 - k, 1.7), f = foot(to), l = Math.hypot(f[0] - from[0], f[2] - from[2]); B = [mix(from[0], f[0], e), Math.sin(k * PI) * Math.max(0, l - 3.6) * .16 + mix(from[1], 0, Math.min(1, k * 4)), mix(from[2], f[2], e)]; if (k === 1) { own = to; hold = rnd(.18, .7); } }
    spin += Math.hypot(B[0] - o[0], B[2] - o[2]) / .17; };
  for (let i = 0; i < 90; i++) step(.033);
  return { live: 1, key: { d: LT[2], c: [3.4, 3.45, 3.6], r: 0, at: [0, 0, 0] }, floor: { c: [0, .5], r: [22, 17], col: [.016, .032, .080], rf: .26, fade: .9 },
    cam: as => { const a = -.40 + mx * .24, p = .70 - my * .10, d = Math.max(14.2, 28.6 / as) / 2 / Math.tan(.20); return { eye: [Math.sin(a) * Math.cos(p) * d, Math.sin(p) * d, Math.cos(a) * Math.cos(p) * d], at: [0, .2, .3], fov: .40, near: 14, far: 110 }; },
    step: dt => { const f = r => Math.min(1, dt * r); mx += (s.mx - mx) * f(3); my += (s.my - my) * f(3); if (!calm) step(dt); return !calm || Math.abs(s.mx - mx) + Math.abs(s.my - my) > .004; },
    list: () => { P.forEach((p, i) => pm.d.set([p.x, 0, p.z, 0, ...TEAM[p.t], i], i * 8)); feed(pm); const Y = T(0, 1, 0), mv = all(Y, T(B[0], B[1], B[2]), RZ(-spin * .7), RX(spin * .5)), o = [{ m: field, M: all(T(0, .5, 0), RX(-PI / 2)), p: 'gazon' }];
      LT.forEach((l, i) => { const u = { uFl: [...l, 1.012 + i * .003], uA: i < 2 ? .30 : .19 }; o.push({ m: pm, M: Y, p: 'umbra', u, bl: 1, scrie: 1 }, { m: ballM, M: mv, p: 'umbra', u, bl: 1, scrie: 1 }); });
      if (!shot && hold <= 0 && k > .02) { const dx = B[0] - from[0], dz = B[2] - from[2], l = Math.hypot(dx, dz); o.push({ m: quad, M: all(Y, T(from[0], .035, from[2]), RY(-Math.atan2(dz, dx)), S3(l, 1, .16)), p: 'linie', bl: 1, u: { uCo: own.t ? [1, .80, .25, l * 2.2] : [.25, .85, 1, l * 2.2], uFl: [0, 0, 0, 0] } }); }
      o.push({ m: pm, M: Y, p: 'pion', u: { uHi: shot || hold <= 0 ? -1 : P.indexOf(own) } }, { m: ballM, M: mv, p: 'piesa', u: { uAl: [.86, .88, .90], uEm: [.05, .055, .06], uRo: .3, uMe: 0 } });
      [-1, 1].forEach((d, i) => { const w = { uAl: [.85, .87, .9], uEm: [.05, .055, .06], uRo: .3, uMe: 0 }, g = all(Y, T(10.5 * d, 0, 0)); [-1.05, 1.05].forEach(z => o.push({ m: post, M: all(g, T(0, 0, z), S3(1, .78, 1)), p: 'piesa', u: w })); o.push({ m: post, M: all(g, T(0, .78, -1.05), RX(PI / 2), S3(1, 2.1, 1)), p: 'piesa', u: w });
        const q = um[i], n = { p: 'plasa', bl: 1, dublu: 1 }; o.push({ m: quad, ...n, M: all(g, T((.62 + q * .10) * d, 0, 1.05), RY(PI / 2), S3(2.1, 1, 1), RX(-PI / 2), T(0, 0, -.5 + .11), S3(1, 1, .78)), u: { uUm: q, uFl: [0, 0, 0, 0] } }, { m: quad, ...n, M: all(g, T(0, .78, 1.05), RY(PI / 2), S3(2.1, 1, d * .62), T(0, 0, .5)), u: { uUm: q, uFl: [0, 0, 0, 0] } }); });
      return o; } };
};

/* cardul Premium */
const ballLines = (x, cx, cy, R, rot) => { const F = (1 + Math.sqrt(5)) / 2, v = []; const add = (a, b, c) => { for (const [p, q, r] of [[a, b, c], [b, c, a], [c, a, b]]) for (const i of p ? [1, -1] : [1]) for (const j of q ? [1, -1] : [1]) for (const k of r ? [1, -1] : [1]) v.push([p * i, q * j, r * k]); }; add(0, 1, 3 * F); add(1, 2 + F, 2 * F); add(F, 2, 2 * F + 1);
  const l = Math.hypot(...v[0]), rt = p => { const [a, b] = rot, c = Math.cos(a), s = Math.sin(a), d = Math.cos(b), e = Math.sin(b), q = [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; return [q[0], q[1] * d - q[2] * e, q[1] * e + q[2] * d]; };
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (Math.abs(Math.hypot(...sub(v[i], v[j])) - 2) < .02) { x.beginPath(); let on = false; for (let k = 0; k <= 8; k++) { const p = rt(unit(v[i].map((a, n) => mix(a, v[j][n], k / 8)).map(a => a / l))); if (p[2] < -.02) { on = false; continue; } x[on ? 'lineTo' : 'moveTo'](cx + p[0] * R, cy - p[1] * R); on = true; } x.stroke(); } x.beginPath(); x.arc(cx, cy, R, 0, 2 * PI); x.stroke(); };
SC.card = async (s) => {
  need('card'); const pret = s.box.dataset.pret || '';
  const face = f => tex(paper(2048, 1292, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'lighter'; const n = x.createImageData(w, h); let r = 7; const rn = () => (r = r * 16807 % 2147483647) / 2147483647; for (let y = 0; y < h; y++) { let a = rn(), b = rn(), q = 0, l = 60 + rn() * 500; for (let i = 0; i < w; i++) { if (++q > l) { q = 0; a = b; b = rn(); l = 60 + rn() * 500; } const o = (y * w + i) * 4; n.data[o + 2] = (a + (b - a) * q / l) * 255; n.data[o + 3] = 255; } } const c = paper(w, h, y => y.putImageData(n, 0, 0)); x.drawImage(c, 0, 0); f(x, w, h); }));
  const front = face((x, w, h) => { x.strokeStyle = '#0f0'; x.lineCap = 'round'; for (let i = 0; i < 9; i++) { x.globalAlpha = .9 - i * .08; x.lineWidth = i ? 2.2 : 9; if (!i) ballLines(x, 1560, 700, 640, [.42, .30]); else { x.beginPath(); x.arc(1560, 700, 640 + i * 34, 0, 2 * PI); x.stroke(); } } x.globalAlpha = .55; x.lineWidth = 3; x.beginPath(); x.roundRect(46, 46, w - 92, h - 92, 66); x.stroke(); x.globalAlpha = 1;
    x.fillStyle = '#f00'; crown(x, 236, 246, 9); x.textBaseline = 'alphabetic'; x.font = `700 170px ${FONT}`; x.fillText('rGdbet', 400, 316); x.font = `700 236px ${FONT}`; try { x.letterSpacing = '14px'; } catch (e) { /* fără spațiere */ } x.fillText('PREMIUM', 118, 1110); try { x.letterSpacing = '2px'; } catch (e) { /* fără spațiere */ } });
  const back = face((x, w, h) => { x.fillStyle = '#f00'; x.textBaseline = 'alphabetic'; crown(x, w / 2, 250, 10); x.textAlign = 'center'; x.font = `700 150px ${FONT}`; ['Bilete nelimitate', 'Laborator statistic', 'Simulator de meci'].forEach((l, i) => x.fillText(l, w / 2, 560 + i * 190)); x.font = `600 84px ${FONT}`; x.fillText(pret ? pret + ' pe lună, prin Google Play' : 'Abonament lunar, prin Google Play', w / 2, 1140); x.strokeStyle = '#0f0'; x.lineWidth = 3; x.globalAlpha = .6; x.beginPath(); x.roundRect(46, 46, w - 92, h - 92, 66); x.stroke(); });
  const m = mesh(slab(8.56, 5.4, .11, .34, .035, 10, 3)); let t = 0, mx = 0, my = 0, turnY = 0, to = 0, d = null, v = 0;
  s.box.addEventListener('pointerdown', e => { if (e.button) return; d = { x: e.clientX, a: to, m: 0 }; });
  addEventListener('pointermove', e => { if (!d) return; d.m = Math.max(d.m, Math.abs(e.clientX - d.x)); if (d.m > 6) { to = d.a + (e.clientX - d.x) / 130; s.cv.style.cursor = 'grabbing'; wake(s); } });
  const flip = () => { to = (Math.round(to / PI) + 1) * PI; wake(s); };
  const up = e => { if (!d) return; s.cv.style.cursor = ''; if (d.m > 6) to = Math.round(to / PI) * PI; else if (e.type === 'pointerup' && e.target === s.cv) flip(); d = null; wake(s); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); s.box.addEventListener('intoarce', flip);
  return { live: 1, key: { d: unit([-.4, .85, .6]), c: [3.2, 3.2, 3.3], r: 8, at: [0, 2.5, 0], soft: .05, pen: .5 }, floor: { c: [0, 0], r: [11, 8], col: [.034, .040, .066], rf: .55, fade: .30 },
    cam: as => ({ eye: [0, 4.1, Math.max(8.4, 11.6 / as) / 2 / Math.tan(.21)], at: [0, 3.0, 0], fov: .42, near: 4, far: 60 }),
    step: dt => { t += calm ? 0 : dt; const f = r => Math.min(1, dt * r); mx += (s.mx - mx) * f(4); my += (s.my - my) * f(4); if (d) { turnY += (to - turnY) * f(20); v = 0; } else { v += ((to - turnY) * 30 - v * 8.5) * dt; turnY += v * dt; } if (calm) turnY = to; return !calm || !!d || Math.abs(s.mx - mx) + Math.abs(s.my - my) > .004 || Math.abs(to - turnY) > .001; },
    list: () => [{ m, M: all(T(0, 3.05 + Math.sin(t * .9) * .10, 0), RY(turnY + mx * .42 + Math.sin(t * .55) * .30 - .08), RX(-.10 - my * .26 + Math.sin(t * .7) * .05), RZ(.055)), p: 'card', t: { tI: front, tL: back } }] };
};

/* ───────── pornire: fiecare scenă se pregătește când pagina ajunge aproape de ea ───────── */
let raf = 0, last = 0; const FIN = 1.4;   // pe ecrane obișnuite se desenează puțin mai fin decât pixelii, ca muchiile subțiri să fie netede
const list = boxes.map(box => ({ box, cv: null, x: null, name: box.dataset.scena, w: 0, h: 0, q: 1, t: 0, mx: 0, my: 0, over: false, vis: false, ok: false, dirty: true, slow: 16, cool: 1.6, ups: 0, o: null }));
const wake = s => { if (s) s.dirty = true; if (!raf && !lost && !document.hidden && list.some(a => a.vis && a.ok)) raf = requestAnimationFrame(tick); };
const size = s => { const r = s.box.getBoundingClientRect(); if (!r.width || !r.height) return; const d = Math.max(FIN, Math.min(devicePixelRatio || 1, 2)) * s.q; s.cv.width = Math.round(r.width * d); s.cv.height = Math.round(r.height * d); s.dirty = true; };
const tick = now => {
  raf = 0; const on = list.filter(s => s.vis && s.ok); if (!on.length || document.hidden || lost) { last = 0; return; }
  const ms = last ? now - last : 16, dt = Math.min(.05, ms / 1000); let more = false; last = now;
  for (const s of on) { s.t += dt; const go = s.o.step(dt); if (go || s.dirty) { s.dirty = false; try { draw(s); } catch (e) { console.warn('[obiecte]', s.name, e.message); s.ok = false; s.box.classList.remove('gl'); continue; } if (!s.box.classList.contains('gl')) s.box.classList.add('gl'); }
    if (go) { more = true; s.slow = s.slow * .93 + ms * .07; if (s.slow > 22.5 && s.q > .5 && s.t > s.cool) { s.q = Math.max(.5, s.q - .15); s.slow = 16; s.cool = s.t + 2.5; size(s); } else if (s.q < 1 && s.ups < 3 && s.t > s.cool && s.slow < 18.3) { s.q = Math.min(1, s.q + .15); s.ups++; s.cool = s.t + 3; size(s); } } }
  if (more) raf = requestAnimationFrame(tick); else last = 0;
};
const ready = async s => {
  if (s.begun || lost) return; s.begun = true;
  try {
    if (!boot()) throw new Error('WebGL2 lipsește'); const make = SC[s.name]; if (!make) return;
    s.cv = s.box.querySelector('canvas'); s.x = s.cv.getContext('2d'); s.box.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = s.cv.getBoundingClientRect(); s.mx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); s.my = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1); s.over = true; wake(s); }); s.box.addEventListener('pointerleave', () => { s.mx = s.my = 0; s.over = false; wake(s); });
    try { await Promise.race([Promise.all([document.fonts.load(`700 40px Rajdhani`, 'rGăț'), document.fonts.load(`600 40px Rajdhani`, 'rGăț'), document.fonts.load('600 20px Quicksand', '20')]), new Promise(r => setTimeout(r, 1500))]); } catch (e) { /* rămâne fontul de rezervă */ }
    need('podea'); need('umbra'); s.o = await make(s); const mine = Object.values(progs); for (let i = 0; i < 200 && !mine.every(built); i++) await new Promise(r => setTimeout(r, 25)); mine.forEach(finish);
    size(s); new ResizeObserver(() => { size(s); wake(s); }).observe(s.box); if (s.o.scroll) addEventListener('scroll', () => wake(s), { passive: true }); s.ok = true; wake(s);
  } catch (e) { console.warn('[obiecte]', s.name, e && e.message); s.box.classList.add('fara'); s.box.dispatchEvent(new CustomEvent('fara')); }
};
const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { near.unobserve(e.target); ready(list.find(s => s.box === e.target)); } }), { rootMargin: '900px 0px' });
const seen = new IntersectionObserver(es => es.forEach(e => { const s = list.find(a => a.box === e.target); s.vis = e.isIntersecting; if (s.vis) wake(s); }));
list.forEach(s => { near.observe(s.box); seen.observe(s.box); }); document.addEventListener('visibilitychange', () => wake());
if (window.__obiecte) window.__obiecte(list);   // folosit doar de teste
})();
