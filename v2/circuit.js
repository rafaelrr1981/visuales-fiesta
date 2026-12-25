// CIRCUITO: la imagen dibujada con trazos luminosos sobre una rejilla, como un circuito o un laberinto vivo
// (réplica de un reel: copa de árbol en cobre incandescente que hierve en cada fotograma).
// Vectorial: cada tramo es una cápsula con antialiasing analítico, nítida a cualquier resolución, y el fotograma
// se puede exportar a SVG.
// En la CPU, en cada fotograma: luz de la imagen en una rejilla → árbol de expansión al azar (Kruskal) que prefiere
// seguir los contornos → cada tramo se enciende con probabilidad proporcional a la luz (los troncos con más caudal
// aguantan en la penumbra) → raíces que salen de la luz hacia la oscuridad → curvas de nivel → textura fina y pads.
// En la GPU: los tramos se acumulan (máximo, con persistencia) en coma flotante; halo en dos escalas y núcleo blanco.
import { Luces, Pulso } from './luces.js';
import { compile, makeTarget, FULLSCREEN_VS } from './depth.js';

// paletas: [puntas, medio, troncos]
export const CR_PALS = {
  'Cobre': ['#ff4a10', '#ff6418', '#ff8a3c'],
  'Fósforo': ['#1cff5c', '#43ff86', '#b4ffcc'],
  'Hielo': ['#2a5cff', '#2fc6ff', '#d4f8ff'],
  'Neón': ['#ff2bd6', '#8a4dff', '#00e5ff'],
  'Oro': ['#ff7a00', '#ffb52e', '#ffe9a8'],
  'Sangre': ['#ff0a28', '#ff3c32', '#ffa898'],
  'Tiza': ['#b8c6ff', '#e8eeff', '#ffffff'],
  'Ácido': ['#a8ff00', '#00ffa0', '#00e0ff'],
};
export const CR_MODES = [['Paleta', 'por caudal: puntas → troncos'], ['Imagen', 'el color real de cada punto'], ['Dirección', 'horizontal, vertical y diagonal']];

const VS_SEG = `#version 300 es
precision highp float;
layout(location=0) in vec2 corner;                  // x: 0 inicio / 1 final, y: -1 / +1 lado
layout(location=1) in vec4 i0;                      // x0, y0, x1, y1 en píxeles (y hacia arriba)
layout(location=2) in vec4 i1;                      // color rgb, intensidad
layout(location=3) in vec4 i2;                      // medio grosor (px), tipo (0 tramo, 1 anillo, 2 disco), radio, 0
uniform vec2 res;
out vec2 vp; flat out vec4 vS; flat out vec4 vC; flat out vec3 vK;
void main(){
  vec2 a = i0.xy, b = i0.zw; float ext = i2.x + (i2.y > 0.5 ? i2.z : 0.0) + 1.5;
  vec2 d = b - a; float L = length(d); vec2 t = L > 1e-4 ? d / L : vec2(1.0, 0.0), n = vec2(-t.y, t.x);
  vec2 p = (corner.x < 0.5 ? a - t * ext : b + t * ext) + n * corner.y * ext;
  vp = p; vS = i0; vC = i1; vK = i2.xyz;
  gl_Position = vec4(p / res * 2.0 - 1.0, 0.0, 1.0);
}`;
const FS_SEG = `#version 300 es
precision highp float;
in vec2 vp; flat in vec4 vS; flat in vec4 vC; flat in vec3 vK;
out vec4 o;
void main(){
  vec2 pa = vp - vS.xy, ba = vS.zw - vS.xy;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0), d = length(pa - ba * h);
  if (vK.y > 1.5) d = max(0.0, d - vK.z); else if (vK.y > 0.5) d = abs(d - vK.z);
  float w = vK.x, a = clamp(w + 0.5 - d, 0.0, 1.0) * min(1.0, w * 2.0);
  if (a <= 0.003) discard;
  o = vec4(vC.rgb * vC.a * a, 1.0);
}`;
// luz de la imagen en la rejilla (encuadre «cover», como la cámara), con 9 muestras por celda
const FS_SMP = `#version 300 es
precision highp float;
uniform sampler2D V; uniform vec2 res; uniform vec4 fit; uniform float mirror;
out vec4 o;
vec3 at(vec2 uv){ vec2 q = (uv - fit.xy) / fit.zw; q.y = 1.0 - q.y; if (mirror > 0.5) q.x = 1.0 - q.x; return texture(V, clamp(q, 0.0, 1.0)).rgb; }
void main(){ vec2 uv = gl_FragCoord.xy / res, e = 0.33 / res; vec3 c = vec3(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) c += at(uv + vec2(float(i), float(j)) * e);
  o = vec4(c / 9.0, 1.0); }`;
const FS_ZERO = `#version 300 es
precision highp float;
out vec4 o; void main(){ o = vec4(0.0); }`;
const FS_BLUR = `#version 300 es
precision highp float;
uniform sampler2D S; uniform vec2 res, dir;
out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / res; vec3 c = texture(S, uv).rgb * 0.2270270270;
  c += (texture(S, uv + dir * 1.3846153846).rgb + texture(S, uv - dir * 1.3846153846).rgb) * 0.3162162162;
  c += (texture(S, uv + dir * 3.2307692308).rgb + texture(S, uv - dir * 3.2307692308).rgb) * 0.0702702703;
  o = vec4(c, 1.0); }`;
const FS_COMP = `#version 300 es
precision highp float;
uniform sampler2D A, G1, G2; uniform vec2 res; uniform float coreK, haloK, wideK, expo, white, fondo;
out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / res;
  vec3 a = texture(A, uv).rgb, g1 = texture(G1, uv).rgb, g2 = texture(G2, uv).rgb;
  float m = max(a.r, max(a.g, a.b));
  vec3 c = mix(a, vec3(m), white) * coreK + g1 * haloK + g2 * wideK;     // núcleo hacia el blanco, halo con su color
  o = vec4(1.0 - exp(-c * expo * fondo), 1.0); }`;

const DX = [1, 1, 0, -1, -1, -1, 0, 1], DY = [0, 1, 1, 1, 0, -1, -1, -1];   // 8 direcciones, filas hacia abajo
const STRIDE = 12, KB = 4096;
// casos de las curvas de nivel (cuadrados en marcha): pares de lados 0 arriba, 1 derecha, 2 abajo, 3 izquierda
const MS = [[], [3, 2], [2, 1], [3, 1], [0, 1], [0, 1, 3, 2], [0, 2], [0, 3], [0, 3], [0, 2], [0, 3, 2, 1], [0, 1], [3, 1], [2, 1], [3, 2], []];
function rngf(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hexc = h => { const n = parseInt((h || '#ffffff').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
// gira el tono (grados) alrededor del eje gris y ajusta la saturación
function hueSat(c, hue, sat) {
  const l = c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114; let r = l + (c[0] - l) * sat, g = l + (c[1] - l) * sat, b = l + (c[2] - l) * sat;
  if (hue) { const a = hue * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), k = (1 - cs) / 3, s3 = Math.sqrt(1 / 3) * sn;
    const m0 = cs + k, m1 = k - s3, m2 = k + s3; [r, g, b] = [r * m0 + g * m1 + b * m2, r * m2 + g * m0 + b * m1, r * m1 + g * m2 + b * m0]; }
  return [Math.max(0, r), Math.max(0, g), Math.max(0, b)];
}

export class Circuit {
  constructor(gl, R) {
    this.gl = gl; this.R = R;
    this.pSeg = compile(gl, VS_SEG, FS_SEG); this.pSmp = compile(gl, FULLSCREEN_VS, FS_SMP); this.pZero = compile(gl, FULLSCREEN_VS, FS_ZERO);
    this.pBlur = compile(gl, FULLSCREEN_VS, FS_BLUR); this.pComp = compile(gl, FULLSCREEN_VS, FS_COMP);
    this.vao = gl.createVertexArray();
    this.qv = gl.createVertexArray(); gl.bindVertexArray(this.qv);
    const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 0, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); gl.bufferData(gl.ARRAY_BUFFER, 4, gl.DYNAMIC_DRAW); this.gpuCap = 0;
    for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(1 + k); gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, STRIDE * 4, k * 16); gl.vertexAttribDivisor(1 + k, 1); }
    gl.bindVertexArray(null);
    this.inst = new Float32Array(STRIDE * 32768); this.n = 0;
    this.seed = 1; this.kick = 0; this.lt = 0; this.tick = 0; this.W = 1; this.H = 1;
  }
  // ---------- rejilla y aristas ----------
  ensureGrid(gw, gh) {
    if (this.gw === gw && this.gh === gh) return;
    this.gw = gw; this.gh = gh; const N = gw * gh; this.N = N;
    this.L = new Float32Array(N); this.Ls = new Float32Array(N).fill(-1); this.Lx = new Float32Array(N); this.V = new Float32Array(N); this.RGB = new Uint8Array(N * 3);
    this.U = new Float32Array(N); this.uf = new Int32Array(N); this.mask = new Uint8Array(N); this.par = new Int32Array(N);
    this.Q = new Int32Array(N); this.F = new Float32Array(N); this.kids = new Uint8Array(N); this.occ = new Uint8Array(N); this.Iu = new Float32Array(N); this.Cu = new Float32Array(N * 3);
    // aristas: derecha, abajo y las dos diagonales de cada cuadro (como mucho una encendida por cuadro: no se cruzan)
    const ea = [], eb = [], ed = [], ek = [];
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const i = y * gw + x;
      if (x < gw - 1) { ea.push(i); eb.push(i + 1); ed.push(0); ek.push(-1); }
      if (y < gh - 1) { ea.push(i); eb.push(i + gw); ed.push(2); ek.push(-1); }
      if (x < gw - 1 && y < gh - 1) { ea.push(i); eb.push(i + gw + 1); ed.push(1); ek.push(y * (gw - 1) + x); }
      if (x > 0 && y < gh - 1) { ea.push(i); eb.push(i + gw - 1); ed.push(3); ek.push(y * (gw - 1) + x - 1); }
    }
    this.M = ea.length; this.EA = Int32Array.from(ea); this.EB = Int32Array.from(eb); this.ED = Uint8Array.from(ed); this.EK = Int32Array.from(ek);
    this.ER = new Float32Array(this.M); this.key = new Uint16Array(this.M); this.ord = new Int32Array(this.M); this.cnt = new Uint32Array(KB + 1);
    const NB = (gw - 1) * (gh - 1); this.BR = new Float32Array(NB); this.BC = new Uint8Array(NB);
    this.reroll(1);
  }
  // vuelve a sortear una fracción f de la estructura (1 = laberinto nuevo)
  reroll(f) {
    if (!this.ER || f <= 0) return;
    const r = Math.random, ER = this.ER, U = this.U, BR = this.BR, BC = this.BC;
    if (f >= 0.999) {
      for (let e = 0; e < ER.length; e++) ER[e] = r();
      for (let i = 0; i < U.length; i++) U[i] = r();
      for (let b = 0; b < BR.length; b++) { BR[b] = r(); BC[b] = r() < 0.5 ? 1 : 3; }
      this.seed = (r() * 4294967295) >>> 0; return;
    }
    const lf = Math.log(1 - f), skip = () => 1 + Math.floor(Math.log(1 - r()) / lf);   // saltos geométricos: no recorre todo
    for (let e = skip() - 1; e < ER.length; e += skip()) ER[e] = r();
    for (let i = skip() - 1; i < U.length; i += skip()) U[i] = r();
    for (let b = skip() - 1; b < BR.length; b += skip()) { BR[b] = r(); BC[b] = r() < 0.5 ? 1 : 3; }
    if (r() < f) this.seed = (r() * 4294967295) >>> 0;
  }
  shuffle() { this.reroll(1); }
  sample(P, gw, gh, W, H) {
    const gl = this.gl, R = this.R;
    if (!this.sm || this.sm.w !== gw || this.sm.h !== gh) {
      if (this.sm) { gl.deleteTexture(this.sm.t); gl.deleteFramebuffer(this.sm.fb); gl.deleteBuffer(this.sm.pb); if (this.sm.s) gl.deleteSync(this.sm.s); }
      this.sm = makeTarget(gl, gw, gh, 'RGBA8', gl.NEAREST); this.sm.buf = new Uint8Array(gw * gh * 4); this.sm.pb = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.sm.pb); gl.bufferData(gl.PIXEL_PACK_BUFFER, gw * gh * 4, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    }
    // la imagen en pequeño se pide en un fotograma y se recoge en otro: leerla de golpe paraba la gráfica en cada uno. Solo la primera se espera
    const sm = this.sm; if (sm.s) { const q = gl.clientWaitSync(sm.s, 0, 0); if (q !== gl.TIMEOUT_EXPIRED) { gl.deleteSync(sm.s); sm.s = null; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, sm.pb); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, sm.buf); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); } }
    if (!sm.s) {
    const u = this.pSmp.u; gl.useProgram(this.pSmp.p); R.bind(0, R.video, u.V); gl.uniform2f(u.res, gw, gh);
    gl.uniform4fv(u.fit, R.coverFit(W, H)); gl.uniform1f(u.mirror, P.mirror ? 1 : 0);
    gl.bindVertexArray(this.vao); R.quad(this.pSmp, this.sm, gw, gh);
    if (!sm.ok) { sm.ok = true; gl.readPixels(0, 0, gw, gh, gl.RGBA, gl.UNSIGNED_BYTE, sm.buf); } else { gl.bindBuffer(gl.PIXEL_PACK_BUFFER, sm.pb); gl.readPixels(0, 0, gw, gh, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); sm.s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); } }
    const b = this.sm.buf, L = this.L, C = this.RGB;
    for (let row = 0; row < gh; row++) { const j = gh - 1 - row;
      for (let x = 0; x < gw; x++) { const s = (row * gw + x) * 4, i = j * gw + x;
        L[i] = (b[s] * 0.299 + b[s + 1] * 0.587 + b[s + 2] * 0.114) / 255; C[i * 3] = b[s]; C[i * 3 + 1] = b[s + 1]; C[i * 3 + 2] = b[s + 2]; } }
  }
  // un tramo (o un anillo) con el color fijado en this.cr/cg/cb
  push(x0, y0, x1, y1, I, w, kind, rad) {
    if ((this.n + 1) * STRIDE > this.inst.length) { const d = new Float32Array(this.inst.length * 2); d.set(this.inst); this.inst = d; }
    const d = this.inst, o = this.n++ * STRIDE;
    d[o] = x0; d[o + 1] = y0; d[o + 2] = x1; d[o + 3] = y1; d[o + 4] = this.cr; d[o + 5] = this.cg; d[o + 6] = this.cb; d[o + 7] = I;
    d[o + 8] = w; d[o + 9] = kind; d[o + 10] = rad; d[o + 11] = 0;
  }

  // ---------- la estructura del fotograma ----------
  build(P, W, H, lv) {
    const cells = Math.max(30, Math.min(320, Math.round(P.crCells ?? 150)));
    const cs = Math.max(W, H) / cells, gw = Math.max(6, Math.round(W / cs)), gh = Math.max(6, Math.round(H / cs));
    this.ensureGrid(gw, gh); this.sample(P, gw, gh, W, H);
    const N = this.N, L = this.L, Ls = this.Ls, Lx = this.Lx, V = this.V, U = this.U;
    const lo = P.crLo ?? 0.08, hi = Math.max(lo + 0.02, P.crHi ?? 0.6), inv = P.crInv ?? 0, gam = P.crGamma ?? 1;
    for (let i = 0; i < N; i++) {
      let l = Ls[i] < 0 ? L[i] : Ls[i] + (L[i] - Ls[i]) * 0.6; Ls[i] = l;   // un poco de calma entre fotogramas
      if (inv) l += (1 - 2 * l) * inv; Lx[i] = l;
      const v = Math.min(1, Math.max(0, (l - lo) / (hi - lo))); V[i] = gam === 1 ? v : Math.pow(v, gam);
    }
    // colores sin crear objetos por tramo: una tabla de 64 tonos de la paleta y el color de la imagen por nodo
    const pal = (CR_PALS[P.crPal] || CR_PALS['Cobre']).map(h => hueSat(hexc(h), P.crHue || 0, P.crSat ?? 1));
    const mode = Math.round(P.crCol || 0), RL = this.RL || (this.RL = new Float32Array(64 * 3));
    for (let k = 0; k < 64; k++) { const t = k / 63, a = t < 0.5 ? pal[0] : pal[1], b = t < 0.5 ? pal[1] : pal[2], f = t < 0.5 ? t * 2 : t * 2 - 1;
      for (let c = 0; c < 3; c++) RL[k * 3 + c] = a[c] + (b[c] - a[c]) * f; }
    if (mode === 1) { const C = this.RGB, IC = this.IC && this.IC.length === N * 3 ? this.IC : (this.IC = new Float32Array(N * 3)), sat = (P.crSat ?? 1) * 1.6;
      for (let i = 0; i < N; i++) { let r = C[i * 3] / 255, g = C[i * 3 + 1] / 255, b = C[i * 3 + 2] / 255; const l = r * 0.299 + g * 0.587 + b * 0.114;
        r = l + (r - l) * sat; g = l + (g - l) * sat; b = l + (b - l) * sat; const m = Math.max(r, g, b, 0.05);
        IC[i * 3] = Math.max(0, r / m); IC[i * 3 + 1] = Math.max(0, g / m); IC[i * 3 + 2] = Math.max(0, b / m); } }
    const IC = this.IC, DC = [pal[0], pal[2], pal[1]];   // dirección: horizontal, diagonal, vertical
    // fija this.cr/cg/cb para el nodo i, la dirección d (0 horizontal, 1 diagonal, 2 vertical) y el caudal t (0 puntas … 1 troncos)
    const col = (i, d, t) => { if (mode === 1) { this.cr = IC[i * 3]; this.cg = IC[i * 3 + 1]; this.cb = IC[i * 3 + 2]; }
      else if (mode === 2) { const c = DC[d]; this.cr = c[0]; this.cg = c[1]; this.cb = c[2]; }
      else { const k = Math.min(63, Math.max(0, (t * 63) | 0)) * 3; this.cr = RL[k]; this.cg = RL[k + 1]; this.cb = RL[k + 2]; } };

    // árbol de expansión: Kruskal con pesos al azar; cruzar un contorno cuesta más, así los caminos lo siguen
    const diag = P.crDiag ?? 0.35, cK = (P.crContour ?? 0.6) * 8, EA = this.EA, EB = this.EB, ED = this.ED, EK = this.EK, ER = this.ER;
    const BR = this.BR, BC = this.BC, key = this.key, cnt = this.cnt, ord = this.ord, M = this.M, SC = KB / 3;
    const dPen = 0.06 + 0.35 * (1 - diag);   // con pocas diagonales, solo atajos sueltos (sin rayados paralelos)
    cnt.fill(0);
    for (let e = 0; e < M; e++) { const d = ED[e]; let w = ER[e];
      if (d & 1) { const b = EK[e]; if (BR[b] >= diag || BC[b] !== d) { key[e] = 65535; continue; } w += dPen; }
      w += cK * Math.abs(Lx[EA[e]] - Lx[EB[e]]);
      const k = Math.min(KB - 1, (w * SC) | 0); key[e] = k; cnt[k + 1]++; }
    for (let k = 0; k < KB; k++) cnt[k + 1] += cnt[k];
    let nv = 0; for (let e = 0; e < M; e++) { const k = key[e]; if (k !== 65535) { ord[cnt[k]++] = e; nv++; } }
    const uf = this.uf, mask = this.mask; for (let i = 0; i < N; i++) uf[i] = i; mask.fill(0);
    for (let q = 0; q < nv; q++) { const e = ord[q]; let a = EA[e], b = EB[e];
      while (uf[a] !== a) { uf[a] = uf[uf[a]]; a = uf[a]; }
      while (uf[b] !== b) { uf[b] = uf[uf[b]]; b = uf[b]; }
      if (a === b) continue; uf[a] = b; const d = ED[e]; mask[EA[e]] |= 1 << d; mask[EB[e]] |= 1 << ((d + 4) & 7); }
    // raíz en el punto más luminoso; recorrido en anchura → padres; caudal = nodos que cuelgan de cada tramo
    let root = 0, best = -1; for (let i = 0; i < N; i++) { const v = V[i] + U[i] * 1e-3; if (v > best) { best = v; root = i; } }
    const par = this.par, Qa = this.Q, F = this.F; par.fill(-2); par[root] = -1; let qh = 0, qt = 0; Qa[qt++] = root;
    while (qh < qt) { const u = Qa[qh++], m = mask[u]; if (!m) continue;
      for (let k = 0; k < 8; k++) if (m & (1 << k)) { const v = u + DX[k] + DY[k] * gw; if (par[v] !== -2) continue; par[v] = u; Qa[qt++] = v; } }
    F.fill(1); for (let q = qt - 1; q > 0; q--) { const u = Qa[q]; F[par[u]] += F[u]; }
    const FL = this.FL && this.FL.length === N ? this.FL : (this.FL = new Float32Array(N)); for (let i = 0; i < N; i++) FL[i] = Math.min(1, Math.log2(F[i]) / 9);

    // tramos encendidos: probabilidad proporcional a la luz; los troncos aguantan más; los contornos se marcan
    const gain = (P.crGain ?? 1) * (1 + (lv[0] || 0) * (P.crBass ?? 0.6) * 0.8), trunk = P.crTrunk ?? 0.35, edgeK = P.crEdge ?? 0.4, dens = P.crDensity ?? 1;
    const cx = W / gw, cy = H / gh, cell = Math.min(cx, cy), w = Math.max(0.35, (P.crWidth ?? 1) * 0.09 * cell);
    const X = i => (i % gw + 0.5) * cx, Y = i => H - ((i / gw | 0) + 0.5) * cy;
    const kids = this.kids, Iu = this.Iu, Cu = this.Cu; kids.fill(0); Iu.fill(0);
    // umbral al azar heredado del tramo padre (proceso AR(1) llevado de vuelta a reparto uniforme): los caminos se
    // encienden y se apagan por tramos largos y ramas enteras, no como guiones sueltos
    const kc = Math.max(0.05, 1 - (P.crCont ?? 0.7) * 0.92), sig = Math.sqrt(kc / (2 - kc) / 12), Az = this.Az || (this.Az = new Float32Array(N));
    if (Az.length !== N) this.Az = new Float32Array(N);
    const A = this.Az; A[root] = U[root] - 0.5;
    const on = this.on && this.on.length === N ? this.on : (this.on = new Uint8Array(N)); on.fill(0);
    for (let q = 1; q < qt; q++) { const u = Qa[q], p = par[u], x = u % gw, y = (u / gw) | 0;
      A[u] = A[p] * (1 - kc) + (U[u] - 0.5) * kc;
      const th = 1 / (1 + Math.exp(-1.702 * A[u] / sig));
      const gx = Lx[x < gw - 1 ? u + 1 : u] - Lx[x > 0 ? u - 1 : u], gy = Lx[y < gh - 1 ? u + gw : u] - Lx[y > 0 ? u - gw : u];
      const g = Math.min(1, Math.hypot(gx, gy) * 6);
      const s = Math.max(V[u], edgeK * g) * dens * (1 + trunk * Math.log2(F[u]));
      const a = Math.min(1, (s - 0.04 - th * 0.96) / 0.08); if (a <= 0) continue;
      Iu[u] = a * Math.min(1.3, 0.6 + 0.4 * s) * gain; on[u] = 1;
    }
    // fuera los trozos sueltos: grupos de tramos encendidos con menos de «minSeg» tramos (guiones aislados)
    const minSeg = Math.round(P.crMinSeg ?? 3);
    if (minSeg > 1) { for (let i = 0; i < N; i++) uf[i] = i;
      const fnd = x => { while (uf[x] !== x) { uf[x] = uf[uf[x]]; x = uf[x]; } return x; };
      for (let q = 1; q < qt; q++) { const u = Qa[q]; if (!on[u]) continue; const a = fnd(u), b = fnd(par[u]); if (a !== b) uf[a] = b; }
      const sz = this.F; sz.fill(0);   // el caudal ya no hace falta: se reutiliza para contar
      for (let q = 1; q < qt; q++) { const u = Qa[q]; if (on[u]) sz[fnd(u)]++; }
      for (let q = 1; q < qt; q++) { const u = Qa[q]; if (on[u] && sz[fnd(u)] < minSeg) { on[u] = 0; Iu[u] = 0; } } }
    for (let q = 1; q < qt; q++) { const u = Qa[q]; if (!on[u]) continue; const p = par[u];
      const dd = p - u === 1 || u - p === 1 ? 0 : Math.abs(p - u) === gw ? 2 : 1;
      col(u, dd, this.FL[u]);
      this.push(X(u), Y(u), X(p), Y(p), Iu[u], w, 0, 0);
      Cu[u * 3] = this.cr; Cu[u * 3 + 1] = this.cg; Cu[u * 3 + 2] = this.cb; if (kids[p] < 255) kids[p]++;
    }
    // pads (vías) en los extremos de los caminos
    const pads = P.crPads ?? 0;
    if (pads > 0) for (let q = 1; q < qt; q++) { const u = Qa[q]; if (Iu[u] > 0 && !kids[u]) { this.cr = Cu[u * 3]; this.cg = Cu[u * 3 + 1]; this.cb = Cu[u * 3 + 2]; this.push(X(u), Y(u), X(u), Y(u), Iu[u], w * 0.8, 1, pads * 0.42 * cell); } }

    // raíces: caminantes que salen del borde de la luz hacia la oscuridad, tramos rectos, giros de 90° (o 45°) y ramas
    const nR = Math.round((P.crRoots ?? 0.5) * 36 * cells / 150);
    if (nR > 0) {
      const rnd = rngf(this.seed * 7 + 3), occ = this.occ; occ.fill(0);
      const cand = []; for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) { const i = y * gw + x;
        if (V[i] > 0.3 && Math.min(V[i - 1], V[i + 1], V[i - gw], V[i + gw]) < 0.12) cand.push(i); }
      const floor = lo * 0.5, maxLen = Math.round((P.crRootLen ?? 1) * 0.35 * Math.max(gw, gh)), rootI = (P.crRootI ?? 1) * gain, stack = [];
      for (let r = 0; r < nR && cand.length; r++) {
        const u = cand[(rnd() * cand.length) | 0];
        const gx = Lx[u + 1] - Lx[u - 1], gy = Lx[u + gw] - Lx[u - gw];
        let d = Math.round(Math.atan2(-gy, -gx) / (Math.PI / 4)) & 7;   // hacia lo oscuro
        if ((d & 1) && rnd() > diag) d = (d + (rnd() < 0.5 ? 1 : 7)) & 7;
        stack.push([u, d, maxLen * (0.5 + rnd() * 0.5), rootI, 0]);
      }
      while (stack.length) { let [u, d, len, I, depth] = stack.pop();
        for (let step = 0; step < len; step++) {
          const x = u % gw, y = (u / gw) | 0, nx = x + DX[d], ny = y + DY[d];
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) break;
          const v = ny * gw + nx; if (occ[v] || Lx[v] < floor || (step > 2 && V[v] > 0.45)) break;
          occ[v] = 1; col(u, d & 3 ? (d & 1 ? 1 : 2) : 0, 1); this.push(X(u), Y(u), X(v), Y(v), I, w, 0, 0);
          u = v; I *= 0.985;
          if (rnd() < 0.16) { const turn = (d & 1) || rnd() > diag ? 2 : 1; d = (d + (rnd() < 0.5 ? turn : 8 - turn)) & 7; }
          if (depth < 3 && rnd() < 0.05 * (P.crBranch ?? 1)) stack.push([u, (d + (rnd() < 0.5 ? 2 : 6)) & 7, (len - step) * 0.6, I * 0.85, depth + 1]);
        }
      }
    }

    // curvas de nivel: contornos de la luz (rectos sobre la rejilla o suavizados)
    const nIso = Math.round(P.crIso ?? 0);
    if (nIso > 0) { const sm = P.crIsoSm ?? 0.3, isoI = (P.crIsoI ?? 0.9) * gain;
      for (let k = 0; k < nIso; k++) { const lev = lo + (hi - lo) * (k + 0.5) / nIso, tk = (k + 0.5) / nIso;
        for (let y = 0; y < gh - 1; y++) for (let x = 0; x < gw - 1; x++) { const i = y * gw + x;
          const va = Lx[i], vb = Lx[i + 1], vc = Lx[i + gw + 1], vd = Lx[i + gw];
          const cs4 = (va > lev ? 8 : 0) | (vb > lev ? 4 : 0) | (vc > lev ? 2 : 0) | (vd > lev ? 1 : 0); const T = MS[cs4]; if (!T.length) continue;
          const f = (p, q) => { const t = Math.abs(q - p) < 1e-6 ? 0.5 : (lev - p) / (q - p); return 0.5 + (Math.min(1, Math.max(0, t)) - 0.5) * sm; };
          const pt = s => s === 0 ? [x + f(va, vb), y] : s === 1 ? [x + 1, y + f(vb, vc)] : s === 2 ? [x + f(vd, vc), y + 1] : [x, y + f(va, vd)];
          for (let m = 0; m < T.length; m += 2) { const a = pt(T[m]), b = pt(T[m + 1]);
            col(i, 0, tk); if (mode === 2) { const k3 = ((tk * 63) | 0) * 3; this.cr = RL[k3]; this.cg = RL[k3 + 1]; this.cb = RL[k3 + 2]; }
            this.push((a[0] + 0.5) * cx, H - (a[1] + 0.5) * cy, (b[0] + 0.5) * cx, H - (b[1] + 0.5) * cy, isoI, w, 0, 0); } } } }

    // textura fina: trazos cortos sueltos donde hay mucha luz (la masa blanca del centro)
    const fine = P.crFine ?? 0.4;
    if (fine > 0) { const rf = rngf(this.seed * 13 + 5);
      for (let i = 0; i < N; i++) { const v = V[i]; if (v < 0.5) continue; let k = fine * 3 * (v - 0.5) / 0.5 + rf();
        while (k >= 1) { k--; const d = (rf() * 8) | 0, x0 = X(i) + (rf() - 0.5) * 0.8 * cx, y0 = Y(i) + (rf() - 0.5) * 0.8 * cy;
          col(i, d & 3 ? (d & 1 ? 1 : 2) : 0, 0.66); this.push(x0, y0, x0 + DX[d] * cx * 0.5, y0 - DY[d] * cy * 0.5, 0.5 * v * gain, w * 0.8, 0, 0); } } }
    this.cell = cell;
  }

  // electrones: salen de las puntas encendidas y corren hacia el tronco por los caminos del árbol, cada uno a su velocidad
  electrones(P, dt, t, W, H, lv) {
    const K = P.crLuz ?? 1; if (K <= 0 || !this.par || !this.on) return; (this.lu ||= new Luces(this.gl)).limpia(); (this.pu ||= new Pulso()).paso(t, lv, 1, 1); const E = this.el ||= [], gw = this.gw, cx = W / gw, cy = H / this.gh, par = this.par, on = this.on, Q = this.Q, N = this.N, cell = Math.min(cx, cy);
    const n = Math.round(Math.min(420, 26 * Math.sqrt(gw)) * Math.min(1.6, K)); while (E.length < n) E.push({ u: -1, f: 0, v: 0.5 + 1.2 * Math.random() * Math.random() + 0.3 * Math.random(), s: 0.6 + 1.3 * Math.random() ** 3, b: 0.5 + 0.7 * Math.random(), w: Math.random() * 1.5, a: 0 }); E.length = n;
    const vel = 11 * (P.crLuzV ?? 1) * (1 + 1.4 * this.pu.e) * dt * Math.max(0.6, 90 / gw * 1.2), hi = lv[2] || 0, r0 = Math.max(1.1, Math.min(cell * 0.2, 3.2 * Math.min(W, H) / 700));
    for (const e of E) { if (e.w > 0) { e.w -= dt; continue; } if (e.u < 0 || e.u >= N || !on[e.u]) { e.u = -1; for (let k = 0; k < 14; k++) { const u = Q[Math.floor(N * (0.35 + 0.65 * Math.random()))]; if (on[u] && (!this.kids[u] || k > 8)) { e.u = u; e.f = 0; e.a = 0; e.l = 0; break; } } if (e.u < 0) { e.w = 0.3; continue; } }
      e.f += vel * e.v; e.l += vel * e.v; e.a = Math.min(1, e.a + dt * 5); let muere = false; while (e.f >= 1) { e.f -= 1; const p = par[e.u]; if (p < 0 || !on[p] || par[p] < 0) { muere = true; break; } e.u = p; } if (muere) { e.u = -1; e.w = 0.1 + Math.random() * 0.9; continue; }
      const u = e.u, p = par[u], x0 = (u % gw + 0.5) * cx, y0 = H - ((u / gw | 0) + 0.5) * cy, x1 = (p % gw + 0.5) * cx, y1 = H - ((p / gw | 0) + 0.5) * cy, c = this.Cu, o = u * 3, m = Math.max(c[o], c[o + 1], c[o + 2], 0.2), w = this.pu.ola(Math.min(1, e.l / 40));
      this.lu.pon(x0 + (x1 - x0) * e.f, y0 + (y1 - y0) * e.f, r0 * e.s * (1 + 0.5 * w), [c[o] / m, c[o + 1] / m, c[o + 2] / m], e.b * e.a * Math.min(1.4, K) * (0.95 + hi * 0.5 + 1.2 * w), x1 - x0, y1 - y0, cell * (1.2 + 1.6 * e.v)); }
  }
  ensureTargets(W, H) {
    const gl = this.gl; if (this.acc && this.acc.w === W && this.acc.h === H) return;
    for (const k of ['acc', 'h1', 'g1', 'h2', 'g2']) if (this[k]) { gl.deleteTexture(this[k].t); gl.deleteFramebuffer(this[k].fb); }
    const w2 = Math.max(1, W >> 1), h2 = Math.max(1, H >> 1), w4 = Math.max(1, W >> 2), h4 = Math.max(1, H >> 2);
    this.acc = makeTarget(gl, W, H, 'RGBA16F', gl.LINEAR); this.h1 = makeTarget(gl, w2, h2, 'RGBA16F', gl.LINEAR); this.g1 = makeTarget(gl, w2, h2, 'RGBA16F', gl.LINEAR);
    this.h2 = makeTarget(gl, w4, h4, 'RGBA16F', gl.LINEAR); this.g2 = makeTarget(gl, w4, h4, 'RGBA16F', gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.acc.fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  }
  blur(dst, src, dx, dy) { const gl = this.gl, u = this.pBlur.u; gl.useProgram(this.pBlur.p); this.R.bind(0, src.t, u.S);
    gl.uniform2f(u.res, dst.w, dst.h); gl.uniform2f(u.dir, dx, dy); this.R.quad(this.pBlur, dst, dst.w, dst.h); }

  draw(P, W, H, t, outT) {
    const gl = this.gl, dt = Math.min(0.1, Math.max(0, t - (this.lt || t))); this.lt = t;
    const lv = P.lv || [0, 0, 0, 0], kick = lv[3] || 0, kEdge = kick > 0.5 && this.kick <= 0.5; this.kick = kick;
    // ebullición a ritmo fijo (30 por segundo) aunque la pantalla vaya a 60 o 120; los agudos la aceleran
    const boil = Math.min(1, (P.crBoil ?? 1) + (lv[2] || 0) * (P.crHigh ?? 0.5) * 0.5);
    this.tick += dt * 30; let steps = Math.min(3, Math.floor(this.tick)); this.tick -= steps;
    while (steps-- > 0) this.reroll(boil);
    if (kEdge && (P.crKick ?? 0.7) > 0) this.reroll(P.crKick ?? 0.7);
    // la estructura se rehace como mucho 30 veces por segundo (a 60 o 120 Hz se reutiliza la del fotograma anterior)
    const rebuild = !this.built || t - this.bt >= 1 / 31 || t < this.bt || W !== this.W || H !== this.H;
    if (rebuild) { this.bt = t; this.built = true; this.W = W; this.H = H; this.n = 0; this.build(P, W, H, lv); this.fresh = true; }
    this.ensureTargets(W, H);
    // acumulación: persistencia (se apaga poco a poco) y tramos con mezcla «máximo» (los cruces no se queman)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.acc.fb); gl.viewport(0, 0, W, H); gl.enable(gl.BLEND);
    const trail = Math.pow(Math.min(0.98, Math.max(0, P.crTrail ?? 0.3)), dt * 60);
    if (trail > 0.01) { gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ZERO, gl.CONSTANT_ALPHA); gl.blendColor(0, 0, 0, trail);
      gl.useProgram(this.pZero.p); gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    if (this.n) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.ib);
      if (this.fresh) { const data = this.inst.subarray(0, this.n * STRIDE); this.fresh = false;
        if (data.length > this.gpuCap) { this.gpuCap = data.length * 1.5 | 0; gl.bufferData(gl.ARRAY_BUFFER, this.gpuCap * 4, gl.DYNAMIC_DRAW); }
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); }
      gl.useProgram(this.pSeg.p); gl.uniform2f(this.pSeg.u.res, W, H); gl.blendEquation(gl.MAX);
      gl.bindVertexArray(this.qv); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.n);
    }
    gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ZERO); gl.disable(gl.BLEND); gl.bindVertexArray(this.vao);
    // halo en dos escalas (½ y ¼ de resolución), proporcional al tamaño de la celda
    const gr = (P.crGlowR ?? 1) * this.cell, s1 = gr * 0.12, s2 = gr * 0.2;
    this.blur(this.h1, this.acc, s1 * 2 / W, 0); this.blur(this.g1, this.h1, 0, s1 * 2 / H);
    this.blur(this.h2, this.g1, s2 * 4 / W, 0); this.blur(this.g2, this.h2, 0, s2 * 4 / H);
    const u = this.pComp.u; gl.useProgram(this.pComp.p);
    this.R.bind(0, this.acc.t, u.A); this.R.bind(1, this.g1.t, u.G1); this.R.bind(2, this.g2.t, u.G2);
    const glow = P.crGlow ?? 1;
    gl.uniform2f(u.res, W, H); gl.uniform1f(u.coreK, 1.6); gl.uniform1f(u.haloK, glow * 1.5); gl.uniform1f(u.wideK, glow * (P.crWide ?? 0.6));
    gl.uniform1f(u.expo, P.crExpo ?? 1.4); gl.uniform1f(u.white, (P.crWhite ?? 0.6) * ((P.crLuz ?? 1) > 0 ? 0.45 : 1)); gl.uniform1f(u.fondo, (P.crLuz ?? 1) > 0 ? 0.62 : 1);   // el trazado baja un poco para que mande la luz que corre
    this.R.quad(this.pComp, outT, W, H);
    this.electrones(P, dt, t, W, H, lv); if (this.lu && (P.crLuz ?? 1) > 0) { gl.bindFramebuffer(gl.FRAMEBUFFER, outT ? outT.fb : null); gl.viewport(0, 0, W, H); this.lu.pinta(W, H, 1, 1); gl.disable(gl.BLEND); }
    gl.bindVertexArray(null);
  }

  // el fotograma actual como dibujo vectorial (SVG), con el mismo halo
  svg(P) {
    const d = this.inst, n = this.n, W = this.W, H = this.H, groups = new Map(), q = v => Math.round(v * 10) / 10;
    const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(Math.min(1, Math.max(0, v)) * 15).toString(16)).join('');
    for (let i = 0; i < n; i++) { const o = i * STRIDE, I = Math.min(1, d[o + 7]); if (I < 0.03) continue;
      const k = hex(d[o + 4], d[o + 5], d[o + 6]) + '|' + Math.round(I * 8) / 8 + '|' + q(d[o + 8] * 2) + '|' + d[o + 9] + '|' + q(d[o + 10]);
      let s = groups.get(k); if (!s) groups.set(k, s = []);
      s.push(d[o + 9] > 0.5 ? [q(d[o]), q(H - d[o + 1])] : `M${q(d[o])} ${q(H - d[o + 1])}L${q(d[o + 2])} ${q(H - d[o + 3])}`); }
    const out = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`,
      `<rect width="${W}" height="${H}" fill="#000"/>`,
      `<defs><filter id="halo" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="${q((P.crGlowR ?? 1) * (this.cell || 8) * 0.3)}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`,
      `<g filter="url(#halo)" fill="none" stroke-linecap="round" stroke-linejoin="round">`];
    for (const [k, s] of groups) { const [col, op, sw, kind, rad] = k.split('|');
      if (+kind > 0.5) for (const [x, y] of s) out.push(`<circle cx="${x}" cy="${y}" r="${rad}" stroke="${col}" stroke-opacity="${op}" stroke-width="${sw}"/>`);
      else out.push(`<path d="${s.join('')}" stroke="${col}" stroke-opacity="${op}" stroke-width="${sw}"/>`); }
    out.push('</g></svg>'); return out.join('\n');
  }
}
