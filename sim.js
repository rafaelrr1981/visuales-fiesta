// Flujo óptico de la cámara + fluido (Navier-Stokes en la GPU) + partículas con física (GPGPU).
// Espacio común: coordenadas de la textura de vídeo (u a la derecha, v hacia abajo).
import { compile, makeTarget, FULLSCREEN_VS } from './depth.js';

const H = `#version 300 es
precision highp float; precision highp int;
`;
const NOISE = `
float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
vec2 curl(vec2 p){ float e = 0.05;
  float n1 = vnoise(p + vec2(0, e)), n2 = vnoise(p - vec2(0, e)), n3 = vnoise(p + vec2(e, 0)), n4 = vnoise(p - vec2(e, 0));
  return vec2(n1 - n2, -(n3 - n4)) / (2.0 * e); }
vec3 palette(vec3 pal[4], float t){ t = clamp(t, 0.0, 1.0) * 3.0;
  return t < 1.0 ? mix(pal[0], pal[1], t) : t < 2.0 ? mix(pal[1], pal[2], t - 1.0) : mix(pal[2], pal[3], t - 2.0); }
`;

const FS_LUM = H + `uniform sampler2D V; uniform vec2 size; uniform float mirror; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / size; if (mirror > 0.5) uv.x = 1.0 - uv.x;
  vec3 c = texture(V, uv).rgb; o = vec4(dot(c, vec3(0.299, 0.587, 0.114)), 0, 0, 1); }`;

// flujo óptico (gradiente espacio-temporal, regularizado) con suavizado temporal
const FS_FLOW = H + `uniform sampler2D C; uniform sampler2D P; uniform sampler2D F; uniform vec2 size; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / size, e = 1.0 / size;
  float gx = 0.0, gy = 0.0, gt = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 q = uv + vec2(i, j) * e * 1.5;
    float c = texture(C, q).r, p = texture(P, q).r;
    gx += (texture(C, q + vec2(e.x, 0)).r - texture(C, q - vec2(e.x, 0)).r + texture(P, q + vec2(e.x, 0)).r - texture(P, q - vec2(e.x, 0)).r) * 0.25;
    gy += (texture(C, q + vec2(0, e.y)).r - texture(C, q - vec2(0, e.y)).r + texture(P, q + vec2(0, e.y)).r - texture(P, q - vec2(0, e.y)).r) * 0.25;
    gt += c - p;
  }
  gx /= 9.0; gy /= 9.0; gt /= 9.0;
  vec2 f = -gt * vec2(gx, gy) / (gx * gx + gy * gy + 0.0025);
  float l = length(f); if (l > 3.0) f *= 3.0 / l;
  if (abs(gt) < 0.02) f = vec2(0);
  f *= smoothstep(0.02, 0.06, abs(gt)) * 0.5 + 0.5;
  o = vec4(mix(texture(F, uv).xy, f, 0.6), 0, 1); }`;

// fluido
const FS_SPLAT = H + NOISE + `uniform sampler2D Vel; uniform sampler2D Dye; uniform sampler2D Flow; uniform sampler2D V; uniform sampler2D G;
uniform vec2 size; uniform float force, dt, cut, realMix, amount, kick, expl, t, mirror, isDye; uniform vec3 pal[4]; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / size;
  vec2 f = texture(Flow, uv).xy;
  float m = smoothstep(cut, cut + 0.08, texture(G, uv).r);
  float sp = length(f);
  if (isDye < 0.5) {
    vec2 v = texture(Vel, uv).xy + f * force * 60.0 * (0.4 + 0.6 * m);
    v += (curl(uv * 3.0 + t * 0.2)) * kick * expl * 40.0 * m;
    o = vec4(v, 0, 1);
  } else {
    vec2 vu = uv; if (mirror > 0.5) vu.x = 1.0 - vu.x;
    vec3 cam = texture(V, vu).rgb;
    vec3 col = mix(palette(pal, 0.35 + sp * 0.4 + 0.25 * sin(t * 0.3 + uv.y * 3.0)), cam * 1.4, realMix);
    float a = clamp(sp * 1.2, 0.0, 1.0) * amount * (0.15 + 0.85 * m) + kick * expl * 0.1 * m;
    vec4 d = texture(Dye, uv);
    o = vec4(min(d.rgb + col * a * dt * 2.5, vec3(1.5)), 1);
  } }`;
const FS_ADVECT = H + `uniform sampler2D Vel; uniform sampler2D S; uniform vec2 size; uniform float dt, diss; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / size; vec2 c = uv - dt * texture(Vel, uv).xy / size;
  o = vec4(texture(S, c).rgb / (1.0 + diss * dt), 1); }`;
const FS_CURL = H + `uniform sampler2D Vel; uniform vec2 size; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / size, e = 1.0 / size;
  float c = (texture(Vel, uv + vec2(e.x, 0)).y - texture(Vel, uv - vec2(e.x, 0)).y) - (texture(Vel, uv + vec2(0, e.y)).x - texture(Vel, uv - vec2(0, e.y)).x);
  o = vec4(0.5 * c, 0, 0, 1); }`;
const FS_VORT = H + `uniform sampler2D Vel; uniform sampler2D Cu; uniform vec2 size; uniform float amt, dt; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / size, e = 1.0 / size;
  float L = texture(Cu, uv - vec2(e.x, 0)).r, R = texture(Cu, uv + vec2(e.x, 0)).r, B = texture(Cu, uv - vec2(0, e.y)).r, T = texture(Cu, uv + vec2(0, e.y)).r, C = texture(Cu, uv).r;
  vec2 f = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L)); f /= length(f) + 1e-4; f *= amt * C; f.y *= -1.0;
  o = vec4(texture(Vel, uv).xy + f * dt, 0, 1); }`;
const FS_DIV = H + `uniform sampler2D Vel; uniform vec2 size; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / size, e = 1.0 / size;
  float d = 0.5 * (texture(Vel, uv + vec2(e.x, 0)).x - texture(Vel, uv - vec2(e.x, 0)).x + texture(Vel, uv + vec2(0, e.y)).y - texture(Vel, uv - vec2(0, e.y)).y);
  o = vec4(d, 0, 0, 1); }`;
const FS_PRES = H + `uniform sampler2D Pr; uniform sampler2D Dv; uniform vec2 size; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / size, e = 1.0 / size;
  float p = (texture(Pr, uv - vec2(e.x, 0)).r + texture(Pr, uv + vec2(e.x, 0)).r + texture(Pr, uv - vec2(0, e.y)).r + texture(Pr, uv + vec2(0, e.y)).r - texture(Dv, uv).r) * 0.25;
  o = vec4(p, 0, 0, 1); }`;
const FS_GRAD = H + `uniform sampler2D Pr; uniform sampler2D Vel; uniform vec2 size; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / size, e = 1.0 / size;
  vec2 g = 0.5 * vec2(texture(Pr, uv + vec2(e.x, 0)).r - texture(Pr, uv - vec2(e.x, 0)).r, texture(Pr, uv + vec2(0, e.y)).r - texture(Pr, uv - vec2(0, e.y)).r);
  o = vec4(texture(Vel, uv).xy - g, 0, 1); }`;
const FS_SCALE = H + `uniform sampler2D S; uniform vec2 size; uniform float k; out vec4 o;
void main(){ o = vec4(texture(S, gl_FragCoord.xy / size).rgb * k, 1); }`;

// presentación del fluido (humo de color) con encuadre «cubrir»
const FS_DRAW = H + `uniform sampler2D Dye; uniform sampler2D Vel; uniform vec2 res; uniform vec4 fit; uniform float exposure, bright; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / res; vec2 q = (uv - fit.xy) / fit.zw; q.y = 1.0 - q.y;
  vec3 c = texture(Dye, q).rgb;
  float sp = length(texture(Vel, q).xy) * 0.004;
  c += c * sp;
  o = vec4(1.0 - exp(-c * exposure * bright * 0.9), 1); }`;

// partículas: actualización (MRT: posición y velocidad)
const FS_PUP = H + NOISE + `uniform sampler2D Ps; uniform sampler2D Vs; uniform sampler2D Vel; uniform sampler2D Flow; uniform sampler2D G;
uniform vec2 simSize; uniform float dt, t, cut, life, turb, follow, gravity, kick, expl, flowK, seed0;
layout(location = 0) out vec4 oP; layout(location = 1) out vec4 oV;
void main(){ ivec2 f = ivec2(gl_FragCoord.xy); vec4 p = texelFetch(Ps, f, 0); vec4 v = texelFetch(Vs, f, 0);
  float id = float(f.y * 4096 + f.x);
  bool dead = p.z <= 0.0 || p.x < -0.1 || p.x > 1.1 || p.y < -0.1 || p.y > 1.1;
  if (dead) {
    vec2 c = vec2(h1(id * 0.37 + t), h1(id * 1.91 + t * 1.3));
    for (int k = 0; k < 8; k++) { vec2 q = vec2(h1(id + float(k) * 7.1 + t * 3.7), h1(id * 3.3 + float(k) * 2.9 + t * 1.7));
      if (texture(G, q).r > cut) { c = q; break; } }
    oP = vec4(c, 0.5 + 0.5 * h1(id + t), h1(id));
    oV = vec4(texture(Flow, c).xy * 0.02, c);
    return;
  }
  vec2 fv = texture(Vel, p.xy).xy / simSize;              // velocidad del fluido en uv/s
  vec2 fl = texture(Flow, p.xy).xy * flowK * 0.03;
  vec2 vel = v.xy;
  vel = mix(vel, fv, clamp(follow * dt * 4.0, 0.0, 1.0));
  vel += fl;
  vel += curl(p.xy * 4.0 + t * 0.15) * turb * dt * 0.08;
  vel.y += gravity * dt * 0.3;
  vel += normalize(p.xy - 0.5 + 1e-4) * kick * expl * dt * 2.0;
  vel *= 1.0 - 0.9 * dt;
  oP = vec4(p.xy + vel * dt, p.z - dt / max(life, 0.2), p.w);
  oV = vec4(vel, v.zw); }`;

const VS_PDRAW = H + NOISE + `uniform sampler2D Ps; uniform sampler2D Vs; uniform sampler2D V; uniform int side; uniform vec4 fit; uniform float psize, viewH, realMix, bright, mirror, sparkle, t;
uniform vec3 pal[4]; out vec3 vCol;
void main(){ int id = gl_VertexID; ivec2 f = ivec2(id % side, id / side);
  vec4 p = texelFetch(Ps, f, 0), v = texelFetch(Vs, f, 0);
  vec2 uv = fit.xy + vec2(p.x, 1.0 - p.y) * fit.zw;
  gl_Position = vec4(uv * 2.0 - 1.0, 0, 1);
  float sp = length(v.xy);
  gl_PointSize = clamp(psize * viewH / 900.0 * (1.0 + sp * 3.0), 1.0, 24.0);
  vec2 cq = v.zw; if (mirror > 0.5) cq.x = 1.0 - cq.x;
  vec3 cam = texture(V, cq).rgb;
  vec3 col = mix(palette(pal, 0.3 + sp * 2.0 + 0.2 * p.w), cam * 1.3, realMix);
  float a = smoothstep(0.0, 0.15, p.z) * (p.z > 0.0 ? 1.0 : 0.0);
  if (h1(float(id) + floor(t * 20.0)) > 1.0 - sparkle) col *= 4.0;
  vCol = col * a * bright; }`;
const FS_PDRAW = H + `in vec3 vCol; out vec4 o;
void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard; o = vec4(vCol * (1.0 - r), 1); }`;

function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

export class Sim {
  constructor(gl, R) {
    this.gl = gl; this.R = R;
    const c = (fs, vs = FULLSCREEN_VS) => compile(gl, vs, fs);
    this.pLum = c(FS_LUM); this.pFlow = c(FS_FLOW); this.pSplat = c(FS_SPLAT); this.pAdv = c(FS_ADVECT); this.pCurl = c(FS_CURL);
    this.pVort = c(FS_VORT); this.pDiv = c(FS_DIV); this.pPres = c(FS_PRES); this.pGrad = c(FS_GRAD); this.pScale = c(FS_SCALE);
    this.pDraw = c(FS_DRAW); this.pUp = c(FS_PUP); this.pPts = c(FS_PDRAW, VS_PDRAW);
    this.fsize = null; this.ssize = null; this.ps = 0; this.last = 0;
    this.f32 = !!gl.getExtension('EXT_color_buffer_float');
  }
  lin(w, h) { return makeTarget(this.gl, w, h, 'RGBA16F', this.gl.LINEAR); }
  ensure(vw, vh, density) {
    const a = vw / vh;
    const fw = a >= 1 ? 160 : Math.round(160 * a), fh = a >= 1 ? Math.round(160 / a) : 160;
    if (!this.fsize || this.fsize[0] !== fw || this.fsize[1] !== fh) {
      this.free();
      this.fsize = [fw, fh]; this.ssize = [fw, fh];
      this.lum = [this.lin(fw, fh), this.lin(fw, fh)]; this.flow = [this.lin(fw, fh), this.lin(fw, fh)];
      this.vel = [this.lin(fw, fh), this.lin(fw, fh)]; this.dye = [this.lin(fw * 2, fh * 2), this.lin(fw * 2, fh * 2)];
      this.curl = this.lin(fw, fh); this.div = this.lin(fw, fh); this.pres = [this.lin(fw, fh), this.lin(fw, fh)];
      this.li = 0; this.fi = 0; this.vi = 0; this.di = 0; this.pi = 0;
    }
    const side = Math.round(96 + 320 * Math.min(1.5, density)) & ~1;
    if (this.ps !== side) this.makeParticles(side);
  }
  makeParticles(side) {
    const gl = this.gl;
    if (this.pst) this.pst.forEach(s => { gl.deleteTexture(s.p); gl.deleteTexture(s.v); gl.deleteFramebuffer(s.fb); });
    const fmt = this.f32 ? [gl.RGBA32F, gl.FLOAT] : [gl.RGBA16F, gl.HALF_FLOAT];
    const mk = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, fmt[0], side, side, 0, gl.RGBA, fmt[1], null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; };
    this.pst = [0, 1].map(() => {
      const p = mk(), v = mk(), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, p, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, v, 0);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      return { p, v, fb };
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.ps = side; this.si = 0;
  }
  free() {
    const gl = this.gl; const all = [this.lum, this.flow, this.vel, this.dye, this.pres].flat().concat([this.curl, this.div]).filter(Boolean);
    all.forEach(t => { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.fb); });
  }
  run(prog, target, w, h, setup) { const gl = this.gl; gl.useProgram(prog.p); setup(prog.u); gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  tex(unit, t, loc) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); }

  // con cada fotograma nuevo de la cámara: luminancia y flujo óptico
  onFrame(P) {
    const R = this.R; if (!R.grid) return; this.ensure(R.vw, R.vh, P.density);
    const gl = this.gl; gl.disable(gl.BLEND); const [w, h] = this.fsize;
    this.li ^= 1; const cur = this.lum[this.li], prev = this.lum[this.li ^ 1];
    this.run(this.pLum, cur, w, h, u => { this.tex(0, R.video, u.V); gl.uniform2f(u.size, w, h); gl.uniform1f(u.mirror, P.mirror ? 1 : 0); });
    const fsrc = this.flow[this.fi], fdst = this.flow[this.fi ^ 1]; this.fi ^= 1;
    this.run(this.pFlow, fdst, w, h, u => { this.tex(0, cur.t, u.C); this.tex(1, prev.t, u.P); this.tex(2, fsrc.t, u.F); gl.uniform2f(u.size, w, h); });
    this.hasFlow = true;
  }

  step(P, t) {
    const R = this.R; if (!R.grid || !this.hasFlow) return;
    const gl = this.gl; gl.disable(gl.BLEND);
    const dt = Math.min(1 / 20, Math.max(1 / 120, this.last ? t - this.last : 1 / 60)); this.last = t;
    const [w, h] = this.ssize, flowT = this.flow[this.fi].t, lv = P.lv || [0, 0, 0, 0];
    const pal = P.palette.flatMap(hex);
    const sw = (arr, k) => { const s = arr[this[k]], d = arr[this[k] ^ 1]; this[k] ^= 1; return [s, d]; };
    // impulsos del movimiento
    let [s, d] = sw(this.vel, 'vi');
    this.run(this.pSplat, d, w, h, u => { this.tex(0, s.t, u.Vel); this.tex(1, flowT, u.Flow); this.tex(2, R.video, u.V); this.tex(3, R.grid.t, u.G); this.tex(4, s.t, u.Dye);
      gl.uniform2f(u.size, w, h); gl.uniform1f(u.force, P.flowForce); gl.uniform1f(u.dt, dt); gl.uniform1f(u.cut, P.cut); gl.uniform1f(u.kick, lv[3]); gl.uniform1f(u.expl, P.expl);
      gl.uniform1f(u.t, t); gl.uniform1f(u.isDye, 0); gl.uniform1f(u.mirror, P.mirror ? 1 : 0); gl.uniform3fv(u.pal, pal); gl.uniform1f(u.realMix, P.realMix); gl.uniform1f(u.amount, 1); });
    const [dw, dh] = [w * 2, h * 2];
    [s, d] = sw(this.dye, 'di');
    this.run(this.pSplat, d, dw, dh, u => { this.tex(0, this.vel[this.vi].t, u.Vel); this.tex(1, flowT, u.Flow); this.tex(2, R.video, u.V); this.tex(3, R.grid.t, u.G); this.tex(4, s.t, u.Dye);
      gl.uniform2f(u.size, dw, dh); gl.uniform1f(u.force, P.flowForce); gl.uniform1f(u.dt, dt); gl.uniform1f(u.cut, P.cut); gl.uniform1f(u.kick, lv[3]); gl.uniform1f(u.expl, P.expl);
      gl.uniform1f(u.t, t); gl.uniform1f(u.isDye, 1); gl.uniform1f(u.mirror, P.mirror ? 1 : 0); gl.uniform3fv(u.pal, pal); gl.uniform1f(u.realMix, P.realMix);
      gl.uniform1f(u.amount, 0.5 + 0.8 * lv[0]); });
    // remolinos
    this.run(this.pCurl, this.curl, w, h, u => { this.tex(0, this.vel[this.vi].t, u.Vel); gl.uniform2f(u.size, w, h); });
    [s, d] = sw(this.vel, 'vi');
    this.run(this.pVort, d, w, h, u => { this.tex(0, s.t, u.Vel); this.tex(1, this.curl.t, u.Cu); gl.uniform2f(u.size, w, h); gl.uniform1f(u.amt, P.vorticity * 40); gl.uniform1f(u.dt, dt); });
    // proyección (fluido incompresible)
    this.run(this.pDiv, this.div, w, h, u => { this.tex(0, this.vel[this.vi].t, u.Vel); gl.uniform2f(u.size, w, h); });
    [s, d] = sw(this.pres, 'pi');
    this.run(this.pScale, d, w, h, u => { this.tex(0, s.t, u.S); gl.uniform2f(u.size, w, h); gl.uniform1f(u.k, 0.8); });
    for (let i = 0; i < 16; i++) { [s, d] = sw(this.pres, 'pi');
      this.run(this.pPres, d, w, h, u => { this.tex(0, s.t, u.Pr); this.tex(1, this.div.t, u.Dv); gl.uniform2f(u.size, w, h); }); }
    [s, d] = sw(this.vel, 'vi');
    this.run(this.pGrad, d, w, h, u => { this.tex(0, this.pres[this.pi].t, u.Pr); this.tex(1, s.t, u.Vel); gl.uniform2f(u.size, w, h); });
    // advección
    [s, d] = sw(this.vel, 'vi');
    this.run(this.pAdv, d, w, h, u => { this.tex(0, s.t, u.Vel); this.tex(1, s.t, u.S); gl.uniform2f(u.size, w, h); gl.uniform1f(u.dt, dt); gl.uniform1f(u.diss, 0.4); });
    [s, d] = sw(this.dye, 'di');
    this.run(this.pAdv, d, dw, dh, u => { this.tex(0, this.vel[this.vi].t, u.Vel); this.tex(1, s.t, u.S); gl.uniform2f(u.size, dw, dh); gl.uniform1f(u.dt, dt); gl.uniform1f(u.diss, (1 - P.persist) * 4 + 0.05); });
    // partículas
    if (P.view === 'particles') {
      const src = this.pst[this.si], dst = this.pst[this.si ^ 1]; this.si ^= 1;
      gl.useProgram(this.pUp.p); const u = this.pUp.u;
      this.tex(0, src.p, u.Ps); this.tex(1, src.v, u.Vs); this.tex(2, this.vel[this.vi].t, u.Vel); this.tex(3, flowT, u.Flow); this.tex(4, R.grid.t, u.G);
      gl.uniform2f(u.simSize, w, h); gl.uniform1f(u.dt, dt); gl.uniform1f(u.t, t % 1000); gl.uniform1f(u.cut, P.cut); gl.uniform1f(u.life, P.life);
      gl.uniform1f(u.turb, P.swirl * 4 + 0.5); gl.uniform1f(u.follow, P.follow); gl.uniform1f(u.gravity, P.gravity); gl.uniform1f(u.kick, lv[3]); gl.uniform1f(u.expl, P.expl);
      gl.uniform1f(u.flowK, P.flowForce);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, this.ps, this.ps); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
  // dibuja el humo de color en el destino (pantalla completa)
  drawFluid(P, target, W, H) {
    const gl = this.gl; if (!this.dye) return false;
    this.run(this.pDraw, target, W, H, u => { this.tex(0, this.dye[this.di].t, u.Dye); this.tex(1, this.vel[this.vi].t, u.Vel); gl.uniform2f(u.res, W, H);
      gl.uniform4fv(u.fit, this.R.coverFit(W, H)); gl.uniform1f(u.exposure, P.exposure); gl.uniform1f(u.bright, P.bright); });
    return true;
  }
  // dibuja las partículas (aditivas) en el destino
  drawParticles(P, target, W, H, t) {
    const gl = this.gl; if (!this.pst) return;
    const cur = this.pst[this.si]; const u = this.pPts.u; gl.useProgram(this.pPts.p);
    this.tex(0, cur.p, u.Ps); this.tex(1, cur.v, u.Vs); this.tex(2, this.R.video, u.V);
    gl.uniform1i(u.side, this.ps); gl.uniform4fv(u.fit, this.R.coverFit(W, H)); gl.uniform1f(u.psize, P.size); gl.uniform1f(u.viewH, H);
    gl.uniform1f(u.realMix, P.realMix); gl.uniform1f(u.bright, P.bright * 0.22 * Math.pow(60000 / (this.ps * this.ps), 0.7)); gl.uniform1f(u.mirror, P.mirror ? 1 : 0); gl.uniform1f(u.sparkle, P.sparkle);
    gl.uniform1f(u.t, t); gl.uniform3fv(u.pal, P.palette.flatMap(hex));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindVertexArray(this.R.vao); gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb); gl.viewport(0, 0, W, H);
    gl.drawArrays(gl.POINTS, 0, this.ps * this.ps); gl.disable(gl.BLEND);
  }
}
