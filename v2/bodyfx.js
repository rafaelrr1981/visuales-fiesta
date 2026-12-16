// CUERPO: efectos basados en la profundidad del cuerpo, inspirados en piezas clásicas hechas con Kinect.
//  · slit   — slit-scan volumétrico (Memo Akten, «Volumetric Slitscanning»): cada punto de la nube viene de un
//             instante distinto según su posición (horizontal, vertical, profundidad, radial o ruido).
//  · flock  — la silueta se deshace en una bandada de pájaros al moverse (Chris Milk, «The Treachery of Sanctuary»).
//  · swarm  — cada partícula está atada a un punto del cuerpo; quieto forma tu silueta, al moverte se rompe y se
//             rehace («Kinect Flock», CMU).
//  · ghosts — ecos del cuerpo recortado en el tiempo, teñidos y a la deriva («Sneaky Ghosts»).
// Todo sale de una memoria circular de color + profundidad (hasta 3 s) que se rellena con la cámara.
import { compile, FULLSCREEN_VS } from './depth.js';

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray;
float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
`;
const NOISE = `
vec2 hh2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = hh2(i).x, b = hh2(i + vec2(1, 0)).x, c = hh2(i + vec2(0, 1)).x, d = hh2(i + vec2(1, 1)).x;
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
`;
// escribe un fotograma (color de la cámara + cercanía) en la memoria
const FS_WRITE = HEAD + `uniform sampler2D V, G; uniform vec2 res; uniform float mirror; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / res; vec2 vu = vec2(mirror > 0.5 ? 1.0 - uv.x : uv.x, uv.y);
  o = vec4(texture(V, vu).rgb, texture(G, uv).r); }`;

// ---------- slit-scan volumétrico: nube de puntos donde cada punto lee un fotograma distinto ----------
const VS_SLIT = HEAD + NOISE + `
uniform sampler2DArray RING; uniform int NX, NY; uniform float head, filled, L, maxD, axis, cut, depthS, psize, viewH, colorK, t, vAsp;
uniform mat4 mvp; uniform vec3 pal[4];
out vec4 vc;
vec3 palette(float x){ x = clamp(x, 0.0, 1.0) * 3.0; return x < 1.0 ? mix(pal[0], pal[1], x) : x < 2.0 ? mix(pal[1], pal[2], x - 1.0) : mix(pal[2], pal[3], x - 2.0); }
void main(){
  int id = gl_VertexID; int gx = id % NX, gy = id / NX;
  vec2 uv = (vec2(float(gx), float(gy)) + 0.5) / vec2(float(NX), float(NY));
  float now = mod(head - 1.0 + L, L);
  float g;
  if (axis < 0.5) g = uv.x; else if (axis < 1.5) g = uv.y;
  else if (axis < 2.5) g = 1.0 - texture(RING, vec3(uv, now)).a;
  else if (axis < 3.5) g = length(uv - 0.5) * 1.41;
  else g = vn(uv * 3.0 + t * 0.15);
  float d = min(floor(g * maxD), max(0.0, filled - 1.0));
  vec4 s = texture(RING, vec3(uv, mod(now - d + L * 2.0, L)));
  if (s.a < cut) { gl_Position = vec4(9.0); gl_PointSize = 0.0; vc = vec4(0.0); return; }
  vec3 p = vec3((uv.x - 0.5) * 2.0 * vAsp, -(uv.y - 0.5) * 2.0, (s.a - 0.5) * depthS);
  gl_Position = mvp * vec4(p, 1.0);
  float q = fract(sin(float(id) * 12.9898) * 43758.5453), w = exp(-pow((g - fract(t * 0.13) * 1.3 + 0.15) / 0.035, 2.0));   // cada punto con su tamaño y su brillo; un frente de luz recorre el tiempo
  gl_PointSize = max(1.0, psize * viewH / 1000.0 * (2.4 / gl_Position.w) * (0.6 + 0.9 * q * q + 0.6 * w));
  vc = vec4(mix(palette(s.a), s.rgb * 1.15, colorK) * (0.4 + 0.85 * q * q + 1.3 * w), 1.0);
}`;
const FS_PT = HEAD + `in vec4 vc; out vec4 o; void main(){ vec2 d = gl_PointCoord - 0.5; if (dot(d, d) > 0.25) discard; o = vc; }`;

// ---------- fantasmas: ecos del cuerpo recortado ----------
const FS_GHOST = HEAD + `
uniform sampler2DArray RING; uniform vec2 res; uniform vec4 fit; uniform float head, filled, L, n, spacing, decay, drift, tint, bg, cut, t;
uniform vec3 pal[4]; uniform vec3 bgCol;
out vec4 o;
vec3 palette(float x){ x = clamp(x, 0.0, 1.0) * 3.0; return x < 1.0 ? mix(pal[0], pal[1], x) : x < 2.0 ? mix(pal[1], pal[2], x - 1.0) : mix(pal[2], pal[3], x - 2.0); }
vec4 at(vec2 q, float k){ float now = mod(head - 1.0 + L, L); float d = min(k * spacing, max(0.0, filled - 1.0));
  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return vec4(0.0); return texture(RING, vec3(q, mod(now - d + L * 2.0, L))); }
void main(){
  vec2 uv = gl_FragCoord.xy / res; vec2 q = (uv - fit.xy) / fit.zw; q.y = 1.0 - q.y;
  vec4 cur = at(q, 0.0);
  vec3 acc = mix(bgCol, cur.rgb, bg);
  for (int i = 12; i >= 1; i--) { float k = float(i); if (k > n) continue;
    vec2 qk = (q - 0.5) / (1.0 + drift * k * 0.6) + 0.5 + vec2(0.0, drift * k);   // a la deriva: suben y se agrandan
    vec4 s = at(qk, k); float m = smoothstep(cut - 0.04, cut + 0.04, s.a);
    vec3 col = mix(s.rgb, palette(k / n) * (0.35 + 0.9 * luma(s.rgb)), tint);
    acc = mix(acc, col, m * pow(decay, k)); }
  float mc = smoothstep(cut - 0.04, cut + 0.04, cur.a);
  o = vec4(mix(acc, cur.rgb, mc), 1.0);
}`;

// ---------- silueta (sombra) que se borra donde hay movimiento ----------
const FS_SIL = HEAD + `
uniform sampler2DArray RING; uniform vec2 res; uniform vec4 fit; uniform float head, L, cut, sil, rel; uniform vec3 ink, bgCol;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / res; vec2 q = (uv - fit.xy) / fit.zw; q.y = 1.0 - q.y; float m = 0.0;
  if (q.x >= 0.0 && q.y >= 0.0 && q.x <= 1.0 && q.y <= 1.0) {
    float now = mod(head - 1.0 + L, L), prev = mod(head - 3.0 + L, L);
    vec4 a = texture(RING, vec3(q, now)), b = texture(RING, vec3(q, prev));
    float mot = abs(a.a - b.a) * 3.0 + abs(luma(a.rgb) - luma(b.rgb)) * 2.0;
    m = smoothstep(cut - 0.03, cut + 0.03, a.a) * (1.0 - clamp(mot * rel * 6.0, 0.0, 1.0)); }
  o = vec4(mix(bgCol, ink, m * sil), 1.0);
}`;

// ---------- partículas GPGPU atadas al cuerpo (bandada y enjambre) ----------
const FS_PUP = HEAD + NOISE + `
uniform sampler2D Pt, Vt; uniform sampler2DArray RING; uniform vec4 fit; uniform float head, L, cut, dt, t, aspect, rel, ret, fly, lift, kick, manual, gather, init, swarm;
layout(location = 0) out vec4 oP; layout(location = 1) out vec4 oV;
vec2 w2(vec2 q){ vec2 s = vec2(fit.x + q.x * fit.z, fit.y + (1.0 - q.y) * fit.w); return vec2((s.x * 2.0 - 1.0) * aspect, s.y * 2.0 - 1.0); }
vec2 curl(vec2 p){ float e = 0.05; float n0 = vn(p), nx = vn(p + vec2(e, 0.0)), ny = vn(p + vec2(0.0, e)); return vec2(ny - n0, -(nx - n0)) / e; }
void main(){
  ivec2 ip = ivec2(gl_FragCoord.xy); float id = float(ip.y * 4096 + ip.x);
  vec4 P = texelFetch(Pt, ip, 0), V = texelFetch(Vt, ip, 0);
  float now = mod(head - 1.0 + L, L), prev = mod(head - 3.0 + L, L);
  // punto del cuerpo al que está atada (prueba hasta 6 sitios al azar)
  vec2 hq = vec2(-1.0); vec4 hs = vec4(0.0);
  for (int k = 0; k < 6; k++) { vec2 q = vec2(h1(id * 1.37 + float(k) * 17.1 + floor(t * 0.2) * 3.3), h1(id * 2.71 + float(k) * 31.7 + floor(t * 0.2) * 5.9));
    vec4 s = texture(RING, vec3(q, now)); if (s.a > cut) { hq = q; hs = s; break; } }
  bool home = hq.x >= 0.0;
  vec2 target = home ? w2(hq) : vec2(0.0);
  if (init > 0.5) { oP = vec4(home ? target : vec2((h1(id) * 2.0 - 1.0) * aspect, h1(id + 9.0) * 2.0 - 1.0), 0.0, 0.0); oV = vec4(0.0); return; }
  float mot = 0.0;
  if (home) { vec4 b = texture(RING, vec3(hq, prev)); mot = abs(hs.a - b.a) * 3.0 + abs(luma(hs.rgb) - luma(b.rgb)) * 2.0; }
  float r = P.w;
  float trig = mot * rel * 5.0 + kick + manual;
  r = max(r - dt * ret, step(0.25, trig)); if (gather > 0.5) r = 0.0; if (!home) r = max(r, swarm > 0.5 ? 0.3 : 1.0);
  vec2 pos = P.xy, vel = V.xy;
  vec2 free = curl(pos * 1.3 + vec2(t * 0.07, -t * 0.05) + h1(id) * 0.3) * 0.9 * fly + vec2(0.0, lift) + vec2(sin(t * 0.7 + id), 0.0) * 0.05;
  float own = 0.4 + 1.2 * h1(id * 3.7 + 1.0) * h1(id * 5.3 + 2.0) + 0.3 * h1(id * 1.9);   // cada una con su velocidad
  free *= own; vec2 spring = (target - pos) * mix(28.0, 14.0, swarm) * own - vel * mix(7.0, 4.5, swarm);
  vec2 acc = home ? mix(spring, free, r) : free;
  if (swarm > 0.5) acc += curl(pos * 4.0 + t * 0.3) * 0.25 * fly;
  vel += acc * dt; vel *= exp(-dt * mix(0.3, 1.2, swarm)); float sp = length(vel); if (sp > 2.5) vel *= 2.5 / sp;
  pos += vel * dt;
  if (abs(pos.y) > 1.5 || abs(pos.x) > aspect + 0.5) { pos = home ? target : vec2((h1(id + t) * 2.0 - 1.0) * aspect, -1.2); vel = vec2(0.0); r = home ? 0.6 : r; }
  oP = vec4(pos, 0.0, r); oV = vec4(vel, home ? 1.0 : 0.0, 0.0);
}`;
const VS_PDRAW = HEAD + `
uniform sampler2D Pt, Vt; uniform sampler2DArray RING; uniform int S; uniform float aspect, size, viewH, t, colorK, head, L, birds; uniform vec4 fit;
uniform vec3 ink; out vec4 vc; out float ang; out float flap;
void main(){
  int id = gl_VertexID; ivec2 ip = ivec2(id % S, id / S);
  vec4 P = texelFetch(Pt, ip, 0), V = texelFetch(Vt, ip, 0);
  gl_Position = vec4(P.x / aspect, P.y, 0.0, 1.0);
  float r = P.w; float fid = float(id);
  gl_PointSize = birds > 0.5 ? size * viewH / 1000.0 * 3.0 * mix(0.35, 1.0, r) : max(1.0, size * viewH / 1000.0);
  ang = atan(V.y, V.x); flap = 0.25 + 0.75 * abs(sin(t * (4.0 + 9.0 * h1(fid) * h1(fid + 3.0)) + fid)); float qz = h1(fid + 7.0); gl_PointSize = max(1.0, gl_PointSize * (0.55 + 1.2 * qz * qz * qz));
  vec3 c = ink;
  if (colorK > 0.0) { vec2 sc = vec2((P.x / aspect + 1.0) * 0.5, (P.y + 1.0) * 0.5); vec2 q = (sc - fit.xy) / fit.zw; q.y = 1.0 - q.y; c = mix(ink, texture(RING, vec3(q, mod(head - 1.0 + L, L))).rgb * 1.2, colorK); }
  if (birds < 0.5) c *= 0.3 + 1.5 * pow(h1(fid + 11.0), 3.0) + 0.5 * smoothstep(0.1, 1.2, length(V.xy));   // las que corren, encendidas
  vc = vec4(c, birds > 0.5 ? smoothstep(0.05, 0.4, r) : 1.0);
}`;
const FS_PDRAW = HEAD + `in vec4 vc; in float ang; in float flap; uniform float birds; out vec4 o;
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
void main(){
  vec2 p = gl_PointCoord * 2.0 - 1.0; p.y = -p.y;
  if (birds > 0.5) { float c = cos(-ang), s = sin(-ang); p = mat2(c, s, -s, c) * p;
    float d = min(seg(p, vec2(0.25, 0.0), vec2(-0.55, 0.75 * flap)), seg(p, vec2(0.25, 0.0), vec2(-0.55, -0.75 * flap)));
    float a = smoothstep(0.16, 0.06, d) * vc.a; if (a < 0.02) discard; o = vec4(vc.rgb, a); }
  else { if (dot(p, p) > 1.0) discard; o = vec4(vc.rgb, 1.0); }
}`;

function hexc(h) { const n = parseInt((h || '#000000').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
function persp(fov, a, n, f) { const t = 1 / Math.tan(fov / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
function mul(a, b) { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; }
function rotY(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }
function rotX(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
function trans(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; }

export const BMODES = [['slit', 'Slit-scan 3D'], ['flock', 'Bandada'], ['swarm', 'Enjambre'], ['ghosts', 'Fantasmas']];
export const BAXES = ['Horizontal', 'Vertical', 'Profundidad', 'Radial', 'Ruido'];

export class BodyFX {
  constructor(gl, R) {
    this.gl = gl; this.R = R; gl.getExtension('EXT_color_buffer_float');
    const c = (v, f) => compile(gl, v, f);
    this.pW = c(FULLSCREEN_VS, FS_WRITE); this.pSlit = c(VS_SLIT, FS_PT); this.pGhost = c(FULLSCREEN_VS, FS_GHOST); this.pSil = c(FULLSCREEN_VS, FS_SIL);
    this.pUp = c(FULLSCREEN_VS, FS_PUP); this.pDraw = c(VS_PDRAW, FS_PDRAW);
    this.vao = gl.createVertexArray(); this.head = 0; this.filled = 0; this.acc = 0; this.lt = 0; this.kick = 0; this.manual = 0; this.gather = 0; this.yaw = 0;
  }
  release() { this.manual = 1; }
  regroup() { this.gather = 0.6; }
  ensureRing() {
    const gl = this.gl, R = this.R, L = 90, rH = 180, rW = Math.max(16, Math.round(rH * (R.vw || 16) / (R.vh || 9)));
    if (this.ring && this.ring.w === rW) return this.ring;
    if (this.ring) { gl.deleteTexture(this.ring.t); gl.deleteFramebuffer(this.ring.fb); }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, rW, rH, L);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    this.head = 0; this.filled = 0; return (this.ring = { t, fb: gl.createFramebuffer(), w: rW, h: rH, L });
  }
  ensureParts(n) {
    const gl = this.gl, S = Math.max(8, Math.min(256, Math.ceil(Math.sqrt(n))));
    if (this.parts && this.parts.S === S) return this.parts;
    const mk = () => { const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, S, S, 0, gl.RGBA, gl.FLOAT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return tx; };
    const pair = () => { const p = mk(), v = mk(), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, p, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, v, 0);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); return { p, v, fb }; };
    this.parts = { S, a: pair(), b: pair(), init: 2 }; gl.bindFramebuffer(gl.FRAMEBUFFER, null); return this.parts;
  }
  outFb(outT, W, H) { // la nube 3D necesita búfer de profundidad: framebuffer propio sobre la textura de salida
    const gl = this.gl;
    if (!this.ofb || this.ofb.t !== outT.t || this.ofb.w !== W || this.ofb.h !== H) {
      if (this.ofb) { gl.deleteFramebuffer(this.ofb.fb); gl.deleteRenderbuffer(this.ofb.rb); }
      const fb = gl.createFramebuffer(), rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, outT.t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      this.ofb = { fb, rb, t: outT.t, w: W, h: H };
    }
    return this.ofb.fb;
  }
  draw(P, W, H, t, outT) {
    const gl = this.gl, R = this.R; const dt = Math.min(0.05, Math.max(0.001, t - (this.lt || t))); this.lt = t;
    const ring = this.ensureRing(); const L = ring.L;
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    // memoria: 30 fotogramas por segundo
    // espera a que haya profundidad; el primer fotograma válido rellena toda la memoria (así el «pasado» nunca está vacío)
    // R.frame cuenta las lecturas de profundidad pedidas: tras unas 8 el rango automático ya se ha asentado
    this.acc += dt; if ((R.frame || 0) >= 8 && (this.acc >= 1 / 31 || this.filled === 0)) { this.acc = 0;
      const u = this.pW.u; gl.useProgram(this.pW.p); R.bind(0, R.video, u.V); R.bind(1, R.grid.t, u.G); gl.uniform2f(u.res, ring.w, ring.h); gl.uniform1f(u.mirror, P.mirror ? 1 : 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, ring.fb); gl.viewport(0, 0, ring.w, ring.h); gl.bindVertexArray(this.vao);
      const layers = this.filled === 0 ? [...Array(L).keys()] : [this.head];
      for (const ly of layers) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, ring.t, 0, ly); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      this.head = (this.head + 1) % L; this.filled = this.filled === 0 ? L : Math.min(L, this.filled + 1); }
    const kickV = (P.lv && P.lv[3]) || 0, edge = kickV > 0.5 && this.kick <= 0.5; this.kick = kickV;
    const mode = P.bmode || 'slit', fit = R.coverFit(W, H), pal = P.palette.flatMap(hexc), bg = hexc(P.bBgCol || '#000000'), ink = hexc(P.bInk || P.palette[3]);
    const cut = P.bCut ?? 0.45;
    const bindRing = (unit, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY, ring.t); gl.uniform1i(loc, unit); };
    if (mode === 'slit') {
      const fb = this.outFb(outT, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, W, H);
      gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      const u = this.pSlit.u; gl.useProgram(this.pSlit.p); bindRing(0, u.RING);
      const dens = P.bDens ?? 0.6, NX = Math.round(ring.w * dens * 1.4), NY = Math.round(ring.h * dens * 1.4);
      this.yaw += dt * (P.bRot ?? 0.3) * 0.4;
      const yaw = (P.bYaw ?? 0.5) * Math.sin(this.yaw), m = mul(persp(45 * Math.PI / 180, W / H, 0.1, 20), mul(trans(0, 0, -2.6 / (P.zoom || 1)), mul(rotX(0.12), rotY(yaw))));
      gl.uniform1i(u.NX, NX); gl.uniform1i(u.NY, NY); gl.uniform1f(u.head, this.head); gl.uniform1f(u.filled, this.filled); gl.uniform1f(u.L, L);
      gl.uniform1f(u.maxD, Math.min(L - 1, (P.bDelay ?? 1.5) * 30)); gl.uniform1f(u.axis, Math.round(P.bAxis || 0)); gl.uniform1f(u.cut, P.bBodyOnly === 0 ? -1 : cut);
      gl.uniform1f(u.depthS, (P.bDepth ?? 1) * (1 + 0.07 * ((P.lv && P.lv[0]) || 0))); gl.uniform1f(u.psize, P.bSize ?? 1.6); gl.uniform1f(u.viewH, H); gl.uniform1f(u.colorK, P.bColor ?? 1); gl.uniform1f(u.t, t);
      gl.uniform1f(u.vAsp, ring.w / ring.h); gl.uniformMatrix4fv(u.mvp, false, m); gl.uniform3fv(u.pal, pal);
      gl.bindVertexArray(this.vao); gl.drawArrays(gl.POINTS, 0, NX * NY); gl.disable(gl.DEPTH_TEST);
      return;
    }
    if (mode === 'ghosts') {
      const u = this.pGhost.u; gl.useProgram(this.pGhost.p); bindRing(0, u.RING);
      gl.uniform2f(u.res, W, H); gl.uniform4fv(u.fit, fit); gl.uniform1f(u.head, this.head); gl.uniform1f(u.filled, this.filled); gl.uniform1f(u.L, L);
      gl.uniform1f(u.n, Math.round(P.bGhosts ?? 6)); gl.uniform1f(u.spacing, Math.max(1, Math.round((P.bSpacing ?? 0.12) * 30))); gl.uniform1f(u.decay, P.bDecay ?? 0.8);
      gl.uniform1f(u.drift, (P.bDrift ?? 0.01) * (1 + 0.25 * ((P.lv && P.lv[0]) || 0))); gl.uniform1f(u.tint, P.bTint ?? 0.7); gl.uniform1f(u.bg, P.bBg ?? 0.25); gl.uniform1f(u.cut, cut); gl.uniform1f(u.t, t);
      gl.uniform3fv(u.pal, pal); gl.uniform3fv(u.bgCol, bg);
      R.quad(this.pGhost, outT, W, H); return;
    }
    // bandada / enjambre
    const swarm = mode === 'swarm', n = Math.round((P.bCount ?? 24) * 1024), parts = this.ensureParts(n);
    { const u = this.pSil.u; gl.useProgram(this.pSil.p); bindRing(0, u.RING); gl.uniform2f(u.res, W, H); gl.uniform4fv(u.fit, fit); gl.uniform1f(u.head, this.head); gl.uniform1f(u.L, L);
      gl.uniform1f(u.cut, cut); gl.uniform1f(u.sil, P.bSil ?? (swarm ? 0 : 0.9)); gl.uniform1f(u.rel, P.bRelease ?? 0.5); gl.uniform3fv(u.ink, ink); gl.uniform3fv(u.bgCol, bg);
      R.quad(this.pSil, outT, W, H); }
    { const u = this.pUp.u, src = parts.a, dst = parts.b; gl.useProgram(this.pUp.p);
      R.bind(1, src.p, u.Pt); R.bind(2, src.v, u.Vt); bindRing(0, u.RING);
      gl.uniform4fv(u.fit, fit); gl.uniform1f(u.head, this.head); gl.uniform1f(u.L, L); gl.uniform1f(u.cut, cut); gl.uniform1f(u.dt, dt); gl.uniform1f(u.t, t); gl.uniform1f(u.aspect, W / H);
      gl.uniform1f(u.rel, P.bRelease ?? 0.5); gl.uniform1f(u.ret, P.bReturn ?? 0.8); gl.uniform1f(u.fly, P.bFlock ?? 1); gl.uniform1f(u.lift, P.bLift ?? 0.6);
      gl.uniform1f(u.kick, edge && P.bAutoRel ? 1 : 0); gl.uniform1f(u.manual, this.manual > 0 ? 1 : 0); gl.uniform1f(u.gather, this.gather > 0 ? 1 : 0);
      gl.uniform1f(u.init, parts.init > 0 ? 1 : 0); gl.uniform1f(u.swarm, swarm ? 1 : 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, parts.S, parts.S); gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
      parts.a = dst; parts.b = src; if (parts.init > 0) parts.init--; }
    this.manual = Math.max(0, this.manual - dt * 4); this.gather = Math.max(0, this.gather - dt);
    { const u = this.pDraw.u; gl.useProgram(this.pDraw.p); R.bind(1, parts.a.p, u.Pt); R.bind(2, parts.a.v, u.Vt); bindRing(0, u.RING);
      gl.uniform1i(u.S, parts.S); gl.uniform4fv(u.fit, fit); gl.uniform1f(u.aspect, W / H); gl.uniform1f(u.viewH, H); gl.uniform1f(u.t, t); gl.uniform1f(u.head, this.head); gl.uniform1f(u.L, L);
      gl.uniform1f(u.size, swarm ? (P.bSize ?? 1.6) : (P.bBird ?? 5) * (1 + 0.06 * ((P.lv && P.lv[1]) || 0))); gl.uniform1f(u.colorK, P.bColor ?? (swarm ? 1 : 0));
      gl.uniform1f(u.birds, swarm ? 0 : 1); gl.uniform3fv(u.ink, ink);
      gl.bindFramebuffer(gl.FRAMEBUFFER, outT.fb); gl.viewport(0, 0, W, H); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(this.vao); gl.drawArrays(gl.POINTS, 0, parts.S * parts.S); gl.disable(gl.BLEND); }
  }
}
