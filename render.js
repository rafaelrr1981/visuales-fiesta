// Render de la nube de puntos de profundidad + estelas + presentación.
import { compile, makeTarget, FULLSCREEN_VS } from './depth.js';

const HEAD = `#version 300 es
precision highp float; precision highp int;`;

// 224×224: profundidad en metros -> proximidad 0..1 normalizada + suavizado temporal
const FS_PROX = HEAD + `
uniform sampler2D D; uniform sampler2D P; uniform vec2 range; uniform float keep; uniform float gamma; uniform vec4 crop;
out vec4 o;
void main(){ ivec2 f = ivec2(gl_FragCoord.xy);
  vec2 uv = gl_FragCoord.xy / 224.0; uv = (uv - crop.xy) / crop.zw;
  float d = texture(D, uv).r;
  float p = clamp((range.y - d) / max(range.y - range.x, 1e-3), 0.0, 1.0);
  p = pow(p, gamma);
  float prev = texelFetch(P, f, 0).r;
  o = vec4(mix(p, prev, keep), 0.0, 0.0, 1.0); }`;

// miniatura 32×32 de la profundidad para calcular el rango (lectura barata en CPU)
const FS_SMALL = HEAD + `
uniform sampler2D D; out vec4 o;
void main(){ ivec2 f = ivec2(gl_FragCoord.xy); o = texelFetch(D, f*7 + 3, 0); }`;

// sobremuestreo bilateral conjunto: la imagen a resolución completa guía los bordes
const FS_UPS = HEAD + `
uniform sampler2D P; uniform sampler2D C; uniform sampler2D V; uniform vec2 gridSize; uniform float sharp; uniform float mirror;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / gridSize;
  vec2 vuv = uv; if (mirror > 0.5) vuv.x = 1.0 - vuv.x;
  vec3 g = texture(V, vuv).rgb;
  vec2 lp = uv * 224.0 - 0.5; ivec2 b = ivec2(floor(lp)); vec2 fr = lp - vec2(b);
  float acc = 0.0, wsum = 0.0;
  for (int j = -1; j <= 2; j++) for (int i = -1; i <= 2; i++) {
    ivec2 q = clamp(b + ivec2(i, j), ivec2(0), ivec2(223));
    vec2 dd = vec2(float(i), float(j)) - fr;
    float ws = exp(-dot(dd, dd) * 0.9);
    vec3 c = texelFetch(C, q, 0).rgb; vec3 dc = c - g;
    float wc = exp(-dot(dc, dc) * sharp);
    float w = ws * wc + 1e-5;
    acc += texelFetch(P, q, 0).r * w; wsum += w;
  }
  o = vec4(acc / wsum, 0.0, 0.0, 1.0); }`;

// remuestrea la salida del modelo de detalle a 224×224 (con signo: mayor = más lejos)
const FS_RES = HEAD + `
uniform sampler2D S; uniform float sgn; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / 224.0; o = vec4(sgn * texture(S, uv).r, 0.0, 0.0, 1.0); }`;

const VS_POINTS = HEAD + `
uniform sampler2D G; uniform sampler2D V; uniform ivec2 grid; uniform mat4 mvp;
uniform float sep, psize, cut, edge, expl, time, aspect, realMix, detail, sparkle, bright, fog, viewH, mirror, swirl;
uniform vec3 pal[4];
out vec3 vCol; out float vA;
float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
vec3 h3(float n){ return vec3(h1(n), h1(n + 17.31), h1(n + 41.7)); }
vec3 palette(float t){ t = clamp(t, 0.0, 1.0) * 3.0;
  return t < 1.0 ? mix(pal[0], pal[1], t) : t < 2.0 ? mix(pal[1], pal[2], t - 1.0) : mix(pal[2], pal[3], t - 2.0); }
void main(){
  int id = gl_VertexID; int gx = id % grid.x; int gy = id / grid.x;
  vec2 uv = (vec2(gx, gy) + 0.5) / vec2(grid);
  float p = texelFetch(G, ivec2(gx, gy), 0).r;
  float px = texelFetch(G, ivec2(min(gx + 1, grid.x - 1), gy), 0).r;
  float py = texelFetch(G, ivec2(gx, min(gy + 1, grid.y - 1)), 0).r;
  float grad = max(abs(p - px), abs(p - py)) * float(grid.y) / 160.0;
  vec2 vuv = uv; if (mirror > 0.5) vuv.x = 1.0 - vuv.x;
  vec3 c = texture(V, vuv).rgb;
  if (p < cut || grad > edge) { gl_Position = vec4(9.0, 9.0, 9.0, 1.0); gl_PointSize = 0.0; vCol = vec3(0); vA = 0.0; return; }
  vec3 pos = vec3((uv.x - 0.5) * aspect, 0.5 - uv.y, (p - 0.5) * sep);
  float r = h1(float(id) * 0.618);
  if (expl > 0.0) { vec3 dir = normalize(h3(float(id)) - 0.5 + vec3(0.0, 0.0, 0.35)); pos += dir * expl * (0.15 + 0.85 * r) * (0.4 + p); }
  if (swirl != 0.0) { float a = swirl * (1.0 - p) * 2.0; float cs = cos(a), sn = sin(a); pos.xy = mat2(cs, -sn, sn, cs) * pos.xy; }
  gl_Position = mvp * vec4(pos, 1.0);
  gl_PointSize = clamp(psize * viewH / 900.0 * (1.6 / gl_Position.w), 1.0, 48.0);
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  vec3 pc = palette(p) * mix(1.0, 0.35 + 1.3 * lum, detail);
  vec3 col = mix(pc, c * 1.15, realMix);
  col *= mix(1.0, 0.25 + 0.75 * p, fog);
  if (h1(float(id) * 1.37 + floor(time * 24.0)) > 1.0 - sparkle) col *= 4.0;
  vCol = col * bright; vA = 1.0;
}`;

const FS_POINTS = HEAD + `
in vec3 vCol; in float vA; out vec4 o;
void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard;
  o = vec4(vCol * (1.0 - r * r) * vA, 1.0); }`;

const FS_FADE = HEAD + `
uniform sampler2D S; uniform float decay; out vec4 o;
void main(){ vec3 c = texelFetch(S, ivec2(gl_FragCoord.xy), 0).rgb; o = vec4(max(c * decay - 0.004, 0.0), 1.0); }`;

const FS_PRESENT = HEAD + `
uniform sampler2D S; uniform sampler2D G; uniform sampler2D V; uniform vec2 res; uniform float exposure; uniform int mode;
uniform vec4 fit; uniform vec3 pal[4]; uniform float mirror;
out vec4 o;
vec3 palette(float t){ t = clamp(t, 0.0, 1.0) * 3.0;
  return t < 1.0 ? mix(pal[0], pal[1], t) : t < 2.0 ? mix(pal[1], pal[2], t - 1.0) : mix(pal[2], pal[3], t - 2.0); }
void main(){
  vec2 uv = gl_FragCoord.xy / res;
  vec3 c;
  if (mode == 1) { // mapa de profundidad 2D
    vec2 q = (uv - fit.xy) / fit.zw; q.y = 1.0 - q.y;
    if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) { o = vec4(0, 0, 0, 1); return; }
    c = palette(texture(G, q).r);
  } else if (mode == 2) { // cámara sin efecto
    vec2 q = (uv - fit.xy) / fit.zw; q.y = 1.0 - q.y; if (mirror > 0.5) q.x = 1.0 - q.x;
    if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) { o = vec4(0, 0, 0, 1); return; }
    c = texture(V, q).rgb;
  } else {
    c = texture(S, uv).rgb; c = 1.0 - exp(-c * exposure);
  }
  o = vec4(c, 1.0); }`;

function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

// matrices (columna mayor)
function persp(fov, a, n, f) { const t = 1 / Math.tan(fov / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
function mul(a, b) { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; }
function rotY(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }
function rotX(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
function trans(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; }

export class Renderer {
  constructor(gl, net) {
    this.gl = gl; this.net = net;
    this.pProx = compile(gl, FULLSCREEN_VS, FS_PROX); this.pSmall = compile(gl, FULLSCREEN_VS, FS_SMALL);
    this.pUps = compile(gl, FULLSCREEN_VS, FS_UPS); this.pPts = compile(gl, VS_POINTS, FS_POINTS);
    this.pFade = compile(gl, FULLSCREEN_VS, FS_FADE); this.pRes = compile(gl, FULLSCREEN_VS, FS_RES);
    this.detD = makeTarget(gl, 224, 224); this.detSrc = gl.createTexture(); this.hasDetail = false; this.detSize = [0, 0]; this.pPresent = compile(gl, FULLSCREEN_VS, FS_PRESENT);
    this.prox = [makeTarget(gl, 224, 224), makeTarget(gl, 224, 224)]; this.pi = 0;
    this.small = makeTarget(gl, 32, 32);
    this.smallBuf = new Float32Array(32 * 32 * 4);
    this.range = [0.8, 4]; this.frame = 0;
    this.video = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.video);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    this.vw = 16; this.vh = 9; this.grid = null; this.scene = null; this.si = 0;
    this.vao = gl.createVertexArray();
  }
  uploadVideo(el, w, h) {
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.video);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
    this.vw = w; this.vh = h;
  }
  ensureGrid(density) {
    const longSide = Math.round(160 + 360 * density);
    const a = this.vw / this.vh; let gw, gh;
    if (a >= 1) { gw = longSide; gh = Math.max(8, Math.round(longSide / a)); } else { gh = longSide; gw = Math.max(8, Math.round(longSide * a)); }
    if (!this.grid || this.grid.w !== gw || this.grid.h !== gh) { if (this.grid) this.free(this.grid); this.grid = makeTarget(this.gl, gw, gh, 'RGBA16F'); }
  }
  ensureScene(w, h) {
    if (!this.scene || this.scene[0].w !== w || this.scene[0].h !== h) {
      if (this.scene) this.scene.forEach(s => this.free(s));
      this.scene = [makeTarget(this.gl, w, h, 'RGBA16F', this.gl.LINEAR), makeTarget(this.gl, w, h, 'RGBA16F', this.gl.LINEAR)];
      for (const s of this.scene) { this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, s.fb); this.gl.clearColor(0, 0, 0, 1); this.gl.clear(this.gl.COLOR_BUFFER_BIT); }
    }
  }
  free(t) { this.gl.deleteTexture(t.t); this.gl.deleteFramebuffer(t.fb); }
  quad(prog, target, w, h) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  bind(unit, tex, loc) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(loc, unit); }

  setDetail(r, sgn) {
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.detSrc);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, r.w, r.h, 0, gl.RED, gl.FLOAT, r.data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.disable(gl.BLEND); gl.useProgram(this.pRes.p); this.bind(0, this.detSrc, this.pRes.u.S); gl.uniform1f(this.pRes.u.sgn, sgn);
    this.quad(this.pRes, this.detD, 224, 224); this.hasDetail = true;
  }
  // Ejecuta la red y actualiza el mapa de proximidad (solo cuando llega un fotograma nuevo)
  updateDepth(P) {
    const gl = this.gl; const mirror = P.mirror ? 1 : 0;
    const a = this.vw / this.vh, pad = P.fit === 'pad';
    let dTex;
    if (P.useDetail && this.hasDetail) { this.crop = [0, 0, 1, 1]; this.net.prep(this.video, this.crop, mirror); dTex = this.detD.t; }
    else {
      this.crop = !pad ? [0, 0, 1, 1] : a < 1 ? [0.5 - 0.5 / a, 0, 1 / a, 1] : [0, 0.5 - 0.5 * a, 1, a];
      dTex = this.net.run(this.video, this.crop, mirror);
    }
    gl.disable(gl.BLEND);
    // rango automático cada 3 fotogramas
    if (this.frame++ % 3 === 0) {
      gl.useProgram(this.pSmall.p); this.bind(0, dTex, this.pSmall.u.D); this.quad(this.pSmall, this.small, 32, 32);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.small.fb); gl.readPixels(0, 0, 32, 32, gl.RGBA, gl.FLOAT, this.smallBuf);
      const v = []; for (let i = 0; i < 1024; i++) v.push(this.smallBuf[i * 4]); v.sort((a, b) => a - b);
      const lo = v[Math.floor(1024 * 0.02)], hi = v[Math.floor(1024 * 0.98)];
      const k = 0.15; this.range[0] += (lo - this.range[0]) * k; this.range[1] += (Math.max(hi, lo + 0.05) - this.range[1]) * k;
    }
    const src = this.prox[this.pi], dst = this.prox[1 - this.pi]; this.pi = 1 - this.pi;
    const u = this.pProx.u; gl.useProgram(this.pProx.p);
    this.bind(0, dTex, u.D); this.bind(1, src.t, u.P);
    const span = this.range[1] - this.range[0];
    gl.uniform2f(u.range, this.range[0] + span * P.near, this.range[1] - span * P.far * 0.5);
    gl.uniform1f(u.keep, P.smooth * 0.92); gl.uniform1f(u.gamma, P.gamma); gl.uniform4fv(u.crop, this.crop);
    this.quad(this.pProx, dst, 224, 224);
    this.ensureGrid(P.density);
    const g = this.grid, uu = this.pUps.u; gl.useProgram(this.pUps.p);
    this.bind(0, dst.t, uu.P); this.bind(1, this.net.tex.input.t, uu.C); this.bind(2, this.video, uu.V);
    gl.uniform2f(uu.gridSize, g.w, g.h); gl.uniform1f(uu.sharp, P.sharp * 40); gl.uniform1f(uu.mirror, mirror);
    this.quad(this.pUps, g, g.w, g.h);
  }

  draw(P, W, H, t) {
    const gl = this.gl; if (!this.grid) return;
    const pal = P.palette.flatMap(hex);
    const vAsp = this.vw / this.vh, cAsp = W / H;
    if (P.view !== 'cloud') {
      const u = this.pPresent.u; gl.useProgram(this.pPresent.p); gl.disable(gl.BLEND);
      this.bind(0, this.grid.t, u.G); this.bind(1, this.video, u.V); this.bind(2, this.grid.t, u.S);
      let fw = 1, fh = 1; if (vAsp > cAsp) fh = cAsp / vAsp; else fw = vAsp / cAsp;
      gl.uniform4f(u.fit, (1 - fw) / 2, (1 - fh) / 2, fw, fh); gl.uniform2f(u.res, W, H);
      gl.uniform1i(u.mode, P.view === 'depth' ? 1 : 2); gl.uniform3fv(u.pal, pal); gl.uniform1f(u.mirror, P.mirror ? 1 : 0);
      this.quad(this.pPresent, null, W, H); return;
    }
    this.ensureScene(W, H);
    const src = this.scene[this.si], dst = this.scene[1 - this.si]; this.si = 1 - this.si;
    gl.disable(gl.BLEND);
    gl.useProgram(this.pFade.p); this.bind(0, src.t, this.pFade.u.S); gl.uniform1f(this.pFade.u.decay, P.trail);
    this.quad(this.pFade, dst, W, H);
    // cámara virtual
    const fov = 40 * Math.PI / 180, half = Math.tan(fov / 2);
    const fitH = Math.max(0.5, 0.5 * vAsp / cAsp);
    const dist = (fitH / half) * 1.08 / P.zoom;
    const yaw = (P.rotate + P.orbitAmp * Math.sin(t * P.orbitSpeed)) * Math.PI / 180;
    const pitch = (P.tilt + P.orbitAmp * 0.35 * Math.sin(t * P.orbitSpeed * 0.73 + 1.3)) * Math.PI / 180;
    const mvp = mul(persp(fov, cAsp, 0.05, 50), mul(trans(0, 0, -dist), mul(rotX(pitch), rotY(yaw))));
    const u = this.pPts.u; gl.useProgram(this.pPts.p);
    this.bind(0, this.grid.t, u.G); this.bind(1, this.video, u.V);
    gl.uniform2i(u.grid, this.grid.w, this.grid.h); gl.uniformMatrix4fv(u.mvp, false, mvp);
    gl.uniform1f(u.sep, P.sep); gl.uniform1f(u.psize, P.size); gl.uniform1f(u.cut, P.cut); gl.uniform1f(u.edge, P.edge >= 0.99 ? 99 : 0.15 + P.edge * 2.5);
    gl.uniform1f(u.expl, P.expl); gl.uniform1f(u.time, t); gl.uniform1f(u.aspect, vAsp); gl.uniform1f(u.realMix, P.realMix);
    gl.uniform1f(u.detail, P.detail); gl.uniform1f(u.sparkle, P.sparkle); gl.uniform1f(u.bright, P.bright * 0.9 * (520 / (160 + 360 * P.density)));
    gl.uniform1f(u.fog, P.fog); gl.uniform1f(u.viewH, H); gl.uniform1f(u.mirror, P.mirror ? 1 : 0); gl.uniform1f(u.swirl, P.swirl);
    gl.uniform3fv(u.pal, pal);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindVertexArray(this.vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, W, H);
    gl.drawArrays(gl.POINTS, 0, this.grid.w * this.grid.h);
    gl.disable(gl.BLEND);
    const pu = this.pPresent.u; gl.useProgram(this.pPresent.p);
    this.bind(0, dst.t, pu.S); this.bind(1, this.grid.t, pu.G); this.bind(2, this.video, pu.V);
    gl.uniform2f(pu.res, W, H); gl.uniform1f(pu.exposure, P.exposure); gl.uniform1i(pu.mode, 0); gl.uniform3fv(pu.pal, pal);
    this.quad(this.pPresent, null, W, H);
  }
}
