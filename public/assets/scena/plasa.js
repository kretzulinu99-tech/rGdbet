/* plasa.js — plasa porții, fir cu fir, mișcată de minge (o încarcă stadion.js).
   Spatele și tavanul sunt o pânză de noduri legate cu fire care doar se întind până la lungimea lor; stâlpii, bara și iarba o țin de margini.
   Lumea: metri, iarba la y = 0, camera în (0, .17, .92), poarta la z = G.z. Se calculează numai cât se mișcă. */
const VS = `#version 300 es
layout(location=0)in vec4 p;uniform vec3 uFit;uniform vec2 uRes;uniform float uEx;out float a;
void main(){float w=.92-p.z,s=1500./w;vec2 q=vec2(p.x*s,(p.y-.17)*s+84.8);a=p.w;gl_Position=vec4(((q-uFit.xy)/uFit.z)/uRes*2.-1.,0,1);}`;
const FS = `#version 300 es
precision mediump float;in float a;uniform float uA;out vec4 o;void main(){float k=a*uA;o=vec4(vec3(.80,.86,.96)*k,k);}`;
export async function creeaza(gl, G, gata = p => p) {
  const L = 7.32, C = .122, NU = Math.round(L / C), SUS = 9, SPATE = 21, NV = SUS + SPATE, W = NU + 1, H = NV + 1, n = W * H, x0 = G.x - L / 2, zs = 1.1, zj = 2.1;
  /* marginea plasei, văzută din lateral: bara → colțul de sus din spate → iarbă */
  const profil = v => v <= SUS ? [2.46 - .16 * v / SUS, -zs * v / SUS] : [2.30 * (1 - (v - SUS) / SPATE), -zs - (zj - zs) * (v - SUS) / SPATE];
  const P = new Float32Array(n * 3), V = new Float32Array(n * 3), liber = new Uint8Array(n);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i, [y, z] = profil(j); P[k * 3] = x0 + i * L / NU; P[k * 3 + 1] = y; P[k * 3 + 2] = G.z + z; liber[k] = i > 0 && i < NU && j > 0 && j < NV ? 1 : 0; }
  const fir = [], lung = []; const leg = (a, b) => { fir.push(a, b); lung.push(Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]) * 1.022); };
  const col = [0]; for (let i = 0; i < W; i++) { for (let j = 0; j < H; j++) { const k = j * W + i; if (j < NV) leg(k, k + W); if (i < NU) leg(k, k + 1); } col.push(lung.length); }   // pe coloane: se poate calcula doar o fâșie
  const F = Uint16Array.from(fir), D = Float32Array.from(lung);
  /* părțile laterale stau întinse */
  const LAT = 17, IN = 20, lat = []; for (const s of [0, 1]) { const X = x0 + s * L, pct = (u, v) => { const y = 2.42 * v; return [X, y, G.z - u * (y > 2.30 ? zs : zj - (zj - zs) * y / 2.30)]; }; for (let i = 0; i <= LAT; i++) for (let j = 0; j < IN; j++) lat.push(pct(i / LAT, j / IN), pct(i / LAT, (j + 1) / IN)); for (let j = 0; j <= IN; j++) for (let i = 0; i < LAT; i++) lat.push(pct(i / LAT, j / IN), pct((i + 1) / LAT, j / IN)); }

  let viu = 0; const h = 1 / 120; let rest = 0;
  const misca = liber.slice(); let c0 = 1, c1 = NU - 1; const fasie = (a, b) => { c0 = a; c1 = b; for (let k = 0; k < n; k++) misca[k] = liber[k] && k % W >= a && k % W <= b ? 1 : 0; };                                                      // coloanele care se mișcă: cele din jurul mingii
  const pas1 = (minge, treceri) => {
    for (let j = 1; j < NV; j++) for (let k = j * W + c0, e = j * W + c1; k <= e; k++) { const a = k * 3; V[a] *= .985; V[a + 1] = (V[a + 1] - 9.81 * h * .55) * .985; V[a + 2] *= .985; P[a] += V[a] * h; P[a + 1] += V[a + 1] * h; P[a + 2] += V[a + 2] * h; }
    const q0 = col[c0 - 1], q1 = col[c1 + 1], n0 = q1 - q0;
    for (let it = 0; it < treceri; it++) for (let z = 0; z < n0; z++) {
      const q = it & 1 ? q1 - 1 - z : q0 + z, a = F[q * 2], b = F[q * 2 + 1], A = a * 3, B = b * 3, dx = P[B] - P[A], dy = P[B + 1] - P[A + 1], dz = P[B + 2] - P[A + 2], d = D[q], l2 = dx * dx + dy * dy + dz * dz; if (l2 <= d * d) continue;
      const la = misca[a], lb = misca[b], w = la + lb; if (!w) continue; const l = Math.sqrt(l2), c = (l - d) / l / w, X = dx * c, Y = dy * c, Z = dz * c;
      if (la) { P[A] += X; P[A + 1] += Y; P[A + 2] += Z; V[A] += X / h; V[A + 1] += Y / h; V[A + 2] += Z / h; } if (lb) { P[B] -= X; P[B + 1] -= Y; P[B + 2] -= Z; V[B] -= X / h; V[B + 1] -= Y / h; V[B + 2] -= Z / h; }
    }
    /* mingea împinge nodurile din calea ei spre spate */
    if (minge) for (let j = 1; j < NV; j++) for (let k = j * W + c0, e = j * W + c1; k <= e; k++) { const a = k * 3, dx = P[a] - minge[0], dy = P[a + 1] - minge[1], d = dx * dx + dy * dy; if (d < .0169) { const z = minge[2] - Math.sqrt(.0169 - d); if (P[a + 2] > z && P[a + 2] < G.z - .2) { V[a + 2] = Math.max(-24, Math.min(V[a + 2], 0) + (z - P[a + 2]) / h * .5); P[a + 2] = z; } } }
  };
  for (let i = 0; i < 40; i++) pas1(null, 6);
  V.fill(0);
  /* desenul */
  const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); } gl.linkProgram(pr); await gata(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(pr).map(s => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(pr));
  const u = x => gl.getUniformLocation(pr, x), U = { fit: u('uFit'), res: u('uRes'), a: u('uA') }, date = new Float32Array((n + lat.length) * 4), vao = gl.createVertexArray(), vb = gl.createBuffer(), idx = new Uint16Array(F.length + lat.length); idx.set(F); for (let i = 0; i < lat.length; i++) { idx[F.length + i] = n + i; date.set([...lat[i], .55], (n + i) * 4); }
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, date.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  const tex = gl.createTexture(), fT = gl.createFramebuffer(), fM = gl.createFramebuffer(), rb = gl.createRenderbuffer(), mostre = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); let w = 0, ht = 0, nou = true, ultim = '';
  /* marginile porții pe ecran, în unitățile scenei */
  const sc = 1500 / (.92 - G.z), bX = x0 * sc - 14, bL = L * sc + 28, bY = -.17 * sc + 84.8 - 6, bH = 2.5 * sc + 14;
  const aloca = (a, b) => { w = a; ht = b; gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, ht, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, mostre, gl.RGBA8, w, ht); gl.bindFramebuffer(gl.FRAMEBUFFER, fM); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb); gl.bindFramebuffer(gl.FRAMEBUFFER, fT); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  aloca(64, 64);
  return {
    tex, get activ() { return viu > 0; },
    /* adâncimea plasei întinse la înălțimea y */
    adanc: y => G.z - (y > 2.30 ? zs : zj - (zj - zs) * Math.max(0, y) / 2.30),
    pas(dt, minge) { if (minge) { if (viu <= 0) { const c = Math.round((minge[0] - x0) / L * NU); fasie(Math.max(1, Math.min(NU - 28, c - 14)), Math.min(NU - 1, Math.max(28, c + 14))); } viu = 2.2; } if (viu <= 0) return; viu -= dt; rest = Math.min(rest + dt, .05); while (rest >= h) { pas1(minge, 4); rest -= h; } nou = true; },
    /* întoarce [x, y, lățime, înălțime]; se redesenează doar când s-a mișcat plasa sau s-a schimbat mărimea */
    deseneaza(k) {
      const a = Math.min(2048, Math.ceil(bL / k)), b = Math.min(1024, Math.ceil(bH / k)); if (a !== w || b !== ht) { aloca(a, b); nou = true; }
      if (nou) { nou = false; for (let q = 0; q < n; q++) { const o = q * 4, p = q * 3; date[o] = P[p]; date[o + 1] = P[p + 1]; date[o + 2] = P[p + 2]; date[o + 3] = (q / W | 0) <= SUS ? .62 : 1; }
        gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, date); gl.bindFramebuffer(gl.FRAMEBUFFER, fM); gl.viewport(0, 0, w, ht); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(pr); gl.uniform3f(U.fit, bX, bY, bL / w); gl.uniform2f(U.res, w, ht); gl.uniform1f(U.a, Math.min(.92, .60 / Math.max(.65, k))); gl.drawElements(gl.LINES, idx.length, gl.UNSIGNED_SHORT, 0); gl.disable(gl.BLEND);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fM); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fT); gl.blitFramebuffer(0, 0, w, ht, 0, 0, w, ht, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); }
      return [bX, bY, bL, bH];
    }
  };
}
