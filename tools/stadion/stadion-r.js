/* stadion-r.js — randare offline cu acumulare a stadionului din deschiderea site-ului: iarbă fir cu fir, umbre de la 4 nocturne, profunzime de câmp,
   tribune cu spectatori 3D (oameni.js). O pornește randeaza.mjs. */
const cv=document.createElement('canvas');document.body.append(cv);
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true});
['EXT_color_buffer_float','EXT_float_blend','OES_texture_float_linear'].forEach(e=>gl.getExtension(e));
const F=1500,D0=.92,HC=.17,BY=.118,GOAL=-16.5,LED=-20.5;
const HEAD=`#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
const float F=${F}.,D0=${D0},HC=${HC},BY=${BY},PI=3.14159265;
uniform vec2 uLens; uniform float uZf; uniform vec4 uView; uniform vec2 uJit;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h33(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec4 proj(vec3 P){float w=D0-P.z,D=D0-uZf;vec2 e=vec2(uLens.x,HC+uLens.y);
 vec2 Q=vec2(e.x*w+(P.x-e.x)*D,(e.y-HC)*w+(P.y-e.y)*D)*F/D;Q.y+=(HC-BY)*F/D0*w;
 vec2 c=vec2(uView.y-uView.x,uView.z-uView.w)*.5,h=vec2(uView.y+uView.x,uView.z+uView.w)*.5;
 const float n=.14,f=260.;return vec4((Q-c*w)/h+uJit*w,(f+n)/(f-n)*w-2.*f*n/(f-n),w);}
`;
const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,HEAD+s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x)+'\n'+(HEAD+s).split('\n').map((l,i)=>i+1+' '+l).slice(0,0));return x};
const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
 const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}return{p,u}};
const FS='void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,.99999,1);}';
const tex=(w,h,i,f,t,flt=gl.NEAREST,d=null)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,i,w,h,0,f,t,d);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,flt);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return x};
const fbo=(c,d)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);if(c)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,c,0);if(d)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,d,0);if(!c){gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}const s=gl.checkFramebufferStatus(gl.FRAMEBUFFER);if(s!==gl.FRAMEBUFFER_COMPLETE)throw new Error('fbo '+s);return f};
const bind=(pr,n,t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(pr.u[n],i)};

/* ── luminile: 4 nocturne (două în spatele porții, două în spatele camerei) + cer ── */
const nrm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)};
const LIGHTS=[{d:nrm([-.62,.50,-.78]),c:[1.0,.985,.95],e:4.0,n:3},{d:nrm([.70,.46,-.72]),c:[1.0,.985,.95],e:4.5,n:3},{d:nrm([-.72,.62,.66]),c:[.96,.98,1.],e:1.25,n:1},{d:nrm([.62,.66,.70]),c:[.96,.98,1.],e:1.5,n:2}];
const SKY={c:[.16,.27,.52],e:.55,n:4};
const SLOTS=[];{const all=[...LIGHTS.flatMap((l,i)=>Array(l.n).fill(i)),...Array(SKY.n).fill(4)],N=all.length;for(let i=0;i<N;i++)SLOTS.push(all[(i*5)%N]);}

/* ── tribunele, acoperișul și luminile, clare; se estompează apoi cu discul diafragmei ── */
const BG=`
float sdr(vec2 p,out vec2 q){vec2 c=vec2(0,36),b=vec2(48,80);float r=26.;vec2 a=abs(p-c)-(b-r);q=a;return length(max(a,0.))+min(max(a.x,a.y),0.)-r;}
float peri(vec2 p){vec2 q;sdr(p,q);vec2 s=sign(p-vec2(0,36));float v;if(q.x>0.&&q.y>0.)v=22.+26.*atan(q.x,q.y);else if(q.y>0.)v=22.+q.x;else v=22.+26.*1.5708-q.y;return v*s.x*1.+(s.y>0.?400.:0.);}
uniform sampler2D uOm;uniform float uLod;
const float RAND=.82,TR=.377,YP=.25,LOC=.52;
/* un rând de spectatori văzut din față: s = de-a lungul tribunei, y = înălțimea față de treaptă; întoarce culoarea și cât acoperă */
vec4 rand_(float s,float y,float row,float t){vec4 o=vec4(0);s+=mod(row,2.)*.26;float ai=abs(fract(s/13.)-.5)*13.,vm=abs(fract(s/26.)-.5)*26.;
 float lod=max(0.,log2(128.*t/(1500.*uLod)*.62));
 for(int k=0;k<3;k++){float id=floor(s/LOC)+(k==0?0.:k==1?-1.:1.);vec3 h=h33(vec2(id,row)+17.),m=h33(vec2(id,row)*1.7+91.);
  float x=s-(id+.5)*LOC-(h.x-.5)*.14,c0=(id+.5)*LOC,ac=abs(fract(c0/13.)-.5)*13.,vc=abs(fract(c0/26.)-.5)*26.;
  if(ac<.85||h.y>.955||(vc<1.75&&row>10.5&&row<15.5))continue;
  float sec=smoothstep(.40,.62,vn(vec2(id*.05,row*.10)+3.)),q=floor(m.x*48.);              /* în unele sectoare toți cântă cu mâinile sus */
  float yy=y-(h.z-.5)*.15-sec*.05*step(.5,m.y),u=x+.5,v=(yy-.30)/1.80;if(u<.01||u>.99||v<0.||v>1.)continue;if(m.z>.5)u=1.-u;
  vec4 c=textureLod(uOm,vec2((q+u)/48.,v),lod);if(c.a<.02)continue;vec3 e=pow(c.rgb/max(c.a,.02),vec3(2.2));float g=dot(e,vec3(.3,.5,.2));e=mix(vec3(g),e,.66)*(.40+.80*m.y*m.y+.15*m.x)*mix(.26,1.,smoothstep(.55,1.30,yy));
  if(h.x*h.y<.0085)e+=vec3(3.4,3.9,4.8)*exp(-pow(length(vec2(x-.10,yy-1.50))/.05,2.));                                  /* telefoane aprinse */
  o.rgb+=e*c.a*(1.-o.a);o.a+=c.a*(1.-o.a);}
 return o;}
vec4 stadium(vec3 ro,vec3 rd,out float lamp){lamp=0.;vec4 A=vec4(0);float hd=length(rd.xz);vec3 col=vec3(0);float t=8./hd,dt=.3/hd;vec2 q;float Dp=sdr((ro+rd*t).xz,q);
 vec3 sky=mix(vec3(.020,.046,.115),vec3(.004,.009,.028),smoothstep(.10,.55,rd.y));
 for(int i=0;i<620;i++){t+=dt;vec3 P=ro+rd*t;float D=sdr(P.xz,q);
  if(D>0.){float s=peri(P.xz);
   if(D<27.){if(D<.35&&P.y<1.12){col=vec3(.03,.045,.09)*(.7+.5*step(.05,abs(fract(s/3.)-.5)));return vec4(A.rgb+(1.-A.a)*mix(col,vec3(.035,.06,.12),.25),t);}
     float n0=floor(max(Dp,0.)/RAND-.5),n1=floor(D/RAND-.5),L=mix(.86,.24,smoothstep(1.,24.,D))*(.70+.60*vn(vec2(s*.12,D*.2)));vec3 ce=vec3(.030,.055,.12);float cf=1.-exp(-t/130.);
     if(n1>n0&&n1>=0.&&n1<32.){float dn=(n1+.5)*RAND,f=clamp((dn-Dp)/max(D-Dp,1e-4),0.,1.);vec3 Q=P-rd*dt*(1.-f);float y=Q.y-(YP+TR*n1);
      if(y>0.&&y<2.3){vec4 c=rand_(s,y,n1,t);
       if(c.a<.98){float vm=abs(fract((s+mod(n1,2.)*.26)/26.)-.5)*26.;                                                      /* gura de acces: tocul de beton și lumina caldă din tunel */
        if(n1>14.5&&n1<15.5&&vm<1.62&&y<2.05){vec3 w=vm<1.30&&y<1.85?vec3(1.05,.66,.33)*(.07+.34*smoothstep(0.,1.9,y))*(1.-.55*vm/1.3)+vec3(.9,.78,.6)*smoothstep(.06,.0,abs(y-1.70))*step(vm,.7):vec3(.11,.12,.14);c.rgb+=w*(1.-c.a)*.8/L;c.a=1.;}
        else{float ai=abs(fract((s+mod(n1,2.)*.26)/13.)-.5)*13.,sc=step(.62,ai)*step(abs(fract((s+mod(n1,2.)*.26)/LOC)-.5),.42)*step(.40,y)*step(y,.86);c.rgb+=vec3(.022,.055,.19)*sc*(1.-c.a);c.a+=sc*(1.-c.a);}}   /* scaune */
       c.rgb=mix(c.rgb*L,ce*c.a,cf);A.rgb+=c.rgb*(1.-A.a);A.a+=c.a*(1.-A.a);if(A.a>.985)return vec4(A.rgb,t);}}
     float n=floor(D/RAND),yf=YP+TR*n;if(P.y<yf&&D>.35){float ai=abs(fract(s/13.)-.5)*13.;vec3 c=mix(vec3(.035,.040,.052),vec3(.15,.16,.18)*(.7+.6*step(.5,fract(P.y/TR*2.))),1.-smoothstep(.55,.62,ai));if(ai<.6&&yf-P.y<.05)c=vec3(.55,.42,.05);
      return vec4(A.rgb+(1.-A.a)*mix(c*L,ce,cf),t);}}
   if(D>27.){vec3 c=vec3(.018,.024,.045);if(P.y<17.4){float w=abs(fract(s/7.)-.5)*7.;c+=vec3(1.3,.85,.42)*step(w,.4)*step(abs(P.y-15.3),.16);c+=vec3(.03,.05,.1)*step(abs(P.y-14.4),.5);return vec4(A.rgb+(1.-A.a)*c,t);}return vec4(A.rgb+(1.-A.a)*sky,1e4);}
   if(Dp<=13.&&D>13.){float y=P.y;if(y>14.55&&y<15.35){float g=mod(s,19.6),k=floor(g/2.45);if(k<6.&&length(vec2(mod(g,2.45)-1.225,(y-14.95)*1.3))<.36){lamp=1.;return vec4(vec3(1.,.98,.93)*150.*(.6+.8*h21(vec2(floor(s/2.45),3.)))*(.25+1.5*step(.16,fract(mod(g,2.45)*5.))*step(.16,fract((y-14.95)*5.+.5))),t);}return vec4(vec3(.03,.036,.05),t);}
     if(y>=15.35&&y<16.5)return vec4(mix(vec3(.05,.07,.12),vec3(.06,.25,.55),step(abs(y-15.9),.16)),t);}
   if(D>13.&&D<29.){float yr=15.2+.125*(D-13.);if(P.y>yr-.02&&P.y<yr+.6){float tr=step(abs(fract(s/3.5)-.5)*3.5,.12)+step(abs(fract(D/2.7)-.5)*2.7,.09);return vec4(mix(vec3(.022,.028,.045),vec3(.07,.085,.12),min(tr,1.))*(1.6-.045*D),t);}}
  }Dp=D;if(P.y>17.5&&D<13.)break;}
 return vec4(A.rgb+(1.-A.a)*sky,1e4);}
`;
const pMatte=prog(FS,BG+`out vec4 o;uniform vec2 uRes;uniform int uN;
void main(){vec3 s=vec3(0);for(int i=0;i<4;i++){vec2 j=vec2(float(i&1),float(i>>1))*.5+.25;vec2 px=(floor(gl_FragCoord.xy)+j)/uRes;vec2 X=vec2(mix(-uView.x,uView.y,px.x),mix(-uView.w,uView.z,px.y));
 vec3 rd=vec3(X.x/F,(X.y-(HC-BY)*F/D0)/F,-1);float l;s+=rd.y<-.012?vec3(.03,.06,.03):stadium(vec3(0,HC,D0),rd,l).rgb;}o=vec4(s*.25,1);}`);
const pDisc=prog(FS,`out vec4 o;uniform sampler2D uT;uniform vec2 uRes;uniform float uR,uK;void main(){vec3 s=vec3(0);float W=0.;for(int i=0;i<40;i++){float k=(float(i)+uK)/40.,r=sqrt(k),a=(float(i)+uK)*2.399963+uK*17.;vec2 d=r*vec2(cos(a),sin(a));float w=.82+.36*r*r*r*r;s+=texture(uT,(gl_FragCoord.xy+d*uR)/uRes).rgb*w;W+=w;}o=vec4(s/W,1);}`);
const pAdd=prog(FS,`out vec4 o;uniform sampler2D uT;uniform float uW;void main(){vec4 c=texelFetch(uT,ivec2(gl_FragCoord.xy),0);o=vec4(min(c.rgb,vec3(2e3)),c.a)*uW;}`);
const pBack=prog(FS,`out vec4 o;uniform sampler2D uT;uniform vec2 uRes;void main(){o=vec4(texture(uT,gl_FragCoord.xy/uRes).rgb,1);}`);

/* ── iluminarea comună ── */
const LIT=`
uniform vec3 uL,uC;uniform float uSun,uBall;uniform sampler2D uSh,uPl;uniform vec4 uBox;uniform float uPlayer;
float ballHit(vec3 P){if(uBall<.5)return 1.;vec3 o=P-vec3(0,BY,0);float b=dot(o,uL),c=dot(o,o)-.0121;return b<0.&&b*b>c?0.:1.;}
float plHit(vec3 P){if(uPlayer<.5||abs(uL.z)<.05)return 1.;float t=(-6.5-P.z)/uL.z;if(t<=0.)return 1.;vec3 q=P+uL*t;vec2 u=vec2((q.x+1.22)/1.02+.5,q.y/1.86);if(u.x<0.||u.x>1.||u.y>1.||u.y<0.)return 1.;return 1.-texture(uPl,vec2(u.x,1.-u.y)).a;}
float shd(vec3 P,float bias){vec2 g=(P.xz-uL.xz/uL.y*P.y-uBox.xy)/uBox.zw;if(g.x<0.||g.x>1.||g.y<0.||g.y>1.)return .7;float d=texture(uSh,g).r;return (1.-d)*.08>P.y+bias?0.:1.;}
`;
/* desenul terenului: liniile de var, dungile de tuns, iarba uzată din fața porții */
const TEREN=`
float ln(float d,float w){return 1.-smoothstep(w*.5,w*.5+.02,abs(d));}
float bx(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}
float linii(vec2 p){float xg=p.x-.95;float l=max(max(ln(p.y-(${GOAL}),.12),ln(bx(vec2(xg,p.y-((${GOAL})+2.75)),vec2(9.16,2.75)),.12)),ln(bx(vec2(xg,p.y-((${GOAL})+8.25)),vec2(20.16,8.25)),.12));l=max(l,1.-smoothstep(.10,.12,length(vec2(xg,p.y-((${GOAL})+11.)))));return p.y<(${GOAL})-.06?0.:l;}
float dungi(vec2 p){return mix(.76,1.20,smoothstep(-.18,.18,sin((p.y+1.2)*PI/2.75)));}
float uzat(vec2 p){vec2 q=(p-vec2(.95,(${GOAL})+.75))/vec2(3.4,.95),k=(p-vec2(.95,(${GOAL})+5.4))/vec2(1.3,.7);float f=vn(p*vec2(2.6,2.6))*.55+vn(p*9.)*.45;return clamp((exp(-dot(q,q)*1.1)*1.25+exp(-dot(k,k))*.5)*smoothstep(.30,.72,f),0.,1.);}
`;
/* iarba: geometrie calculată în JS */
const VB=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aT;`;
const pShadow=prog(VB+`uniform vec3 uL;uniform vec4 uBox;void main(){vec2 g=(aP.xz-uL.xz/uL.y*aP.y-uBox.xy)/uBox.zw;gl_Position=vec4(g*2.-1.,(1.-aP.y/.08)*2.-1.,1);}`,`void main(){}`);
const pGrass=prog(VB+`out vec3 P,N;out vec2 T;out float S;void main(){P=aP;N=aN;T=aT;S=h11(aT.y*255.+floor(aP.x*0.)+float(gl_VertexID/9)*.013);gl_Position=proj(aP);}`,LIT+TEREN+`
in vec3 P,N;in vec2 T;in float S;out vec4 o;uniform vec3 uAmb;
void main(){vec3 n=normalize(N),v=normalize(vec3(uLens.x,HC+uLens.y,D0)-P);if(dot(n,v)<0.)n=-n;
 float a=T.y,b=fract(a*7.31+S*3.1);vec3 al=mix(vec3(.024,.054,.012),vec3(.062,.112,.026),a);if(b>.90)al=mix(al,vec3(.17,.155,.06),.7);if(b<.10)al*=vec3(.7,.85,.9);
 al*=mix(vec3(.42,.36,.40),vec3(1.),smoothstep(0.,.55,T.x));al=mix(al,al*vec3(1.35,1.2,.8),smoothstep(.8,1.,T.x)*.5);
 float w=D0-P.z,dep=smoothstep(3.2,5.2,w);if(dep>0.){al*=mix(1.,dungi(P.xz)*(.80+.40*vn(P.xz*.6)),dep);float z=uzat(P.xz);al=mix(al,vec3(.085,.066,.034)*(.7+.6*a),z*dep*.85);al=mix(al,vec3(.60,.63,.60)*(.75+.3*a),linii(P.xz)*dep*step(.05,b)*smoothstep(.0,.35,T.x));al*=1.10;}
 vec3 tr=al*vec3(1.25,1.6,.6);
 float vis=mix(shd(P,.0011),.30+.70*T.x,smoothstep(4.2,4.7,w))*ballHit(P)*plHit(P),nl=dot(n,uL);
 vec3 c=vis*uC*(nl>0.?al*nl:tr*-nl)/PI;
 if(uSun>.5&&nl>0.){vec3 h=normalize(uL+v);float nh=max(dot(n,h),0.),al2=.075,d=nh*nh*(al2-1.)+1.,D=al2/(PI*d*d),fr=.04+.96*pow(1.-max(dot(h,v),0.),5.);c+=vis*uC*vec3(.95,1.,.86)*nl*D*fr*.25*.5/max(.18,dot(n,v));}
 c+=al*uAmb*T.x*T.x;
 o=vec4(c,1);}`);
/* terenul din depărtare, porțile, panourile */
const pGround=prog(`out vec3 P;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);P=vec3(mix(-60.,60.,q.x),0.,mix(.86,-44.,q.y));gl_Position=proj(P);}`,LIT+TEREN+`
in vec3 P;out vec4 o;uniform vec3 uFar;uniform float uSplit;
void main(){float w=D0-P.z;float far=smoothstep(3.0,4.3,w);if(uSplit>.5&&P.z<0.)discard;
 vec3 near=vec3(.012,.016,.006)*uC*max(uL.y,0.)/PI*ballHit(P);
 vec2 p=P.xz;float n=vn(p*vec2(9.,5.))*.35+vn(p*vec2(31.,17.))*.35+vn(p*vec2(160.,22.))*.30;
 vec3 al=uFar*dungi(p)*(.62+.72*n)*(.80+.40*vn(p*.6));al=mix(al,vec3(.075,.058,.030)*(.6+.8*n),uzat(p)*.9);al=mix(al,vec3(.60,.64,.60),linii(p)*.82*(.8+.35*n));
 float bk=uL.z<0.?1.35:.85;
 vec3 c=al*uC*max(uL.y,0.)*bk/PI*plHit(P)*ballHit(P);
 o=vec4(mix(near,c,far),1);}`);
const pBoard=prog(`uniform float uZ;out vec2 U;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);U=vec2(mix(-34.,34.,q.x),q.y);gl_Position=proj(vec3(U.x,mix(.03,1.02,q.y),uZ));}`,`in vec2 U;out vec4 o;uniform vec3 uE;void main(){float fr=step(.05,U.y)*step(U.y,.95)*step(.02,fract(U.x/6.)*6.);o=vec4(mix(vec3(.02,.026,.04),uE,fr),1);}`);
const pGoal=prog(`uniform int uKind;out vec3 Q;flat out int K;void main(){int i=gl_InstanceID;vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);float z=(${GOAL}),xg=.95;vec3 P;K=i;
 if(i==0)P=vec3(xg-3.72+.12*q.x,2.5*q.y,z);else if(i==1)P=vec3(xg+3.60+.12*q.x,2.5*q.y,z);else if(i==2)P=vec3(xg-3.72+7.44*q.x,2.44+.12*q.y,z);
 else if(i==3)P=vec3(xg-3.66+7.32*q.x,mix(2.46,2.30,q.y),mix(z,z-1.1,q.y)); else if(i==4)P=vec3(xg-3.66+7.32*q.x,mix(2.30,0.,q.y),mix(z-1.1,z-2.1,q.y));
 else{float s=i==5?-1.:1.;P=vec3(xg+3.66*s,2.38*q.y,z-mix(0.,mix(2.05,1.1,q.y),q.x));}
 Q=P;gl_Position=proj(P);}`,`in vec3 Q;flat in int K;out vec4 o;uniform vec3 uC;uniform float uRnd,uMask;
float g(float x,float w){return step(abs(fract(x/.12)-.5)*.12,w);}
void main(){if(uMask>.5&&K>2){if(h21(gl_FragCoord.xy+uRnd*97.)>.10)discard;o=vec4(0,0,0,1);return;}
 if(K<=2){vec2 e=K==0?vec2(.95-3.72,.06):K==1?vec2(.95+3.60,.06):vec2(0);float u=K==2?(Q.y-2.44)/.12:(Q.x-e.x)/.12;float z=u*2.-1.,q=sqrt(max(0.,1.-z*z)),sh=.16+.50*max(0.,q*.55+z*.62)+.42*max(0.,q*.55-z*.62)+.30*pow(max(0.,q*.80+z*.60),24.)+.16*q;sh*=K==2?1.:.62+.38*smoothstep(0.,.5,Q.y);vec3 b=mix(vec3(.80,.83,.86),vec3(.55,.75,.45),K==2?0.:.35*exp(-Q.y*3.));o=vec4(uMask>.5?vec3(0):b*sh*uC*.34,1);return;}
 float a=K==4?max(g(Q.x,.0045),g(length(vec2(Q.y,Q.z+17.6)),.0045)):K==3?max(g(Q.x,.0045),g(Q.z,.0045)):max(g(Q.z,.0045),g(Q.y,.0045));if(a<.5)discard;o=vec4(vec3(.72,.76,.82)*uC*.22,1);}`);
const pPlayer=prog(`out vec2 U;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);U=vec2(q.x,1.-q.y);gl_Position=proj(vec3(-1.22+(q.x-.5)*1.02,q.y*1.86,-6.5));}`,`in vec2 U;out vec4 o;uniform sampler2D uPl;uniform float uRnd;uniform vec3 uG;void main(){vec4 c=texture(uPl,U);if(c.a<h21(gl_FragCoord.xy+uRnd*131.)*.98+.01)discard;vec3 k=pow(c.rgb,vec3(2.2));o=vec4(k*uG,1);}`);
/* ton: ACES, apoi sRGB */
const TON=`vec3 ton(vec3 x){x=max(x,0.)*.62;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(1./2.2));}`;
const pOut=prog(FS,TON+`out vec4 o;uniform sampler2D uT,uG;uniform float uE,uA,uGl;uniform vec2 uRes;void main(){vec4 c=texelFetch(uT,ivec2(gl_FragCoord.xy),0);if(uA>.5){float a=clamp(c.a,0.,1.);vec3 g=uGl>0.?texture(uG,gl_FragCoord.xy/uRes).rgb*uGl:vec3(0);o=vec4(ton((c.rgb/max(a,1e-4)+g)*uE)+(h21(gl_FragCoord.xy)-.5)/255.,a);}else{vec3 g=uGl>0.?texture(uG,gl_FragCoord.xy/uRes).rgb*uGl:vec3(0);o=vec4(ton((c.rgb+g)*uE)+(h21(gl_FragCoord.xy)-.5)/255.,1);}}`);
const pRatio=prog(FS,`out vec4 o;uniform sampler2D uT,uG;void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 a=texelFetch(uT,p,0),b=texelFetch(uG,p,0);o=vec4(vec3(clamp(dot(a.rgb,vec3(1))/max(dot(b.rgb,vec3(1)),1e-5),0.,1.)),1);}`);
const pBlur=prog(FS,`out vec4 o;uniform sampler2D uT;uniform vec2 uRes,uDir;uniform float uS;void main(){vec4 s=vec4(0);float W=0.;for(int i=-24;i<=24;i++){float x=float(i)/24.*3.*uS,w=exp(-x*x/(2.*uS*uS));s+=texture(uT,(gl_FragCoord.xy+uDir*x)/uRes)*w;W+=w;}o=s/W;}`);

/* ── firele de iarbă ── */
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
let G=null;
function grass(V,dens){
 const r=rng(11),x0=-(V.l+90)/F,x1=(V.r+90)/F,wA=.46,wM=1.7,wB=V.dep||4.7,A1=(x1-x0)*(wM*wM-wA*wA)/2,n1=Math.round(dens*A1),n2=Math.round((x1-x0)*dens*wM*wM*Math.log(wB/wM)),N=n1+n2;
 const vn=(x,y)=>{const h=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)},i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v};
 const order=new Float32Array(N*2);
 for(let i=0;i<N;i++){const u=(i*.7548776662466927+.37)%1,v=(i*.5698402909980532+.11)%1;const w=i<n1?Math.sqrt(wA*wA+(wM*wM-wA*wA)*v):wM*Math.pow(wB/wM,v);order[i*2]=w*(x0+(x1-x0)*u);order[i*2+1]=D0-w;}
 const idx=[...Array(N).keys()].sort((a,b)=>order[a*2+1]-order[b*2+1]);   // din spate spre față
 const VN=9,buf=new ArrayBuffer(N*VN*20),f32=new Float32Array(buf),i8=new Int8Array(buf),u8=new Uint8Array(buf),TT=[0,.3,.6,.85,1],WW=[1,.96,.78,.45,0];let o=0,front=-1;
 for(let q=0;q<N;q++){const i=idx[q],w=D0-order[i*2+1],sc=w>wM?w/wM:1;let bx=order[i*2]+(r()-.5)*.004*sc,bz=order[i*2+1]+(r()-.5)*.004*sc;if(front<0&&bz>0)front=q;
  const cl=vn(bx*38,bz*38),h=(.0165+.0135*r()+.007*cl)*(r()>.94?1.28:1)*(w>wM?1.05:1),wd=(.00085+.00055*r())*Math.min(sc,6.5)*1.12;
  const ang=vn(bx*9+7,bz*9)*6.28*1.3+(r()-.5)*2.6,le=.18+.75*r()*r()+.25*vn(bx*21,bz*21+9),dx=Math.cos(ang),dz=Math.sin(ang)-.25,tw=(r()-.5)*1.7,sx=-Math.sin(ang+tw),sz=Math.cos(ang+tw),seed=Math.floor(r()*256);
  for(let k=0;k<5;k++){const t=TT[k];let px=bx+dx*h*le*t*t,py=h*(t-.24*le*t*t),pz=bz+dz*h*le*t*t;
   const tx=dx*le*2*t,ty=1-.48*le*t,tz=dz*le*2*t;let nx=sz*ty*-1,ny=sz*tx-sx*tz,nz=sx*ty;const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
   for(let s=k===4?0:-1;s<=1;s+=2){let X=px+sx*wd*WW[k]*s,Y=py,Z=pz+sz*wd*WW[k]*s;const cx=X,cy=Y-BY,cz=Z,d=Math.hypot(cx,cy,cz);if(d<.1114){const m=.1114/d;X=cx*m;Y=Math.max(.001,cy*m+BY);Z=cz*m;}
    f32[o/4]=X;f32[o/4+1]=Y;f32[o/4+2]=Z;let ax=nx+sx*.55*s,ay=ny,az=nz+sz*.55*s;const al=Math.hypot(ax,ay,az);i8[o+12]=ax/al*127;i8[o+13]=ay/al*127;i8[o+14]=az/al*127;u8[o+16]=t*255;u8[o+17]=seed;o+=20;if(k===4)break;}}}
 const ix=new Uint32Array(N*(VN+1));for(let i=0,j=0;i<N;i++){for(let k=0;k<VN;k++)ix[j++]=i*VN+k;ix[j++]=0xffffffff}
 if(G){gl.deleteBuffer(G.b);gl.deleteBuffer(G.e);gl.deleteVertexArray(G.v)}
 const v=gl.createVertexArray();gl.bindVertexArray(v);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,buf,gl.STATIC_DRAW);const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,20,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.UNSIGNED_BYTE,true,20,16);gl.bindVertexArray(null);
 G={v,b,e,N,front,K:VN+1};return N;}
const drawGrass=(a,b)=>{gl.bindVertexArray(G.v);const CH=60000;for(let i=a;i<b;i+=CH)gl.drawElements(gl.TRIANGLE_STRIP,Math.min(CH,b-i)*G.K,gl.UNSIGNED_INT,i*G.K*4);gl.bindVertexArray(VA)};
const VA=gl.createVertexArray();gl.bindVertexArray(VA);
const SM=4096,shTex=tex(SM,SM,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT),shF=fbo(null,shTex);
let PL=tex(1,1,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR,new Uint8Array(4));
async function player(u){const im=new Image();im.src=u;await im.decode();PL=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,PL);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,u.includes('oameni'));gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,u.includes('oameni'));gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return [im.width,im.height]}
let OM=null;async function oameni(u){const p=PL;await player(u);OM=PL;PL=p;}
const cuOameni=(pr,k)=>{bind(pr,'uOm',OM,3);gl.uniform1f(pr.u.uLod,k)};
let B=null;
function setup(V){const w=Math.round((V.l+V.r)*V.k),h=Math.round((V.t+V.b)*V.k);if(B&&B.w===w&&B.h===h){B.V=V;return}
 if(B)Object.values(B).forEach(x=>{if(x instanceof WebGLTexture)gl.deleteTexture(x);if(x instanceof WebGLFramebuffer)gl.deleteFramebuffer(x)});
 const c=tex(w,h,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,gl.LINEAR),d=tex(w,h,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT),m=tex(w,h,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,gl.LINEAR);
 B={V,w,h,c,d,m,cf:fbo(c,d),mf:fbo(m)};B.acc={};}
const accT=n=>{if(!B.acc[n]){const t=tex(B.w,B.h,gl.RGBA32F,gl.RGBA,gl.FLOAT);B.acc[n]={t,f:fbo(t)}}return B.acc[n]};
const view=pr=>{const V=B.V;gl.uniform4f(pr.u.uView,V.l,V.r,V.t,V.b)};
const yieldGPU=async()=>{gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,new Float32Array(4));await new Promise(r=>setTimeout(r))};
async function matte(A,zf){ // fundalul: clar, apoi estompat cu discul
 const {w,h}=B;gl.disable(gl.DEPTH_TEST);gl.viewport(0,0,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,B.cf);gl.useProgram(pMatte.p);view(pMatte);cuOameni(pMatte,B.V.k);gl.uniform2f(pMatte.u.uRes,w,h);gl.enable(gl.SCISSOR_TEST);
 const T=128;for(let y=0;y<h;y+=T){for(let x=0;x<w;x+=T*2){gl.scissor(x,y,T*2,T);gl.drawArrays(gl.TRIANGLES,0,3)}await new Promise(r=>setTimeout(r))}gl.disable(gl.SCISSOR_TEST);
 const D=D0-zf,R=A*F/D*Math.abs(1-D/55)/2*B.V.k;const N=26;const a=accT('mt');gl.bindFramebuffer(gl.FRAMEBUFFER,a.f);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
 gl.useProgram(pDisc.p);bind(pDisc,'uT',B.c,0);gl.uniform2f(pDisc.u.uRes,w,h);gl.uniform1f(pDisc.u.uR,R);for(let i=0;i<N;i++){gl.uniform1f(pDisc.u.uK,(i+.5)/N);gl.drawArrays(gl.TRIANGLES,0,3);await yieldGPU()}
 gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,B.mf);gl.useProgram(pAdd.p);bind(pAdd,'uT',a.t,0);gl.uniform1f(pAdd.u.uW,1/N);gl.drawArrays(gl.TRIANGLES,0,3);return R}
const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};
const FAR=[.030,.060,.016];
/* o: {to, n, A, zf, ball, what:'plate'|'fg'|'led'|'player', player} */
async function accum(o){const {w,h,V}=B,a=accT(o.to),t0=performance.now();gl.bindFramebuffer(gl.FRAMEBUFFER,a.f);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
 const wA=.46,wB=4.7,bx=[-(V.l+110)/F*wB,D0-wB-.05,((V.l+V.r+220)/F)*wB,wB-wA+.15];let last=null;
 for(let i=0;i<o.n;i++){const s=SLOTS[i%SLOTS.length],k=Math.floor(i/SLOTS.length)+1;let L,C,sun=1;
  if(s<4){const l=LIGHTS[s];const u=hal(k*3+s,3),v=hal(k*3+s,5),rr=.045*Math.sqrt(u),an=v*6.283;L=nrm([l.d[0]+rr*Math.cos(an),l.d[1]+rr*Math.sin(an)*.7,l.d[2]+rr*Math.sin(an)*.6]);C=l.c.map(x=>x*l.e*SLOTS.length/l.n)}
  else{const u=hal(i+1,3),v=hal(i+1,7),y=.22+.78*Math.sqrt(u),r=Math.sqrt(1-y*y);L=[r*Math.cos(v*6.283),y,r*Math.sin(v*6.283)];C=SKY.c.map(x=>x*SKY.e*SLOTS.length/SKY.n);sun=0}
  const lr=Math.sqrt(hal(i+1,2)),la=hal(i+1,3)*6.28318,ld=o.A/2*lr*Math.min(1,.92+.1*lr),lx=ld*Math.cos(la),ly=ld*Math.sin(la),jx=(hal(i+1,5)-.5)*2/w*1.15,jy=(hal(i+1,7)-.5)*2/h*1.15;
  const grassy=o.what==='plate'||o.what==='fg';
  if(grassy){gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.viewport(0,0,SM,SM);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(pShadow.p);gl.uniform3fv(pShadow.u.uL,L);gl.uniform4fv(pShadow.u.uBox,bx);drawGrass(0,G.N)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,B.cf);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const std=pr=>{gl.useProgram(pr.p);view(pr);gl.uniform2f(pr.u.uLens,lx,ly);gl.uniform2f(pr.u.uJit,jx,jy);gl.uniform1f(pr.u.uZf,o.zf||0);if(pr.u.uL)gl.uniform3fv(pr.u.uL,L);if(pr.u.uC)gl.uniform3fv(pr.u.uC,C);if(pr.u.uSun)gl.uniform1f(pr.u.uSun,sun);if(pr.u.uBall)gl.uniform1f(pr.u.uBall,o.ball?1:0);if(pr.u.uPlayer)gl.uniform1f(pr.u.uPlayer,o.player?1:0);if(pr.u.uSh)bind(pr,'uSh',shTex,1);if(pr.u.uPl)bind(pr,'uPl',PL,2);if(pr.u.uBox)gl.uniform4fv(pr.u.uBox,bx);if(pr.u.uRnd)gl.uniform1f(pr.u.uRnd,(i*.618)%1)};
  if(o.what==='plate'||o.what==='led'){const m=o.what==='led';if(!m){gl.disable(gl.DEPTH_TEST);gl.useProgram(pBack.p);bind(pBack,'uT',B.m,0);gl.uniform2f(pBack.u.uRes,w,h);gl.drawArrays(gl.TRIANGLES,0,3)}
   gl.enable(gl.DEPTH_TEST);std(pBoard);gl.uniform1f(pBoard.u.uZ,LED);gl.uniform3fv(pBoard.u.uE,m?[1,1,1]:[.012,.02,.05]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
   if(!m){std(pGround);gl.uniform3fv(pGround.u.uFar,FAR);gl.uniform1f(pGround.u.uSplit,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}else{std(pGround);gl.uniform3fv(pGround.u.uC,[0,0,0]);gl.uniform3fv(pGround.u.uFar,[0,0,0]);gl.uniform1f(pGround.u.uSplit,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
   std(pGoal);gl.uniform1f(pGoal.u.uMask,m?1:0);gl.uniform3fv(pGoal.u.uC,[3.6,3.65,3.7]);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,o.plasa===0?3:7);}
  if(o.what==='player'){gl.enable(gl.DEPTH_TEST);std(pPlayer);gl.uniform3fv(pPlayer.u.uG,o.gain||[1.5,1.5,1.55]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  if(grassy){if(o.what==='fg'){std(pGround);gl.uniform3fv(pGround.u.uFar,FAR);gl.uniform1f(pGround.u.uSplit,1);gl.colorMask(false,false,false,false);gl.colorMask(true,true,true,true)}
   std(pGrass);gl.uniform3fv(pGrass.u.uAmb,[.02,.035,.03]);if(o.what==='fg')drawGrass(G.front,G.N);else drawGrass(0,G.front)}
  gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,a.f);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(pAdd.p);bind(pAdd,'uT',B.c,0);gl.uniform1f(pAdd.u.uW,1/o.n);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);
  if(i%2)await yieldGPU();}
 return Math.round(performance.now()-t0)}
/* strălucirea din obiectiv: trei estompări largi */
async function glow(from,sig,to){const {w,h}=B;const q=8,W=Math.ceil(w/q),H=Math.ceil(h/q);const mk=()=>{const t=tex(W,H,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,gl.LINEAR);return{t,f:fbo(t)}};let a=mk(),b=mk(),s=mk();
 gl.disable(gl.DEPTH_TEST);gl.viewport(0,0,W,H);gl.bindFramebuffer(gl.FRAMEBUFFER,s.f);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
 for(const [sg,wt] of sig){gl.useProgram(pBack.p);bind(pBack,'uT',from,0);gl.uniform2f(pBack.u.uRes,W,H);gl.bindFramebuffer(gl.FRAMEBUFFER,a.f);gl.drawArrays(gl.TRIANGLES,0,3);gl.useProgram(pBlur.p);gl.uniform2f(pBlur.u.uRes,W,H);gl.uniform1f(pBlur.u.uS,sg*B.V.k/q);
  for(const [x,y,z] of [[a,b,[1,0]],[b,a,[0,1]]]){bind(pBlur,'uT',x.t,0);gl.uniform2f(pBlur.u.uDir,...z);gl.bindFramebuffer(gl.FRAMEBUFFER,y.f);gl.drawArrays(gl.TRIANGLES,0,3)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,s.f);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(pAdd.p);bind(pAdd,'uT',a.t,0);gl.uniform1f(pAdd.u.uW,wt);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND)}
 B[to]=s.t;B[to+'S']=[W,H];}
/* rezultat pe 8 biți, base64 */
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
function out(from,{e=1,alpha=0,gl:g=0,ratio=null,raw=0}={}){const {w,h}=B,t=tex(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE),f=fbo(t);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.viewport(0,0,w,h);
 if(raw){gl.useProgram(pBack.p);bind(pBack,'uT',accT(from).t,0);gl.uniform2f(pBack.u.uRes,w,h)}else if(ratio){gl.useProgram(pRatio.p);bind(pRatio,'uT',accT(from).t,0);bind(pRatio,'uG',accT(ratio).t,1)}else{gl.useProgram(pOut.p);bind(pOut,'uT',from==='matte'?B.m:accT(from).t,0);gl.uniform1f(pOut.u.uE,e);gl.uniform1f(pOut.u.uA,alpha);gl.uniform1f(pOut.u.uGl,g);gl.uniform2f(pOut.u.uRes,w,h);bind(pOut,'uG',g?B.gw:PL,1)}
 gl.drawArrays(gl.TRIANGLES,0,3);const u=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,u);gl.deleteTexture(t);gl.deleteFramebuffer(f);return JSON.stringify([w,h,b64(u)])}
/* mediul văzut din centrul mingii, pentru reflexii: echidistant, codat radical(c/16) */
const pEnv=prog(FS,BG+`out vec4 o;uniform vec2 uRes;void main(){vec3 s=vec3(0);for(int i=0;i<16;i++){vec2 j=(vec2(float(i&3),float(i>>2))+.5)/4.;vec2 u=(floor(gl_FragCoord.xy)+j)/uRes;float a=(u.x-.5)*6.2831853,b=u.y*PI;vec3 d=vec3(sin(a)*sin(b),cos(b),-cos(a)*sin(b));float l;
 vec3 c=d.y<-.004?vec3(.085,.165,.045)*mix(1.,.55,smoothstep(-.3,-.9,d.y)):stadium(vec3(0,.12,0),d,l).rgb;s+=min(c,vec3(60.));}o=vec4(sqrt(min(s/16.,vec3(16.))/16.),1);}`);
function envOut(w,h){const t=tex(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE),f=fbo(t);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.viewport(0,0,w,h);gl.useProgram(pEnv.p);cuOameni(pEnv,.10);gl.uniform2f(pEnv.u.uRes,w,h);gl.enable(gl.SCISSOR_TEST);for(let y=0;y<h;y+=16){gl.scissor(0,y,w,16);gl.drawArrays(gl.TRIANGLES,0,3);gl.finish()}gl.disable(gl.SCISSOR_TEST);const u=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,u);gl.deleteTexture(t);gl.deleteFramebuffer(f);return JSON.stringify([w,h,b64(u)])}
window.ok=1;
