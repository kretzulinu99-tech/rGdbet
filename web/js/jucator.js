/* jucator.js — fotbalistul 3D, același la conectare și în cont: privit din spate, cu numele și numărul contului pe tricou.
   Fișierul (public/assets/jucator.bin) e făcut de tools/jucator; lumina stadionului e măsurată acolo, aici se desenează doar.
   • WebGL2 fără biblioteci, un singur canvas; fără WebGL2 panoul rămâne cu scena din spate
   • desenează doar cât e pe ecran: se oprește la derulare, în fundal și sub ferestre; cu „reduce motion” rămâne o imagine
   • la conectare tricoul e neutru sau poartă numele care se scrie în formular; numele contului apare abia după autentificare */
(function () {
  'use strict';
  var H = document.documentElement, cv = document.getElementById('jucator') || document.createElement('canvas'); cv.id = 'jucator'; cv.setAttribute('aria-hidden', 'true');   // layout-shell.js îl pune în panou
  var CULORI = [['albastru', '#17529b', 'Albastru'], ['rosu', '#b40f24', 'Roșu'], ['verde', '#0a7a45', 'Verde'], ['galben', '#f2b705', 'Galben'], ['violet', '#4c27a8', 'Violet'], ['turcoaz', '#0a8f9c', 'Turcoaz'], ['alb', '#e9edf4', 'Alb'], ['negru', '#15181f', 'Negru']], CHEIE = 'rgb_kit';
  var cine = { nume: '', nivel: 10 }, scris = '';
  function kit() { var k = {}; try { k = JSON.parse(localStorage.getItem(CHEIE) || '{}') || {}; } catch (e) { } var c = CULORI.some(function (x) { return x[0] === k.c; }) ? k.c : 'albastru', n = parseInt(k.n); return { c: c, n: n >= 1 && n <= 99 ? n : Math.max(1, Math.min(99, cine.nivel)) }; }
  window.rgKit = {
    CULORI: CULORI, citeste: kit,
    scrie: function (o) { var k = {}; try { k = JSON.parse(localStorage.getItem(CHEIE) || '{}') || {}; } catch (e) { } if (o.c) k.c = o.c; if (o.n) k.n = o.n; localStorage.setItem(CHEIE, JSON.stringify(k)); imbraca(); }
  };

  /* ── fișierul: legăturile dintre triunghiuri se refac din muchie în muchie, punctele din predicție + abatere (vezi tools/jucator/codec.mjs) ── */
  function despacheteaza(buf) {
    var d = new DataView(buf), n = d.getUint32(4, true), A = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), o = 8 + n, S = {}, i = {}, R = {};
    A.s.forEach(function (x) { S[x[0]] = new Uint8Array(buf, o, x[1]); i[x[0]] = 0; o += x[1]; });
    var op = S.op, ex = S.ex, lat = S.lat, HM = (1 << 19) - 1; function cit(k) { var v = S[k][i[k]++]; if (v === 255) { v = lat[i.lat] | lat[i.lat + 1] << 8; i.lat += 2; } return v & 1 ? -(v + 1) / 2 : v / 2; }
    A.g.forEach(function (g) {
      var N = g.v, Q = new Int32Array(N * 3), U = g.u ? new Int16Array(N * 2) : null, at = {}, T = new Uint16Array(g.t * 3), nt = 0, cate = 0, nx = new Int32Array(N).fill(-1), pv = new Int32Array(N).fill(-1), ha = new Uint32Array(HM + 1).fill(0xffffffff), st = [], u0 = -1;
      g.a.forEach(function (x) { at[x] = new Uint8Array(N); });
      function are(a, b, pune) { var k = a * 65536 + b, h = Math.imul(k, 2654435761) >>> 13; for (; ;) { var v = ha[h]; if (v === k) return true; if (v === 0xffffffff) { if (pune) ha[h] = k; return false; } h = h + 1 & HM; } }
      function nou(a, b, c) {
        var v = cate++, k; for (k = 0; k < 3; k++) Q[v * 3 + k] = cit('p' + k) + (a < 0 ? (u0 < 0 ? 0 : Q[u0 * 3 + k]) : Q[a * 3 + k] + Q[b * 3 + k] - Q[c * 3 + k]);
        if (U) for (k = 0; k < 2; k++) U[v * 2 + k] = cit('u' + k) + (a < 0 ? (u0 < 0 ? 0 : U[u0 * 2 + k]) : U[a * 2 + k] + U[b * 2 + k] - U[c * 2 + k]);
        g.a.forEach(function (x) { at[x][v] = cit(x) + (a < 0 ? 128 : at[x][a] + at[x][b] >> 1); }); u0 = v; return v;
      }
      function vechi() { var v = ex[i.ex] | ex[i.ex + 1] << 8; i.ex += 2; return v; }
      function tri(a, b, c) { T[nt++] = a; T[nt++] = b; T[nt++] = c; are(a, b, 1); are(b, c, 1); are(c, a, 1); }
      while (nt < T.length) {
        var v = [0, 0, 0].map(function () { return op[i.op++] === 0 ? nou(-1) : vechi(); }); tri(v[0], v[1], v[2]);
        for (var k = 2; k >= 0; k--) st.push(v[(k + 1) % 3], v[k], v[(k + 2) % 3]);
        nx[v[1]] = v[0]; pv[v[0]] = v[1]; nx[v[0]] = v[2]; pv[v[2]] = v[0]; nx[v[2]] = v[1]; pv[v[1]] = v[2];
        while (st.length) { var c = st.pop(), b = st.pop(), a = st.pop(), x; if (are(a, b)) continue; var s = op[i.op++]; if (s === 4) continue; x = s === 0 ? nou(a, b, c) : s === 1 ? nx[b] : s === 2 ? pv[a] : vechi(); tri(a, b, x); nx[a] = x; pv[x] = a; nx[x] = b; pv[b] = x; st.push(a, x, b, x, b, a); }
      }
      var P = new Float32Array(N * 3); for (var j = 0; j < N * 3; j++) P[j] = Q[j] / A.pas; R[g.n] = { P: P, T: T, U: U, at: at, n: N };
    });
    return R;
  }
  /* normalele se calculează din forme; la cusătura dintre bucățile de piele se adună, ca să nu se vadă */
  function normale(R) {
    var com = new Map(); Object.keys(R).forEach(function (k) {
      var g = R[k], P = g.P, T = g.T, N = new Float32Array(P.length); for (var i = 0; i < T.length; i += 3) { var a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3, x1 = P[b] - P[a], y1 = P[b + 1] - P[a + 1], z1 = P[b + 2] - P[a + 2], x2 = P[c] - P[a], y2 = P[c + 1] - P[a + 1], z2 = P[c + 2] - P[a + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; [a, b, c].forEach(function (q) { N[q] += x; N[q + 1] += y; N[q + 2] += z; }); } g.N = N;
      if (/^piele/.test(k)) for (var j = 0; j < g.n; j++) { var h = Math.round(P[j * 3] * 8e3) + ',' + Math.round(P[j * 3 + 1] * 8e3) + ',' + Math.round(P[j * 3 + 2] * 8e3), l = com.get(h); if (l) l.push([N, j]); else com.set(h, [[N, j]]); }
    });
    com.forEach(function (l) { if (l.length < 2) return; var s = [0, 0, 0]; l.forEach(function (q) { for (var x = 0; x < 3; x++) s[x] += q[0][q[1] * 3 + x]; }); l.forEach(function (q) { for (var x = 0; x < 3; x++) q[0][q[1] * 3 + x] = s[x]; }); });
  }

  /* ── desenul ── */
  var VS = '#version 300 es\nprecision highp float;layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec4 l;layout(location=3)in vec2 u;uniform mat4 M;uniform float r;uniform vec2 cap;uniform float fir,gros;out vec3 vp,vn,vb;out vec4 vl;out vec2 vu;out float ve,vh;' +
    'void main(){vec3 q=p,N=n.xyz;ve=n.w;vh=0.;vb=p;' +
    'if(gros>0.){float h=(float(gl_InstanceID)+.5)/fir;vh=h;vec3 rd=normalize(p-vec3(0,1.705,.012));N=normalize(mix(normalize(N),rd,.72));float sus=smoothstep(1.62,1.80,p.y);float g=gros*(.08+.92*ve)*(1.10-.20*sus)*(1.+.13*sin(p.x*95.+p.y*61.)*sin(p.z*83.-p.y*47.));q+=N*g*h;}' +
    'float t=smoothstep(.98,1.34,q.y)*(1.-smoothstep(1.44,1.60,q.y))*smoothstep(.36,.15,abs(q.x));q.z+=q.z*t*r*.028;q.x+=q.x*t*r*.010;q.y+=r*.0026*smoothstep(1.16,1.45,q.y);' +
    'float w=smoothstep(1.565,1.665,q.y);if(w>0.){vec3 o=vec3(0,1.60,-.005);float a=cap.x*w,b=cap.y*w,c=cos(a),s=sin(a),d=cos(b),e=sin(b);mat3 Y=mat3(c,0,-s,0,1,0,s,0,c),X=mat3(1,0,0,0,d,e,0,-e,d),Z=Y*X;q=o+Z*(q-o);N=Z*N;}' +
    'vp=q;vn=N;vl=l;vu=u*.001*32767.;gl_Position=M*vec4(q,1);}';
  var FS = '#version 300 es\nprecision highp float;precision highp sampler3D;in vec3 vp,vn,vb;in vec4 vl;in vec2 vu;in float ve,vh;out vec4 o;uniform int mat;uniform vec3 cam,kc,ac,pc,Lc,Lr,Ls,Cc,Cr;uniform sampler2D ts;uniform sampler3D zg;uniform float px;' +
    'vec3 lum(vec3 N,vec3 V,vec3 L,vec3 C,float s,vec3 al,float ro,float f0,vec3 wr){float nl=dot(N,L);vec3 d=max(vec3(0),(nl+wr)/(1.+wr));float a=ro*ro,a2=a*a;vec3 h=normalize(L+V);float nh=max(0.,dot(N,h)),nv=max(.04,dot(N,V)),k=nh*nh*(a2-1.)+1.,D=a2/(3.1416*k*k),F=f0+(1.-f0)*pow(1.-max(0.,dot(V,h)),5.),G=.25/mix(1.,nv*max(nl,0.),1.-a*.5)/max(.12,mix(nv,1.,a));return C*s*(al*d*.3183+D*F*G*max(nl,0.));}' +
    'float zgm(vec3 q){return texture(zg,q).r;}' +
    'void main(){vec3 N=normalize(vn),V=normalize(cam-vp);bool din=!gl_FrontFacing;if(din)N=-N;float ao=vl.x,sk=vl.y,sr=vl.z,ss=vl.w,ro=.62,f0=.04,sh=0.;vec3 al=kc,wr=vec3(.10),em=vec3(0);' +
    // tricou și șort: țesătură cu dungi fine în ton, cusături, manșete, numele și numărul
    'if(mat==0||mat==2){float d=(vu.x+vu.y*.55)*46.;float dg=smoothstep(.30,.42,abs(fract(d)-.5))-.5;al*=1.+dg*.085*smoothstep(1.2,.5,px*.09*46.);float t=ve*63.75;if(mat==0){bool mn=abs(vu.x)>.235&&mod(vu.y,1.)>.10&&vu.y>1.1;vec2 q=vec2((.2-vu.x)/.4,(1.52-vu.y)/.5);vec4 s=texture(ts,q);if(vu.y<1.7&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){al=mix(al,pc,s.r);al*=1.-.35*s.g*(1.-s.r);ro=mix(ro,.5,s.r);}if(mn)al=mix(al,ac,smoothstep(.5,-.5,(t-15.)/max(1.2,px*1000.)));float c=mn?20.:17.;al*=1.-.30*smoothstep(1.6+px*500.,.4,abs(t-c));}else{al*=.93;al=mix(al,ac,smoothstep(.5,-.5,(t-8.)/max(1.2,px*1000.)));al*=1.-.28*smoothstep(1.6+px*500.,.4,abs(t-16.));}al*=.94+.12*zgm(vp*9.);sh=.45;}' +
    'else if(mat==1){al=ac;sh=.4;}' +
    // piele
    'else if(mat==3){float z1=zgm(vp*6.1),z2=zgm(vp*23.);al=vec3(.150,.070,.038)*(.84+.26*z1+.10*z2);ro=.54+.10*z2;f0=.028;wr=vec3(.30,.13,.08);N=normalize(N+(vec3(z2,zgm(vp*23.+.33),z1)-.5)*.10);}' +
    'else if(mat==4){al=vp.y>.446?ac:kc*.96;float rb=abs(fract(vp.y*110.)-.5);al*=1.-.05*rb;sh=.45;if(vp.y>.408&&vp.y<.427)al=ac;}' +
    'else if(mat==5){al=vp.y<.004?vec3(.03):vec3(.52,.54,.58);if(vp.y>.004&&vp.y<.016)al=ac*.6;ro=.45;}' +
    // păr: straturi din ce în ce mai rare, cu bucle
    'else if(mat==6){float f=zgm(vb*3.1+.37);vec3 w=vec3(cos(vh*7.+f*19.),sin(vh*6.+f*23.),sin(vh*7.+f*17.+1.6))*.0042*vh;float a=zgm((vb+w)*15.),b=zgm((vb-w*.6)*41.+.21);float m=a*.66+b*.34;float pr=mix(.12,.57,pow(vh,1.3));float al2=smoothstep(pr-.05,pr+.07,m);if(al2<.35)discard;al=mix(vec3(.0060,.0040,.0030),vec3(.062,.034,.020),smoothstep(.40,.92,m)*(.15+.85*vh));ro=.70;f0=.022;float ad=.18+.82*vh*vh;ao*=ad;sk*=ad;sr*=(.25+.75*vh)*.6;ss*=(.25+.75*vh)*.6;wr=vec3(.34,.25,.18);N=normalize(N+(vec3(a,b,f)-.55)*.9);}' +
    'if(din){if(mat==0&&abs(vu.x)<.215){ao=.55;sk=.42;sr=.1;ss=.1;}else{al*=.5;ao=.42;sk*=.3;sr*=.25;ss*=.25;}}ao=max(ao,mat<3?.30:.10);if(mat<3){sr*=.8;ss*=.55;}float nv=max(0.,dot(N,V)),fr=pow(1.-nv,4.);' +
    'vec3 cer=mix(vec3(.030,.052,.040),mix(vec3(.13,.18,.30),Cr*.055,.35),N.y*.5+.5);vec3 c=al*cer*ao*(1.-.25*fr);' +
    'c+=lum(N,V,Lc,Cc,sk,al,ro,f0,wr)+lum(N,V,Lr,Cr,sr,al,ro,f0,wr*.5)+lum(N,V,Ls,Cr*.72,ss,al,ro,f0,wr*.5);' +
    'c+=sh*fr*(al*.6+.05)*(cer*1.6+Cr*.05*(sr*max(0.,dot(N,Lr)+.4)+ss*max(0.,dot(N,Ls)+.4)))*ao;c+=cer*fr*.14*ao*(1.-sh);' +
    'c*=1.12;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(.4545));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;o=vec4(c,1);}';
  var VU = '#version 300 es\nlayout(location=0)in vec3 p;uniform mat4 M;out vec2 q;void main(){q=p.xz;gl_Position=M*vec4(p.x*1.05,-.012,p.z*.62,1);}', FU = '#version 300 es\nprecision mediump float;in vec2 q;out vec4 o;void main(){float a=smoothstep(1.,.05,length(q));vec2 g=vec2(abs(q.x)-.20,q.y+.03)*vec2(5.2,3.6);float t=smoothstep(1.,.15,length(g));o=vec4(0,0,0,a*.34+t*.45);}';
  var G = null, gl, date = null, cere = null, viu = { yaw: 0, pit: 0, cap: 0, t: 0, ac: 0, desen: 0, tot: H.dataset.stare === 'login' ? 1 : 0, scara: 0 }, vizibil = false, murdar = true, opreste = null, W = 0, Hh = 0;
  var norm = function (v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
  function compune(a, b) { var p = gl.createProgram(); [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(p, s); p['s' + x[0]] = s; }); gl.linkProgram(p); return p; }
  function leaga(p) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('jucator: ' + (gl.getShaderInfoLog(p['s' + gl.VERTEX_SHADER]) || '') + (gl.getShaderInfoLog(p['s' + gl.FRAGMENT_SHADER]) || '') + gl.getProgramInfoLog(p)); var u = { p: p }, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p: p, u: u }; }
  function program(a, b) { return leaga(compune(a, b)); }
  /* zgomot 3D care se repetă fără cusături: celule pentru bucle, țesătură și piele */
  function zgomot() {
    var n = 32, c = 8, D = new Uint8Array(n * n * n), s = 11, r = function () { return (s = s * 16807 % 2147483647) / 2147483647; }, pt = []; for (var i = 0; i < c * c * c; i++) pt.push(r(), r(), r());
    for (var z = 0; z < n; z++) for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var X = x / n * c, Y = y / n * c, Z = z / n * c, b = 9; for (var k = -1; k <= 1; k++) for (var j = -1; j <= 1; j++) for (var a = -1; a <= 1; a++) { var cx = Math.floor(X) + a, cy = Math.floor(Y) + j, cz = Math.floor(Z) + k, q = (((cz + c) % c) * c * c + ((cy + c) % c) * c + (cx + c) % c) * 3, d = (cx + pt[q] - X) * (cx + pt[q] - X) + (cy + pt[q + 1] - Y) * (cy + pt[q + 1] - Y) + (cz + pt[q + 2] - Z) * (cz + pt[q + 2] - Z); if (d < b) b = d; } D[(z * n + y) * n + x] = Math.max(0, 255 * (1 - Math.sqrt(b) * .95)); }
    var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, n, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, D); gl.generateMipmap(gl.TEXTURE_3D); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t;
  }
  function construieste(R) {
    gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power', stencil: false }); if (!gl) return false;
    G = { p: program(VS, FS), u: program(VU, FU), sp: {}, g: {}, ts: gl.createTexture() }; viu.desen = 0; G.zg = zgomot();
    Object.keys(R).forEach(function (k) {
      var g = R[k], n = g.n, a = gl.createVertexArray(), N = new Int8Array(n * 4), L = new Uint8Array(n * 4), i, e = g.at.e; for (i = 0; i < n; i++) { var l = Math.hypot(g.N[i * 3], g.N[i * 3 + 1], g.N[i * 3 + 2]) || 1; for (var x = 0; x < 3; x++) N[i * 4 + x] = Math.round(g.N[i * 3 + x] / l * 127); N[i * 4 + 3] = e ? e[i] >> 1 : 0; L[i * 4] = g.at.cer[i]; L[i * 4 + 1] = g.at.cheie[i]; L[i * 4 + 2] = g.at.dr[i]; L[i * 4 + 3] = g.at.st[i]; }
      gl.bindVertexArray(a); [[g.P, 3, gl.FLOAT, false], [N, 4, gl.BYTE, true], [L, 4, gl.UNSIGNED_BYTE, true], [g.U, 2, gl.SHORT, true]].forEach(function (b, j) { if (!b[0]) return; gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, b[0], gl.STATIC_DRAW); gl.enableVertexAttribArray(j); gl.vertexAttribPointer(j, b[1], b[2], b[3], 0, 0); });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.T, gl.STATIC_DRAW); G.g[k] = { a: a, n: g.T.length };
    });
    var a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); G.jos = a;
    return true;
  }
  /* numele și numărul: r = litera, g = conturul din jur */
  var tipar = document.createElement('canvas');
  function imprima(nume, nr) {
    var w = tipar.width = 512, h = tipar.height = 640, c = tipar.getContext('2d'), F = getComputedStyle(H).getPropertyValue('--f-t') || 'Rajdhani,sans-serif'; c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    function scrie(t, y, mar, lat, sx) { c.save(); c.font = '700 ' + mar + 'px ' + F; var l = c.measureText(t).width * sx, k = Math.min(1, lat / l); c.translate(w / 2, y); c.scale(sx * k, 1); c.strokeStyle = '#0f0'; c.lineWidth = mar * .055; c.strokeText(t, 0, 0); c.fillStyle = '#f00'; c.fillText(t, 0, 0); c.restore(); }
    if (nume) scrie(nume, 180, 124, 400, 1.02); if (nr) scrie(String(nr), 548, 430, 372, 1.04);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.ts); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tipar); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); var an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  }
  var lin = function (h) { return [1, 3, 5].map(function (i) { return Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2); }); }, cul = {};
  function imbraca() {
    var login = H.dataset.stare === 'login', k = login ? { c: 'albastru', n: 10 } : kit(), c = lin(CULORI.find(function (x) { return x[0] === k.c; })[1]), deschis = c[0] * .3 + c[1] * .6 + c[2] * .1 > .32;
    cul.kc = c; cul.pc = deschis ? [.012, .016, .03] : [.86, .88, .92]; cul.ac = deschis ? [.02, .03, .06] : [.80, .83, .88]; if (k.c === 'negru') cul.ac = [.75, .5, .05];
    var a = (getComputedStyle(H).getPropertyValue('--a').trim() || '38 208 255').split(/\s+/).map(function (v) { return Math.pow(v / 255, 2.2); }), m = Math.max(a[0], a[1], a[2]) || 1; cul.Cr = [0, 1, 2].map(function (i) { return ([.80, .92, 1.1][i] * .55 + a[i] / m * .45) * 7; }); cul.Cc = [3.3, 3.2, 3.05];
    var asteapta = !login && cine.nume && 'schelet' in H.dataset && !/"n"/.test(localStorage.getItem(CHEIE) || ''), n = asteapta ? '' : k.n, t = (login ? scris || 'rGdbet' : cine.nume || 'rGdbet').slice(0, 16);
    if (G) { if (G.scris !== t + '|' + n) { imprima(t, n); G.scris = t + '|' + n; } murdar = true; trezeste(); }
  }
  /* la conectare se vede corpul întreg, în cont camera e aproape; `tot` duce încadrarea lin de la una la alta, cu capul în același loc */
  function matrice(yaw, pit) {
    var D = 5.2, ey = 1.05, sus = 1.935, s = Math.max(1, cv.clientWidth) / .99, h = Math.max(1, cv.clientHeight); if (H.dataset.stare === 'login') viu.scara = Math.min(s, h / 2.03); if (viu.tot > 0 && viu.scara) { var k = viu.tot * viu.tot * (3 - 2 * viu.tot); s = s * Math.pow(viu.scara / s, k); }
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit), w = cv.clientWidth || 1, ox = 1.15;
    /* rotire după y, apoi puțin după x în jurul pieptului; camera stă în spatele jucătorului și privește spre +z */
    var X = [cy, 0, sy], Z0 = [-sy, 0, cy], Y = [-sp * Z0[0], cp, -sp * Z0[2]], Z = [cp * Z0[0], sp, cp * Z0[2]], ty = ox - cp * ox, tz = -sp * ox, fx = -D * 2 * s / w, fy = D * 2 * s / h, by = (ey - sus) * 2 * s / h + 1, n = 3, f = 8, A = (f + n) / (f - n), B = -2 * f * n / (f - n);
    var dz = [Z[0], Z[1], Z[2], tz + D], r0 = [X[0] * fx, X[1] * fx, X[2] * fx, 0], r1 = [Y[0] * fy + dz[0] * by, Y[1] * fy + dz[1] * by, Y[2] * fy + dz[2] * by, (ty - ey) * fy + dz[3] * by], r2 = [dz[0] * A, dz[1] * A, dz[2] * A, dz[3] * A + B], M = new Float32Array(16); [r0, r1, r2, dz].forEach(function (r, i) { for (var j = 0; j < 4; j++) M[j * 4 + i] = r[j]; });
    var e = [0, ey - ty, -D - tz], cam = [0, 1, 2].map(function (i) { return X[i] * e[0] + Y[i] * e[1] + Z[i] * e[2]; }); return { M: M, cam: cam, px: 1 / (s * (cv.width / w)), jos: h / s > 1.9 };
  }
  var LC = norm([.70, .74, -.42]), LR = norm([-.78, .42, .58]), LS = norm([.82, .34, .52]);
  var PIESE = [['tricou', 0], ['guler', 1], ['sort', 2], ['piele1', 3], ['piele2', 3], ['jambiere', 4], ['ghete', 5], ['par', 6]];
  function pune(u, m, r, fir) {
    gl.useProgram(u.p); gl.uniformMatrix4fv(u.M, false, m.M); gl.uniform1f(u.r, r); gl.uniform2f(u.cap, viu.cap, -viu.pit * .8); gl.uniform1f(u.gros, fir > 1 ? .078 : 0); gl.uniform1f(u.fir, fir); gl.uniform3fv(u.cam, m.cam); gl.uniform1f(u.px, m.px); gl.uniform1i(u.ts, 0); gl.uniform1i(u.zg, 1);
    gl.uniform3fv(u.Lc, LC); gl.uniform3fv(u.Lr, LR); gl.uniform3fv(u.Ls, LS); ['kc', 'ac', 'pc', 'Cc', 'Cr'].forEach(function (k) { gl.uniform3fv(u[k], cul[k]); });
  }
  /* după primul desen, materialele mari primesc programe scurte, doar ale lor (cu 20% mai rapid); se compilează în fundal și intră pe rând, când sunt gata */
  function separate() {
    var x = gl.getExtension('KHR_parallel_shader_compile'), a = G; if (!x) return;
    [0, 3, 6, 2].forEach(function (mt) {
      var c = compune(VS, FS.replace('uniform int mat;', 'const int mat=' + mt + ';'));
      (function vezi() { if (a !== G || gl.isContextLost()) return; if (!gl.getProgramParameter(c, x.COMPLETION_STATUS_KHR)) { setTimeout(vezi, 120); return; } try { a.sp[mt] = leaga(c); murdar = true; } catch (e) { } })();
    });
  }
  function deseneaza() {
    var d = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (!w || !h || !G) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    var m = matrice(viu.yaw, viu.pit), r = rgMotion.redus ? 0 : Math.sin(viu.t * 1.55) + .22 * Math.sin(viu.t * 3.1 + .6), fir = Math.max(12, Math.min(24, Math.round(.068 / m.px * .55))), P = null;
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (viu.tot > .02 || m.jos) { gl.useProgram(G.u.p); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniformMatrix4fv(G.u.u.M, false, m.M); gl.bindVertexArray(G.jos); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); }
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G.ts); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_3D, G.zg);
    /* întâi fețele dinspre cameră, apoi interiorul hainelor: ce e acoperit nu mai trece prin calculul luminii */
    PIESE.forEach(function (x) {
      var g = G.g[x[0]], mt = x[1], Q = G.sp[mt] || G.p, par = mt === 6; if (Q !== P || par) { P = Q; pune(P.u, m, r, par ? fir : 1); }
      gl.uniform1i(P.u.mat, mt); gl.bindVertexArray(g.a); gl.cullFace(gl.BACK);
      if (par) gl.drawElementsInstanced(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0, fir); else gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0);
      if (mt < 3) { gl.cullFace(gl.FRONT); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0); }
    });
    gl.disable(gl.CULL_FACE); gl.bindVertexArray(null); viu.desen++; if (viu.desen === 1) separate();
  }

  /* ── bucla: privirea urmează mouse-ul cu întârziere; mișcarea după mouse merge la toate cadrele, sau la jumătate când se înclină și un card ori placa video nu ține pasul; respirația, la 16 pe secundă ── */
  var BAZA = .20;
  function pas(dt) {
    if (!G || !vizibil || document.hidden) { opreste = null; return false; }
    if (rgMotion.derulare) return;
    viu.cauta = (viu.cauta || 0) - dt; if (viu.cauta <= 0) { viu.cauta = .4; if (document.querySelector('dialog[open],.modal-overlay.active')) { opreste = null; return false; } }
    var a = rgMotion.activ, m = rgMotion.mouse, x = a && m.x ? (m.x / innerWidth - .72) * 1.25 : 0, y = a && m.y ? m.y / innerHeight - .5 : 0, ty = BAZA + Math.max(-.36, Math.min(.30, x * .42)), tp = y * .10, tc = -x * .34;
    var oy = viu.yaw, op = viu.pit; viu.yaw = rgMotion.damp(viu.yaw, ty, 4.2, dt); viu.pit = rgMotion.damp(viu.pit, tp, 4.2, dt); viu.cap = rgMotion.damp(viu.cap, Math.max(-.30, Math.min(.30, tc)), 3, dt); viu.t += dt; viu.ac += dt; var tt = H.dataset.stare === 'login' ? 1 : 0; if (viu.tot !== tt) { viu.tot = tt ? Math.min(1, viu.tot + dt / .62) : Math.max(0, viu.tot - dt / .62); murdar = true; }
    var intra = viu.tot > 0 && viu.tot < 1, sta = !murdar && !intra && Math.abs(viu.yaw - oy) + Math.abs(viu.pit - op) < 2e-4; if (viu.ac < (sta ? .06 : !intra && (rgMotion.carduri || rgMotion.incet) ? .03 : 0)) return; viu.ac = 0; murdar = false; deseneaza();
  }
  function trezeste() {
    if (!G || !vizibil) return;
    if (rgMotion.redus || localStorage.getItem('rgb_fx_level') === 'off') { if (opreste) { opreste(); opreste = null; } if (!viu.yaw) viu.yaw = BAZA; deseneaza(); return; }
    if (!opreste) { if (!viu.yaw) viu.yaw = BAZA; opreste = rgMotion.add(pas); }
  }
  function incarca() {
    if (cere || !window.WebGL2RenderingContext || !window.DecompressionStream) return; cere = fetch(window.RG_JUCATOR || '../assets/jucator.bin').then(function (r) { if (!r.ok) throw Error(r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then(function (b) {
      date = despacheteaza(b); normale(date); return document.fonts ? document.fonts.load('700 100px Rajdhani', 'A1').catch(function () { }) : 0;
    }).then(function () { if (!construieste(date)) return; imbraca(); cv.parentNode.classList.add('gata'); }).catch(function (e) { cere = null; console.warn('[jucator]', e); });
  }
  new IntersectionObserver(function (l) { vizibil = l[l.length - 1].isIntersecting; if (vizibil) { incarca(); murdar = true; trezeste(); } }).observe(cv);
  new ResizeObserver(function () { murdar = true; trezeste(); }).observe(cv);
  document.addEventListener('visibilitychange', trezeste); window.addEventListener('scroll', trezeste, { passive: true }); document.addEventListener('pointermove', trezeste, { passive: true }); document.addEventListener('close', trezeste, true);
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); G = null; cv.parentNode.classList.remove('gata'); }); cv.addEventListener('webglcontextrestored', function () { if (date && construieste(date)) { imbraca(); cv.parentNode.classList.add('gata'); } });
  window.addEventListener('rg-cartela', function (e) { var n = String(e.detail.nume || '').toUpperCase(), l = e.detail.nivel || 1; cine = { nume: n, nivel: l }; scris = ''; imbraca(); });
  window.addEventListener('rg-tema', imbraca); window.addEventListener('rg-stare', function (e) { if (e.detail === 'login') cine = { nume: '', nivel: 10 }; scris = ''; imbraca(); if (G && vizibil) deseneaza(); }); window.addEventListener('rg-cloud-sync', imbraca);
  /* numele scris în formular apare pe tricou; adresa de email nu */
  document.addEventListener('input', function (e) { var t = e.target; if (H.dataset.stare !== 'login' || !t.closest || !t.closest('#auth-screen') || !/user|nume|login-id/i.test(t.id) || t.type === 'password') return; var v = t.value.trim(); scris = /[@\s]/.test(v) ? '' : v.toUpperCase().slice(0, 16); imbraca(); });
  window.rgJucator = { canvas: cv, deseneaza: function (y, p, c) { viu.yaw = y; viu.pit = p || 0; viu.cap = c || 0; deseneaza(); }, stare: viu, incarca: incarca, _d: despacheteaza };
})();
