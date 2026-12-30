// VISUALES 2 · VECTOR 3D: modelos 3D y fotos recortadas hechos de partículas vectoriales (láminas, teselas, puntos y púas).
// La geometría sale de vec3dgeo.js (cortes exactos de la malla, en un Worker). Aquí cada partícula se dibuja como una pieza 3D
// con grosor: cara exterior con el canto encendido, lateral y tapa; todo con MSAA de 4 muestras y bordes por cobertura, así que
// el trazo es nítido a cualquier resolución. Encima: reflejo en el suelo, desenfoque de profundidad y cámara propia.
// Origen del modelo: la cabeza 3D o el .glb de Cara 3D, un .glb propio, una foto recortada (vec3dphoto.js) o los modelos de casa.
import { compile, FULLSCREEN_VS } from './depth.js';
import { buildVec, STRIDE } from './vec3dgeo.js';
import { MODELS, MODEL_LIST } from './vec3dmodels.js';
import { Pulso, VIAJA } from './luces.js';
import { CAB } from './cabeza-viva.js';

export const V3_STYLES = ['Láminas', 'Teselas', 'Puntos y púas'];
export const V3_DIRS = ['Horizontal', 'Vertical', 'Diagonal', 'Cada cara distinta', 'Mixta diagonal'];
export const V3_SRCS = [['auto', 'Auto'], ['cabeza', 'Cabeza 3D'], ['foto', 'Foto recortada'], ['glb', 'Modelo .glb'], ...MODEL_LIST];
// paradas del degradado cíclico. «Neón» está medida en las 11 imágenes de referencia (mediana de cada tono)
export const V3_PALS = {
  'Neón': ['#f2461a', '#f78a12', '#f0d41c', '#9ce41a', '#22e032', '#1ee89a', '#1fe0e6', '#23a2fa', '#2a55f5', '#5326ee', '#9a2cf2', '#e62cf0', '#f02296', '#f01d4a'],
  'Frío': ['#1a2cff', '#2a6cff', '#22b8ff', '#1ff0e0', '#5affc0', '#d8fff4', '#8ab4ff', '#6a4cff', '#a43cff'],
  'Fuego': ['#ff1a2a', '#ff4a10', '#ff8a10', '#ffd02a', '#fff2b0', '#ff9a3a', '#ff2a6a', '#b0105a'],
  'Ácido': ['#eaff1a', '#8aff1a', '#1aff5a', '#1affd0', '#f0fff0', '#ff1ae0', '#8a1aff', '#ff6a1a'],
  'Oro': ['#ffdf8a', '#f0a830', '#a85a14', '#f7c860', '#fff4d0', '#d88a24', '#7a3c10'],
  'Blanco': ['#ffffff', '#cfd6ff', '#9aa6d8', '#f0f4ff', '#d8dce8', '#ffffff'],
};
export const V3_PAL_NAMES = Object.keys(V3_PALS);
const hexc = h => { const n = parseInt((h || '#000000').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

const COMMON = `
const vec3 AX[5] = vec3[5](vec3(0.0, 1.0, 0.0), vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, 1.0), vec3(0.499, 0.779, -0.379), vec3(-0.499, 0.779, 0.379));
uniform mat4 M, VP; uniform vec3 eye, L; uniform float T, refl, yF, flat_;
uniform float wave, waveN, push, expl, build, spkH, dh;
uniform sampler2D SP; uniform float nSp;
float h11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h31(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
// deformación común a piezas y cuerpo: púas, onda, empuje por filas, explosión y construcción
const DEFORM = `
float gK;   // cuánto de «púa» hay en el punto (0..1), para el color
vec3 spike(vec3 p, float id){ gK = 0.0; if (id < -0.5 || nSp < 0.5) return p; vec4 a = texelFetch(SP, ivec2(0, int(id + 0.5)), 0), b = texelFetch(SP, ivec2(1, int(id + 0.5)), 0);
  float d = length(p - a.xyz) / b.w, q = clamp(1.0 - sqrt(d * d + 0.012) * 0.92, 0.0, 1.0); float k = q * q * (1.6 - 0.6 * q); gK = k;
  return p + b.xyz * k * a.w * spkH * (0.8 + 0.35 * sin(T * 1.7 + id * 2.4)); }
vec3 deform(vec3 p, vec3 n, float row, float rnd, float id){
  vec3 q = spike(p, id);
  if (wave > 0.0) q += n * wave * 0.09 * (sin(p.y * waveN * 6.2832 + T * 2.6 + p.x * 2.0) + 0.6 * sin(p.x * waveN * 4.1 - T * 1.9 + p.z * 3.0));
  if (push > 0.0) q += n * push * 0.3 * pow(vn(vec3(row * 23.0, T * 0.7, 3.0)), 2.0);
  if (expl > 0.0) { vec3 r = vec3(h11(rnd * 91.7), h11(rnd * 37.3 + 4.0), h11(rnd * 71.1 + 9.0)) - 0.5; q += (n * (0.3 + rnd) + r * 1.4) * expl * 0.8; }
  if (build < 1.0) { float k = clamp(build * 1.7 - (row * 0.5 + 0.5) * 0.45 - rnd * 0.25, 0.0, 1.0); k = 1.0 - pow(1.0 - k, 3.0); vec3 r = vec3(h11(rnd * 17.7) - 0.5, h11(rnd * 53.3) * 1.4 - 0.2, h11(rnd * 29.1) - 0.5); q += r * (1.0 - k) * 3.2; }
  return q; }`;
const VS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
layout(location=0) in vec4 a0; layout(location=1) in vec4 a1; layout(location=2) in vec4 a2; layout(location=3) in vec4 a3;
layout(location=4) in vec4 a4; layout(location=5) in vec4 a5; layout(location=6) in vec4 a6; layout(location=7) in vec4 a7;
uniform float style, duty, depth, tipL, slab, half_, solid, gap, hasTex, reveal; uniform sampler2D TX;
${COMMON}${DEFORM}
out vec4 vA;      // u, v, largo real, cara
out vec4 vB;      // arco, fila, azar, afilado
out vec3 vR, vN, vW; out vec3 vTx; out vec4 vC; out float vK;
void main(){
  int vid = gl_VertexID % 18, f = vid / 6, c = vid % 6; vec2 q = vec2(c == 1 || c == 2 || c == 4 ? 1.0 : 0.0, c == 2 || c == 4 || c == 5 ? 1.0 : 0.0);
  vec3 p0 = a0.xyz, p1 = a1.xyz, n0 = normalize(a4.xyz), n1 = normalize(a5.xyz); float tip0 = step(0.5, a4.w), tip1 = step(0.5, a5.w), tip = max(tip0, tip1), rnd = a3.z, row = a0.w;
  // puntas: el largo se decide aquí (unas filas salen más que otras)
  float tl = tipL * (0.35 + 1.3 * h11(rnd * 13.0 + row * 57.0)); if (tip0 > 0.5) p0 = p1 + (p0 - p1) * tl; if (tip1 > 0.5) p1 = p0 + (p1 - p0) * tl;
  vec3 up = normalize(a6.xyz); int ax = int(a6.w * 127.0 + 0.5);
  if (slab > 0.0 && ax < 5) { vec3 A = AX[ax]; vec3 m0 = n0 - A * dot(n0, A), m1 = n1 - A * dot(n1, A); if (dot(m0, m0) > 0.02) n0 = normalize(mix(n0, normalize(m0), slab)); if (dot(m1, m1) > 0.02) n1 = normalize(mix(n1, normalize(m1), slab)); up = normalize(mix(up, A * sign(dot(up, A) + 1e-4), slab)); }
  float len = length(p1 - p0); vec3 t = (p1 - p0) / max(len, 1e-5);
  float w = min(a3.x, mix(a3.x, dh * 1.02, slab)) * 0.5;
  vec3 N = normalize(mat3(M) * mix(n0, n1, 0.5)), wp = (M * vec4(mix(p0, p1, 0.5), 1.0)).xyz, E = normalize(eye - wp); if (refl > 0.5) E.y = -E.y;
  float lit = clamp(dot(N, L) * 0.6 + 0.4, 0.0, 1.0); vec3 tx = vec3(1.0); if (hasTex > 0.5) { tx = textureLod(TX, mix(a2.xy, a2.zw, 0.5), 2.0).rgb; lit *= 0.35 + 1.1 * dot(tx, vec3(0.3, 0.59, 0.11)); }
  float hw = w * (style > 1.5 ? 1.0 : style > 0.5 ? 1.0 - gap : duty * mix(1.0, 0.16 + 1.15 * lit, half_)), dp = depth;
  bool hide = tip > 0.5 && tipL < 0.02; if (solid > 0.5 && dot(N, E) < -0.35 && f == 0 && style < 1.5) hide = true; if (style > 1.5 && (f > 0 || dot(N, E) < -0.2)) hide = true;
  if (f > 0 && dp < 0.002) hide = true;
  float u = q.x, v = q.y * 2.0 - 1.0, in_ = 0.0; vec3 fn = mix(n0, n1, u);
  if (style > 0.5 && style < 1.5) { float g = gap * 0.35 * min(1.0, w / max(len, 1e-4) * 2.0); p0 += t * len * g; p1 -= t * len * g; }
  if (f == 1) { // lateral: el que mira a la cámara
    float s = sign(dot(mat3(M) * up, E) + 1e-4); in_ = q.y; v = s; fn = up * s; }
  else if (f == 2) { // tapa del extremo (solo en puntas romas y en teselas)
    float s = sign(dot(mat3(M) * t, E) + 1e-4); u = s * 0.5 + 0.5; v = q.x * 2.0 - 1.0; in_ = q.y; fn = t * s; bool end = style > 0.5 || (tip0 > 0.5 && u < 0.5) || (tip1 > 0.5 && u > 0.5); if (!end) hide = true; }
  float tp = tip0 > 0.5 ? 1.0 - u : tip1 > 0.5 ? u : 0.0, ws = hw * mix(1.0, 0.04, tp * tp * step(style, 0.5) * (1.0 - slab * 0.95));
  vec3 n = normalize(mix(n0, n1, u)), P = mix(p0, p1, u) + up * v * ws; float rr = style < 0.5 ? row * 7.3 : rnd;
  vec3 D = deform(P, n, row, style < 0.5 ? h11(floor(row * 400.0)) * 0.6 + rnd * 0.1 : rnd, a3.y); vK = gK;
  if (style > 1.5 && a3.y > -0.5) { vec3 d2 = deform(P + t * 0.004, n, row, rnd, a3.y) - D, d3 = deform(P + up * 0.004, n, row, rnd, a3.y) - D; vec3 nn = cross(d2, d3); nn *= sign(dot(nn, cross(t, up)) * dot(cross(t, up), n) + 1e-9) ; nn = dot(nn, n) < 0.0 && gK < 0.2 ? -nn : nn; n = normalize(nn + 1e-7); fn = n; D += n * 0.004; }
  D += n * (style < 0.5 ? dp * (0.75 - in_) : style < 1.5 ? 0.006 - dp * in_ : 0.0);
  vec4 W = M * vec4(D, 1.0); if (refl > 0.5) { W.y = 2.0 * yF - W.y; W.x += (sin(W.y * 34.0 + T * 2.3) + 0.6 * sin(W.y * 71.0 - T * 3.1)) * 0.012; }
  vA = vec4(u, v, len, float(f) + in_ * 0.5); vB = vec4(a1.w + (tip0 > 0.5 ? (u - 1.0) * len + 0.1 : u * len), row, rnd, tp); vR = P; vN = mat3(M) * fn; vW = W.xyz; vTx = tx; vC = a7;
  gl_Position = hide || reveal < h11(rnd * 7.0 + 0.3) * 0.999 ? vec4(2.0, 2.0, 2.0, 1.0) : VP * W;
  if (f == 0 && style < 0.5) vA.z = hw;
  if (style > 0.5) vA.z = ws / max(len, 1e-5) * 2.0; }`;
const COLOR = `
uniform sampler2D RP; uniform float cH, cX, cN, cF, cSt, cP, shade, rim, bright, sweep, sweepP, real_;
uniform vec2 fadeY; float fadeB(vec3 r){ return fadeY.y > 0.0 ? smoothstep(fadeY.x, fadeY.x + fadeY.y, r.y) : 1.0; }
vec3 ramp(float h){ return texture(RP, vec2(h, 0.5)).rgb; }
// tono de cada punto: altura, franjas a lo ancho, manchas de ruido y salto por cara; «escalones» lo parte en bandas
float hueAt(vec3 r, vec3 n, float row, float rnd){
  float lat = flat_ > 0.5 ? dot(r, normalize(vec3(n.z, 0.0, -n.x) + vec3(1e-4, 0.0, 0.0))) : atan(r.x, r.z) * 0.36;
  vec3 fk = flat_ > 0.5 ? floor(n * 1.6 + 0.5) : n * 0.8; float nz = vn(r * 1.15 + vec3(7.0, 1.0, T * 0.05)) - 0.5 + 0.45 * (vn(r * 2.9 + 3.0) - 0.5);
  float x = lat * 2.0; if (cSt > 0.0) { float k = 3.6, j = x * k + (vn(vec3(row * 60.0, 2.0, 1.0)) - 0.5) * 0.5 * step(0.5, flat_); float b = floor(j); x = mix(x, (b + h11(b + 31.0) * 1.1) / k * 1.25, cSt); }
  return cP + r.y * 0.5 * cH + x * 0.5 * cX + nz * cN + dot(fk, vec3(0.31, 0.17, 0.55)) * cF; }
float lightOf(vec3 N, vec3 W){ vec3 n = normalize(N); float d = clamp(dot(n, L) * 0.62 + 0.38, 0.0, 1.0); d = d * d * 1.25; float s = 1.0; if (sweep > 0.0) s += sweep * 3.0 * exp(-(W.y - sweepP) * (W.y - sweepP) * 49.0); return mix(1.0, d, shade) * s; }`;
const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
in vec4 vA, vB; in vec3 vR, vN, vW, vTx; in vec4 vC; in float vK;
uniform float style, dash, dashL, twist, edgeA, fill, white, see, tone, dotS, thread, fog, lph, luz;
${COMMON}${COLOR}${VIAJA}
out vec4 o;
void main(){
  float wpx = smoothstep(3.0, 11.0, 2.0 / max(fwidth(vA.y), 1e-4)), wh = white * wpx; float f = floor(vA.w + 0.01), in_ = (vA.w - f) * 2.0, v = vA.y, u = vA.x, av = fwidth(v), row = vB.y, rnd = vB.z, a = 1.0;
  vec3 N = normalize(vN), E = normalize(eye - vW), cRef = normalize(transpose(mat3(M)) * N); float lt = lightOf(N, vW), back = 1.0;
  if (f < 0.5 && dot(N, E) < 0.0) back = see * 0.75;
  float h = hueAt(vR, cRef, row, rnd); vec3 base = ramp(h), col;
  if (style < 0.5) { // ---------- láminas
    float hw = 1.0, s = vB.x;
    if (dash > 0.0) { float l = dashL * (0.6 + 0.9 * h11(row * 311.0)), x = s / l + h11(row * 97.0) * 9.0, id = floor(x), fr = fract(x), g = dash * (0.12 + 0.75 * h11(id * 1.7 + row * 531.0)); float q = abs(fr - 0.5) / (0.5 * (1.0 - g)); hw = q < 1.0 ? pow(1.0 - pow(q, 5.0), 0.6) : 0.0; base = ramp(h + (h11(id + row * 77.0) - 0.5) * 0.12 * dash); }
    float tw = 0.0; if (twist > 0.0) { float x = s * 9.0 + v * 0.42 + h11(floor(row * 200.0)) * 0.4; tw = fract(x); float sc = smoothstep(0.0, 0.2, tw) * (1.0 - smoothstep(0.82, 1.0, tw)); hw = mix(hw, hw * (0.62 + 0.4 * tw), twist); lt *= mix(1.0, 0.18 + 1.15 * sc * (0.45 + 0.75 * tw), twist); base = mix(base, ramp(h + 0.05 * tw), twist); }
    if (f < 0.5) { a = clamp((hw - abs(v)) / max(av, 1e-4) + 0.5, 0.0, 1.0); float ew = max(0.16, av * 1.25), e = smoothstep(hw - ew - av, hw - ew * 0.5, abs(v));
      col = base * lt * fill * (0.82 + 0.18 * (1.0 - v * v)); vec3 ec = mix(base, vec3(1.0), wh) * (0.3 + 0.95 * lt); col = mix(col, ec * 1.12, e * edgeA * (0.35 + 0.65 * wpx)); }
    else { float ed = exp(-in_ * 5.0); col = base * lt * mix(0.16, 0.95, ed); col = mix(col, mix(base, vec3(1.0), wh) * (0.3 + 0.95 * lt), edgeA * smoothstep(max(0.07, fwidth(in_) * 1.5), 0.0, in_)); if (dash > 0.02) a = 0.0; if (f > 1.5) col = mix(base, vec3(1.0), white * 0.3) * (0.45 + 0.6 * lt) * (0.6 + 0.4 * smoothstep(0.72, 1.0, abs(v))); } }
  else if (style < 1.5) { // ---------- teselas: cada pieza en dos tonos, arriba oscura y abajo encendida, con junta y brillo
    vec3 R = reflect(-E, N); float sp = pow(max(dot(R, L), 0.0), 18.0), k = v * 0.5 + 0.5, au = fwidth(u);
    float cutY = 0.5 + 0.16 * (h11(rnd * 37.0) - 0.5), tt = smoothstep(cutY - 0.06 - av * 0.25, cutY + 0.06 + av * 0.25, k);
    vec3 hi = ramp(h + 0.045 * tone) * (0.88 + 0.3 * h11(rnd * 91.0)), lo = ramp(h - 0.06 * tone) * mix(1.0, 0.34, tone); col = mix(hi * (0.78 + 0.35 * k / cutY), lo * (0.85 + 0.5 * (1.0 - k)), tt);
    col *= lt * fill * 1.1; col += (sp * 0.75 + 0.1 * pow(1.0 - clamp(dot(N, E), 0.0, 1.0), 3.0)) * mix(base, vec3(1.0), 0.6) * shade;
    if (f < 0.5) { float bx = smoothstep(0.0, 0.07 + au, u) * smoothstep(0.0, 0.07 + au, 1.0 - u), by = smoothstep(0.0, 0.1 + av, 1.0 - abs(v)); float e = 1.0 - min(bx, by); col = mix(col, mix(base, vec3(1.0), white) * (0.2 + lt), e * edgeA * 0.6); } else col *= mix(0.6, 0.12, in_); }
  else { // ---------- puntos: cápsula de luz que se estira con la superficie + hilo fino que une la fila
    vec2 q = vec2((u - 0.5) * 2.0, v); float asp = vA.z; vec2 m = q * vec2(1.0, asp) ; float st = clamp(length(dFdx(vR)) , 0.0, 1.0);
    float li = clamp(lt, 0.0, 1.4), R = dotS * mix(0.95, 0.5, smoothstep(0.15, 0.8, li)) * (1.0 + 0.25 * vK), d = length(q * vec2(1.0, 1.0)) - R, ad = fwidth(d); a = clamp(0.5 - d / max(ad, 1e-4), 0.0, 1.0);
    float ring = smoothstep(-R, -R * 0.35, d); vec3 dark = ramp(h + 0.03) * (0.5 + 0.5 * li), lite = mix(base, vec3(1.0), 0.45 + 0.5 * white); col = mix(dark * 1.35, lite * (0.7 + 0.5 * li), smoothstep(0.2, 0.65, li)); col *= 0.72 + 0.36 * ring;
    float ta = clamp(0.5 - (abs(v) - 0.09 - 0.1 * vK) / max(av, 1e-4), 0.0, 1.0) * thread * (0.25 + 0.9 * smoothstep(0.05, 0.5, vK)); if (ta > a) { a = ta; col = mix(base, vec3(1.0), 0.35) * (0.35 + 0.7 * li); } }
  // luz que recorre cada fila (láminas y puntos) o salta de tesela en tesela, cada una a su velocidad: el modelo casi no se mueve
  if (luz > 0.0) { float lz; if (style < 0.5) lz = viaja(floor(row * 400.0), fract(vB.x * 0.22 + h11(row * 31.0)), lph, 2.0, 0.018);
    else if (style < 1.5) { float ph1 = fract(lph * (0.25 + 0.6 * h11(rnd * 53.0)) + h11(rnd * 19.0) * 7.0); lz = exp(-ph1 * 7.0) * step(0.6, h11(rnd * 77.0 + 3.0)) * 0.55; }
    else lz = viaja(floor(row * 400.0), fract(atan(vR.x, vR.z) / 6.2832 + 0.5 + h11(row * 31.0)), lph, 3.0, 0.02);
    col = col * (style < 1.5 ? 0.8 : 0.55 + 0.6 * h11(rnd * 33.0 + u * 0.0)) + mix(base, vec3(1.0), 0.5) * lz * luz * (f < 0.5 ? 1.0 : 0.35); }
  col = max(mix(vec3(dot(col, vec3(0.3, 0.59, 0.11))), col, 1.22), 0.0); col *= bright * back * fadeB(vR); if (vC.r + vC.g + vC.b < 2.99) col *= mix(vec3(1.0), vC.rgb * 1.5, real_);
  if (real_ > 0.0) { float y = dot(vTx, vec3(0.3, 0.59, 0.11)); col *= mix(1.0, 0.18 + 1.5 * y, real_); }
  float r = pow(1.0 - clamp(dot(N, E), 0.0, 1.0), 3.0); col += base * r * rim * 0.5;
  if (refl > 0.5) { float d = (yF - vW.y); if (d < 0.0) discard; col *= refl * 0.01 * 100.0 * exp(-d * 1.5) * 0.55 * (0.75 + 0.25 * sin(vW.y * 90.0 + T * 2.0 + sin(vW.x * 9.0))); }
  if (a < 0.02) discard; o = vec4(col, a); }`;
// cuerpo: la malla del modelo, un poco encogida. Negro (tapa lo de detrás) o piel iridiscente (puntos), con la foto si la hay
const VS_B = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aU; layout(location=3) in float aS; layout(location=4) in vec4 aC;
uniform float inset;
${COMMON}${DEFORM}
out vec3 vR, vN, vW; out vec2 vU; out vec4 vC; out float vK;
void main(){ vec3 n = normalize(aN), D = deform(aP, n, aP.y * 0.5, 0.5, aS); float k = gK; vec3 nn = n;
  if (aS > -0.5 && nSp > 0.5) { vec3 t = normalize(cross(n, abs(n.y) < 0.9 ? vec3(0, 1, 0) : vec3(1, 0, 0))), b = cross(n, t); vec3 d1 = deform(aP + t * 0.006, n, aP.y * 0.5, 0.5, aS) - D, d2 = deform(aP + b * 0.006, n, aP.y * 0.5, 0.5, aS) - D; nn = normalize(cross(d1, d2) + n * 1e-5); }
  vK = k; D -= n * inset; vec4 W = M * vec4(D, 1.0); if (refl > 0.5) { W.y = 2.0 * yF - W.y; W.x += (sin(W.y * 34.0 + T * 2.3) + 0.6 * sin(W.y * 71.0 - T * 3.1)) * 0.012; }
  vR = aP; vN = mat3(M) * nn; vW = W.xyz; vU = aU; vC = aC; gl_Position = VP * W; }`;
const FS_B = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
in vec3 vR, vN, vW; in vec2 vU; in vec4 vC; in float vK; uniform sampler2D TX; uniform float style, hasTex, body;
${COMMON}${COLOR}
out vec4 o;
void main(){ vec3 N = normalize(vN), E = normalize(eye - vW); if (dot(N, E) < 0.0 && refl < 0.5) N = -N; vec3 cRef = normalize(transpose(mat3(M)) * N); float lt = lightOf(N, vW), h = hueAt(vR, cRef, vR.y * 0.5, 0.5) + vK * 0.22; vec3 base = ramp(h), col;
  if (style > 1.5) { float d = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0); col = base * mix(0.9, smoothstep(0.12, 0.85, d) * 1.05, shade) * (0.75 + 0.25 * lt); col += pow(max(dot(reflect(-E, N), L), 0.0), 22.0) * 0.35 * mix(base, vec3(1.0), 0.5); col *= body; }
  else col = base * lt * body * 0.5;
  if (hasTex > 0.5) { vec3 t = texture(TX, vU).rgb; float y = dot(t, vec3(0.3, 0.59, 0.11)); if (style > 1.5) col *= mix(1.0, 0.15 + 1.6 * y, real_); else col += mix(vec3(y), t, 0.55) * mix(vec3(1.0), base * 1.6, 0.6) * real_ * 0.42 * lt; }
  col += base * pow(1.0 - clamp(dot(N, E), 0.0, 1.0), 3.0) * rim * 0.35 * step(1.5, style); col *= bright * fadeB(vR);
  if (refl > 0.5) { float d = (yF - vW.y); if (d < 0.0) discard; col *= refl * exp(-d * 1.5) * 0.55; }
  o = vec4(col, 1.0); }`;
// acabado: fondo, desenfoque según la distancia al plano de enfoque
const FS_OUT = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D S, Z; uniform vec2 res; uniform float dof, foc, bgK, nearZ, farZ; uniform vec3 bg0, bg1; out vec4 o;
float lin(float z){ float n = z * 2.0 - 1.0; return 2.0 * nearZ * farZ / (farZ + nearZ - n * (farZ - nearZ)); }
void main(){ vec2 uv = gl_FragCoord.xy / res; vec4 c = texture(S, uv);
  if (dof > 0.0) { float z = lin(texture(Z, uv).r), co = clamp(abs(z - foc) * dof * 0.0045, 0.0, 0.009); vec4 s = c; float w = 1.0; for (int i = 0; i < 28; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 28.0); vec2 d = vec2(cos(a), sin(a)) * r; float zz = lin(texture(Z, uv + d * 0.008 * vec2(res.y / res.x, 1.0)).r), c2 = clamp(abs(min(zz, farZ) - foc) * dof * 0.0045, 0.0, 0.009), m = zz > farZ * 0.9 ? co : max(co, zz < z ? c2 : 0.0); vec4 q = texture(S, uv + d * m * vec2(res.y / res.x, 1.0)); s += q; w += 1.0; } c = s / w; }
  vec3 bg = mix(bg1, bg0, smoothstep(0.0, 0.85, length((uv - vec2(0.5, 0.0)) * vec2(0.8, 1.0)))) * bgK; o = vec4(c.rgb + bg * (1.0 - c.a), 1.0); }`;

const mul = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; r[i * 4 + j] = s; } return r; };
// el Worker solo trabaja al cambiar de modelo o de corte y se quedaba con unos 100 MB: a los 15 s sin encargos se cierra y se abre otro cuando haga falta
let wFin = 0, ULT = null; let worker = null, wSeq = 0; const wWait = new Map();
function askWorker(msg, transfer = []) { // si el navegador no deja crear el Worker, se calcula aquí mismo
  if (worker === null) { try { worker = new Worker(new URL('./vec3dworker.js', import.meta.url), { type: 'module' }); worker.onmessage = e => { const w = wWait.get(e.data.id); wWait.delete(e.data.id); if (w) e.data.err ? w[1](new Error(e.data.err)) : w[0](e.data.g); }; worker.onerror = () => { worker = false; for (const w of wWait.values()) w[1](new Error('Worker')); wWait.clear(); }; } catch { worker = false; } }
  if (!worker) return Promise.resolve().then(() => buildVec(msg.name ? MODELS[msg.name]() : msg.mesh, msg.opt));
  clearTimeout(wFin); return new Promise((ok, ko) => { const id = ++wSeq; wWait.set(id, [ok, ko]); worker.postMessage({ ...msg, id }, transfer); }).finally(() => { clearTimeout(wFin); wFin = setTimeout(() => { if (worker && !wWait.size) { worker.terminate(); worker = null; } }, 4000); }).catch(e => { if (e.message === 'Worker') return buildVec(msg.name ? MODELS[msg.name]() : msg.mesh, msg.opt); throw e; }); }

// modelos que pone el usuario: los comparten todas las capas
export const V3 = { photo: null, glb: null, status: '', busy: false, onStatus: null, photoFrom: null, depthFn: null };
export async function v3SetPhoto(src) { if (V3.busy) { V3.next = src; return; } V3.busy = true; const st = t => { V3.status = t; V3.onStatus && V3.onStatus(t); };
  try { const { photoModel } = await import('./vec3dphoto.js'); const r = await photoModel(src, { depthFn: V3.depthFn, status: st }); V3.photo = { ...r, key: 'f' + (++wSeq) }; V3.photoFrom = src; } catch (e) { console.warn('Foto a 3D', e); st('No he podido recortar esa foto: ' + (e.message || e)); V3.photoFrom = src; }
  V3.busy = false; if (V3.next) { const n = V3.next; V3.next = null; return v3SetPhoto(n); } }
export async function v3SetGLB(blob) { const { parseGLB } = await import('./glb.js'); const g = await parseGLB(await blob.arrayBuffer()); let tex = null; if (g.image) { const b = await createImageBitmap(g.image); tex = document.createElement('canvas'); tex.width = Math.min(2048, b.width); tex.height = Math.min(2048, b.height); tex.getContext('2d').drawImage(b, 0, 0, tex.width, tex.height); }
  // ¿caras planas (casas, edificios) o superficie suave? Se mira si los vecinos comparten la normal
  const T = g.idx.length / 3, flat = T < 6000; V3.glb = { mesh: { pos: g.pos, nrm: g.nrm, uv: g.uv, idx: g.idx, col: g.col, flat }, tex, key: 'g' + (++wSeq), tris: T }; return V3.glb; }

// de la cabeza (cabeza-viva.js), hasta el cuello: los hombros se quitan (1 = de la frente a la barbilla). Se calcula una vez por cara, en el primer momento con la boca casi cerrada
let laCab = null; function mallaCab() { const k = [CAB.ver, quienCab(), CAB.visto > 30, posada()].join('|'), m = laCab?.k === k ? null : CAB.malla(); if (!m || (CAB.boca > 0.12 && laCab?.q === quienCab())) return laCab; const P = m.pos, o = []; for (let t = 0; t < m.idx.length; t += 3) { let ok = true; for (let k = 0; k < 3; k++) { const i = m.idx[t + k] * 3; if (P[i + 1] < -1.12 + P[i + 2] * 0.22 || (P[i + 1] < -0.78 && Math.abs(P[i]) > 0.52)) ok = false; } if (ok) o.push(m.idx[t], m.idx[t + 1], m.idx[t + 2]); } return (laCab = { k, q: quienCab(), key: 'h' + (++wSeq), mesh: { pos: P.slice(), nrm: m.nrm.slice(), uv: null, idx: new Uint32Array(o), flat: false } }); }
// aquí la cabeza es una figura quieta: en cuanto está bien vista se deja de mover, y a los 6 s se sueltan ella y el detector de caras (memoria.js). Se vuelve a pedir si se elige otra cara o llega una cámara
const quienCab = () => CAB.cara + '|' + CAB.fija, posada = () => !!CAB.be && !CAB.cara && CAB.nu > (CAB.nu0 || 0) + 30;   // posada: la forma de una cara guardada tarda un poco en llegar entera
function cabeza3D(R, P) { const s = !!P.srcEl; if (laCab?.fin && laCab.q === quienCab() && (laCab.s === s || !s || CAB.cara || CAB.fija)) return laCab; if (!CAB.paso(R, { src: P.srcEl, espejo: P.mirror, lv: P.lv })) return laCab; const c = mallaCab(); if (c && CAB.puesta === CAB.cara) { c.fin = !!CAB.cara || (CAB.fija ? posada() : CAB.visto > 34 || !s && (posada() || !CAB.be && CAB.nu > 60)); c.s = s; } return c; }
export class Vector3D {
  constructor(gl, R) { this.gl = gl; this.R = R; this.p = compile(gl, VS, FS); this.pB = compile(gl, VS_B, FS_B); this.pO = compile(gl, FULLSCREEN_VS, FS_OUT); this.qv = gl.createVertexArray();
    this.ang = 0; this.orb = 0; this.lt = 0; this.geo = null; this.key = ''; this.tex = this.mkTex(gl.LINEAR_MIPMAP_LINEAR); this.rp = this.mkTex(gl.LINEAR, gl.REPEAT); this.sp = this.mkTex(gl.NEAREST); this.pal = ''; this.buildT = 0; this.reveal = 1;
    this.smp = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); }
  mkTex(f, wr) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255])); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f === gl.NEAREST ? f : gl.LINEAR], [gl.TEXTURE_WRAP_S, wr || gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
  // de dónde sale el modelo: lo que se pida o, en Auto, la foto de la capa o el modelo del preset
  source(P) { let s = P.v3Src || 'auto'; const el = P.srcEl, isImg = el && el.tagName === 'IMG';
    if (s === 'auto') { s = isImg ? 'foto' : P.v3Model || 'casa'; }
    if (s === 'foto') { if (isImg && V3.photoFrom !== el && !V3.busy && (P.v3Src || 'auto') === 'auto') v3SetPhoto(el); if (V3.photo) return { key: V3.photo.key, mesh: V3.photo.mesh, tex: V3.photo.tex, photo: true }; if (V3.busy) return null; s = P.v3Model || 'casa'; }
    if (s === 'glb') { if (V3.glb) return { key: V3.glb.key, mesh: V3.glb.mesh, tex: V3.glb.tex }; s = P.v3Model || 'casa'; }
    if (s === 'cabeza') { const c = cabeza3D(this.R, P); return c ? { key: c.key, mesh: c.mesh, tex: null, head: true } : null; }
    return { key: s, name: s }; }
  ensure(P) { const S = this.source(P); if (!S) return; const st = Math.round(P.v3Style || 0), i = v => Math.round(v * 100) / 100;
    const opt = { style: st, rows: Math.round(P.v3Rows ?? 64), dir: Math.round(P.v3Dir || 0), warp: i(P.v3Warp || 0), aspect: i(P.v3Asp ?? 1.9), spikes: Math.round(P.v3Spk ?? 0), spikeR: i(P.v3SpkR ?? 0.13), zone: i(P.v3SpkZ ?? 0.5), seed: 1 };
    const key = S.key + JSON.stringify(opt); if (key === this.key || this.pending === key) return; const now = performance.now(); if (key !== this.want) { this.want = key; this.wantT = now; } if (this.geo && now - this.wantT < 130 || this.loading) return;   // mientras se mueve un mando no se recalcula en cada paso
    if (ULT && ULT.key === key) { this.pon(ULT.g, S, key, st); this.reveal = 1; return; }   // el último sigue a mano: al volver sale en el acto
    this.pending = key; this.loading = true; const mesh = S.mesh ? { pos: Float32Array.from(S.mesh.pos), nrm: S.mesh.nrm ? Float32Array.from(S.mesh.nrm) : null, uv: S.mesh.uv ? Float32Array.from(S.mesh.uv) : null, idx: Uint32Array.from(S.mesh.idx), col: S.mesh.col ? Float32Array.from(S.mesh.col) : null, flat: S.mesh.flat } : null;
    askWorker({ name: S.name, mesh, key: S.key, opt }).then(g => { let n = g.inst.byteLength || 0; for (const k in g.base) n += g.base[k]?.byteLength || 0; ULT = n < 16e6 ? { key, g } : null; if (this.fin) return; this.R.mem.con('v3d', () => this.pon(g, S, key, st)); }).catch(e => { console.warn('Vector 3D', e); this.key = key; }).finally(() => { this.loading = false; this.pending = null; }); }
  pon(g, S, key, st) { this.upload(g); if (this.srcKey !== S.key) { this.srcKey = S.key; this.upTex(S.tex); this.reveal = 0; } this.key = key; this.kind = S; this.st = st; }
  recuerda() { return { ang: this.ang, orb: this.orb }; }
  cierra() { this.fin = true; }
  upTex(cv) { const gl = this.gl; this.hasTex = !!cv; if (!cv) return; gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); }
  upload(g) { const gl = this.gl; if (!this.vao) { this.vao = gl.createVertexArray(); this.ib = gl.createBuffer(); this.bvao = gl.createVertexArray(); this.bb = [0, 1, 2, 3, 4].map(() => gl.createBuffer()); this.bi = gl.createBuffer(); }
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); gl.bufferData(gl.ARRAY_BUFFER, g.inst, gl.STATIC_DRAW); for (let k = 0; k < 8; k++) { gl.enableVertexAttribArray(k); if (k < 4) gl.vertexAttribPointer(k, 4, gl.FLOAT, false, STRIDE, k * 16); else gl.vertexAttribPointer(k, 4, k < 7 ? gl.BYTE : gl.UNSIGNED_BYTE, true, STRIDE, 64 + (k - 4) * 4); gl.vertexAttribDivisor(k, 1); }
    const b = g.base; gl.bindVertexArray(this.bvao); const at = (k, a, n) => { if (!a) { gl.disableVertexAttribArray(k); k === 3 ? gl.vertexAttrib1f(k, -1) : gl.vertexAttrib4f(k, 1, 1, 1, 1); return; } gl.bindBuffer(gl.ARRAY_BUFFER, this.bb[k]); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, 0, 0); };
    at(0, b.pos, 3); at(1, b.nrm, 3); at(2, b.uv, 2); at(3, b.spk, 1); at(4, b.col, 4); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, b.idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
    if (g.nSpk) { gl.bindTexture(gl.TEXTURE_2D, this.sp); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 2, g.nSpk, 0, gl.RGBA, gl.FLOAT, g.spikes.subarray(0, g.nSpk * 8)); }
    this.geo = { n: g.n, nIdx: b.idx.length, dh: g.dh, flat: g.flat, nSpk: g.nSpk, box: g.box, hasSpk: !!b.spk, hasCol: !!b.col }; }
  palette(name) { if (this.pal === name) return; this.pal = name; const c = (V3_PALS[name] || V3_PALS['Neón']).map(hexc), n = c.length, d = new Uint8Array(256 * 4); for (let i = 0; i < 256; i++) { const x = i / 256 * n, k = Math.floor(x), f = x - k, s = f * f * (3 - 2 * f), a = c[k % n], b = c[(k + 1) % n]; for (let q = 0; q < 3; q++) d[i * 4 + q] = Math.round(255 * Math.sqrt(a[q] * a[q] * (1 - s) + b[q] * b[q] * s)); d[i * 4 + 3] = 255; }
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.rp); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); }
  targets(W, H) { const t = this.tg; if (t && t.W === W && t.H === H) return t; const gl = this.gl; if (t) { gl.deleteFramebuffer(t.ms); gl.deleteFramebuffer(t.fb); gl.deleteRenderbuffer(t.rc); gl.deleteRenderbuffer(t.rd); gl.deleteTexture(t.c); gl.deleteTexture(t.z); }
    const rc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.smp, gl.RGBA8, W, H); const rd = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.smp, gl.DEPTH_COMPONENT24, W, H);
    const ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rc); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rd);
    const mk = (i, f, ty, flt) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, W, H, 0, f, ty, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, flt], [gl.TEXTURE_MAG_FILTER, flt], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };
    const c = mk(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR), z = mk(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, z, 0); return this.tg = { W, H, ms, rc, rd, c, z, fb }; }
  camera(P, W, H, dt, t) { const D = Math.PI / 180, ph = this.kind && this.kind.photo, full = P.v3Full, sw = ph && !full ? Math.max(38, P.v3Swing || 0) : P.v3Swing || 0; (this.pu ||= new Pulso()).paso(t, P.lv, P.v3LuzV ?? 1, 1); this.ang += (P.v3Spin ?? 18) * 0.55 * dt; this.orb += (P.v3Orb || 0) * dt;
    const cf = this.R.camFx ? this.R.camFx(P, t) : null; const yaw = ((P.v3Yaw || 0) * (ph ? 0.35 : 1) + (sw > 0 ? sw * Math.sin(this.ang * D * 1.6) : this.ang)) * D, tilt = (P.v3Tilt || 0) * D, sway = P.v3Sway ?? 1;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(tilt), sx = Math.sin(tilt), M = mul(new Float32Array([1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1]), new Float32Array([cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1]));
    const fov = (P.v3Fov ?? 32) * D, asp = W / H, hf = Math.atan(Math.tan(fov / 2) * Math.min(1, asp * (ph ? 1 : 0.92))), dist = (ph ? 1.02 : 1.2) / Math.sin(hf) / Math.max(0.2, P.v3Zoom ?? 1) / (cf ? cf.z : 1), az = this.orb * D + 0.1 * Math.sin(t * 0.31) * sway + (cf ? cf.yaw * 0.6 : 0), el = ((ph ? (P.v3Elev ?? 14) * 0.3 : P.v3Elev ?? 14) + 5 * Math.sin(t * 0.23 + 1) * sway) * D + (cf ? cf.pit * 0.6 : 0);
    const eye = [Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist], f = eye.map(v => v / dist), r = [Math.cos(az), 0, -Math.sin(az)], u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]], dot = a => -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]);
    const V = new Float32Array([r[0], u[0], f[0], 0, r[1], u[1], f[1], 0, r[2], u[2], f[2], 0, dot(r), dot(u), dot(f), 1]), k = 1 / Math.tan(fov / 2), n = Math.max(0.05, dist - 4), fa = dist + 6, y = (P.v3Y || 0) + (P.v3Refl > 0.01 ? 0.16 : 0), Pm = new Float32Array([k / asp, 0, 0, 0, 0, k, 0, 0, cf ? cf.x * 2 : 0, -y + (cf ? cf.y * 2 : 0), -(fa + n) / (fa - n), -1, 0, 0, -2 * fa * n / (fa - n), 0]);
    // la luz va con la cámara, así el modelo siempre tiene una cara encendida y otra en sombra
    const la = (P.v3LAz ?? -35) * D, le = (P.v3LEl ?? 35) * D, l = [Math.sin(la) * Math.cos(le), Math.sin(le), Math.cos(la) * Math.cos(le)], L = [0, 1, 2].map(c => r[c] * l[0] + u[c] * l[1] + f[c] * l[2]); return { M, VP: mul(Pm, V), eye, L, dist, n, fa }; }
  draw(P, W, H, t, outT) {
    const gl = this.gl, dr = Math.min(0.4, Math.max(0, t - (this.lt || t))), dt = Math.min(0.1, dr); this.lt = t; this.ensure(P); this.palette(P.v3Pal || 'Neón');
    if (!this.geo) { this.R.aguarda(outT, W, H); return; }
    const G = this.geo, C = this.camera(P, W, H, dt, t), tg = this.targets(W, H), st = this.st, see = P.v3See || 0, solid = see < 0.02; this.reveal = Math.min(1, this.reveal + dr * 0.9);
    // «Construcción»: 1 = quieto y completo; por debajo, se desmonta. Con ciclo, se monta y desmonta solo
    let bld = Math.max(0, Math.min(1, P.v3Build ?? 1)); if (this.reveal < 1) bld = Math.min(bld, this.reveal); if ((P.v3Cycle || 0) > 0.01) { const c = (t * 0.08 * P.v3Cycle * 4) % 1; bld = Math.min(bld, c < 0.35 ? c / 0.35 : c > 0.88 ? 1 - (c - 0.88) / 0.12 : 1); }
    const yF = (() => { let lo = 9; for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) { const b = G.box, p = [b[x][0], b[y][1], b[z][2]]; lo = Math.min(lo, C.M[1] * p[0] + C.M[5] * p[1] + C.M[9] * p[2]); } return lo - 0.01; })();
    const common = (u, refl) => { gl.uniformMatrix4fv(u.M, false, C.M); gl.uniformMatrix4fv(u.VP, false, C.VP); const f = (k, v) => { if (u[k]) gl.uniform1f(u[k], v); }; if (u.eye) gl.uniform3fv(u.eye, C.eye); if (u.L) gl.uniform3fv(u.L, C.L);
      f('T', t); f('lph', this.pu.ph * 0.13); f('luz', (P.v3Luz ?? 1) * (1 + Math.exp(-this.pu.r * 3))); f('refl', refl); f('yF', yF); f('flat_', G.flat ? 1 : 0); f('wave', P.v3Wave || 0); f('waveN', P.v3WaveN ?? 2); f('push', P.v3Push || 0); f('expl', P.v3Expl || 0); f('build', bld); f('spkH', (P.v3SpkH ?? 0.35)); f('dh', G.dh); f('nSp', G.nSpk); f('style', st);
      f('cH', P.v3ColH ?? 1); f('cX', P.v3ColX || 0); f('cN', P.v3ColN ?? 0.4); f('cF', P.v3ColF ?? 0.3); f('cSt', P.v3Step || 0); f('cP', (P.v3Hue || 0) + t * (P.v3ColSpd ?? 0.03)); f('shade', P.v3Shade ?? 0.7); f('rim', P.v3Rim ?? 0.2); f('bright', P.v3Bright ?? 1); f('sweep', P.v3Sweep || 0); f('sweepP', ((t * 0.35) % 1) * 3.4 - 1.7); f('real_', P.v3Real ?? 0.5);
      if (u.fadeY) gl.uniform2f(u.fadeY, G.box[0][1], this.kind && this.kind.head ? 0.42 : 0); f('hasTex', this.hasTex ? 1 : 0); if (u.SP) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.sp); gl.uniform1i(u.SP, 2); } if (u.RP) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.rp); gl.uniform1i(u.RP, 1); } if (u.TX) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(u.TX, 0); } };
    gl.bindFramebuffer(gl.FRAMEBUFFER, tg.ms); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(true);
    const dep = st === 2 ? 0 : st === 1 ? (P.v3Depth ?? 0.1) * 0.3 : P.v3Depth ?? 0.1;
    for (const refl of (P.v3Refl || 0) > 0.01 ? [P.v3Refl, 0] : [0]) {
      const rf = refl > 0 ? 0.5 + refl * 0.5 : 0;
      const bk = Math.max(0, Math.min(1, (bld - 0.8) / 0.2)); if ((solid || st === 2) && bld > 0.8 && (P.v3Expl || 0) < 0.05) { const u = this.pB.u; gl.useProgram(this.pB.p); common(u, rf); gl.uniform1f(u.inset, st === 2 ? 0 : st === 1 ? 0.004 : Math.min(G.flat ? 0.014 : 0.04, dep * 0.24 + 0.004)); if (u.body) gl.uniform1f(u.body, (st === 2 ? P.v3Body ?? 0.9 : P.v3Body ?? 0.1) * bk); gl.bindVertexArray(this.bvao); if (!G.hasSpk) gl.vertexAttrib1f(3, -1); if (!G.hasCol) gl.vertexAttrib4f(4, 1, 1, 1, 1); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1); gl.drawElements(gl.TRIANGLES, G.nIdx, gl.UNSIGNED_INT, 0); gl.disable(gl.POLYGON_OFFSET_FILL); }
      const u = this.p.u, f = (k, v) => { if (u[k]) gl.uniform1f(u[k], v); }; gl.useProgram(this.p.p); common(u, rf); f('duty', P.v3Duty ?? 0.55); f('depth', (P.v3Dash || 0) > 0.02 ? 0 : dep); f('tipL', P.v3Tip ?? 0.6); f('slab', G.flat || st === 0 ? P.v3Slab || 0 : 0); f('half_', P.v3Half || 0); f('solid', solid ? 1 : 0); f('gap', P.v3Gap ?? 0.12); f('reveal', 1);
      f('dash', P.v3Dash || 0); f('dashL', P.v3DashL ?? 0.2); f('twist', P.v3Twist || 0); f('edgeA', P.v3Edge ?? 0.8); f('fill', P.v3Fill ?? 0.8); f('white', P.v3White ?? 0.35); f('see', see); f('tone', P.v3Tone ?? 0.9); f('dotS', P.v3Dot ?? 0.42); f('thread', P.v3Thread ?? 0.5);
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(this.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, st === 2 ? 6 : 18, G.n); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); }
    gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST);
    const dof = P.v3Dof || 0; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, tg.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, tg.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT | (dof > 0.01 ? gl.DEPTH_BUFFER_BIT : 0), gl.NEAREST);
    const o = this.pO.u; gl.useProgram(this.pO.p); this.R.bind(0, tg.c, o.S); this.R.bind(1, tg.z, o.Z); gl.uniform2f(o.res, W, H); gl.uniform1f(o.dof, dof > 0.01 ? dof : 0); gl.uniform1f(o.foc, C.dist - 0.75); gl.uniform1f(o.nearZ, C.n); gl.uniform1f(o.farZ, C.fa); gl.uniform1f(o.bgK, P.v3Bg || 0); gl.uniform3f(o.bg0, 0.03, 0.16, 0.75); gl.uniform3f(o.bg1, 0.7, 0.62, 0.98);
    gl.bindVertexArray(this.qv); this.R.quad(this.pO, outT, W, H); gl.bindVertexArray(null); }
}
