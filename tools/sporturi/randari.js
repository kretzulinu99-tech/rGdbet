/* randari.js — piesele 3D din bara de sus și din containerul de conectare, randate pe placa video:
   mingile (o rotație întreagă, cadru cu cadru), rama de metal, tava meniului, grinda și suprafețele de joc. Pornit de randeaza.mjs. */
(() => {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: false });
  const COMUN = `#version 300 es
precision highp float; precision highp int; out vec4 o; uniform vec2 O; uniform vec2 M; uniform int T; uniform float A;
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float zg(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .5*zg(p)+.25*zg(p*2.03)+.125*zg(p*4.1)+.0625*zg(p*8.2);}
vec3 ies(vec3 c){c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;
  /* ── mingile ── */
  const MINGI = COMUN + `
mat3 rot(vec3 a,float t){a=normalize(a);float c=cos(t),s=sin(t);return mat3(c)+(1.-c)*mat3(a*a.x,a*a.y,a*a.z)+s*mat3(0,a.z,-a.y,-a.z,0,a.x,a.y,-a.x,0);}
float forma(vec3 p){
  if(T==4){vec2 d=vec2(length(p.xz)-.86,abs(p.y)-.27);return min(max(d.x,d.y),0.)+length(max(d,0.))-.07;}
  if(T==5){vec3 r=vec3(1.,.6,.6);float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
  return length(p)-1.;}
/* culoarea (rgb) și relieful (a) într-un punct al suprafeței */
vec4 piele(vec3 q){
  vec3 p=normalize(q),c;float h=0.;
  if(T==0){ const float F=1.618034;float a=-9.,b=-9.;bool pent=false;
    for(int i=0;i<32;i++){vec3 n;float s1=(i&1)==0?1.:-1.,s2=(i&2)==0?1.:-1.;bool P=i<12;
      if(P){int k=i/4;n=normalize(k==0?vec3(0,s1,s2*F):k==1?vec3(s1,s2*F,0):vec3(s2*F,0,s1));}
      else if(i<20){n=normalize(vec3(s1,s2,(i&4)==0?1.:-1.));}
      else{int k=(i-20)/4;float u=1./F;n=normalize(k==0?vec3(s1*u,0,s2*F):k==1?vec3(0,s2*F,s1*u):vec3(s2*F,s1*u,0));}
      float v=dot(p,n)/(P?.9393:.9149);if(v>a){b=a;a=v;pent=P;}else if(v>b)b=v;}
    float m=a-b;h=smoothstep(0.,.05,m)*.045+zg(p*70.)*.0016;c=pent?vec3(.012,.022,.07):vec3(.86,.88,.9);c*=mix(.25,1.,smoothstep(.004,.022,m)); }
  else if(T==1){ float d=min(min(abs(p.x),abs(p.y)),abs(abs(p.z)-.62)*1.15);vec3 g=p*34.;float w=0.;for(int i=0;i<3;i++){g=g.yzx*1.07+3.1;w=max(w,sin(g.x)*sin(g.y)*sin(g.z));}
    float s=smoothstep(.018,.034,d);h=s*(.03+.007*smoothstep(.1,.6,w));c=mix(vec3(.012,.01,.01),vec3(.86,.17,.02)*(.82+.3*zg(p*5.)),s); }
  else if(T==2){ float f=p.z-1.55*(p.x*p.x-p.y*p.y);vec3 G=vec3(-3.1*p.x,3.1*p.y,1.);G-=p*dot(G,p);float d=abs(f)/max(length(G),.2),s=smoothstep(.035,.06,d);
    h=s*.03+s*.012*fbm(p*26.);c=mix(vec3(.82,.86,.8),vec3(.62,.86,.05)*(.72+.5*fbm(p*30.)),s); }
  else if(T==3){ vec3 a=abs(p);float u,v;if(a.x>a.y&&a.x>a.z){u=p.y/a.x;v=p.z/a.x;}else if(a.y>a.z){u=p.z/a.y;v=p.x/a.y;}else{u=p.x/a.z;v=p.y/a.z;}
    u=atan(u)*1.2732;v=atan(v)*1.2732;float m=min(abs(abs(u)-.34),1.-max(abs(u),abs(v)))*.8,s=smoothstep(.006,.03,m);h=smoothstep(0.,.07,m)*.045+zg(p*60.)*.001;
    c=abs(u)<.34?vec3(.93,.68,.03):(u>0.?vec3(.03,.13,.52):vec3(.88,.9,.93));c*=mix(.3,1.,s); }
  else if(T==4){ c=vec3(.006,.007,.009);if(abs(q.y)<.25){vec2 g=vec2(atan(q.z,q.x)*15.,q.y*15.);h=.02*smoothstep(-.1,.4,sin(g.x+g.y)*sin(g.x-g.y));}
    else{float r=length(q.xz);h=.02*smoothstep(.02,.05,abs(r-.66));float e=smoothstep(.62,.6,r);vec2 k=q.xz*rot(vec3(0,1,0),0.)[0].x;float st=cos(atan(k.y,k.x)*5.)*.13+.36;c=mix(c,mix(vec3(.02,.19,.6),vec3(.95,.72,.05),smoothstep(st+.015,st-.015,r)),e);} }
  else if(T==5){ float an=atan(q.z,q.y),r=length(q.yz),s=smoothstep(.012,.03,abs(sin(an*2.))*r*.5);h=s*.03+.006*zg(q*46.);c=vec3(.33,.1,.035)*(.75+.5*fbm(q*9.));
    float b=smoothstep(.03,.02,abs(abs(q.x)-.6)-.045);c=mix(c,vec3(.9),b);c*=mix(.35,1.,s);
    if(q.y>0.&&abs(q.x)<.36&&abs(q.z)<.1){float l=smoothstep(.022,.012,abs(q.z));for(int i=-3;i<=3;i++)l=max(l,smoothstep(.024,.014,abs(q.x-float(i)*.1))*smoothstep(.095,.085,abs(q.z)));c=mix(c,vec3(.93,.93,.9),l);h+=l*.04;} }
  else { float f=p.z-1.55*(p.x*p.x-p.y*p.y);vec3 G=vec3(-3.1*p.x,3.1*p.y,1.);G-=p*dot(G,p);float d=abs(f)/max(length(G),.2);c=vec3(.88,.86,.81)*(.93+.1*zg(p*8.));h=.004*zg(p*50.);
    float t=fract(atan(p.y,p.x)*9.55),st=smoothstep(.115,.1,abs(d-.0))*smoothstep(.02,.035,d)*smoothstep(.17,.12,abs(t-.5-(d-.05)*1.6));c=mix(c,vec3(.72,.03,.04),st);c*=mix(.55,1.,smoothstep(.006,.016,d));h+=st*.03; }
  return vec4(c,h);}
void main(){ vec4 S=vec4(0);
  mat3 R=T==4?rot(vec3(1,0,.25),.95)*rot(vec3(0,1,0),A):T==5?rot(vec3(0,0,1),.55)*rot(vec3(0,1,0),.35)*rot(vec3(1,0,0),A):rot(vec3(0,0,1),.38)*rot(vec3(1,0,0),.32)*rot(vec3(0,1,0),A);mat3 I=transpose(R);
  for(int k=0;k<16;k++){ vec2 u=((gl_FragCoord.xy-O-.5+(vec2(k&3,k>>2)+.5)/4.)/M*2.-1.)*1.045;float t=0.;bool ok=false;vec3 p;
    for(int i=0;i<48;i++){p=I*vec3(u,2.-t);float d=forma(p);if(d<.0008){ok=true;break;}t+=d;if(t>4.)break;}
    if(!ok)continue; vec2 e=vec2(.004,0);vec3 n=normalize(vec3(forma(p+e.xyy)-forma(p-e.xyy),forma(p+e.yxy)-forma(p-e.yxy),forma(p+e.yyx)-forma(p-e.yyx)));
    vec4 c=piele(p);e.x=.007;vec3 g=vec3(piele(p+e.xyy).a,piele(p+e.yxy).a,piele(p+e.yyx).a)-c.a;g/=e.x;n=normalize(n-1.1*(g-n*dot(g,n)));vec3 N=R*n,L=normalize(vec3(-.5,.78,.62)),V=vec3(0,0,1),H=normalize(L+V),r=reflect(-V,N);
    float lum=max(dot(N,L),0.),lu=T==2?.02:T==4?.35:.5,pu=T==1?34.:T==4?50.:80.,fr=pow(1.-max(N.z,0.),4.);
    vec3 q=c.rgb*(vec3(1.,.97,.92)*lum*2.5+mix(vec3(.05,.07,.12),vec3(.34,.42,.56),N.y*.5+.5));
    q+=lu*pow(max(dot(N,H),0.),pu)*1.5*vec3(1.,.98,.95);q+=lu*.45*smoothstep(.55,.95,r.y)*smoothstep(.1,.6,r.z+.4);                       // softbox de sus
    q+=vec3(.25,.75,1.4)*pow(max(dot(N,normalize(vec3(.85,-.25,-.1))),0.),3.)*.75;q+=fr*vec3(.35,.5,.7)*.5;q*=mix(.5,1.,smoothstep(-1.,.1,N.y));
    S+=vec4(q,1.); }
  o=S.a>0.?vec4(ies(S.rgb/S.a*.62),S.a/16.):vec4(0);}`;
  /* ── metalul: o hartă de înălțimi în pixeli CSS, luminată din stânga-sus, cu umbre purtate ── */
  const METAL = COMUN + `
uniform vec2 D;                                                                  // mărimea în pixeli CSS
float mx(float a,float b){float h=max(4.-abs(a-b),0.)/4.;return max(a,b)+h*h;}
float tes(vec2 p,vec2 b,float c,float r){p=abs(p)-b;return mx(mx(p.x,p.y),(p.x+p.y+c)*.7071);}
float cut(vec2 p,vec2 b,float r){p=abs(p)-b+r;return length(max(p,0.))+min(max(p.x,p.y),0.)-r;}
float rot3(float d,float w){float x=clamp(-d/w,0.,1.);return sqrt(1.-(1.-x)*(1.-x));}
float surub(vec2 p){float l=length(p);if(l>7.)return 0.;vec2 q=abs(p);float hx=max(q.x*.866+q.y*.5,q.y)-2.3;return -1.6*smoothstep(7.,6.2,l)+(l<5.6?3.*rot3(l-5.6,2.4)-2.6*smoothstep(.4,-.4,hx):0.);}
/* T: 10 rama containerului, 11 tava meniului, 12 grinda. Întoarce înălțimea și acoperirea */
float al;
float H(vec2 p){ al=1.;
  if(T==10){ vec2 c=vec2(150.,150.),q=p-c;float d=tes(q,vec2(144.,140.)-0.,30.,5.);al=smoothstep(.5,-.5,d);float h=9.*rot3(d,6.);
    vec2 a=vec2(0.,(74.-62.)*.5-0.);                                                       // ecranul: 22 px lateral, 74 sus, 62 jos (față de marginea piesei)
    vec2 qe=p-vec2(150.,10.+74.+(280.-74.-62.)*.5);float e=tes(qe,vec2(144.-22.,(280.-74.-62.)*.5),16.,4.);
    h+=1.6*smoothstep(2.5,0.,abs(d+11.))*-1.*step(e,60.);
    float lat=smoothstep(.0,3.,cut(p-vec2(150.,10.+38.),vec2(98.,24.),9.));h=mix(h-7.,h,lat);float jos=smoothstep(0.,3.,cut(p-vec2(150.,290.-31.),vec2(98.,18.),7.));h=mix(h-7.,h,jos);
    h=mix(h,2.+3.*rot3(e-0.,5.),smoothstep(9.6,9.,e));al*=1.-smoothstep(9.2,8.6,e)*smoothstep(5.,5.6,e);al*=smoothstep(-.4,.4,e);
    vec2 s=vec2(abs(q.x)-118.,0.);h+=surub(vec2(s.x,p.y-48.))+surub(vec2(s.x,p.y-259.));return h; }
  if(T==11){ float d=cut(p-D*.5,D*.5-1.,13.);al=smoothstep(.5,-.5,d);float h=3.2*rot3(d,3.);h-=9.*smoothstep(-3.,-6.5,d);return h+6.; }
  float y=p.y;float h=8.*rot3(min(y-0.,72.-y)*-1.,5.);h-=3.*(smoothstep(9.,11.,y)-smoothstep(59.,61.,y));vec2 s=vec2(mod(p.x+160.,320.)-160.,0.);float z=abs(s.x);h-=1.8*smoothstep(1.6,.4,z);
  if(y>10.&&y<60.){vec2 k=floor(p/2.5);float w=mod(k.x+k.y,4.);h+=w<2.?.42*sin(fract(p.x/2.5)*3.1416):.42*sin(fract(p.y/2.5)*3.1416);}
  return h+surub(vec2(z-13.,y-19.))+surub(vec2(z-13.,y-53.)); }
vec3 mediu(vec3 r){float s=r.y;return mix(vec3(.05,.065,.09),vec3(.42,.5,.62),smoothstep(-.5,.9,s))+vec3(1.5,1.55,1.6)*smoothstep(.55,.8,dot(r,normalize(vec3(-.35,.75,.55))))*.8+vec3(.1,.35,.6)*smoothstep(.6,1.,dot(r,normalize(vec3(.8,-.45,.3))));}
void main(){ vec4 S=vec4(0);
  for(int k=0;k<9;k++){ vec2 p=(gl_FragCoord.xy-O-.5+(vec2(k%3,k/3)+.5)/3.)/M*D;p.y=D.y-p.y;float h=H(p),a=al;
    float zid=0.;if(T==10&&a<.5){float d=tes(p-vec2(150.,150.),vec2(144.,140.),30.,5.);if(d>-.5){float dj=tes(p-vec2(150.,159.),vec2(144.,140.),30.,5.);if(dj<.5){zid=1.;}}}
    if(zid>0.){float dj=tes(p-vec2(150.,159.),vec2(144.,140.),30.,5.);vec3 c=mix(vec3(.012,.015,.022),vec3(.09,.11,.14),smoothstep(-9.,0.,dj)*.6)+vec3(.35,.42,.5)*smoothstep(-1.6,-.4,dj)*smoothstep(.4,-.2,dj)*.5;S+=vec4(c,1.);continue;}
    if(a<=0.)continue; vec2 e=vec2(.35,0);vec3 n=normalize(vec3(-(H(p+e.xy)-H(p-e.xy)),(H(p+e.yx)-H(p-e.yx)),.7));
    bool lateral=T==10&&(p.x<26.||p.x>274.)&&p.y>84.&&p.y<228.;float per=T==12?0.:(zg(vec3(lateral?p.x*4.:p.y*4.,3.,1.))-.5)*.55+(zg(vec3(lateral?p.x*1.3:p.y*1.3,8.,1.))-.5)*.35;
    vec3 V=vec3(0,0,1),r=reflect(-V,normalize(n+vec3(0.,per*.10,0.)));vec3 baza=vec3(.17,.195,.24);bool adanc=(T==10&&(cut(p-vec2(150.,48.),vec2(98.,24.),9.)<-1.||cut(p-vec2(150.,259.),vec2(98.,18.),7.)<-1.))||(T==11&&cut(p-D*.5,D*.5-1.,13.)<-5.);
    if(T==12&&p.y>10.&&p.y<60.)baza=vec3(.05,.058,.075);if(adanc)baza=vec3(.012,.015,.022);
    float um=1.;vec2 pas=vec2(-.42,-.72);for(int i=1;i<=14;i++){float t=float(i)*.9;um=min(um,1.-clamp((H(p+pas*t)-h-t*.95)*.45,0.,1.));}
    float ao=0.;for(int i=0;i<8;i++){float g=float(i)*.785;ao+=clamp((H(p+vec2(cos(g),sin(g))*4.)-h)*.12,0.,.6);}ao=1.-ao/8.;
    vec3 L=normalize(vec3(-.42,.72,.62));float df=max(dot(n,L),0.);vec3 c=baza*mediu(r)*(1.+per)*mix(.42,1.,um)+baza*df*.55*um;c+=vec3(1.)*pow(max(dot(n,normalize(L+V)),0.),60.)*.55*um;c*=ao;
    if(T!=11)c*=mix(1.08,.72,clamp(p.y/D.y,0.,1.));S+=vec4(c*a,a); }
  o=S.a>0.?vec4(ies(S.rgb/S.a*.66),S.a/9.):vec4(0);}`;
  /* ── suprafețele de joc, câte una pe rând: iarbă, parchet, ciment, sală, gheață ── */
  const TEREN = COMUN + `uniform vec2 D;
void main(){vec3 S=vec3(0);for(int k=0;k<9;k++){vec2 p=(gl_FragCoord.xy-O-.5+(vec2(k%3,k/3)+.5)/3.)/M*D;p.y=D.y-p.y;vec3 c;float n=fbm(vec3(p*.3,1.)),l=smoothstep(.9,.3,abs(p.x-D.x*.5));
  if(T==20){float b=step(.5,fract(p.x/52.));c=mix(vec3(.05,.24,.05),vec3(.075,.33,.07),b)*(.6+.85*zg(vec3(p.x*2.2,p.y*.8,2.)));c=mix(c,vec3(.85),l*.85);}
  else if(T==21){float r=floor(p.y/6.),x=p.x+r*37.,q=floor(x/62.);c=vec3(.62,.34,.13)*(.75+.4*h1(vec3(q,r,1.)))*(.85+.3*zg(vec3(x*.12,p.y*2.5,q)));c*=mix(.45,1.,smoothstep(0.,.7,min(fract(p.y/6.)*6.,fract(x/62.)*62.)));c=mix(c,vec3(.9),l*.9);}
  else if(T==22){c=vec3(.03,.16,.42)*(.85+.35*zg(vec3(p*3.,1.)));c=mix(c,vec3(.92),max(l,smoothstep(1.,.5,abs(p.y-23.))));}
  else if(T==23){c=mix(vec3(.85,.3,.07),vec3(.05,.3,.32),step(D.x*.5-90.,p.x)*step(p.x,D.x*.5+90.)*0.)*(.9+.2*zg(vec3(p*2.,1.)));c=mix(c,vec3(.95),max(l,smoothstep(1.,.4,abs(abs(p.x-D.x*.5)-90.))));}
  else{c=vec3(.62,.78,.9)*(.86+.22*n);float z=abs(sin(p.x*.13+sin(p.y*.4)*1.6+n*6.));c+=.12*smoothstep(.03,0.,z);c=mix(c,vec3(.75,.04,.05),smoothstep(1.7,1.1,abs(p.x-D.x*.5)));c=mix(c,vec3(.03,.16,.62),smoothstep(1.9,1.3,abs(abs(p.x-D.x*.5)-95.)));}
  float g=p.y/D.y;c*=mix(.55,1.15,smoothstep(0.,.55,g));c+=.10*exp(-pow((g-.42)*7.,2.));S+=c;}o=vec4(ies(S/9.*.42),1.);}`;
  const VS = '#version 300 es\nvoid main(){o_;}'.replace('o_;', 'gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),0.,1.);');
  const prog = f => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
  const B = {}, ia = n => B[n] || (B[n] = prog({ MINGI, METAL, TEREN }[n]));
  gl.bindVertexArray(gl.createVertexArray()); gl.enable(gl.SCISSOR_TEST);
  /* desenează o listă de celule într-o imagine; fiecare celulă pe felii, ca placa video să nu fie ținută prea mult */
  window.randeaza = (w, h, celule) => {
    const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.viewport(0, 0, w, h); gl.scissor(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    for (const c of celule) { const p = ia(c.p), u = n => gl.getUniformLocation(p, n), y = h - c.y - c.h; gl.useProgram(p); gl.uniform2f(u('O'), c.x, y); gl.uniform2f(u('M'), c.w, c.h); gl.uniform1i(u('T'), c.t); gl.uniform1f(u('A'), c.a || 0); if (c.d) gl.uniform2f(u('D'), ...c.d);
      for (let k = 0; k < c.h; k += 48) { gl.scissor(c.x, y + k, c.w, Math.min(48, c.h - k)); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); } }
    const d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); let s = ''; for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode.apply(null, d.subarray(i, i + 32768));
    gl.deleteTexture(t); gl.deleteFramebuffer(f); return JSON.stringify([w, h, btoa(s)]);
  };
  window.ok = 1;
})();
