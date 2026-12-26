/* holo.js — randare offline (WebGL2, cu acumulare): proiectorul de holograme pe punctul de la 11 metri, gazon fir cu fir, poarta, panourile LED și tribunele.
   Două treceri: „plate” = stadionul sub nocturnă; „lumina” = numai lumina hologramei pe iarbă, pe var și pe proiector (se colorează apoi din CSS). */
const cv=document.createElement('canvas');document.body.append(cv);
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true});
['EXT_color_buffer_float','EXT_float_blend','OES_texture_float_linear'].forEach(e=>gl.getExtension(e));
const F=1200,D0=.92,HC=.24,GOAL=-11,LED=-15.5,STD=-39,RD=.098,YD=.010;
/* hologramă: dreptunghi luminos vertical, centrat deasupra proiectorului */
const HW=.25,H0=.105,H1=.44;
const HEAD=`#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
const float F=${F}.,D0=${D0},HC=${HC},PI=3.14159265,RD=${RD},YD=${YD.toFixed(3)},HD=.0265;
uniform vec2 uLens; uniform float uZf; uniform vec4 uView; uniform vec2 uJit;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h33(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec4 proj(vec3 P){float w=D0-P.z,D=D0-uZf;vec2 e=vec2(uLens.x,HC+uLens.y);
 vec2 Q=vec2(e.x*w+(P.x-e.x)*D,(e.y-HC)*w+(P.y-e.y)*D)*F/D;Q.y+=HC*F/D0*w;
 vec2 c=vec2(uView.y-uView.x,uView.z-uView.w)*.5,h=vec2(uView.y+uView.x,uView.z+uView.w)*.5;
 const float n=.14,f=260.;return vec4((Q-c*w)/h+uJit*w,(f+n)/(f-n)*w-2.*f*n/(f-n),w);}
`;
const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,HEAD+s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x)+'\n'+s.slice(0,200));return x};
const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
 const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}return{p,u}};
const FS='void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,.99999,1);}';
const tex=(w,h,i,f,t,flt=gl.NEAREST,d=null)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,i,w,h,0,f,t,d);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,flt);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return x};
const fbo=(c,d)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);if(c)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,c,0);if(d)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,d,0);if(!c){gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}const s=gl.checkFramebufferStatus(gl.FRAMEBUFFER);if(s!==gl.FRAMEBUFFER_COMPLETE)throw new Error('fbo '+s);return f};
const bind=(pr,n,t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(pr.u[n],i)};

/* ── nocturna: două instalații în spatele porții, două în spatele camerei, plus cerul ── */
const nrm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)};
const LIGHTS=[{d:nrm([-.62,.50,-.78]),c:[1.0,.985,.95],e:1.75,n:3},{d:nrm([.70,.46,-.72]),c:[1.0,.985,.95],e:2.05,n:3},{d:nrm([-.72,.62,.66]),c:[.96,.98,1.],e:.34,n:1},{d:nrm([.62,.66,.70]),c:[.96,.98,1.],e:.42,n:2}];
const SKY={c:[.13,.27,.56],e:.62,n:4};
const SLOTS=[];{const all=[...LIGHTS.flatMap((l,i)=>Array(l.n).fill(i)),...Array(SKY.n).fill(4)],N=all.length;for(let i=0;i<N;i++)SLOTS.push(all[(i*5)%N]);}

/* ── tribunele, acoperișul și luminile, clare; se estompează apoi cu discul diafragmei ── */
const BG=`
const vec3 OFS=vec3(0.,0.,${(-44-STD).toFixed(1)});
float sdr(vec2 p,out vec2 q){vec2 c=vec2(0,36),b=vec2(48,80);float r=26.;vec2 a=abs(p-c)-(b-r);q=a;return length(max(a,0.))+min(max(a.x,a.y),0.)-r;}
float peri(vec2 p){vec2 q;sdr(p,q);vec2 s=sign(p-vec2(0,36));float v;if(q.x>0.&&q.y>0.)v=22.+26.*atan(q.x,q.y);else if(q.y>0.)v=22.+q.x;else v=22.+26.*1.5708-q.y;return v*s.x*1.+(s.y>0.?400.:0.);}
vec3 crowd(float s,float r,float t){float row=floor(r);s+=mod(row,2.)*.25;vec2 id=vec2(floor(s/.52),row),g=vec2(fract(s/.52),fract(r));vec3 k=h33(id+17.),m=h33(id*1.7+91.);
 float sec=smoothstep(.42,.62,vn(vec2(s*.045,row*.07)+3.));
 vec3 c=k.x<.34?vec3(.03,.10,.42):k.x<.52?vec3(.62,.66,.72):k.x<.68?vec3(.035,.04,.06):k.x<.78?vec3(.45,.05,.05):k.x<.90?vec3(.16,.19,.24):vec3(.62,.44,.08);
 c=mix(c,k.y<.8?vec3(.02,.12,.55):vec3(.75,.8,.88),sec*.8);c*=.55+.75*m.x;
 vec3 o=vec3(.012,.016,.03);float tor=step(abs(g.x-.5),.40)*step(g.y,.62);if(k.z<.94){o=mix(o,c,tor);float hd=length((g-vec2(.5+.12*(m.y-.5),.74))*vec2(1.,1.35));o=mix(o,mix(vec3(.62,.38,.26),vec3(.28,.15,.09),step(.75,m.z))*(.7+.5*m.y),step(hd,.19));if(m.z>.86)o=mix(o,vec3(.6,.37,.25),step(abs(abs(g.x-.5)-.34),.07)*step(.5,g.y));}
 float ai=abs(fract(s/13.)-.5)*13.;o=mix(vec3(.10,.11,.13),o,smoothstep(.55,.6,ai));
 return o;}
vec4 stadium(vec3 ro,vec3 rd,out float lamp){ro+=OFS;lamp=0.;float hd=length(rd.xz);vec3 col=vec3(0);float t=8./hd,dt=.3/hd;vec2 q;float Dp=sdr((ro+rd*t).xz,q);
 vec3 sky=mix(vec3(.020,.050,.130),vec3(.004,.010,.032),smoothstep(.10,.55,rd.y));
 for(int i=0;i<620;i++){t+=dt;vec3 P=ro+rd*t;float D=sdr(P.xz,q);
  if(D>0.){float s=peri(P.xz);
   if(D<27.&&P.y<1.3+.46*D){if(D<.35&&P.y<1.3){col=vec3(.03,.045,.09);return vec4(mix(col,vec3(.035,.06,.12),.25),t);}
     float r=D/.82;vec3 c=crowd(s,r,t);float L=mix(.34,.10,smoothstep(1.,24.,D))*(.65+.7*vn(vec2(s*.12,D*.2)));c*=L;
     float vom=step(abs(fract(s/26.)-.5)*26.,1.5)*step(abs(D-12.),1.3);c=mix(c,vec3(.8,.52,.27)*(.4+.6*step(D,12.)),vom);
     vec2 id=floor(vec2(s/.52,r));if(h21(id+5.5)<.0050)c+=vec3(2.4,2.8,3.6)*(.4+1.4*h21(id+9.1))*step(length(fract(vec2(s/.52,r))-.5),.35);
     return vec4(mix(c,vec3(.024,.055,.135),1.-exp(-t/170.)),t);}
   if(D>27.){vec3 c=vec3(.018,.024,.045);if(P.y<17.4){float w=abs(fract(s/7.)-.5)*7.;c+=vec3(1.3,.85,.42)*step(w,.4)*step(abs(P.y-15.3),.16);c+=vec3(.03,.05,.1)*step(abs(P.y-14.4),.5);return vec4(c,t);}return vec4(sky,1e4);}
   if(Dp<=13.&&D>13.){float y=P.y;if(y>14.55&&y<15.35){float g=mod(s,19.6),k=floor(g/2.45);if(k<6.&&length(vec2(mod(g,2.45)-1.225,(y-14.95)*1.3))<.36){lamp=1.;return vec4(vec3(1.,.98,.93)*62.*(.6+.8*h21(vec2(floor(s/2.45),3.))),t);}return vec4(vec3(.03,.036,.05),t);}
     if(y>=15.35&&y<16.5)return vec4(mix(vec3(.05,.07,.12),vec3(.05,.55,1.05),step(abs(y-15.9),.16)),t);}
   if(D>13.&&D<29.){float yr=15.2+.125*(D-13.);if(P.y>yr-.02&&P.y<yr+.6){float tr=step(abs(fract(s/3.5)-.5)*3.5,.12)+step(abs(fract(D/2.7)-.5)*2.7,.09);return vec4(mix(vec3(.022,.028,.045),vec3(.07,.085,.12),min(tr,1.))*(1.6-.045*D),t);}}
  }Dp=D;if(P.y>17.5&&D<13.)break;}
 return vec4(sky,1e4);}
`;
const pMatte=prog(FS,BG+`out vec4 o;uniform vec2 uRes;
void main(){vec3 s=vec3(0);for(int i=0;i<4;i++){vec2 j=vec2(float(i&1),float(i>>1))*.5+.25;vec2 px=(floor(gl_FragCoord.xy)+j)/uRes;vec2 X=vec2(mix(-uView.x,uView.y,px.x),mix(-uView.w,uView.z,px.y));
 vec3 rd=vec3(X.x/F,(X.y-HC*F/D0)/F,-1);float l;s+=rd.y<-.012?vec3(.02,.045,.03):stadium(vec3(0,HC,D0),rd,l).rgb;}o=vec4(s*.25,1);}`);
const pDisc=prog(FS,`out vec4 o;uniform sampler2D uT;uniform vec2 uRes;uniform float uR,uK;void main(){vec3 s=vec3(0);float W=0.;for(int i=0;i<40;i++){float k=(float(i)+uK)/40.,r=sqrt(k),a=(float(i)+uK)*2.399963+uK*17.;vec2 d=r*vec2(cos(a),sin(a));float w=.80+.42*r*r*r*r;s+=texture(uT,(gl_FragCoord.xy+d*uR)/uRes).rgb*w;W+=w;}o=vec4(s/W,1);}`);
const pAdd=prog(FS,`out vec4 o;uniform sampler2D uT;uniform float uW;void main(){vec4 c=texelFetch(uT,ivec2(gl_FragCoord.xy),0);o=vec4(min(c.rgb,vec3(2e3)),c.a)*uW;}`);
const pBack=prog(FS,`out vec4 o;uniform sampler2D uT;uniform vec2 uRes;void main(){o=vec4(texture(uT,gl_FragCoord.xy/uRes).rgb,1);}`);

/* ── iluminarea comună: lumină îndepărtată (uL) sau un punct de pe hologramă (uLp, w=1) sau de pe inelul LED (w=2) ── */
const LIT=`
uniform vec3 uL,uC;uniform vec4 uLp;uniform float uSun;uniform sampler2D uSh;uniform vec4 uBox;
vec3 dirL(vec3 P,out float a){if(uLp.w<.5){a=1.;return uL;}vec3 d=uLp.xyz-P;float q=dot(d,d);d/=sqrt(q);a=uLp.w>1.5?exp(-sqrt(q)*17.)/(q+.0006):(.35+.65*abs(d.z))/(q+.0004);return d;}
/* umbra proiectorului: cilindru scund */
float discSh(vec3 P,vec3 L,float dmax){float a=dot(L.xz,L.xz),b=dot(P.xz,L.xz),c=dot(P.xz,P.xz)-RD*RD,q=b*b-a*c;if(q<=0.||a<1e-6)return 1.;q=sqrt(q);float t2=(-b+q)/a;if(t2<=0.)return 1.;float t=max((-b-q)/a,0.);return t<dmax&&P.y+L.y*t<YD+HD?0.:1.;}
float shd(vec3 P,vec3 L,float bias){if(uLp.w>1.5)return 1.;vec2 h=uLp.w>.5?uLp.xz+(P.xz-uLp.xz)*uLp.y/max(uLp.y-P.y,.004):P.xz-L.xz/L.y*P.y;vec2 g=(h-uBox.xy)/uBox.zw;vec2 e=min(g,1.-g);float k=smoothstep(0.,.10,min(e.x,e.y));if(k<=0.)return .60;float d=texture(uSh,g).r;return mix(.60,(1.-d)*.08>P.y+bias?0.:1.,k);}
`;
const VB=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aT;`;
const pShadow=prog(VB+`uniform vec3 uL;uniform vec4 uLp,uBox;void main(){vec2 h=uLp.w>.5?uLp.xz+(aP.xz-uLp.xz)*uLp.y/max(uLp.y-aP.y,.004):aP.xz-uL.xz/uL.y*aP.y;vec2 g=(h-uBox.xy)/uBox.zw;gl_Position=vec4(g*2.-1.,(1.-aP.y/.08)*2.-1.,1);}`,`void main(){}`);
const pGrass=prog(VB+`out vec3 P,N;out vec2 T;out float S;void main(){P=aP;N=aN;T=aT;S=h11(aT.y*255.+float(gl_VertexID/9)*.013);gl_Position=proj(aP);}`,LIT+`
in vec3 P,N;in vec2 T;in float S;out vec4 o;uniform vec3 uAmb;
void main(){vec3 n=normalize(N),v=normalize(vec3(uLens.x,HC+uLens.y,D0)-P);if(dot(n,v)<0.)n=-n;
 float a=T.y,b=fract(a*7.31+S*3.1);vec3 al=mix(vec3(.024,.054,.012),vec3(.062,.112,.026),a);if(b>.90)al=mix(al,vec3(.17,.155,.06),.7);if(b<.10)al*=vec3(.7,.85,.9);
 al*=mix(vec3(.42,.36,.40),vec3(1.),smoothstep(0.,.55,T.x));al=mix(al,al*vec3(1.35,1.2,.8),smoothstep(.8,1.,T.x)*.5);
 vec3 tr=al*vec3(1.25,1.6,.6);
 /* varul: punctul de la 11 metri, stropit de sus, deci mai alb spre vârful firului */
 float rr=length(P.xz)+(S-.5)*.016+(vn(P.xz*90.)-.5)*.012,va=smoothstep(.152,.134,rr)*mix(.35,1.,smoothstep(.05,.7,T.x))*step(.10,fract(S*5.7+a));
 al=mix(al,vec3(.66,.68,.66)*(.8+.2*S),va);tr=mix(tr,vec3(.30,.32,.27),va);
 float k;vec3 L=dirL(P,k);float vis=shd(P,L,.0011)*discSh(P,L,9.)*k,nl=dot(n,L);
 vec3 c=vis*uC*(nl>0.?al*nl:tr*-nl)/PI;
 if(uSun>.5&&nl>0.){vec3 h=normalize(L+v);float nh=max(dot(n,h),0.),al2=.060,d=nh*nh*(al2-1.)+1.,D=al2/(PI*d*d),fr=.04+.96*pow(1.-max(dot(h,v),0.),5.);c+=vis*uC*vec3(.95,1.,.88)*nl*D*fr*.25*.62/max(.18,dot(n,v));}
 c+=al*uAmb*T.x*T.x;
 o=vec4(c,1);}`);
/* roua: picături lângă vârful firelor */
const pDew=prog(`layout(location=0)in vec4 aD;out float K;out vec3 P;uniform float uKp;void main(){P=aD.xyz;vec4 q=proj(P);gl_Position=q;float d=2.*aD.w*F/q.w*uKp;gl_PointSize=max(d,1.);K=min(d*d,1.);}`,LIT+`
in float K;in vec3 P;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float k;vec3 L=dirL(P,k);vec3 v=normalize(vec3(0,HC,D0)-P);
 /* o picătură arată fiecare lampă de două ori: mică și clară la suprafață, mai largă prin refracție, pe partea opusă */
 float bk=max(dot(L,-v),0.);float vis=shd(P,L,.004)*k;o=vec4(uC*vis*K*(.030+.34*bk*bk)*(1.-r*r),1);}`);
/* terenul din depărtare, porțile, panourile */
const pGround=prog(`out vec3 P;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);P=vec3(mix(-80.,80.,q.x),0.,mix(.62,${STD}.+.1,q.y));gl_Position=proj(P);}`,LIT+`
in vec3 P;out vec4 o;uniform vec3 uFar;uniform float uLed;
float ln(float d,float w){return 1.-smoothstep(w*.5,w*.5+.02,abs(d));}
float bx(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}
void main(){float w=D0-P.z;float far=smoothstep(3.4,5.0,w);float k;vec3 L=dirL(P,k);
 vec3 near=vec3(.012,.016,.006)*uC*max(L.y,0.)*k/PI*discSh(P,L,9.);
 vec2 p=P.xz;float st=smoothstep(-.18,.18,sin((p.y+1.2)*PI/2.75)),n=vn(p*vec2(9.,5.))*.5+vn(p*vec2(31.,17.))*.5;
 vec3 al=uFar*mix(.78,1.20,st)*(.72+.56*n)*(.86+.28*vn(p*.6));
 float l=max(max(ln(p.y-(${GOAL}.),.12),ln(bx(vec2(p.x,p.y-((${GOAL}.)+2.75)),vec2(9.16,2.75)),.12)),ln(bx(vec2(p.x,p.y-((${GOAL}.)+8.25)),vec2(20.16,8.25)),.12));if(p.y<(${GOAL}.)-.06)l=0.;
 al=mix(al,vec3(.62,.66,.62),l*.85);
 float bk=L.z<0.?1.35:.85;
 vec3 c=al*uC*max(L.y,0.)*k*bk/PI;
 /* lumina panourilor LED întinsă pe iarbă */
 float dl=abs(p.y-(${LED}));c+=uLed*vec3(.02,.30,.62)*(al*1.6+.012)*exp(-dl*.42)*(.75+.5*vn(vec2(p.x*.35,2.)));
 o=vec4(mix(near,c,far),1);}`);
const pBoard=prog(`out vec2 U;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);U=vec2(mix(-40.,40.,q.x),q.y);gl_Position=proj(vec3(U.x,mix(.03,1.02,q.y),${LED}));}`,`in vec2 U;out vec4 o;uniform sampler2D uT;uniform float uE;void main(){float fr=step(.05,U.y)*step(U.y,.95)*step(.02,fract(U.x/6.)*6.);vec3 c=pow(texture(uT,vec2(fract(U.x/24.+.18),1.-U.y)).rgb,vec3(2.2));o=vec4(mix(vec3(.02,.026,.04),c*uE,fr),1);}`);
const pGoal=prog(`out vec3 Q;flat out int K;void main(){int i=gl_InstanceID;vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);float z=(${GOAL}.),xg=0.;vec3 P;K=i;
 if(i==0)P=vec3(xg-3.72+.12*q.x,2.5*q.y,z);else if(i==1)P=vec3(xg+3.60+.12*q.x,2.5*q.y,z);else if(i==2)P=vec3(xg-3.72+7.44*q.x,2.44+.12*q.y,z);
 else if(i==3)P=vec3(xg-3.66+7.32*q.x,mix(2.46,2.30,q.y),mix(z,z-1.1,q.y)); else if(i==4)P=vec3(xg-3.66+7.32*q.x,mix(2.30,0.,q.y),mix(z-1.1,z-2.1,q.y));
 else{float s=i==5?-1.:1.;P=vec3(xg+3.66*s,2.38*q.y,z-mix(0.,mix(2.05,1.1,q.y),q.x));}
 Q=P;gl_Position=proj(P);}`,`in vec3 Q;flat in int K;out vec4 o;uniform vec3 uC;
float g(float x,float w){return step(abs(fract(x/.12)-.5)*.12,w);}
void main(){if(K<=2){float u=K==2?(Q.y-2.44)/.12:K==0?(Q.x+3.72)/.12:(Q.x-3.60)/.12;float sh=.35+.65*sqrt(max(0.,1.-pow(u*2.-1.,2.)));o=vec4(vec3(.80,.83,.86)*sh*uC*.30,1);return;}
 float a=K==4?max(g(Q.x,.0045),g(length(vec2(Q.y,Q.z+12.1)),.0045)):K==3?max(g(Q.x,.0045),g(Q.z,.0045)):max(g(Q.z,.0045),g(Q.y,.0045));if(a<.5)discard;o=vec4(vec3(.72,.76,.82)*uC*.22,1);}`);
/* ── proiectorul: corp de revoluție din metal eloxat, inel LED, lentilă ── */
const pProj=prog(`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in float aM;out vec3 P,N;flat out int M;void main(){P=aP;N=aN;M=int(aM+.5);gl_Position=proj(aP);}`,BG+LIT+`
in vec3 P,N;flat in int M;out vec4 o;uniform float uRnd,uLum;
void main(){vec3 n=normalize(N),v=normalize(vec3(uLens.x,HC+uLens.y,D0)-P);vec3 h=h33(gl_FragCoord.xy+uRnd*311.),h2=h33(gl_FragCoord.yx*1.3+uRnd*173.);
 float r=length(P.xz);vec3 ra=vec3(P.x,0,P.z)/max(r,1e-4),ta=vec3(-ra.z,0,ra.x);
 /* strunjire concentrică: reflexia se întinde pe rază */
 float rug=M==1?.035:M==2?.16:M==3?.004:.3;float gg=sqrt(-2.*log(max(h.x,1e-4)))*cos(6.2831*h.y),g2=sqrt(-2.*log(max(h2.x,1e-4)))*cos(6.2831*h2.y);
 float zg=M==2?(vn(vec2(r*5200.,1.))-.5)*.05:0.;vec3 nn=normalize(n+ra*(gg*rug+zg)+ta*g2*rug*(M==2?.22:1.));if(dot(nn,v)<.02)nn=n;
 vec3 R=reflect(-v,nn);float nv=max(dot(nn,v),0.),fz=pow(1.-nv,5.);
 vec3 F0=M==1?vec3(.56,.58,.62):M==2?vec3(.085,.092,.108):vec3(.04);vec3 fr=F0+(1.-F0)*fz*(M==2?.55:1.);
 float ang=atan(P.z,P.x),gr=fract(ang/6.2831853*72.),gm=fract(ang/6.2831853*12.);bool top=M==2&&r<.063&&r>.030;
 float tick=top?(step(abs(gr-.5),.075)*step(.0555,r)*step(r,.0600)+step(abs(gm-.5),.018)*step(.0515,r)*step(r,.0600)):0.;
 vec3 c=vec3(0);float k;vec3 L=dirL(P,k);
 if(uLum<.5){vec3 e;if(R.y>.004){float la;e=min(stadium(P,R,la).rgb,vec3(38.));}else e=vec3(.020,.042,.012);
  c=e*fr;float nl=max(dot(n,L),0.);vec3 df=M==4?vec3(.55):M==2?vec3(.011,.012,.015):vec3(.004);c+=df*uC*nl/PI+df*vec3(.05,.08,.14);
  if(M==4)c+=vec3(.85,.98,1.05)*1.15;if(M==3)c+=vec3(.55,.80,.95)*(.12+.9*smoothstep(.012,.0,r));c+=tick*vec3(.30,.42,.50);}
 else{ /* numai lumina proprie și reflexia hologramei */
  if(abs(R.z)>1e-3){float t=-P.z/R.z;vec3 q=P+R*t;if(t>0.&&abs(q.x)<${HW}&&q.y>${H0}&&q.y<${H1})c+=fr*1.9*(.5+.5*step(.82,fract(q.y*46.)));}
  float nl=max(dot(n,L),0.);c+=(M==2?.02:.05)*uC*nl*k/PI;
  if(M==4)c+=vec3(5.5);if(M==3)c+=vec3(.5+4.5*smoothstep(.014,.0,r));c+=tick*1.6;}
 o=vec4(c,1);}`);
{ /* profilul, din centru spre margine: [rază, înălțime, material] cu normale pe segment */
 const pr=[];for(let i=0;i<=7;i++){const r=.024*i/7;pr.push([r,.0232+.0034*(1-(r/.024)**2)])}
 const seg=[];for(let i=0;i<7;i++)seg.push([pr[i],pr[i+1],3,1]);
 [[[.0240,.0232],[.0262,.0252],1],[[.0262,.0252],[.0272,.0251],1],[[.0272,.0251],[.0292,.0222],1],[[.0292,.0222],[.0640,.0208],2],[[.0640,.0208],[.0645,.0192],1],[[.0645,.0192],[.0700,.0192],4],[[.0700,.0192],[.0705,.0207],1],[[.0705,.0207],[.0885,.0158],2],[[.0885,.0158],[.0905,.0148],1],[[.0905,.0148],[.0950,.0095],1],[[.0950,.0095],[.0975,.0070],2],[[.0975,.0070],[.0980,-.0040],2]].forEach(x=>seg.push(x));
 const N=220,v=[];for(const [a,b,m,lin] of seg){let nr=-(b[1]-a[1]),ny=b[0]-a[0];const l=Math.hypot(nr,ny);nr/=l;ny/=l;const nf=(q)=>lin?nrm([2*.0034*q[0]/.024**2,1]):[nr,ny];
  for(let i=0;i<N;i++){const A=i/N*2*Math.PI,B=(i+1)/N*2*Math.PI;for(const [q,t] of [[a,A],[b,A],[a,B],[a,B],[b,A],[b,B]]){const n=nf(q);v.push(q[0]*Math.cos(t),YD+q[1],q[0]*Math.sin(t),n[0]*Math.cos(t),n[1],n[0]*Math.sin(t),m)}}}
 const f=new Float32Array(v);window.PV=gl.createVertexArray();gl.bindVertexArray(PV);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);for(const [l,n,o] of [[0,3,0],[1,3,12],[2,1,24]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,28,o)}gl.bindVertexArray(null);window.PN=f.length/7;}

/* ton: ACES, apoi sRGB */
const TON=`vec3 ton(vec3 x){x=max(x,0.)*.62;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(1./2.2));}`;
const pOut=prog(FS,TON+`out vec4 o;uniform sampler2D uT,uG;uniform float uE,uGl,uGri;uniform vec2 uRes;void main(){vec4 c=texelFetch(uT,ivec2(gl_FragCoord.xy),0);vec3 g=uGl>0.?texture(uG,gl_FragCoord.xy/uRes).rgb*uGl:vec3(0);vec3 x=(c.rgb+g)*uE;if(uGri>.5)x=vec3(dot(x,vec3(.32,.46,.22)));o=vec4(ton(x)+(h21(gl_FragCoord.xy)-.5)/255.,1);}`);
const pBlur=prog(FS,`out vec4 o;uniform sampler2D uT;uniform vec2 uRes,uDir;uniform float uS;void main(){vec4 s=vec4(0);float W=0.;for(int i=-24;i<=24;i++){float x=float(i)/24.*3.*uS,w=exp(-x*x/(2.*uS*uS));s+=texture(uT,(gl_FragCoord.xy+uDir*x)/uRes)*w;W+=w;}o=s/W;}`);

/* ── firele de iarbă ── */
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
let G=null,DW=null;const wA=.50,wM=1.75,wB=5.3;
function grass(V,dens){
 const r=rng(11),x0=-(V.l+90)/F,x1=(V.r+90)/F,A1=(x1-x0)*(wM*wM-wA*wA)/2,n1=Math.round(dens*A1),n2=Math.round((x1-x0)*dens*wM*wM*Math.log(wB/wM)),N=n1+n2;
 const vn=(x,y)=>{const h=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)},i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v},ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
 const order=new Float32Array(N*2);
 for(let i=0;i<N;i++){const u=(i*.7548776662466927+.37)%1,v=(i*.5698402909980532+.11)%1;const w=i<n1?Math.sqrt(wA*wA+(wM*wM-wA*wA)*v):wM*Math.pow(wB/wM,v);order[i*2]=w*(x0+(x1-x0)*u);order[i*2+1]=D0-w;}
 const idx=new Uint32Array(N);for(let i=0;i<N;i++)idx[i]=i;idx.sort((a,b)=>order[a*2+1]-order[b*2+1]);   // din spate spre față
 const VN=9,buf=new ArrayBuffer(N*VN*20),f32=new Float32Array(buf),i8=new Int8Array(buf),u8=new Uint8Array(buf),TT=[0,.3,.6,.85,1],WW=[1,.96,.78,.45,0],dw=[];let o=0,n=0;const RM=RD+.0012;
 for(let q=0;q<N;q++){const i=idx[q],w=D0-order[i*2+1],sc=w>wM?w/wM:1;let bx=order[i*2]+(r()-.5)*.004*sc,bz=order[i*2+1]+(r()-.5)*.004*sc;const rr=Math.hypot(bx,bz);if(rr<RD-.006)continue;
  const uz=.40+.60*ss(.10,.235,rr);   // în jurul punctului iarba e călcată, deci mai scurtă
  const cl=vn(bx*38,bz*38),h=(.0165+.0135*r()+.007*cl)*(r()>.94?1.28:1)*(w>wM?1.05:1)*uz,wd=(.00085+.00055*r())*sc*1.12;
  const ang=vn(bx*9+7,bz*9)*6.28*1.3+(r()-.5)*2.6,le=.18+.75*r()*r()+.25*vn(bx*21,bz*21+9)+(1-uz)*.5,dx=Math.cos(ang),dz=Math.sin(ang)-.25,tw=(r()-.5)*1.7,sx=-Math.sin(ang+tw),sz=Math.cos(ang+tw),seed=Math.floor(r()*256);
  for(let k=0;k<5;k++){const t=TT[k];let px=bx+dx*h*le*t*t,py=h*(t-.24*le*t*t),pz=bz+dz*h*le*t*t;
   const tx=dx*le*2*t,ty=1-.48*le*t,tz=dz*le*2*t;let nx=sz*ty*-1,ny=sz*tx-sx*tz,nz=sx*ty;const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
   for(let s=k===4?0:-1;s<=1;s+=2){let X=px+sx*wd*WW[k]*s,Y=py,Z=pz+sz*wd*WW[k]*s;const d=Math.hypot(X,Z);if(d<RM&&Y<YD+.0205){const m=RM/d;X*=m;Z*=m}
    f32[o/4]=X;f32[o/4+1]=Y;f32[o/4+2]=Z;let ax=nx+sx*.55*s,ay=ny,az=nz+sz*.55*s;const al=Math.hypot(ax,ay,az);i8[o+12]=ax/al*127;i8[o+13]=ay/al*127;i8[o+14]=az/al*127;u8[o+16]=t*255;u8[o+17]=seed;o+=20;if(k===4)break;}
   if(k===3&&w<2.6&&r()<.030)dw.push(px,py+.0006,pz,.00045+.0009*r()*r());}
  n++;}
 const ix=new Uint32Array(n*(VN+1));for(let i=0,j=0;i<n;i++){for(let k=0;k<VN;k++)ix[j++]=i*VN+k;ix[j++]=0xffffffff}
 const v=gl.createVertexArray();gl.bindVertexArray(v);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(buf,0,o),gl.STATIC_DRAW);const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,20,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.UNSIGNED_BYTE,true,20,16);gl.bindVertexArray(null);
 const dv=gl.createVertexArray();gl.bindVertexArray(dv);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(dw),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);gl.bindVertexArray(null);DW={v:dv,n:dw.length/4};
 G={v,N:n,K:VN+1};return n+' fire, '+DW.n+' picături';}
const drawGrass=(a,b)=>{gl.bindVertexArray(G.v);const CH=60000;for(let i=a;i<b;i+=CH)gl.drawElements(gl.TRIANGLE_STRIP,Math.min(CH,b-i)*G.K,gl.UNSIGNED_INT,i*G.K*4);gl.bindVertexArray(VA)};
const VA=gl.createVertexArray();gl.bindVertexArray(VA);
const SM=4096,shTex=tex(SM,SM,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT),shF=fbo(null,shTex);
/* panourile LED: 24 m de conținut */
let BT=null;async function panouri(){await document.fonts.load('700 100px Raj');const c=document.createElement('canvas');c.width=3072;c.height=128;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,3072,0);[[0,'#03204a'],[.18,'#0a4d9c'],[.30,'#0b86c9'],[.42,'#062e66'],[.60,'#04254f'],[.74,'#0a5fb0'],[.86,'#12a4d8'],[1,'#03204a']].forEach(([a,b])=>g.addColorStop(a,b));x.fillStyle=g;x.fillRect(0,0,3072,128);
 x.fillStyle='#8fe9ff';for(let i=0;i<7;i++){x.save();x.translate(980+i*46,0);x.transform(1,0,-.6,1,0,0);x.globalAlpha=.25+.1*i;x.fillRect(0,0,20,128);x.restore()}x.fillStyle='#fff';x.font='700 122px Raj';x.textBaseline='middle';x.fillText('rGdbet',250,68);x.fillText('rGdbet',1660,68);x.fillStyle='#ffcc00';x.fillText('18+',2380,68);
 BT=tex(3072,128,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT)}
let B=null;
function setup(V){const w=Math.round((V.l+V.r)*V.k),h=Math.round((V.t+V.b)*V.k);
 const c=tex(w,h,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,gl.LINEAR),d=tex(w,h,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT),m=tex(w,h,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,gl.LINEAR);
 B={V,w,h,c,d,m,cf:fbo(c,d),mf:fbo(m)};B.acc={};}
const accT=n=>{if(!B.acc[n]){const t=tex(B.w,B.h,gl.RGBA32F,gl.RGBA,gl.FLOAT);B.acc[n]={t,f:fbo(t)}}return B.acc[n]};
const view=pr=>{const V=B.V;gl.uniform4f(pr.u.uView,V.l,V.r,V.t,V.b)};
const yieldGPU=async()=>{gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,new Float32Array(4));await new Promise(r=>setTimeout(r))};
async function matte(A,zf){ // fundalul: clar, apoi estompat cu discul
 const {w,h}=B;gl.disable(gl.DEPTH_TEST);gl.viewport(0,0,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,B.cf);gl.useProgram(pMatte.p);view(pMatte);gl.uniform2f(pMatte.u.uRes,w,h);gl.enable(gl.SCISSOR_TEST);
 const T=128;for(let y=0;y<h;y+=T){for(let x=0;x<w;x+=T*2){gl.scissor(x,y,T*2,T);gl.drawArrays(gl.TRIANGLES,0,3)}await new Promise(r=>setTimeout(r))}gl.disable(gl.SCISSOR_TEST);
 const D=D0-zf,R=A*F/D*Math.abs(1-D/45)/2*B.V.k;const N=26;const a=accT('mt');gl.bindFramebuffer(gl.FRAMEBUFFER,a.f);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
 gl.useProgram(pDisc.p);bind(pDisc,'uT',B.c,0);gl.uniform2f(pDisc.u.uRes,w,h);gl.uniform1f(pDisc.u.uR,R);for(let i=0;i<N;i++){gl.uniform1f(pDisc.u.uK,(i+.5)/N);gl.drawArrays(gl.TRIANGLES,0,3);await yieldGPU()}
 gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,B.mf);gl.useProgram(pAdd.p);bind(pAdd,'uT',a.t,0);gl.uniform1f(pAdd.u.uW,1/N);gl.drawArrays(gl.TRIANGLES,0,3);return R}
const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};
const FAR=[.030,.060,.016];
/* o: {to, n, A, zf, what:'plate'|'lumina', ledE} */
async function accum(o){const {w,h,V}=B,a=accT(o.to),t0=performance.now(),lum=o.what==='lumina';gl.bindFramebuffer(gl.FRAMEBUFFER,a.f);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
 const bx=lum?[-1.05,-1.05,2.1,1.5]:[-1.95,-1.55,3.1,2.0];
 for(let i=0;i<o.n;i++){let L=[0,1,0],C,sun=1,Lp=[0,0,0,0];
  if(lum){const ring=i%4===3,u=hal(i+1,2),v=hal(i+1,3);if(ring){const t=u*6.2831853;Lp=[.0672*Math.cos(t),YD+.0215,.0672*Math.sin(t),2];C=[1,1,1].map(x=>x*.030*4)}else{Lp=[(u*2-1)*HW,H0+(H1-H0)*v,0,1];C=[1,1,1].map(x=>x*1.9*4/3)}}
  else{const s=SLOTS[i%SLOTS.length],k=Math.floor(i/SLOTS.length)+1;
   if(s<4){const l=LIGHTS[s];const u=hal(k*3+s,3),v=hal(k*3+s,5),rr=.045*Math.sqrt(u),an=v*6.283;L=nrm([l.d[0]+rr*Math.cos(an),l.d[1]+rr*Math.sin(an)*.7,l.d[2]+rr*Math.sin(an)*.6]);C=l.c.map(x=>x*l.e*SLOTS.length/l.n)}
   else{const u=hal(i+1,3),v=hal(i+1,7),y=.22+.78*Math.sqrt(u),r=Math.sqrt(1-y*y);L=[r*Math.cos(v*6.283),y,r*Math.sin(v*6.283)];C=SKY.c.map(x=>x*SKY.e*SLOTS.length/SKY.n);sun=0}}
  const lr=Math.sqrt(hal(i+1,2)),la=hal(i+1,3)*6.28318,ld=o.A/2*lr,lx=ld*Math.cos(la),ly=ld*Math.sin(la),jx=(hal(i+1,5)-.5)*2/w*1.15,jy=(hal(i+1,7)-.5)*2/h*1.15;
  gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.viewport(0,0,SM,SM);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);if(Lp[3]<1.5){gl.useProgram(pShadow.p);gl.uniform3fv(pShadow.u.uL,L);gl.uniform4fv(pShadow.u.uLp,Lp);gl.uniform4fv(pShadow.u.uBox,bx);drawGrass(0,G.N)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,B.cf);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const std=pr=>{gl.useProgram(pr.p);view(pr);const U=pr.u;gl.uniform2f(U.uLens,lx,ly);gl.uniform2f(U.uJit,jx,jy);gl.uniform1f(U.uZf,o.zf||0);if(U.uL)gl.uniform3fv(U.uL,L);if(U.uLp)gl.uniform4fv(U.uLp,Lp);if(U.uC)gl.uniform3fv(U.uC,C);if(U.uSun)gl.uniform1f(U.uSun,sun);if(U.uSh)bind(pr,'uSh',shTex,1);if(U.uBox)gl.uniform4fv(U.uBox,bx);if(U.uRnd)gl.uniform1f(U.uRnd,(i*.618)%1);if(U.uLum)gl.uniform1f(U.uLum,lum?1:0)};
  if(!lum){gl.disable(gl.DEPTH_TEST);gl.useProgram(pBack.p);bind(pBack,'uT',B.m,0);gl.uniform2f(pBack.u.uRes,w,h);gl.drawArrays(gl.TRIANGLES,0,3)}
  gl.enable(gl.DEPTH_TEST);
  if(!lum){std(pBoard);bind(pBoard,'uT',BT,0);gl.uniform1f(pBoard.u.uE,o.ledE||1.5);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  std(pGround);gl.uniform3fv(pGround.u.uFar,FAR);gl.uniform1f(pGround.u.uLed,lum?0:1);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  if(!lum){std(pGoal);gl.uniform3fv(pGoal.u.uC,[1.9,2.05,2.3]);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,7)}
  std(pGrass);gl.uniform3fv(pGrass.u.uAmb,lum?[0,0,0]:[.02,.035,.035]);drawGrass(0,G.N);
  std(pProj);gl.bindVertexArray(PV);gl.drawArrays(gl.TRIANGLES,0,PN);gl.bindVertexArray(VA);
  if(sun){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);std(pDew);gl.uniform1f(pDew.u.uKp,V.k);gl.bindVertexArray(DW.v);gl.drawArrays(gl.POINTS,0,DW.n);gl.bindVertexArray(VA);gl.depthMask(true);gl.disable(gl.BLEND)}
  gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,a.f);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(pAdd.p);bind(pAdd,'uT',B.c,0);gl.uniform1f(pAdd.u.uW,1/o.n);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);
  if(i%2)await yieldGPU();}
 return Math.round(performance.now()-t0)}
/* strălucirea din obiectiv: estompări largi */
async function glow(from,sig,to){const {w,h}=B;const q=6,W=Math.ceil(w/q),H=Math.ceil(h/q);const mk=()=>{const t=tex(W,H,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,gl.LINEAR);return{t,f:fbo(t)}};let a=mk(),b=mk(),s=mk();
 gl.disable(gl.DEPTH_TEST);gl.viewport(0,0,W,H);gl.bindFramebuffer(gl.FRAMEBUFFER,s.f);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
 for(const [sg,wt] of sig){gl.useProgram(pBack.p);bind(pBack,'uT',from,0);gl.uniform2f(pBack.u.uRes,W,H);gl.bindFramebuffer(gl.FRAMEBUFFER,a.f);gl.drawArrays(gl.TRIANGLES,0,3);gl.useProgram(pBlur.p);gl.uniform2f(pBlur.u.uRes,W,H);gl.uniform1f(pBlur.u.uS,sg*B.V.k/q);
  for(const [x,y,z] of [[a,b,[1,0]],[b,a,[0,1]]]){bind(pBlur,'uT',x.t,0);gl.uniform2f(pBlur.u.uDir,...z);gl.bindFramebuffer(gl.FRAMEBUFFER,y.f);gl.drawArrays(gl.TRIANGLES,0,3)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,s.f);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(pAdd.p);bind(pAdd,'uT',a.t,0);gl.uniform1f(pAdd.u.uW,wt);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND)}
 B[to]=s.t}
/* rezultat pe 8 biți, base64 */
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
function out(from,{e=1,gl:g=0,gw='gw',gri=0}={}){const {w,h}=B,t=tex(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE),f=fbo(t);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.viewport(0,0,w,h);
 gl.useProgram(pOut.p);bind(pOut,'uT',from==='matte'?B.m:accT(from).t,0);gl.uniform1f(pOut.u.uE,e);gl.uniform1f(pOut.u.uGl,g);gl.uniform1f(pOut.u.uGri,gri);gl.uniform2f(pOut.u.uRes,w,h);bind(pOut,'uG',g?B[gw]:shTex,1);
 gl.drawArrays(gl.TRIANGLES,0,3);const u=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,u);gl.deleteTexture(t);gl.deleteFramebuffer(f);return JSON.stringify([w,h,b64(u)])}
window.ok=1;
