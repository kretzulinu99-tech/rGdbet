/* randari.js — moneda care se rostogolește și butonul de aur, randate pe placa video. Pornit de randeaza.mjs; podiumul e randat pe procesor, de Podium.java. */
(() => {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2');
  const CAP = `#version 300 es
precision highp float; precision highp int; uniform vec2 M; uniform vec2 O;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030)+.07);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float h2(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float zg(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h2(i),h2(i+vec3(1,0,0)),f.x),mix(h2(i+vec3(0,1,0)),h2(i+vec3(1,1,0)),f.x),f.y),mix(mix(h2(i+vec3(0,0,1)),h2(i+vec3(1,0,1)),f.x),mix(h2(i+vec3(0,1,1)),h2(i+vec3(1,1,1)),f.x),f.y),f.z);}
float cil(vec3 p,float r,float h,float t){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+t;return min(max(d.x,d.y),0.)+length(max(d,0.))-t;}
/* coroana mărcii (p în -1..1), cu minus înăuntru */
float coroana(vec2 p){p.x=abs(p.x);float y=p.y;float sus=p.x<.5?mix(.62,-.02,p.x/.5):mix(-.02,.46,(p.x-.5)/.4);float d=max(y-sus,-.42-y);d=max(d,p.x-(.72+.18*(y+.42)/.88));float j=max(abs(y+.62)-.09,p.x-.72);return min(d,j);}
vec3 aur=vec3(1.,.66,.20);
`;
  /* moneda care se rostogolește: 32 de cadre pe rând; rândul 0 = peste cap, rândul 1 = în jurul axei, aplecată */
  const MONEDA = CAP + `out vec4 o; uniform float A; uniform int T;
mat3 rot(vec3 a,float t){a=normalize(a);float c=cos(t),s=sin(t);return mat3(c)+(1.-c)*mat3(a*a.x,a*a.y,a*a.z)+s*mat3(0,a.z,-a.y,-a.z,0,a.x,a.y,-a.x,0);}
vec3 ies(vec3 c){c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
float rel(vec2 q){float r=length(q);float h=.05*smoothstep(.80,.84,r);h+=.045*smoothstep(.035,-.035,coroana(q/.56));float a=atan(q.y,q.x);vec2 b=vec2(fract(a/6.28318*44.)-.5,(r-.735)*7.2);h+=.028*smoothstep(.30,.12,length(b));return h;}
vec3 med(vec3 r){vec3 c=mix(vec3(.20,.19,.17),vec3(.62,.62,.62),smoothstep(-.7,.9,r.y));vec3 L=normalize(vec3(-.55,.62,.62)),X=normalize(cross(L,vec3(0,1,0))),Y=cross(X,L);vec2 q=vec2(dot(r,X),dot(r,Y))/max(dot(r,L),.001);if(dot(r,L)>0.)c+=vec3(1.,.88,.68)*2.6*smoothstep(.55,.40,abs(q.x))*smoothstep(.75,.6,abs(q.y));
  c+=vec3(.35,.70,1.)*2.2*smoothstep(.80,.95,dot(r,normalize(vec3(.85,.25,.35))));c+=vec3(.9,.95,1.)*1.1*smoothstep(.12,.02,abs(r.y-.32))*smoothstep(0.,.4,r.z);return c;}
void main(){vec4 S=vec4(0);mat3 R=T==0?rot(vec3(1,.12,0),A):rot(vec3(0,0,1),.42)*rot(vec3(0,1,0),A);mat3 I=transpose(R);
  for(int k=0;k<36;k++){vec2 u=((gl_FragCoord.xy-O-.5+(vec2(k%6,k/6)+.5)/6.)/M*2.-1.)*1.06;vec3 ro=I*vec3(u,3.),rd=I*vec3(0,0,-1);ro=ro.xzy*vec3(1,1,-1);rd=rd.xzy*vec3(1,1,-1);float t=1.6;bool ok=false;vec3 p;for(int i=0;i<60;i++){p=ro+rd*t;float d=cil(p,1.,.085,.03);if(d<.0008){ok=true;break;}t+=d;if(t>4.6)break;}if(!ok)continue;
    vec2 e=vec2(.002,0);vec3 n=normalize(vec3(cil(p+e.xyy,1.,.085,.03)-cil(p-e.xyy,1.,.085,.03),cil(p+e.yxy,1.,.085,.03)-cil(p-e.yxy,1.,.085,.03),cil(p+e.yyx,1.,.085,.03)-cil(p-e.yyx,1.,.085,.03)));float r=length(p.xz),mat_=.0,ao=1.;
    if(abs(p.y)>.07&&r<.97){float s=sign(p.y);vec2 q=vec2(p.x,-p.z*s);float w=.006;float h=rel(q);vec2 g=vec2(rel(q+vec2(w,0))-h,rel(q+vec2(0,w))-h)/w;n=normalize(n-vec3(g.x,0.,-g.y*s)*.9);ao=mix(.62,1.,smoothstep(0.,.05,h));mat_=.06*(zg(vec3(q*60.,1.))-.5);n=normalize(n+mat_*vec3(1,0,1));}
    else if(r>.95){n=normalize(n+.55*sin(atan(p.z,p.x)*90.)*vec3(-p.z,0.,p.x));}
    n=n.xzy*vec3(1,-1,1);n=R*n;vec3 v=vec3(0,0,1);if(n.z<0.)n.z=.02;n=normalize(n);vec3 F=mix(vec3(1.,.55,.095),vec3(1.,.86,.55),pow(1.-n.z,5.));S+=vec4(med(reflect(-v,n))*F*ao*1.12,1.);}
  o=S.a>0.?vec4(ies(S.rgb/S.a),S.a/36.):vec4(0);}`;
  /* butonul: un lingou lustruit, luminat din stânga-sus, cu margine groasă și șanț; se întinde pe nouă bucăți */
  const LINGOU = CAP + `out vec4 o; vec3 ies(vec3 c){c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
float cut(vec2 p,vec2 b,float r){p=abs(p)-b+r;return length(max(p,0.))+min(max(p.x,p.y),0.)-r;}
float q3(float d,float w){float x=clamp(-d/w,0.,1.);return sqrt(1.-(1.-x)*(1.-x));}
float H(vec2 p){float d=cut(p,vec2(98.,34.),18.);float h=9.*q3(d,8.);h-=3.2*(smoothstep(-8.5,-10.,d)-smoothstep(-12.5,-14.,d));h+=2.2*q3(d+14.,16.);return h;}
void main(){vec4 S=vec4(0);for(int k=0;k<16;k++){vec2 p=(gl_FragCoord.xy-O-.5+(vec2(k&3,k>>2)+.5)/4.)/M*vec2(200,84)-vec2(100,42);p.y-=5.;float d=cut(p,vec2(98.,34.),18.);
    if(d>.0){float j=cut(p+vec2(0,8.),vec2(98.,34.),18.);if(j<0.){float w=smoothstep(-34.,-42.,p.y);S+=vec4(mix(vec3(.30,.13,.012),vec3(.05,.02,.0),w)*(.7+.5*smoothstep(-1.6,-.2,j)*smoothstep(.0,-.3,j)),1.);}continue;}
    vec2 e=vec2(.4,0);vec3 n=normalize(vec3(H(p-e.xy)-H(p+e.xy),H(p-e.yx)-H(p+e.yx),1.1));n=normalize(n+vec3(0.,.05*(zg(vec3(p.y*5.,p.x*.05,1.))-.5),0.));vec3 r=reflect(vec3(0,0,-1),n);
    vec3 c=mix(vec3(.16,.10,.05),vec3(.62,.62,.62),smoothstep(-.6,.8,r.y))+vec3(1.,.95,.85)*2.6*smoothstep(.30,.55,r.y)*smoothstep(.98,.75,r.y)+vec3(.5,.8,1.)*.5*smoothstep(.5,.9,-r.y);c+=vec3(1.,.93,.8)*.55*smoothstep(-26.,30.,p.y);S+=vec4(c*vec3(1.,.60,.12)*.95,1.);}
  o=S.a>0.?vec4(ies(S.rgb/S.a),S.a/16.):vec4(0);}`;
  const VS = '#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),0.,1.);}';
  const B = {}, SURSE = { MONEDA, LINGOU }, ia = n => { if (B[n]) return B[n]; const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, SURSE[n]]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(n + ': ' + gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return (B[n] = p); };
  gl.bindVertexArray(gl.createVertexArray());
  const tex = (w, h, f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return t; };
  const scoate = (w, h) => { const d = new Uint8Array(w * h * 4); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); let s = ''; for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode.apply(null, d.subarray(i, i + 32768)); return JSON.stringify([w, h, btoa(s)]); };
  const tinta = (w, h) => { const f = gl.createFramebuffer(), t = tex(w, h, gl.RGBA8); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };
  window.moneda = (N, K) => { tinta(N * K, N * 2); const p = ia('MONEDA'), u = n => gl.getUniformLocation(p, n); gl.useProgram(p); gl.uniform2f(u('M'), N, N); gl.enable(gl.SCISSOR_TEST); for (let r = 0; r < 2; r++) for (let i = 0; i < K; i++) { gl.uniform2f(u('O'), i * N, (1 - r) * N); gl.uniform1i(u('T'), r); gl.uniform1f(u('A'), i / K * 2 * Math.PI); gl.scissor(i * N, (1 - r) * N, N, N); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); } gl.disable(gl.SCISSOR_TEST); return scoate(N * K, N * 2); };
  window.lingou = () => { tinta(600, 252); const p = ia('LINGOU'), u = n => gl.getUniformLocation(p, n); gl.useProgram(p); gl.uniform2f(u('M'), 600, 252); gl.uniform2f(u('O'), 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); return scoate(600, 252); };
  window.ok = 1;
})();
