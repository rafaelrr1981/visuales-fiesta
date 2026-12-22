// VISUALES 2 · DIORAMA: tus lugares (fotos convertidas en pixel art con relieve) como escenas de videojuego.
// Cada lugar es una malla con la profundidad de la foto; la cámara se mueve un poco (avance, deslizar, giro, grúa)
// o pasa a maqueta isométrica, y cambia de lugar al ritmo con transiciones de píxeles. Se dibuja a la resolución del
// pixel art y al final todos los colores vuelven a la paleta (con tramado ordenado): así las luces, la noche o el
// movimiento nunca ensucian los píxeles. Vida: agua que ondula y brilla, nubes, gaviotas, polvo, luces de fiesta.
import { compile, FULLSCREEN_VS } from './depth.js';

const H = `#version 300 es
precision highp float; precision highp int;
`;
const NOISE = `
float h2(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), u.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p){ float a = 0.0, w = 0.5; for (int i = 0; i < 5; i++) { a += w * vn(p); p = p * 2.02 + 7.3; w *= 0.5; } return a; }
`;
const VS_MESH = H + `
in vec2 uv;
uniform sampler2D G; uniform vec2 gsz; uniform mat4 VP; uniform float tanX, tanY, iN, iF, flt, zm;
out vec2 vUv; out vec3 vN; out float vJump; out vec3 vP;
float dsp(vec2 u){ vec2 p = clamp(u, vec2(0.0), vec2(1.0)) * gsz - 0.5; vec2 f = fract(p); ivec2 i = ivec2(floor(p)), m = ivec2(gsz) - 1;
  float a = texelFetch(G, clamp(i, ivec2(0), m), 0).r, b = texelFetch(G, clamp(i + ivec2(1, 0), ivec2(0), m), 0).r;
  float c = texelFetch(G, clamp(i + ivec2(0, 1), ivec2(0), m), 0).r, d = texelFetch(G, clamp(i + ivec2(1, 1), ivec2(0), m), 0).r;
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
vec3 P(vec2 u, float d){ float z = 1.0 / (d * (iN - iF) + iF), s = mix(z, zm, flt); return vec3((u.x * 2.0 - 1.0) * tanX * s, (1.0 - u.y * 2.0) * tanY * s, -z); }
void main(){
  vUv = uv; vec2 e = 1.0 / gsz; float d = dsp(uv), dx = dsp(uv + vec2(e.x, 0.0)), dx2 = dsp(uv - vec2(e.x, 0.0)), dy = dsp(uv + vec2(0.0, e.y)), dy2 = dsp(uv - vec2(0.0, e.y));
  vec3 p = P(uv, d), a = P(uv + vec2(e.x, 0.0), dx) - P(uv - vec2(e.x, 0.0), dx2), b = P(uv + vec2(0.0, e.y), dy) - P(uv - vec2(0.0, e.y), dy2);
  vN = normalize(cross(b, a)); vJump = max(max(abs(dx - d), abs(dx2 - d)), max(abs(dy - d), abs(dy2 - d))); vP = p;
  gl_Position = VP * vec4(p, 1.0);
}`;
const FS_MESH = H + NOISE + `
uniform sampler2D A, G; uniform vec2 gsz; uniform float t, skyOn, waterOn, night, warm, party, beat, maq, shade, aspect; uniform vec3 L; uniform vec3 spotO[5], spotD[5], spotC[5]; uniform float spotW[5];
in vec2 vUv; in vec3 vN; in float vJump; in vec3 vP; out vec4 o;
void main(){
  vec2 cf = clamp(vUv * gsz, vec2(0.0), gsz - 1.0); ivec2 c = ivec2(cf); vec4 m = texelFetch(G, c, 0);
  if (maq > 0.5 && (m.g > 0.5 || vJump > 0.1)) discard;
  vec2 cc = vec2(c);
  bool wat = waterOn > 0.0 && m.b > 0.5;
  if (wat) cc.x += floor(sin(cc.y * 0.8 + t * 2.0 + sin(cc.x * 0.07) * 2.0) * 1.4 * waterOn + 0.5);   // el agua ondula en pasos de píxel
  vec3 col = texelFetch(A, ivec2(clamp(cc, vec2(0.0), gsz - 1.0)), 0).rgb;
  if (wat) { float hh = h2(cc + floor(t * 5.0) * 13.7); float lum = dot(col, vec3(0.3, 0.59, 0.11)); if (hh > 0.985 - 0.02 * lum) col = mix(col, vec3(1.0), 0.9 * waterOn); }
  if (skyOn > 0.0 && m.g > 0.5) {   // nubes que pasan, en dos tonos y con borde de píxel
    vec2 q = cc / gsz.y * vec2(1.0, 2.4); float n = fbm(q * 2.4 + vec2(t * 0.02, 0.0)) + 0.18 * (1.0 - cf.y / gsz.y);
    float a1 = step(0.62, n), a2 = step(0.72, n); vec3 cl = mix(vec3(0.78, 0.86, 0.98), vec3(1.0), a2); col = mix(col, cl, a1 * 0.85 * skyOn); }
  float ndl = max(dot(normalize(vN), L), 0.0); col *= mix(1.0, 0.7 + 0.45 * floor(ndl * 3.0 + 0.5) / 3.0, shade);
  if (warm > 0.0) { col *= mix(vec3(1.0), vec3(1.12, 0.86, 0.68), warm); if (m.g > 0.5) col = mix(col, mix(vec3(1.0, 0.62, 0.35), vec3(0.55, 0.3, 0.55), cf.y / gsz.y * 1.6), 0.55 * warm); }
  if (night > 0.0) { vec3 nc = col * vec3(0.26, 0.32, 0.62); if (m.a > 0.5) nc = col * 1.1 + vec3(0.3, 0.2, 0.05); if (m.g > 0.5) nc = vec3(0.03, 0.04, 0.12) + step(0.996, h2(floor(cc))) * 0.9; col = mix(col, nc, night); }
  if (party > 0.0) { vec3 add = vec3(0.0);
    for (int i = 0; i < 5; i++) { vec3 d = normalize(vP - spotO[i]); float ca = dot(d, spotD[i]), r = (1.0 - ca) / 0.012; float face = max(dot(normalize(vN), -d), 0.0);
      add += spotC[i] * step(r, 1.0) * (step(r, 0.55) * 0.4 + 0.6) * spotW[i] * (0.35 + 0.65 * face); }
    vec2 g = floor(cc / 3.0); add += vec3(step(0.988, h2(g + floor(t * 2.5))) * 0.9);   // bola de espejos
    col = col * (1.0 - 0.35 * party) + add * party * (0.6 + 0.8 * beat); }
  o = vec4(col, 1.0);
}`;
// partículas en píxeles (gaviotas, polvo, confeti), procedurales: sin búferes
const VS_PTS = H + `
uniform float t, kind, n, beat; uniform vec2 lowSz;
out vec3 vC; out float vF;
float h1(float x){ return fract(sin(x * 91.345) * 47453.53); }
void main(){
  float i = float(gl_VertexID), a = h1(i + kind * 17.0), b = h1(i * 1.7 + 3.1 + kind), c = h1(i * 2.3 + 5.7);
  vec2 p; float s = 1.0; vC = vec3(1.0); vF = 0.0;
  if (kind < 0.5) { float sp = 0.012 + 0.02 * a; p = vec2(fract(b + t * sp * (c > 0.5 ? 1.0 : -1.0)) * 2.6 - 1.3, 0.35 + 0.55 * c + 0.03 * sin(t * 0.8 + a * 6.0)); s = 5.0; vF = step(0.5, fract(t * (2.0 + a * 2.0) + a)); vC = vec3(0.95, 0.97, 1.0); }
  else if (kind < 1.5) { p = vec2(fract(a + t * 0.004 * (b - 0.5)) * 2.0 - 1.0 + 0.02 * sin(t * 0.7 + c * 9.0), fract(b + t * 0.006 * (c - 0.3)) * 2.0 - 1.0); s = 1.0; vC = vec3(1.0, 0.95, 0.8) * (0.55 + 0.45 * sin(t * 1.3 + a * 20.0)); }
  else { float f = fract(c + t * (0.06 + 0.08 * a)); p = vec2(a * 2.0 - 1.0 + 0.05 * sin(t * 3.0 + b * 9.0), 1.1 - f * 2.3); s = 2.0; vC = vec3(h1(i + 1.0), h1(i + 2.0), h1(i + 3.0)); vC = normalize(vC + 0.2) * 1.3; }
  gl_Position = vec4(floor((p * 0.5 + 0.5) * lowSz) / lowSz * 2.0 - 1.0 + 1.0 / lowSz, 0.0, 1.0); gl_PointSize = s;
}`;
const FS_PTS = H + `
in vec3 vC; in float vF; uniform float kind; out vec4 o;
void main(){
  if (kind < 0.5) { ivec2 q = ivec2(floor(gl_PointCoord * 5.0)); bool on;
    if (vF < 0.5) on = (q.y == 1 && (q.x == 0 || q.x == 4)) || (q.y == 2 && (q.x == 1 || q.x == 3)) || (q.y == 3 && q.x == 2);
    else on = (q.y == 2 && q.x != 2) || (q.y == 3 && q.x == 2);
    if (!on) discard; }
  o = vec4(vC, 1.0);
}`;
// paso final: de la resolución del pixel art a la pantalla, transición y paleta fija
const FS_POST = H + `
uniform sampler2D S0, S1; uniform vec2 lowSz, res, focus; uniform float u, typ, lock, bg; uniform vec3 pal[64]; uniform int npal; out vec4 o;
float bayer(ivec2 p){ int x = p.x & 3, y = p.y & 3; int i = (y << 2) + x;
  int v = i == 0 ? 0 : i == 1 ? 8 : i == 2 ? 2 : i == 3 ? 10 : i == 4 ? 12 : i == 5 ? 4 : i == 6 ? 14 : i == 7 ? 6 : i == 8 ? 3 : i == 9 ? 11 : i == 10 ? 1 : i == 11 ? 9 : i == 12 ? 15 : i == 13 ? 7 : i == 14 ? 13 : 5;
  return (float(v) + 0.5) / 16.0; }
vec3 smp(sampler2D S, vec2 p){ return texelFetch(S, ivec2(clamp(floor(p), vec2(0.0), lowSz - 1.0)), 0).rgb; }
float d3(vec3 a, vec3 b){ vec3 d = a - b; return dot(d * d, vec3(0.3, 0.55, 0.15)); }
void main(){
  vec2 p = gl_FragCoord.xy / res * lowSz; ivec2 ip = ivec2(floor(p)); vec3 col = smp(S0, p);
  if (u > 0.0) {
    if (typ < 0.5) { float k = u < 0.5 ? u * 2.0 : (1.0 - u) * 2.0, bs = exp2(floor(k * 5.0)); vec2 q = (floor(p / bs) + 0.5) * bs; col = u < 0.5 ? smp(S0, q) : smp(S1, q); }
    else if (typ < 1.5) { vec2 cell = floor(p / 2.0); col = bayer(ip) * 0.5 + 0.5 * fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453) < u ? smp(S1, p) : col; }
    else if (typ < 2.5) { vec3 a = col;
      float g = smoothstep(0.45, 0.98, u); vec2 hs = vec2(lowSz.x * 0.55, lowSz.y * 0.62) * g + vec2(1.0, 2.0) * step(0.3, u), d = abs(floor(p) - floor(focus)) - hs;
      col = (d.x < 0.0 && d.y < 0.0) ? smp(S1, p) : (d.x < 2.0 && d.y < 2.0 ? vec3(0.02) : a); }
    else { float e = u < 0.5 ? 2.0 * u * u : 1.0 - pow(-2.0 * u + 2.0, 2.0) / 2.0, off = floor(e * lowSz.x); vec2 q = p + vec2(off, 0.0);
      col = q.x < lowSz.x ? smp(S0, q) : smp(S1, q - vec2(lowSz.x, 0.0)); }
  }
  if (lock > 0.0 && npal > 0) { int b1 = 0, b2 = 0; float e1 = 1e9, e2 = 1e9;
    for (int i = 0; i < 64; i++) { if (i >= npal) break; float d = d3(col, pal[i]); if (d < e1) { e2 = e1; b2 = b1; e1 = d; b1 = i; } else if (d < e2) { e2 = d; b2 = i; } }
    float tt = sqrt(e1) / (sqrt(e1) + sqrt(e2) + 1e-6); vec3 q = (tt > 0.3 && bayer(ip) < (tt - 0.22) * 1.7) ? pal[b2] : pal[b1];
    col = mix(col, q, lock); }
  o = vec4(col, 1.0);
}`;

// ---------- matrices (por columnas, como WebGL) ----------
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const persp = (tx, ty, n, f) => new Float32Array([1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]);
const ortho = (hw, hh, n, f) => new Float32Array([1 / hw, 0, 0, 0, 0, 1 / hh, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
function lookAt(e, c) {
  let z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]], l = Math.hypot(...z); z = z.map(v => v / l);
  let x = [z[2], 0, -z[0]]; l = Math.hypot(...x) || 1; x = x.map(v => v / l); const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1]);
}
const ease = u => u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
const NEON = [[1, 0.24, 0.94], [0, 0.94, 1], [1, 0.9, 0], [0.22, 1, 0.08], [1, 0.48, 0], [0.55, 0.3, 1], [1, 0.18, 0.33], [0.03, 0.03, 0.1]];
export const CAMS = ['auto', 'avance', 'deslizar', 'giro', 'grua', 'maqueta', 'quieta'], TRANS = ['mezcla', 'pixeles', 'tramado', 'puerta', 'barrido',
  'iris', 'estrella', 'diamantes', 'bloques', 'cristal', 'tajo', 'tele', 'persianas', 'fuego', 'glitch'];
// Pixel FX (pixelfx, MIT): transiciones de pantalla, clima, bichos y fuegos artificiales dibujados en pixel art encima del lugar
const PFX_TR = { iris: ['transitions/iris', 2.2], estrella: ['transitions/star-iris', 2.2], diamantes: ['transitions/diamond-wipe', 2.0], bloques: ['transitions/pixel-dissolve', 2.2],
  cristal: ['transitions/shatter-wipe', 2.8], tajo: ['transitions/slash-wipe', 1.7], tele: ['transitions/crt-off', 2.0], persianas: ['transitions/blinds', 2.0], fuego: ['transitions/burn-away', 3.0], glitch: ['transitions/glitch-wipe', 1.8] };
export const CLIMAS = [['auto', 'Automático'], ['', 'Nada'], ['weather/rain', 'Lluvia'], ['weather/snow', 'Nieve'], ['weather/cherry-blossoms', 'Pétalos'], ['weather/falling-leaves', 'Hojas'],
  ['weather/fireflies', 'Luciérnagas'], ['weather/shooting-stars', 'Estrellas fugaces'], ['weather/fog', 'Niebla'], ['weather/god-rays', 'Rayos de luz'], ['weather/aurora', 'Aurora'], ['weather/storm', 'Tormenta']];
const FIRE_PALS = [['#2a0626', '#6a0f5a', '#c01f9e', '#ff3fd8', '#ff9be9', '#ffe1f8', '#ffffff'], ['#04213a', '#0a4f7a', '#0f8fc4', '#2fd6ff', '#9af0ff', '#e2fdff', '#ffffff'],
  ['#2a1d00', '#6b4500', '#c08000', '#ffc21a', '#ffe680', '#fff7cf', '#ffffff'], ['#0b2a06', '#1c6410', '#33b01c', '#5cff3a', '#b4ff9a', '#ecffe2', '#ffffff'], ['#2e0606', '#7a1010', '#d0261c', '#ff5a3a', '#ffab8a', '#ffe6da', '#ffffff']];
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };

export class Diorama {
  constructor(gl, R) {
    this.gl = gl; this.R = R; this.places = []; this.gpu = new Map(); this.meshes = new Map();
    this.pMesh = compile(gl, VS_MESH, FS_MESH); this.pPts = compile(gl, VS_PTS, FS_PTS); this.pPost = compile(gl, FULLSCREEN_VS, FS_POST);
    this.vaoE = gl.createVertexArray(); this.sh = null; this.tr = null; this.kicks = 0; this.k0 = 0; this.lastKick = -99; this.beatEnv = 0; this.rnd = Math.random;
  }
  // texturas de un lugar (se suben la primera vez que se usa)
  tex(p) {
    let g = this.gpu.get(p.id); if (g) return g; const gl = this.gl, mk = (data) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, p.w, p.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    let sky = 0; for (let i = 1; i < p.geo.length; i += 4) sky += p.geo[i] > 127; sky /= p.w * p.h;
    const pal = new Float32Array(32 * 3), k = Math.min(32, p.pal.length / 3); for (let i = 0; i < k * 3; i++) pal[i] = p.pal[i] / 255;
    let dk = 0, dl = 9; for (let i = 0; i < k; i++) { const l = pal[i * 3] * 0.3 + pal[i * 3 + 1] * 0.59 + pal[i * 3 + 2] * 0.11; if (l < dl) { dl = l; dk = i; } }
    g = { A: mk(new Uint8Array(p.img)), G: mk(new Uint8Array(p.geo)), pal, k, sky, dark: [pal[dk * 3], pal[dk * 3 + 1], pal[dk * 3 + 2]] }; this.gpu.set(p.id, g);
    if (this.gpu.size > 24) { const [id, o] = this.gpu.entries().next().value; gl.deleteTexture(o.A); gl.deleteTexture(o.G); this.gpu.delete(id); }
    return g;
  }
  mesh(w, h) {
    const key = w + 'x' + h; let m = this.meshes.get(key); if (m) return m; const gl = this.gl, uv = new Float32Array((w + 1) * (h + 1) * 2), idx = new Uint32Array(w * h * 6);
    for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) { const i = y * (w + 1) + x; uv[i * 2] = x / w; uv[i * 2 + 1] = y / h; }
    let k = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = y * (w + 1) + x, b = a + 1, c = a + w + 1, d = c + 1; idx.set([a, c, b, b, c, d], k); k += 6; }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(this.pMesh.p, 'uv'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
    m = { vao, n: idx.length }; this.meshes.set(key, m); return m;
  }
  target(i, w, h) {
    const gl = this.gl; this.tg ||= []; let T = this.tg[i]; if (T && T.w === w && T.h === h) return T;
    if (T) { gl.deleteTexture(T.t); gl.deleteFramebuffer(T.fb); gl.deleteRenderbuffer(T.rb); }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    T = this.tg[i] = { t, fb, rb, w, h }; return T;
  }
  // plano nuevo: movimiento de cámara y sentido
  pick(P) {
    let cam = CAMS[Math.round(P.dioCam ?? 0)] || 'auto';
    if (cam === 'auto') { const pool = ['avance', 'deslizar', 'giro', 'grua', 'avance', 'giro']; if ((P.dioMaq ?? 0.25) > this.rnd()) pool.push('maqueta', 'maqueta'); cam = pool[(this.rnd() * pool.length) | 0]; }
    return { cam, sgn: this.rnd() < 0.5 ? -1 : 1 };
  }
  camera(P, sh, t, sa, pa, z) {
    const A = P.dioMove ?? 0.6, cam = sh.cam, dur = Math.max(3, this.dur || 10), u = Math.min(1, Math.max(0, (t - sh.t0) / dur)), e = ease(u), s = sh.sgn || 1;
    const zMid = z.mid, piv = [0, 0, -zMid]; let yaw = 0.01 * Math.sin(t * 0.45) + (P.gYaw || 0) * 0.003, pitch = 0.006 * Math.sin(t * 0.31) + (P.gPit || 0) * 0.004, T = [0, 0, 0], zoom = 1.08 + 0.1 * A;
    if (cam === 'avance') T[2] = -0.16 * A * zMid * e;
    else if (cam === 'deslizar') T[0] = s * 0.1 * A * zMid * (e * 2 - 1);
    else if (cam === 'giro') yaw += s * 0.11 * A * (e * 2 - 1);
    else if (cam === 'grua') { T[1] = 0.09 * A * zMid * (e * 2 - 1); pitch -= 0.06 * A * (e * 2 - 1); }
    zoom *= 1 + 0.012 * this.beatEnv;
    if (sh.fly) { const f = sh.fly * sh.fly, fz = 1 / (sh.fd * (z.iN - z.iF) + z.iF), tp = [(sh.fx * 2 - 1) * z.tanX * fz, (1 - sh.fy * 2) * z.tanY * fz, -fz]; T[0] += tp[0] * f * 0.85; T[1] += tp[1] * f * 0.85; T[2] += tp[2] * f * 0.85; }
    if (cam === 'maqueta') {   // isométrica: proyección paralela, desde arriba, girando despacio
      const yw = s * (0.38 + 0.22 * A * (e * 2 - 1)) + 0.02 * Math.sin(t * 0.5) + (P.gYaw || 0) * Math.PI / 180, pt = Math.max(-0.2, Math.min(1.4, 0.34 + 0.04 * Math.sin(t * 0.23) + (P.gPit || 0) * Math.PI / 180)), D = zMid * 4;
      const eye = [piv[0] + Math.sin(yw) * Math.cos(pt) * D, piv[1] + Math.sin(pt) * D, piv[2] + Math.cos(yw) * Math.cos(pt) * D];
      const V = lookAt(eye, piv); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const zz of [1 / z.iN, 1 / z.iF]) for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const P = [sx * z.tanX * zMid, sy * z.tanY * zMid, -zz];
        const vx = V[0] * P[0] + V[4] * P[1] + V[8] * P[2] + V[12], vy = V[1] * P[0] + V[5] * P[1] + V[9] * P[2] + V[13]; x0 = Math.min(x0, vx); x1 = Math.max(x1, vx); y0 = Math.min(y0, vy); y1 = Math.max(y1, vy); }
      let hx = (x1 - x0) / 2 * 1.06, hy = (y1 - y0) / 2 * 1.06; if (hx / hy > sa) hy = hx / sa; else hx = hy * sa; const k = 1 + 0.012 * this.beatEnv; hx /= k; hy /= k;
      const O = ortho(hx, hy, 0.01, D * 3); O[12] = -(x0 + x1) / 2 / hx; O[13] = -(y0 + y1) / 2 / hy;
      return { VP: mul(O, V), maq: 1 };
    }
    let tx, ty; if (sa > pa) { tx = z.tanX / zoom; ty = tx / sa; } else { ty = z.tanY / zoom; tx = ty * sa; }
    const off = [Math.sin(yaw) * Math.cos(pitch) * zMid, Math.sin(pitch) * zMid, Math.cos(yaw) * Math.cos(pitch) * zMid];
    const eye = [piv[0] + off[0] + T[0], piv[1] + off[1] + T[1], piv[2] + off[2] + T[2]], tgt = [piv[0] + T[0], piv[1] + T[1], piv[2] + T[2]];
    return { VP: mul(persp(tx, ty, 0.05, 200), lookAt(eye, tgt)), maq: 0 };
  }
  // tamaño de la imagen en baja resolución: un píxel de pantalla ≈ un píxel del dibujo
  lowSize(p, W, H, P) { const sa = W / H, pa = p.aspect || p.w / p.h, s = (P.dioRes ?? 1) * (1.08 + 0.1 * (P.dioMove ?? 0.6)); let lw, lh;
    if (sa > pa) { lw = Math.round(p.w * s); lh = Math.round(lw / sa); } else { lh = Math.round(p.h * s); lw = Math.round(lh * sa); }
    const k = Math.min(1, 520 / lw); return [Math.max(32, Math.round(lw * k)), Math.max(24, Math.round(lh * k))]; }
  scene(p, T, P, t, sh) {
    const gl = this.gl, g = this.tex(p), m = this.mesh(p.w, p.h), u = this.pMesh.u, rel = Math.max(1.5, P.dioRelief ?? 5), fov = (P.dioFov ?? 65) * Math.PI / 180;
    const tanX = Math.tan(fov / 2), pa = p.aspect || p.w / p.h, rl = sh.cam === 'maqueta' ? Math.min(rel, 2.6) : rel, z = { tanX, tanY: tanX / pa, iN: 1, iF: 1 / rl, mid: 1 / (0.5 * (1 - 1 / rl) + 1 / rl) };
    const c = this.camera(P, sh, t, T.w / T.h, pa, z);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb); gl.viewport(0, 0, T.w, T.h);
    const bg = c.maq ? g.dark.map(v => v * 0.7) : [0, 0, 0]; gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.useProgram(this.pMesh.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.A); gl.uniform1i(u.A, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, g.G); gl.uniform1i(u.G, 1);
    gl.uniform2f(u.gsz, p.w, p.h); gl.uniformMatrix4fv(u.VP, false, c.VP); gl.uniform1f(u.tanX, z.tanX); gl.uniform1f(u.tanY, z.tanY); gl.uniform1f(u.iN, z.iN); gl.uniform1f(u.iF, z.iF); gl.uniform1f(u.flt, sh.cam === 'maqueta' ? 1 : 0); gl.uniform1f(u.zm, z.mid);
    gl.uniform1f(u.t, t); gl.uniform1f(u.skyOn, P.dioSky ?? 1); gl.uniform1f(u.waterOn, P.dioWater ?? 1); gl.uniform1f(u.night, P.dioNight ?? 0); gl.uniform1f(u.warm, P.dioWarm ?? 0);
    gl.uniform1f(u.party, P.dioParty ?? 0); gl.uniform1f(u.beat, this.beatEnv); gl.uniform1f(u.maq, c.maq); gl.uniform1f(u.shade, c.maq ? Math.max(0.6, P.dioShade ?? 0) : (P.dioShade ?? 0)); gl.uniform1f(u.aspect, pa);
    gl.uniform3f(u.L, -0.45, 0.7, 0.55);
    const so = [], sd = [], sc = [], sw = []; for (let i = 0; i < 5; i++) { const ph = t * (0.33 + i * 0.07) + i * 1.7, o = [(i - 2) * z.tanX * z.mid * 0.45, z.tanY * z.mid * 0.95, -z.mid * 0.35];
      const tg = [Math.sin(ph) * z.tanX * z.mid * 1.1, -z.tanY * z.mid * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(ph * 1.3 + i))), -z.mid * (1 + 0.5 * Math.sin(ph * 0.7 + i))];
      const d = [tg[0] - o[0], tg[1] - o[1], tg[2] - o[2]], l = Math.hypot(...d); so.push(...o); sd.push(d[0] / l, d[1] / l, d[2] / l); sc.push(...NEON[(i + Math.floor(t / 4)) % 7]); sw.push(0.55 + 0.45 * Math.sin(t * 1.3 + i * 1.9)); }
    gl.uniform3fv(u.spotO, so); gl.uniform3fv(u.spotD, sd); gl.uniform3fv(u.spotC, sc); gl.uniform1fv(u.spotW, sw);
    gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST);
    // vida: gaviotas en el cielo, polvo en interiores, confeti de fiesta
    const life = P.dioLife ?? 1; if (life > 0) { const up = this.pPts.u; gl.useProgram(this.pPts.p); gl.uniform2f(up.lowSz, T.w, T.h); gl.uniform1f(up.t, t); gl.uniform1f(up.beat, this.beatEnv); gl.bindVertexArray(this.vaoE);
      const draw = (kind, n) => { gl.uniform1f(up.kind, kind); gl.drawArrays(gl.POINTS, 0, Math.round(n)); };
      if (g.sky > 0.06 && !c.maq && (P.dioNight ?? 0) < 0.6) draw(0, 4 + 6 * life); else if (!c.maq) draw(1, 50 * life);
      if ((P.dioParty ?? 0) > 0.3) draw(2, 70 * P.dioParty * life);
      gl.bindVertexArray(null); }
    return g;
  }
  draw(P, W, H, t, out) {
    const gl = this.gl, n = this.places.length;
    if (!n) { gl.bindFramebuffer(gl.FRAMEBUFFER, out.fb); gl.viewport(0, 0, W, H); gl.clearColor(0.03, 0.02, 0.06, 1); gl.clear(gl.COLOR_BUFFER_BIT); return; }
    // ritmo: golpes del bombo; sin música, por tiempo
    const lv = P.lv || [0, 0, 0, 0], kick = lv[3] > 0.5 && this.k0 <= 0.5; this.k0 = lv[3]; if (kick) { this.kicks++; this.lastKick = t; this.beatEnv = 1; } this.beatEnv *= 0.9;
    const music = t - this.lastKick < 4, every = Math.round(P.dioEvery ?? 16), secs = P.dioSecs ?? 10;
    this.dur = music ? Math.max(4, every * 0.5) * 1.15 : secs * 1.1;
    let ci = this.sh ? this.places.findIndex(p => p.id === this.sh.id) : -1;
    if (ci < 0) { const i = this.sh ? Math.min(this.lastIdx || 0, n - 1) : 0; this.sh = { id: this.places[i].id, t0: t, ...this.pick(P) }; ci = i; this.tr = null; }
    this.lastIdx = ci;
    const camP = Math.round(P.dioCam ?? 0); if (camP !== this.camP) { if (this.camP != null) this.sh = { ...this.sh, t0: t, ...this.pick(P) }; this.camP = camP; }   // cambio de cámara en el panel: se nota ya
    if (this.want != null && !this.cut) { const w = this.want; this.want = null; if (typeof w === 'string') { const j = this.places.findIndex(p => p.id === w); if (j >= 0 && j !== ci) this.startTr(j, P, t); } else if (n > 1) this.startTr(w, P, t); }
    if (this.cut && t >= this.cut.at) { const j = this.places.findIndex(q => q.id === this.cut.id); if (j >= 0) { this.sh = { id: this.cut.id, t0: t, ...this.pick(P) }; this.kicks = 0; ci = j; } this.cut = null; }
    if (!this.tr && !this.cut && n > 1 && (P.dioAuto ?? 1) > 0.5 && ((music && this.kicks >= every) || (!music && t - this.sh.t0 > secs))) this.startTr(ci + 1, P, t);
    const p = this.places[ci], [lw, lh] = this.lowSize(p, W, H, P), A = this.target(0, lw, lh);
    let uT = this.tr ? Math.min(1, Math.max(0, (t - this.tr.t0) / this.tr.d)) : 0; if (this.tr && typeof globalThis.__dioU === 'number') uT = globalThis.__dioU;
    if (this.tr && this.tr.typ === 2) { const f = uT; this.sh.fly = f; this.sh.fx = this.tr.fx; this.sh.fy = this.tr.fy; this.sh.fd = this.tr.fd; } else if (this.sh) this.sh.fly = 0;
    this.scene(p, A, P, t, this.sh);
    let u = 0, B = A;
    if (this.tr) { u = Math.min(1, (t - this.tr.t0) / this.tr.d); const qi = this.places.findIndex(q => q.id === this.tr.sh.id);
      if (qi < 0) this.tr = null;
      else { B = this.target(1, lw, lh); this.scene(this.places[qi], B, P, t, this.tr.sh); if (u >= 1) { this.sh = this.tr.sh; this.kicks = 0; this.tr = null; u = 0; } } }
    if (!this.tr) u = 0; else if (typeof globalThis.__dioU === 'number') u = globalThis.__dioU;
    // a pantalla
    const g = this.tex(p), up = this.pPost.u; gl.bindFramebuffer(gl.FRAMEBUFFER, out.fb); gl.viewport(0, 0, W, H); gl.useProgram(this.pPost.p); gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.uniform1i(up.S0, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.t); gl.uniform1i(up.S1, 1);
    gl.uniform2f(up.lowSz, lw, lh); gl.uniform2f(up.res, W, H); gl.uniform1f(up.u, u); gl.uniform1f(up.typ, this.tr ? this.tr.typ : 0); let fsx = 0.5, fsy = 0.5; if (this.tr) { const pa = p.aspect || p.w / p.h, sa = lw / lh, zm = 1.08 + 0.1 * (P.dioMove ?? 0.6), kx = sa > pa ? zm : zm * pa / sa, ky = sa > pa ? zm * sa / pa : zm;
      fsx = 0.5 + 0.5 * (this.tr.fx * 2 - 1) * kx; fsy = 0.5 + 0.5 * (1 - this.tr.fy * 2) * ky; } gl.uniform2f(up.focus, lw * Math.min(0.9, Math.max(0.1, fsx)), lh * Math.min(0.9, Math.max(0.1, fsy)));
    // paleta: la del lugar (y la del siguiente durante el paso) + colores de neón (fiesta) y de noche
    const pal = new Float32Array(64 * 3); pal.set(g.pal.subarray(0, g.k * 3)); let np = g.k;
    if (this.tr) { const qi = this.places.findIndex(q => q.id === this.tr.sh.id); if (qi >= 0) { const g2 = this.tex(this.places[qi]); const m = Math.min(g2.k, 56 - np); pal.set(g2.pal.subarray(0, m * 3), np * 3); np += m; } }
    if ((P.dioParty ?? 0) > 0 || (P.dioNight ?? 0) > 0.3) for (const c of NEON) { if (np >= 64) break; pal.set(c, np * 3); np++; }
    gl.uniform3fv(up.pal, pal); gl.uniform1i(up.npal, np); gl.uniform1f(up.lock, P.dioLock ?? 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    try { this.pixelFx(P, W, H, t, p, lw, lh, kick, out); } catch (e) { if (!this.pfxErr) { this.pfxErr = 1; console.warn('Pixel FX en Lugares', e); } }
  }
  // lo que sabe Pixel FX de un lugar: cuánto cielo y agua tiene y dónde, y si es de dentro
  info(p) { if (p._fx) return p._fx; const n = p.w * p.h, G = p.geo; let sky = 0, sy = 0, wat = 0, wx = 0, wy = 0, lit = 0;
    for (let i = 0; i < n; i++) { const y = ((i / p.w) | 0) / p.h, x = (i % p.w) / p.w; if (G[i * 4 + 1] > 127) { sky++; sy = Math.max(sy, y); } if (G[i * 4 + 2] > 127) { wat++; wx += x; wy += y; } if (G[i * 4 + 3] > 127) lit++; }
    return (p._fx = { sky: sky / n, skyBot: sky ? Math.min(0.7, sy) : 0.3, water: wat / n, wx: wat ? wx / wat : 0.5, wy: wat ? wy / wat : 0.8, light: lit / n, out: sky / n > 0.03, h: hash(p.id || p.name || '') }); }
  pixelFx(P, W, H, t, p, lw, lh, kick, out) {
    const amt = P.dioFx ?? 0.7, fx = this.R && this.R.pfx; if (!fx) return; fx.tick();
    const k = Math.max(1, 180 / lh), gw = Math.round(lw * k), gh = Math.round(lh * k); fx.size('dio', gw, gh); fx.size('dioT', 320, 180); fx.size('dioC', gw * 2, gh * 2);
    const I = this.info(p), night = (P.dioNight ?? 0) > 0.3, warm = (P.dioWarm ?? 0) > 0.4, party = (P.dioParty ?? 0) > 0.05;
    // clima del lugar (en bucle y en mosaico); cambia con el lugar, la hora o el tamaño
    const ci = Math.round(P.dioClima ?? 0), cl = (CLIMAS[ci] || CLIMAS[0])[0];
    let want = [];
    if (cl === 'auto') { if (night) { want.push('weather/fireflies'); if (I.out) want.push('weather/shooting-stars'); }
      else if (warm && (I.out || I.light > 0.04)) want.push('weather/god-rays');
      else if (!party) { if (!I.out && I.light > 0.05 && I.h < 0.5) want.push('weather/god-rays'); else if (I.out) { const r = I.h; if (r < 0.3) want.push('weather/cherry-blossoms'); else if (r < 0.55) want.push('weather/falling-leaves'); } } }
    else if (cl) want.push(cl);
    if (amt <= 0) want = [];
    const key = want.join(',') + '|' + gw + 'x' + gh + '|' + (this.sh && this.sh.id);
    if (this.fxAmb && this.fxAmb.length && !this.fxAmb.some(h => fx.isAlive(h))) this.fxKey = null;   // se quitaron (al volver de otro preset)
    if (key !== this.fxKey) { for (const h of [...(this.fxAmb || []), ...(this.crit || [])]) fx.stop(h); this.crit = []; this.fxAmb = []; this.fxKey = key; for (const id of want) this.fxAmb.push(...fx.tile(id, 'dio', gw, gh, { seed: 1 + ((I.h * 97) | 0), haze: 0.2 }, { z: -1 })); }
    // bichos de vez en cuando: murciélagos de noche, peces en el agua, mariposas de día
    // (en una rejilla el doble de fina: pequeños, como en la escena; como mucho dos a la vez)
    this.crit = (this.crit || []).filter(h => fx.isAlive(h));
    if (amt > 0 && !this.tr && !this.cut && this.crit.length < 2) { if (this.critT == null) this.critT = t + 4;
      if (t > this.critT) { this.critT = t + (26 - 14 * Math.min(1, amt)) * (0.7 + 0.6 * this.rnd()); const dir = this.rnd() < 0.5 ? 1 : -1, cw = gw * 2, ch = gh * 2, sd = (this.rnd() * 99) | 0;
        let h = 0;
        if (night) h = fx.play('critters/bat', { x: dir > 0 ? -50 : cw + 50, y: ch * Math.min(0.4, 0.1 + (I.out ? I.skyBot * 0.6 : 0.2) * this.rnd()), flip: dir < 0, seed: sd }, 'dioC', { mv: { vx: dir * (60 + 40 * this.rnd()), vy: 0, bob: 2.3, bobA: 18, x0: -70, x1: cw + 70 } });
        else if (I.water > 0.03 && this.rnd() < 0.5) h = fx.play('critters/fish-school', { x: I.wx * cw, y: Math.min(ch * 0.93, I.wy * ch), seed: sd }, 'dioC', { life: 8 });
        else if (!party) h = fx.play('critters/butterfly', { x: dir > 0 ? -50 : cw + 50, y: ch * (0.5 + 0.3 * this.rnd()), flip: dir < 0, seed: sd }, 'dioC', { mv: { vx: dir * (30 + 20 * this.rnd()), vy: -4, bob: 1.7, bobA: 22, x0: -70, x1: cw + 70 } });
        if (h) this.crit.push(h); } }
    // fiesta: fuegos artificiales y confeti con el bombo, en el cielo (o arriba si es de dentro)
    if (kick && party && amt > 0) { this.fxKicks = (this.fxKicks || 0) + 1; const every = Math.max(1, Math.round(8 - 7 * Math.min(1, P.dioParty)));
      if (this.fxKicks % every === 0) { const r = this.rnd(), x = gw * (0.15 + 0.7 * this.rnd()), top = gh * Math.max(0.18, I.out ? I.skyBot * 0.75 : 0.32), pal = FIRE_PALS[(this.rnd() * FIRE_PALS.length) | 0];
        if (r < 0.62) fx.play('explosions/firework-burst', { x, y: top * (0.55 + 0.45 * this.rnd()), palette: pal, seed: (this.rnd() * 999) | 0 }, 'dio');
        else if (r < 0.82) fx.play('explosions/firework-rocket', { x, y: gh, palette: pal, seed: (this.rnd() * 999) | 0 }, 'dio');
        else fx.play('ui/confetti', { x, y: gh * 0.35, seed: (this.rnd() * 999) | 0 }, 'dio'); } }
    const al = Math.min(1, 0.45 + 0.75 * amt); fx.drawOver('dioC', out.fb, W, H, [0, 0, 1, 1], al); fx.drawOver('dio', out.fb, W, H, [0, 0, 1, 1], al);
    fx.drawOver('dioT', out.fb, W, H);
  }
  startTr(to, P, t) {
    const n = this.places.length; if (n < 2) return; to = ((to % n) + n) % n; const ci = this.places.findIndex(p => p.id === this.sh.id); if (to === ci) to = (to + 1) % n;
    let typ = TRANS[Math.round(P.dioTrans ?? 0)] || 'mezcla'; if (typ === 'mezcla') { const r = this.rnd(), pf = Object.keys(PFX_TR);
      typ = r < 0.4 && this.R && this.R.pfx ? pf[(this.rnd() * pf.length) | 0] : ['pixeles', 'tramado', 'puerta', 'barrido', 'pixeles'][(this.rnd() * 5) | 0]; }
    // punto de fuga para «puerta»: la zona más lejana que no es cielo (el fondo de la habitación)
    let fx = 0.5, fy = 0.5, fd = 0; const p = this.places[ci]; if (p) { let best = 1e9, bi = 0; for (let i = 0; i < p.w * p.h; i++) { const x = i % p.w, y = (i / p.w) | 0, d = p.geo[i * 4] + 90 * Math.hypot(x / p.w - 0.5, y / p.h - 0.45); if (p.geo[i * 4 + 1] < 128 && d < best) { best = d; bi = i; } } fx = (bi % p.w + 0.5) / p.w; fy = (Math.floor(bi / p.w) + 0.5) / p.h; fd = p.geo[bi * 4] / 255; }
    // transiciones de Pixel FX: tapan la pantalla, el lugar cambia de golpe mientras está tapada y se destapa
    if (PFX_TR[typ] && this.R && this.R.pfx) { const [id, d] = PFX_TR[typ], X = this.R.pfx; X.clear('dioT'); X.size('dioT', 320, 180);
      const ink = p ? this.tex(p).dark : [0.04, 0.04, 0.06], col = '#' + ink.map(v => Math.round(Math.min(1, v * 0.7) * 255).toString(16).padStart(2, '0')).join('');
      X.play(id, { x: 0, y: 0, color: col, focus: [Math.round(fx * 320), Math.round(fy * 180)], seed: (this.rnd() * 999) | 0 }, 'dioT');
      this.cut = { id: this.places[to].id, at: t + d * 0.47 }; return; }
    this.tr = { sh: { id: this.places[to].id, t0: t, ...this.pick(P) }, t0: t, d: typ === 'puerta' ? 1.8 : 1.1, typ: ['pixeles', 'tramado', 'puerta', 'barrido'].indexOf(typ), fx, fy, fd };
  }
  get cur() { return this.sh ? this.places.findIndex(p => p.id === this.sh.id) : -1; }
  go(i) { this.want = i; }
  dispose() { const gl = this.gl; for (const g of this.gpu.values()) { gl.deleteTexture(g.A); gl.deleteTexture(g.G); } this.gpu.clear(); }
}
