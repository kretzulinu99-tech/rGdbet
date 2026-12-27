/* oameni.js — randare offline: 48 de spectatori diferiți, pe fundal transparent, pentru tribunele din stadion-r.js.
   Corpurile și lumina vin din tools/imagini-site/pag/tribuna.js. */
const cv=document.createElement('canvas');document.body.append(cv);
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true});['EXT_color_buffer_float','EXT_float_blend'].forEach(e=>gl.getExtension(e));
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const PAS=.50,HR=.44,ZR=.80,INC=.085,nrm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
/* ── plasa: poziție (3 float), normală (3 int8), culoare (3 uint8) + luciu ── */
let buf,dv,nv;const CAP=26e6;function gol(){buf=new ArrayBuffer(20*3.2e6);dv=new DataView(buf);nv=0}
const vf=(p,n,c,g)=>{const o=nv*20;dv.setFloat32(o,p[0],true);dv.setFloat32(o+4,p[1],true);dv.setFloat32(o+8,p[2],true);dv.setInt8(o+12,n[0]*127);dv.setInt8(o+13,n[1]*127);dv.setInt8(o+14,n[2]*127);dv.setUint8(o+16,c[0]*255);dv.setUint8(o+17,c[1]*255);dv.setUint8(o+18,c[2]*255);dv.setUint8(o+19,g*255);nv++};
function suprafata(f,U,V,c,g){const G=[];for(let j=0;j<=V;j++)for(let i=0;i<=U;i++)G.push(f(i/U,j/V));const W=U+1;for(let j=0;j<V;j++)for(let i=0;i<U;i++)for(const k of [j*W+i,j*W+i+1,(j+1)*W+i,(j+1)*W+i,j*W+i+1,(j+1)*W+i+1])vf(G[k][0],G[k][1],typeof c==='function'?c(G[k][0]):c,g)}
const elips=(o,r,c,g=.1,U=14,V=9,t=null)=>suprafata((u,v)=>{const a=u*2*Math.PI,b=v*Math.PI,n=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)];let p=[o[0]+n[0]*r[0],o[1]+n[1]*r[1],o[2]+n[2]*r[2]];if(t)p=t(p);return[p,nrm([n[0]/r[0],n[1]/r[1],n[2]/r[2]])]},U,V,c,g);
const capsula=(a,b,r1,r2,c,g=.1,U=10)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d),k=nrm(d),s=nrm(cross(Math.abs(k[1])<.9?[0,1,0]:[1,0,0],k)),t=cross(k,s);suprafata((u,v)=>{const A=u*2*Math.PI;let h,cr,sr;if(v<.3){const q=(1-v/.3)*Math.PI/2;h=-Math.sin(q)*r1;cr=Math.cos(q)*r1;sr=-Math.sin(q)}else if(v>.7){const q=(v-.7)/.3*Math.PI/2;h=l+Math.sin(q)*r2;cr=Math.cos(q)*r2;sr=Math.sin(q)}else{const q=(v-.3)/.4;h=q*l;cr=r1+(r2-r1)*q;sr=0}const ca=Math.cos(A),sa=Math.sin(A),rd=[s[0]*ca+t[0]*sa,s[1]*ca+t[1]*sa,s[2]*ca+t[2]*sa],co=Math.sqrt(Math.max(0,1-sr*sr));return[[a[0]+k[0]*h+rd[0]*cr,a[1]+k[1]*h+rd[1]*cr,a[2]+k[2]*h+rd[2]*cr],nrm([rd[0]*co+k[0]*sr,rd[1]*co+k[1]*sr,rd[2]*co+k[2]*sr])]},U,9,c,g)};
const cutie=(o,h,c,g=.1)=>{for(const [n,u,v] of [[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,1,0],[0,0,1]],[[0,1,0],[1,0,0],[0,0,1]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[1,0,0],[0,1,0]]]){const q=(a,b)=>[0,1,2].map(i=>o[i]+(n[i]+u[i]*a+v[i]*b)*h[i]);for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]])vf(q(a,b),n,c,g)}};
const lin=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));

/* 48 de spectatori, fiecare cu haine, păr, gesturi și înălțime proprii */
const HAINE=[['#1a3f8c',.17],['#0f2557',.20],['#b4bac4',.10],['#14161b',.20],['#7a2226',.04],['#363d48',.13],['#8f7230',.03],['#565e6a',.07],['#3b2f28',.06]].map(([c,p])=>[lin(c),p]);
const PAR=['#17120f','#2c1c12','#4a3018','#1c1a1c','#6d655c','#0e0c0c','#7d5a2c'].map(lin),PIELE=['#d9a07c','#c98f6d','#b57a58','#8a583a','#5d3a26','#e0ae8c'].map(lin);
function om(X,r,gest){let q=r(),h=HAINE[0][0];for(const [c,p] of HAINE){if(q<p){h=c;break}q-=p}const v=.75+.45*r();h=h.map(k=>Math.min(k*v,1));
 const ino=.94+.12*r(),pi=PIELE[Math.floor(r()*PIELE.length)].map(k=>k*(.85+.3*r())),pr=PAR[Math.floor(r()*PAR.length)],le=(r()-.5)*.12,cap=(r()-.5)*.05,priv=(r()-.5)*.5,lat=.95+.18*r();
 const T=p=>[X+p[0]*lat+le*(p[1]-.6),p[1]*ino,p[2]],P=(a,b,c)=>T([a,b,c]),bl=(o,rr,c,g,U=14,V=9)=>elips(P(...o),rr,c,g,U,V),br=(a,b,c,r1,r2,r3)=>{capsula(P(...a),P(...b),r1,r2,h,.08,9);capsula(P(...b),P(...c),r2,r3,r()<.8?h:pi,.08,9)},palma=(a)=>{bl(a,[.040,.055,.030],pi,.15,8,6);bl([a[0],a[1]+.045,a[2]],[.034,.045,.018],pi,.15,8,6)};
 /* trunchi, umeri, fermoar sau dungă */
 bl([0,.74,0],[.195,.42,.130],h,.08,18,12);capsula(P(-.155,1.045,-.005),P(.155,1.045,-.005),.075,.075,h,.08);capsula(P(-.05,1.09,0),P(.05,1.09,0),.070,.070,h,.08);
 const d=r();if(d<.35)capsula(P(0,1.10,.055),P(0,.42,.118),.010,.012,h.map(k=>k*.35),.3,6);else if(d<.6)bl([0,.92,.040],[.170,.050,.105],lin('#d8dde6'),.08,16,7);
 const g1=[-.190,1.035,0],g2=[.190,1.035,0];
 if(gest===0){br(g1,[-.25,.78,.03],[-.20,.55,.12],.060,.048,.036);br(g2,[.25,.78,.03],[.20,.55,.12],.060,.048,.036)}
 else if(gest===1){const a=.05+.10*r(),b=.05+.10*r(),y=1.60+.16*r();br(g1,[-.27,1.28,.03],[-.22-a,y,.04],.060,.048,.036);br(g2,[.27,1.28,.03],[.22+b,y+.05,.04],.060,.048,.036);palma([-.22-a,y+.06,.05]);palma([.22+b,y+.11,.05])}
 else if(gest===2){const s=r()<.5?-1:1,y=1.66+.12*r();br(s<0?g1:g2,[.26*s,1.30,.05],[.20*s,y,.06],.060,.048,.036);bl([.20*s,y+.05,.06],[.045,.048,.045],pi,.15,9,7);br(s<0?g2:g1,[-.25*s,.80,.03],[-.17*s,.60,.13],.060,.048,.036)}
 else if(gest===3){const y=1.04+.12*r();br(g1,[-.27,.88,.10],[-.05,y,.24],.060,.048,.036);br(g2,[.27,.88,.10],[.05,y,.24],.060,.048,.036);palma([-.028,y+.05,.26]);palma([.030,y+.055,.255])}
 else if(gest===4){const y=1.62+.06*r();br(g1,[-.29,1.30,.05],[-.34,y,.06],.060,.048,.036);br(g2,[.29,1.30,.05],[.34,y,.06],.060,.048,.036);const a=lin('#1b3f8e'),b=lin(r()<.65?'#b9c0ca':'#b08c28');suprafata((u,v)=>{const x=(u-.5)*.86,sag=-.06*(1-4*(u-.5)**2);return[P(x,y+.02+sag+(v-.5)*.15,.085+.012*Math.sin(u*23)),nrm([.25*Math.cos(u*23),.12,1])]},26,3,p=>Math.floor((p[0]-X+5)/.21)%2?a:b,.05)}
 else if(gest===5){const s=r()<.5?-1:1;br(s<0?g1:g2,[.26*s,.98,.16],[.10*s,1.26,.27],.060,.048,.036);palma([.10*s,1.29,.28]);cutie(P(.10*s,1.36,.29),[.036,.074,.006],[.010,.011,.014],.9);br(s<0?g2:g1,[-.24*s,.80,.04],[-.18*s,.58,.13],.058,.046,.034)}
 else if(gest===6){br(g1,[-.36,1.30,.06],[-.09,1.50,.03],.060,.048,.036);br(g2,[.36,1.30,.06],[.09,1.50,.03],.060,.048,.036);palma([-.075,1.485,.045]);palma([.075,1.485,.045])}
 else{br(g1,[-.27,.86,.10],[.08,.86,.17],.060,.048,.036);br(g2,[.27,.86,.10],[-.08,.90,.19],.060,.048,.036)}
 /* gât, cap, față */
 const cx=cap,cy=1.315;capsula(P(cap*.4,1.09,0),P(cx,1.22,.008),.052,.048,pi,.15,9);bl([cx,cy,.012],[.075,.104,.090],pi,.20,20,14);bl([cx,cy-.050,.030],[.056,.060,.064],pi,.18,14,9);bl([cx+priv*.03,cy-.010,.102],[.012,.022,.016],pi,.22,7,6);
 for(const s of [-1,1]){bl([cx+.028*s+priv*.025,cy+.012,.088],[.013,.007,.010],[.02,.016,.014],.4,6,5);bl([cx+.029*s+priv*.025,cy+.030,.089],[.017,.005,.009],pr.map(k=>k*.8),.1,6,4);bl([cx+.076*s,cy-.002,.005],[.012,.024,.016],pi,.15,6,5)}
 const gu=r();bl([cx+priv*.025,cy-.055,.083],[.021,gu<.45?.014:.005,.012],gu<.45?[.05,.012,.012]:pi.map((k,i)=>k*(i?.55:.75)),.2,8,5);
 const t=r();if(t<.62){elips(P(cx,cy+.034,-.008),[.084,.088,.096],pr,.25,18,12,p=>{const dy=p[1]-cy*ino,dz=p[2]-.012;return dy+dz*.55<.034?[p[0],p[1],Math.min(p[2],.012+(.034-dy)/.55)]:p});if(r()<.32){elips(P(cx,cy-.055,-.034),[.094,.150,.064],pr,.25,14,9)}if(r()<.30)bl([cx,cy-.068,.040],[.060,.048,.058],pr.map(k=>k*.9),.1,12,8)}
 else if(t<.80){const cu=r()<.6?lin('#1d47a0'):r()<.5?lin('#16181f'):lin('#c9d0da');elips(P(cx,cy+.055,0),[.088,.066,.098],cu,.08,16,9);bl([cx+priv*.05,cy+.040,.105],[.062,.009,.052],cu,.08,12,5)}
 else if(t<.93){const cu=r()<.5?lin('#1d47a0'):lin('#d8dde6');elips(P(cx,cy+.050,-.006),[.089,.082,.099],cu,.05,18,11);elips(P(cx,cy+.030,-.002),[.093,.024,.103],lin('#d2a51d'),.05,18,6);bl([cx,cy+.142,-.006],[.026,.026,.026],lin('#d8dde6'),.05,9,7)}
 else bl([cx,cy+.022,-.010],[.079,.092,.092],pr,.35,14,9);
 /* fular la gât */
 if(gest!==4&&r()<.42){const f=lin(r()<.35?'#b8932a':'#c4c9d2'),f2=lin('#1d47a0');capsula(P(-.075,1.135,.030),P(.075,1.135,.030),.052,.052,f,.05,9);for(let k=0;k<6;k++)capsula(P(.048+.004*k,1.10-.055*k,.085+.010*k),P(.052+.004*k,1.05-.055*k,.095+.010*k),.036,.034,k%2?f2:f,.05,7)}}
const VS=`#version 300 es
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;out vec3 P,N;out vec4 C;uniform vec4 uV;uniform vec2 uJ;void main(){P=aP;N=aN;C=aC;vec2 X=vec2(aP.x,aP.y+(aP.z-3.)*${INC});vec2 q=(X-vec2(uV.x,uV.z))/vec2(uV.y-uV.x,uV.w-uV.z)*2.-1.;gl_Position=vec4(q+uJ,-aP.z/60.-.2,1);}`;
const FSM=`#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 P,N;in vec4 C;out vec4 o;uniform mat4 uM;uniform vec3 uL,uC;uniform float uSpec;uniform sampler2DShadow uS;uniform float uR;
void main(){vec3 n=normalize(N),v=normalize(vec3(0,-${INC},1));if(dot(n,v)<0.)n=-n;vec4 q=uM*vec4(P+n*.012,1);float s=texture(uS,q.xyz*.5+.5);vec3 al=C.rgb;float nl=max(dot(n,uL),0.);vec3 h=normalize(uL+v);float nh=max(dot(n,h),0.);
 vec3 c=al*uC*nl*s+uSpec*uC*s*nl*C.a*pow(nh,mix(8.,60.,C.a))*.5;float r=floor(-P.z/${ZR}+.5)/uR;o=vec4(c,1);}`;
const VSS=`#version 300 es
layout(location=0)in vec3 aP;uniform mat4 uM;void main(){gl_Position=uM*vec4(aP,1);}`,FSS='#version 300 es\nprecision highp float;void main(){}';
const FQ='#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}';
const FA='#version 300 es\nprecision highp float;uniform sampler2D uT;uniform float uW;out vec4 o;void main(){o=texelFetch(uT,ivec2(gl_FragCoord.xy),0)*uW;}';
const FO=`#version 300 es
precision highp float;uniform sampler2D uT;uniform float uE;out vec4 o;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec4 q=texelFetch(uT,ivec2(gl_FragCoord.xy),0);vec3 x=q.rgb/max(q.a,.02)*uE;o=vec4(pow(clamp(x,0.,1.),vec3(1./2.2)),q.a);}`;
const pr=(a,b)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,a],[gl.FRAGMENT_SHADER,b]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));gl.attachShader(p,x)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u=n=>gl.getUniformLocation(p,n);return{p,u}};
const M=pr(VS,FSM),SH=pr(VSS,FSS),AD=pr(FQ,FA),OU=pr(FQ,FO);
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};

/* fâșia cu toți spectatorii: 1 m × 1,8 m fiecare, fundal transparent */
const NUM=48,Y0=.30,Y1=2.10;
async function oameni(ppm,n,exp){gol();const G=[0,1,1,2,3,3,4,5,6,7,1,2];for(let i=0;i<NUM;i++)om(i+.5,rng(300+i*7),G[(i*5)%12]);
 const V=[0,NUM,Y0-3*INC,Y1-3*INC],L=NUM;
 const vb=gl.createBuffer(),va=gl.createVertexArray();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(buf,0,nv*20),gl.STATIC_DRAW);buf=null;gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,20,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,20,16);
 const w=Math.round((V[1]-V[0])*ppm),h=Math.round((V[3]-V[2])*ppm),tx=(i,f,t,W,H)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,i,W,H,0,f,t,null);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return x},fb=(c,d)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);if(c)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,c,0);if(d)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,d,0);if(!c){gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}return f};
 const ct=tx(gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,w,h),dt=tx(gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,w,h),cf=fb(ct,dt),at=tx(gl.RGBA32F,gl.RGBA,gl.FLOAT,w,h),af=fb(at),SM=8192,st=tx(gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,SM,SM);
 gl.bindTexture(gl.TEXTURE_2D,st);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);const sf=fb(null,st);
 gl.bindFramebuffer(gl.FRAMEBUFFER,af);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);const R=1,ce=[L/2,1.2,0];
 for(let i=0;i<n;i++){ // o treime nocturna din față-sus, restul cer albastru și lumina de pe gazon
  const u=hal(i+1,2),v=hal(i+1,3);let d,col,sp=0;const tip=i%4;if(tip===0){const a=v*6.283,q=.12*Math.sqrt(u);d=nrm([-.40+q*Math.cos(a),.52+q*Math.sin(a),.75]);col=[1,.975,.93].map(x=>x*1.7*4);sp=1}else if(tip===1){const a=v*6.283,q=.12*Math.sqrt(u);d=nrm([.55+q*Math.cos(a),.62+q*Math.sin(a),-.30]);col=[.86,.93,1].map(x=>x*1.5*4);sp=1}
  else{const y=u*1.05-.12,q=Math.sqrt(Math.max(0,1-y*y)),a=(v-.5)*Math.PI*1.1;d=nrm([Math.sin(a)*q,y,Math.cos(a)*q*.9+.12]);col=(y>0?[.10,.20,.42]:[.05,.13,.07]).map(x=>x*1.7*2)}
  const f=d,s=nrm(cross([0,1,0],f)),t=cross(f,s),rx=Math.abs(s[0])*L/2+Math.abs(s[2])*(R*ZR/2+.6)+.6,ry=Math.abs(t[0])*L/2+Math.abs(t[1])*1.1+Math.abs(t[2])*(R*ZR/2+.6)+.4,rz=L/2+R*ZR/2+R*HR/2+3;
  const m=(a,k)=>[a[0]/k,a[1]/k,a[2]/k,-(a[0]*ce[0]+a[1]*ce[1]+a[2]*ce[2])/k],X=m(s,rx),Y=m(t,ry),Z=m([-f[0],-f[1],-f[2]],rz),mat=new Float32Array([X[0],Y[0],Z[0],0,X[1],Y[1],Z[1],0,X[2],Y[2],Z[2],0,X[3],Y[3],Z[3],1]);
  gl.bindVertexArray(va);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,sf);gl.viewport(0,0,SM,SM);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(SH.p);gl.uniformMatrix4fv(SH.u('uM'),false,mat);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);gl.drawArrays(gl.TRIANGLES,0,nv);gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER,cf);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(M.p);gl.uniform4f(M.u('uV'),...V);gl.uniform2f(M.u('uJ'),(hal(i+1,5)-.5)*2.3/w,(hal(i+1,7)-.5)*2.3/h);gl.uniformMatrix4fv(M.u('uM'),false,mat);gl.uniform3f(M.u('uL'),...f);gl.uniform3f(M.u('uC'),...col);gl.uniform1f(M.u('uSpec'),sp);gl.uniform1f(M.u('uR'),1);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,st);gl.uniform1i(M.u('uS'),0);gl.drawArrays(gl.TRIANGLES,0,nv);
  gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,af);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(AD.p);gl.bindTexture(gl.TEXTURE_2D,ct);gl.uniform1i(AD.u('uT'),0);gl.uniform1f(AD.u('uW'),1/n);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,new Float32Array(4));if(i%4===3)await new Promise(q=>setTimeout(q))}
 const ot=tx(gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,w,h);fb(ot);gl.viewport(0,0,w,h);gl.disable(gl.BLEND);gl.useProgram(OU.p);gl.bindTexture(gl.TEXTURE_2D,at);gl.uniform1i(OU.u('uT'),0);gl.uniform1f(OU.u('uE'),exp);gl.drawArrays(gl.TRIANGLES,0,3);const u8=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,u8);window.IMG=[w,h,u8];return JSON.stringify([w,h,nv,gl.getError()])}
const scoate=()=>JSON.stringify([IMG[0],IMG[1],b64(IMG[2])]);
window.ok=1;
