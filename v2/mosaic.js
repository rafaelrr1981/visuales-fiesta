// MOSAICO LED: pantalla de LEDs que muestra filamentos enredados, dividida en bloques de mosaico (columnas altas,
// rectángulos y cuadraditos) con color y textura propios; en algunos bloques el color fluye en vertical.
// Réplica de un vídeo de referencia. Paso 1: la escena a la resolución de la rejilla de LEDs. Paso 2: cada LED
// es un punto cuyo tamaño y halo dependen de su brillo.
import { compile, FULLSCREEN_VS } from './depth.js';
import { Pulso, VIAJA } from './luces.js';

const HEAD = `#version 300 es
precision highp float; precision highp int;
`;
const FS_SCENE = HEAD + `
uniform vec2 res; uniform float t, aspect, units, pCol, pRow, pDark, epoch, stagger, tEpoch, tStagger;
uniform float colVar, pWave, fil, thick, warp, crawl, grad, flow, fade, spark, streak, fallS, tiles, tClus, waves, wLine, tBright, flick, gain, hue, sat, cam, mirror;
uniform vec3 pal[8]; uniform float npal; uniform sampler2D V; uniform vec4 fit; uniform float ph, luz;
out vec4 o;
` + VIAJA + `
float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
float h2(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), u.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p){ float a = 0.0, w = 0.5; for (int i = 0; i < 4; i++) { a += w * vn(p); p = p * 2.03 + 17.1; w *= 0.5; } return a; }
vec3 palAt(float x){ x = fract(x) * npal; int a = int(floor(x)); int b = int(mod(floor(x) + 1.0, npal)); return mix(pal[a], pal[b], smoothstep(0.3, 0.7, fract(x))); }
vec3 hsvShift(vec3 c){ float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, sat);
  float a = hue * 6.2832; vec3 k = vec3(0.57735); float cs = cos(a); return max(c * cs + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - cs), 0.0); }
// filamentos enredados: crestas de ruido deformado (como estelas de partículas que se cruzan)
float threads(vec2 p, float seed, float th){
  vec2 q = p + warp * 2.2 * vec2(fbm(p * 0.6 + vec2(seed, t * crawl)), fbm(p * 0.6 + vec2(9.0 - seed, -t * crawl)));
  float r1 = 1.0 - abs(vn(q * 1.3) * 2.0 - 1.0), r2 = 1.0 - abs(vn(q * 2.7 + 5.3) * 2.0 - 1.0), r3 = 1.0 - abs(vn(q * 5.1 - 3.1) * 2.0 - 1.0);
  return max(max(smoothstep(1.0 - th, 1.0, r1), smoothstep(1.0 - th * 0.8, 1.0, r2) * 0.85), smoothstep(1.0 - th * 0.7, 1.0, r3) * 0.6);
}
// textura de ondas: líneas oscuras horizontales y onduladas sobre un campo brillante (como agua o ruido de vídeo)
float waveTex(vec2 U, float seed){
  vec2 q = U + vec2(seed * 3.1, 0.0);
  float w = 1.3 * fbm(vec2(q.x * 0.8, q.y * 1.3) + vec2(seed, t * 0.06)) + 0.55 * vn(vec2(q.x * 2.6, q.y * 2.2) - t * 0.1) + 0.2 * vn(q * vec2(7.0, 4.0));
  float l = fract(q.y * waves + w * 1.4);
  float c = abs(l - 0.5) * 2.0, lw = wLine * (0.5 + vn(q * vec2(1.7, 3.0) + 7.0));
  float body = smoothstep(lw, lw + 0.2, c);
  return body * (0.55 + 0.45 * vn(q * vec2(1.5, 3.5) + seed * 1.3)) * step(0.06, vn(q * vec2(4.0, 6.0) + seed) );
}
void main(){
  vec2 cell = floor(gl_FragCoord.xy), uv = gl_FragCoord.xy / res;
  float nx = units, ny = floor(units / aspect + 0.5);
  vec2 U = uv * vec2(nx, ny); float ux = floor(U.x), uy = floor(U.y);
  // ---------- columnas (cortes en el borde de cada unidad, cada corte cambia en su propio momento)
  float c0 = 0.0, c1 = nx, last = 0.0, maxW = max(2.0, floor(nx * 0.4));
  for (int k = 1; k < 96; k++) { float fk = float(k); if (fk >= nx) break;
    float ep = floor(epoch + h1(fk * 3.1) * stagger); bool cut = h1(fk * 7.3 + ep * 13.1) < pCol || fk - last >= maxW;
    if (cut) { last = fk; if (fk <= ux) c0 = fk; else if (fk < c1) c1 = fk; } }
  float colSeed = 0.731 + c0 * 1.618 + floor(epoch + h1(c0 * 3.1) * stagger) * 0.37;
  // cortes horizontales poco frecuentes dentro de la columna
  float r0 = 0.0;
  for (int k = 1; k < 160; k++) { float fk = float(k); if (fk >= ny) break;
    float ep = floor(epoch * 0.7 + h1(fk * 5.7 + c0) * stagger); if (h1(fk * 11.9 + c0 * 31.7 + ep * 7.7) < pRow && fk <= uy) r0 = fk; }
  float id = colSeed + r0 * 0.731;
  // color de la columna: degradado vertical que fluye hacia abajo y cambia suavemente
  // nubes de color grandes que cruzan las columnas + desplazamiento propio de cada columna
  float gcol = fbm(vec2(uv.x * aspect * 1.2, uv.y * 1.0) + vec2(t * 0.015, -t * flow * 2.0));
  float cpos = gcol * 1.5 + h1(id * 5.1) * colVar + (1.0 - uv.y) * grad * (0.5 + h1(id * 2.9)) + t * flow * (0.6 + 0.8 * h1(id * 8.3));
  vec3 colC = palAt(cpos / 1.0 * 0.999);
  // brillo de la columna: aparece y se apaga despacio; algunas casi negras
  float life = smoothstep(0.12, 0.5, vn(vec2(id * 7.0 + 0.5, t * fade + id)));
  float colB = h1(id * 4.4) < pDark ? 0.04 + 0.08 * life : mix(0.12, 0.85, life);
  colB *= 0.55 + 0.6 * fbm(vec2(id * 3.0, uv.y * 2.2 - t * flow * 2.0));
  // textura: nube de color + estelas de partículas en cuentas + destellos que caen
  vec2 p = vec2(uv.x * aspect, uv.y) * 11.0;
  float cloud = fbm(p * vec2(1.6, 1.2) + vec2(id * 3.7, -t * crawl * 0.6));
  cloud = smoothstep(0.4, 0.85, cloud) * (0.6 + 0.4 * vn(p * 6.0 + id));
  float th = threads(p * vec2(1.0, 0.8), id, thick) * fil;
  float bead = step(0.58, h2(cell * vec2(1.0, 0.5) + id));   // las estelas se ven como cuentas sueltas
  float sp = 0.0;
  float sy = floor((cell.y + t * fallS * 40.0 * (0.35 + 1.5 * h1(cell.x * 1.37) * h1(cell.x * 2.11 + 4.0))) / max(1.0, streak));   // cada gota cae a su velocidad
  if (h2(vec2(cell.x, sy) + id) < spark * 0.035 * (0.3 + colB)) sp = 0.6 + 0.4 * h2(cell + floor(t * 4.0));
  vec3 warm = mix(colC, vec3(1.0, 0.92, 0.45), 0.75);
  bool wcol = h1(id * 6.6) < pWave;
  float th2 = threads(p * vec2(2.6, 0.95) + 4.0, id + 2.0, thick * 2.6) * fil;
  th2 *= 0.4 + 0.6 * h2(cell * 1.31 + floor(t * 2.0 + h1(id) * 3.0));     // estelas rotas, hechas de partículas
  float wsel = h1(id * 2.2); vec3 wc = wsel < 0.6 ? pal[5] : wsel < 0.85 ? pal[6] : pal[7];
  float wz = smoothstep(0.42, 0.62, fbm(U * vec2(0.35, 0.22) + vec2(id, t * 0.03)));
  vec3 col = wcol ? wc * colB * (0.03 + 0.9 * waveTex(U, id) * wz) + colC * colB * 1.2 * th2 * (1.0 - wz) : colC * colB * (0.03 + 0.32 * cloud + 1.8 * th2 * (0.35 + cloud)) + warm * th * bead * smoothstep(0.08, 0.45, colB) * 0.95 + warm * sp * smoothstep(0.1, 0.5, colB);
  // ---------- teselas (bloques verdes/azules con líneas onduladas horizontales)
  vec2 tc = vec2(ux, uy);
  float te = floor(tEpoch + h2(tc * 0.37) * tStagger);
  float clus = vn(tc * 0.28 + te * 0.21 + 3.0);
  float zone = smoothstep(1.0 - tiles, 1.0 - tiles + 0.22, clus);
  float tOn = step(h2(tc + te * 17.7), zone * mix(0.35, 0.92, tClus) + tiles * 0.08 * (1.0 - tClus));
  // medias teselas sueltas
  vec2 hc = floor(U * 2.0); float hOn = step(h2(hc * 1.37 + te * 3.1), tiles * 0.03);
  float anyT = max(tOn, hOn);
  if (anyT > 0.5) {
    float tid = h2(tc + te * 5.3);
    vec3 tcol = tid < 0.62 ? pal[5] : tid < 0.84 ? pal[6] : pal[7];
    float body = waveTex(U, te * 1.7);
    float tb = mix(0.25, 1.0, h2(tc * 2.1 + te)) * tBright * (0.7 + 0.3 * vn(p * 2.0 + te));
    vec3 tv = tcol * (0.05 + 0.95 * body) * tb;
    col = max(col * 0.3, tv);
  }
  // ---------- cámara: la silueta y sus bordes gobiernan el brillo
  if (cam > 0.0) { vec2 q = (uv - fit.xy) / fit.zw; q.y = 1.0 - q.y; if (mirror > 0.5) q.x = 1.0 - q.x;
    vec3 cv = texture(V, q).rgb; float L = dot(cv, vec3(0.299, 0.587, 0.114)); vec2 e = 1.5 / res;
    float g = length(vec2(dot(texture(V, q + vec2(e.x, 0.0)).rgb - texture(V, q - vec2(e.x, 0.0)).rgb, vec3(0.33)), dot(texture(V, q + vec2(0.0, e.y)).rgb - texture(V, q - vec2(0.0, e.y)).rgb, vec3(0.33))));
    float m = clamp(smoothstep(0.12, 0.7, L) * 1.3 + smoothstep(0.04, 0.2, g) * 0.8, 0.0, 1.6);
    col *= mix(1.0, m * 1.4, cam); }
  col *= 1.0 - flick * 0.45 * h2(cell * 0.71 + floor(t * 2.5 + h2(cell) * 7.0));   // cada LED parpadea cuando le toca
  // luces que bajan por algunas columnas de LED: lo que se mueve
  if (luz > 0.0) { float cx = cell.x, on = step(0.72, h1(cx * 3.37 + 1.0)), b = on * viaja(cx, 1.0 - uv.y, ph, 1.0, 0.014); col = col * 0.82 + mix(colC, vec3(1.0), 0.45) * b * luz * 1.3; }
  col = hsvShift(col) * gain;
  o = vec4(col, max(max(col.r, col.g), col.b));
}`;
const FS_LED = HEAD + `
uniform sampler2D S; uniform vec2 res, grid; uniform float size, elong, halo, bright, roundF;
out vec4 o;
void main(){
  vec2 cellPx = res / grid; vec2 g = gl_FragCoord.xy / cellPx; vec2 cell = floor(g), f = fract(g) - 0.5;
  vec4 s = texelFetch(S, ivec2(cell), 0);
  float lum = clamp(s.a, 0.0, 1.5), r = size * (0.2 + 0.16 * sqrt(lum));
  vec2 d = f / vec2(1.0, 1.0 + elong);
  float dist = mix(max(abs(d.x), abs(d.y)) * 1.12, length(d), roundF);
  float aa = 1.5 / cellPx.x;
  float core = smoothstep(r + aa, r - aa, dist) * (0.75 + 0.25 * smoothstep(r, 0.0, dist));
  float gl = exp(-dot(f, f) * 10.0) * halo;
  o = vec4(s.rgb * (core + gl * 0.6) * bright, 1.0);
}`;

function hexc(h) { const n = parseInt((h || '#000000').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
// 5 colores para las columnas (degradado en este orden) + 3 para las teselas
export const MZ_PALS = {
  'Original': ['#f0d21c', '#2ee03c', '#1c2cff', '#a8168e', '#d80f26', '#22e040', '#2438ff', '#1ccac0'],
  'Cálida': ['#ffd23a', '#ff7a1c', '#ff1f4a', '#a8102a', '#ff9a3d', '#ffb21f', '#ff3b1f', '#ffe08a'],
  'Fría': ['#1ad6d0', '#1c2cff', '#7a2bd0', '#22a0ff', '#3dffb0', '#1ad6d0', '#2438ff', '#e8f2ff'],
  'Matriz': ['#b6ff3d', '#22e03a', '#0a9a3a', '#3dff8a', '#0a5a2a', '#22e040', '#8aff3d', '#e8ffe8'],
  'Neón': ['#fff200', '#ff00c8', '#7a00ff', '#00f0ff', '#00ff6a', '#00ff6a', '#ff00c8', '#00f0ff'],
  'Rojo': ['#ff3020', '#d80f26', '#8a0a1a', '#ff6a3d', '#c0189a', '#ff2030', '#ffb21f', '#ffffff'],
};

export class Mosaic {
  constructor(gl, R) {
    this.gl = gl; this.R = R;
    this.pS = compile(gl, FULLSCREEN_VS, FS_SCENE); this.pL = compile(gl, FULLSCREEN_VS, FS_LED);
    this.lt = 0; this.epoch = 0; this.tEpoch = 0; this.kick = 0; this.jump = 0;
  }
  shuffle() { this.jump += 1; }
  draw(P, W, H, t, outT) {
    const gl = this.gl, R = this.R, dt = Math.min(0.1, Math.max(0, t - (this.lt || t))); this.lt = t;
    const lv = P.lv || [0, 0, 0, 0], edge = lv[3] > 0.5 && this.kick <= 0.5; this.kick = lv[3];
    if (edge && P.mzKick) this.jump += 0.25;
    this.epoch += dt * (P.mzRate ?? 0.12) * 0.5; this.tEpoch = (this.tEpoch || 0) + dt * (P.mzTRate ?? 0.35) * 0.4; (this.pu ||= new Pulso()).paso(t, lv, P.mzLuzV ?? 1, P.mzBass ?? 1);
    const cols = Math.round(P.mzLeds ?? 180), rows = Math.max(8, Math.round(cols * H / W));
    if (!this.S || this.S.w !== cols || this.S.h !== rows) {
      if (this.S) { gl.deleteTexture(this.S.t); gl.deleteFramebuffer(this.S.fb); }
      const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0);
      this.S = { t: tx, fb, w: cols, h: rows };
    }
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    { const u = this.pS.u; gl.useProgram(this.pS.p);
      const f = (n, v) => gl.uniform1f(u[n], v);
      gl.uniform2f(u.res, cols, rows); f('t', t); f('aspect', W / H); f('units', Math.round(P.mzUnits ?? 18));
      f('pCol', P.mzCols ?? 0.35); f('pRow', P.mzRows ?? 0.03); f('pDark', P.mzDark ?? 0.4);
      f('epoch', this.epoch); f('stagger', P.mzStagger ?? 4); f('tEpoch', this.tEpoch + this.jump); f('tStagger', P.mzTStag ?? 2);
      f('fil', P.mzFil ?? 1); f('thick', (P.mzThick ?? 0.1) * (1 + lv[2] * (P.mzHigh ?? 1) * 0.1)); f('warp', P.mzWarp ?? 0.7); f('crawl', (P.mzCrawl ?? 0.04) * 0.5); f('ph', this.pu.ph * 0.16); f('luz', (P.mzLuz ?? 1) * (1 + 1.2 * Math.exp(-this.pu.r * 3)));
      f('grad', P.mzGrad ?? 0.8); f('flow', (P.mzFlow ?? 0.025) * 0.6); f('fade', P.mzFade ?? 0.12);
      f('spark', (P.mzSpark ?? 1) * (1 + lv[2] * (P.mzHigh ?? 1))); f('streak', P.mzStreak ?? 2); f('fallS', P.mzFall ?? 0.3);
      f('colVar', P.mzColVar ?? 0.35); f('pWave', P.mzWaveCol ?? 0.2); f('tiles', P.mzTiles ?? 0.22); f('tClus', P.mzClus ?? 0.6); f('waves', P.mzWaves ?? 6); f('wLine', P.mzLine ?? 0.18); f('tBright', P.mzTB ?? 0.9);
      f('flick', P.mzFlick ?? 0.4); f('gain', (P.mzGain ?? 1) * (1 + lv[0] * (P.mzBass ?? 1) * 0.15)); f('hue', (P.mzHue || 0) / 360); f('sat', P.mzSat ?? 1);
      f('cam', P.mzCam || 0); f('mirror', P.mirror ? 1 : 0); gl.uniform4fv(u.fit, R.coverFit(W, H));
      const pal = MZ_PALS[P.mzPal] || MZ_PALS.Original; gl.uniform3fv(u.pal, pal.flatMap(hexc)); f('npal', 5);
      R.bind(0, R.video, u.V); R.quad(this.pS, this.S, cols, rows); }
    { const u = this.pL.u; gl.useProgram(this.pL.p); R.bind(0, this.S.t, u.S);
      gl.uniform2f(u.res, W, H); gl.uniform2f(u.grid, cols, rows); gl.uniform1f(u.size, P.mzLedSize ?? 1); gl.uniform1f(u.elong, P.mzElong ?? 0.3);
      gl.uniform1f(u.halo, P.mzHalo ?? 0.35); gl.uniform1f(u.roundF, P.mzRound ?? 0.3); gl.uniform1f(u.bright, P.mzBright ?? 1.4); R.quad(this.pL, outT, W, H); }
  }
}
