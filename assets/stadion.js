/* stadion.js — deschiderea paginii: stadion fotografic cu minge 3D în timp real (WebGL2, fără biblioteci).
   Stadionul și iarba sunt randate dinainte (assets/scena/*), cu profunzime de câmp. Aici se mișcă: mingea (reflexii, umbre),
   portarul din poartă (plonjează după fiecare șut), vântul prin iarbă, panourile LED, blițurile din tribună, ceața, focalizarea și plasa.
   Unitatea „r” = 1/1630 m în planul mingii; originea este centrul mingii, y în sus.
   Fără WebGL2 rămâne imaginea fixă din CSS. Se oprește când nu e pe ecran și respectă „reduce motion”. */
(() => {
'use strict';
const hero = document.querySelector('.hero'), cv = document.getElementById('teren'); if (!hero || !cv) return;
/* în aplicație scena stă sub ecranul de conectare: mouse-ul se citește de pe elementul numit în data-mouse */
const EV = hero.dataset.mouse ? document.querySelector(hero.dataset.mouse) : hero, stop = new AbortController(), ON = { signal: stop.signal };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const SRC = new URL(document.currentScript.src), DIR = new URL('scena/', SRC).href, V = SRC.search;   // versiunea din adresa scriptului trece și la imagini

const HEAD = `#version 300 es
precision highp float;precision highp int;
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
`;
const QUAD = HEAD + 'void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}';

/* ── materialul mingii, calculat o singură dată pe un cub: culoare + rugozitate, relief ── */
const SKIN = HEAD + `
uniform vec2 uN;uniform int uFace;uniform sampler2D uLogo;layout(location=0)out vec4 oA;layout(location=1)out vec4 oB;
const float P=1.618034,Q=.618034;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
/* trunchiul de icosaedru: centrul panoului, tipul (1 = pentagon) și distanța până la cusătură */
float pan(vec3 n,out vec3 c,out float five,out vec3 c2){
 vec3 s=vec3(n.x<0.?-1.:1.,n.y<0.?-1.:1.,n.z<0.?-1.:1.),m=abs(n);float a=0.,b=0.,v;five=0.;
 vec3 p5[6]=vec3[6](vec3(0,1,P),vec3(1,P,0),vec3(P,0,1),vec3(0,-1,P),vec3(-1,P,0),vec3(P,0,-1));
 vec3 p6[7]=vec3[7](vec3(1),vec3(Q,0,P),vec3(0,P,Q),vec3(P,Q,0),vec3(-Q,0,P),vec3(0,P,-Q),vec3(P,-Q,0));c=c2=vec3(0);
 for(int i=0;i<6;i++){v=dot(m,p5[i])/1.902113/2.32744;if(v>a){b=a;c2=c;a=v;c=p5[i]/1.902113;five=1.;}else if(v>b){b=v;c2=p5[i]/1.902113;}}
 for(int i=0;i<7;i++){v=dot(m,p6[i])/1.732051/2.26728;if(v>a){b=a;c2=c;a=v;c=p6[i]/1.732051;five=0.;}else if(v>b){b=v;c2=p6[i]/1.732051;}}
 c*=s;c2*=s;return a-b;}
void base(vec3 c,out vec3 t,out vec3 b){t=normalize(cross(abs(c.y)>.95?vec3(1,0,0):vec3(0,1,0),c));b=cross(c,t);}
float relief(vec3 n){vec3 c,d,t,b;float f,y=pan(n,c,f,d);base(c,t,b);vec2 u=vec2(dot(n,t),dot(n,b))*470.;
 float dim=cos(u.x)+cos(.5*u.x+.866*u.y)+cos(.5*u.x-.866*u.y);
 return -.0085*exp(-y*y/.0000085)-.0055*exp(-y/.013)+dim*.00007*smoothstep(.004,.012,y)+.0007*vn(u*.09+c.xy*40.);}
void main(){vec2 p=gl_FragCoord.xy/uN*2.-1.;vec3 n=normalize(uFace==0?vec3(1,-p.y,-p.x):uFace==1?vec3(-1,-p.y,p.x):uFace==2?vec3(p.x,1,p.y):uFace==3?vec3(p.x,-1,-p.y):uFace==4?vec3(p.x,-p.y,1):vec3(-p.x,-p.y,-1));
 vec3 c,d,t,b;float f,y=pan(n,c,f,d);base(c,t,b);vec2 u=vec2(dot(n,t),dot(n,b));
 vec3 al=mix(vec3(.80,.815,.83),vec3(.010,.026,.105),f);float ro=mix(.36,.30,f);
 float e=y/.29;                                             /* radiani până la cusătură */
 if(f<.5){float hx=h2(floor(c.xy*9.+c.z*21.)+.5);if(hx>.42){vec2 q=u/vec2(.50,.25)+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){float k=textureLod(uLogo,vec2(q.x*.75,1.-q.y),1.6).r;al=mix(al,vec3(.012,.045,.19),k);ro=mix(ro,.24,k);}}}
 else{float line=smoothstep(.050,.053,e)*(1.-smoothstep(.066,.069,e));al=mix(al,vec3(.03,.42,.72),line);
  vec2 q=u/.27+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){float k=textureLod(uLogo,vec2(.75+q.x*.25,1.-q.y),1.4).r;al=mix(al,vec3(.86,.58,.06),k);ro=mix(ro,.22,k);}}
 al*=1.-.62*exp(-y*y/.000016);
 float dirt=vn(n.xy*7.+n.z*5.)*.6+vn(n.yz*23.+n.x*11.)*.4;al*=1.-.10*smoothstep(.45,.9,dirt);ro+=.10*(dirt-.4)+.05*vn(u*60.);
 const float E=.0016;float h0=relief(n);vec3 g=t*(relief(normalize(n+t*E))-h0)+b*(relief(normalize(n+b*E))-h0);
 oA=vec4(sqrt(al),clamp(ro,.12,.8));oB=vec4(clamp(-g/E*.22,-.5,.5)+.5,1.-.75*exp(-y*y/.00003));}`;

/* ── imaginea finală ── */
const FRAG = HEAD + `
uniform vec2 uRes;uniform vec3 uFit;uniform vec2 uEye;uniform float uT,uHome,uFoc,uSpin,uText,uFar,uLow,uDown;uniform vec3 uB;uniform mat3 uR;
uniform vec4 uM,uNet,uFl[5],vP,uJ,uO,vG,vF;uniform vec4 uA,uRot,uUmb;uniform float uBl;uniform vec2 uC;uniform sampler2D tP,tJ,tG,tD,tE,tN,tL,tF;uniform samplerCube cA,cB;out vec4 o;
const float S=1630.4,H0=84.8,PI=3.14159265;
const vec3 PAGE=vec3(.0196,.0431,.1098);
const vec3 L[4]=vec3[4](vec3(-.5563,.4486,-.6998),vec3(.6337,.4164,-.6518),vec3(-.6225,.5361,.5706),vec3(.5420,.5769,.6119));
const vec3 C[4]=vec3[4](vec3(4.,3.94,3.8),vec3(4.5,4.43,4.27),vec3(1.65,1.69,1.72),vec3(2.1,2.14,2.19));
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 ton(vec3 x){x=max(x,0.)*.62;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(.4545));}
vec3 env(vec3 r,float l){vec3 e=textureLod(tE,vec2(atan(r.x,-r.z)/6.283185+.5,acos(clamp(r.y,-1.,1.))/PI),l).rgb;return e*e*16.;}
float ggx(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d);}
vec4 ball(vec2 p){
 vec3 ro=vec3(uEye.x,.17+uEye.y,.92),rd=normalize(vec3(p.x/S,.118+p.y/S,0)-ro),oc=uB-ro;float tc=dot(oc,rd),d=sqrt(max(dot(oc,oc)-tc*tc,0.))/.11,a=uFit.z/1500.*tc/.11;
 if(tc<.05||d>1.+a)return vec4(0);
 vec3 n=normalize(ro+rd*(tc-sqrt(max(1.-d*d,0.))*.11)-uB),m=uR*n,v=-rd;float ng=clamp(dot(n,v),0.,1.),lod=max(0.,log2(a*330.)-.65*log2(max(ng,.07)))+uSpin;
 vec4 A=textureLod(cA,m,lod),N=textureLod(cB,m,lod);vec3 nb=normalize(n+((N.xyz-.5)*uR)*3.2);
 vec3 al=A.rgb*A.rgb;float ru=A.a,al2=ru*ru+.012,nv=clamp(dot(nb,v),.03,1.);
 float low=ss(-.15,-1.,n.y)*uHome,ao=(1.-.86*low)*N.a;
 vec3 amb=mix(vec3(.085,.165,.045)*(1.-.62*uHome*ss(-.2,-.9,n.y)),vec3(.062,.090,.150),smoothstep(-.6,.55,nb.y))*1.5;
 vec3 c=al*amb*ao;
 for(int i=0;i<4;i++){vec3 l=L[i];float nl=max(dot(nb,l),0.),sh=smoothstep(-.03,.16,dot(n,l))*mix(1.,N.a,.6);if(nl<=0.)continue;
  vec3 h=normalize(l+v);float nh=max(dot(nb,h),0.),vh=max(dot(v,h),0.),f=.04+.96*pow(1.-vh,5.);
  float V=.25/max(.12,mix(nl*nv*2.,nl+nv,al2)*.5);
  c+=sh*C[i]*nl*(al/PI*(1.-f)+ggx(nh,al2)*f*V+ggx(max(dot(normalize(mix(nb,n,.7)),h),0.),.03)*f*V*.30);}
 for(int i=0;i<2;i++)c+=C[i]*pow(1.-ng,3.2)*smoothstep(-.15,.55,dot(n,L[i]))*.11*(1.-low);
 vec3 r=reflect(-v,normalize(mix(nb,n,.45)));float fr=.04+(1.-ru)*.75*pow(1.-ng,5.);
 c+=(env(r,1.+ru*5.)*.75+env(reflect(-v,n),.6)*.35)*fr*ao*smoothstep(-1.,-.35,n.y+(1.-uHome));
 return vec4(ton(c),1.-smoothstep(1.-a,1.+a*.6,d));}
void main(){
 vec2 p=gl_FragCoord.xy*uFit.z+uFit.xy;vec2 pw=uEye*S;
 float gd=max(H0-p.y,12.);vec2 q=p-pw*(1.-.92*gd/255.);gd=max(H0-q.y,12.);float w=255./gd,gm=ss(66.,28.,q.y);
 /* vântul și iarba care se dă la o parte de sub mouse */
 vec2 gx=vec2(q.x*w/1500.,.92-w),d=vec2(0);
 if(gm>0.){vec4 n1=textureLod(tN,gx*.36+vec2(-uT*.030,uT*.017),0.),n2=textureLod(tN,gx*1.35+vec2(-uT*.085,uT*.03),0.);
  d=vec2(n1.r+n2.g*.55-.775,(n1.g+n2.r*.55-.775)*.30)*min(11./w,15.)*gm;}
 vec2 mv=p-uM.xy;float md=dot(mv,mv);d+=mv/(sqrt(md)+6.)*uM.w*exp(-md/6400.)*gm*min(1.6,1./w)*vec2(1.,.55);
 /* plasa se umflă când intră mingea */
 vec2 nq=q-uNet.xy;float nr=length(nq);if(uNet.z>0.&&q.x>-226.&&q.x<390.&&q.y>74.&&q.y<272.)q+=nq/(nr+8.)*uNet.z*exp(-nr*nr/9000.)*(10.+16.*cos(uNet.w*17.-nr*.05));
 vec2 u=(q-d-vP.xy)/vP.zw;float lod=uFoc*4.2*ss(-20.,-150.,q.y);
 vec3 c=textureLod(tP,u,lod).rgb;vec3 D=texture(tD,u).rgb;
 if(uFoc>0.&&uFar>0.){vec2 uf=(q-d-vF.xy)/vF.zw;c=mix(c,texture(tF,uf).rgb,uFoc*smoothstep(0.,.10,uf.y)*step(uf.y,1.));}
 float away=1.-uHome;
 if(away>0.){c*=pow(mix(1.,1./max(D.r,.10),away),.44);
  if(gm>0.&&uB.y<1.6){float s=1.;for(int i=0;i<4;i++){vec2 k=gx-(uB.xz-L[i].xz/L[i].y*uB.y),ax=normalize(L[i].xz);float r=.10+uB.y*.055;vec2 z=vec2(dot(k,ax)*L[i].y*1.25,dot(k,vec2(-ax.y,ax.x)))/r;s*=1.-(i<2?.30:.14)*exp(-dot(z,z)*1.1)*.115/r;}c*=mix(1.,s,away*gm);}}
 /* umbra portarului: pata de sub el și, cât stă în picioare (uA.w), câte o umbră de la fiecare nocturnă */
 vec2 jk=vec2(q.x*w/1500.,.92-w)-uUmb.xy;
 if(q.y<76.&&abs(jk.x)<4.5){float ad=.92-uUmb.y,b=5.5*ad*ad/255.,z=1.-uUmb.w*exp(-jk.x*jk.x/(uUmb.z*uUmb.z)-jk.y*jk.y/(b*b));for(int i=0;i<4;i++){vec2 a=-normalize(L[i].xz);float len=1.75*length(L[i].xz)/L[i].y,t=dot(jk,a),r=sqrt(.0225+b*b*a.x*a.x),e=dot(jk,vec2(-a.y,a.x))/r;z*=1.-uA.w*(i<2?.36:.15)*min(1.,.42/r)*exp(-e*e)*ss(-.3,.2,t)*ss(len,len*.2,t);}c*=mix(1.,z,ss(76.,68.,q.y));}
 /* panourile LED și lumina lor pe gazon */
 float side=uText<1.?1.:smoothstep(uText-uRes.x*.02,uText+uRes.x*.16,gl_FragCoord.x);
 float lu=q.x*.01428/15.-uT*.018,lv=(q.y-75.)/69.;
 if(lv>-.6&&lv<1.6){vec3 k=texture(tL,vec2(lu,1.-clamp(lv,.02,.98))).rgb;c+=k*D.b*(1.-c*.45)*1.05*(.10+.90*side);}
 if(q.y<76.)c+=textureLod(tL,vec2(lu,.5),5.).rgb*exp((q.y-76.)/30.)*.20*c/(c+.12)*(.2+.8*side);
 /* blițuri în tribună */
 for(int i=0;i<5;i++)if(uFl[i].z>0.){float r=length(q-uFl[i].xy);c+=uFl[i].z*vec3(.92,.96,1.)*(ss(17.5,14.5,r)*(.55+.45*smoothstep(5.,15.,r))+.18*exp(-r*r/3600.));}
 /* ceață luminată de nocturnă */
 float fg=textureLod(tN,vec2(q.x*.00042-uT*.004,q.y*.0011+uT*.0025),0.).b*textureLod(tN,vec2(q.x*.0011+uT*.007,q.y*.0024),0.).r;
 c+=vec3(.42,.52,.72)*fg*(exp(-pow((q.y-95.)/95.,2.))*.42+exp(-pow((q.y-330.)/150.,2.))*.26);
 vec4 b=vec4(0);vec2 bs=(uB.xy-vec2(0.,.118))*S;bool on=uB.z<-.01||dot(p-bs,p-bs)<4.2e4;if(on)b=ball(p);
 bool back=uB.z<uA.y;if(back)c=mix(c,b.rgb,b.a);
 /* portarul: cadrul de acum din foaia lui (assets/scena/portar), înclinat spre minge cât zboară; neclar cât privirea e pe minge, ca poarta din spate */
 vec2 pk=p-pw*uA.z-uRot.zw;pk=vec2(uRot.x*pk.x+uRot.y*pk.y,uRot.x*pk.y-uRot.y*pk.x)+uRot.zw;vec2 uj=(pk-uJ.xy)/uJ.zw;
 if(uj.x>0.&&uj.x<1.&&uj.y>0.&&uj.y<1.){vec2 tu=(vec2(uO.z>0.?uj.x:1.-uj.x,uj.y)+uO.xy)/uC,o2=uBl/vec2(textureSize(tJ,0));
  vec4 j=.25*(textureLod(tJ,tu+o2,uO.w)+textureLod(tJ,tu-o2,uO.w)+textureLod(tJ,tu+vec2(o2.x,-o2.y),uO.w)+textureLod(tJ,tu-vec2(o2.x,-o2.y),uO.w));
  j.rgb=mix(j.rgb,vec3(.10,.14,.24)*j.a,.10);if(uText>1.)j*=smoothstep(uText-uRes.x*.025,uText+uRes.x*.005,gl_FragCoord.x);c=c*(1.-j.a)+j.rgb;}
 c*=1.+uM.z*.34*exp(-md/30000.)*ss(150.,-10.,q.y);
 if(!back)c=mix(c,b.rgb,b.a);
 if(p.y<-60.){vec2 ug=(q-d*1.25-vG.xy)/vG.zw;if(ug.y<1.){vec4 g=textureLod(tG,ug,uFoc*4.);g.rgb*=pow(mix(1.,1./max(D.g,.12),away),.44);g.rgb*=1.+uM.z*.34*exp(-md/30000.);c=c*(1.-g.a)+g.rgb;}}
 /* textul are fundal liniștit (în stânga; pe ecran îngust, sus), marginile se închid ușor, jos se topește în pagină */
 vec2 s=gl_FragCoord.xy/uRes;float tx=uText<1.?1.:smoothstep(uText-uRes.x*.34,uText+uRes.x*.14,gl_FragCoord.x);
 if(uLow>0.)tx=ss(uLow+uDown*.4,uLow-uDown*1.5,gl_FragCoord.y);
 c*=mix(.36,1.,tx);float e=length((s-vec2(.5,.55))*vec2(1.05,.8));c*=1.-.55*e*e*e;c=mix(PAGE,c,smoothstep(0.,uDown,gl_FragCoord.y));
 c+=(hs(gl_FragCoord.xy+fract(uT)*61.)-.5)*.022;o=vec4(c,1);}`;

/* praf și picături în aer, cu estompare după distanță */
const DUST_V = HEAD + `uniform vec3 uFit;uniform vec2 uRes,uEye;uniform float uT;out float a;float h(float n){return fract(sin(n*91.7)*43758.5);}
void main(){float i=float(gl_VertexID),z=mix(.35,4.5,pow(h(i),1.6));vec3 P=vec3((fract(h(i+.3)+uT*.011*(.5+h(i+.7)))-.5)*(z*1.5+.4),fract(h(i+.9)-uT*.013*(.4+h(i+.2)))*(.12+z*.24)+.01,.92-z);
 float k=.92/z;vec2 q=vec2(uEye.x+(P.x-uEye.x)*k,uEye.y+(P.y-.17-uEye.y)*k)*1630.4+vec2(0,84.8);
 float r=abs(1.-k)*18.+1.3;a=(.35+.65*h(i+.5))*(.5+.5*sin(uT*(.5+h(i+.4))+i))*min(.75,6./(r*r)+.012);
 gl_Position=vec4(((q-uFit.xy)/uFit.z)/uRes*2.-1.,0,1);gl_PointSize=min(2.*r/uFit.z,60.);}`;
const DUST_F = HEAD + 'in float a;out vec4 o;void main(){float r=length(gl_PointCoord-.5);o=vec4(vec3(.80,.90,1.)*a*ss(.5,.40,r)*(.7+.3*smoothstep(.1,.42,r)),1);}';

const pic = async n => { // întâi AVIF, apoi WebP
  for (const x of ['avif', 'webp']) { try { const r = await fetch(DIR + n + '.' + x + V); if (!r.ok) continue; return await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' }); } catch (e) { /* formatul următor */ } }
  throw new Error('lipsește ' + n);
};

async function start() {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); return p; };
  const uni = p => { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } return u; };
  const pm = prog(QUAD, FRAG), ps = prog(QUAD, SKIN), pd = prog(DUST_V, DUST_F);          // compilate în paralel, cât se descarcă imaginile
  let narrow = innerWidth <= 960; const set = narrow ? 'm-' : 'd-';
  const [meta, plate, front, data, man, sky] = await Promise.all([fetch(DIR + 'scena.json' + V).then(r => r.json()), pic(set + 'teren'), pic(set + 'fire'), pic(set + 'date'), pic('portar'), pic('cer')]);
  try { await Promise.race([document.fonts.load('700 100px Rajdhani', 'rGdbetĂ'), new Promise(r => setTimeout(r, 1500))]); } catch (e) { /* rămâne fontul de rezervă */ }
  const M = meta[narrow ? 'm' : 'd'], um = uni(pm), us = uni(ps), ud = uni(pd);
  gl.bindVertexArray(gl.createVertexArray());

  const tex = (src, o = {}) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (o.mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.rep === 2 ? gl.REPEAT : gl.CLAMP_TO_EDGE); return t; };
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h); return c; };
  const crown = (x, cx, cy, s) => { x.beginPath(); [[-11, 8], [-13, -5], [-6, 0], [0, -11], [6, 0], [13, -5], [11, 8]].forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](cx + a * s, cy + b * s)); x.closePath(); x.fill(); x.fillRect(cx - 11 * s, cy + 9.6 * s, 22 * s, 2.6 * s); };

  /* pielea mingii */
  const N = narrow ? 384 : 512, cube = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, Math.floor(Math.log2(N)) + 1, gl.RGBA8, N, N); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
  gl.activeTexture(gl.TEXTURE0);
  const logo = tex(canvas(1024, 256, x => { x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 256); x.fillStyle = '#fff'; x.font = '700 250px Rajdhani,"Arial Narrow",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('rGdbet', 384, 138, 700); crown(x, 896, 130, 7.4); }), { mip: 1 });
  const skA = cube(), skB = cube(), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.viewport(0, 0, N, N); gl.useProgram(ps); gl.uniform2f(us.uN, N, N); gl.bindTexture(gl.TEXTURE_2D, logo);
  for (let f = 0; f < 6; f++) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, skA, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, skB, 0); gl.uniform1i(us.uFace, f); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteTexture(logo); [skA, skB].forEach(t => { gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); });

  /* zgomot repetabil pentru vânt și ceață */
  const noise = (() => { const n = 128, o = new Uint8Array(n * n * 4); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let c = 0; c < 3; c++) { const f = new Float32Array(n * n); for (const [g, w] of [[4, .5], [8, .28], [16, .15], [32, .07]]) { const k = Array.from({ length: g * g }, r); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * g, v = y / n * g, i = u | 0, j = v | 0, a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), at = (I, J) => k[(J % g) * g + I % g]; f[y * n + x] += w * ((at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q); } } f.forEach((v, i) => { o[i * 4 + c] = clamp((v - .5) * 1.7 + .5, 0, 1) * 255; }); }
    for (let i = 3; i < o.length; i += 4) o[i] = 255; return new ImageData(new Uint8ClampedArray(o.buffer), n, n); })();
  /* banda LED: se desenează clar, apoi mic, ca să iasă ușor neclară */
  const led = canvas(1024, 64, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); [[0, '#0a2f9e'], [.25, '#0b45c8'], [.5, '#0a2f9e'], [.75, '#063a86'], [1, '#0a2f9e']].forEach(a => g.addColorStop(...a)); x.fillStyle = g; x.fillRect(0, 0, w, h); x.filter = 'blur(2.6px)'; x.textBaseline = 'middle'; x.font = '700 58px Rajdhani,"Arial Narrow",sans-serif';
    [[90, 'rGdbet', '#fff'], [312, 'ANALIZĂ', '#7fe6ff'], [628, 'rGdbet', '#fff'], [858, '18+', '#ffd84a']].forEach(([a, s, k]) => { x.fillStyle = k; x.fillText(s, a, h / 2 + 3); }); x.fillStyle = '#ffcc00'; crown(x, 62, 32, 1.7); crown(x, 600, 32, 1.7); });

  const unit = [], put = (n, t, k = gl.TEXTURE_2D) => unit.push([n, t, k]);
  put('tP', tex(plate, { mip: 1 })); put('tG', tex(front, { mip: 1 })); put('tD', tex(data)); put('tJ', tex(man, { mip: 1 })); put('tE', tex(sky, { mip: 1, rep: 1 })); put('tN', tex(noise, { rep: 2 })); put('tL', tex(led, { mip: 1, rep: 1 })); put('tF', tex(new ImageData(1, 1))); put('cA', skA, gl.TEXTURE_CUBE_MAP); put('cB', skB, gl.TEXTURE_CUBE_MAP);
  const bindAll = () => unit.forEach(([n, t, k], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(k, t); });
  gl.useProgram(pm); unit.forEach(([n], i) => gl.uniform1i(um[n], i)); bindAll();
  const rect = (l, v) => gl.uniform4f(l, -v[0], -v[3], v[0] + v[1], v[2] + v[3]); rect(um.vP, M.teren); rect(um.vG, M.fire); rect(um.vF, meta.d.departe || [1, 1, 1, 1]);
  let far = 0;

  /* ── starea scenei ── */
  const HOME = [0, .118, 0], GOAL = { x: .95, z: -16.5 };
  let W = 1, H = 1, s = 1, cx = 0, cy = 0, text = 0, low = 0, q = 1, vis = true, raf = 0, last = 0, T = 0, slow = 0, cool = 0, ups = 0;
  let R = [1, 0, 0, 0, 1, 0, 0, 0, 1], vx = 0, vy = 0, over = false, drag = null, B = HOME.slice(), act = null, foc = 0, focTo = 0;
  let mx = 0, my = 0, ex = 0, ey = 0, px = 0, py = 0, lum = 0, lumTo = 0, push = 0, net = [0, 0, 0, 0], nextFlash = 1.2;
  const fl = Array.from({ length: 5 }, () => [0, 0, 0, 0]);

  /* portarul stă în poartă, puțin spre dreapta ca să nu-l acopere mingea; la șut se aruncă după ea, dar nu ajunge: e gol de fiecare dată.
     cadrele: 0–3 gardă, 4–13 plonjon sus, 14–22 plonjon jos, 23–27 se ridică; în meta: [înălțimea bazinului pe iarbă, mâinile x,y, …] */
  const PG = meta.portar, KZ = GOAL.z + .25, KX = GOAL.x + .9, TINTA = GOAL.x + .55, KU = 1500 / (.92 - KZ), SALT = [0, 1, 2, 1, 0, 3, 2, 1];
  const lin = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, sol = i => PG.cadre[i][0];
  const kp = { x: KX, y: sol(0), f: 0, rot: 0, sta: 1, sens: 1, d: null };
  /* cheile plonjonului: [de la secunda, cadrul, cât din drum, înălțimea bazinului] */
  const chei = (h, jos) => {
    const am = (a, b, t) => a + (b - a) * t;
    const plonjon = jos
      ? [[0, 2, 0, sol(2)], [.1, 14, .02, sol(14)], [.2, 15, .12, sol(15)], [.3, 16, .32, Math.max(h, .72)], [.4, 17, .58, am(.72, h, .6)], [.5, 18, .82, h], [.62, 19, .97, h * .95], [.74, 20, 1.02, am(h, sol(20), .6)], [.85, 21, 1.04, sol(21)], [.97, 22, 1.05, sol(22)], [1.72, 22, 1.05, sol(22)]]
      : [[0, 2, 0, sol(2)], [.1, 4, .02, sol(4)], [.19, 5, .1, sol(5)], [.27, 6, .27, Math.min(sol(6), h)], [.35, 7, .52, am(.9, h, .7)], [.46, 8, .8, am(.9, h, .94)], [.58, 9, .97, h], [.72, 10, 1.01, h - .12], [.83, 11, 1.03, am(h - .12, sol(12), .55)], [.93, 12, 1.04, sol(12)], [1.04, 13, 1.05, sol(13)], [1.72, 13, 1.05, sol(13)]];
    return plonjon.concat([[1.76, 23, 1.05, sol(23)], [2.02, 24, 1.05, sol(24)], [2.25, 25, 1.05, sol(25)], [2.49, 26, 1.05, sol(26)], [2.72, 27, 1.05, sol(27)]]);
  };
  /* alege plonjonul după locul prin care trece mingea pe lângă el: ajunge aproape, sare peste ea, se duce pe sub ea sau ghicește greșit */
  const plonjeaza = (tx, ty, c) => {
    const e = KZ / (GOAL.z - 1.35), k = 1 - Math.pow(1 - e, 1 / 1.35), bx = tx * e + Math.sin(k * Math.PI) * c, by = .118 + (ty - .118) * Math.pow(e, .8) + Math.sin(k * Math.PI) * .35;
    const o = bx - kp.x, ao = Math.abs(o), parte = o < 0 ? -1 : 1;
    let sens = parte, jos, h, drum = 0, tinta = null;
    if (ao >= 1.5) { jos = by < 1.05; h = jos ? clamp(by + .3, .5, .85) : clamp(by - .35, .95, 1.45); tinta = [ao - .17 - Math.random() * .14, by + (jos ? .2 : -.2) - h]; }
    else if (ao >= .75 && by < 1) { jos = false; h = 1.35; drum = .15 + Math.random() * .2; }
    else if (ao >= .75 && by > 1.35) { jos = true; h = .6; drum = .15 + Math.random() * .2; }
    else { sens = ao > .08 ? -parte : Math.random() < .5 ? -1 : 1; jos = by > 1.2; h = jos ? .65 : 1.05 + Math.random() * .3; drum = 1.15 + Math.random() * .35; }
    let tilt = 0;
    if (tinta) { // mâinile întinse ajung cu puțin înainte de minge și se înclină spre ea
      const m = PG.cadre[jos ? 19 : 9], r = Math.hypot(m[1], m[2]), a = Math.atan2(m[2], m[1]), dr = clamp(tinta[0] - r * Math.cos(a), .2, 1.75);
      tilt = clamp(Math.atan2(tinta[1], Math.max(.3, tinta[0] - dr)) - a, -.2, .36); drum = clamp(tinta[0] - r * Math.cos(a + tilt), .2, 1.75);
    }
    kp.sens = sens; kp.d = { t: 0, x0: kp.x, xf: kp.x, drum, tilt, chei: chei(h, jos) };
  };
  const portar = dt => {
    const d = kp.d;
    if (!d) { // gardă: mici salturi pe vârfuri și pași într-o parte și în alta
      kp.x += (KX + (calm ? 0 : .2 * Math.sin(T * .85) + .06 * Math.sin(T * 2.3)) - kp.x) * Math.min(1, dt * 4);
      kp.f = calm ? 0 : SALT[Math.floor(T / .17) % SALT.length]; kp.y = sol(kp.f); kp.rot = 0; kp.sta = 1; return;
    }
    const t = d.t += dt;
    if (t > 3.75) { kp.d = null; return; }
    if (t > 3.05) { // se întoarce la loc cu pași mărunți
      const u = lin((t - 3.05) / .62); kp.x = d.xf + (KX - d.xf) * u; kp.f = u < 1 && Math.floor(t / .11) % 2 ? 2 : 0; kp.y = sol(kp.f) + (u < 1 ? .035 * Math.abs(Math.sin(t * Math.PI / .11)) : 0); kp.rot = 0; kp.sta = 1; return;
    }
    let i = d.chei.length - 1; while (i > 0 && d.chei[i][0] > t) i--;
    const a = d.chei[i], b = d.chei[i + 1] || a, u = b === a ? 0 : (t - a[0]) / (b[0] - a[0]);
    kp.f = a[1]; kp.x = d.xf = d.x0 + kp.sens * d.drum * (a[2] + (b[2] - a[2]) * u); kp.y = a[3] + (b[3] - a[3]) * u;
    kp.rot = kp.sens * d.tilt * lin((t - .22) / .33) * (1 - lin((t - .74) / .24));
    kp.sta = t < 1.76 ? 1 - lin((t - .12) / .3) : lin((t - 2.25) / .4);
  };

  const turn = (x, y) => { // rotire pe orizontală (y) și verticală (x)
    const a = Math.cos(y), b = Math.sin(y), c = Math.cos(x), d = Math.sin(x), r = R, m = [a, 0, b, d * b, c, -d * a, -c * b, d, c * a];
    R = [0, 1, 2].flatMap(i => [0, 1, 2].map(j => m[i * 3] * r[j] + m[i * 3 + 1] * r[3 + j] + m[i * 3 + 2] * r[6 + j]));
    [0, 3, 6].forEach(i => { const l = Math.hypot(R[i], R[i + 1], R[i + 2]); R[i] /= l; R[i + 1] /= l; R[i + 2] /= l; });
  };
  const size = () => {
    const r = hero.getBoundingClientRect(), t = hero.querySelector('.copy').getBoundingClientRect(); W = r.width; H = r.height; const v = M.teren, m = 34;
    if (W > 960) { cx = W * (+hero.dataset.minge || .735); cy = H * .655; s = Math.max(H / 900, cx / (v[0] - m), (W - cx) / (v[1] - m), cy / (v[2] - m), (H - cy) / (v[3] - m)); text = t.right - r.left; low = 0; }
    else { s = Math.min(W * .60, 400) / 360; cx = W * .5; cy = H - s * 285; s = Math.max(s, cx / (v[0] - m), (W - cx) / (v[1] - m), cy / (v[2] - m), (H - cy) / (v[3] - m)); text = 0; low = Math.max(1, r.bottom - t.bottom); }
    const d = Math.min(devicePixelRatio || 1, narrow ? 2 : 1.5) * q; cv.width = Math.round(W * d); cv.height = Math.round(H * d); if (!raf) paint();
  };
  const project = P => { const w = .92 - P[2]; return [P[0] * 1500 / w, (P[1] - .17) * 1500 / w + 84.8]; };
  const paint = () => {
    const d = cv.width / W, k = 1 / (s * d); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(pm);
    const fx = -cx / s, fy = -(H - cy) / s, home = B[2] > -.02 ? clamp(1 - (B[1] - .118) / .035, 0, 1) : 0;
    gl.uniform2f(um.uRes, cv.width, cv.height); gl.uniform3f(um.uFit, fx, fy, k); gl.uniform2f(um.uEye, ex, ey); gl.uniform1f(um.uT, T % 3600); gl.uniform1f(um.uHome, home); gl.uniform1f(um.uFoc, foc); gl.uniform1f(um.uFar, far);
    gl.uniform1f(um.uSpin, Math.min(3, Math.max(0, Math.hypot(vx, vy) - 4) * .16)); gl.uniform1f(um.uText, text * d); gl.uniform1f(um.uLow, low * d); gl.uniform1f(um.uDown, low ? 84 * d : cv.height * .15); gl.uniform3f(um.uB, ...B); gl.uniformMatrix3fv(um.uR, false, R);
    gl.uniform4f(um.uM, px, py, lum, push); gl.uniform4f(um.uNet, ...net); gl.uniform4fv(um.uFl, fl.flat());
    const f = kp.f, sens = kp.d ? kp.sens : 1, aer = 1 - kp.sta, oy = 84.8 + (kp.y - .17) * KU;
    gl.uniform4f(um.uA, kp.x, KZ, 1 - .92 / (.92 - KZ), kp.sta); gl.uniform2f(um.uC, PG.col, PG.rand); gl.uniform4f(um.uRot, Math.cos(kp.rot), Math.sin(kp.rot), kp.x * KU, oy);
    gl.uniform4f(um.uJ, (kp.x + (sens > 0 ? PG.x : -PG.x - PG.w)) * KU, oy + PG.y * KU, PG.w * KU, PG.h * KU); gl.uniform4f(um.uO, f % PG.col, PG.rand - 1 - Math.floor(f / PG.col), sens, clamp(Math.log2(PG.celula[0] / (PG.w * KU * s * d)), 0, 1.5));
    gl.uniform4f(um.uUmb, kp.x + sens * .25 * aer, KZ, .33 + .6 * aer, .46 * (1 - clamp((kp.y - .55) * .6, 0, .55) * aer)); gl.uniform1f(um.uBl, 2.4 * (1 - foc));
    gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!calm) { gl.useProgram(pd); gl.uniform3f(ud.uFit, fx, fy, k); gl.uniform2f(ud.uRes, cv.width, cv.height); gl.uniform2f(ud.uEye, ex, ey); gl.uniform1f(ud.uT, T % 3600); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, narrow ? 34 : 64); }
  };

  const badge = document.getElementById('gol'); let gt = 0;
  const goal = p => { net = [p[0], p[1], 1, 0]; nextFlash = T; if (badge) { badge.classList.add('on'); clearTimeout(gt); gt = setTimeout(() => badge.classList.remove('on'), 1500); } };
  const bounce = k => { const n = 7.5625, d = 2.75; return k < 1 / d ? n * k * k : k < 2 / d ? n * (k -= 1.5 / d) * k + .75 : k < 2.5 / d ? n * (k -= 2.25 / d) * k + .9375 : n * (k -= 2.625 / d) * k + .984375; };
  const step = dt => {
    T += dt; const f = r => Math.min(1, dt * r); portar(dt);
    ex += (mx * .020 - ex) * f(3); ey += (-my * .010 - ey) * f(3); lum += (lumTo - lum) * f(5); push *= Math.exp(-dt * 2.2); foc += (focTo - foc) * f(5.5); if (foc < .004 && !focTo) foc = 0;
    if (net[2] > 0) { net[3] += dt; net[2] = Math.max(0, 1 - net[3] / 1.9); }
    if (!drag) { const k = Math.exp(-dt * 1.3); vx *= k; vy = .28 + (vy - .28) * k; turn(vx * dt, vy * dt); }
    fl.forEach(a => { if (a[2] > 0) a[2] = Math.max(0, a[2] - dt * a[3]); });
    if (T > nextFlash && !calm) { const a = fl.find(a => a[2] <= 0), g = net[2] > .15; if (a) { a[0] = -1100 + Math.random() * 1650; a[1] = 125 + Math.random() * 130; a[2] = .5 + Math.random() * .6; a[3] = 5 + Math.random() * 4; } nextFlash = T + (g ? .05 + Math.random() * .1 : .5 + Math.random() * 1.9); }
    if (!act) { B = HOME.slice(); return; }
    act.t += dt;
    if (act.k === 'sut') {
      const k = Math.min(1, act.t / .78), e = 1 - Math.pow(1 - k, 1.35); focTo = k > .12 ? 1 : 0;
      B = [act.x * e + Math.sin(k * Math.PI) * act.c, .118 + (act.y - .118) * Math.pow(e, .8) + Math.sin(k * Math.PI) * .35, (GOAL.z - 1.35) * e];
      if (k === 1) { goal(project(B)); act = { k: 'plasa', t: 0, x: act.x, y: act.y }; vx *= .2; vy *= .2; }
    } else if (act.k === 'plasa') {
      const k = Math.min(1, act.t / .62); B = [act.x, act.y + (.11 - act.y) * bounce(k), GOAL.z - 1.35 + Math.min(.5, act.t * .5)];
      if (act.t > 1.7) { act = { k: 'revine', t: 0 }; focTo = 0; vy = 2.4; vx = 2; }
    } else {
      const k = Math.min(1, act.t / 1.05); B = [0, .118 + .62 * (1 - bounce(k)), 0]; if (k === 1) act = null;
    }
  };
  const loop = now => {
    raf = 0; if (!vis || document.hidden) { last = 0; return; }
    const dt = last ? Math.min(.05, (now - last) / 1000) : .016;
    if (last) { slow = slow * .92 + (now - last) * .08; if (slow > 22.5 && q > .5) { q = Math.max(.5, q - .17); slow = 16; cool = T + 3; size(); }
      else if (q < 1 && ups < 4 && T > cool && slow < 18.5) { q = Math.min(1, q + .17); ups++; cool = T + 3; size(); } }   // calculatorul s-a eliberat: revine la rezoluția plină
    last = now; step(dt); paint();
    if (!calm || drag || act || kp.d || lum > .01 || Math.abs(vx) + Math.abs(vy - .28) > .05) raf = requestAnimationFrame(loop); else last = 0;
  };
  const go = () => { if (!raf && vis && !document.hidden) raf = requestAnimationFrame(loop); };

  const kick = (dx, dy) => { if (act) return; act = { k: 'sut', t: 0, x: TINTA + clamp(-dx * 3.4, -2.9, 2.9), y: clamp(1.25 - dy * 1.2, .35, 2.05), c: clamp(dx, -1, 1) * .5 }; vx = -15; vy = -dx * 9; plonjeaza(act.x, act.y, act.c); sharp(); go(); };
  const at = e => { const r = hero.getBoundingClientRect(); return [(e.clientX - r.left - cx) / s, (cy - (e.clientY - r.top)) / s]; };
  const free = e => !e.target.closest('a,button,input,label,.auth-card,.copy h1,.copy p');
  let lx = 0, ly = 0;
  EV.addEventListener('pointermove', e => {
    const [a, b] = at(e); mx = clamp((a + cx / s) / (W / s) * 2 - 1, -1, 1); my = clamp(1 - (b + (H - cy) / s) / (H / s) * 2, -1, 1);
    if (drag) { const dx = (a - drag.x) / 180, dy = (drag.y - b) / 180, dt = Math.max(.008, (e.timeStamp - drag.ts) / 1000); turn(dy, dx); vx = clamp(dy / dt, -14, 14); vy = clamp(dx / dt, -14, 14); drag.m += Math.abs(dx) + Math.abs(dy); drag.x = a; drag.y = b; drag.ts = e.timeStamp; }
    if (e.pointerType !== 'touch') { push = Math.min(15, push + Math.hypot(a - lx, b - ly) * .10); px = a; py = b; lumTo = b < 150 ? 1 : 0; } lx = a; ly = b;
    over = !act && free(e) && Math.hypot(a, b) < 186; EV.style.cursor = drag ? 'grabbing' : over ? 'grab' : ''; go();
  }, ON);
  EV.addEventListener('pointerdown', e => { const [a, b] = at(e); if (act || e.button || !free(e) || Math.hypot(a, b) > 186) return; drag = { x: a, y: b, ts: e.timeStamp, m: 0, a: a / 180, b: b / 180 }; if (e.pointerType === 'mouse') { EV.setPointerCapture(e.pointerId); e.preventDefault(); } go(); }, ON);
  EV.addEventListener('pointerup', () => { if (drag && drag.m < .06) kick(drag.a, drag.b); drag = null; EV.style.cursor = ''; }, ON);
  EV.addEventListener('pointercancel', () => { drag = null; }, ON);
  EV.addEventListener('pointerleave', () => { over = false; lumTo = 0; mx = my = 0; }, ON);
  const b = document.getElementById('sut'); if (b) { b.hidden = false; b.onclick = () => kick(Math.random() * 1.5 - .75, Math.random() * 1.4 - .7); }
  /* imaginea focalizată pe poartă vine doar când e nevoie de ea */
  let asked = false; const sharp = () => { if (asked || !meta.d.departe || narrow) return; asked = true; pic('d-departe').then(i => { const u = unit.find(x => x[0] === 'tF'); gl.activeTexture(gl.TEXTURE15); u[1] = tex(i); bindAll(); far = 1; }).catch(() => {}); };
  EV.addEventListener('pointermove', sharp, { once: true, signal: stop.signal }); if (window.requestIdleCallback && !narrow) requestIdleCallback(() => setTimeout(sharp, 2500));

  const io = new IntersectionObserver(e => { vis = e[0].isIntersecting; go(); }), ro = new ResizeObserver(size); io.observe(hero); ro.observe(hero);
  document.addEventListener('visibilitychange', go, ON);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); vis = false; hero.classList.remove('viu'); });
  if (window.__stadion) window.__stadion({ kick, step, paint, set: o => { if ('q' in o) { q = o.q; size(); } if ('R' in o) R = o.R; if ('portar' in o) Object.assign(kp, o.portar); }, get: () => ({ q, portar: kp, text, B, act: act && act.k, foc, far, slow, s, cx, cy }) });   // folosit doar de teste
  turn(.42, -.62); size(); step(.016); paint(); hero.classList.add('viu'); go();
  /* aplicația oprește scena după conectare: fără ascultători, fără buclă, memoria plăcii video eliberată */
  const destroy = () => { vis = false; cancelAnimationFrame(raf); raf = 1; stop.abort(); io.disconnect(); ro.disconnect(); EV.style.cursor = ''; const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); };
  if (window.__stadionGata) window.__stadionGata({ kick, destroy });
}
start().catch(e => console.warn('[stadion]', e && e.message));
})();
