// VISUALES 2 · MESA · ANILLOS: partículas vectoriales en anillos concéntricos (dos vídeos de referencia: el «ojo de pavo
// real», con anillos fijos, red de líneas y cruces en órbita, y la «medusa», con ondas de cruces que nacen en el centro y
// empujan la membrana hacia fuera).
//  · Partículas de color (hasta 24 000) simuladas en la GPU: cada una tiene su sitio en un anillo (radio y ángulo) y un
//    muelle la lleva hacia él; el borde ondula con armónicos y ruido, los anillos giran con torsión, hay turbulencia
//    (ruido de rizo) y las cruces blancas las apartan (abren los huecos negros de los vídeos).
//  · Cruces blancas (hasta 600) en la CPU con seis comportamientos: órbitas, ondas, enjambre, espiral, latido e imanes.
//  · Dibujo vectorial con antialiasing (MSAA): red de líneas entre vecinas (a lo largo del anillo y entre anillos),
//    trazos de velocidad, puntos y cruces; estelas por realimentación.
//  · Graves, medios y agudos se asignan en el preset a cualquiera de doce acciones.
import { compile, FULLSCREEN_VS } from './depth.js';
import { Pulso, VIAJA } from './luces.js';

const hexc = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
// paletas del centro al borde (medidas en los fotogramas de los vídeos)
export const RG_PALS = {
  'Medusa': ['#5a36a8', '#4a2c8a', '#3a2a7a', '#8a1240', '#c0143c', '#d81c4e', '#9a2468', '#4aa8b4', '#66d0d6'],
  'Pavo real': ['#4a1f8f', '#5a2fb0', '#2c5fb4', '#4f86de', '#44d6cb', '#25b58f', '#8a7ae0', '#c00a4c', '#ee1563'],
  'Coral': ['#3a0f4a', '#7a1f6a', '#ff4f6a', '#ff9a5a', '#ffd27a', '#ff6a8a', '#9a3aa0', '#3ad0c0', '#a0f0ff'],
  'Ácido': ['#0a3a1a', '#1a8a3a', '#7aff4a', '#eaff3a', '#3affc8', '#1a8aff', '#5a3aff', '#ff3ab0', '#ffffff'],
  'Hielo': ['#0a1a4a', '#1a3a8a', '#2a6ad0', '#5aa8ff', '#a0e0ff', '#ffffff', '#7ab8ff', '#3a5ad0', '#c8f0ff'],
  'Lava': ['#2a0204', '#6a0a08', '#b81a0a', '#ff4a0a', '#ff9a1a', '#ffd84a', '#ff6a1a', '#c8200a', '#ffeab0'],
  'Blanco': ['#5a5a6a', '#8a8a9a', '#b0b0c0', '#d0d0dc', '#eeeeff', '#ffffff', '#c8c8d8', '#9a9aaa', '#ffffff'],
};
export const RG_PAL_NAMES = Object.keys(RG_PALS);
export const RG_PATS = ['Bandas', 'Anillos alternos', 'Sectores', 'Espiral', 'Ondas que salen', 'Velocidad'];
export const RG_WMODES = ['Órbitas', 'Ondas', 'Enjambre', 'Espiral', 'Latido', 'Imanes'];
export const RG_AUD = ['Nada', 'Respirar', 'Ondular el borde', 'Turbulencia', 'Girar', 'Lanzar anillos', 'Abrir huecos', 'Explosión', 'Brillo', 'Desplazar color', 'Red de líneas', 'Lóbulos', 'Temblor de blancas'];

const S = 160, NMAX = S * S, WMAX = 640;
const NOISE = `
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
float vn3(vec3 p){ float a = vn(p.xy + floor(p.z) * 17.13), b = vn(p.xy + (floor(p.z) + 1.0) * 17.13); float f = fract(p.z); return mix(a, b, f * f * (3.0 - 2.0 * f)); }`;
// ---- simulación: estado (x, y, vx, vy) en una textura de S×S
const FS_SIM = `#version 300 es
precision highp float;
uniform sampler2D ST, RS, WT; uniform float dt, t, N, nW, tension, turb, rot, twist, wob, lobes, lobA, scale, split, ecc, rep, repR, damp, kick, jit, init;
uniform vec4 ph;
out vec4 o;
${NOISE}
vec2 curl(vec2 p, float z){ float e = 0.02; float a = vn3(vec3(p + vec2(0.0, e), z)), b = vn3(vec3(p - vec2(0.0, e), z)), c = vn3(vec3(p + vec2(e, 0.0), z)), d = vn3(vec3(p - vec2(e, 0.0), z));
  return vec2(a - b, -(c - d)) / (2.0 * e); }
vec2 target(float r0, float th, float i){
  float ang = th + rot * (1.0 + twist * (r0 * 2.0 - 1.0));
  float D = 0.25 * sin(2.0 * ang - t * 0.5 + ph.y) + 0.17 * sin(3.0 * ang + t * 0.37 + ph.z) + 0.6 * (vn(vec2(ang * 1.6 + 7.0, t * 0.35 + r0 * 1.5)) - 0.5);
  D = D * wob + lobA * sin(lobes * ang + t * 0.6 + ph.x) * step(0.5, lobes);
  vec2 T = vec2(cos(ang), sin(ang)) * r0 * (1.0 + D * (0.3 + 0.7 * r0));
  T += ecc * (1.0 - r0) * 0.2 * vec2(cos(t * 0.4 + ph.w), sin(t * 0.53 + ph.x));
  if (split > 0.0) { float s = split * 0.5; T.x += sign(T.x + 1e-4) * s * smoothstep(0.0, 0.35, abs(T.x)); T.y *= 1.0 - split * 0.4 * exp(-T.x * T.x * 5.0); }
  return T * scale; }
void main(){
  ivec2 ij = ivec2(gl_FragCoord.xy); float i = float(ij.y) * ${S}.0 + float(ij.x);
  vec4 s = texelFetch(ST, ij, 0), r = texelFetch(RS, ij, 0);
  if (i >= N) { o = s; return; }
  vec2 T = target(r.x, r.y, i);
  if (init > 0.5) { o = vec4(T + (vec2(h21(vec2(i, 3.1)), h21(vec2(i, 7.7))) - 0.5) * 0.01, 0.0, 0.0); return; }
  vec2 p = s.xy, v = s.zw;
  vec2 F = (T - p) * tension * 12.0;
  F += curl(p * 2.3 + 3.0, t * 0.3) * turb * 0.9;
  float h = repR * scale;
  for (int k = 0; k < ${WMAX}; k++) { if (float(k) >= nW) break; vec4 w = texelFetch(WT, ivec2(k, 0), 0); vec2 d = p - w.xy; float dd = dot(d, d), hh = h * w.z;
    if (dd < hh * hh && dd > 1e-9) { float l = sqrt(dd), q = 1.0 - l / hh; F += d / l * rep * w.w * q * q * 45.0; } }
  F += normalize(p + 1e-5) * kick * 9.0 * (0.4 + r.x);
  F += (vec2(h21(vec2(i, t * 61.0)), h21(vec2(t * 37.0, i))) - 0.5) * jit;
  v += F * dt; v *= exp(-damp * dt); p += v * dt;
  o = vec4(p, v); }`;
// ---- dibujo: los puntos, la red y los trazos leen el estado con gl_VertexID
const VS_COMMON = `#version 300 es
precision highp float;
uniform sampler2D ST, RS, NB; uniform vec2 fit; uniform float t, N, dot_, px, pat, cyc, glow, net0, net1, netL, streak, scale;
uniform vec3 pal[9];
${NOISE}
vec3 palAt(float u){ u = clamp(u, 0.0, 1.0) * 8.0; int k = int(floor(u)); float f = fract(u); return k >= 8 ? pal[8] : mix(pal[k], pal[k + 1], f); }
ivec2 idx(float i){ return ivec2(int(mod(i, ${S}.0)), int(floor(i / ${S}.0))); }
vec3 colorOf(float i, vec4 s, vec4 r){
  float a = atan(s.y, s.x) / 6.2832, u;
  if (pat < 0.5) u = r.x + cyc;
  else if (pat < 1.5) u = mod(r.z + floor(cyc * 9.0), 5.0) / 4.0;
  else if (pat < 2.5) u = fract(a * 3.0 + cyc);
  else if (pat < 3.5) u = fract(r.x * 1.6 + a + cyc);
  else if (pat < 4.5) u = fract(r.x * 1.5 - cyc);
  else u = clamp(length(s.zw) * 0.9 + cyc * 0.2, 0.0, 1.0);
  if (pat < 0.5 || pat > 4.5) u = u > 1.0 ? fract(u) : u; else u = abs(fract(u * 0.5) * 2.0 - 1.0) * 0.999;
  return palAt(u) * (0.82 + 0.3 * h21(vec2(i, 1.7))); }
vec4 P(float i){ return texelFetch(ST, idx(i), 0); }`;
const VS_DOT = VS_COMMON + VIAJA + `
uniform float lph, luz; out vec3 vc; out float va;
void main(){ float i = float(gl_VertexID); vec4 s = P(i), r = texelFetch(RS, idx(i), 0);
  // cada punto con su tamaño y su brillo; por cada anillo corren luces a distinta velocidad
  float q = h21(vec2(i, 9.3)), lz = luz <= 0.0 ? 0.0 : luz * viaja(r.z + 3.0, fract(r.y / 6.2832), lph * (mod(r.z, 2.0) < 0.5 ? 1.0 : -1.0) + 500.0, 3.0, 0.012); vec3 c = colorOf(i, s, r) * glow;
  vc = c * (0.45 + 0.8 * q * q) + mix(c / max(0.2, max(c.r, max(c.g, c.b))), vec3(1.0), 0.45) * lz * 1.2; va = i < N ? 1.0 : 0.0;
  gl_Position = vec4(s.xy * fit, 0.0, 1.0); gl_PointSize = max(1.0, dot_ * px * (0.6 + 0.9 * q * q * q + 0.9 * min(lz, 1.3))); }`;
const FS_DOT = `#version 300 es
precision highp float;
in vec3 vc; in float va; out vec4 o;
void main(){ if (va < 0.5) discard; vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard;
  float a = smoothstep(1.0, 0.55, d); o = vec4(vc * a, a); }`;
// red: 2 líneas por partícula (la vecina del anillo y la del anillo siguiente); se rompen al estirarse
const VS_NET = VS_COMMON + `
out vec3 vc; out float va;
void main(){ int v = gl_VertexID; float L = float(v >> 1), i = floor(L * 0.5), which = mod(L, 2.0), end = float(v & 1);
  vec4 nb = texelFetch(NB, idx(i), 0); float j = which < 0.5 ? nb.x : nb.y;
  vec4 a = P(i), b = j >= 0.0 ? P(j) : a, r = texelFetch(RS, idx(i), 0);
  float len = length(a.xy - b.xy) / scale, mx = netL * (which < 0.5 ? nb.z : nb.w);
  float k = (which < 0.5 ? net0 : net1) * (1.0 - smoothstep(mx * 0.7, mx, len)) * (j >= 0.0 && i < N && j < N ? 1.0 : 0.0);
  vc = colorOf(i, a, r) * glow; va = k;
  gl_Position = vec4((end > 0.5 ? b.xy : a.xy) * fit, 0.0, 1.0); }`;
// trazos de velocidad: una línea hacia atrás por partícula
const VS_STK = VS_COMMON + `
out vec3 vc; out float va;
void main(){ int v = gl_VertexID; float i = float(v >> 1), end = float(v & 1); vec4 s = P(i), r = texelFetch(RS, idx(i), 0);
  float sp = length(s.zw); float k = streak * smoothstep(0.35, 1.4, sp) * (i < N ? 1.0 : 0.0);
  vc = colorOf(i, s, r) * glow; va = k;
  vec2 q = s.xy - (end > 0.5 ? s.zw * 0.06 * (0.5 + streak) : vec2(0.0));
  gl_Position = vec4(q * fit, 0.0, 1.0); }`;
const FS_LINE = `#version 300 es
precision highp float;
in vec3 vc; in float va; out vec4 o;
void main(){ if (va <= 0.002) discard; o = vec4(vc * va, va); }`;
// cruces blancas: puntos con forma de ×
const VS_X = `#version 300 es
precision highp float;
layout(location=0) in vec4 aW; uniform vec2 fit; uniform float px, xs; out float va; out float vr;
void main(){ va = aW.w; vr = aW.z; gl_Position = vec4(aW.xy * fit, 0.0, 1.0); gl_PointSize = max(2.0, 11.0 * px * xs * (0.6 + 0.4 * aW.z)); }`;
const FS_X = `#version 300 es
precision highp float;
in float va; in float vr; out vec4 o;
void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float d = min(abs(q.x - q.y), abs(q.x + q.y)) * 0.7071, m = max(abs(q.x), abs(q.y));
  float a = smoothstep(0.26, 0.15, d) * smoothstep(0.95, 0.75, m) * va; if (a < 0.01) discard; o = vec4(vec3(a), a); }`;
const FS_FADE = `#version 300 es
precision highp float;
uniform sampler2D S; uniform vec2 res; uniform float k; out vec4 o;
void main(){ vec3 c = texture(S, gl_FragCoord.xy / res).rgb * k; o = vec4(max(c - 0.004, 0.0), 1.0); }`;
const FS_COPY = `#version 300 es
precision highp float;
uniform sampler2D S; uniform vec2 res; out vec4 o;
void main(){ o = vec4(texture(S, gl_FragCoord.xy / res).rgb, 1.0); }`;

function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export class Anillos {
  constructor(gl, R) {
    this.gl = gl; this.R = R; gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_float_blend');
    this.pSim = compile(gl, FULLSCREEN_VS, FS_SIM); this.pDot = compile(gl, VS_DOT, FS_DOT); this.pNet = compile(gl, VS_NET, FS_LINE); this.pStk = compile(gl, VS_STK, FS_LINE);
    this.pX = compile(gl, VS_X, FS_X); this.pFade = compile(gl, FULLSCREEN_VS, FS_FADE); this.pCopy = compile(gl, FULLSCREEN_VS, FS_COPY);
    this.vao = gl.createVertexArray();
    const ft = (w, h, d) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, d || null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    this.ft = ft;
    this.st = [0, 1].map(() => { const t = ft(S, S), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, fb }; });
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Anillos: esta GPU no dibuja en texturas de 32 bits');
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.RS = ft(S, S); this.NB = ft(S, S); this.WT = ft(WMAX, 1);
    this.wb = gl.createBuffer(); this.xvao = gl.createVertexArray(); gl.bindVertexArray(this.xvao); gl.bindBuffer(gl.ARRAY_BUFFER, this.wb); gl.bufferData(gl.ARRAY_BUFFER, WMAX * 16, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    this.cur = 0; this.key = ''; this.N = 0; this.init = 2; this.tt = 0; this.rot = 0; this.cyc = 0; this.ph = [Math.random() * 6, Math.random() * 6, Math.random() * 6, Math.random() * 6];
    this.W = []; this.wd = new Float32Array(WMAX * 4); this.spawnT = 0; this.env = [0, 0, 0]; this.edge = [0, 0, 0]; this.kickV = 0; this.lob = 0; this.rnd = rng(7);
  }
  // reparto de las partículas en anillos: un disco central de anillos pequeños y los anillos de fuera
  layout(P) {
    const N = Math.max(500, Math.min(NMAX, Math.round(P.rgCount ?? 9000))), R = Math.max(3, Math.round(P.rgRings ?? 26)), sp = P.rgSpace ?? 1, core = P.rgCore ?? 0.16, cN = P.rgCoreN ?? 0.12, th = P.rgThick ?? 0.35, seed = Math.round(P.rgSeed ?? 1);
    const key = [N, R, sp, core, cN, th, seed].join('|'); if (key === this.key) return; this.key = key; this.N = N; this.init = 2;
    const rr = rng(seed), Rc = Math.max(2, Math.round(R * 0.22)), radii = [], wts = [];
    for (let k = 0; k < Rc; k++) { radii.push(0.025 + (core - 0.025) * (k + 0.5) / Rc); wts.push(0); }
    const r0 = Math.min(0.92, core + 0.08);
    for (let k = 0; k < R; k++) { const f = R > 1 ? k / (R - 1) : 1; radii.push(r0 + (1 - r0) * Math.pow(f, 1 / Math.max(0.2, sp))); wts.push(1); }
    // cuántas en cada anillo: proporcional al radio (la misma densidad a lo largo de cada línea)
    const nC = Math.round(N * cN), nO = N - nC, sC = radii.slice(0, Rc).reduce((a, b) => a + b, 0), sO = radii.slice(Rc).reduce((a, b) => a + b, 0);
    const cnt = radii.map((r, k) => Math.max(6, Math.round(k < Rc ? nC * r / sC : nO * r / sO)));
    let tot = cnt.reduce((a, b) => a + b, 0); cnt[cnt.length - 1] = Math.max(6, cnt[cnt.length - 1] + N - tot); tot = cnt.reduce((a, b) => a + b, 0); this.N = Math.min(NMAX, tot);
    const rs = new Float32Array(NMAX * 4), nb = new Float32Array(NMAX * 4).fill(-1), start = []; let o = 0;
    for (let k = 0; k < radii.length; k++) start.push((o += k ? cnt[k - 1] : 0));
    const gapR = radii.map((r, k) => k + 1 < radii.length ? radii[k + 1] - r : radii[k] - radii[k - 1]);
    for (let k = 0; k < radii.length; k++) { const n = cnt[k], s0 = start[k], band = gapR[k] * th * 1.6, off = rr() * 6.2832;
      for (let j = 0; j < n; j++) { const i = s0 + j; if (i >= NMAX) break; const a = off + (j + (rr() - 0.5) * 0.5) / n * 6.2832, r = Math.max(0.005, radii[k] + (rr() - 0.5) * band);
        rs.set([r, a, k, rr()], i * 4);
        // hacia fuera, en zigzag (una a su altura y la siguiente a la de al lado): la red sale en triángulos, como en el vídeo
        const next = s0 + (j + 1) % n, out = k + 1 < radii.length ? start[k + 1] + (Math.round(j * cnt[k + 1] / n) + (j & 1)) % cnt[k + 1] : -1;
        // longitud de reposo de cada línea (para romperla cuando se estira de más)
        nb.set([next < NMAX ? next : -1, out < NMAX ? out : -1, 6.2832 * radii[k] / n, k + 1 < radii.length ? gapR[k] * 1.2 + 6.2832 * radii[k] / n : 1], i * 4); } }
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.RS); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, S, S, gl.RGBA, gl.FLOAT, rs);
    gl.bindTexture(gl.TEXTURE_2D, this.NB); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, S, S, gl.RGBA, gl.FLOAT, nb);
    this.radii = radii; this.Rc = Rc;
  }
  // forma del borde (la misma que la GPU, sin el ruido): para que las cruces sigan la membrana
  shape(a, r0, P, t, a2) { const wob = a2.wob, D = (0.25 * Math.sin(2 * a - t * 0.5 + this.ph[1]) + 0.17 * Math.sin(3 * a + t * 0.37 + this.ph[2])) * wob + (a2.lobes >= 0.5 ? a2.lobA * Math.sin(a2.lobes * a + t * 0.6 + this.ph[0]) : 0);
    return r0 * (1 + D * (0.3 + 0.7 * r0)); }
  // ---- cruces blancas
  whites(P, dt, t, a2) {
    const n = Math.max(0, Math.min(WMAX, Math.round(P.rgWhite ?? 220))), mode = Math.round(P.rgWMode ?? 1), sp = (P.rgWSpeed ?? 1), W = this.W, R = this.rnd;
    if (mode !== this.wmode || n !== this.wn) { this.wmode = mode; this.wn = n; W.length = 0; this.spawnT = 0; if (mode !== 1 && mode !== 3) for (let i = 0; i < n; i++) W.push(this.place(mode, i, n));
      // ondas: se empieza con el disco ya lleno de anillos de cruces (como a mitad del vídeo de la medusa)
      if (mode === 1) for (let r = 0.12; r < 0.95 && W.length < n; r += 0.15) { const k = Math.max(5, Math.round(n / 5 * r / 0.5)), off = R() * 6.28; for (let j = 0; j < k && W.length < n; j++) W.push({ a: off + (j + (R() - 0.5) * 0.6) / k * 6.2832, r: r + (R() - 0.5) * 0.05, v: 0.1 + 0.05 * R(), s: 1, life: 1 }); } }
    const shake = a2.wJit, scale = a2.scale;
    if (mode === 1 || mode === 3) {
      // ONDAS: un anillo de cruces nace en el centro cada poco (o con el audio) y se abre hasta el borde; ESPIRAL: brazos
      this.spawnT -= dt * (P.rgWRate ?? 1) * (mode === 3 ? 6 : 1);
      const want = a2.spawn || this.spawnT <= 0;
      if (want) { this.spawnT = mode === 3 ? 1 : 2.2; if (mode === 1) { const k = Math.max(5, Math.min(60, Math.round(n / 5))), off = R() * 6.28; for (let j = 0; j < k; j++) W.push({ a: off + (j + (R() - 0.5) * 0.5) / k * 6.2832, r: 0.03, v: 0.18 + 0.08 * R(), s: 1, life: 1, x: 0, y: 0 }); }
        else { const arms = 3; for (let m = 0; m < arms && W.length < n; m++) W.push({ a: this.tt * 1.3 * sp + m / arms * 6.2832, r: 0.02, v: 0.25, s: 1, life: 1, x: 0, y: 0 }); } }
      for (let i = W.length - 1; i >= 0; i--) { const w = W[i]; w.v = Math.max(0.07, w.v * Math.exp(-dt * 0.35)); w.r += w.v * dt * sp * (1 + a2.burst * 3);
        if (mode === 3) w.a += dt * sp * 0.9 * (1.2 - w.r);
        if (w.r > 0.98) w.life -= dt * 2.5; if (w.life <= 0) W.splice(i, 1); }
      while (W.length > n) W.shift();   // si sobran, se van las más viejas (las de fuera)
      // se empujan entre sí (se reparten como en el vídeo de la medusa)
      this.spread(W, 0.085 * Math.sqrt(220 / Math.max(40, n)), dt);
    } else {
      for (let i = 0; i < W.length; i++) { const w = W[i];
        if (mode === 0) { w.a += dt * sp * w.v; }
        else if (mode === 2) { const nx = Math.sin(w.y * 3.1 + t * 0.4 + i) + Math.sin(w.x * 2.3 - t * 0.3), ny = Math.cos(w.x * 2.7 - t * 0.35 + i * 0.7) + Math.cos(w.y * 1.9 + t * 0.5);
          w.x += nx * dt * 0.08 * sp; w.y += ny * dt * 0.08 * sp; const rr = Math.hypot(w.x, w.y); if (rr > 0.93) { w.x *= 0.93 / rr; w.y *= 0.93 / rr; } }
        else if (mode === 4) { w.a += dt * sp * 0.05 * (i % 2 ? 1 : -1); }
        else if (mode === 5) { const g = w.g, ca = t * 0.25 * sp * (g % 2 ? 1 : -1) + g / 5 * 6.2832, cr = 0.55 + 0.08 * Math.sin(t * 0.7 + g);
          const cx = Math.cos(ca) * cr, cy = Math.sin(ca) * cr; w.x += (cx + w.ox - w.x) * Math.min(1, dt * 3); w.y += (cy + w.oy - w.y) * Math.min(1, dt * 3); w.ox += Math.sin(t * 1.3 + i) * dt * 0.02; w.oy += Math.cos(t * 1.1 + i * 1.7) * dt * 0.02; } }
      if (mode === 2 || mode === 5) this.spread(W, mode === 5 ? 0.035 : 0.06, dt, true);
    }
    // a pantalla: radio de la membrana + respiración + temblor
    const d = this.wd; let k = 0, out = 0;
    for (const w of W) { let x, y;
      if (mode === 2 || mode === 5) { x = w.x; y = w.y; }
      else { let r = w.r * (mode === 4 ? 1 + a2.pulse * 0.18 : 1); const a = w.a + (mode === 0 || mode === 4 ? 0 : 0) + this.rot * (1 + (P.rgTwist ?? 0.4) * (r * 2 - 1)) * (mode === 1 || mode === 3 ? 0.3 : 1); r = this.shape(a, r, P, t, a2); x = Math.cos(a) * r; y = Math.sin(a) * r; }
      const sp2 = P.rgSplit ?? 0; if (sp2 > 0) { x += Math.sign(x || 1e-4) * sp2 * 0.5 * Math.min(1, Math.abs(x) / 0.35) ** 2 * (3 - 2 * Math.min(1, Math.abs(x) / 0.35)); y *= 1 - sp2 * 0.4 * Math.exp(-x * x * 5); }
      x = (x + (R() - 0.5) * shake * 0.02) * scale; y = (y + (R() - 0.5) * shake * 0.02) * scale; w.x0 = x; w.y0 = y;
      const al = Math.min(1, w.life ?? 1) * (w.r != null && (mode === 1 || mode === 3) ? Math.min(1, w.r * 12) : 1);
      d[k++] = x; d[k++] = y; d[k++] = w.s ?? 1; d[k++] = al; out++; if (out >= WMAX) break; }
    this.nW = out;
  }
  place(mode, i, n) { const R = this.rnd;
    if (mode === 0) { // órbitas (vídeo del pavo real): unas pocas en el centro y tres anillos que giran a distinto ritmo
      const rings = [[0.07, 0.04, 0.05], [0.56, 0.3, 0.12], [0.74, 0.3, -0.08], [0.9, 0.36, 0.05]], sw = rings.reduce((a, b) => a + b[1], 0);
      let base = 0, ri = 0, m = 1; for (let q = 0; q < rings.length; q++) { m = Math.max(1, Math.round(n * rings[q][1] / sw)); if (i < base + m || q === rings.length - 1) { ri = q; break; } base += m; }
      return { a: ((i - base) / m) * 6.2832 + ri, r: ri === 0 ? 0.03 + R() * 0.1 : rings[ri][0], v: rings[ri][2], s: 1, life: 1 }; }
    if (mode === 4) { // latido: rejilla hexagonal dentro del disco
      const g = Math.ceil(Math.sqrt(n * 1.3)), x0 = (i % g) / (g - 1) * 2 - 1 + (Math.floor(i / g) % 2 ? 1 / (g - 1) : 0), y0 = Math.floor(i / g) / (g - 1) * 2 - 1;
      const r = Math.min(0.95, Math.hypot(x0, y0) * 0.95), a = Math.atan2(y0, x0); return { a, r, v: 0, s: 1, life: r < 0.95 ? 1 : 0 }; }
    if (mode === 5) return { g: i % 5, x: 0, y: 0, ox: (R() - 0.5) * 0.22, oy: (R() - 0.5) * 0.22, s: 1, life: 1 };
    const a = R() * 6.2832, r = Math.sqrt(R()) * 0.9; return { x: Math.cos(a) * r, y: Math.sin(a) * r, s: 1, life: 1 };
  }
  // reparto: las cruces se apartan entre sí (rejilla para no comparar todas con todas)
  spread(W, d0, dt, cart) {
    const cell = d0, grid = new Map(), pos = W.map(w => cart ? [w.x, w.y] : [Math.cos(w.a) * w.r, Math.sin(w.a) * w.r]);
    pos.forEach((p, i) => { const k = Math.floor(p[0] / cell) + ',' + Math.floor(p[1] / cell); (grid.get(k) || grid.set(k, []).get(k)).push(i); });
    const push = pos.map(() => [0, 0]);
    pos.forEach((p, i) => { const cx = Math.floor(p[0] / cell), cy = Math.floor(p[1] / cell);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = grid.get((cx + a) + ',' + (cy + b)); if (!L) continue;
        for (const j of L) { if (j <= i) continue; const dx = p[0] - pos[j][0], dy = p[1] - pos[j][1], dd = dx * dx + dy * dy; if (dd >= d0 * d0 || dd < 1e-10) continue;
          const l = Math.sqrt(dd), f = (d0 - l) / d0 * 0.5 * Math.min(1, dt * 8); push[i][0] += dx / l * f * d0; push[i][1] += dy / l * f * d0; push[j][0] -= dx / l * f * d0; push[j][1] -= dy / l * f * d0; } } });
    W.forEach((w, i) => { if (cart) { w.x += push[i][0]; w.y += push[i][1]; } else { const x = pos[i][0] + push[i][0], y = pos[i][1] + push[i][1]; w.r = Math.max(0.0, Math.hypot(x, y)); w.a = Math.atan2(y, x); } });
  }
  targets(W, H) {
    const gl = this.gl; if (this.T && this.T.w === W && this.T.h === H) return;
    if (this.T) { const o = this.T; o.tr.forEach(x => { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.fb); }); if (o.ms) { gl.deleteRenderbuffer(o.rb); gl.deleteFramebuffer(o.ms); } }
    const tr = [0, 1].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t, fb }; });
    let ms = null, rb = null; const smp = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);
    if (smp > 1) { rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, smp, gl.RGBA8, W, H);
      ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.deleteFramebuffer(ms); gl.deleteRenderbuffer(rb); ms = rb = null; } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.T = { tr, ms, rb, w: W, h: H, c: 0 };
  }
  // audio: cada banda hace lo que diga el preset (graves, medios y agudos)
  audio(P, lv, dt) {
    const a2 = { scale: (P.rgScale ?? 0.86), wob: P.rgWob ?? 0.35, turb: P.rgTurb ?? 0.4, spin: P.rgSpin ?? 0.15, rep: P.rgWRep ?? 1, repR: 0.075 * (P.rgHole ?? 1), glow: P.rgGlow ?? 1, net: 1, lobA: (P.rgLobA ?? 0.18), lobes: P.rgLobes ?? 0, wJit: 0, spawn: false, burst: 0, pulse: 0, kick: 0, cyc: 0 };
    const bands = [[lv[0], P.rgABass ?? 1, P.rgABassK ?? 1], [lv[1], P.rgAMid ?? 2, P.rgAMidK ?? 1], [lv[2], P.rgAHigh ?? 12, P.rgAHighK ?? 1]];
    bands.forEach(([v0, act, k], b) => { const v = Math.min(1.5, (v0 || 0) * k), e = this.env[b] = Math.max(v, this.env[b] * Math.exp(-dt * 3)), up = v > 0.55 && this.edge[b] <= 0.55; this.edge[b] = v;
      switch (Math.round(act)) {
        case 1: a2.scale *= 1 + 0.035 * e; a2.pulse += e * 0.35; break;
        case 2: a2.wob += 0.14 * e; break;
        case 3: a2.turb += 0.5 * e; break;
        case 4: a2.spin += 0.35 * e; break;
        case 5: if (up) a2.spawn = true; a2.burst += e * 0.3; break;
        case 6: a2.repR *= 1 + 0.45 * e; a2.rep *= 1 + 0.5 * e; break;
        case 7: if (up) this.kickV = Math.max(this.kickV, 0.6 + 0.6 * Math.min(1, v)); break;
        case 8: a2.glow *= 1 + 0.4 * e; break;
        case 9: a2.cyc += e * 0.5; break;
        case 10: a2.net += 0.6 * e; break;
        case 11: a2.lobA += 0.09 * e; if (!(a2.lobes >= 0.5)) a2.lobes = 4; break;
        case 12: a2.wJit += 0.25 * e; break;
      } });
    this.kickV *= Math.exp(-dt * 7); a2.kick = this.kickV;
    return a2;
  }
  draw(P, W, H, t, out) {
    const gl = this.gl, lv = P.lv || [0, 0, 0, 0], dt = Math.min(0.05, Math.max(0.001, t - (this.lt ?? t - 0.016))); this.lt = t;
    this.layout(P); this.targets(W, H);
    const a2 = this.audio(P, lv, dt);
    this.tt += dt; this.rot += a2.spin * 0.6 * dt; (this.pu ||= new Pulso()).paso(this.tt, lv, P.rgLuzV ?? 1, 1); this.cyc += ((P.rgCycle ?? 0.04) + a2.cyc) * dt;
    this.whites(P, dt, this.tt, a2);
    gl.bindTexture(gl.TEXTURE_2D, this.WT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, WMAX, 1, gl.RGBA, gl.FLOAT, this.wd);
    // simulación (2 pasos por fotograma)
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.vao);
    const u = this.pSim.u; gl.useProgram(this.pSim.p);
    const steps = 2;
    for (let s = 0; s < steps; s++) {
      const src = this.st[this.cur], dst = this.st[1 - this.cur];
      this.R.bind(0, src.t, u.ST); this.R.bind(1, this.RS, u.RS); this.R.bind(2, this.WT, u.WT);
      gl.uniform1f(u.dt, dt / steps); gl.uniform1f(u.t, this.tt); gl.uniform1f(u.N, this.N); gl.uniform1f(u.nW, this.nW);
      gl.uniform1f(u.tension, P.rgTension ?? 1); gl.uniform1f(u.turb, a2.turb); gl.uniform1f(u.rot, this.rot); gl.uniform1f(u.twist, P.rgTwist ?? 0.4);
      gl.uniform1f(u.wob, a2.wob); gl.uniform1f(u.lobes, a2.lobes); gl.uniform1f(u.lobA, a2.lobA); gl.uniform1f(u.scale, a2.scale); gl.uniform1f(u.split, P.rgSplit ?? 0); gl.uniform1f(u.ecc, P.rgEcc ?? 0.3);
      gl.uniform1f(u.rep, a2.rep); gl.uniform1f(u.repR, a2.repR); gl.uniform1f(u.damp, 2.5 + (P.rgTension ?? 1) * 1.5); gl.uniform1f(u.kick, a2.kick); gl.uniform1f(u.jit, 0.15);
      gl.uniform1f(u.init, this.init > 0 ? 1 : 0); gl.uniform4fv(u.ph, this.ph);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, S, S); gl.drawArrays(gl.TRIANGLES, 0, 3); this.cur = 1 - this.cur;
    }
    if (this.init > 0) this.init--;
    // dibujo: estela (realimentación) + red + trazos + puntos + cruces, con antialiasing
    const T = this.T, prev = T.tr[T.c], next = T.tr[1 - T.c], tgt = T.ms || next.fb;
    gl.bindFramebuffer(gl.FRAMEBUFFER, tgt); gl.viewport(0, 0, W, H);
    const tr = Math.min(0.97, Math.max(0, P.rgTrail ?? 0.25));
    if (tr > 0.01) { gl.useProgram(this.pFade.p); this.R.bind(0, prev.t, this.pFade.u.S); gl.uniform2f(this.pFade.u.res, W, H); gl.uniform1f(this.pFade.u.k, tr); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    const fit = [Math.min(W, H) / W, Math.min(W, H) / H], px = Math.min(W, H) / 720;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const pal = (RG_PALS[P.rgPal] || RG_PALS.Medusa).map(hexc).flat();
    const common = p => { const v = p.u; gl.useProgram(p.p); this.R.bind(0, this.st[this.cur].t, v.ST); this.R.bind(1, this.RS, v.RS); this.R.bind(2, this.NB, v.NB);
      gl.uniform2f(v.fit, fit[0], fit[1]); gl.uniform1f(v.t, this.tt); gl.uniform1f(v.N, this.N); gl.uniform1f(v.dot_, (P.rgDot ?? 1.6) * 1.5); gl.uniform1f(v.px, px);
      gl.uniform1f(v.pat, Math.round(P.rgPat ?? 0)); gl.uniform1f(v.cyc, this.cyc); gl.uniform1f(v.glow, a2.glow); gl.uniform3fv(v.pal, pal); gl.uniform1f(v.scale, a2.scale);
      gl.uniform1f(v.net0, Math.min(1, (P.rgNetA ?? 0.4) * a2.net)); gl.uniform1f(v.net1, Math.min(1, (P.rgNetB ?? 0.3) * a2.net)); gl.uniform1f(v.netL, P.rgNetL ?? 1.6); gl.uniform1f(v.streak, P.rgStreak ?? 0.3); if (v.luz) { gl.uniform1f(v.luz, (P.rgLuz ?? 1) * (1 + Math.exp(-this.pu.r * 3))); gl.uniform1f(v.lph, (this.pu.ph * 0.14) % 400); } };
    if ((P.rgNetA ?? 0.4) + (P.rgNetB ?? 0.3) > 0.01) { common(this.pNet); gl.drawArrays(gl.LINES, 0, this.N * 4); }
    if ((P.rgStreak ?? 0.3) > 0.01) { common(this.pStk); gl.drawArrays(gl.LINES, 0, this.N * 2); }
    common(this.pDot); gl.drawArrays(gl.POINTS, 0, this.N);
    if (this.nW) { gl.useProgram(this.pX.p); gl.uniform2f(this.pX.u.fit, fit[0], fit[1]); gl.uniform1f(this.pX.u.px, px); gl.uniform1f(this.pX.u.xs, P.rgWSize ?? 1);
      gl.bindVertexArray(this.xvao); gl.bindBuffer(gl.ARRAY_BUFFER, this.wb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.wd, 0, this.nW * 4); gl.drawArrays(gl.POINTS, 0, this.nW); gl.bindVertexArray(this.vao); }
    gl.disable(gl.BLEND);
    if (T.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, next.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.LINEAR);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); }
    T.c = 1 - T.c;
    gl.useProgram(this.pCopy.p); this.R.bind(0, next.t, this.pCopy.u.S); gl.uniform2f(this.pCopy.u.res, W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fb); gl.viewport(0, 0, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }
}
