// MESA 2: mezclador A/B al estilo Panasonic WJ-MX50, realimentación con dos líneas de retardo al estilo
// Waaave Pool / Gravity Waaaves, y señal NTSC/VHS.
//
// La señal NTSC/VHS es una adaptación a la GPU de la cadena de procesado de ntsc-rs
// (https://github.com/valadaptive/ntsc-rs, © valadaptive, licencia MIT; ver third_party/ntsc-rs-LICENSE-MIT.txt):
// mismas fórmulas de filtros (paso bajo, Butterworth, muesca, with_scale), misma modulación del croma en la
// señal compuesta con su fase por línea y por fotograma, demodulación por muesca, cambio de cabezal, tracking,
// ringing, onda de borde, velocidades de cinta SP/LP/EP, pérdida y retardo de croma y mezcla vertical.
// Los filtros IIR de ntsc-rs se convierten aquí en filtros FIR con su respuesta al impulso (calculada en JS).
import { compile, FULLSCREEN_VS } from './depth.js';

const NTSC_RATE = (315000000 / 88) * 4;
// ---------- diseño de filtros (traducción directa de ntsc-rs/crates/ntscrs/src/ntsc.rs y filter.rs) ----------
const TF = (num, den) => ({ num, den });                                   // y[n] = Σ num·x − Σ den·y
const lowpass = (cutoff, rate) => { const dt = 1 / rate, tau = 1 / (cutoff * 2 * Math.PI), a = dt / (tau + dt); return TF([a], [-(1 - a)]); };
function notch(freq, q) { const bw = (freq / q) * Math.PI, f = freq * Math.PI, beta = Math.tan(bw * 0.5), g = 1 / (1 + beta);
  return TF([g, -2 * Math.cos(f) * g, g], [-2 * Math.cos(f) * g, 2 * g - 1]); }
function butter(cutoff, rate) { const f = Math.min(2 * cutoff, rate) / rate * Math.PI, ws = Math.sin(f), wc = Math.cos(f), al = ws / (2 * Math.SQRT1_2), g = 1 / (1 + al);
  return TF([(1 - wc) * 0.5 * g, (1 - wc) * g, (1 - wc) * 0.5 * g], [-2 * wc * g, (1 - al) * g]); }
function withScale(tf, s) { const n = tf.den.length + 1, num = []; for (let i = 0; i < n; i++) num[i] = s * (tf.num[i] || 0) + (1 - s) * (i === 0 ? 1 : tf.den[i - 1]); return TF(num, tf.den); }
function impulse(tf, N = 64, delay = 0) { // respuesta al impulso, adelantada «delay» muestras como el parámetro delay de filter_plane
  const x = new Float64Array(N + delay), y = new Float64Array(N + delay); x[0] = 1;
  for (let n = 0; n < N + delay; n++) { let v = 0; tf.num.forEach((b, k) => { if (n - k >= 0) v += b * x[n - k]; }); tf.den.forEach((a, k) => { if (n - k - 1 >= 0) v -= a * y[n - k - 1]; }); y[n] = v; }
  return Array.from(y.subarray(delay, delay + N));
}
function conv(a, b, N = 64) { const r = new Array(N).fill(0); for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length && i + j < N; j++) r[i + j] += a[i] * b[j]; return r; }
const DELTA = [1];
const TAPE = { 1: [2400000, 320000, 4], 2: [1900000, 300000, 5], 3: [1400000, 280000, 6] }; // SP, LP, EP: corte luma, corte croma, retardo

const HEAD = `#version 300 es
precision highp float; precision highp int;
float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 yiq(vec3 c){ return vec3(luma(c), dot(c, vec3(0.596, -0.274, -0.322)), dot(c, vec3(0.211, -0.523, 0.312))); }
vec3 rgb(vec3 y){ return vec3(y.x + 0.956 * y.y + 0.621 * y.z, y.x - 0.272 * y.y - 0.647 * y.z, y.x - 1.106 * y.y + 1.703 * y.z); }
float vn1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f) * 2.0 - 1.0; }
float fbm1(float x, int oct){ float a = 0.0, w = 1.0, s = 0.0; for (int k = 0; k < 4; k++) { if (k >= oct) break; a += vn1(x) * w; s += w; x *= 2.0; w *= 0.7; } return a / s; }
`;

// ---------- bus B con sus efectos digitales (mosaico, pintura, negativo, monocromo) ----------
const FS_B = HEAD + `
uniform sampler2D V; uniform vec2 res; uniform vec4 fit; uniform float src, mirror, t, oFreq, oSync, oOff, oRot, mos, paint, nega, mono;
uniform sampler2D RING0;
out vec4 o;
vec3 osc(vec2 uv){ vec2 d = vec2(cos(oRot), sin(oRot)); float p = dot(uv - 0.5, d) * oFreq + t * oSync; return 0.5 + 0.5 * cos(6.2832 * (p + vec3(0.0, oOff, 2.0 * oOff))); }
void main(){
  vec2 uv = gl_FragCoord.xy / res;
  if (mos > 0.0) { float c = mix(1.0, 80.0, mos * mos) / res.y; uv = (floor(uv / c) + 0.5) * c; }
  vec3 c;
  if (src < 0.5 || (src > 0.5 && src < 1.5)) { vec2 q = (uv - fit.xy) / fit.zw; q.y = 1.0 - q.y; if (mirror > 0.5) q.x = 1.0 - q.x; c = texture(V, clamp(q, 0.0, 1.0)).rgb; }
  else if (src < 2.5) c = osc(uv);
  else c = texture(RING0, uv).rgb;
  if (paint > 0.0) { float lv = mix(16.0, 2.0, paint); c = floor(c * lv + 0.5) / lv; }
  if (mono > 0.5) c = vec3(luma(c));
  if (nega > 0.5) c = 1.0 - c;
  o = vec4(c, 1.0);
}`;

// ---------- mezclador A/B + realimentación con dos retardos ----------
const FS_MIX = HEAD + `
uniform sampler2D A; uniform sampler2D B; uniform highp sampler2DArray RING; uniform vec2 res; uniform float t;
uniform float mode, tb, wipe, soft, border, kthr, ksoft, kinv, ksim, fade, fadeW, hasRing, wmode, wthr, mirror;
uniform vec3 bcol, kcol;
uniform float l1, l2, a1, a2;
uniform vec4 x1, x2;   // zoom, giro, dx, dy
uniform vec3 c1, c2;   // tono, saturación, brillo
out vec4 o;
float wipeE(vec2 uv){ vec2 p = uv - 0.5; float a = res.x / res.y; vec2 q = vec2(p.x * a, p.y);
  if (wipe < 0.5) return uv.x;
  if (wipe < 1.5) return 1.0 - uv.y;
  if (wipe < 2.5) return (uv.x + 1.0 - uv.y) * 0.5;
  if (wipe < 3.5) return max(abs(p.x), abs(p.y)) * 2.0;
  if (wipe < 4.5) return length(q) / length(vec2(a * 0.5, 0.5));
  if (wipe < 5.5) return (abs(p.x) + abs(p.y));
  if (wipe < 6.5) return fract(atan(p.x, p.y) / 6.2832 + 0.5);
  return fract(uv.y * 8.0); }
vec3 fbTap(float layer, vec4 x, vec3 c, vec2 uv){
  vec2 p = uv - 0.5 - x.zw; float cs = cos(x.y), sn = sin(x.y); p = mat2(cs, -sn, sn, cs) * p / x.x; p += 0.5;
  if (mirror > 0.5 && mirror < 1.5 || mirror > 2.5) p.x = 0.5 - abs(p.x - 0.5);
  if (mirror > 1.5) p.y = 0.5 - abs(p.y - 0.5);
  vec3 q = yiq(texture(RING, vec3(p, layer)).rgb); float ch = cos(c.x * 6.2832), sh = sin(c.x * 6.2832);
  q.yz = mat2(ch, -sh, sh, ch) * q.yz * c.y; q.x *= c.z; return clamp(rgb(q), 0.0, 1.0); }
void main(){
  vec2 uv = gl_FragCoord.xy / res;
  vec3 a = texture(A, uv).rgb, b = texture(B, uv).rgb, out3 = a;
  if (mode < 0.5) out3 = mix(a, b, tb);
  else if (mode < 1.5) { float e = wipeE(uv), m = smoothstep(tb - soft - 1e-4, tb + soft + 1e-4, e);
    out3 = mix(b, a, m); if (border > 0.0 && tb > 0.001 && tb < 0.999) out3 = mix(out3, bcol, 1.0 - smoothstep(0.0, border, abs(e - tb))); }
  else if (mode < 2.5) { float k = smoothstep(kthr - ksoft - 1e-3, kthr + ksoft + 1e-3, luma(a)); if (kinv > 0.5) k = 1.0 - k; out3 = mix(a, mix(b, a, k), tb); }
  else if (mode < 3.5) { vec3 ya = yiq(a), yk = yiq(kcol); float d = length(ya.yz - yk.yz) + abs(ya.x - yk.x) * 0.25;
    float k = smoothstep(ksim * 0.4, ksim * 0.4 + ksoft + 1e-3, d); out3 = mix(a, mix(b, a, k), tb); }
  else if (mode < 4.5) out3 = mix(a, max(a, b), tb);
  else if (mode < 5.5) out3 = min(a + b * tb, 1.0);
  else out3 = mix(a, abs(a - b), tb);
  if (hasRing > 0.5 && (a1 > 0.0 || a2 > 0.0)) {
    vec3 f1 = fbTap(l1, x1, c1, uv), f2 = fbTap(l2, x2, c2, uv);
    if (wmode < 0.5) { out3 = mix(out3, f1, a1); out3 = mix(out3, f2, a2); }
    else if (wmode < 2.5) { float k = smoothstep(wthr - 0.04, wthr + 0.04, luma(out3)); if (wmode > 1.5) k = 1.0 - k;
      vec3 f = clamp(f1 * a1 + f2 * a2, 0.0, 1.0); out3 = mix(f, out3, k); }
    else if (wmode < 3.5) out3 = min(out3 + f1 * a1 + f2 * a2, 1.0);
    else out3 = abs(out3 - f1 * a1 - f2 * a2);
  }
  out3 = mix(out3, vec3(fadeW), fade);
  o = vec4(out3, 1.0);
}`;

// ---------- NTSC / VHS (ntsc-rs en GPU) ----------
// núcleos FIR guardados en una textura: fila 0 notch de entrada (Y), 1 croma I entrada, 2 croma Q entrada,
// 3 preénfasis compuesta, 4 notch de demodulación, 5 luma final, 6 croma I final, 7 croma Q final
const FIRF = `
uniform sampler2D K;
float kt(int row, int k){ return texelFetch(K, ivec2(k, row), 0).r; }
`;
const FS_N1 = HEAD + `uniform sampler2D S; uniform vec2 pres; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / pres; o = vec4(yiq(texture(S, uv).rgb), 1.0); }`;
// codifica: filtro de entrada, croma a la portadora (fase por línea y fotograma), ruido compuesto y nieve
const FS_N2 = HEAD + FIRF + `uniform sampler2D Y; uniform vec2 pres; uniform float frame, compN, snow, snowAn, seed; uniform int nY, nI, nQ;
out vec4 o;
float carrier(int n){ return (n & 1) == 1 ? 0.0 : ((n & 2) == 2 ? -1.0 : 1.0); }
vec3 at(int x, int y){ return texelFetch(Y, ivec2(clamp(x, 0, int(pres.x) - 1), y), 0).rgb; }
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy); int line = int(pres.y) - 1 - p.y;
  float Yv = 0.0, I = 0.0, Q = 0.0;
  for (int k = 0; k < 64; k++) { if (k >= nY) break; Yv += kt(0, k) * at(p.x - k, p.y).x; }
  for (int k = 0; k < 64; k++) { if (k >= nI) break; I += kt(1, k) * at(p.x - k, p.y).y; }
  for (int k = 0; k < 64; k++) { if (k >= nQ) break; Q += kt(2, k) * at(p.x - k, p.y).z; }
  int xi = (int(frame) + (line << 1)) & 2;
  float c = Yv + I * carrier(p.x + xi) + Q * carrier(p.x + xi + 3);
  float lr = h1(float(line) * 7.13 + frame * 1.7 + seed);
  c += fbm1(float(p.x) * 0.5 + lr * 1000.0, 1) * compN * 0.25;
  // nieve: transitorios que empiezan a la izquierda y se apagan hacia la derecha
  if (snow > 0.0) { float li = snow * mix(1.0, step(lr, snow * 4.0) * 4.0, snowAn) * 0.125;
    for (int s = 0; s < 8; s++) { float cell = floor(float(p.x) / 8.0) - float(s); float hh = h2(vec2(cell, float(line) + frame * 131.0 + seed));
      if (hh < li * 8.0) { float x0 = cell * 8.0 + h1(hh * 91.0) * 8.0, len = mix(8.0, 64.0, h1(hh * 37.0)), x = float(p.x) - x0;
        if (x >= 0.0 && x < len) c += cos(x * 3.1416 / mix(len * 3.0, len * 5.0, h1(hh * 13.0))) * pow(1.0 - x / len, 2.0) * (h1(hh * 7.0) * 3.0 - 1.0); } } }
  o = vec4(c, 0.0, 0.0, 1.0);
}`;
// desplazamientos de fila (cambio de cabezal, tracking) y preénfasis de la señal compuesta
const FS_N3 = HEAD + FIRF + `uniform sampler2D C; uniform vec2 pres; uniform float frame, seed, headOn, headRows, headOff, headShift, midPos, trackOn, trackRows, trackWave, trackNoise; uniform int nP;
out vec4 o;
float cs(float x, int y){ float x0 = floor(x), f = x - x0; int xa = int(x0);
  float a = (xa < 0 || xa >= int(pres.x)) ? 0.0 : texelFetch(C, ivec2(xa, y), 0).r, b = (xa + 1 < 0 || xa + 1 >= int(pres.x)) ? 0.0 : texelFetch(C, ivec2(xa + 1, y), 0).r; return mix(a, b, f); }
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy); int line = int(pres.y) - 1 - p.y; float H = pres.y, sh = 0.0, add = 0.0, x = float(p.x);
  if (headOn > 0.5) { float nAff = headRows - headOff, start = H - nAff;
    if (float(line) >= start) { float idx = nAff - (float(line) - start); float rs = headShift * pow((idx + headOff) / headRows, 1.5);
      float ns = rs + h1(idx * 3.7 + frame * 11.0 + seed) - 0.5;
      if (idx >= nAff - 0.5) { float jit = (h1(frame * 5.1 + seed) + h1(frame * 7.3 + seed) - 1.0) * 0.03; float cp = pres.x * (midPos + jit);
        if (x >= cp) { sh = ns; float xt = x - cp; if (xt < 16.0) add += pow(1.0 - xt / 16.0, 3.0) * (h1(frame + 3.0) + 0.5) * 0.5; } }
      else sh = ns; } }
  if (trackOn > 0.5 && float(line) >= H - trackRows) { float k = (float(line) - (H - trackRows)) / trackRows;
    sh += vn1(float(line) * 0.5 + h1(frame * 3.1 + seed) * H) * k * trackWave * 0.25;
    add += fbm1(x * 0.25 + h1(float(line) + frame) * 500.0, 1) * k * k * trackNoise;
    if (h2(vec2(floor(x / 6.0), float(line) + frame * 17.0)) > 1.0 - k * k * 0.06) add += 0.6; }
  float c = 0.0; for (int k = 0; k < 64; k++) { if (k >= nP) break; c += kt(3, k) * cs(x - sh - float(k), p.y); }
  o = vec4(c + add, 0.0, 0.0, 1.0);
}`;
// demodulación por muesca: Y = señal sin portadora; I/Q = (Y − compuesta) por la portadora inversa en x−1, x, x+1
const FS_N4 = HEAD + FIRF + `uniform sampler2D C; uniform vec2 pres; uniform float frame; uniform int nN;
out vec4 o;
float cmp(int x, int y){ return texelFetch(C, ivec2(clamp(x, 0, int(pres.x) - 1), y), 0).r; }
float yN(int x, int y){ float v = 0.0; for (int k = 0; k < 64; k++) { if (k >= nN) break; v += kt(4, k) * (x - k < 0 ? 0.0 : cmp(x - k, y)); } return v; }
float inv(int n){ return (n & 1) == 1 ? 0.0 : ((n & 2) == 2 ? 1.0 : -1.0); }
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy); int line = int(pres.y) - 1 - p.y; int xi = (int(frame) + (line << 1)) & 2;
  float yl = yN(p.x - 1, p.y), yc = yN(p.x, p.y), yr = yN(p.x + 1, p.y);
  float cl = yl - cmp(p.x - 1, p.y), cc = yc - cmp(p.x, p.y), cr = yr - cmp(p.x + 1, p.y);
  float I = cc * inv(p.x + xi) + 0.5 * (cl * inv(p.x - 1 + xi) + cr * inv(p.x + 1 + xi));
  float Q = cc * inv(p.x + xi + 3) + 0.5 * (cl * inv(p.x - 1 + xi + 3) + cr * inv(p.x + 1 + xi + 3));
  o = vec4(yc, I, Q, 1.0);
}`;
// filtros finales (emborronado, ringing, cinta VHS, croma de salida), onda de borde, ruidos, fase, pérdida de croma, mezcla vertical
const FS_N5 = HEAD + FIRF + `uniform sampler2D D; uniform vec2 pres; uniform float frame, seed, edge, edgeSpd, lumN, chrN, phase, phaseN, cdelay, loss, vblend, sat; uniform int nY, nI, nQ;
out vec4 o;
vec3 dat(float x, int y){ float x0 = floor(x), f = x - x0; int xa = clamp(int(x0), 0, int(pres.x) - 1), xb = clamp(int(x0) + 1, 0, int(pres.x) - 1);
  return mix(texelFetch(D, ivec2(xa, y), 0).rgb, texelFetch(D, ivec2(xb, y), 0).rgb, f); }
vec2 iqRow(float x, int y, float sh){ float I = 0.0, Q = 0.0;
  for (int k = 0; k < 64; k++) { if (k >= nI) break; I += kt(6, k) * dat(x - sh - cdelay - float(k), y).y; }
  for (int k = 0; k < 64; k++) { if (k >= nQ) break; Q += kt(7, k) * dat(x - sh - cdelay - float(k), y).z; } return vec2(I, Q); }
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy); int line = int(pres.y) - 1 - p.y; float x = float(p.x);
  float sh = edge > 0.0 ? (fbm1(float(line) * 0.05 + frame * edgeSpd * 0.05 + seed * 10.0, 2)) * edge * 6.0 : 0.0;
  float Y = 0.0; for (int k = 0; k < 64; k++) { if (k >= nY) break; Y += kt(5, k) * dat(x - sh - float(k), p.y).x; }
  vec2 iq = iqRow(x, p.y, sh);
  if (vblend > 0.5 && p.y < int(pres.y) - 1) iq = 0.5 * (iq + iqRow(x, p.y + 1, sh));
  float lr = h1(float(line) * 3.3 + frame * 2.9 + seed);
  Y += fbm1(x * 0.5 + lr * 777.0, 1) * lumN * 0.25;
  iq += vec2(fbm1(x * 0.05 + lr * 333.0, 2), fbm1(x * 0.05 + lr * 555.0, 2)) * chrN * 0.25;
  float ph = (phase + (h1(float(line) * 9.1 + frame * 4.3 + seed) - 0.5) * 2.0 * phaseN) * 6.2832; float c = cos(ph), s = sin(ph);
  iq = mat2(c, s, -s, c) * iq;
  if (h1(float(line) * 5.7 + frame * 13.1 + seed) < loss) iq = vec2(0.0);
  o = vec4(clamp(rgb(vec3(Y, iq * sat)), 0.0, 1.0), 1.0);
}`;
const FS_OUT = HEAD + `uniform sampler2D S; uniform vec2 res, pres; uniform float ntsc, blk; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / res; if (ntsc > 0.5) uv.y = (floor(uv.y * pres.y) + 0.5) / pres.y; o = vec4(max(texture(S, uv).rgb - blk, 0.0) / max(1.0 - blk, 0.05), 1.0); }`;

function hexc(h) { const n = parseInt((h || '#000000').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

export class Mesa2 {
  constructor(gl, R) {
    this.gl = gl; this.R = R;
    const c = fs => compile(gl, FULLSCREEN_VS, fs);
    this.pB = c(FS_B); this.pMix = c(FS_MIX); this.pN1 = c(FS_N1); this.pN2 = c(FS_N2); this.pN3 = c(FS_N3); this.pN4 = c(FS_N4); this.pN5 = c(FS_N5); this.pOut = c(FS_OUT);
    this.vidB = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.vidB);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.vbW = 1; this.vbH = 1; this.frame = 0; this.lt = 0; this.ringAcc = 0; this.head = 0; this.n = 0; this.kKey = '';
    this.dummyArr = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.dummyArr); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, 1, 1, 1);
    this.K = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.K);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, 64, 8, 0, gl.RED, gl.FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  }
  uploadB(el) { const gl = this.gl; if (!el || el.readyState < 2) return; gl.bindTexture(gl.TEXTURE_2D, this.vidB); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el); this.vbW = el.videoWidth || el.naturalWidth || 1; this.vbH = el.videoHeight || el.naturalHeight || 1; }
  T(W, H, key, fmt = 'RGBA8', filter) { const gl = this.gl, R = this.R; const t = this[key];
    if (t && t.w === W && t.h === H) return t; if (t) R.free(t);
    const f = { RGBA8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], RGBA16F: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] }[fmt];
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, f[0], W, H, 0, f[1], f[2], null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter || gl.LINEAR], [gl.TEXTURE_MAG_FILTER, filter || gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); return (this[key] = { t: tx, fb, w: W, h: H });
  }
  target(W, H) { return this.T(W, H, 'inT'); }
  ensureRing(W, H) {
    const gl = this.gl, L = 121, rH = 216, rW = Math.max(16, Math.round(rH * W / H));
    if (this.ring && this.ring.w === rW) return this.ring;
    if (this.ring) { gl.deleteTexture(this.ring.t); gl.deleteFramebuffer(this.ring.fb); }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, rW, rH, L);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    const fb = gl.createFramebuffer(); this.head = 0; this.filled = 0;
    return (this.ring = { t, fb, w: rW, h: rH, L });
  }
  // calcula los núcleos FIR a partir de los ajustes (solo cuando cambian)
  kernels(P) {
    const tape = Math.round(P.nTape ?? 2), hs = 1, rate = NTSC_RATE * hs;
    const key = [tape, P.nSharp, P.nSmear, P.nRing].join(',');
    if (key === this.kKey) return; this.kKey = key;
    const rows = [];
    rows[0] = impulse(notch(0.5, 2), 16);                                           // filtro de luma de entrada (Notch)
    rows[1] = impulse(butter(1300000, rate), 32, 2);                                // paso bajo de croma I (Full)
    rows[2] = impulse(butter(600000, rate), 48, 4);                                 // paso bajo de croma Q
    rows[3] = (P.nSharp ?? 1) ? impulse(withScale(lowpass(315000000 / 88 / 2, rate), -(P.nSharp ?? 1)), 24) : DELTA; // preénfasis
    rows[4] = impulse(notch(0.5, 2), 16);                                           // demodulación por muesca
    let y = (P.nSmear ?? 0.5) > 0 ? impulse(lowpass(Math.pow(2, -4 * (P.nSmear ?? 0.5)) * 0.25, hs), 32) : DELTA;
    if ((P.nRing ?? 0) > 0) y = conv(y, impulse(withScale(notch(0.45, 4), (P.nRing ?? 0) * 8), 48, 1));
    let ci = impulse(butter(1300000, rate), 32, 2), cq = impulse(butter(600000, rate), 48, 4);     // paso bajo de croma de salida
    if (TAPE[tape]) { const [lc, cc, cd] = TAPE[tape];
      y = conv(y, conv(impulse(butter(lc, rate), 24), conv(impulse(withScale(lowpass(lc, rate), -1.6), 16), impulse(withScale(butter(lc, rate), -0.5), 24))));
      const ch = impulse(butter(cc, rate), 64, cd); ci = conv(ch, ci); cq = conv(ch, cq); }
    rows[5] = y; rows[6] = ci; rows[7] = cq;
    const data = new Float32Array(64 * 8); this.nTaps = [];
    rows.forEach((r, i) => { let n = Math.min(64, r.length); while (n > 1 && Math.abs(r[n - 1]) < 1e-4) n--; this.nTaps[i] = n; for (let k = 0; k < n; k++) data[i * 64 + k] = r[k]; });
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.K); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 8, gl.RED, gl.FLOAT, data);
  }
  run(P, W, H, t, dst) {
    const gl = this.gl, R = this.R; const dt = Math.min(0.1, Math.max(0, t - (this.lt || t))); this.lt = t;
    gl.disable(gl.BLEND); this.frame++;
    const useFb = (P.w1amt || 0) > 0 || (P.w2amt || 0) > 0 || Math.round(P.m2src || 0) === 3;
    const ring = useFb ? this.ensureRing(W, H) : this.ring;
    const lay = sec => ring ? (this.head - 1 - Math.min(Math.max(0, this.filled - 1), Math.round((sec || 0) * 30)) + ring.L * 2) % ring.L : 0;
    // bus B (con estrobo y congelado)
    const bT = this.T(W, H, 'bT'), hold = 1 + Math.round((P.m2strobe || 0) * 11);
    if (!P.m2still && (this.n++ % hold === 0)) {
      const u = this.pB.u; gl.useProgram(this.pB.p); const src = Math.round(P.m2src || 0);
      const isCam = src === 1, vw = isCam ? R.vw : this.vbW, vh = isCam ? R.vh : this.vbH;
      const va = vw / vh, ca = W / H, fit = va > ca ? [(1 - va / ca) / 2, 0, va / ca, 1] : [0, (1 - ca / va) / 2, 1, ca / va];
      R.bind(0, isCam ? R.video : this.vidB, u.V); R.bind(1, this.mixT ? this.mixT.t : this.inT.t, u.RING0);
      gl.uniform2f(u.res, W, H); gl.uniform4fv(u.fit, fit); gl.uniform1f(u.src, src); gl.uniform1f(u.mirror, isCam && P.mirror ? 1 : 0); gl.uniform1f(u.t, t);
      gl.uniform1f(u.oFreq, P.m2oFreq ?? 8); gl.uniform1f(u.oSync, P.m2oSync ?? 0.3); gl.uniform1f(u.oOff, P.m2oOff ?? 0.1); gl.uniform1f(u.oRot, P.m2oRot ?? 0);
      gl.uniform1f(u.mos, P.m2mos || 0); gl.uniform1f(u.paint, P.m2paint || 0); gl.uniform1f(u.nega, P.m2nega ? 1 : 0); gl.uniform1f(u.mono, P.m2mono ? 1 : 0);
      if (src === 3 && ring) { // retardo como fuente B: copia la capa retrasada
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ring.fb); gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, ring.t, 0, lay(P.w2del ?? 1));
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, bT.fb); gl.blitFramebuffer(0, 0, ring.w, ring.h, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.LINEAR);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      } else R.quad(this.pB, bT, W, H);
    }
    // mezclador + realimentación
    const mixT = this.T(W, H, 'mixT');
    { const u = this.pMix.u; gl.useProgram(this.pMix.p);
      R.bind(0, this.inT.t, u.A); R.bind(1, bT.t, u.B);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, ring ? ring.t : this.dummyArr); gl.uniform1i(u.RING, 2);
      gl.uniform2f(u.res, W, H); gl.uniform1f(u.t, t);
      const f = (k, d) => gl.uniform1f(u[k], +(P[d[0]] ?? d[1]) || 0);
      f('mode', ['m2mode', 0]); f('tb', ['m2t', 0]); f('wipe', ['m2wipe', 4]); f('soft', ['m2soft', 0.02]); f('border', ['m2border', 0]);
      f('kthr', ['m2kthr', 0.35]); f('ksoft', ['m2ksoft', 0.05]); f('kinv', ['m2kinv', 0]); f('ksim', ['m2ksim', 0.3]); f('fade', ['m2fade', 0]); f('fadeW', ['m2fadeW', 0]);
      f('wmode', ['wmode', 0]); f('wthr', ['wthr', 0.4]); f('mirror', ['wmirror', 0]);
      gl.uniform3fv(u.bcol, hexc(P.m2bcol || '#ffffff')); gl.uniform3fv(u.kcol, hexc(P.m2kcol || '#00ff00'));
      gl.uniform1f(u.hasRing, ring && this.filled > 1 && useFb ? 1 : 0);
      gl.uniform1f(u.l1, lay(P.w1del)); gl.uniform1f(u.l2, lay(P.w2del)); gl.uniform1f(u.a1, useFb ? P.w1amt || 0 : 0); gl.uniform1f(u.a2, useFb ? P.w2amt || 0 : 0);
      gl.uniform4f(u.x1, P.w1zoom ?? 1, P.w1rot || 0, P.w1x || 0, P.w1y || 0); gl.uniform4f(u.x2, P.w2zoom ?? 1, P.w2rot || 0, P.w2x || 0, P.w2y || 0);
      gl.uniform3f(u.c1, P.w1hue || 0, P.w1sat ?? 1, P.w1bri ?? 1); gl.uniform3f(u.c2, P.w2hue || 0, P.w2sat ?? 1, P.w2bri ?? 1);
      R.quad(this.pMix, mixT, W, H); }
    // escribe el fotograma en la memoria de retardo (30 fotogramas por segundo, hasta 4 s)
    if (useFb && ring) { this.ringAcc += dt; if (this.ringAcc >= 1 / 31 || this.filled < 2) { this.ringAcc = 0;
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, ring.fb); gl.framebufferTextureLayer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, ring.t, 0, this.head);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, mixT.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, ring.w, ring.h, gl.COLOR_BUFFER_BIT, gl.LINEAR);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
      this.head = (this.head + 1) % ring.L; this.filled = Math.min(ring.L, (this.filled || 0) + 1); } }
    // señal NTSC/VHS
    let outSrc = mixT, pW = 0, pH = 0;
    if (P.ntsc) {
      this.kernels(P); pW = 720; pH = Math.round(P.nLines ?? 0) ? 480 : 240;
      const a = this.T(pW, pH, 'n1', 'RGBA16F', gl.NEAREST), b = this.T(pW, pH, 'n2', 'RGBA16F', gl.NEAREST), c = this.T(pW, pH, 'n3', 'RGBA16F', gl.NEAREST), d = this.T(pW, pH, 'n4', 'RGBA16F', gl.NEAREST), e = this.T(pW, pH, 'n5');
      const seed = (P.nSeed || 0) * 0.137, fr = this.frame, nt = this.nTaps, vs = pH / 240;
      let u = this.pN1.u; gl.useProgram(this.pN1.p); R.bind(0, mixT.t, u.S); gl.uniform2f(u.pres, pW, pH); R.quad(this.pN1, a, pW, pH);
      u = this.pN2.u; gl.useProgram(this.pN2.p); R.bind(0, a.t, u.Y); R.bind(1, this.K, u.K); gl.uniform2f(u.pres, pW, pH); gl.uniform1f(u.frame, fr);
      gl.uniform1f(u.compN, P.nComp ?? 0.05); gl.uniform1f(u.snow, (P.nSnow ?? 0.05) * 0.02); gl.uniform1f(u.snowAn, 0.5); gl.uniform1f(u.seed, seed);
      gl.uniform1i(u.nY, nt[0]); gl.uniform1i(u.nI, nt[1]); gl.uniform1i(u.nQ, nt[2]); R.quad(this.pN2, b, pW, pH);
      u = this.pN3.u; gl.useProgram(this.pN3.p); R.bind(0, b.t, u.C); R.bind(1, this.K, u.K); gl.uniform2f(u.pres, pW, pH); gl.uniform1f(u.frame, fr); gl.uniform1f(u.seed, seed);
      gl.uniform1f(u.headOn, (P.nHead ?? 0.5) > 0 ? 1 : 0); gl.uniform1f(u.headRows, 8 * vs); gl.uniform1f(u.headOff, 3 * vs); gl.uniform1f(u.headShift, (P.nHead ?? 0.5) * 144); gl.uniform1f(u.midPos, 0.95);
      gl.uniform1f(u.trackOn, (P.nTrack || 0) > 0 ? 1 : 0); gl.uniform1f(u.trackRows, (12 + 40 * (P.nTrack || 0)) * vs); gl.uniform1f(u.trackWave, 15 + 25 * (P.nTrack || 0)); gl.uniform1f(u.trackNoise, (P.nTrack || 0) * 0.5);
      gl.uniform1i(u.nP, nt[3]); R.quad(this.pN3, c, pW, pH);
      u = this.pN4.u; gl.useProgram(this.pN4.p); R.bind(0, c.t, u.C); R.bind(1, this.K, u.K); gl.uniform2f(u.pres, pW, pH); gl.uniform1f(u.frame, fr); gl.uniform1i(u.nN, nt[4]); R.quad(this.pN4, d, pW, pH);
      u = this.pN5.u; gl.useProgram(this.pN5.p); R.bind(0, d.t, u.D); R.bind(1, this.K, u.K); gl.uniform2f(u.pres, pW, pH); gl.uniform1f(u.frame, fr); gl.uniform1f(u.seed, seed);
      gl.uniform1f(u.edge, Math.round(P.nTape ?? 2) ? (P.nEdge ?? 0.5) : 0); gl.uniform1f(u.edgeSpd, 4); gl.uniform1f(u.lumN, P.nLumN ?? 0.01); gl.uniform1f(u.chrN, P.nChroma ?? 0.1);
      gl.uniform1f(u.phase, P.nPhase || 0); gl.uniform1f(u.phaseN, P.nPhaseN ?? 0.001); gl.uniform1f(u.cdelay, P.nDelay || 0); gl.uniform1f(u.loss, (P.nLoss || 0) * 0.02);
      gl.uniform1f(u.vblend, P.nVBlend ?? 1); gl.uniform1f(u.sat, P.nSat ?? 1);
      gl.uniform1i(u.nY, nt[5]); gl.uniform1i(u.nI, nt[6]); gl.uniform1i(u.nQ, nt[7]); R.quad(this.pN5, e, pW, pH);
      outSrc = e;
    }
    const u = this.pOut.u; gl.useProgram(this.pOut.p); R.bind(0, outSrc.t, u.S); gl.uniform2f(u.res, W, H); gl.uniform2f(u.pres, pW || W, pH || H); gl.uniform1f(u.ntsc, P.ntsc ? 1 : 0); gl.uniform1f(u.blk, dst ? 0 : P.black || 0);   // el negro, solo si es la última etapa
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null); gl.viewport(0, 0, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
