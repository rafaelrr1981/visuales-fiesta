// VECTORS: visuales de líneas, campos y partículas simples (estilo TouchDesigner / plotter).
// Las líneas se calculan en la CPU (son pocas y así se pueden integrar campos), los volúmenes de puntos y la red
// celular en la GPU. Todo se dibuja con antialiasing (MSAA) y después pasa por el posprocesado y la mesa normales.
import { compile, FULLSCREEN_VS } from './depth.js';
import { Luces, Pulso, cuentas, azar, VIAJA } from './luces.js';

// colores de las líneas de campo (vídeo «Connected Fields»)
const VPAL = ['#f4f4f4', '#ff4b4b', '#ffd23f', '#3b6cff', '#2fbf71', '#ff8fb8', '#36d6e7', '#ff8c2a', '#8a5cff', '#b8f5c8'];
const hexc = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const VPALC = VPAL.map(hexc);
function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ruido de valor 2D/3D con semilla
class Noise {
  constructor(seed) { const r = rng(seed + 11); this.p = new Uint8Array(512); const p = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) this.p[i] = p[i & 255];
    this.v = new Float32Array(256); for (let i = 0; i < 256; i++) this.v[i] = r() * 2 - 1; }
  n2(x, y) { const P = this.p, V = this.v; const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf), X = xi & 255, Y = yi & 255;
    const a = V[P[P[X] + Y]], b = V[P[P[X + 1] + Y]], c = V[P[P[X] + Y + 1]], d = V[P[P[X + 1] + Y + 1]];
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w; }
  n3(x, y, z) { const zi = Math.floor(z), zf = z - zi, s = zf * zf * (3 - 2 * zf), o = (zi & 255) * 17.31;
    const a = this.n2(x + o, y - o), b = this.n2(x + o + 17.31, y - o - 17.31); return a + (b - a) * s; }
  fbm(x, y, z) { return this.n3(x, y, z) * 0.6 + this.n3(x * 2.03, y * 2.03, z * 1.7) * 0.28 + this.n3(x * 4.1, y * 4.1, z * 2.9) * 0.12; }
}

// búfer de vértices que crece solo: x, y (NDC), r, g, b, a
class VB { constructor() { this.d = new Float32Array(6 * 65536); this.n = 0; }
  push(x, y, r, g, b, a) { if ((this.n + 1) * 6 > this.d.length) { const d = new Float32Array(this.d.length * 2); d.set(this.d); this.d = d; }
    const o = this.n++ * 6; const d = this.d; d[o] = x; d[o + 1] = y; d[o + 2] = r; d[o + 3] = g; d[o + 4] = b; d[o + 5] = a; } }

const HEAD = `#version 300 es
precision highp float; precision highp int;
`;
const VS_LINE = HEAD + `in vec2 a; in vec4 c; uniform float ps; out vec4 vc;
void main(){ gl_Position = vec4(a, 0.0, 1.0); gl_PointSize = ps; vc = c; }`;
const FS_LINE = HEAD + `in vec4 vc; uniform float rnd; out vec4 o;
void main(){ float k = 1.0; if (rnd > 0.5) { vec2 d = gl_PointCoord - 0.5; k = smoothstep(0.25, 0.15, dot(d, d)); } o = vec4(vc.rgb * vc.a * k, 1.0); }`;
const NOISE3 = `
float hash3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float fbm3(vec3 p){ return vnoise(p) * 0.55 + vnoise(p * 2.07) * 0.3 + vnoise(p * 4.13) * 0.15; }
`;
// cubo de rejilla de puntos erosionado por ruido 3D (vídeo «WIP»)
const VS_ERODE = HEAD + NOISE3 + `
uniform int N; uniform mat4 mvp; uniform float growth, scale, seed, psize, bright, viewH, tt;
uniform vec3 col;
out vec4 vc;
void main(){
  int id = gl_VertexID; int i = id % N, j = (id / N) % N, k = id / (N * N);
  vec3 g = vec3(float(i), float(j), float(k)) / float(N - 1) - 0.5;
  bool surf = i == 0 || j == 0 || k == 0 || i == N - 1 || j == N - 1 || k == N - 1;
  float v = (fbm3(g * scale + seed + vec3(0.0, tt * 0.05, 0.0)) - 0.5) * 2.4 + 0.5;  // más contraste: deja pilares orgánicos
  float mid = pow(clamp(1.0 - abs(g.y) * 2.2, 0.0, 1.0), 0.7);  // la erosión ataca el centro y respeta las tapas
  float e = growth * mid;
  if (v - 0.5 < e * 0.95 - 0.6) { gl_Position = vec4(9.0); gl_PointSize = 0.0; vc = vec4(0.0); return; }
  gl_Position = mvp * vec4(g, 1.0);
  // cada punto con su tamaño y su brillo; la estructura no se mueve: la recorre un frente de luz
  float q = hash3(g * 91.7 + 3.1), own = 0.35 + 1.25 * q * q * q, f = abs(dot(g, vec3(0.55, 0.72, -0.42)) - (mod(tt * 0.16, 2.1) - 1.05)), fr = exp(-f * f * 160.0) * (0.3 + 0.7 * hash3(g * 37.0));
  gl_PointSize = max(1.0, psize * viewH / 1000.0 * (2.2 / gl_Position.w) * (0.8 + 0.9 * q * q + fr * 1.1));
  float sh = clamp(0.55 + 0.6 * (0.5 - g.z) + 0.3 * g.y, 0.25, 1.2);
  float borde = e > 0.02 ? exp(-max(0.0, (v - 0.5) - (e * 0.95 - 0.6)) * 14.0) : 0.0;   // el filo de lo erosionado se enciende: dibuja los pilares
  vc = vec4(mix(col, vec3(1.0), fr * 0.6) * (sh * own * (0.8 + 2.2 * borde) + fr * 3.2) * bright, surf ? 0.95 : 0.2 + 0.7 * borde);
}`;
// nube de puntos dentro de una caja (vídeo «Purple vein»)
const VS_BOX = HEAD + `
uniform mat4 mvp; uniform float psize, bright, viewH, tt; uniform vec3 col;
out vec4 vc;
float h(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
void main(){
  float f = float(gl_VertexID);
  vec3 p = vec3(h(f), h(f + 31.7), h(f + 77.3)) - 0.5;
  gl_Position = mvp * vec4(p, 1.0);
  gl_PointSize = max(1.0, psize * viewH / 1000.0 * (2.2 / gl_Position.w));
  float q = h(f + 9.0), tw = 0.5 + 0.5 * sin(tt * (0.2 + 1.6 * q * q) + f); gl_PointSize *= 0.6 + 1.1 * q * q;
  vc = vec4(col * bright * tw * (0.25 + 1.2 * q * q * q), 0.55);
}`;
// red celular que crece sobre la imagen (vídeo «MonoGen»)
const FS_CELLS = HEAD + VIAJA + `
uniform float ph, luz; uniform sampler2D V; uniform vec2 res; uniform vec4 fit; uniform float mirror, tt, scale, growth, cam, seed, bright, speed;
uniform vec3 col;
out vec4 o;
vec2 hv(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))) + seed) * 43758.5453); }
float lumAt(vec2 uv){ vec2 q = (uv - fit.xy) / fit.zw; q.y = 1.0 - q.y; if (mirror > 0.5) q.x = 1.0 - q.x;
  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return 0.0; return dot(texture(V, q).rgb, vec3(0.299, 0.587, 0.114)); }
float s1, par1;   // por dónde va de la pared y cuál es
vec3 vor(vec2 p){ vec2 n = floor(p), f = fract(p), r1 = vec2(0.0), r2 = vec2(9.0); float d1 = 8.0, d2 = 8.0; float id = 0.0, id2 = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = hv(n + g);
    r = 0.5 + 0.42 * sin(tt * speed * (0.03 + 0.05 * r.yx) + 6.2831 * r); r = g + r;
    float d = length(r - f); if (d < d1) { d2 = d1; d1 = d; r2 = r1; r1 = r; id2 = id; id = dot(n + g, vec2(7.13, 157.3)); } else if (d < d2) { d2 = d; r2 = r; id2 = dot(n + g, vec2(7.13, 157.3)); } }
  vec2 e = r2 - r1; s1 = dot(f - (r1 + r2) * 0.5, normalize(vec2(-e.y, e.x) + 1e-5)) * (id < id2 ? 1.0 : -1.0); par1 = fract(sin(min(id, id2) * 0.731 + max(id, id2) * 1.913) * 4375.85);
  return vec3(d1, d2, fract(sin(id) * 43758.5453)); }
float lineOf(vec2 p, float sc, out float lz){ vec3 v = vor(p * sc); float w = 1.3 * sc / res.y, viva = step(v.z, growth), b = viaja(par1 * 91.0, s1 + 0.5, ph * 0.5, 1.0 + step(0.5, par1), 0.035); lz = b * exp(-pow((v.y - v.x) / (w * 2.2), 2.0)) * viva * luz; return (1.0 - smoothstep(0.0, w, v.y - v.x)) * viva; }
void main(){
  vec2 uv = gl_FragCoord.xy / res, p = uv * vec2(res.x / res.y, 1.0);
  float L = lumAt(uv);
  float z1, z2, big = lineOf(p, scale, z1), small = lineOf(p + 3.7, scale * 3.2, z2);
  float m = smoothstep(0.25, 0.6, L) * cam;
  float c = max(big, small * mix(0.35, 1.0, m)) * mix(1.0, 0.55, min(luz, 1.0)); float brillo = z1 * 1.6 + z2 * mix(0.5, 1.2, m);
  // contornos de la imagen
  vec2 e = 1.5 / res; float gx = lumAt(uv + vec2(e.x, 0.0)) - lumAt(uv - vec2(e.x, 0.0)), gy = lumAt(uv + vec2(0.0, e.y)) - lumAt(uv - vec2(0.0, e.y));
  float ed = smoothstep(0.08, 0.3, length(vec2(gx, gy))) * cam * growth;
  vec3 v = vor(p * scale * 3.2 + 3.7); float gl = step(v.x, 0.05) * smoothstep(0.93, 1.0, sin(tt * (0.5 + 1.7 * fract(v.z * 37.0)) + v.z * 61.0));
  o = vec4(mix(col, vec3(1.0), 0.45) * bright * brillo + col * bright * (c * 0.8 + ed * 0.7 + gl * 1.2) + col * 0.04 * L * cam, 1.0);
}`;

function persp(fov, a, n, f) { const t = 1 / Math.tan(fov / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
function mul(a, b) { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; }
function rotY(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }
function rotX(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
function trans(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; }
function proj(m, x, y, z) { const X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Wd = m[3] * x + m[7] * y + m[11] * z + m[15]; return [X / Wd, Y / Wd, Wd]; }

export const VMODES = [['field', 'Campo eléctrico'], ['flow', 'Flujo turbulento'], ['spaced', 'Líneas espaciadas'], ['ribbons', 'Cintas senoidales'],
  ['cells', 'Red celular'], ['erode', 'Cubo erosionado'], ['veins', 'Venas']];

export class Vectors {
  constructor(gl, R) {
    this.gl = gl; this.R = R;
    this.pLine = compile(gl, VS_LINE, FS_LINE); this.pErode = compile(gl, VS_ERODE, FS_LINE); this.pBox = compile(gl, VS_BOX, FS_LINE);
    this.pCells = compile(gl, FULLSCREEN_VS, FS_CELLS);
    this.vb = new VB(); this.pb = new VB(); this.buf = gl.createBuffer(); this.vao = gl.createVertexArray(); this.emptyVao = gl.createVertexArray();
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    const la = gl.getAttribLocation(this.pLine.p, 'a'), lc = gl.getAttribLocation(this.pLine.p, 'c');
    gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(lc); gl.vertexAttribPointer(lc, 4, gl.FLOAT, false, 24, 8);
    gl.bindVertexArray(null);
    this.lt = 0; this.grow = 0; this.hold = 0; this.kick = 0; this.pulseT = -99; this.seedKey = null; this.near = null;
  }
  restart() { this.grow = 0; this.hold = 0; this.pulseT = this.t || 0; }
  pulse() { this.pulseT = this.t || 0; }
  ensureMS(W, H) {
    const gl = this.gl; if (this.ms && this.ms.w === W && this.ms.h === H) return;
    if (this.ms) { gl.deleteRenderbuffer(this.ms.rb); gl.deleteFramebuffer(this.ms.fb); }
    const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
    const s = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.RGBA8, W, H);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
    this.ms = { rb, fb, w: W, h: H };
  }
  // cercanía de la persona (rejilla 32×32 que el motor de profundidad ya lee) en coordenadas del mundo
  updateNear(W, H) {
    const R = this.R, b = R.smallBuf; if (!b || !R.range) { this.near = null; return; }
    const n = this.nearA || (this.nearA = new Float32Array(1024)); const lo = R.range[0], hi = R.range[1], sp = Math.max(1e-3, hi - lo);
    let mx = 0, mn = 1, sx = 0, sy = 0, sw = 0;
    for (let i = 0; i < 1024; i++) { const v = Math.min(1, Math.max(0, (hi - b[i * 4]) / sp)); n[i] = Number.isFinite(v) ? v : 0; mx = Math.max(mx, n[i]); mn = Math.min(mn, n[i]); }
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const w = Math.pow(n[y * 32 + x], 6); sx += w * x; sy += w * y; sw += w; }
    const fit = R.coverFit(W, H), a = W / H;
    this.fit = fit; this.aspect = a;
    this.near = mx - mn > 0.25 ? n : null;
    if (sw > 0) { const u = (sx / sw + 0.5) / 32, v = (sy / sw + 0.5) / 32; this.cent = [((fit[0] + u * fit[2]) * 2 - 1) * a, 1 - 2 * (fit[1] + v * fit[3])]; } else this.cent = null;
  }
  nearAt(x, y) { // x en [-a, a], y en [-1, 1]
    const n = this.near; if (!n) return 0; const f = this.fit, a = this.aspect;
    const u = ((x / a + 1) / 2 - f[0]) / f[2], v = ((1 - y) / 2 - f[1]) / f[3];
    if (u < 0 || v < 0 || u > 1 || v > 1) return 0;
    const edgeK = Math.min(1, u * 8, v * 8, (1 - u) * 8, (1 - v) * 8);
    const gx = u * 31, gy = v * 31, x0 = gx | 0, y0 = gy | 0, x1 = Math.min(31, x0 + 1), y1 = Math.min(31, y0 + 1), fx = gx - x0, fy = gy - y0;
    const A = n[y0 * 32 + x0], B = n[y0 * 32 + x1], C = n[y1 * 32 + x0], D = n[y1 * 32 + x1];
    return (A + (B - A) * fx + (C - A) * fy + (A - B - C + D) * fx * fy) * edgeK;
  }

  draw(P, W, H, t, outT) {
    const gl = this.gl; const dt = Math.min(0.1, Math.max(0, t - (this.lt || t))); this.lt = t; this.t = t;
    const mode = P.vmode || 'field', seed = Math.round(P.vSeed || 1);
    const key = mode + ':' + seed; if (key !== this.seedKey) { this.seedKey = key; this.noise = new Noise(seed); this.restart(); this.veins = null; }
    const kick = (P.lv && P.lv[3]) || 0, edge = kick > 0.5 && this.kick <= 0.5; this.kick = kick;
    if (edge && P.vAutoPulse) this.pulse();
    // crecimiento: de 0 a 1 en «vGrow» segundos, pausa y vuelve a empezar
    const per = Math.max(1, P.vGrow || 12);
    if (this.grow < 1) this.grow = Math.min(1, this.grow + dt * (P.vSpeed || 1) / per); else if ((this.hold += dt) > (mode === 'veins' ? 24 : 4)) { this.grow = 0; this.hold = 0; }
    this.updateNear(W, H);
    this.ensureMS(W, H);
    const bg = hexc(P.vBg || '#050507');
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms.fb); gl.viewport(0, 0, W, H);
    gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    this.vb.n = 0; this.pb.n = 0; (this.lu ||= new Luces(gl)).limpia(); (this.pu ||= new Pulso()).paso(t, P.lv, (P.vSpeed || 1) * (P.vLuzV ?? 1), 1); this.sc = Math.min(W, H) / 1080; this.Wd = W; this.Hd = H;
    const a = W / H; this.aspect = a;
    if (mode === 'field') this.field(P, t, a);
    else if (mode === 'flow') this.flow(P, t, a);
    else if (mode === 'spaced') this.spaced(P, t, a);
    else if (mode === 'ribbons') this.ribbons(P, t, a);
    else if (mode === 'cells') this.cells(P, t, W, H);
    else if (mode === 'erode') this.erode(P, t, W, H);
    else if (mode === 'veins') this.veinsDraw(P, t, W, H);
    this.flush(gl.LINES, this.vb, 1, 0); this.flush(gl.POINTS, this.pb, Math.max(1, (P.vDotSize || 1.6) * H / 1000), 1);
    this.lu.pinta(W, H, 1, 1);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, outT.fb);
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
  }
  flush(prim, vb, ps, round) {
    if (!vb.n) return; const gl = this.gl;
    gl.useProgram(this.pLine.p); gl.uniform1f(this.pLine.u.ps, ps); gl.uniform1f(this.pLine.u.rnd, round);
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, vb.d.subarray(0, vb.n * 6), gl.DYNAMIC_DRAW);
    gl.drawArrays(prim, 0, vb.n); gl.bindVertexArray(null);
  }
  seg(x0, y0, x1, y1, c, al) { const a = this.aspect; this.vb.push(x0 / a, y0, c[0], c[1], c[2], al); this.vb.push(x1 / a, y1, c[0], c[1], c[2], al); }
  // camino: se van apuntando los puntos de una línea y al acabar se reparten por ella sus cuentas de luz
  cam0() { this.cp ||= new Float32Array(4096); this.cn = 0; }
  camP(x, y) { if (this.cn < 2046) { this.cp[this.cn * 2] = x; this.cp[this.cn * 2 + 1] = y; this.cn++; } }
  // id: identidad de la línea; dens: cuentas por unidad de longitud (la pantalla mide 2 de alto); tam: radio en píxeles a 1080
  camFin(id, col, P, { dens = 1.1, tam = 3, vel = 0.32, luz = 1, inv = false } = {}) { const k = P.vLuz ?? 1, n = this.cn, p = this.cp; if (k <= 0 || n < 3) return; let L = 0; const q = this.cl ||= new Float32Array(2048); q[0] = 0; for (let i = 1; i < n; i++) { L += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]); q[i] = L; } if (L < 0.05) return;
    const N = Math.floor(L * dens * Math.min(1.6, k) + azar(id * 3.1)), hi = (P.lv && P.lv[2]) || 0; let i = 1; cuentas(id, this.pu.ph * vel, L, N, (s0, z, b, v) => { const s = inv ? L - s0 : s0; i = 1; let lo = 1, h = n - 1; while (lo < h) { const m = lo + h >> 1; if (q[m] < s) lo = m + 1; else h = m; } i = lo; const f = (s - q[i - 1]) / Math.max(1e-6, q[i] - q[i - 1]), x0 = p[i * 2 - 2], y0 = p[i * 2 - 1], x1 = p[i * 2], y1 = p[i * 2 + 1], g = inv ? -1 : 1;
      const X = ((x0 + (x1 - x0) * f) / this.aspect * 0.5 + 0.5) * this.Wd, Y = ((y0 + (y1 - y0) * f) * 0.5 + 0.5) * this.Hd, w = this.pu.ola(s / L); this.lu.pon(X, Y, tam * z * this.sc * (1 + 0.35 * w), col, luz * b * Math.min(1.3, k) * (P.vBright ?? 1) * (1 + 1.2 * w + hi * 0.5), (x1 - x0) * g, (y1 - y0) * g, tam * z * this.sc * (4 + 7 * v)); }); }
  dot(x, y, c, al) { this.pb.push(x / this.aspect, y, c[0], c[1], c[2], al); }
  colorOf(P, i) { const m = hexc(P.palette[3]), v = VPALC[i % VPALC.length], k = P.vColor ?? 1; return [m[0] + (v[0] - m[0]) * k, m[1] + (v[1] - m[1]) * k, m[2] + (v[2] - m[2]) * k]; }

  // ---------- campo eléctrico entre cargas que se mueven ----------
  field(P, t, a) {
    const r = rng(Math.round(P.vSeed || 1)), nC = Math.max(2, Math.round(P.vNodes || 8)), sp = (P.vSpeed || 1) * 0.12;
    const C = []; for (let i = 0; i < nC; i++) { const bx = (r() * 2 - 1) * a * 0.8, by = (r() * 2 - 1) * 0.82, f1 = 0.5 + r(), f2 = 0.5 + r(), ph = r() * 6.28;
      C.push({ x: bx + Math.sin(t * sp * f1 + ph) * 0.06 * (P.vAmp ?? 1), y: by + Math.cos(t * sp * f2 + ph * 1.3) * 0.05 * (P.vAmp ?? 1), q: (i % 2 ? -1 : 1) * (0.7 + 0.6 * r()) }); }
    // la persona arrastra la primera carga
    if (this.cent && (P.vCam || 0) > 0) { const k = Math.min(1, P.vCam); C[0].x += (this.cent[0] - C[0].x) * k; C[0].y += (this.cent[1] - C[0].y) * k; C[0].q *= 1 + 0.8 * ((P.lv && P.lv[0]) || 0); }
    if (this.pulseT > t - 0.35) C[1].q *= -1; // golpe: una carga cambia de signo un instante
    const L = Math.max(4, Math.round(P.vCount || 16)), S = Math.max(20, Math.round(P.vSteps || 260)), ds = 0.011, arrows = (P.vArrows ?? 1) > 0.5;
    const br = P.vBright ?? 1;
    for (let ci = 0; ci < nC; ci++) {
      const c0 = C[ci], dir = c0.q > 0 ? 1 : -1, nl = c0.q > 0 ? L : Math.round(L * 0.5);
      for (let k = 0; k < nl; k++) {
        const ang = (k / nl) * Math.PI * 2 + ci * 0.37; let x = c0.x + Math.cos(ang) * 0.025, y = c0.y + Math.sin(ang) * 0.025;
        const col = this.colorOf(P, k + ci * 3), tono = 0.42 + 0.3 * azar(k * 3.3 + ci * 7.1); this.cam0(); this.camP(x, y);
        for (let s = 0; s < S; s++) {
          let ex = 0, ey = 0, stop = false;
          for (const c of C) { const dx = x - c.x, dy = y - c.y, d2 = dx * dx + dy * dy; if (d2 < 0.0004 && c !== c0) { stop = true; break; } const f = c.q / (d2 + 1e-4); ex += dx * f; ey += dy * f; }
          if (stop) break;
          const m = Math.hypot(ex, ey) || 1; const nx = x + dir * ex / m * ds, ny = y + dir * ey / m * ds;
          this.seg(x, y, nx, ny, col, ((P.vLuz ?? 1) > 0 ? tono : 0.85) * br); this.camP(nx, ny);
          if (arrows && s % 55 === 30) { const ux = dir * ex / m, uy = dir * ey / m, hx = nx - ux * 0.018, hy = ny - uy * 0.018;
            this.seg(nx, ny, hx - uy * 0.009, hy + ux * 0.009, col, br); this.seg(nx, ny, hx + uy * 0.009, hy - ux * 0.009, col, br); }
          x = nx; y = ny; if (Math.abs(x) > a + 0.05 || Math.abs(y) > 1.05) break;
        }
        this.camFin(ci * 97 + k, col, P, { dens: 1.5, tam: 3.2, inv: dir < 0 });
      }
    }
    const red = hexc('#ff3b3b'); for (const c of C) { for (let k = 0; k < 10; k++) { const a0 = k / 10 * 6.283, a1 = (k + 1) / 10 * 6.283; this.seg(c.x + Math.cos(a0) * 0.009, c.y + Math.sin(a0) * 0.009, c.x + Math.cos(a1) * 0.009, c.y + Math.sin(a1) * 0.009, red, br); } this.dot(c.x, c.y, red, br); }
  }

  // ---------- líneas de flujo que se vuelven turbulentas al cruzar una costura (o tu silueta) ----------
  flow(P, t, a) {
    const nz = this.noise, N = Math.max(10, Math.round(P.vCount || 170)), S = Math.max(20, Math.round(P.vSteps || 230)), ds = 0.012;
    const ang = -2.1, fx = Math.cos(ang), fy = Math.sin(ang);            // corriente principal (de arriba a la derecha hacia abajo a la izquierda)
    const sa = -0.55, sx = Math.cos(sa), sy = Math.sin(sa);              // costura diagonal
    const amp = (P.vAmp ?? 1) * (1 + 0.8 * ((P.lv && P.lv[0]) || 0)), sc = (P.vScale || 1) * 6, tt = t * 0.045 * (P.vSpeed || 1), cam = P.vCam || 0;
    const base = hexc(P.palette[2]), hi = hexc(P.palette[3]), br = P.vBright ?? 1;
    for (let i = 0; i < N; i++) {
      const s0 = (i / (N - 1) - 0.5) * 2 * (a + 1.2);
      let x = -fy * s0 + fx * 1.7, y = fx * s0 + fy * 1.7;   // arranque aguas arriba, fuera de la pantalla
      let turb = 0, calor = 0; this.cam0();
      for (let s = 0; s < S; s++) {
        const d = Math.abs(-sy * x + sx * y + 0.05 * Math.sin(x * 2 + 1.3)), along = sx * x + sy * y;
        let w = Math.exp(-d * d / 0.02) * (Math.abs(along + 0.05) > 0.07 ? 1 : 0.15);
        if (cam > 0 && this.near) { const nn = this.nearAt(x, y), e = 0.06, gx = this.nearAt(x + e, y) - this.nearAt(x - e, y), gy = this.nearAt(x, y + e) - this.nearAt(x, y - e);
          w = Math.max(w * (1 - cam * 0.5), cam * Math.min(1, Math.hypot(gx, gy) * 3) * (0.5 + nn * 0.5)); } // turbulencia solo en los bordes de la persona
        const e2 = 0.02, n0 = nz.n3(x * sc, y * sc, tt), cx = (nz.n3(x * sc, (y + e2) * sc, tt) - n0) / e2, cy = -(nz.n3((x + e2) * sc, y * sc, tt) - n0) / e2;
        let vx = -fx + cx * 0.25 * amp * w, vy = -fy + cy * 0.25 * amp * w;
        // la costura (o la persona) empuja las líneas hacia fuera
        vx += -sy * Math.sign(-sy * x + sx * y) * w * 0.6 * (1 - cam); vy += sx * Math.sign(-sy * x + sx * y) * w * 0.6 * (1 - cam);
        const m = Math.hypot(vx, vy) || 1; const nx = x + vx / m * ds, ny = y + vy / m * ds;
        turb = Math.max(turb * 0.985, w);
        const k = Math.min(1, turb * 1.3), col = [base[0] + (hi[0] - base[0]) * k, base[1] + (hi[1] - base[1]) * k, base[2] + (hi[2] - base[2]) * k];
        if (Math.abs(x) < a + 0.1 && Math.abs(y) < 1.1) this.seg(x, y, nx, ny, col, (0.35 + 0.65 * k) * br);
        if (Math.abs(x) < a + 0.1 && Math.abs(y) < 1.1) this.camP(nx, ny); calor = Math.max(calor, turb);
        x = nx; y = ny;
      }
      this.camFin(i, hi, P, { dens: calor > 0.3 ? 0.55 : 0.2, tam: calor > 0.3 ? 2.6 : 1.8, vel: 0.5, luz: calor > 0.3 ? 1 : 0.7 });
    }
  }

  // ---------- líneas horizontales espaciadas por ruido, que se amontonan en crestas ----------
  spaced(P, t, a) {
    const nz = this.noise, N = Math.max(8, Math.round(P.vCount || 46)), S = 220, mg = 0.06, amp = (P.vAmp ?? 1) * 0.22 * (1 + 0.6 * ((P.lv && P.lv[0]) || 0));
    const sc = (P.vScale || 1) * 1.6, tt = t * 0.025 * (P.vSpeed || 1), cam = P.vCam || 0, col = hexc(P.palette[3]), br = P.vBright ?? 1;
    const prev = new Float32Array(S + 1).fill(-2);
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), tono = 0.4 + 0.45 * azar(i * 5.7); let px = 0, py = 0; this.cam0();
      for (let s = 0; s <= S; s++) {
        const xs = s / S, x = (-1 + mg + xs * (2 - 2 * mg)) * a;
        let y = -1 + mg + u * (2 - 2 * mg) + amp * 1.4 * nz.fbm(xs * sc * 1.1, u * sc * 3.4, tt);
        if (cam > 0 && this.near) y += this.nearAt(x, y) * cam * 0.18;
        y = Math.max(y, prev[s] + 0.0035); y = Math.min(y, 1 - mg * 0.5); prev[s] = y;
        if (s) this.seg(px, py, x, y, col, ((P.vLuz ?? 1) > 0 ? tono : 0.8) * br); this.camP(x, y);
        px = x; py = y;
      }
      this.camFin(i, col, P, { dens: 1.0, tam: 2.8, vel: 0.22, inv: azar(i * 1.9) < 0.28 });
    }
  }

  // ---------- cintas senoidales verticales con un pulso que se abre desde el centro ----------
  ribbons(P, t, a) {
    if (!P.vAutoPulse && t - this.pulseT > 6.5) this.pulseT = t;           // sin bombo asignado: pulso cada 6,5 s
    const N = Math.max(6, Math.round(P.vCount || 40)), S = 180, col = hexc(P.palette[3]), br = P.vBright ?? 1;
    const age = (t - this.pulseT) * 0.35 * (P.vSpeed || 1), R = age * a, wB = 0.25 * a, fy = 1.25 * (P.vScale || 1);
    const amp = (P.vAmp ?? 1) * (1 + 0.5 * ((P.lv && P.lv[0]) || 0)), dots = P.vDots ?? 0.6, cam = P.vCam || 0;
    const sp = 2 * a / N;
    for (let i = 0; i < N; i++) {
      const x0 = -a + (i + 0.5) * sp, d = Math.abs(x0);
      let env = Math.exp(-Math.pow((d - R) / wB, 2)) * Math.max(0, 1 - age * 0.45) + 0.05;
      const ph = (i % 2) * Math.PI, A = sp * 1.6 * amp * env;
      let px = 0, py = 0; const dotted = dots > 0 && i % 3 === 1; this.cam0();
      for (let s = 0; s <= S; s++) {
        const y = -1 + 2 * s / S;
        let e2 = env; if (cam > 0 && this.near) e2 += this.nearAt(x0, y) * cam * 1.2;
        const x = x0 + sp * 1.6 * amp * e2 * Math.sin(Math.PI * fy * (y + 1) + ph) * (A ? 1 : 1) + 0.004 * Math.sin(y * 3 + t + i);
        if (s) this.seg(px, py, x, y, col, ((P.vLuz ?? 1) > 0 ? 0.28 + 0.3 * azar(i * 2.3) : 0.55) * br); this.camP(x, y);
        if (dotted && s % Math.max(1, Math.round(4 / dots)) === 0) { const xo = (x + x0) / 2; this.dot(xo + (x - x0) * 0.5, y, col, 0.9 * br); }
        px = x; py = y;
      }
      this.camFin(i, col, P, { dens: 1.2, tam: 3, vel: 0.28, inv: azar(i * 4.1) < 0.4 });
    }
  }

  // ---------- red celular (GPU) ----------
  cells(P, t, W, H) {
    const gl = this.gl, R = this.R, u = this.pCells.u; gl.useProgram(this.pCells.p); gl.bindVertexArray(this.emptyVao);
    R.bind(0, R.video, u.V); gl.uniform2f(u.res, W, H); gl.uniform4fv(u.fit, R.coverFit(W, H)); gl.uniform1f(u.mirror, P.mirror ? 1 : 0);
    gl.uniform1f(u.tt, t); gl.uniform1f(u.scale, 7 * (P.vScale || 1)); gl.uniform1f(u.growth, Math.min(1, 0.5 + this.grow * 0.6)); gl.uniform1f(u.cam, P.vCam ?? 1);
    gl.uniform1f(u.seed, (P.vSeed || 1) * 0.731); gl.uniform1f(u.bright, (P.vBright ?? 1) * (1 + 0.5 * ((P.lv && P.lv[2]) || 0))); gl.uniform1f(u.speed, P.vSpeed || 1); gl.uniform1f(u.ph, this.pu.ph); gl.uniform1f(u.luz, P.vLuz ?? 1);
    gl.uniform3fv(u.col, hexc(P.palette[3]));
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
  }
  mvp(P, t, W, H) {
    const rs = (P.vRot ?? 1) * 0.25; return mul(persp(40 * Math.PI / 180, W / H, 0.1, 20), mul(trans(0, 0, -2.4 / (P.zoom || 1)), mul(rotX(0.42 + 0.12 * Math.sin(t * rs * 0.7) + (P.gPit || 0) * Math.PI / 180), rotY(t * rs + 0.6 + (P.gYaw || 0) * Math.PI / 180))));
  }
  // ---------- cubo de rejilla erosionado (GPU) ----------
  erode(P, t, W, H) {
    const gl = this.gl, u = this.pErode.u, N = Math.max(12, Math.min(72, Math.round(P.vCount || 46)));
    gl.useProgram(this.pErode.p); gl.bindVertexArray(this.emptyVao);
    gl.uniform1i(u.N, N); gl.uniformMatrix4fv(u.mvp, false, this.mvp(P, t, W, H));
    gl.uniform1f(u.growth, Math.min(1, this.grow * 1.05 + 0.3 * ((P.lv && P.lv[0]) || 0) * (P.vAmp ?? 1))); gl.uniform1f(u.scale, 3.2 * (P.vScale || 1));
    gl.uniform1f(u.seed, (P.vSeed || 1) * 1.37); gl.uniform1f(u.psize, P.vDotSize || 1.6); gl.uniform1f(u.bright, P.vBright ?? 1); gl.uniform1f(u.viewH, H); gl.uniform1f(u.tt, t * (P.vSpeed || 1));
    gl.uniform3fv(u.col, hexc(P.palette[3]));
    gl.uniform1f(u.rnd, 1); gl.drawArrays(gl.POINTS, 0, N * N * N); gl.bindVertexArray(null);
  }
  // ---------- caja de puntos con venas que se ramifican ----------
  veinsDraw(P, t, W, H) {
    const gl = this.gl, m = this.mvp(P, t, W, H);
    const u = this.pBox.u; gl.useProgram(this.pBox.p); gl.bindVertexArray(this.emptyVao);
    gl.uniformMatrix4fv(u.mvp, false, m); gl.uniform1f(u.psize, (P.vDotSize || 1.6) * 0.8); gl.uniform1f(u.bright, (P.vBright ?? 1) * 0.5); gl.uniform1f(u.viewH, H); gl.uniform1f(u.tt, t);
    gl.uniform3fv(u.col, hexc(P.palette[3])); gl.uniform1f(u.rnd, 1);
    gl.drawArrays(gl.POINTS, 0, Math.round((P.vCount || 60) * 100)); gl.bindVertexArray(null);
    // venas: árbol aleatorio en 3D (se genera con la semilla y crece con el tiempo)
    if (!this.veins) {
      // ramas que serpentean despacio, se afinan hacia la punta y se bifurcan con ángulos de vena; nacen de un corazón descentrado
      const r = rng(Math.round(P.vSeed || 1) + 99), segs = [], roots = Math.max(2, Math.round(P.vNodes || 3)); this.nr = 0;
      const gira = (d, a) => { const w = [r() - 0.5, r() - 0.5, r() - 0.5], k = w[0] * d[0] + w[1] * d[1] + w[2] * d[2]; w[0] -= k * d[0]; w[1] -= k * d[1]; w[2] -= k * d[2]; const l = Math.hypot(...w) || 1, c = Math.cos(a), q = Math.sin(a) / l; return [d[0] * c + w[0] * q, d[1] * c + w[1] * q, d[2] * c + w[2] * q]; };
      const grow = (p, d, rad, order) => {
        const rama = ++this.nr, n = Math.round(14 + 26 * rad + 16 * r()); let giro = gira(d, 1.57), q = p;
        for (let k = 0; k < n; k++) {
          if (segs.length > tope) return; if (k % 7 === 6) giro = gira(d, 1.57); const c = 0.05 + 0.09 * (1 - rad), L = 0.012 + 0.012 * rad; let e = d.map((v, i) => v + giro[i] * c); for (let i = 0; i < 3; i++) if (Math.abs(q[i]) > 0.4) e[i] -= Math.sign(q[i]) * 0.2; const m2 = Math.hypot(...e); d = e.map(v => v / m2);
          const o = q; q = q.map((v, i) => Math.max(-0.49, Math.min(0.49, v + d[i] * L))); rad *= 0.994; segs.push([o[0], o[1], o[2], q[0], q[1], q[2], order + k, rama, rad]);
          if (k > 4 && k < n - 3 && r() < 0.07 && rad > 0.07) grow(q, gira(d, 0.6 + 0.5 * r()), rad * (0.35 + 0.3 * r()), order + k + 1);
        }
        if (rad > 0.055) { const f = 0.62 + 0.25 * r(); grow(q, gira(d, 0.2 + 0.25 * r()), rad * f, order + n); grow(q, gira(d, 0.4 + 0.45 * r()), rad * (1.18 - f) * 1.1, order + n); }
      };
      let tope = 0; const c0 = [0, 0, 0].map(() => (r() - 0.5) * 0.25); for (let i = 0; i < roots; i++) { tope = Math.round(4200 * (i + 1) / roots); const y = 1 - 2 * (i + 0.5) / roots, f = i * 2.4 + r(), q = Math.sqrt(1 - y * y); grow(c0, [Math.cos(f) * q, y, Math.sin(f) * q], 0.6 + 0.4 * r(), 0); }
      const mo = Math.max(...segs.map(s => s[6])); segs.forEach(s => s[6] /= mo || 1); this.veins = segs;
    }
    const col = hexc(P.palette[2]), br = (P.vBright ?? 1) * (1 + 0.6 * ((P.lv && P.lv[1]) || 0)), g = Math.min(1, this.grow * 0.85 + 0.25), claro = hexc(P.palette[3]); let rama = 0, rd = 1;
    for (const s of this.veins) { if (s[6] > g) continue; const a1 = proj(m, s[0], s[1], s[2]), b1 = proj(m, s[3], s[4], s[5]);
      // el tronco, más grueso que las puntas
      { const gr = Math.round(5.5 * s[8] * s[8] * (2.2 / a1[2]) * Math.max(0.7, this.Hd / 1000)), ux = (b1[0] - a1[0]) * this.Wd, uy = (b1[1] - a1[1]) * this.Hd, ul = Math.hypot(ux, uy) || 1; for (let j = 1; j <= gr; j++) for (const g2 of [-1, 1]) { const ox = -uy / ul * j * g2 * 1.4 / this.Wd, oy = ux / ul * j * g2 * 1.4 / this.Hd, k = 0.42 * br * (1 - j / (gr + 1)); this.vb.push(a1[0] + ox, a1[1] + oy, col[0], col[1], col[2], k); this.vb.push(b1[0] + ox, b1[1] + oy, col[0], col[1], col[2], k); } }
      const lz = (0.16 + 0.5 * Math.sqrt(s[8])) * br; this.vb.push(a1[0], a1[1], col[0], col[1], col[2], lz); this.vb.push(b1[0], b1[1], col[0], col[1], col[2], lz); if (s[7] !== rama) { if (rama) this.camFin(rama, claro, P, { dens: 2.4, tam: 0.9 + 2.1 * rd, vel: 0.2 }); rama = s[7]; rd = s[8]; this.cam0(); this.camP(a1[0] * this.aspect, a1[1]); } this.camP(b1[0] * this.aspect, b1[1]); }
    if (rama) this.camFin(rama, claro, P, { dens: 2.4, tam: 0.9 + 2.1 * rd, vel: 0.2 });
  }
}
