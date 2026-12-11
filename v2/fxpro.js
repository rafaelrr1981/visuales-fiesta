// VISUALES 2 · EFECTOS PRO para Cara 3D: fluido de verdad, partículas en la GPU y glitch encima de cualquier efecto de cara.
//  · FLUIDO: solucionador de fluidos estable (advección semilagrangiana, confinamiento de vorticidad y proyección de
//    presión con Jacobi), escrito para esta app en WebGL2. La imagen del efecto suelta tinte y empuje hacia fuera desde la
//    cara; el bombo mete soplos. El tinte se suma a la imagen como humo de color.
//  · PARTÍCULAS: hasta 65 000 en la GPU. Nacen donde la imagen es más brillante (tomando su color), salen hacia fuera,
//    las arrastra el fluido y se dibujan con estela.
//  · GLITCH: separación RGB, bloques desplazados, cortes horizontales y líneas de barrido, con el audio.
import { compile, FULLSCREEN_VS } from './depth.js';

const P_HDR = `#version 300 es
precision highp float;
uniform vec2 tx; layout(location = 0) out vec4 o;
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
vec2 uvOf(){ return gl_FragCoord.xy * tx; }
`;
// 1) inyección: la imagen del efecto suelta tinte y empuje (hacia fuera desde la cara, con algo de giro) + soplos
const FS_INJ = P_HDR + `
uniform sampler2D V, D, S; uniform vec2 c0; uniform float dt, flow, emit, swirl, t, aspect, mode; uniform vec4 sp[4]; uniform vec3 spc[4]; uniform float nsp;
void main(){ vec2 uv = uvOf(); vec4 v = texture(V, uv), d = texture(D, uv); vec3 s = texture(S, uv).rgb; float b = max(s.r, max(s.g, s.b));
  vec2 r = (uv - c0) * vec2(aspect, 1.0); float l = max(length(r), 1e-3); vec2 rad = r / l, tan_ = vec2(-rad.y, rad.x);
  float n = vn(uv * 6.0 + t * 0.3) - 0.5;
  v.xy += (rad * (0.6 + 0.4 * n) + tan_ * swirl * 0.6 * n) * flow * b * dt * 160.0;
  float mn = min(s.r, min(s.g, s.b)); vec3 e = (s - mn) * 1.7 + s * 0.15;   // humo con el color de la red, no blanco
  d.rgb += e * b * b * emit * dt * 1.1;   // solo lo más brillante suelta humo
  for (int i = 0; i < 4; i++) { if (float(i) >= nsp) break; vec2 q = (uv - sp[i].xy) * vec2(aspect, 1.0); float g = exp(-dot(q, q) / sp[i].w);
    v.xy += sp[i].z * g * normalize(q + vec2(1e-4)) * 500.0; d.rgb += spc[i] * g * 0.9; }
  o = mode < 0.5 ? vec4(v.xy, 0.0, 1.0) : vec4(d.rgb, 1.0); }`;
const FS_CURL = P_HDR + `
uniform sampler2D V;
void main(){ vec2 uv = uvOf(); float L = texture(V, uv - vec2(tx.x, 0.0)).y, R = texture(V, uv + vec2(tx.x, 0.0)).y, B = texture(V, uv - vec2(0.0, tx.y)).x, T = texture(V, uv + vec2(0.0, tx.y)).x;
  o = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0); }`;
const FS_VORT = P_HDR + `
uniform sampler2D V, C; uniform float conf, dt;
void main(){ vec2 uv = uvOf(); float L = texture(C, uv - vec2(tx.x, 0.0)).x, R = texture(C, uv + vec2(tx.x, 0.0)).x, B = texture(C, uv - vec2(0.0, tx.y)).x, T = texture(C, uv + vec2(0.0, tx.y)).x, c = texture(C, uv).x;
  vec2 f = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L)); f /= length(f) + 1e-4; f *= conf * c * vec2(1.0, -1.0);
  vec2 v = texture(V, uv).xy + f * dt; o = vec4(clamp(v, -1000.0, 1000.0), 0.0, 1.0); }`;
const FS_DIV = P_HDR + `
uniform sampler2D V;
void main(){ vec2 uv = uvOf(); float L = texture(V, uv - vec2(tx.x, 0.0)).x, R = texture(V, uv + vec2(tx.x, 0.0)).x, B = texture(V, uv - vec2(0.0, tx.y)).y, T = texture(V, uv + vec2(0.0, tx.y)).y;
  vec2 C = texture(V, uv).xy; if (uv.x - tx.x < 0.0) L = -C.x; if (uv.x + tx.x > 1.0) R = -C.x; if (uv.y + tx.y > 1.0) T = -C.y; if (uv.y - tx.y < 0.0) B = -C.y;
  o = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0); }`;
const FS_PRES = P_HDR + `
uniform sampler2D Pr, Dv;
void main(){ vec2 uv = uvOf(); float L = texture(Pr, uv - vec2(tx.x, 0.0)).x, R = texture(Pr, uv + vec2(tx.x, 0.0)).x, B = texture(Pr, uv - vec2(0.0, tx.y)).x, T = texture(Pr, uv + vec2(0.0, tx.y)).x;
  o = vec4((L + R + B + T - texture(Dv, uv).x) * 0.25, 0.0, 0.0, 1.0); }`;
const FS_GRAD = P_HDR + `
uniform sampler2D Pr, V;
void main(){ vec2 uv = uvOf(); float L = texture(Pr, uv - vec2(tx.x, 0.0)).x, R = texture(Pr, uv + vec2(tx.x, 0.0)).x, B = texture(Pr, uv - vec2(0.0, tx.y)).x, T = texture(Pr, uv + vec2(0.0, tx.y)).x;
  o = vec4(texture(V, uv).xy - vec2(R - L, T - B), 0.0, 1.0); }`;
const FS_ADV = P_HDR + `
uniform sampler2D V, Q; uniform float dt, keep;
void main(){ vec2 uv = uvOf(); vec2 p = uv - dt * texture(V, uv).xy * tx; o = texture(Q, p) * keep; o.a = 1.0; }`;
const FS_SCALE = P_HDR + `
uniform sampler2D Q; uniform float k;
void main(){ o = texture(Q, uvOf()) * k; o.a = 1.0; }`;
// 2) mezcla: imagen + humo de color (como luz: se suma con techo suave)
const FS_MIX = `#version 300 es
precision highp float;
uniform sampler2D S, D; uniform vec2 res; uniform float amt; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / res; vec3 s = texture(S, uv).rgb, d = texture(D, uv).rgb * amt;
  d = d / (1.0 + d); o = vec4(s + d * (1.0 - s) * 0.9, 1.0); }`;
// 3) partículas: estado (posición, velocidad) y (color, vida) en dos texturas; se actualizan con MRT
const FS_PUPD = P_HDR + `
uniform sampler2D A, B, S, V; uniform float dt, t, N, life, spd, couple, burst, aspect, side; uniform vec2 c0;
layout(location = 1) out vec4 o1;
void main(){ ivec2 ij = ivec2(gl_FragCoord.xy); float i = float(ij.y) * side + float(ij.x);
  vec4 a = texelFetch(A, ij, 0), b = texelFetch(B, ij, 0);
  if (i >= N) { o = a; o1 = vec4(b.rgb, 0.0); return; }
  b.a -= dt / (life * (0.6 + 0.8 * h21(vec2(i, 3.3))));
  if (b.a <= 0.0) {
    // nace donde la imagen brilla más (4 intentos al azar)
    vec2 best = vec2(0.5); float bl = -1.0; vec3 bc = vec3(0.0);
    for (int k = 0; k < 4; k++) { vec2 q = vec2(h21(vec2(i, t * 13.1 + float(k) * 7.0)), h21(vec2(t * 17.3 + float(k) * 3.0, i)));
      vec3 c = texture(S, q).rgb; float l = max(c.r, max(c.g, c.b)); if (l > bl) { bl = l; best = q; bc = c; } }
    vec2 r = (best - c0) * vec2(aspect, 1.0); vec2 dir = normalize(r + vec2(1e-4)) / vec2(aspect, 1.0);
    a = vec4(best, dir * spd * (0.03 + 0.12 * h21(vec2(i, t))) * (1.0 + burst * 3.0));
    vec3 sat = mix(vec3(dot(bc, vec3(0.33))), bc, 1.6); b = vec4(max(sat, 0.0) * 1.1, bl > 0.12 ? 1.0 : 0.0); o = a; o1 = b; return; }
  vec2 fv = texture(V, a.xy).xy * couple;
  vec2 r = (a.xy - c0) * vec2(aspect, 1.0); vec2 dir = normalize(r + vec2(1e-4)) / vec2(aspect, 1.0);
  a.zw += (dir * spd * 0.05 * (1.0 + burst * 4.0) + fv * 0.002) * dt; a.zw *= exp(-dt * 0.6); a.xy += a.zw * dt;
  if (a.x < -0.05 || a.x > 1.05 || a.y < -0.05 || a.y > 1.05) b.a = 0.0;
  o = a; o1 = b; }`;
const VS_PART = `#version 300 es
precision highp float;
uniform sampler2D A, B; uniform float side, size, px, streak, bright; out vec4 vc;
void main(){ int id = gl_VertexID >> 1, end = gl_VertexID & 1; ivec2 ij = ivec2(id % int(side), id / int(side));
  vec4 a = texelFetch(A, ij, 0), b = texelFetch(B, ij, 0); float l = clamp(b.a, 0.0, 1.0);
  vec2 p = a.xy - (end == 1 ? a.zw * 0.06 * streak : vec2(0.0));
  vc = vec4(b.rgb * l * bright * (end == 1 ? 0.0 : 1.0), l);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, l > 0.0 ? 1.0 : -1.0); gl_PointSize = max(1.0, size * px * (0.4 + 0.8 * l)); }`;
const FS_PART = `#version 300 es
precision highp float;
in vec4 vc; out vec4 o;
void main(){ o = vec4(vc.rgb, 1.0); }`;
const FS_PDOT = `#version 300 es
precision highp float;
in vec4 vc; out vec4 o;
void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; o = vec4(vc.rgb * smoothstep(1.0, 0.2, d), 1.0); }`;
// 4) glitch
const FS_GL = `#version 300 es
precision highp float;
uniform sampler2D S; uniform vec2 res; uniform float g, rgb, blk, t; out vec4 o;
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main(){ vec2 uv = gl_FragCoord.xy / res; float tq = floor(t * 12.0);
  // bloques desplazados
  vec2 bs = vec2(16.0, 9.0) * (1.0 + floor(h21(vec2(tq, 1.0)) * 3.0)); vec2 bi = floor(uv * bs);
  float hb = h21(bi + tq * 1.37); if (hb > 1.0 - 0.14 * g * blk) uv += (vec2(h21(bi + 3.1 + tq), h21(bi + 7.7 + tq)) - 0.5) * 0.12 * g;
  // cortes horizontales
  float row = floor(uv.y * res.y / 3.0), hr = h21(vec2(row, tq)); if (hr > 1.0 - 0.06 * g) uv.x += (h21(vec2(row, tq + 9.0)) - 0.5) * 0.2 * g;
  float sh = 0.006 * g * rgb * (0.5 + h21(vec2(tq, 4.0)));
  vec3 c = vec3(texture(S, uv + vec2(sh, 0.0)).r, texture(S, uv).g, texture(S, uv - vec2(sh, 0.0)).b);
  if (hb > 1.0 - 0.025 * g * blk) c = c.bgr * 1.2;           // algún bloque con los colores cambiados
  c *= 1.0 - 0.18 * g * step(0.5, fract(gl_FragCoord.y * 0.5));   // barrido
  o = vec4(c, 1.0); }`;
const FS_COPY = `#version 300 es
precision highp float;
uniform sampler2D S; uniform vec2 res; out vec4 o;
void main(){ o = vec4(texture(S, gl_FragCoord.xy / res).rgb, 1.0); }`;

export class ProFX {
  constructor(gl, R) {
    this.gl = gl; this.R = R; gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
    const mk = fs => compile(gl, FULLSCREEN_VS, fs);
    this.pInj = mk(FS_INJ); this.pCurl = mk(FS_CURL); this.pVort = mk(FS_VORT); this.pDiv = mk(FS_DIV); this.pPres = mk(FS_PRES); this.pGrad = mk(FS_GRAD); this.pAdv = mk(FS_ADV);
    this.pScale = mk(FS_SCALE); this.pMix = mk(FS_MIX); this.pPU = mk(FS_PUPD); this.pPL = compile(gl, VS_PART, FS_PART); this.pPD = compile(gl, VS_PART, FS_PDOT); this.pGl = mk(FS_GL); this.pCopy = mk(FS_COPY);
    this.vao = gl.createVertexArray(); this.sim = null; this.pt = null; this.img = null; this.spl = []; this.env = 0;
  }
  tex(w, h, fmt, filt) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filt], [gl.TEXTURE_MAG_FILTER, filt], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
  tgt(w, h, fmt = this.gl.RGBA16F, filt = this.gl.LINEAR) { const gl = this.gl, t = this.tex(w, h, fmt, filt), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t, fb, w, h }; }
  free(o) { if (!o) return; const gl = this.gl; for (const v of Object.values(o)) { if (Array.isArray(v)) v.forEach(x => this.free(x)); else if (v && v.fb) { gl.deleteTexture(v.t); gl.deleteFramebuffer(v.fb); } } }
  // simulación a resolución reducida (lado corto de 200 px): sobra para humo y es rápida en el móvil
  ensure(W, H, n) { const gl = this.gl;
    const k = 200 / Math.min(W, H), sw = Math.max(32, Math.round(W * k)), sh = Math.max(32, Math.round(H * k));
    if (!this.sim || this.sim.w !== sw || this.sim.h !== sh) { this.free(this.sim); this.sim = { w: sw, h: sh, v: [this.tgt(sw, sh), this.tgt(sw, sh)], d: [this.tgt(sw, sh), this.tgt(sw, sh)], p: [this.tgt(sw, sh), this.tgt(sw, sh)], dv: this.tgt(sw, sh), c: this.tgt(sw, sh), s: this.tgt(sw, sh) }; }
    if (!this.img || this.img.w !== W || this.img.h !== H) { this.free(this.img); this.img = { w: W, h: H, a: this.tgt(W, H, gl.RGBA8), b: this.tgt(W, H, gl.RGBA8) }; }
    const side = Math.ceil(Math.sqrt(Math.max(1024, Math.min(65536, n))));
    if (!this.pt || this.pt.side !== side) { if (this.pt) this.pt.st.forEach(s => { gl.deleteTexture(s.a); gl.deleteTexture(s.b); gl.deleteFramebuffer(s.fb); });
      const st = [0, 1].map(() => { const a = this.tex(side, side, gl.RGBA32F, gl.NEAREST), b = this.tex(side, side, gl.RGBA16F, gl.NEAREST), fb = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, a, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, b, 0);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { a, b, fb }; });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.pt = { side, st, c: 0 }; }
  }
  pass(p, dst, w, h, set) { const gl = this.gl; gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb || dst); gl.viewport(0, 0, w, h); gl.uniform2f(p.u.tx, 1 / w, 1 / h); set(p.u); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  // src: textura con la imagen del efecto; out: destino final. c0 = centro de la cara (px); a = {fluid, flow, swirl, fade, part, n, size, life, spd, glitch, rgb, blk, burst, splat}
  apply(src, out, W, H, a, t, dt, c0) {
    const gl = this.gl, R = this.R, on = a.fluid > 0.01 || a.part > 0.01 || a.glitch > 0.01; if (!on) return false;
    this.ensure(W, H, a.n); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.vao);
    const S = this.sim, sw = S.w, sh = S.h, aspect = W / H, cu = [c0[0] / W, c0[1] / H]; dt = Math.min(0.05, Math.max(0.005, dt));
    // soplos con el audio: chorros desde el centro de la cara hacia fuera en direcciones al azar
    if (a.splat > 0.5) { const an = Math.random() * 6.28, d = 0.08 + Math.random() * 0.15; this.spl.push({ x: cu[0] + Math.cos(an) * d / aspect, y: cu[1] + Math.sin(an) * d, f: 1.2 * a.splat, r: 0.0025 + 0.004 * Math.random(), c: [Math.random(), Math.random(), Math.random()].map(v => 0.3 + 0.7 * v) }); a.splat = 0; }
    let img = src;
    if (a.fluid > 0.01) {
      const v = S.v, d = S.d, sp = this.spl.splice(0, 4), spA = new Float32Array(16), spC = new Float32Array(12); sp.forEach((s, i) => { spA.set([s.x, s.y, s.f, s.r], i * 4); spC.set(s.c, i * 3); });
      // inyección: primero el empuje (velocidad), luego el tinte (dos pasadas del mismo programa)
      const inj = (dst, mode) => this.pass(this.pInj, dst, sw, sh, u => { R.bind(0, v[0].t, u.V); R.bind(1, d[0].t, u.D); R.bind(2, src, u.S); gl.uniform2f(u.c0, cu[0], cu[1]); gl.uniform1f(u.dt, dt);
        gl.uniform1f(u.flow, a.flow); gl.uniform1f(u.emit, a.fluid); gl.uniform1f(u.swirl, a.swirl); gl.uniform1f(u.t, t); gl.uniform1f(u.aspect, aspect); gl.uniform1f(u.mode, mode);
        gl.uniform4fv(u.sp, spA); gl.uniform3fv(u.spc, spC); gl.uniform1f(u.nsp, sp.length); });
      inj(d[1], 1); inj(v[1], 0); v.reverse(); d.reverse();
      this.pass(this.pCurl, S.c, sw, sh, u => R.bind(0, v[0].t, u.V));
      this.pass(this.pVort, v[1], sw, sh, u => { R.bind(0, v[0].t, u.V); R.bind(1, S.c.t, u.C); gl.uniform1f(u.conf, 18 * a.swirl); gl.uniform1f(u.dt, dt); }); v.reverse();
      this.pass(this.pDiv, S.dv, sw, sh, u => R.bind(0, v[0].t, u.V));
      this.pass(this.pScale, S.p[1], sw, sh, u => { R.bind(0, S.p[0].t, u.Q); gl.uniform1f(u.k, 0.8); }); S.p.reverse();
      for (let i = 0; i < 18; i++) { this.pass(this.pPres, S.p[1], sw, sh, u => { R.bind(0, S.p[0].t, u.Pr); R.bind(1, S.dv.t, u.Dv); }); S.p.reverse(); }
      this.pass(this.pGrad, v[1], sw, sh, u => { R.bind(0, S.p[0].t, u.Pr); R.bind(1, v[0].t, u.V); }); v.reverse();
      this.pass(this.pAdv, v[1], sw, sh, u => { R.bind(0, v[0].t, u.V); R.bind(1, v[0].t, u.Q); gl.uniform1f(u.dt, dt); gl.uniform1f(u.keep, Math.pow(0.985, dt * 60)); }); v.reverse();
      this.pass(this.pAdv, d[1], sw, sh, u => { R.bind(0, v[0].t, u.V); R.bind(1, d[0].t, u.Q); gl.uniform1f(u.dt, dt); gl.uniform1f(u.keep, Math.pow(a.fade, dt * 60)); }); d.reverse();
      const I = this.img; gl.useProgram(this.pMix.p); R.bind(0, src, this.pMix.u.S); R.bind(1, d[0].t, this.pMix.u.D); gl.uniform2f(this.pMix.u.res, W, H); gl.uniform1f(this.pMix.u.amt, Math.min(1.5, a.fluid) * 0.8);
      gl.bindFramebuffer(gl.FRAMEBUFFER, I.a.fb); gl.viewport(0, 0, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3); img = I.a.t;
    }
    // partículas
    if (a.part > 0.01) {
      const PT = this.pt, s0 = PT.st[PT.c], s1 = PT.st[1 - PT.c], N = Math.min(PT.side * PT.side, Math.round(a.n * Math.min(1.5, a.part)));
      gl.useProgram(this.pPU.p); const u = this.pPU.u; gl.bindFramebuffer(gl.FRAMEBUFFER, s1.fb); gl.viewport(0, 0, PT.side, PT.side);
      R.bind(0, s0.a, u.A); R.bind(1, s0.b, u.B); R.bind(2, src, u.S); R.bind(3, S.v[0].t, u.V);
      gl.uniform2f(u.tx, 1 / PT.side, 1 / PT.side); gl.uniform1f(u.dt, dt); gl.uniform1f(u.t, t % 1000); gl.uniform1f(u.N, N); gl.uniform1f(u.life, a.life); gl.uniform1f(u.spd, a.spd); gl.uniform1f(u.couple, a.fluid > 0.01 ? 1 : 0);
      gl.uniform1f(u.burst, a.burst); gl.uniform1f(u.aspect, aspect); gl.uniform1f(u.side, PT.side); gl.uniform2f(u.c0, cu[0], cu[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3); PT.c = 1 - PT.c;
      // dibujo: copia de la imagen y encima las partículas (suma de luz) con su estela
      const I = this.img, base = img === I.a.t ? I.a : null; let tgt = I.b;
      if (base) tgt = I.a; else { gl.useProgram(this.pCopy.p); R.bind(0, img, this.pCopy.u.S); gl.uniform2f(this.pCopy.u.res, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, I.b.fb); gl.viewport(0, 0, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, tgt.fb); gl.viewport(0, 0, W, H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      const px = Math.min(W, H) / 720, st = PT.st[PT.c];
      for (const [p, mode] of [[this.pPL, gl.LINES], [this.pPD, gl.POINTS]]) { gl.useProgram(p.p); R.bind(0, st.a, p.u.A); R.bind(1, st.b, p.u.B); gl.uniform1f(p.u.side, PT.side); gl.uniform1f(p.u.size, a.size * 1.4); gl.uniform1f(p.u.bright, Math.min(1, 0.25 + 0.35 * a.part) * (mode === gl.LINES ? 0.6 : 1)); gl.uniform1f(p.u.px, px); gl.uniform1f(p.u.streak, 1 + a.burst * 2);
        gl.drawArrays(mode, 0, mode === gl.LINES ? N * 2 : N * 2); }
      gl.disable(gl.BLEND); img = tgt.t;
    }
    // glitch y salida
    if (a.glitch > 0.01) { gl.useProgram(this.pGl.p); R.bind(0, img, this.pGl.u.S); gl.uniform2f(this.pGl.u.res, W, H); gl.uniform1f(this.pGl.u.g, Math.min(2, a.glitch)); gl.uniform1f(this.pGl.u.rgb, a.rgb); gl.uniform1f(this.pGl.u.blk, a.blk); gl.uniform1f(this.pGl.u.t, t); }
    else { gl.useProgram(this.pCopy.p); R.bind(0, img, this.pCopy.u.S); gl.uniform2f(this.pCopy.u.res, W, H); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fb); gl.viewport(0, 0, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null); return true;
  }
}
