/* randari.js — insigna +18 din bara de sus: placă ovală cu ramă de metal, inel de neon roșu, email și cifre în relief, cu umbra ei pe grindă.
   Fețele sunt la fel, deci foaia ține o jumătate de tur; pagina o parcurge de două ori pentru 360°. Pornit de randeaza.mjs. */
(() => {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2');
  const FS = `#version 300 es
precision highp float; precision highp int; out vec4 o; uniform vec2 M,O; uniform float A; uniform sampler2D T; mat3 R,I;
const vec3 L=normalize(vec3(-.42,.78,.95)); const float SPATE=-.95;
float cut(vec2 p){p=abs(p)-vec2(1.35,.97)+.93;return length(max(p,0.))+min(max(p.x,p.y),0.)-.93;}
float ext(float d,float z,float h,float r){vec2 w=vec2(d,abs(z)-h)+r;return min(max(w.x,w.y),0.)+length(max(w,0.))-r;}
/* distanța până la cifre; textura acoperă 2.4 × 1.5 unități */
float txt(vec2 p){vec2 q=abs(p)-vec2(1.17,.72);float a=max(max(q.x,q.y),0.);return texture(T,clamp(p,vec2(-1.17,-.72),vec2(1.17,.72))/vec2(2.4,1.5)+.5).r+a;}
/* x = distanța, y = materialul: 1 metal, 2 email, 3 neon, 4 cifre */
vec2 H(vec3 p){float d=cut(p.xy);vec2 r=vec2(max(ext(d,p.z,.23,.07),-(d+.16)),1.);
  float e=ext(d+.08,p.z,.12,.02);if(e<r.x)r=vec2(e,2.);
  float n=length(vec2(d+.235,abs(p.z)-.13))-.05;if(n<r.x)r=vec2(n,3.);
  float c=ext(txt(vec2(p.x*sign(p.z+1e-5),p.y)),p.z,.215,.03);if(c<r.x)r=vec2(c,4.);return r;}
vec3 N(vec3 p){vec2 e=vec2(.004,0);return normalize(vec3(H(p+e.xyy).x-H(p-e.xyy).x,H(p+e.yxy).x-H(p-e.yxy).x,H(p+e.yyx).x-H(p-e.yyx).x));}
float umbra(vec3 p,vec3 l,float k,float m){float s=1.,t=.03;for(int i=0;i<34;i++){float h=H(p+l*t).x;s=min(s,k*h/t);t+=clamp(h*.8,.015,.25);if(s<.005||t>m)break;}return clamp(s,0.,1.);}
float ao(vec3 p,vec3 n){float a=0.,w=1.;for(int i=1;i<5;i++){float h=.045*float(i);a+=(h-H(p+n*h).x)*w;w*=.7;}return clamp(1.-3.2*a,.12,1.);}
/* studioul văzut în reflexii: panou mare de lumină sus-stânga, unul rece în dreapta, podea întunecată */
vec3 med(vec3 r){vec3 c=mix(vec3(.03,.035,.05),vec3(.42,.47,.55),smoothstep(-.35,.9,r.y));vec3 X=normalize(cross(L,vec3(0,1,0))),Y=cross(X,L);vec2 q=vec2(dot(r,X),dot(r,Y))/max(dot(r,L),.001);
  if(dot(r,L)>0.)c+=vec3(1.,.95,.88)*4.*smoothstep(.62,.46,abs(q.x))*smoothstep(.36,.24,abs(q.y));
  c+=vec3(.45,.72,1.)*2.4*smoothstep(.80,.96,dot(r,normalize(vec3(.9,.1,.35))));c+=vec3(.9,.95,1.)*1.1*smoothstep(.10,.02,abs(r.y-.16))*smoothstep(-.2,.5,r.z);return c;}
vec3 ies(vec3 c){c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
void main(){float a=A,ca=cos(a),sa=sin(a),b=.13,cb=cos(b),sb=sin(b);R=mat3(1,0,0,0,cb,sb,0,-sb,cb)*mat3(ca,0,-sa,0,1,0,sa,0,ca);I=transpose(R);vec4 S=vec4(0);
  for(int k=0;k<16;k++){vec2 u=((gl_FragCoord.xy-O-.5+(vec2(k%4,k/4)+.5)/4.)/M-.5)*vec2(3.6,2.88)+vec2(0,-.12);
    vec3 C=vec3(0,0,9),D=normalize(vec3(u,0)-C),ro=I*C,rd=I*D;float t=7.2;vec2 h;bool ok=false;for(int i=0;i<110;i++){h=H(ro+rd*t);if(h.x<.0012){ok=true;break;}t+=h.x*.85;if(t>10.8)break;}
    if(!ok){/* grinda din spate: umbra moale a insignei și lumina roșie care cade pe metal */
      vec3 p=C+D*((SPATE-C.z)/D.z);float s=0.;for(int j=0;j<6;j++){float g=float(j)*1.047+float(k)*.39;vec3 l=normalize(L+.10*vec3(cos(g),sin(g),0));vec3 q=I*p,m=I*l;s+=umbra(q,m,9.,4.2);}
      float al=.80*(1.-s/6.);vec2 z=u/vec2(max(abs(ca),.22),1.);float g=.42*exp(-3.4*max(cut(z)*max(abs(ca),.35),0.))*(.25+.75*abs(ca));
      vec2 m=smoothstep(vec2(1.78,1.42),vec2(1.22,.86),abs(u-vec2(0,-.12)));float f=m.x*m.y;al*=f;g*=f;float w=g+al*(1.-g);S+=vec4(vec3(1.,.07,.12)*g,w);continue;}
    vec3 p=ro+rd*t,n=N(p),v=-D;float oc=ao(p,n),um=umbra(p+n*.01,I*L,14.,3.),mt=h.y,d=cut(p.xy);vec3 nw=R*n;float df=max(dot(nw,L),0.)*um,fr=pow(1.-clamp(dot(nw,v),0.,1.),5.);vec3 rf=med(reflect(-v,nw)),c;
    float rosu=.030/(.012+pow(abs(d+.235),2.)+pow(abs(abs(p.z)-.15),2.));vec3 neon=vec3(1.,.035,.07);
    if(mt<1.5)c=rf*mix(vec3(.74,.76,.80),vec3(1),fr)*mix(.35,1.,oc)*mix(.6,1.,um)+neon*rosu*.16*step(d,-.1);
    else if(mt<2.5)c=vec3(.16,.006,.014)*(df*2.2+.35*oc)+rf*(.045+.8*fr)*oc+neon*rosu*.13*oc;
    else if(mt<3.5)c=mix(vec3(1.5,.05,.09),vec3(3.2,1.1,1.05),pow(clamp(dot(nw,v),0.,1.),3.))+rf*.05;
    else {float z=smoothstep(.12,.21,abs(p.z));c=vec3(.93,.94,.97)*(df*1.15+.42*oc)*mix(.55,1.,z)+rf*(.05+.6*fr)+neon*rosu*.035+vec3(.10)*z;}
    S+=vec4(ies(c*.95),1.);}
  S/=16.;o=S.a>0.?vec4(S.rgb/S.a,S.a):vec4(0);}`;
  const VS = '#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),0.,1.);}';
  /* cifrele: conturul fontului devine hartă de distanțe */
  const cifre = () => {
    const W = 480, H = 300, w = 240, h = 150, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
    x.font = '900 100px "Arial Black",Arial,sans-serif'; x.textAlign = 'center'; const m = x.measureText('+18'), la = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, inalt = m.actualBoundingBoxAscent;
    x.translate(W / 2, H / 2); x.scale(1.83 * 200 / la, .84 * 200 / inalt); x.fillStyle = '#000'; x.fillText('+18', (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, inalt / 2);
    const p = x.getImageData(0, 0, W, H).data, plin = (i, j) => i >= 0 && j >= 0 && i < W && j < H && p[(j * W + i) * 4 + 3] > 127, d = new Float32Array(w * h), Q = 36;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = i * 2, Y = (h - 1 - j) * 2, e = plin(X, Y); let b = Q * Q; for (let v = -Q; v <= Q; v++) for (let u = -Q; u <= Q; u++) { const r = u * u + v * v; if (r < b && plin(X + u, Y + v) !== e) b = r; } d[j * w + i] = (e ? -1 : 1) * (Math.sqrt(b) - .5) / 200; }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, d);
    for (const [k, q] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, q);
    return t;
  };
  window.insigna = (w, h, X, Y) => {   // X × Y cadre, pe rânduri, ca foaia să încapă în orice placă video
    const K = X * Y, W = w * X, H = h * Y;
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const T = cifre(), f = gl.createFramebuffer(), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.bindVertexArray(gl.createVertexArray()); gl.viewport(0, 0, W, H); gl.useProgram(p); gl.bindTexture(gl.TEXTURE_2D, T); const u = n => gl.getUniformLocation(p, n); gl.uniform2f(u('M'), w, h); gl.enable(gl.SCISSOR_TEST);
    for (let i = 0; i < K; i++) { const x = i % X * w, y0 = (Y - 1 - Math.floor(i / X)) * h; gl.uniform2f(u('O'), x, y0); gl.uniform1f(u('A'), i / K * Math.PI); for (let y = 0; y < h; y += 30) { gl.scissor(x, y0 + y, w, 30); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); } }
    const d = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, d); let s = ''; for (let i = 0; i < d.length; i += 32768) s += String.fromCharCode.apply(null, d.subarray(i, i + 32768)); return JSON.stringify([W, H, btoa(s)]);
  };
  window.ok = 1;
})();
