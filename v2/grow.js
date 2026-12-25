// CRECIMIENTO: organismos 3D (raíces, coral, neuronas, micelio, espiral) que crecen con la música.
// Cada punta es un agente que avanza, se curva con un campo de ruido, siente la gravedad (tropismo) y se ramifica;
// deja tras de sí segmentos que se dibujan como trazos luminosos con grosor, aparecen creciendo y se desvanecen.
// Graves → troncos nuevos, medios → ramificación, agudos → raicillas finas, bombo → brote, volumen → velocidad.
// Opcional: crecer sobre el relieve de la imagen (cámara, vídeo, foto) o calcar sus contornos.
import { compile, FULLSCREEN_VS } from './depth.js';
import { Lee } from './lee.js';
import { Pulso, VIAJA } from './luces.js';

const VS_SEG = `#version 300 es
precision highp float;
layout(location=0) in vec2 corner;                    // x: 0 inicio / 1 final, y: -1 / +1 lado
layout(location=1) in vec4 i0;                        // p0.xyz, r0
layout(location=2) in vec4 i1;                        // p1.xyz, r1
layout(location=3) in vec4 i2;                        // nacimiento, generación, color 0..1, semilla
uniform mat4 VP; uniform vec2 res; uniform float t, growT, decay, fog, camD, foldA, thick, minPx;
out float vSide; out float vA; out float vC; out float vGen; out float vL; uniform float ph, luz;
` + VIAJA + `vec3 rotY(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
void main(){
  float age = t - i2.x, k = clamp(age / growT, 0.0, 1.0);
  vec3 p0 = rotY(i0.xyz, foldA), p1 = rotY(mix(i0.xyz, i1.xyz, k), foldA);
  vec4 c0 = VP * vec4(p0, 1.0), c1 = VP * vec4(p1, 1.0);
  vec2 s0 = c0.xy / c0.w, s1 = c1.xy / c1.w;
  vec2 d = (s1 - s0) * res; float L = length(d); vec2 n = L > 1e-4 ? vec2(-d.y, d.x) / L : vec2(0.0, 1.0);
  vec4 c = corner.x < 0.5 ? c0 : c1; float r = corner.x < 0.5 ? i0.w : i1.w;
  float px = r * thick * res.y * 0.9 / c.w;            // radio en píxeles (perspectiva)
  float w = max(px, minPx);
  c.xy += n * corner.y * w / res * 2.0 * c.w;
  gl_Position = c;
  vSide = corner.y; vGen = i2.y; vC = i2.z;
  // savia: cuentas de luz que recorren la rama en el orden en que creció; cada rama tiene las suyas
  vL = luz <= 0.0 ? 0.0 : luz * viaja(floor(i2.w * 53.0) + i2.y * 7.0, fract(i2.x * 0.16 + i2.w), ph * 0.22, 3.0, 0.011);
  float fade = exp(-age * decay) * smoothstep(0.0, 0.05, age + 0.05);
  vA = fade * exp(-max(0.0, c.w - camD * 0.6) * fog) * clamp(px / minPx, 0.15, 1.0) * clamp(0.35 + px * 0.25, 0.35, 1.0) * (age < 0.0 ? 0.0 : 1.0);
}`;
const FS_SEG = `#version 300 es
precision highp float;
in float vSide; in float vA; in float vC; in float vGen; in float vL; uniform float luz;
uniform vec3 pal[4]; uniform float glow, bright;
out vec4 o;
void main(){
  float x = abs(vSide); float core = exp(-x * x * 5.0), halo = exp(-x * x * 1.4) * glow;
  vec3 col = vC < 0.33 ? mix(pal[0], pal[1], vC * 3.0) : vC < 0.66 ? mix(pal[1], pal[2], (vC - 0.33) * 3.0) : mix(pal[2], pal[3], (vC - 0.66) * 3.0);
  float a = (core + halo * 0.35) * vA * bright * (luz > 0.0 ? 0.6 : 1.0), s = vL * vA * (core * 2.2 + halo * 0.9);
  o = vec4(col * a + mix(col, vec3(1.0), 0.5) * s, a + s);
}`;
const FS_BG = `#version 300 es
precision highp float;
uniform vec3 bg; uniform vec2 res;
out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / res; float v = 1.0 - 0.35 * length(uv - 0.5); o = vec4(bg * v, 1.0); }`;
const FS_SMALL = `#version 300 es
precision highp float;
uniform sampler2D V, G; uniform vec2 res; uniform float mirror;
out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / res; vec2 q = vec2(mirror > 0.5 ? 1.0 - uv.x : uv.x, 1.0 - uv.y);
  vec3 c = texture(V, q).rgb; o = vec4(c, texture(G, vec2(uv.x, 1.0 - uv.y)).r); }`;

function hexc(h) { const n = parseInt((h || '#000000').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
// paletas: fondo + 4 tonos (troncos → puntas)
export const GR_PALS = {
  'Hueso': ['#050506', '#f6f1e6', '#e6dcc8', '#c9bda6', '#8f8676'],
  'Bioluz': ['#01060a', '#e8fffb', '#7ff5e6', '#22b8d8', '#1b4dff'],
  'Coral': ['#070304', '#fff1e8', '#ffb59a', '#ff6a7a', '#c0287f'],
  'Neón': ['#030008', '#ffffff', '#ff4fd8', '#7a5cff', '#00f0ff'],
  'Oro': ['#060402', '#fff6d8', '#ffd27a', '#e0952a', '#8a4a12'],
  'Musgo': ['#020503', '#f0ffe4', '#b6f07a', '#4fbf5a', '#1d6b4a'],
  'Sangre': ['#060102', '#ffe8e0', '#ff8a7a', '#d8203a', '#6a0a1a'],
};
// patrones: cómo nace, hacia dónde tira y cómo se ramifica cada organismo
export const GR_PATTERNS = [
  { name: 'Raíces', seed: 'top', dir: [0, -1, 0], grav: [0, -1, 0], g: 0.8, wander: 0.45, branch: 5, angle: 34, taper: 0.985, len: 1.8, r0: 0.016, swirl: 0 },
  { name: 'Coral', seed: 'bottom', dir: [0, 1, 0], grav: [0, 1, 0], g: 0.6, wander: 0.3, branch: 4, angle: 30, taper: 0.99, len: 1.2, r0: 0.024, swirl: 0 },
  { name: 'Neuronas', seed: 'soma', dir: null, grav: [0, 0, 0], g: 0, wander: 0.7, branch: 4, angle: 42, taper: 0.984, len: 0.9, r0: 0.012, swirl: 0 },
  { name: 'Micelio', seed: 'any', dir: 'flat', grav: [0, 0, 0], g: 0, flat: 1.2, wander: 1.1, branch: 6, angle: 55, taper: 0.99, len: 0.9, r0: 0.007, swirl: 0 },
  { name: 'Espiral', seed: 'center', dir: [0, 1, 0], grav: [0, 1, 0], g: 0.2, wander: 0.6, branch: 3, angle: 30, taper: 0.991, len: 2.0, r0: 0.014, swirl: 1.6 },
];

const CAP = 260000, STRIDE = 12;
function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
function randDir() { const u = Math.random() * 2 - 1, a = Math.random() * 6.2832, s = Math.sqrt(1 - u * u); return [s * Math.cos(a), u, s * Math.sin(a)]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function rotAround(v, axis, ang) { const c = Math.cos(ang), s = Math.sin(ang), k = axis, d = v[0] * k[0] + v[1] * k[1] + v[2] * k[2], x = cross(k, v);
  return [v[0] * c + x[0] * s + k[0] * d * (1 - c), v[1] * c + x[1] * s + k[1] * d * (1 - c), v[2] * c + x[2] * s + k[2] * d * (1 - c)]; }
// campo de ruido barato y suave (suma de senos desfasados) para curvar las puntas
function field(p, t, f) { const x = p[0] * f, y = p[1] * f, z = p[2] * f;
  return [Math.sin(y * 1.7 + t * 0.3) + Math.sin(z * 2.3 + x * 0.7 + 1.3), Math.sin(z * 1.9 - t * 0.25) + Math.sin(x * 2.1 + y * 0.6 + 4.1), Math.sin(x * 1.5 + t * 0.2) + Math.sin(y * 2.5 - z * 0.8 + 2.7)]; }

export class Growth {
  constructor(gl, R) {
    this.gl = gl; this.R = R;
    this.pS = compile(gl, VS_SEG, FS_SEG); this.pB = compile(gl, FULLSCREEN_VS, FS_BG); this.pSm = compile(gl, FULLSCREEN_VS, FS_SMALL);
    this.tips = []; this.n = 0; this.head = 0; this.staged = []; this.lt = 0; this.kick = 0; this.T = 0;
    this.warm = 6; this.lastKey = '';
    this.cam = { yaw: 0, pitch: 0.25, dist: 2.6, tx: 0, ty: 0, tz: 0, cut: 0, fx: 0, fy: 0, fz: 3, fyaw: 0 };
    this.center = [0, 0, 0]; this.radius = 0.8; this.img = null; this.imgN = 0; this.vao = gl.createVertexArray();
    // geometría: un quad por segmento, instanciado
    this.qv = gl.createVertexArray(); gl.bindVertexArray(this.qv);
    const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 0, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); gl.bufferData(gl.ARRAY_BUFFER, CAP * STRIDE * 4, gl.DYNAMIC_DRAW);
    for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(1 + k); gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, STRIDE * 4, k * 16); gl.vertexAttribDivisor(1 + k, 1); }
    gl.bindVertexArray(null);
  }
  clear() { this.tips = []; this.n = 0; this.head = 0; this.staged = []; this.T = 0; }
  burst(k) { this.burstReq = (this.burstReq || 0) + (k || 1); }
  pat(P) { return GR_PATTERNS[Math.max(0, Math.min(4, Math.round(P.grPat || 0)))]; }
  // muestra de la imagen (para crecer sobre el relieve o calcar los contornos)
  sampleImage(P) {
    const gl = this.gl, R = this.R, w = 64, h = Math.max(16, Math.round(64 * (R.vh || 1) / (R.vw || 1)));
    if (!this.sm || this.sm.w !== w || this.sm.h !== h) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      this.sm = { t, fb, w, h, buf: new Uint8Array(w * h * 4) }; }
    const u = this.pSm.u; gl.useProgram(this.pSm.p); R.bind(0, R.video, u.V); R.bind(1, R.grid ? R.grid.t : R.video, u.G); gl.uniform2f(u.res, w, h); gl.uniform1f(u.mirror, P.mirror ? 1 : 0);
    gl.bindVertexArray(this.vao); R.quad(this.pSm, this.sm, w, h);
    if (!(this.lee ||= new Lee(gl)).pasa(this.sm.fb, w, h, this.sm.buf)) return;   // aún no ha llegado: sigue con la de antes
    const L = new Float32Array(w * h), E = new Float32Array(w * h), b = this.sm.buf;
    for (let i = 0; i < w * h; i++) L[i] = (b[i * 4] * 0.299 + b[i * 4 + 1] * 0.587 + b[i * 4 + 2] * 0.114) / 255;
    let es = 0; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, gx = L[i + 1] - L[i - 1], gy = L[i + w] - L[i - w]; E[i] = Math.hypot(gx, gy); es += E[i]; }
    // tabla acumulada para elegir puntos con probabilidad proporcional al detalle
    const cdf = new Float32Array(w * h); let acc = 0; for (let i = 0; i < w * h; i++) { acc += E[i] + 1e-4; cdf[i] = acc; }
    this.img = { w, h, L, E, cdf, sum: acc, asp: (R.vw || 1) / (R.vh || 1) };
  }
  imgAt(x, y) { const I = this.img; if (!I) return [0, 0, 0]; const u = (x / I.asp + 0.5) * (I.w - 1), v = (0.5 - y) * (I.h - 1);
    const xi = Math.max(1, Math.min(I.w - 2, u | 0)), yi = Math.max(1, Math.min(I.h - 2, v | 0)), i = yi * I.w + xi;
    return [I.L[i], (I.L[i + 1] - I.L[i - 1]) * 0.5, -(I.L[i + I.w] - I.L[i - I.w]) * 0.5]; }
  imgPick(spread) { const I = this.img; let i;
    if (Math.random() < spread) i = (Math.random() * I.w * I.h) | 0;
    else { const r = Math.random() * I.sum; let lo = 0, hi = I.cdf.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (I.cdf[m] < r) lo = m + 1; else hi = m; } i = lo; }
    const x = ((i % I.w) + Math.random()) / I.w, y = (((i / I.w) | 0) + Math.random()) / I.h; return [(x - 0.5) * I.asp, 0.5 - y]; }
  seed(P, energy, thin) {
    const pat = this.pat(P), mode = P.grSrc || 'music', spread = P.grSpread ?? 0.7, sz = P.grSize ?? 22, relief = P.grRelief ?? 0.35;
    let p, d;
    if (mode !== 'music' && this.img) { let [x, y] = this.imgPick(spread), L = this.imgAt(x, y)[0];
      for (let k = 0; k < 6 && mode === 'relief' && L < 0.2; k++) { [x, y] = this.imgPick(spread); L = this.imgAt(x, y)[0]; } p = [x * 1.6, y * 1.6, mode === 'details' ? 0 : L * relief * 1.6];
      d = mode === 'trace' ? norm([Math.random() - 0.5, Math.random() - 0.5, 0]) : mode === 'details' ? randDir() : norm([...randDir().slice(0, 2), 0.4]); }
    else {
      const s = 0.25 + spread * 0.9;
      if (pat.seed === 'top') p = [(Math.random() - 0.5) * 2 * s, 0.75 + Math.random() * 0.1, (Math.random() - 0.5) * 2 * s];
      else if (pat.seed === 'bottom') p = [(Math.random() - 0.5) * 2 * s, -0.8, (Math.random() - 0.5) * 2 * s];
      else if (pat.seed === 'center') { const a = Math.random() * 6.2832; p = [Math.cos(a) * 0.15 * s, -0.8 + Math.random() * 0.2, Math.sin(a) * 0.15 * s]; }
      else { const r = randDir(), k = Math.cbrt(Math.random()) * s; p = [r[0] * k, r[1] * k * (pat.dir === 'flat' ? 0.4 : 1), r[2] * k]; }
      d = pat.dir === 'flat' ? norm([Math.random() - 0.5, (Math.random() - 0.5) * 0.15, Math.random() - 0.5]) : pat.dir ? norm([pat.dir[0] + (Math.random() - 0.5) * 0.6, pat.dir[1], pat.dir[2] + (Math.random() - 0.5) * 0.6]) : randDir();
    }
    const r = pat.r0 * (P.grThick ?? 1) * (thin ? 0.35 : 0.6 + energy * 0.9);
    const arms = pat.seed === 'soma' && !thin ? 5 + ((Math.random() * 3) | 0) : 1;
    for (let a = 0; a < arms; a++) {
      if (this.tips.length > sz * 30) break;
      this.tips.push({ p: p.slice(), d: arms > 1 ? randDir() : d, r, gen: thin ? 2 : 0, len: 0, max: pat.len * (0.5 + Math.random() * 0.8) * (sz / 22), acc: 0, col: thin ? 0.85 : 0, hue: Math.random() });
    }
  }
  emit(a, b, ra, rb, gen, col, seed) {
    this.staged.push(a[0], a[1], a[2], ra, b[0], b[1], b[2], rb, this.T, gen, col, seed);
  }
  step(P, dt, lv) {
    const pat = this.pat(P), resp = P.grResp ?? 0.5, loud = (lv[0] + lv[1] + lv[2]) / 3;
    const speed = (P.grSpeed ?? 1) * 0.5 * ((P.grIdle ?? 0.3) * 1.5 + 2.0 * resp * loud);
    const depth = Math.round(P.grDepth ?? 8), branchK = pat.branch * (P.grBranch ?? 1) * (1 + lv[1] * (P.grMid ?? 1) * 2 * resp);
    const ang = pat.angle * (P.grAngle ?? 1) * Math.PI / 180, wander = pat.wander * (P.grCurl ?? 1), g = pat.g * (P.grGrav ?? 1), segL = 0.012;
    const mode = P.grSrc || 'music', relief = (P.grRelief ?? 0.35) * 1.6, follow = P.grFollow ?? 1, maxTips = (P.grSize ?? 22) * 30;
    const out = [];
    for (const tp of this.tips) {
      let d = tp.d; const f = field(tp.p, this.T, 2.2 * (P.grScale ?? 1));
      d = [d[0] + f[0] * wander * dt * 1.4 + pat.grav[0] * g * dt, d[1] + f[1] * wander * dt * 1.4 + pat.grav[1] * g * dt, d[2] + f[2] * wander * dt * 1.4 + pat.grav[2] * g * dt];
      if (pat.flat) d[1] -= tp.p[1] * pat.flat * dt * 3;
      if (pat.swirl) { const tg = norm([-tp.p[2], 0, tp.p[0]]); d = [d[0] + tg[0] * pat.swirl * dt, d[1], d[2] + tg[2] * pat.swirl * dt]; d[0] -= tp.p[0] * dt * 0.8; d[2] -= tp.p[2] * dt * 0.8; }
      if ((mode === 'relief' || mode === 'trace') && this.img) {   // pegarse al relieve de la imagen; en «calcar», seguir los contornos
        const [L, gx, gy] = this.imgAt(tp.p[0] / 1.6, tp.p[1] / 1.6), zT = L * relief;
        if (mode === 'relief') tp.col = Math.max(0, Math.min(1, 1 - L));
        d[2] += (zT - tp.p[2]) * follow * dt * 8;
        if (mode === 'trace') { const tn = norm([-gy, gx, 0]); const s = Math.sign(tn[0] * d[0] + tn[1] * d[1]) || 1; d[0] += tn[0] * s * follow * dt * 6; d[1] += tn[1] * s * follow * dt * 6; }
        else { d[0] += gx * follow * dt * 14; d[1] += gy * follow * dt * 14; }
        if (mode === "relief" && L < 0.12 && Math.random() < dt * 25) tp.len = tp.max;   // fuera del sujeto, la raíz se seca
      }
      d = norm(d); tp.d = d;
      const st = speed * dt * (tp.gen === 0 ? 1 : 0.85);
      const np = [tp.p[0] + d[0] * st, tp.p[1] + d[1] * st, tp.p[2] + d[2] * st];
      tp.acc += st; tp.len += st;
      const rN = tp.r * Math.pow(pat.taper, st / segL * (P.grTaper ?? 1));
      if (tp.acc >= segL || !tp.last) { this.emit(tp.last || tp.p, np, tp.lr || tp.r, rN, tp.gen, Math.min(1, tp.col + tp.gen * 0.12), tp.hue); tp.last = np; tp.lr = rN; tp.acc = 0; }
      tp.p = np; tp.r = rN;
      if (tp.gen < depth && Math.random() < branchK * st && this.tips.length + out.length < maxTips) {
        const ax = norm(cross(d, randDir())), cd = rotAround(d, ax, ang * (0.6 + Math.random() * 0.8));
        out.push({ p: np.slice(), d: cd, r: tp.r * 0.72, gen: tp.gen + 1, len: 0, max: tp.max * 0.75, acc: 0, col: tp.col, hue: tp.hue, last: np, lr: tp.r * 0.72 });
      }
      if (tp.len < tp.max && tp.r > 0.0008 && Math.abs(tp.p[0]) < 3 && Math.abs(tp.p[1]) < 3 && Math.abs(tp.p[2]) < 3) out.push(tp);
    }
    this.tips = out;
  }
  upload() {
    const gl = this.gl, s = this.staged; if (!s.length) return;
    let n = s.length / STRIDE, data = new Float32Array(s); this.staged = [];
    if (n > CAP) { data = data.subarray((n - CAP) * STRIDE); n = CAP; }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.ib);
    const first = Math.min(n, CAP - this.head);
    gl.bufferSubData(gl.ARRAY_BUFFER, this.head * STRIDE * 4, data.subarray(0, first * STRIDE));
    if (n > first) gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(first * STRIDE));
    this.head = (this.head + n) % CAP; this.n = Math.min(CAP, this.n + n);
  }
  camera(P, dt, t, kickEdge) {
    const c = this.cam, mode = P.grCam || 'framed', zoom = P.grZoom ?? 1;
    // centro y tamaño de lo que está creciendo ahora (para encuadrar)
    if (this.tips.length) { let cx = 0, cy = 0, cz = 0, m = 0; for (const tp of this.tips) { cx += tp.p[0]; cy += tp.p[1]; cz += tp.p[2]; } const k = 1 / this.tips.length; cx *= k; cy *= k; cz *= k;
      for (const tp of this.tips) m = Math.max(m, Math.hypot(tp.p[0] - cx, tp.p[1] - cy, tp.p[2] - cz));
      const a = 1 - Math.exp(-dt * 1.2); this.center = this.center.map((v, i) => v + ([cx, cy, cz][i] - v) * a); this.radius += (Math.max(0.6, Math.min(1.6, m)) - this.radius) * a; }
    let eye, tgt; const gy = (P.gYaw || 0) * Math.PI / 180, gp = (P.gPit || 0) * Math.PI / 180;   // girar con el dedo
    if (mode === 'flight') {
      c.fyaw += dt * 0.12; const sp = dt * 0.25 * (P.grCamSpeed ?? 1);
      const fy = c.fyaw + gy; c.fx = Math.sin(fy) * 1.2; c.fz = Math.cos(fy) * 1.2; c.fy = 0.25 * Math.sin(t * 0.13);
      eye = [c.fx, c.fy, c.fz]; tgt = [Math.sin(fy + 0.9) * 0.8, Math.sin(gp) * 0.8, Math.cos(fy + 0.9) * 0.8]; c.yaw += sp;
    } else {
      const speed = mode === 'still' ? 0 : mode === 'orbit' ? 0.25 : mode === 'director' ? 0.06 : 0.1;
      c.yaw += dt * speed * (P.grCamSpeed ?? 1);
      if (mode === 'director' && (kickEdge || t - c.cut > 9) && t - c.cut > 2.5) { c.cut = t; c.yaw = Math.random() * 6.28; c.pitch = (Math.random() - 0.3) * 0.9; c.dist = 1.6 + Math.random() * 1.8; }
      const targetD = mode === 'framed' ? this.radius * 2.6 : mode === 'director' ? c.dist : 2.6;
      if (mode !== 'director') c.dist += (targetD - c.dist) * (1 - Math.exp(-dt * 0.8));
      const ctr = mode === 'framed' || mode === 'director' ? this.center : [0, 0, 0], D = c.dist / zoom * (1 - (this.punch || 0) * 0.12), yw = c.yaw + gy, pt = Math.max(-1.45, Math.min(1.45, (mode === 'still' ? 0.2 : c.pitch + 0.12 * Math.sin(t * 0.17)) + gp));
      eye = [ctr[0] + Math.sin(yw) * Math.cos(pt) * D, ctr[1] + Math.sin(pt) * D, ctr[2] + Math.cos(yw) * Math.cos(pt) * D]; tgt = ctr;
    }
    return [eye, tgt];
  }
  draw(P, W, H, t, outT) {
    const gl = this.gl, R = this.R, dt = Math.min(0.05, Math.max(0, t - (this.lt || t))); this.lt = t; this.T += dt;
    const lv = P.lv || [0, 0, 0, 0], kickEdge = lv[3] > 0.5 && this.kick <= 0.5; this.kick = lv[3];
    const resp = P.grResp ?? 0.5;
    // reacción inmediata y visible a la música (además del crecimiento): envolventes con ataque rápido y caída suave
    const env = (k, v, up, dn) => { const e = this[k] || 0; return (this[k] = e + (v - e) * Math.min(1, dt * (v > e ? up : dn))); };
    const eb = env('eb', lv[0], 30, 5) * (P.grBass ?? 1), em = env('em', lv[1], 20, 3) * (P.grMid ?? 1), eh = env('eh', lv[2], 40, 8) * (P.grHigh ?? 1);
    this.kv = Math.max(0, (this.kv || 0) - dt * 3.5); if (kickEdge) this.kv = P.grKick ?? 1; this.punch = this.kv;
    if ((P.grSrc || 'music') !== 'music' && (this.imgN++ % 10 === 0 || !this.img)) this.sampleImage(P);
    // al cambiar de patrón o de fuente: lienzo nuevo y unos segundos de crecimiento ya hechos (con un ritmo simulado)
    const key = (P.grPat || 0) + (P.grSrc || 'music'); if (key !== this.lastKey) { this.lastKey = key; this.clear(); this.warm = P.grWarm ?? 6; }
    if (this.warm > 0) { const sdt = 1 / 30; for (let i = 0; i < this.warm * 30; i++) { this.T += sdt; const k = i % 15 === 0, fl = [0.5, 0.45, 0.35, k ? 1 : 0];
        if (k && Math.random() < 0.5) this.seed(P, 0.6, false);
        this.step(P, sdt, fl); }
      this.warm = 0; }
    // brotes: bombo → organismo nuevo; graves sostenidos → troncos; agudos → raicillas en puntas existentes
    if (kickEdge && (P.grKick ?? 1) > 0) for (let i = 0; i < Math.round(1 + 1.5 * (P.grKick ?? 1)); i++) this.seed(P, lv[0], false);
    if (Math.random() < lv[0] * (P.grBass ?? 1) * resp * dt * 2) this.seed(P, lv[0], false);
    if (this.tips.length && Math.random() < lv[2] * (P.grHigh ?? 1) * resp * dt * 25) { const src = this.tips[(Math.random() * this.tips.length) | 0];
      this.tips.push({ p: src.p.slice(), d: randDir(), r: src.r * 0.4, gen: Math.max(src.gen + 1, 3), len: 0, max: 0.15 + Math.random() * 0.2, acc: 0, col: 0.9, hue: src.hue, last: src.p.slice(), lr: src.r * 0.4 }); }
    if (this.burstReq) { for (let i = 0; i < this.burstReq * 5; i++) this.seed(P, 0.8, false); this.burstReq = 0; }
    if (!this.tips.length || Math.random() < dt * (P.grIdle ?? 0.3) * 1.5) this.seed(P, 0.5, false);   // en silencio sigue brotando despacio
    this.step(P, dt, lv); this.upload();
    const [eye, tgt] = this.camera(P, dt, t, kickEdge);
    // matrices
    const f = norm([tgt[0] - eye[0], tgt[1] - eye[1], tgt[2] - eye[2]]), s = norm(cross(f, [0, 1, 0])), u = cross(s, f);
    const V = [s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -(s[0] * eye[0] + s[1] * eye[1] + s[2] * eye[2]), -(u[0] * eye[0] + u[1] * eye[1] + u[2] * eye[2]), f[0] * eye[0] + f[1] * eye[1] + f[2] * eye[2], 1];
    const fov = (P.grFov ?? 50) * Math.PI / 180, tt = 1 / Math.tan(fov / 2), asp = W / H, n = 0.02, fa = 30;
    const Pm = [tt / asp, 0, 0, 0, 0, tt, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0];
    const VP = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let a = 0; for (let k = 0; k < 4; k++) a += Pm[k * 4 + j] * V[i * 4 + k]; VP[i * 4 + j] = a; }
    const pal = (GR_PALS[P.grPal] || GR_PALS.Hueso).map(hexc);
    // fondo y trazos (suma de luz)
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    { const b = this.pB.u; gl.useProgram(this.pB.p); gl.uniform3fv(b.bg, pal[0]); gl.uniform2f(b.res, W, H); gl.bindVertexArray(this.vao); R.quad(this.pB, outT, W, H); }
    if (this.n) {
      const p = this.pS.u; gl.useProgram(this.pS.p);
      gl.uniformMatrix4fv(p.VP, false, VP); gl.uniform2f(p.res, W, H); gl.uniform1f(p.t, this.T); gl.uniform1f(p.growT, 0.12);
      gl.uniform1f(p.decay, (P.grDecay ?? 0.25) * 0.4); gl.uniform1f(p.fog, P.grFog ?? 0.35); gl.uniform1f(p.camD, Math.hypot(eye[0] - tgt[0], eye[1] - tgt[1], eye[2] - tgt[2]));
      gl.uniform1f(p.thick, (P.grWidth ?? 1) * (1 + em * 0.12 + this.kv * 0.08)); gl.uniform1f(p.minPx, Math.max(0.6, W / 1400)); (this.pu ||= new Pulso()).paso(t, lv, P.grLuzV ?? 1, 1); gl.uniform1f(p.ph, this.pu.ph); gl.uniform1f(p.luz, (P.grLuz ?? 1) * (1 + this.kv * 1.2 + eh * 0.5));
      gl.uniform3fv(p.pal, new Float32Array(pal.slice(1).flat())); gl.uniform1f(p.glow, (P.grGlow ?? 1) * (1 + eh * 0.25)); gl.uniform1f(p.bright, (P.grBright ?? 1) * 0.7 * (1 + eb * 0.2 + this.kv * 0.2) / Math.sqrt(Math.max(1, Math.round(P.grFolds || 1))));
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, outT ? outT.fb : null); gl.viewport(0, 0, W, H); gl.bindVertexArray(this.qv);
      const folds = Math.max(1, Math.round(P.grFolds || 1));
      for (let k = 0; k < folds; k++) { gl.uniform1f(p.foldA, k * 6.2832 / folds); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.n); }
      gl.disable(gl.BLEND); gl.bindVertexArray(this.vao);
    }
  }
}
