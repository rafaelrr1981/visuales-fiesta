// CARA 3D · EFECTOS DE VÍDEO: 20 presets sacados de vídeos de referencia (1 de cada 3 fotogramas analizados).
// Cada efecto trabaja en dos pasos:
//  1) GEOMETRÍA: la cabeza 3D de la pestaña Cara 3D (o la FOTO FIJA con su relieve estimado) se pinta en tres búferes:
//     color de la foto + máscara (1 superficie, 0,5 interior visto por un corte), profundidad + normal + luz, y la
//     posición en el modelo (para tramas pegadas a la cabeza). La cabeza se puede partir en dos mitades (Corte de luz).
//  2) ACABADO: un sombreador por efecto lee esos búferes y la imagen anterior (para arrastres, datamosh, ecos) y
//     dibuja el look del vídeo. Las ESCENAS de cada vídeo (cortes, cámaras, variantes) se encadenan solas, con cortes
//     que caen en el bombo; con el gesto de 1 dedo ↔ se salta de escena.
//  En «Manos de neón» un paso más dibuja unas manos procedurales (distancia con signo de palma, dedos y antebrazo) con su
//  relieve en otro búfer; se mueven entre las poses de cada escena, abren los dedos con el bombo y tapan la cara.
import { Pulso, VIAJA } from './luces.js';
import { compile, FULLSCREEN_VS } from './depth.js';
import { ProFX } from './fxpro.js';
import { PIEL_VS } from './cabeza.js';

// ------------------------------------------------------------------ geometría
const VS_G = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUF; layout(location=3) in vec2 aUS; layout(location=4) in vec3 aG; layout(location=5) in vec4 aC;
${PIEL_VS}uniform mat4 M, VP; uniform float zs, puff, half_; uniform vec3 offL, offR, soff;
out vec3 vW; out vec3 vN; out vec3 vMN; out vec2 vUF; out vec2 vUS; out vec3 vG; out vec3 vM; out vec4 vC;
void main(){
  vec3 p = aP; p.z *= zs; vec3 n = normalize(vec3(aN.xy * zs, aN.z)); p += n * puff; hueso(p, n, zs); p += half_ < -0.5 ? offL : half_ > 0.5 ? offR : vec3(0.0); p += soff;
  vec4 w = M * vec4(p, 1.0); vW = w.xyz; vN = normalize(mat3(M) * n); vMN = n; vUF = aUF; vUS = aUS; vG = aG; vM = aP; vC = aC;
  gl_Position = VP * w; }`;
// foto fija: rejilla con el relieve leído de una textura (alto en r, máscara en g)
const VS_P = `#version 300 es
precision highp float;
layout(location=0) in vec2 aU;
uniform sampler2D TD; uniform mat4 M, VP; uniform float asp, zs, half_; uniform vec2 dU; uniform vec3 offL, offR, soff;
out vec3 vW; out vec3 vN; out vec3 vMN; out vec2 vUF; out vec2 vUS; out vec3 vG; out vec3 vM; out vec4 vC;
float H(vec2 u){ return textureLod(TD, u, 0.0).r * zs; }
void main(){
  vec2 u = aU; float h = H(u);
  vec3 p = vec3((u.x * 2.0 - 1.0) * asp, 1.0 - u.y * 2.0, h);
  float hx = H(u + vec2(dU.x, 0.0)) - H(u - vec2(dU.x, 0.0)), hy = H(u + vec2(0.0, dU.y)) - H(u - vec2(0.0, dU.y));
  vec3 n = normalize(vec3(-hx / (4.0 * asp * dU.x), hy / (4.0 * dU.y), 1.0));
  vM = p; p += half_ < -0.5 ? offL : half_ > 0.5 ? offR : vec3(0.0); p += soff;
  vec4 w = M * vec4(p, 1.0); vW = w.xyz; vN = normalize(mat3(M) * n); vMN = vec3(0.0, 0.0, 1.0); vUF = u; vUS = u; vG = vec3(u, 1.0); vC = vec4(1.0);
  gl_Position = VP * w; }`;
const FS_G = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in vec3 vMN; in vec2 vUF; in vec2 vUS; in vec3 vG; in vec3 vM; in vec4 vC;
uniform sampler2D TF, TS, TD; uniform float hasF, hasS, useVC, sat, half_, isPh, slabOn; uniform vec4 slab;
uniform vec3 L, sideGain, backCol, skin;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
void main(){
  if (half_ != 0.0 && vM.x * half_ < 0.0) discard;
  if (slabOn > 0.5 && (vM.x < slab.x || vM.x >= slab.y || vM.y < slab.z || vM.y >= slab.w)) discard;   // losas (Tinta partida): solo el trozo de esta pasada
  if (isPh > 0.5 && texture(TD, vUF).g < 0.5) discard;
  vec3 mn = normalize(vMN);
  float wF = max(vG.z, smoothstep(0.15, 0.6, mn.z));
  vec3 cf = useVC > 0.5 ? vC.rgb : hasF > 0.5 ? texture(TF, vUF).rgb : skin;
  vec3 cs = hasS > 0.5 ? texture(TS, vUS).rgb * sideGain : (mn.z < -0.1 ? backCol : cf);
  vec3 ph = mix(cs, cf, wF); float l = dot(ph, vec3(0.299, 0.587, 0.114)); ph = mix(vec3(l), ph, sat);
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  o0 = vec4(ph, gl_FrontFacing ? 1.0 : 0.5);
  o1 = vec4(vW.z, n.x, n.y, max(dot(n, L), 0.0));
  o2 = vec4(vM, 1.0); }`;
const FS_CP = `#version 300 es
precision highp float;
uniform sampler2D S; uniform vec2 res; out vec4 o;
void main(){ o = vec4(texture(S, gl_FragCoord.xy / res).rgb, 1.0); }`;

// manos: relieve (r), máscara (g) y número de mano (b) por píxel, a partir de una mano con distancia con signo
const FS_HANDS = `#version 300 es
precision highp float;
uniform vec4 HA[3]; uniform vec4 HB[3]; uniform float nh;
out vec4 o;
float cap(vec2 p, vec2 a, vec2 b, float r){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r; }
float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
// mano en unidades de cara (dedos hacia +y, pulgar hacia +x): palma, antebrazo, cuatro dedos de dos falanges y pulgar
float hand(vec2 q, float spread, float curl, float wig){
  vec2 dq = abs(q - vec2(0.0, 0.02)) - vec2(0.15, 0.16); float d = length(max(dq, 0.0)) + min(max(dq.x, dq.y), 0.0) - 0.075;
  d = smin(d, cap(q, vec2(0.0, -0.12), vec2(0.0, -2.2), 0.105 - 0.012 * q.y), 0.09);
  for (int i = 0; i < 4; i++) { float fi = float(i), a = (fi - 1.5) * 0.2 * spread + sin(wig + fi * 1.9) * 0.07, L = fi == 0.0 ? 0.29 : fi == 3.0 ? 0.31 : 0.36;
    vec2 b0 = vec2(-0.135 + fi * 0.09, 0.19), b1 = b0 + vec2(sin(a), cos(a)) * L * 0.56; float ca = a + curl * (0.9 + 0.2 * sin(wig * 0.7 + fi)) * (fi == 0.0 ? 1.2 : 1.0);
    vec2 b2 = b1 + vec2(sin(ca), cos(ca)) * L * 0.46; d = smin(d, min(cap(q, b0, b1, 0.043), cap(q, b1, b2, 0.037)), 0.03); }
  float ta = 0.95 + 0.55 * spread; vec2 t0 = vec2(0.13, -0.04), t1 = t0 + vec2(sin(ta), cos(ta)) * 0.17, t2 = t1 + vec2(sin(ta - 0.45 - curl), cos(ta - 0.45 - curl)) * 0.13;
  return smin(d, min(cap(q, t0, t1, 0.05), cap(q, t1, t2, 0.042)), 0.04); }
void main(){
  vec2 f = gl_FragCoord.xy; vec4 r = vec4(0.0);
  for (int i = 0; i < 3; i++) { if (float(i) >= nh) break; vec4 A = HA[i], B = HB[i];
    vec2 p = (f - A.xy) / A.w; float c = cos(A.z), s = sin(A.z); vec2 q = vec2(c * p.x + s * p.y, -s * p.x + c * p.y); q.x *= B.w;
    if (q.y < -2.3 || q.y > 0.85 || abs(q.x) > 0.75) continue;
    float d = hand(q, B.x, B.y, B.z); if (d < 0.0) r = vec4(sqrt(clamp(-d / 0.07, 0.0, 1.0)) * (0.85 + 0.15 * smoothstep(-0.6, 0.0, q.y)), 1.0, (float(i) + 0.5) / 3.0, 1.0); }
  o = r; }`;

// ------------------------------------------------------------------ acabados
// CARA LÍNEAS: las líneas son geometría de verdad (vectorial): cada línea es una tira de cuadriláteros que se calcula
// en el sombreador de vértices leyendo la profundidad de la cabeza (Rutt-Etra: la línea sube con el relieve). Bordes
// duros, sin suavizado ni emborronado: a la resolución de la pantalla cada línea es un trazo nítido de 1 a 3 píxeles.
const VS_LN = `#version 300 es
precision highp float;
uniform sampler2D G0, G1; uniform vec2 res; uniform float M, sp, ph, D, wpx, bgA, t, lo, kenv, j0, colMode, vert, lid, luz, lf;
uniform vec3 c1, c2, c3;
out vec3 vC; out float vA; out float vS; out float vL;
` + VIAJA + `
vec3 hue(float h){ return clamp(abs(fract(h + vec3(0.0, 2.0, 1.0) / 3.0) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
// punto s de la línea j: posición en pantalla, ¿sobre la cabeza?, luz
vec4 pt(float s, float j, out float h){
  float along = s / M * (vert > 0.5 ? res.y : res.x), yb = (j + j0 + ph) * sp;
  vec2 f = vert > 0.5 ? vec2(yb, along) : vec2(along, yb);
  vec4 a = texture(G0, clamp(f / res, 0.001, 0.999)), b = texture(G1, clamp(f / res, 0.001, 0.999));
  float m = step(0.75, a.a); h = m * clamp(0.55 + b.r * 0.9, 0.0, 1.4);
  float sh = m * clamp((0.22 + 0.9 * b.a) * (0.45 + 0.85 * dot(a.rgb, vec3(0.299, 0.587, 0.114))), 0.0, 1.5);
  vec2 p = f; if (vert > 0.5) p.x += h * D; else p.y += h * D;
  return vec4(p, m, sh); }
void main(){
  int id = gl_VertexID, q = id / 6, k = id - q * 6;
  float j = floor(float(q) / M), s = float(q) - j * M;
  float e = (k == 1 || k == 4 || k == 5) ? 1.0 : 0.0, side = (k == 2 || k == 3 || k == 5) ? 1.0 : -1.0;
  float h0, h1; vec4 P0 = pt(s, j, h0), P1 = pt(s + 1.0, j, h1);
  vec2 d = P1.xy - P0.xy; float L = length(d); d = L > 1e-4 ? d / L : vec2(1.0, 0.0); vec2 n = vec2(-d.y, d.x);
  vec2 p = mix(P0.xy, P1.xy, e) + side * n * wpx * 0.5;
  float on = max(min(P0.z, P1.z), bgA * (1.0 - max(P0.z, P1.z)) + bgA * min(P0.z, P1.z));
  float sh = mix(P0.w, P1.w, e), hh = mix(h0, h1, e);
  vec3 c = colMode < 0.5 ? mix(c1, c2, clamp(sh, 0.0, 1.0)) + c3 * pow(clamp(sh - 0.6, 0.0, 1.0), 2.0) * 2.5
         : hue(j * 0.006 + hh * 0.9 + t * 0.05) * (0.55 + 0.6 * sh) + c3 * pow(clamp(sh - 0.7, 0.0, 1.0), 2.0) * 2.0;
  if (bgA > 0.0 && max(P0.z, P1.z) < 0.5) c = mix(c1, c2, 0.25) * 0.8;
  vC = c * (luz > 0.0 ? 0.72 : 1.0) * (1.0 + kenv * 0.15); vA = on;
  // cuentas de luz que recorren cada línea, cada una a su velocidad: las líneas apenas se mueven
  vL = luz <= 0.0 ? 0.0 : luz * (0.35 + sh) * viaja(mod(j - lid, 997.0), (s + e) / M, lf, 2.0, 0.007); vS = (s + e) * (vert > 0.5 ? res.y : res.x) / M;
  gl_Position = vec4(p / res * 2.0 - 1.0, 0.0, 1.0); }`;
const FS_LN = `#version 300 es
precision highp float;
in vec3 vC; in float vA; in float vS; in float vL; uniform float dash; out vec4 o;
void main(){ if (vA < 0.5) discard; if (dash > 0.0 && fract(vS / dash) > 0.5) discard; o = vec4(vC + mix(vC / max(0.2, max(vC.r, max(vC.g, vC.b))), vec3(1.0), 0.4) * vL, 1.0); }`;

const PRE = `#version 300 es
precision highp float;
uniform sampler2D G0, G1, G2, FB, TX, HT, LN; uniform vec4 V0, V1, V2, V3;
uniform vec2 res, vc, gapv, toff;
uniform float t, px, sv, st, amt, lines, glitch, vari, lo, mi, hi, kick, kenv, seed, yTop, yBot, txt, nseg, nwin, isPh, spd, chin;
uniform vec3 hc; uniform vec4 K, ex;
uniform vec4 seg[24]; uniform vec2 segz[24]; uniform vec4 win[4]; uniform vec4 wino[4];
out vec4 o;
#define PI 3.14159265
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float h11(float x){ return h21(vec2(x, 17.17)); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
vec3 hue(float h){ return clamp(abs(fract(h + vec3(0.0, 2.0, 1.0) / 3.0) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
vec4 g0(vec2 f){ return texture(G0, f / res); }
vec4 g1(vec2 f){ return texture(G1, f / res); }
vec4 g2(vec2 f){ return texture(G2, f / res); }
vec3 fb(vec2 f){ return texture(FB, f / res).rgb; }
float msk(vec4 a){ return step(0.75, a.a); }
// sombreado: luz difusa × luminancia de la foto (ojos, cejas, boca y pelo se siguen reconociendo)
float shd(vec4 a, vec4 b){ return clamp((0.2 + 0.9 * b.a) * (0.42 + 0.9 * lum(a.rgb)), 0.0, 1.5); }
// relieve para las líneas: lo cercano (nariz, frente) más alto, más la luz
float rel(vec2 f){ vec4 a = g0(f), b = g1(f); if (a.a < 0.75) return 0.0; return clamp(0.4 + 0.5 * b.r, 0.0, 1.2) * 0.55 + shd(a, b) * 0.45; }
vec2 hq(vec2 f){ return (f - hc.xy) / hc.z; }
vec3 nrm(vec4 b){ return vec3(b.g, b.b, sqrt(max(0.0, 1.0 - b.g * b.g - b.b * b.b))); }
float segd(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0); return length(pa - ba * h); }
// RUTT-ETRA: rayas horizontales de paso P que suben según el relieve (D píxeles como máximo). Devuelve (línea, relieve)
vec2 rutt(vec2 f, float P, float D, float w){
  float best = 1e9, bv = 0.0, j0 = floor(f.y / P);
  for (int k = 0; k < 14; k++) { float yb = (j0 - float(k)) * P + 0.5 * P; if (f.y - yb > D + P) break;
    float v = rel(vec2(f.x, yb)); float d = abs(f.y - yb - v * D); if (d < best) { best = d; bv = v; } }
  return vec2(1.0 - smoothstep(w * 0.5, w * 0.5 + 1.2 * px, best), bv); }
vec3 fx(vec2 f);
void main(){ o = vec4(max(fx(gl_FragCoord.xy), 0.0), 1.0); }
`;

const LOOK = {
// RED DE COLORES (imagen de referencia): la cara cubierta por una rejilla de líneas de neón que se deforma con el relieve,
// con zonas de celdas irregulares, colores en manchas (tie-dye pastel) que se oscurecen a azul en las sombras, y rayos de
// explosión que salen desde la cara arrastrando la imagen anterior hacia fuera. V0 = red (celdas por unidad, deformación
// por relieve, irregularidad, grosor en px), V1 = color (vueltas de tono, desfase, peso de la luz, brillo), V2 = rayos
// (velocidad, persistencia, cantidad, radio donde empiezan), V3 = (ondulación, bandas de color, zoom de la red, -)
mesh: `
vec2 h22m(vec2 p){ return vec2(h21(p), h21(p + 19.19)); }
vec4 net(vec2 f){
  vec4 a = g0(f); if (a.a < 0.25) return vec4(0.0);
  vec4 b = g1(f), c = g2(f);
  float L = lum(a.rgb), sh = shd(a, b);
  vec2 q = c.xy * V0.x * V3.z + vec2(c.z, c.z * 0.6) * V0.y + vec2(sin(c.y * 9.0 + t * 2.1), cos(c.x * 8.0 - t * 1.7)) * V3.x * 1.5;
  vec2 qi = floor(q), qf = fract(q);
  float irr = smoothstep(0.42, 0.7, fbm(c.xy * 1.4 + 3.0 + t * 0.02)) * V0.z;
  vec2 jo = mix(mix(h22m(qi), h22m(qi + vec2(1.0, 0.0)), qf.x), mix(h22m(qi + vec2(0.0, 1.0)), h22m(qi + vec2(1.0, 1.0)), qf.x), qf.y) - 0.5;
  q += jo * irr;
  vec2 g = abs(fract(q + 0.5) - 0.5) / max(fwidth(q), vec2(1e-4));
  float w = V0.w * px, ln = 1.0 - smoothstep(w * 0.5, w * 0.5 + 1.0, min(g.x, g.y));
  float hf = fbm(c.xy * 4.5 + vec2(4.1, 1.3)) * 1.5 + fbm(c.xy * 13.0 - 2.0) * 0.3 + L * V1.z + V1.y;
  if (V3.y > 0.5) hf = floor(hf * V3.y) / V3.y;
  vec3 col = hue(fract(hf * V1.x));
  col = mix(col, vec3(1.0), 0.26 + 0.26 * smoothstep(0.55, 0.95, L) + 0.2 * smoothstep(0.58, 0.85, fbm(c.xy * 9.0 + 9.0)));
  float br = smoothstep(0.18, 0.62, sh * (0.55 + 0.6 * L));
  col = mix(vec3(0.14, 0.12, 0.62), col, br) * (0.2 + 0.95 * pow(min(sh, 1.2), 1.25)) * V1.w;   // más volumen: la sombra llega casi a negro
  return vec4(col, ln); }
vec3 fx(vec2 f){
  vec4 m = net(f); vec3 col = m.rgb * m.a;
  // rayos de explosión: por sectores, a partir de un radio la imagen se estira hacia fuera en rayos finos (cada rayo
  // toma el color de la red en su arranque); su largo y su brillo cambian de un rayo a otro
  vec2 d = f - hc.xy; float rr = length(d), an = atan(d.y, d.x), fa = (an / 6.2832 + 0.5) * 900.0;
  float bin = floor(fa), hb = h11(bin + floor(t * 0.45 + h11(bin) * 3.0) * 3.1);
  float sec = smoothstep(0.42, 0.62, fbm(vec2(an * 1.7 + 10.0, t * 0.08)) + 0.1 * V2.z) * V2.z;
  float R0 = V2.w * hc.z * (0.75 + 0.5 * hb);
  if (rr > R0 && sec > 0.01) {
    float src = R0 + (rr - R0) * (0.05 + 0.22 * hb) / V2.x;
    vec3 sc = net(hc.xy + d / rr * src).rgb;
    // rayos más oscuros y saturados que la red (azules, rojos, naranjas), unos más largos que otros y con huecos negros
    sc = mix(vec3(lum(sc)), sc, 2.2); sc = mix(sc, hue(fract(hb * 3.7 + V1.y)) * 0.9, 0.35) * (0.25 + 0.8 * hb * hb);
    float fr = fract(fa), stripe = smoothstep(0.0, 0.25, fr) * smoothstep(1.0, 0.75, fr);
    float len = R0 + (0.25 + 1.6 * h11(bin + 5.0)) * hc.z * V2.x;
    float k = sec * smoothstep(R0, R0 + 0.12 * hc.z, rr) * smoothstep(len + 0.3 * hc.z, len, rr) * stripe * step(0.3, hb) * (0.55 + 0.45 * step(0.35, vn(vec2(bin * 0.7, rr / hc.z * 6.0 - t * 1.5))));
    col = mix(col, sc, clamp(k, 0.0, 1.0)); }
  return col; }`,
// TINTA PARTIDA: luz dura de lado, grano de tinta pegado a la superficie (manchas en blanco y negro, casi sin grises),
// goteo vertical en columnas finas (unas arrastran el blanco hacia abajo y otras el negro), rayado horizontal fino en la
// penumbra y el interior de los cortes en gris oscuro
ink: `
float inkv(vec2 f){
  vec4 a = g0(f); if (a.a < 0.25) return -1.0;   // fondo
  vec4 b = g1(f), c = g2(f);
  float ph = lum(a.rgb), lam = b.a;
  float s = clamp(pow(lam, 1.6) * 1.35 * (0.5 + 0.8 * ph), 0.0, 1.3);
  // pecho y hombros: el del lado de la luz claro, el otro casi en negro (como el busto del vídeo)
  float bod = smoothstep(yBot + (yTop - yBot) * 0.42, yBot + (yTop - yBot) * 0.3, c.y);
  s *= mix(1.0, 0.25 + 0.95 * smoothstep(-0.55, 0.45, c.x), bod);
  if (a.a < 0.75) s = 0.16 + 0.3 * ph * lam;
  vec3 Q = c.xyz * vec3(85.0, 72.0, 85.0); float dens = vn(c.xy * 7.0 + c.z * 3.0);
  float n = smoothstep(0.3, 0.7, fbm(Q.xy + Q.z * 0.73 + vn(Q.yx * 0.35) * 1.2) * 0.65 + vn(Q.zy * 2.2 + 11.0) * 0.35) * (0.75 + 0.5 * dens);
  float sp = vn(c.xy * 520.0 + c.z * 233.0);
  float th = 0.37 - 0.2 * K.x;
  // lo muy iluminado no se queda en blanco liso: las manchas de tinta siguen saliendo (como en el vídeo)
  float sc = min(s, 0.8) + max(s - 0.8, 0.0) * 0.25;
  // la tinta sigue a la luz: la sombra queda negra, lo iluminado blanco con manchas, la penumbra moteada
  float v = smoothstep(th - 0.04, th + 0.04, sc * (1.0 - 0.62 * amt + (n * 1.05 + sp * 0.12) * amt));
  return mix(v, smoothstep(0.05, 1.1, s), 0.16); }
vec3 fx(vec2 f){
  float b0 = inkv(f), base = max(b0, 0.0);
  // goteo por zonas: columnas de 2–4 px, más en la mitad de abajo de la cara y el cuello
  float cw = max(1.0, (3.5 + 5.0 * h11(floor(f.x / (6.0 * px)))) * px), ci = floor(f.x / cw);
  float zone = smoothstep(0.3, 0.7, vn(vec2(f.x / (70.0 * px), f.y / (300.0 * px) + t * 0.05))) * smoothstep(0.9, 0.1, (f.y - hc.y) / hc.z) + 0.5 * smoothstep(0.25, -0.8, (f.y - hc.y) / hc.z);
  float on = step(0.4, h11(ci * 1.7 + 3.0)) * step(0.45, zone), r = h11(ci + floor(t * 0.6 + h11(ci) * 5.0) * 13.0);
  float Lc = (20.0 + 160.0 * r * r) * px * lines * on;
  float hi_ = base, lo_ = base;
  if (Lc > 1.0) for (int k = 1; k <= 6; k++) { float d = Lc * float(k) / 6.0, w = 1.0 - float(k) / 8.0, v2 = inkv(f + vec2(0.0, d)); hi_ = max(hi_, max(v2, 0.0) * w); if (v2 >= 0.0 && b0 >= 0.0) lo_ = min(lo_, mix(1.0, v2, w)); }
  float v = mix(base, step(0.5, h11(ci + 9.0)) > 0.5 ? hi_ : lo_, on * 0.9);
  vec4 a = g0(f), b = g1(f);
  float term = smoothstep(0.06, 0.22, b.a) * (1.0 - smoothstep(0.3, 0.5, b.a)) * step(0.75, a.a);
  float hl = step(0.5, fract(f.y / (2.6 * px) + vn(f / (36.0 * px)) * 2.0));
  v = mix(v, hl * max(v, 0.55), term * K.y * 0.3 * smoothstep(0.35, 0.65, vn(f / (90.0 * px) + t * 0.1)));
  v *= 0.94 + 0.06 * h21(vec2(ci, floor(t * 12.0)));
  return vec3(v) * vec3(0.93, 0.94, 1.0); }`,
// CARA LÍNEAS (composición): las líneas vectoriales + estela de la imagen anterior arrastrada píxel a píxel (sin
// emborronar: se toma el píxel exacto), relleno de la cabeza con trama de puntos, fondo y destellos
vec: `
vec3 fx(vec2 f){
  vec3 Lc = texture(LN, f / res).rgb; vec4 a = g0(f), b = g1(f); float m = msk(a), s = shd(a, b);
  vec3 bg = V2.rgb * (1.0 - V2.w * dot((f - hc.xy) / res.y, (f - hc.xy) / res.y) * 1.6);
  // relleno de la cabeza: trama de puntos cuyo tamaño sigue la luz (y, si se pide, más claro abajo: el cuello que brilla)
  vec3 fill = vec3(0.0);
  if (V1.x > 0.0 && m > 0.5) { float ds = max(2.0, V1.y * px), r = clamp(s * (V1.z > 0.5 ? 0.6 + 1.6 * clamp((hc.y - f.y) / hc.z + 0.3, 0.0, 1.5) : 1.0), 0.0, 1.4) * 0.55 * ds;
    vec2 c = (floor(f / ds) + 0.5) * ds; float dt = step(length(f - c), r); fill = V3.rgb * V1.x * (0.25 + 0.75 * dt) * (0.35 + 0.8 * s); }
  // halo alrededor de la silueta
  float halo = 0.0; if (V3.w > 0.0) { for (int i = 0; i < 8; i++) { float an = float(i) * 0.785; halo += msk(g0(f + vec2(cos(an), sin(an)) * 26.0 * px)); } halo = halo / 8.0 * (1.0 - m); }
  vec3 col = bg * (1.0 - m * min(1.0, V1.x)) + fill + V3.rgb * halo * V3.w * 0.45 + Lc;
  // destellos de fondo
  if (V1.w > 0.0) { vec2 cc = floor(f / (3.0 * px)); float h = h21(cc + floor(t * 3.0) * 0.37); col += V3.rgb * step(1.0 - 0.004 * V1.w, h) * (0.6 + 0.6 * hi); }
  // estela: la imagen anterior, desplazada un número entero de píxeles (hacia arriba o abajo y abriéndose en abanico)
  if (V0.z > 0.0) { vec2 v = vec2(V0.y * (f.x - hc.x) / max(hc.z, 1.0), V0.x) * px * (1.0 + lo * 0.5);
    float zone = V0.w > 0.5 ? smoothstep(hc.y + 0.2 * hc.z, hc.y - 0.4 * hc.z, f.y) : V0.w < -0.5 ? smoothstep(hc.y - 0.6 * hc.z, hc.y, f.y) : 1.0;
    vec3 pv = texelFetch(FB, ivec2(floor(f - v)), 0).rgb; float pl = max(pv.r, max(pv.g, pv.b)), tono = V3.r + V3.g + V3.b;   // la estela se enfría hacia su color y se apaga: nada se queda en blanco
    pv = mix(pv, tono > 2.8 ? pv * pow(pv / max(pl, 0.01), vec3(0.7)) : V3.rgb * pl * 0.8, 0.05); pv *= V0.z * 0.992 * zone; col *= 0.82; col = max(pv.r, max(pv.g, pv.b)) > max(col.r, max(col.g, col.b)) ? pv : col; }   // gana el más luminoso entero (no canal a canal, que acaba en blanco)
  return col * (1.0 + kenv * 0.25); }`,

// 1 · MÁRMOL MAGENTA: busto en relieve de crestas finas (verde y blanco) y láminas de color líquido magenta y rojo
// que entran como un datamosh y arrastran trozos de la cara
mosh: `
vec3 headC(vec2 f){
  vec4 a = g0(f), b = g1(f), c = g2(f);
  float s = shd(a, b) * K.z;
  float ph = f.y / px * 0.8 * lines + b.r * 34.0 * lines * amt + 5.0 * fbm(c.xy * 5.0 + 3.0);
  float ridge = smoothstep(0.2, 0.95, 0.5 + 0.5 * sin(ph));
  float dots = step(0.42, h21(floor(f / (2.0 * px))));
  float v = s * mix(0.5, 1.18, ridge) * mix(0.82, 1.06, dots);
  vec3 col = mix(vec3(0.01, 0.045, 0.03), vec3(0.16, 0.48, 0.44), smoothstep(0.05, 0.55, v));
  col = mix(col, vec3(0.82, 1.0, 0.95), smoothstep(0.62, 1.15, v) * ridge);
  float hair = smoothstep(yTop - (yTop - yBot) * 0.4, yTop - (yTop - yBot) * 0.16, c.y);
  return mix(col, col * vec3(1.3, 0.72, 1.25) + vec3(0.1, 0.0, 0.08) * ridge, hair); }
vec3 fx(vec2 f){
  vec2 uv = f / res; vec4 a = g0(f);
  vec3 bg = mix(vec3(0.0, 0.05, 0.02), vec3(0.02, 0.0, 0.13), uv.x);
  vec3 head = a.a > 0.75 ? headC(f) : bg;
  float T = t * 0.07;
  vec2 p = uv * vec2(res.x / res.y, 1.0) * 3.2;
  vec2 w = vec2(fbm(p + vec2(T, 0.0)), fbm(p + vec2(5.2, 1.3) - T)) - 0.5;
  float n = fbm(p * 0.8 + w * 1.7 + vec2(0.0, T * 1.3) + seed + 23.7);
  float thr = 0.7 - K.x * 0.3 * glitch - kenv * 0.07 * glitch + 0.06 * sin(t * 0.45);
  float lm = smoothstep(thr, thr + 0.02, n);
  vec2 flow = (w * 2.0 + vec2(0.15, -0.35)) * (1.5 + 6.0 * K.y * glitch) * px;
  vec3 prev = fb(f - flow);
  float g = fbm(p * 0.6 + 7.0 + vec2(T * 0.6, 0.0));
  vec3 liq = mix(vec3(0.96, 0.0, 0.95), vec3(1.0, 0.02, 0.16), smoothstep(0.62 - K.w * 0.22, 0.68 - K.w * 0.22, g) * smoothstep(0.3, 0.5, abs(fract(dot(uv, vec2(0.7, 0.5)) * 1.3 + T) - 0.5) * 2.0 + K.w * 0.4));
  liq *= 0.88 + 0.2 * smoothstep(0.0, 0.1, n - thr);
  vec3 moshed = mix(prev, liq, 0.14);
  float drag = smoothstep(thr - 0.07, thr, n) * (1.0 - lm) * K.y;
  vec3 col = mix(head, prev, drag * 0.85);
  col = mix(col, moshed, lm);
  col += smoothstep(0.012, 0.0, abs(n - thr + 0.016)) * step(0.62, vn(p * 3.0 + T * 5.0)) * vec3(0.0, 0.75, 0.3) * 0.5;
  return col; }`,

// 2 · FÓSFORO: matriz de puntos verdes (tresbolillo) con el brillo de la figura, puntos sueltos flotando y un título
phosphor: `
vec3 fx(vec2 f){
  float P = 8.5 * px / lines;
  float row = floor(f.y / P); vec2 o2 = vec2(mod(row, 2.0) * 0.5 * P, 0.0);
  vec2 cell = floor((f - o2) / P), cc = (cell + 0.5) * P + o2;
  vec4 a = g0(cc), b = g1(cc);
  float s = msk(a) * shd(a, b) * (1.0 + 0.4 * lo);
  float v = clamp(pow(s * 1.35 * amt, 1.4), 0.0, 1.2);
  float d = length(f - cc), rad = P * 0.36 * (0.55 + 0.45 * clamp(v, 0.0, 1.0));
  float dotv = (1.0 - smoothstep(rad - 0.9 * px, rad + 0.6 * px, d)) * step(0.05, v);
  vec3 G = vec3(0.32, 1.0, 0.45);
  vec3 col = G * dotv * (0.22 + 0.85 * v) + G * exp(-d / (P * 0.5)) * v * 0.16;
  float near = 0.0; for (int i = 0; i < 6; i++) { float an = float(i) * 1.047; near += msk(g0(cc + vec2(cos(an), sin(an)) * 38.0 * px)); } near /= 6.0;
  float tw = floor(t * 1.5 + h21(cell) * 9.0);
  float stray = step(1.0 - (0.01 + 0.1 * near * (1.0 - msk(a))) * K.y * (0.6 + 0.8 * glitch), h21(cell + tw * 0.37));
  col += G * stray * (1.0 - smoothstep(P * 0.16, P * 0.28, d)) * (0.6 + 0.6 * hi);
  vec4 tx = texture(TX, f / res);
  col = mix(col, G * (0.78 + 0.22 * sin(f.y / px * 1.6)), clamp(tx.a * txt, 0.0, 1.0));
  return col + G * 0.035 + G * kenv * 0.12 * glitch * dotv; }`,

// 3 · MOIRÉ IRIDISCENTE: piel en clave alta cruzada por dos rejillas casi iguales (su batido da las bandas de moiré),
// arcoíris en las bandas y los bordes, labios rojos; escenas: limpia, cuello iridiscente, primer plano rojo
moire: `
vec3 fx(vec2 f){
  vec4 a = g0(f), b = g1(f), c = g2(f); float m = msk(a);
  float y = f.y / px;
  float sl = step(0.8, vn(vec2(f.x / px * 0.012 + t * 2.0, floor(y / 3.0) * 0.7)));
  vec3 bg = mix(vec3(0.12) + sl * 0.1 * hue(y * 0.01 + t), vec3(0.6, 0.0, 0.05) * (0.7 + 0.3 * sl), K.w);
  if (m < 0.5) return bg;
  float s = shd(a, b);
  float P1 = 3.1 / lines, P2 = 3.45 / lines;
  float ph = y + b.r * 55.0 * amt * (1.0 + 0.3 * lo) + 3.0 * sin(f.x / px * 0.045 + t * 0.6);
  float fine = 0.5 + 0.5 * cos(ph / P1 * 2.0 * PI);
  float beat = 0.5 + 0.5 * cos(ph * (1.0 / P1 - 1.0 / P2) * 2.0 * PI + b.r * 6.0);
  vec3 skin = mix(a.rgb, vec3(1.0), 0.45) * (0.45 + 0.75 * s); skin = mix(vec3(lum(skin)), skin, 0.6);
  float mo = K.x * mix(0.35, 1.0, clamp(glitch, 0.0, 1.0)) * (1.0 + kenv * 0.4);
  vec3 col = skin * mix(1.0, 0.22 + 0.78 * fine, clamp(mo * (0.35 + 0.65 * beat), 0.0, 1.0));
  float e = smoothstep(0.012, 0.045, length(vec2(dFdx(b.r), dFdy(b.r))) * px);
  vec3 rb = hue(ph * 0.012 + b.r * 1.5 + t * 0.07);
  col = mix(col, rb * (0.35 + 0.8 * fine), clamp(K.y * (smoothstep(0.8, 0.99, beat) * 0.5 * mo + e * 0.75), 0.0, 1.0));
  float neck = smoothstep(yBot + (yTop - yBot) * 0.3, yBot + (yTop - yBot) * 0.12, c.y);
  col = mix(col, hue(c.y * 3.0 + c.x * 2.0 + t * 0.3) * (0.6 + 0.6 * fine), neck * step(2.5, sv) * step(sv, 3.5));
  float red = clamp((a.r - max(a.g, a.b)) * 3.5 - 0.15, 0.0, 1.0);
  col = mix(col, vec3(0.95, 0.12, 0.08) * (0.5 + 0.6 * s), red * 0.85);
  if (sv > 3.5) { float s4 = 0.5 + 0.5 * cos(ph / (P1 * 2.2) * 2.0 * PI); vec3 c4 = mix(vec3(0.92, 0.05, 0.08), vec3(0.96), s4);
    c4 = mix(c4, vec3(0.2, 0.3, 1.0), smoothstep(0.7, 1.0, beat) * 0.6); col = mix(col, c4 * (0.4 + 0.7 * s), 0.85); }
  return col; }`,

// 4 · VÓRTICE: contornos blancos en espiral alrededor de un ojo que se doblan con el relieve, anillo brillante que gira,
// marco blanco inclinado y barras moradas de fallo detrás
vortex: `
vec3 fx(vec2 f){
  vec4 a = g0(f), b = g1(f); float m = msk(a); vec2 uv = f / res;
  vec3 col = vec3(0.0);
  float by = uv.y * 9.0; float bi = floor(by + 0.5 * sin(t * 0.3));
  float bar = step(0.55, h21(vec2(bi, floor(t * 2.0)))) * smoothstep(0.5, 0.15, abs(fract(by) - 0.5)) * smoothstep(hc.x / res.x - 0.05, hc.x / res.x + 0.25, uv.x) * (0.6 + 0.4 * vn(vec2(uv.x * 30.0 - t * 4.0, bi)));
  col += vec3(0.45, 0.12, 0.95) * bar * 0.55 * (1.0 - m) * (1.0 + kenv * glitch);
  float dmin = 1e9; for (int i = 0; i < 24; i++) { if (float(i) >= nseg) break; dmin = min(dmin, segd(f, seg[i].xy, seg[i].zw)); }
  col += vec3(0.86, 0.86, 0.8) * (1.0 - smoothstep(0.6 * px, 1.8 * px, dmin)) * (0.5 + 0.5 * h21(floor(f / (2.0 * px)) + floor(t * 20.0))) * (1.0 - m * 0.9);
  if (m > 0.5) {
    vec2 q = (f - vc) / hc.z; q.y *= 1.12;
    float r = length(q), th = atan(q.y, q.x);
    float F = r * 14.0 * lines * K.y - b.r * 5.5 * amt * (1.0 + 0.3 * lo) + th / (2.0 * PI) * K.x - t * K.z;
    float dl = abs(fract(F + 0.5) - 0.5) / (fwidth(F) + 1e-4);
    float ln = 1.0 - smoothstep(0.5, 1.5, dl);
    float s = shd(a, b);
    float hl = pow(max(0.0, cos(th - t * 0.9 * K.z - 1.0)), 6.0) * exp(-r * 2.2) * K.w;
    float sp = 0.65 + 0.35 * h21(floor(f / (1.5 * px)) + floor(t * 24.0));
    vec3 lc = vec3(0.92, 0.95, 0.9) * sp * (0.4 + 0.75 * s + 1.6 * hl) + (hue(F * 0.1 + h21(floor(f / (3.0 * px)))) - 0.5) * 0.12;
    col = mix(col * 0.1, lc, ln) + vec3(0.9, 1.0, 0.95) * hl * 0.25 * ln;
  }
  float gk = floor(t * 3.0), gy = h11(gk) * res.y;
  col += vec3(0.9) * step(0.72 - kenv * 0.3, h11(gk + 7.0)) * (1.0 - smoothstep(0.0, 2.0 * px, abs(f.y - gy))) * glitch * (0.5 + 0.5 * vn(vec2(f.x / px * 0.05, t * 10.0)));
  return col; }`,

// 5 · ARRASTRE VERTICAL: máscara en blanco y negro posterizada, columnas que gotean hacia abajo (pixel sort),
// escenas quemadas con ondas negras, casi negras, primerísimo plano y un estallido de color
sort: `
vec3 base(vec2 f){
  vec4 a = g0(f), b = g1(f), c = g2(f); float m = msk(a);
  float s0 = shd(a, b), s = m * s0 * K.y;
  float s1 = shd(g0(f + vec2(2.0 * px, 0.0)), g1(f + vec2(2.0 * px, 0.0))), s2 = shd(g0(f + vec2(0.0, 2.0 * px)), g1(f + vec2(0.0, 2.0 * px)));
  float e = clamp((abs(s1 - s0) + abs(s2 - s0)) * 4.0, 0.0, 1.0) * m;
  float v = s < 0.26 ? 0.04 : s < 0.6 ? 0.5 : 0.96;
  v = mix(v, smoothstep(0.1, 0.9, s), 0.3) * (1.0 - e * 0.85);
  vec3 col = vec3(v) * vec3(0.95, 0.94, 1.0);
  col = mix(col, vec3(0.4, 0.02, 0.05), clamp((a.r - max(a.g, a.b)) * 3.0, 0.0, 1.0) * m * 0.8);
  if (sv > 1.5 && sv < 2.5) { float w = sin((f.y / px * 0.09 + b.r * 9.0 * amt + fbm(c.xy * 3.0) * 4.0) * lines);
    col = vec3(smoothstep(-0.55, -0.25, w)) * (0.72 + 0.28 * s) + 0.05; }
  return col; }
vec3 fx(vec2 f){
  vec3 fresh = base(f);
  float cw = 3.0 * px, colI = floor(f.x / cw);
  float act = step(1.0 - 0.55 * K.x * glitch - kenv * 0.2, h21(vec2(colI, floor(t * 5.0 + h11(colI) * 3.0))));
  vec3 up = fb(f + vec2(0.0, 6.0 * px * (1.0 + 3.0 * h11(colI + 3.0))));
  vec3 col = fresh;
  if (act > 0.5) col = mix(max(fresh, up * 0.985), min(fresh, up), step(0.5, h11(colI + 9.0)));
  col = mix(col, up, 0.25 * K.x * act);
  col *= 0.9 + 0.1 * h21(vec2(floor(f.x / px), floor(t * 8.0)));
  if (sv > 2.5 && sv < 3.5) col *= 0.16;
  if (sv > 4.5) { vec2 bc = floor(f / (vec2(18.0, 90.0) * px)); vec3 gc = mix(vec3(0.95, 0.1, 0.6), vec3(0.15, 0.1, 0.95), step(0.5, h21(bc + floor(t * 6.0))));
    col = mix(col, gc * (0.5 + 0.6 * lum(col)), 0.75); }
  return col; }`,

// 6 · RUTT-ETRA VERDE: rayas horizontales verdes que suben con el relieve (sintetizador de barrido), fondo de ruido
// magenta y bloques que cambian con el ritmo
rutt: `
vec3 fx(vec2 f){
  vec2 uv = f / res; float m = msk(g0(f));
  float P = 9.0 * px / lines, D = 42.0 * px * amt * (1.0 + 0.5 * lo);
  vec2 r = rutt(f, P, D, 2.2 * px); r.x *= step(0.01, r.y);
  float gr = h21(floor(f / (1.5 * px)) + floor(t * 24.0) * 1.7);
  vec3 bg = vec3(0.72, 0.12, 0.42) * (0.25 + 0.75 * gr) * (0.55 + 0.45 * fbm(uv * 3.0 + t * 0.1)) * (0.8 + 0.2 * smoothstep(0.0, 0.5, uv.y));
  vec2 bc = floor(uv * vec2(4.0, 6.0)); float bk = h21(bc + floor(t * 1.6 + kenv * 0.5) * 3.1);
  float blk = step(1.0 - 0.18 * K.x * glitch - kenv * 0.12, bk), kind = h21(bc + 9.0);
  vec3 lc = vec3(0.36, 1.0, 0.72) * (0.4 + 0.8 * r.y);
  vec3 col = mix(bg * (1.0 - 0.88 * m), lc, r.x);
  if (blk > 0.5) { if (kind < 0.4) col = mix(vec3(0.02, 0.0, 0.03), lc, r.x); else if (kind < 0.7) col = mix(bg, lc * vec3(1.2, 0.75, 0.85) * 0.9, r.x * 0.75); else col = bg * 1.2; }
  return col; }`,

// 7 · SINTETIZADOR ANALÓGICO: tele de tubo (curva, esquinas redondas, líneas) que salta de canal: colorizador,
// tele blanca, nieve, negro, solarizado, posterizado rojo, térmico, ruido de rayas, ondas de sincronía, osciloscopio
synth: `
vec3 thermal(float s){ return s < 0.33 ? mix(vec3(0.0), vec3(0.8, 0.05, 0.0), s / 0.33) : s < 0.66 ? mix(vec3(0.8, 0.05, 0.0), vec3(1.0, 0.55, 0.0), (s - 0.33) / 0.33) : mix(vec3(1.0, 0.55, 0.0), vec3(1.0, 0.95, 0.5), (s - 0.66) / 0.34); }
vec3 fx(vec2 f){
  vec2 uv0 = f / res, c = (uv0 - 0.5) * 1.08; c *= 1.0 + 0.085 * dot(c, c) * 4.0 * 0.25; vec2 uv = c + 0.5;
  vec2 q = abs(uv * 2.0 - 1.0) - vec2(0.86, 0.84); float rr = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.12;
  float scr = 1.0 - smoothstep(-0.01, 0.01, rr);
  vec2 f2 = uv * res; f2.x += sin(uv.y * 30.0 + t * 7.0) * 6.0 * px * glitch * K.y;
  vec4 a = g0(f2), b = g1(f2); float m = msk(a), s = m * shd(a, b) * amt;
  float y = f.y / px, n = h21(floor(f / (2.0 * px)) + floor(t * 30.0));
  int v = int(sv + 0.5); vec3 col;
  if (v == 0) { float qn = floor(s * 4.0); float stp = step(0.5, fract(y / (4.0 / lines)));
    col = qn < 1.0 ? vec3(0.03, 0.0, 0.06) : qn < 2.0 ? vec3(0.6, 0.0, 0.85) : qn < 3.0 ? mix(vec3(0.95, 0.15, 0.6), vec3(0.95, 0.85, 0.1), stp) : mix(vec3(0.95, 0.85, 0.1), vec3(0.3, 0.9, 0.2), stp);
    if (m < 0.5) col = vec3(0.6, 0.0, 0.85) * 0.55 * step(0.3, abs(uv.x - 0.5) * 2.0); }
  else if (v == 1) { col = vec3(0.92) - n * 0.15; col = mix(col, vec3(0.7, 0.95, 0.15) * (0.4 + s), smoothstep(0.15, 0.3, s));
    col *= 1.0 - step(0.82, h21(vec2(floor(f.x / (40.0 * px)), floor(y / 3.0)))) * 0.95; }
  else if (v == 2) { col = mix(vec3(0.95, 0.55, 0.8), vec3(1.0), K.x) * (0.3 + 0.7 * n) * (0.75 + 0.25 * sin(y * 0.5 + t * 40.0)); }
  else if (v == 3) { col = vec3(0.012) + n * 0.01; }
  else if (v == 4) { col = mix(vec3(0.0, 0.08, 0.85), vec3(0.1, 1.0, 0.65), smoothstep(0.1, 0.8, s)); col = mix(col, vec3(0.6, 0.2, 0.9) * n, (1.0 - m) * 0.6);
    col = mix(col, vec3(1.0), smoothstep(0.02, 0.0, abs(uv.y - 0.62 - 0.1 * sin(t)) - 0.03)); }
  else if (v == 5) { col = s < 0.25 ? vec3(0.0) : s < 0.55 ? vec3(0.95, 0.05, 0.4) : vec3(1.0, 0.75, 0.85);
    col = mix(col, vec3(1.0), step(0.93, h21(vec2(floor(f.x / (60.0 * px)) + floor(t * 9.0), floor(y / 4.0)))) * 0.9); }
  else if (v == 6) { col = thermal(clamp(s * 1.1, 0.0, 1.0)); float e = abs(dFdx(s)) + abs(dFdy(s)); col = mix(col, vec3(0.1, 1.0, 0.2), clamp(e * 8.0, 0.0, 1.0) * m);
    col = mix(col, hue(uv.x * 9.0) * 0.9, step(0.8, uv.x) * step(0.5, fract(uv.x * 40.0)) * 0.7);
    col = mix(col, fb(f - vec2(9.0 * px, 0.0)), 0.55 * K.y); }
  else if (v == 7) { vec2 dc = floor(f / (vec2(14.0, 3.0) * px)); col = vec3(1.0, 0.6, 0.85) * step(0.7 - 0.3 * s, h21(dc + floor(t * 20.0))) * (0.3 + s); }
  else if (v == 8) { float phs = uv.x * 22.0 * lines + sin(uv.y * 12.0 + t * 3.0) * 1.6 + s * 3.0; float fr = fract(phs);
    col = fr < 0.33 ? vec3(0.95) : fr < 0.6 ? vec3(0.1, 0.9, 0.3) : vec3(0.0); col *= 0.4 + 0.8 * clamp(s + 0.3, 0.0, 1.0); }
  else { col = vec3(0.0, 0.01, 0.06); float cx = fract(uv.x * 14.0); col += vec3(0.15, 0.25, 1.0) * step(0.85, cx) * step(0.4, fract(uv.y * 30.0 + h11(floor(uv.x * 14.0)) + t)) * (0.3 + s);
    float arc = abs(uv.y - 0.5 - 0.35 * sin(uv.x * 3.0 + t * 1.5) * s - 0.1 * sin(uv.x * 7.0 - t)); col += vec3(0.9) * (1.0 - smoothstep(0.0, 0.006, arc)); }
  col *= 0.78 + 0.22 * sin(f.y / px * PI * 0.5);
  col *= 1.0 - 0.45 * dot(uv - 0.5, uv - 0.5) * 2.0;
  col += kenv * 0.08 * glitch;
  return col * scr; }`,

// 8 · GLITCH ESPECTRAL: piedra verdosa en blanco y negro, contornos blancos que tiemblan, filas de arcoíris desplazadas,
// columnas de zigzag y cortes en horizontal; alterna escenas limpias y saturadas
spectral: `
vec3 stone(vec2 f){ vec4 a = g0(f), b = g1(f); float s = msk(a) * shd(a, b);
  return mix(vec3(0.02, 0.04, 0.03), vec3(0.56, 0.72, 0.62), smoothstep(0.05, 1.0, s)) * (0.9 + 0.12 * h21(floor(f / (2.0 * px)))); }
float sh(vec2 f){ vec4 a = g0(f); return msk(a) * shd(a, g1(f)); }
vec3 fx(vec2 f){
  vec2 g = f; float colI = floor(f.x / (46.0 * px)), tq = floor(t * 6.0);
  if (sv > 2.5) { float band = floor(f.y / (60.0 * px)); g.x += (h21(vec2(band, tq)) - 0.5) * 34.0 * px * step(0.72, h21(vec2(band, tq + 3.0))); }
  vec3 col = stone(g);
  vec2 wg = vec2(sin(f.y / px * 0.6 + t * 30.0) * 2.5 * px, 0.0);
  float c0 = sh(g + wg), e = clamp((abs(sh(g + wg + vec2(2.0 * px, 0.0)) - c0) + abs(sh(g + wg + vec2(0.0, 2.0 * px)) - c0)) * 5.0, 0.0, 1.0);
  col = mix(col, vec3(0.95), smoothstep(0.35, 0.8, e) * (sv > 0.5 && sv < 1.5 ? 0.35 : 0.9));
  float rowN = vn(vec2(f.y / (16.0 * px), floor(t * 7.0) * 1.3));
  float bandOn = (sv < 0.5 || (sv > 1.5 && sv < 2.5)) ? 1.0 : 0.0;
  float rb = step(0.6 - 0.12 * glitch - kenv * 0.15, rowN) * bandOn * amt;
  float s = sh(g);
  vec3 rc = hue(s * 1.4 + f.y / res.y * 0.6 + t * 0.15 + h11(floor(f.y / (16.0 * px))) * 0.3);
  rc = mix(rc, vec3(1.0, 0.0, 0.85), step(0.7, fract(s * 3.0 + 0.2)));
  col = mix(col, rc * (0.35 + 0.9 * s) + stone(g + vec2((rowN - 0.5) * 40.0 * px, 0.0)) * 0.25, clamp(rb, 0.0, 1.0) * (0.25 + 0.65 * msk(g0(g))));
  if (sv > 1.5 && sv < 2.5) { float cx = fract(f.x / (46.0 * px)), zz = abs(fract(f.y / (7.0 * px) + h11(colI)) - 0.5) * 2.0;
    col = mix(col, vec3(0.85, 1.0, 0.95), (1.0 - smoothstep(0.0, 0.18 * lines, abs(cx - 0.3 - zz * 0.25))) * step(0.55, h11(colI + 2.0)) * 0.8 * (0.25 + 0.75 * msk(g0(f)))); }
  return col; }`,

// 9 · LÍNEAS DE CIAN: rayas horizontales muy juntas en zigzag que siguen el relieve, sobre morado oscuro con motas de película
cyan: `
vec3 fx(vec2 f){
  vec2 uv = f / res; float m = msk(g0(f));
  float P = 7.5 * px / lines, D = 18.0 * px * amt * (1.0 + 0.4 * lo);
  float best = 1e9, bv = 0.0, j0 = floor(f.y / P);
  for (int k = 0; k < 8; k++) { float yb = (j0 - float(k)) * P + 0.5 * P; if (f.y - yb > D + 3.0 * P) break;
    vec4 a2 = g0(vec2(f.x, yb)), b2 = g1(vec2(f.x, yb)); float on = msk(a2), v = on * pow(shd(a2, b2), 1.6);
    float yl = yb + on * (b2.r * 0.5 + 0.5) * D + sin(f.x / px * 0.85 + yb * 0.9 + t * 3.0) * 1.7 * px * (0.4 + v);
    float d = abs(f.y - yl); if (d < best) { best = d; bv = v + on * 0.05; } }
  float ln = 1.0 - smoothstep(0.8 * px, 2.0 * px, best);
  vec3 bg = mix(vec3(0.05, 0.035, 0.12), vec3(0.17, 0.13, 0.31), smoothstep(0.9, 0.2, length(uv - vec2(0.3, 0.6))));
  float dust = step(0.9985 - 0.001 * hi, h21(floor(f / (2.0 * px)) + floor(t * 12.0) * 13.0));
  return bg * (1.0 - 0.75 * m) + vec3(0.78, 1.0, 0.95) * ln * clamp(bv * 1.45, 0.0, 1.25) * (1.0 + kenv * 0.35 * glitch) + dust * 0.9; }`,

// 10 · LÍNEAS DE LUZ: la cara desde abajo hecha con líneas de cordillera (las de delante tapan a las de detrás),
// color que viaja de rojo a rojo-verde, lila y cian, y palabras apiladas que aparecen letra a letra
joy: `
vec3 pal(float c){ vec3 r = vec3(0.85, 0.05, 0.08), g = vec3(0.55, 0.45, 0.2), l = vec3(0.62, 0.55, 1.0), cy = vec3(0.35, 0.8, 1.0);
  return c < 0.25 ? mix(r, g, smoothstep(0.15, 0.25, c)) : c < 0.5 ? mix(g, l, smoothstep(0.4, 0.5, c)) : c < 0.62 ? mix(l, cy, smoothstep(0.52, 0.62, c)) : mix(cy, r, smoothstep(0.93, 1.0, c)); }
float joyL(vec2 f, float P, float D){
  float j0 = floor(f.y / P), hit = 0.0;
  for (int k = 13; k >= 0; k--) { float yb = (j0 - float(k)) * P + 0.5 * P;
    vec4 a2 = g0(vec2(f.x, yb)), b2 = g1(vec2(f.x, yb)); float on = msk(a2);
    float v = on * (0.25 + 0.55 * clamp(b2.r * 0.8 + 0.3, 0.0, 1.0) + 0.2 * shd(a2, b2));
    float body = (1.0 - on) * smoothstep(hc.y - 0.6 * hc.z, hc.y - 1.6 * hc.z, yb) * exp(-pow((f.x - hc.x) / (hc.z * 1.3), 2.0));
    v += body * (0.12 + 0.2 * fbm(vec2(f.x / (22.0 * px), yb / (9.0 * px)) + t * 0.2));
    float yl = yb + v * D;
    if (abs(f.y - yl) < 1.1 * px && v > 0.03) { hit = 0.35 + 0.8 * v; break; }
    if (f.y < yl) break; }
  return hit; }
vec3 fx(vec2 f){
  float c = fract(t * 0.028 * K.x + vari);
  vec3 pc = pal(c);
  float split = smoothstep(0.15, 0.3, c) * (1.0 - smoothstep(0.55, 0.65, c));
  float P = 10.0 * px / lines, D = 70.0 * px * amt * (1.0 + 0.25 * lo);
  float hR = joyL(f, P, D), hG = split > 0.01 ? joyL(f + vec2(0.0, 2.2 * px * split), P, D) : hR;
  vec3 col = mix(pc * hR, vec3(pc.r * hR * 0.9, (0.45 + pc.g) * hG, pc.b * hR + 0.2 * hG * split), split * 0.7);
  col *= 0.75 + 0.5 * smoothstep(0.55, 0.9, c);
  vec4 tx = texture(TX, f / res);
  float tc = fract(t / 14.0), tvis = smoothstep(0.05, 0.12, tc) * (1.0 - smoothstep(0.75, 0.85, tc));
  float lf = step(0.25, h21(vec2(floor(f.x / (26.0 * px)), floor(f.y / (40.0 * px))) + floor(t * 3.0)));
  col = mix(col, mix(vec3(0.95, 0.08, 0.1), vec3(0.85, 0.95, 1.0), smoothstep(0.4, 0.55, c)), clamp(tx.a * txt * tvis * mix(1.0, lf, 0.6), 0.0, 1.0));
  float gk = floor(t * 1.3); col += pc * step(0.6, h11(gk)) * (1.0 - smoothstep(0.0, 1.2 * px, abs(f.y - res.y * (0.9 + 0.08 * h11(gk + 3.0))))) * 0.8 * glitch;
  return col; }`,

// 11 · CORTE DE LUZ: la cabeza partida en dos mitades por el plano de la nariz; los cortes brillan color salmón,
// hilos rojos cruzan el hueco y un contraluz frío dibuja el contorno
cut: `
vec3 fx(vec2 f){
  vec2 uv = f / res; vec4 a = g0(f), b = g1(f), c = g2(f);
  vec3 sal = vec3(1.0, 0.56, 0.48);
  vec3 col = vec3(0.012, 0.006, 0.01) + vec3(0.18, 0.015, 0.02) * smoothstep(0.7, 0.0, uv.y) * 0.25;
  float inner = step(0.3, a.a) * (1.0 - step(0.75, a.a));
  if (isPh > 0.5 && a.a < 0.25) { float l = 0.0, r = 0.0; for (int k = 1; k <= 4; k++) { l = max(l, msk(g0(f - gapv * float(k) * 0.5))); r = max(r, msk(g0(f + gapv * float(k) * 0.5))); } inner = l * r; }
  float glow = 0.0; for (int i = 0; i < 8; i++) { float an = float(i) * 0.785; vec4 q = g0(f + vec2(cos(an), sin(an)) * 46.0 * px); glow += step(0.3, q.a) * (1.0 - step(0.75, q.a)); }
  if (a.a > 0.75) { vec3 n = nrm(b);
    float rim = pow(clamp(1.0 - n.z, 0.0, 2.0), 3.0) * (0.6 + 0.6 * max(0.0, n.y + 0.3));
    float key = pow(max(0.0, dot(n, normalize(vec3(-0.6, 0.6, -0.2)))), 2.0);
    col = a.rgb * 0.04 * (0.3 + b.a) + vec3(0.72, 0.82, 1.0) * (rim * 1.05 + key * 0.18) * K.x * amt;
    col += sal * 0.35 * exp(-abs(c.x) * 18.0) * (0.3 + 0.7 * n.z); }
  col = mix(col, sal * (1.0 + 0.25 * lo + kenv * 0.3), inner);
  col += vec3(0.6, 0.06, 0.04) * glow / 8.0 * 0.3;
  float dmin = 1e9;
  for (int i = 0; i < 24; i++) { if (float(i) >= nseg) break; vec2 A = seg[i].xy, B = seg[i].zw, pa = f - A, ba = B - A;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0), d = length(pa - ba * h), z = mix(segz[i].x, segz[i].y, h);
    if (a.a < 0.75 || z > b.r + 0.01) dmin = min(dmin, d); }
  col += sal * (1.0 - smoothstep(0.3 * px, 1.4 * px, dmin)) * 0.9;
  return col; }`,

// 12 · SUEÑO NEÓN: azul eléctrico en el pelo y los bordes, magenta encendido en el centro de la cara y un eco
// (doble exposición) que deja la imagen anterior un poco más grande
neon: `
vec3 fx(vec2 f){
  vec4 a = g0(f), b = g1(f), c = g2(f);
  vec3 col = vec3(0.0, 0.0, 0.02);
  if (a.a > 0.75) { vec3 n = nrm(b); float L = lum(a.rgb);
    float face = smoothstep(0.25, 0.95, n.z) * exp(-pow(length(hq(f) * vec2(1.0, 0.8)) / 0.95, 2.0));
    float hair = smoothstep(yTop - (yTop - yBot) * 0.42, yTop - (yTop - yBot) * 0.12, c.y);
    vec3 blue = vec3(0.12, 0.22, 1.0) * (0.35 + 0.8 * b.a), mag = vec3(1.0, 0.1, 0.42) * (0.55 + 0.6 * b.a);
    col = mix(blue, mag, clamp(face * (1.0 - hair) * K.x * (0.4 + 1.2 * vari), 0.0, 1.0)) * (0.55 + 0.75 * L);
    col += vec3(0.35, 0.45, 1.0) * pow(1.0 - n.z, 2.5) * 0.9; }
  vec2 g = hc.xy + (f - hc.xy) * (0.985 - 0.01 * K.y) + vec2(sin(t * 0.7), cos(t * 0.5)) * 3.0 * px * K.y;
  vec3 prev = fb(g);
  return mix(col, max(col, prev), clamp(0.6 * K.y * glitch + kenv * 0.2, 0.0, 0.85)); }`,

// 13 · CEBRA VHS: figura en blanco y negro con rayas verticales que siguen el relieve, escenario gris y suelo blanco,
// desgarros de cinta y ráfagas de arcoíris de unos fotogramas
vhs: `
vec3 fx(vec2 f){
  vec2 uv = f / res;
  float band = floor(f.y / (24.0 * px)), tq = floor(t * 5.0);
  float tear = (h21(vec2(band, tq)) - 0.5) * 2.0 * step(0.94 - 0.08 * glitch - kenv * 0.2, h21(vec2(band * 1.7, tq + 4.0)));
  vec2 g = f + vec2(tear * 26.0 * px + (vn(vec2(f.y / px * 0.3, t * 20.0)) - 0.5) * 1.5 * px, 0.0);
  vec4 a = g0(g), b = g1(g); float m = msk(a), s = shd(a, b);
  vec3 bg = mix(vec3(0.0), vec3(0.42, 0.45, 0.5), smoothstep(0.55, 0.95, uv.y));
  bg = mix(bg, vec3(0.85, 0.88, 0.95) * (0.75 + 0.25 * h21(floor(g / (3.0 * px)))), smoothstep(0.17, 0.15, uv.y) * smoothstep(0.02, 0.05, uv.y));
  bg *= 0.85 + 0.15 * h21(floor(g / (2.0 * px)) + floor(t * 30.0));
  float P = 10.0 * px / lines, stp = 0.5 + 0.5 * cos((g.x + b.r * 26.0 * px * amt) / P * 2.0 * PI);
  vec3 tint = mix(vec3(1.0), vec3(0.55, 0.65, 1.0), K.z);
  vec3 col = mix(bg * tint, vec3(0.86, 0.9, 1.0) * tint * s * mix(0.45, 1.15, stp) * K.y, m);
  float bt = floor(t * 8.0);
  if (step(0.94 - 0.06 * glitch - kenv * 0.25 * glitch, h11(bt + seed)) > 0.5) { float l = lum(col);
    vec3 rc = hue(0.55 - uv.y * 1.3 + l * 0.35 + h11(bt) * 0.3), rc2 = hue(0.55 - (uv.y + 0.012) * 1.3 + l * 0.35);
    col = vec3(rc.r, rc2.g, rc.b) * (0.45 + 0.8 * l) + 0.15; }
  return col + (h21(f + t) - 0.5) * 0.06; }`,

// 14 · INFIERNO: cara en rojo con trama de puntos y brasas que suben, cortada por planos de llamas, fuente de lava
// y un río de lava
fire: `
vec3 dith(vec3 c, vec2 f){ float n = h21(floor(f / (2.0 * px * lines))); return c * (0.6 + 0.6 * step(n, lum(c) * 1.6)); }
vec3 fx(vec2 f){
  vec2 uv = f / res; vec3 R = vec3(1.0, 0.16, 0.18), col;
  if (sv < 0.5) { vec4 a = g0(f), b = g1(f); float m = msk(a), s = shd(a, b) * amt;
    col = (R * pow(s, 1.3) * 1.25 + vec3(1.0, 0.6, 0.6) * smoothstep(0.85, 1.3, s) * 0.4) * m;
    vec2 ec = (f - vec2(0.0, t * 14.0 * px)) / (34.0 * px), ei = floor(ec); float eh = h21(ei);
    vec2 ep = vec2(0.5 + 0.3 * sin(t * 0.7 + eh * 6.0), h21(ei + 4.4));
    float em = step(0.7 - 0.1 * hi, eh) * (1.0 - smoothstep(0.03, 0.08, length(fract(ec) - ep))) * smoothstep(0.3, 0.8, uv.y) * (0.6 + 0.4 * sin(t * 5.0 + eh * 30.0));
    col += R * em * 1.4 * (1.0 - m); }
  else if (sv < 1.5) { vec2 q = vec2(uv.x * res.x / res.y, uv.y) * 2.2;
    vec2 wq = vec2(fbm(q * 1.5 + vec2(0.0, -t * 1.2)), fbm(q * 1.5 + 5.0)) - 0.5;
    float n = (fbm(q * vec2(2.4, 1.4) + wq * 1.2 + vec2(0.0, -t * 1.8)) + fbm(q * 3.5 + vec2(t * 0.3, -t * 2.6)) * 0.5) / 1.5;
    float sh = smoothstep(1.05, 0.05, uv.y + 0.6 * abs(uv.x - 0.5));
    float fl = n * sh * 1.35;
    col = mix(vec3(0.02, 0.0, 0.0), R * 0.95, smoothstep(0.32, 0.5, fl)) + vec3(1.0, 0.62, 0.62) * smoothstep(0.55, 0.75, fl) * 0.55; }
  else if (sv < 2.5) { float x = (uv.x - 0.5) * res.x / res.y;
    float jet = exp(-pow(x / (0.1 + 0.3 * (1.0 - uv.y)), 2.0)) * smoothstep(0.75, 0.05, uv.y), n = fbm(vec2(x * 8.0, uv.y * 6.0 - t * 4.0));
    col = R * 0.35 * smoothstep(0.3, 0.9, fbm(uv * 3.0 + vec2(t * 0.1, 0.0))) * smoothstep(0.3, 1.0, uv.y);
    col += mix(R, vec3(1.0, 0.85, 0.85), smoothstep(0.4, 0.9, jet * n * 1.6)) * smoothstep(0.2, 0.6, jet * n * 1.8) + step(0.93, h21(floor(f / (3.0 * px)) + floor(t * 20.0))) * jet * vec3(1.0, 0.8, 0.8);
    col += R * 0.6 * smoothstep(0.12, 0.0, uv.y); }
  else { float d = uv.y - (0.62 - 0.35 * uv.x), e = fbm(vec2(uv.x * 9.0 + t * 0.4, 1.0)) * 0.12;
    float inside = smoothstep(0.02, -0.01, d) * smoothstep(-0.38 - e, -0.33 - e, d);
    col = mix(vec3(0.02, 0.0, 0.0), R * (0.6 + 0.6 * fbm(vec2(uv.x * 14.0 - t * 1.2, d * 20.0))), inside); }
  return dith(col, f) * (1.0 + kenv * 0.3 * glitch); }`,

// 15 · ESCARCHA: cabeza azul con rayas onduladas iridiscentes (cian, verde, algo de magenta) sobre un campo de destellos
frost: `
vec3 fx(vec2 f){
  vec4 a = g0(f), b = g1(f); float m = msk(a), s = shd(a, b);
  vec2 cg = f / (7.0 * px) + vec2(t * 0.6, 0.0), ci = floor(cg); float h = h21(ci);
  float tw = 0.5 + 0.5 * sin(t * 4.0 + h * 40.0);
  float sp = step(0.45, h) * (1.0 - smoothstep(0.12 + 0.12 * tw, 0.3, length(fract(cg) - (vec2(h21(ci + 3.1), h21(ci + 7.7)) * 0.6 + 0.2))));
  vec3 bg = vec3(0.02, 0.07, 0.08) + vec3(0.85, 0.95, 1.0) * sp * (0.5 + 0.5 * tw) * (0.85 + 0.5 * hi);
  if (m < 0.5) return bg;
  float ph = (f.y / px + b.r * 80.0 * amt * (1.0 + 0.3 * lo) + 5.0 * sin(f.x / px * 0.035 + t * 0.8)) / (7.0 / lines) - t * 0.6;
  float idx = floor(ph), fr = fract(ph);
  float bnd = smoothstep(0.08, 0.2, fr) * (1.0 - smoothstep(0.55, 0.7, fr));
  vec3 sc = mix(hue(0.42 + 0.3 * sin(idx * 0.9 + b.r * 3.0 + t * 0.2)), vec3(1.0, 0.3, 0.9), step(0.9, h11(idx)) * 0.7);
  vec3 col = mix(vec3(0.08, 0.32, 0.95) * (0.35 + 0.8 * s), sc * (0.5 + 0.8 * s), bnd * 0.85);
  return col * mix(0.35, 1.0, smoothstep(0.15, 0.45, s)) + vec3(0.9, 1.0, 1.0) * sp * 0.25; }`,

// 16 · CALAVERA: raster horizontal con aberración cromática, bóveda que tiembla, ojos en cruz y en anillo y la mitad
// derecha deshaciéndose en polvo; barras verticales de película al fondo
skull: `
vec3 fx(vec2 f){
  vec2 uv = f / res, q = hq(f);
  float bars = 0.0; for (int i = 0; i < 3; i++) { float x = i == 0 ? 0.045 : i == 1 ? 0.16 : 0.64;
    bars += (1.0 - smoothstep(1.0 * px, 2.5 * px, abs(uv.x - x) * res.x)) * (i == 0 ? 1.0 : step(0.3, fract(uv.y * 9.0 + float(i) * 0.37))); }
  vec3 col = vec3(0.55, 0.55, 0.62) * bars * 0.5;
  float side = smoothstep(0.05, 0.9, q.x) * K.x * (0.4 + 1.2 * vari);
  vec2 cell = floor(f / (2.0 * px));
  float keep = step(side * 1.15, h21(cell));
  float drift = h21(cell * 0.5) * 60.0 * px * (1.0 + kenv);
  float dust = msk(g0(f - vec2(drift, -drift * 0.3))) * step(0.86, h21(cell + floor(t * 6.0))) * smoothstep(0.15, 1.2, hq(f - vec2(drift, 0.0)).x) * K.x * (0.4 + 1.2 * vari);
  float P = 3.4 * px / lines; vec3 rgb;
  for (int ch = 0; ch < 3; ch++) { vec2 g = f + vec2((float(ch) - 1.0) * 1.6 * px * (1.0 + kenv * glitch), 0.0);
    g.x += step(0.2, hq(g).y) * sin(g.y / px * 0.25 + t * 9.0) * 3.0 * px * glitch;
    vec4 a = g0(g), b = g1(g); float ln = 0.5 + 0.5 * cos((g.y + b.r * 14.0 * px * amt) / P * 2.0 * PI);
    rgb[ch] = msk(a) * shd(a, b) * mix(0.35, 1.2, ln); }
  float m0 = msk(g0(f));
  col = mix(col, rgb * vec3(0.95, 0.9, 1.05), m0 * keep);
  col += vec3(0.85, 0.82, 0.95) * dust * 0.8;
  float S = hc.z * 0.075; vec2 e1 = (f - ex.xy) / S, e2 = (f - ex.zw) / S;
  float crs = max(step(abs(e1.x), 1.0) * step(abs(e1.y), 0.32), step(abs(e1.y), 1.0) * step(abs(e1.x), 0.32));
  float ring = 1.0 - smoothstep(0.12, 0.2, abs(length(e2) - 0.75)), hole = step(length(e2), 0.62);
  col = mix(col, vec3(0.0), clamp(crs + hole, 0.0, 1.0) * K.y * m0);
  return mix(col, vec3(0.92, 0.9, 1.0) * (0.8 + 0.2 * h21(floor(f / (2.0 * px)))), ring * K.y * m0); }`,

// 20 · MANOS DE NEÓN: la cara hecha de rayas horizontales onduladas (Rutt-Etra con el temblor de una señal analógica),
// azul violeta con los párpados encendidos en rosa; unas manos de cian, hechas con las mismas rayas, la acarician y la
// tapan; desgarros con el bombo (la aberración cromática va en el acabado general del preset)
hands: `
vec4 wl(vec2 f, float P, float D, float w, float inH){
  float best = 1e9, bv = 0.0, lay = 0.0, j0 = floor(f.y / P);
  for (int k = 0; k < 16; k++) { float yb = (j0 - float(k)) * P + 0.5 * P; if (f.y - yb > D * 1.35 + 4.0 * px + P) break;
    vec2 s = vec2(f.x, yb); vec4 hh = texture(HT, s / res); float v, L;
    if (hh.g > 0.5) { v = 0.3 + 0.7 * hh.r; L = 2.0; } else { if (inH > 0.5 || msk(g0(s)) < 0.5 || g2(s).y < chin) continue; v = rel(s); L = 1.0; }   // la cara se corta bajo la barbilla
    float wob = (vn(vec2(f.x / (7.0 * px), yb * 0.23 + t * 6.0)) - 0.5) * 3.2 * px * (0.4 + glitch) + (vn(vec2(f.x / (1.8 * px), yb + t * 30.0)) - 0.5) * 0.9 * px * glitch + sin(f.x / px * 0.16 + yb * 0.5 + t * 3.0) * 1.1 * px;
    float d = abs(f.y - (yb + v * D * (L > 1.5 ? 1.3 : 1.0) + wob)); if (d < best) { best = d; bv = v; lay = L; } }
  return vec4(1.0 - smoothstep(w * 0.5, w * 0.5 + 1.4 * px, best), bv, lay, 0.0); }
vec3 sh3(vec2 f){
  float P = 8.0 * px / lines, D = 30.0 * px * amt * (1.0 + 0.4 * lo), inH = texture(HT, f / res).g, inF = msk(g0(f)) * step(chin, g2(f).y);
  vec4 r = wl(f, P, D, 1.6 * px, inH);
  vec3 fill = inH > 0.5 ? vec3(0.0, 0.07, 0.1) : vec3(0.025, 0.02, 0.11) * inF;
  if (r.z < 0.5) return fill;
  vec3 lc;
  if (r.z > 1.5) lc = mix(vec3(0.08, 0.55, 0.75), vec3(0.62, 1.0, 1.0), smoothstep(0.3, 1.0, r.y));
  else { lc = mix(vec3(0.2, 0.18, 0.82), vec3(0.6, 0.5, 1.0), smoothstep(0.25, 1.0, r.y)) + vec3(0.25, 0.0, 0.2) * smoothstep(0.75, 1.0, r.y) * vari;
    float S = hc.z; vec2 e1 = (f - ex.xy) / vec2(0.14 * S, 0.055 * S), e2 = (f - ex.zw) / vec2(0.14 * S, 0.055 * S);
    lc = mix(lc, vec3(1.0, 0.38, 0.72), smoothstep(0.0, 0.55, max(1.0 - length(e1), 1.0 - length(e2))) * (0.75 + 0.25 * sin(t * 2.3))); }
  return mix(fill, lc * (0.7 + 0.6 * r.y), r.x); }
vec3 fx(vec2 f){
  float tear = step(0.86, h21(vec2(floor(f.y / (9.0 * px)), floor(t * 14.0)))) * kenv * 14.0 * px * glitch; f.x += tear;
  return sh3(f) + vec3(0.01, 0.012, 0.03) * h21(floor(f / (2.0 * px)) + floor(t * 20.0)); }`,   // la aberración cromática la pone el acabado general (preset: chroma)

// 22 · GAFAS DE ATARDECER (vídeo de referencia): cara negra con los cantos en azul, gorro y camiseta de líneas blancas que
// suben con el relieve, cuello y chaqueta en arcoíris, y unas gafas con una puesta de sol reflejada. Todo va pegado a la
// cabeza en 3D (posición en el modelo, G2): al girar, el gorro, la montura y la ropa giran con ella.
// em = punto medio entre los ojos y tamaño de la cara en el modelo
shades: `
uniform vec4 em;
vec3 hsv(float h, float s, float v){ vec3 p = abs(fract(vec3(h) + vec3(1.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0); return v * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), s); }
float bx(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
// líneas horizontales que suben con el relieve y se quiebran en pliegues; y = cuánto mide un paso en píxeles
float zeb(vec2 f, vec4 b, vec3 q, float P, float w, out float ph){ float fold = abs(fract(q.x * 3.1 + 0.35 * vn(vec2(q.y * 2.6, 3.0))) - 0.5) * 0.9 + (vn(vec2(q.x * 7.0, q.y * 2.0 + 5.0)) - 0.5) * 0.9; ph = f.y / P + b.r * hc.z * 0.42 / P * amt + fold * 1.5 * amt + sin(q.x * 14.0 + t * 1.3) * 0.12 * (1.0 + lo * 2.0) - t * 0.35 * spd; float g = min(fwidth(ph), 0.8); return clamp((w - abs(fract(ph) - 0.5)) / max(g, 1e-3) + 0.5, 0.0, 1.0); }
vec3 sunset(vec2 q, float side){ float H = 0.1 + 0.16 * sin(t * 0.21 + side * 1.4) + 0.1 * vari; float y = q.y - H, sx = q.x - 0.25 * sin(t * 0.17 + side * 2.0), n = vn(vec2(q.x * 3.0 + t * 0.1, q.y * 9.0)); vec3 c;
  if (y > 0.0) { c = mix(vec3(1.0, 0.72, 0.16), vec3(0.75, 0.1, 0.02), smoothstep(0.0, 0.95, y + (n - 0.5) * 0.25)); c = mix(c, vec3(0.35, 0.02, 0.02), smoothstep(0.55, 1.2, y)); c += vec3(1.0, 0.85, 0.45) * exp(-(sx * sx * 5.0 + y * y * 22.0)) * (1.3 + 0.7 * lo + kenv); c += vec3(1.0, 0.5, 0.1) * 0.35 * smoothstep(0.5, 0.8, n) * smoothstep(0.8, 0.1, y); }
  else { float rp = vn(vec2(q.x * 6.0, y * 42.0 / (0.35 - y) + t * 1.6)); c = mix(vec3(0.95, 0.3, 0.03), vec3(0.3, 0.03, 0.01), smoothstep(0.0, -0.95, y)); c *= 0.55 + 0.6 * rp; c += vec3(1.0, 0.75, 0.25) * exp(-sx * sx * 14.0) * smoothstep(0.52, 0.8, rp) * smoothstep(-1.0, -0.02, y); }
  return c; }
vec3 fx(vec2 f){
  vec4 a = g0(f), b = g1(f), c = g2(f); if (msk(a) < 0.5) return vec3(0.0);
  vec3 q = (c.xyz - em.xyz) / em.w, n = nrm(b), col = vec3(0.0); float P = 13.0 * px / lines, ph, back = smoothstep(-0.12, -0.75, q.z), L = lum(a.rgb);
  float brim = mix(0.335 - 0.32 * q.x * q.x, -0.02, back) + 0.012 * sin(q.x * 9.0), jaw = mix(-0.74, -0.3, smoothstep(-0.12, -0.62, q.z)), fr = pow(clamp(1.0 - n.z, 0.0, 2.0), 3.0);
  bool hat = q.y > brim, neck = q.y < jaw && !(q.y < -1.02 + 0.3 * q.x * q.x - 0.12 * max(0.0, -q.z) || abs(q.x) > 0.46);
  if (hat) { float ln = zeb(f, b, q, P, 0.2 + 0.05 * hi, ph); col = vec3(0.94, 0.95, 1.0) * ln * (0.6 + 0.5 * n.z); float e = abs(q.y - brim); col += vec3(0.25, 0.35, 1.0) * smoothstep(0.022, 0.0, e) * 0.8; }
  else if (q.y >= jaw) { // cara: negra; la luz azul entra desde abajo y dibuja nariz, labios y barbilla
    vec2 d = vec2(1.6 * px, 0.0); float lx = lum(g0(f + d.xy).rgb) - lum(g0(f - d.xy).rgb), ly = lum(g0(f + d.yx).rgb) - lum(g0(f - d.yx).rgb), ft = smoothstep(0.1, 0.3, length(vec2(lx, ly)));
    float und = smoothstep(0.28, 0.85, -n.y) * smoothstep(0.1, -0.16, q.y); vec3 nb = mix(vec3(0.2, 0.26, 1.0), vec3(0.62, 0.45, 1.0), vn(q.xy * 6.0 + t * 0.2)); col = nb * (und * 0.85 + ft * 0.4 * smoothstep(0.1, -0.15, q.y) + fr * 0.55) * (0.8 + 0.5 * mi); col += vec3(0.008, 0.01, 0.03) * (0.5 + L);
    // gafas: dos cristales de aviador sobre la posición en el modelo, con montura fina y puente
    float fz = smoothstep(-0.34, -0.2, q.z); vec2 g = vec2(abs(q.x), q.y); vec2 lc = vec2(0.205, -0.035), lp = g - lc; lp.x += 0.1 * lp.y * step(lp.y, 0.0); float dl = bx(lp, vec2(0.158, 0.128), 0.085), w = fwidth(g.x) + fwidth(g.y); float lens = smoothstep(w, -w, dl) * fz, rim = smoothstep(0.016 + w, 0.008, abs(dl - 0.004)) * fz, brd = smoothstep(0.012 + w, 0.004, abs(g.y - 0.035 + g.x * 0.3)) * step(g.x, 0.06) * fz, arm = smoothstep(0.016 + w, 0.006, abs(q.y - 0.02)) * step(0.36, g.x) * step(-0.62, q.z) * (1.0 - fz * step(dl, 0.0));
    vec3 sun = sunset(vec2((q.x - sign(q.x) * 0.205) / 0.16 * 1.1, (q.y + 0.035) / 0.128), sign(q.x)); sun *= (sign(q.x) > 0.0 ? 1.0 : 0.72) * (0.85 + 0.35 * lo); sun += vec3(1.0, 0.8, 0.6) * smoothstep(0.02, 0.0, abs(lp.x * 0.8 + lp.y - 0.06)) * 0.12; col = mix(col, sun, lens); col = mix(col, vec3(0.3, 0.36, 0.75) * (0.4 + 0.9 * max(n.y, 0.0)), max(rim * 0.9, max(brd, arm * 0.8)) * (1.0 - lens * 0.85)); }
  else if (neck) { // cuello: arcoíris suave con la sombra de la barbilla en el centro
    float h = q.x * 1.15 + vn(q.xy * 2.6 + t * 0.13) * 0.75 + t * 0.07 * spd; col = hsv(h, 0.82, 1.0) * (0.35 + 0.75 * n.z); col *= smoothstep(0.02, 0.16, abs(q.x) + 0.1 * vn(vec2(q.y * 9.0, t * 0.2)) - 0.03) ; col *= smoothstep(0.0, 0.07, jaw - q.y); }
  else { // ropa: camiseta blanca y chaqueta arcoíris con solapas
    float lap = abs(q.x) - 0.3 - 0.1 * (q.y + 1.2), jk = smoothstep(0.0, 0.012, lap); float ln = zeb(f, b, q, P * 0.8, 0.22 + 0.05 * hi, ph); vec3 wh = vec3(0.86, 0.87, 0.95) * ln * (0.55 + 0.4 * n.z); float h = q.x * 1.5 + vn(vec2(q.x * 4.0, q.y * 1.2 + t * 0.1)) * 0.45 + t * 0.09 * spd; vec3 rb = hsv(h, 0.8, 1.0) * (ln * 0.95 + (1.0 - ln) * 0.3) * (0.5 + 0.6 * n.z); col = mix(wh, rb, jk); col *= 1.0 - 0.85 * smoothstep(0.02, 0.0, abs(lap)); }
  return col; }`,

// 17 · SYNTHWAVE: la cabeza roja hecha de capas apiladas sobre una rejilla de neón que avanza, columna de partículas
// y un rótulo de neón que aparece de vez en cuando
synthwave: `
vec3 fx(vec2 f){
  vec2 uv = f / res; vec4 a = g0(f), b = g1(f), c = g2(f); float m = msk(a);
  float hz = 0.56; vec3 col = vec3(0.0);
  if (uv.y < hz) { float y = hz - uv.y, z = 0.09 / y, x = (uv.x - 0.5) * res.x / res.y * z;
    vec2 gp = vec2(x * 2.2, z * 1.6 + t * 0.6), gd = abs(fract(gp + 0.5) - 0.5) / fwidth(gp);
    col = vec3(0.32, 0.12, 1.0) * (1.0 - smoothstep(0.0, 1.2, min(gd.x, gd.y))) * smoothstep(0.0, 0.12, y) * (0.9 + 0.4 * lo) + vec3(0.06, 0.0, 0.2) * smoothstep(0.25, 0.0, y);
    col += vec3(0.9, 0.05, 0.2) * 0.25 * exp(-pow(length((f - hc.xy - vec2(0.0, -0.9 * hc.z)) / (hc.z * vec2(1.6, 0.45))), 2.0)); }
  float dx = (uv.x - 0.64) * res.x / res.y;
  vec2 pc = vec2(dx, uv.y - t * 0.05) * 60.0, pi = floor(pc); float ph = h21(pi);
  float pd = length(fract(pc) - 0.5 - (vec2(h21(pi + 1.3), h21(pi + 2.1)) - 0.5) * 0.6), inCol = smoothstep(0.035, 0.014, abs(dx));
  vec3 pcc = mix(mix(vec3(1.0, 0.2, 0.35), vec3(0.4, 0.35, 1.0), step(0.75, h21(pi + 5.0))), vec3(1.0), step(0.9, h21(pi + 9.0)));
  col += pcc * step(0.5, ph) * (1.0 - smoothstep(0.08, 0.2, pd)) * inCol * (0.6 + 0.4 * sin(t * 6.0 + ph * 30.0)) * (1.0 + hi) + vec3(0.35, 0.2, 0.6) * inCol * 0.12;
  if (m > 0.5) { float s = shd(a, b), rid = 0.5 + 0.5 * cos(c.y * 34.0 * lines * 2.0 * PI); vec3 n = nrm(b);
    col = vec3(0.95, 0.04, 0.12) * (0.3 + 0.75 * s) * mix(0.5, 1.12, rid) * amt + vec3(1.0, 0.25, 0.4) * pow(1.0 - n.z, 2.0) * 0.6;
    col += vec3(1.0, 0.3, 0.45) * smoothstep(yBot + 0.35 * (yTop - yBot), yBot, c.y) * 0.4 + kenv * 0.15 * glitch; }
  vec4 tx = texture(TX, f / res - toff); float tc = fract(t / 16.0), tv = smoothstep(0.0, 0.04, tc) * (1.0 - smoothstep(0.14, 0.2, tc));
  return col + vec3(0.45, 0.15, 1.0) * tx.a * txt * tv * 1.4; }`,

// 18 · CEBRA DE MÁRMOL: rayas negras y blancas onduladas pegadas a la superficie, punteado fino, y ventanas cubistas
// (trozos desplazados, huecos, rombos) que cambian con cada escena; una escena repite la cabeza en eco
zebra: `
vec3 zeb(vec2 f, vec2 g, float phs){ vec4 a = g0(g), b = g1(g), c = g2(g); float m = msk(a), s = shd(a, b);
  float w = sin(2.0 * PI * ((f.y / px) * 0.05 * lines + b.r * 5.5 * amt * lines * (1.0 + 0.2 * lo) + 4.5 * fbm(c.xy * 2.4 + c.z * 2.0 + 3.0 + t * 0.03) + phs));
  float stp = smoothstep(-0.18, 0.18, w), grain = h21(floor(f / px));
  float v = stp * (0.16 + 0.95 * s) * (0.72 + 0.32 * grain) + (1.0 - stp) * 0.02;
  vec3 bgc = vec3(0.1 + 0.025 * sin(f.y / px * 0.33 + 3.0 * fbm(f / res * 3.0))) * (0.8 + 0.4 * grain);
  return mix(bgc, vec3(v), m); }
vec3 fx(vec2 f){
  vec3 col = zeb(f, f, 0.0);
  if (sv > 3.5 && sv < 4.5) { for (int k = -1; k <= 1; k += 2) { vec2 g = f + vec2(float(k) * 0.62 * hc.z, -0.04 * hc.z); if (msk(g0(f)) < 0.5 && msk(g0(g)) > 0.5) col = zeb(f, g, float(k) * 0.3) * 0.8; } }
  for (int i = 0; i < 4; i++) { if (float(i) >= nwin) break;
    vec2 q = hq(f) - win[i].xy; vec2 hs = vec2(win[i].z, win[i].z * wino[i].w);
    float d = win[i].w < 0.5 ? max(abs(q.x) - hs.x, abs(q.y) - hs.y) : (abs(q.x) / hs.x + abs(q.y) / hs.y - 1.0) * min(hs.x, hs.y);
    vec2 gw = f + wino[i].xy * hc.z * (1.0 + 0.5 * kenv * glitch); if (max(msk(g0(f)), msk(g0(gw))) < 0.5) continue;
    if (d < 0.0) { vec3 inner = zeb(f, gw, wino[i].z);
      if (win[i].w > 1.5) inner = zeb(f, f + vec2(0.0, 0.02) * hc.z, wino[i].z + 0.5) * 0.35;
      col = inner * (1.0 - smoothstep(-0.035, 0.0, d) * 0.85); }
    else col *= 1.0 - 0.6 * smoothstep(0.05, 0.0, d) * step(0.0, q.x + q.y); }
  return col; }`,
};

// ------------------------------------------------------------------ catálogo: escenas, cámara y gestos
// escena: d duración (s) · v variante · k mandos (vec4) · cam desplazamientos de cámara (grados, zoom ×, sx/sy pantalla)
// ease: segundos de transición suave de cámara (si no, corte seco) · vc punto del vórtice · win ventanas cubistas
const E = (d, v, k, cam, x = {}) => ({ d, v, k, cam, ...x });
export const FX = {
  mosh: { n: 'Mármol magenta', fb: 1, scenes: [
    E(4.5, 0, [0.5, 0.35, 1.0, 0.55], { yaw: -22, tilt: 4, zoom: 1.45, y: 0.05 }),
    E(1.3, 0, [0.0, 0.05, 1.45, 0.3], { yaw: -30, tilt: 2, zoom: 1.75, sx: 0.12 }),
    E(5.0, 0, [0.55, 0.6, 1.0, 0.45], { yaw: -12, tilt: 6, zoom: 1.4 }),
    E(6.5, 0, [0.75, 0.9, 1.0, 0.1], { yaw: 2, tilt: 8, zoom: 1.35, yawV: -1 }),
    E(5.5, 0, [0.65, 0.8, 1.05, 0.25], { yaw: -6, tilt: 3, zoom: 1.5 }),
    E(3.0, 0, [0.45, 0.4, 1.0, 0.6], { yaw: -20, tilt: 5, zoom: 1.45 })],
    gest: { h1: 'fxScene', p3: 'fxLines', v2: 'fxGlitch', h2: 'fxAmt' } },
  phosphor: { n: 'Fósforo', txt: 'pixel', scenes: [E(30, 0, [1, 1, 0, 0], { yaw: 32, tilt: 24, zoom: 0.95, y: -0.2, sy: -0.14 })],
    gest: { h1: 'hdYaw', p3: 'fxLines', v2: 'fxGlitch', h2: 'hdLAz' } },
  moire: { n: 'Moiré iridiscente', scenes: [
    E(5, 0, [1, 0.9, 0, 0], { yaw: -28, tilt: -14, roll: -18, zoom: 1.25 }),
    E(8, 1, [0.55, 0.6, 0, 0], { yaw: -24, tilt: -18, roll: -14, zoom: 1.3, yawV: 0.4 }),
    E(6.5, 2, [0.12, 0.25, 1, 0], { yaw: -20, tilt: -22, roll: -10, zoom: 1.35 }),
    E(3.5, 3, [0.5, 0.8, 0, 0], { yaw: -26, tilt: -16, roll: -12, zoom: 1.3 }),
    E(5, 0, [1, 1, 0, 0], { yaw: -30, tilt: -10, roll: -16, zoom: 1.25 }),
    E(7.5, 4, [1, 1, 0, 1], { yaw: -10, tilt: -12, roll: -8, zoom: 2.1, y: -0.05 }),
    E(2.5, 1, [0.7, 0.8, 0, 0.3], { yaw: -24, tilt: -14, roll: -14, zoom: 1.3 })],
    gest: { h1: 'fxScene', p3: 'fxLines', v2: 'fxGlitch', h2: 'fxAmt' } },
  vortex: { n: 'Vórtice', frame: 1, scenes: [
    E(6, 0, [3, 1, 0.8, 1], { yaw: 8, tilt: 2 }, { vc: 0 }), E(5, 0, [-2, 1.1, 1.1, 1], { yaw: -6, tilt: 4 }, { vc: 0 }),
    E(5, 0, [3, 0.9, 0.9, 1], { yaw: 10, tilt: 0 }, { vc: 1 }), E(4, 0, [5, 1.2, 1.4, 0.8], { yaw: 0, tilt: 6 }, { vc: [0, 0.16, 0.1] }),
    E(6, 0, [2, 1, 0.7, 1.2], { yaw: -10, tilt: -2 }, { vc: 0 })],
    gest: { h1: 'fxScene', p3: 'fxLines', v2: 'fxSpeed', h2: 'fxAmt' } },
  sort: { n: 'Arrastre vertical', fb: 1, hold: 12, scenes: [
    E(0.7, 0, [0.4, 1.0, 0, 0], {}), E(0.4, 1, [1.0, 0.7, 0, 0], { zoom: 1.5, y: 0.1, tilt: -5 }), E(0.6, 2, [0.5, 1.3, 1, 0], { zoom: 1.35, y: 0.05 }),
    E(0.4, 3, [0.9, 0.6, 0, 0], { zoom: 1.2 }), E(0.9, 1, [0.9, 0.8, 0, 0], { zoom: 1.6, tilt: 8, y: -0.1 }), E(0.8, 2, [0.4, 1.4, 1, 0], { zoom: 1.5 }),
    E(0.3, 3, [1, 0.5, 0, 0], {}), E(1.4, 4, [0.5, 1.25, 0, 0], { zoom: 2.3, y: 0.18, yaw: 6 }), E(0.25, 3, [1, 0.4, 0, 0], {}), E(0.5, 5, [1, 1, 0, 1], { zoom: 1.2 })],
    gest: { h1: 'fxScene', p3: 'fxLines', v2: 'fxGlitch', h2: 'hdLAz' } },
  rutt: { n: 'Rutt-Etra verde', bounce: 1, scenes: [
    E(3, 0, [1, 1, 0, 0], { yaw: -10 }), E(3, 0, [1, 1, 0, 0], { yaw: 15, tilt: -5, zoom: 1.2 }), E(3, 0, [1.3, 1, 0, 0], { yaw: 0, zoom: 0.85, y: -0.1 }), E(2.5, 0, [0.8, 1, 0, 0], { yaw: -25, zoom: 1.4 })],
    gest: { h1: 'hdYaw', p3: 'fxLines', v2: 'fxAmt', h2: 'fxGlitch' } },
  synth: { n: 'Sintetizador analógico', fb: 1, hold: 15, scenes: [
    [0.4, 0], [0.45, 1], [0.25, 2], [0.3, 1], [0.25, 2, 0], [0.3, 9], [0.3, 3], [0.6, 4], [0.9, 5], [0.6, 4], [0.45, 6], [0.35, 7], [0.9, 8], [0.3, 4], [0.3, 3],
    [0.35, 6], [0.6, 3], [0.3, 8], [0.35, 6], [1.4, 6, 1], [0.5, 9], [0.25, 2, 1], [0.6, 9], [0.3, 8], [0.3, 9], [0.6, 6], [0.6, 3], [0.3, 6], [0.3, 3], [0.3, 7],
    [0.3, 3], [0.6, 6, 1], [0.3, 9], [0.5, 6], [0.5, 9], [0.3, 5], [0.6, 6, 1], [0.6, 3]]
    .map(([d, v, x = 0], i) => E(d, v, [x, x, 0, 0], { yaw: [-8, 12, 0, 20, -15][i % 5], tilt: [0, 6, -4, 2, 8][i % 4], zoom: [1, 1.25, 0.9, 1.5, 1.1][i % 5] })),
    gest: { h1: 'fxScene', p3: 'fxLines', v2: 'fxGlitch', h2: 'fxAmt' } },
  spectral: { n: 'Glitch espectral', scenes: [
    [0.4, 0], [0.35, 3], [0.15, 2], [0.4, 0], [0.7, 3], [0.3, 0], [1.7, 2], [1.2, 2], [0.35, 1], [0.7, 0], [0.4, 3], [0.2, 0], [0.25, 1], [0.3, 0], [0.4, 3]]
    .map(([d, v], i) => E(d, v, [0, 0, 0, 0], { yaw: [-12, -4, -16, -8][i % 4], tilt: 12, zoom: [1.9, 2.0, 1.85][i % 3], y: -0.05 })),
    gest: { h1: 'fxScene', p3: 'fxLines', v2: 'fxGlitch', h2: 'fxAmt' } },
  cyan: { n: 'Líneas de cian', scenes: [E(30, 0, [0, 0, 0, 0], { yaw: -30, tilt: -12, zoom: 1.6, sx: -0.1 })],
    gest: { h1: 'hdYaw', p3: 'fxLines', v2: 'fxAmt', h2: 'hdLAz' } },
  joy: { n: 'Líneas de luz', txt: 'stack', scenes: [E(60, 0, [1, 0, 0, 0], { tilt: -34, zoom: 1.35, y: 0.22 })],
    gest: { h1: 'fxVar', p3: 'fxLines', v2: 'fxAmt', h2: 'hdYaw' } },
  cut: { n: 'Corte de luz', split: 1, threads: 1, scenes: [E(60, 0, [1, 0, 0, 0], { tilt: 10, zoom: 1.15, y: -0.05 })],
    gest: { h1: 'hdYaw', p3: 'fxLines', v2: 'fxAmt', h2: 'fxVar' } },
  neon: { n: 'Sueño neón', fb: 1, scenes: [
    E(3.2, 0, [1, 0.6, 0, 0], { yaw: -30, tilt: -25, roll: -18, zoom: 1.5 }, { ease: 1.4 }), E(2.6, 0, [1, 0.35, 0, 0], { yaw: -5, tilt: 10, roll: 4, zoom: 1.35 }, { ease: 1.6 }),
    E(3.0, 0, [1, 0.7, 0, 0], { yaw: 5, tilt: 22, roll: 0, zoom: 1.25 }, { ease: 1.6 }), E(2.2, 0, [1, 0.5, 0, 0], { yaw: 15, tilt: -12, roll: 10, zoom: 1.3 }, { ease: 1.3 })],
    gest: { h1: 'hdYaw', p3: 'hdTilt', v2: 'fxGlitch', h2: 'fxVar' } },
  vhs: { n: 'Cebra VHS', scenes: [
    E(2.5, 0, [0, 1, 0, 0], { yaw: 40, zoom: 1.0, y: 0.05 }), E(2.0, 0, [0, 1, 0, 0], { yaw: 28, zoom: 1.1, tilt: 4 }), E(2.0, 0, [0, 1, 0, 0], { yaw: 55, zoom: 0.95 })],
    gest: { h1: 'fxScene', p3: 'fxLines', v2: 'fxGlitch', h2: 'fxAmt' } },
  vhs2: { n: 'VHS azul', look: 'vhs', scenes: [E(2.2, 0, [0, 0.75, 1, 0], { yaw: 85, tilt: -16, zoom: 1.0 }), E(2.0, 0, [0, 0.7, 1, 0], { yaw: 78, tilt: -20, zoom: 1.1 })],
    gest: { h1: 'fxScene', p3: 'fxLines', v2: 'fxGlitch', h2: 'fxAmt' } },
  fire: { n: 'Infierno', scenes: [
    E(1.8, 0, [0, 0, 0, 0], { yaw: 60, tilt: -5, zoom: 1.1, sx: 0.1, y: -0.1 }), E(0.35, 1), E(0.25, 2), E(0.2, 3),
    E(2.0, 0, [0, 0, 0, 0], { yaw: 40, tilt: 0, zoom: 1.15, sx: 0.05 }), E(1.3, 1), E(1.6, 0, [0, 0, 0, 0], { yaw: 10, zoom: 1.2, tilt: 4 }), E(1.3, 2),
    E(0.6, 0, [0, 0, 0, 0], { yaw: -20, zoom: 1.15 }), E(1.3, 3), E(1.0, 0, [0, 0, 0, 0], { yaw: 70, zoom: 1.05, sx: 0.12 })],
    gest: { h1: 'fxScene', p3: 'fxLines', v2: 'fxGlitch', h2: 'hdLAz' } },
  frost: { n: 'Escarcha', scenes: [E(30, 0, [0, 0, 0, 0], { tilt: -6, zoom: 1.4 })],
    gest: { h1: 'hdYaw', p3: 'fxLines', v2: 'fxSpeed', h2: 'fxAmt' } },
  skull: { n: 'Calavera digital', eyes: 1, scenes: [E(30, 0, [1, 1, 0, 0], { yaw: -8, zoom: 1.1, sx: -0.15 })],
    gest: { h1: 'hdYaw', p3: 'fxLines', v2: 'fxGlitch', h2: 'fxVar' } },
  synthwave: { n: 'Synthwave', txt: 'neon', scenes: [E(60, 0, [0, 0, 0, 0], { tilt: 8, zoom: 0.72, sx: -0.32, sy: -0.34 })],
    gest: { h1: 'hdYaw', p3: 'fxLines', v2: 'fxSpeed', h2: 'hdLAz' } },
  zebra: { n: 'Cebra de mármol', scenes: [
    E(3.6, 0, 0, { yaw: 35, tilt: -12, roll: 18, zoom: 1.9, y: 0.05 }, { win: [[0.05, 0.1, 0.22, 0, 0.12, -0.05, 0.5, 1]] }),
    E(3.6, 0, 0, { yaw: 18, tilt: 4, zoom: 0.85, y: -0.15 }, { win: [[0.12, 0.05, 0.28, 0, -0.08, 0.04, 0.3, 1.1], [-0.1, -0.55, 0.3, 0, 0.1, 0.0, 0.6, 0.45]] }),
    E(3.6, 0, 0, { yaw: -32, tilt: 6, zoom: 1.2 }, { win: [[0.15, 0.35, 0.2, 1, 0.06, 0.06, 0.4, 1.2], [-0.05, 0.42, 0.14, 1, -0.05, 0.08, 0.8, 1.0], [0.25, 0.2, 0.12, 1, 0.08, -0.04, 0.2, 1.5]] }),
    E(3.6, 0, 0, { yaw: 8, tilt: -14, zoom: 1.6 }, { win: [[0.0, 0.15, 0.24, 1, 0.0, 0.0, 0.5, 1.25], [0.0, 0.15, 0.12, 2, 0, 0, 0.2, 1.25]] }),
    E(3.6, 4, 0, { yaw: -15, tilt: 10, zoom: 1.0 }),
    E(3.6, 0, 0, { yaw: 25, tilt: 4, zoom: 1.4 }, { win: [[0.0, 0.1, 0.3, 2, 0, 0, 0.5, 0.6], [0.12, -0.25, 0.22, 1, 0.04, -0.03, 0.2, 1.2]] }),
    E(4.0, 0, 0, { yaw: -22, tilt: -26, zoom: 1.3, y: 0.1 }, { win: [[0.0, 0.45, 0.34, 0, 0.0, 0.08, 0.5, 0.6], [-0.25, 0.25, 0.1, 0, -0.04, 0.0, 0.3, 1.0]] }),
    E(6.0, 0, 0, { yaw: 10, tilt: 8, zoom: 0.8, y: -0.1 }, { win: [[0.0, -0.75, 0.3, 1, 0.05, 0.05, 0.5, 1.0]] })],
    gest: { h1: 'fxScene', p3: 'fxLines', v2: 'fxGlitch', h2: 'fxAmt' } },
};
// RED DE COLORES (imagen de referencia): primer plano de frente, la cara llena el encuadre. Audio asignable (fmABass…)
export const FM_AUD = ['Nada', 'Explosión de rayos', 'Densidad de la red', 'Grosor de línea', 'Girar el color', 'Ondular la red', 'Celdas irregulares', 'Acercar la red', 'Brillo', 'Relieve', 'Bandas de color', 'Rayos más largos', 'Fluido (soplo)', 'Partículas (ráfaga)', 'Glitch'];
FX.mesh = { n: 'Red de colores', mesh: 1, phZ: 0.3, scenes: [
  E(14, 0, [0, 0, 0, 0], { yaw: 6, tilt: -4, roll: -6, zoom: 2.5, y: 0.2 }, { ease: 2.5 }),
  E(12, 0, [0, 0, 0, 0], { yaw: -5, tilt: 0, roll: 4, zoom: 2.3, y: 0.18 }, { ease: 2.5 }),
  E(12, 0, [0, 0, 0, 0], { yaw: 12, tilt: -7, roll: -3, zoom: 2.75, y: 0.24 }, { ease: 2.5 })],
  gest: { h1: 'hdYaw', p3: 'fmCells', v2: 'fmRay', h2: 'fmHueOff' } };
// TINTA PARTIDA (vídeo de referencia de 10 s, analizado fotograma a fotograma): busto de tinta blanca sobre negro con
// grano pegado a la piel, goteo vertical y la cabeza cortada en losas. sl = [[derecha dx, dy], [izquierda dx, dy]]
// (unidades de la cabeza): reposo con una raya fina, la losa derecha (pelo y hombro) sube y se aparta, luego cae por
// debajo, vuelve, y la izquierda se desliza un poco. K = [umbral, rayado de penumbra, -, -]
FX.ink = { n: 'Tinta partida', slabs: 1, cuts: [-0.37, 0.29], scenes: [
  E(0.45, 0, [0.0, 0.6, 0, 0], { yaw: -15, tilt: 6, zoom: 1.12, y: 0.58 }, { sl: [[0.0, 0.0], [0, 0]] }),
  E(2.9, 0, [0.05, 0.7, 0, 0], { yaw: -15, tilt: 6, zoom: 1.12, y: 0.58 }, { sl: [[0.12, 0.34], [0, 0]] }),
  E(1.4, 0, [0.0, 0.9, 0, 0], { yaw: -15, tilt: 6, zoom: 1.12, y: 0.58 }, { sl: [[0.2, -0.14], [0, 0]] }),
  E(1.6, 0, [0.08, 1.0, 0, 0], { yaw: -15, tilt: 6, zoom: 1.12, y: 0.58 }, { sl: [[0.04, 0.03], [-0.05, -0.07]] }),
  E(2.3, 0, [0.04, 0.8, 0, 0], { yaw: -15, tilt: 6, zoom: 1.12, y: 0.58 }, { sl: [[0.1, 0.36], [-0.02, -0.03]] }),
  E(1.35, 0, [0.0, 0.6, 0, 0], { yaw: -15, tilt: 6, zoom: 1.12, y: 0.58 }, { sl: [[0.015, 0.01], [0, 0]] })],
  gest: { h1: 'fxScene', p3: 'fxLines', v2: 'fxAmt', h2: 'hdLAz' } };
// manos de neón: cada escena trae dos poses de mano [x, y (en caras, desde el centro de la cara), giro, tamaño, abrir dedos,
// doblar dedos] y una tercera que cruza por debajo cuando «Variación» pasa de 0,75
const HAND3 = [0.05, -1.05, 0.15, 1.05, 0.9, 0.2];
FX.shades = { n: 'Gafas de atardecer', em: 1, scenes: [
  E(5.0, 0, [1, 0, 0, 0], { yaw: -15, tilt: 2, zoom: 1.2, y: 0.12 }, { ease: 2.6 }), E(4.0, 0, [1, 0, 0, 0], { yaw: 12, tilt: 4, zoom: 1.3, y: 0.08 }, { ease: 2.4 }), E(4.5, 0, [1, 0, 0, 0], { yaw: 24, tilt: -2, zoom: 1.2, y: 0.12 }, { ease: 2.6 }), E(4.0, 0, [1, 0, 0, 0], { yaw: 0, tilt: 7, zoom: 1.5, y: 0.02 }, { ease: 2.4 })],
  gest: { h1: 'hdYaw', p3: 'fxLines', v2: 'fxAmt', h2: 'fxVar' } };
FX.hands = { n: 'Manos de neón', hands: 1, scenes: [
  E(5.5, 0, [1, 0, 0, 0], { yaw: -10, tilt: 4, zoom: 1.15 }, { ease: 1.6, hands: [[0.62, 0.12, 0.45, 1.0, 0.85, 0.15], [-0.95, 0.05, -0.35, 0.95, 0.9, 0.1]] }),
  E(5.0, 0, [1, 0, 0, 0], { yaw: 6, tilt: 2, zoom: 1.2 }, { ease: 1.6, hands: [[0.42, 0.98, 1.7, 1.05, 0.95, 0.35], [-0.92, -0.05, -0.25, 0.95, 0.95, 0.15]] }),
  E(4.5, 0, [1, 0, 0, 0], { yaw: -4, tilt: 6, zoom: 1.3 }, { ease: 1.4, hands: [[0.27, 0.2, 0.75, 0.95, 0.6, 0.1], [-0.85, -0.55, -0.7, 0.9, 0.8, 0.25]] }),
  E(5.0, 0, [1, 0, 0, 0], { yaw: 0, tilt: 0, zoom: 1.1 }, { ease: 1.8, hands: [[0.9, 0.05, 0.25, 1.0, 1.0, 0.05], [-0.9, 0.05, -0.25, 1.0, 1.0, 0.05]] }),
  E(4.5, 0, [1, 0, 0, 0], { yaw: 12, tilt: -3, zoom: 1.25 }, { ease: 1.5, hands: [[0.15, -0.35, 1.25, 1.0, 0.5, 0.3], [-0.62, 0.88, -1.35, 0.95, 0.9, 0.3]] }),
  E(5.0, 0, [1, 0, 0, 0], { yaw: -6, tilt: 8, zoom: 1.15 }, { ease: 1.6, hands: [[0.72, 0.78, 1.0, 1.05, 0.9, 0.55], [-0.76, 0.72, -1.0, 1.05, 0.9, 0.55]] })],
  gest: { h1: 'fxScene', p3: 'fxLines', v2: 'fxAmt', h2: 'fxVar' } };
// ---- CARA LÍNEAS (7 vídeos): líneas de relieve vectoriales con estela, color y relleno propios.
// vec: sp separación (px a 1080), D cuánto suben con el relieve (fracción del alto), w grosor (px), bgA líneas también en el
// fondo, col 0 = de c1 a c2 según la luz (c3 = brillo) / 1 = arcoíris, dash = puntos (px). V0 = estela (velocidad vertical
// en px por fotograma, + arriba / − abajo; abanico; persistencia; zona: 1 solo debajo de la cara, −1 encima), V1 = relleno
// (cantidad, tamaño de punto, más claro abajo, destellos), V2 = fondo (color y viñeta), V3 = color del relleno y halo
const LG = { h1: 'hdYaw', p3: 'fxLines', v2: 'fxAmt', h2: 'hdLAz', r2: 'fxLSp' };
const VEC = (n, cam, vec, x = {}) => ({ n, vec, gest: LG, scenes: [E(60, 0, [0, 0, 0, 0], cam)], ...x });
Object.assign(FX, {
  lnFlame: VEC('Líneas · Llama', { yaw: -58, tilt: -22, zoom: 1.0, y: -0.25, sx: 0.12 }, { sp: 7, D: 0.3, w: 1.6, bgA: 0, col: 0, c1: '#6a0808', c2: '#ff3a1a', c3: '#ffe27a', V0: [3.6, 0.35, 0.988, -1], V1: [0, 0, 0, 0], V2: [0.12, 0.0, 0.0, 0.6], V3: [1, 0.3, 0.1, 0.0] }),
  lnViolet: VEC('Líneas · Perfil violeta', { yaw: -64, tilt: -28, roll: -18, zoom: 1.05, y: -0.05 }, { sp: 38, D: 0.06, w: 1.5, bgA: 0, col: 0, c1: '#6a7aff', c2: '#c8f4ff', c3: '#ffffff', V0: [0, 0, 0, 0], V1: [0.9, 3, 0, 0], V2: [0.07, 0.02, 0.16, 0.8], V3: [0.62, 0.2, 0.95, 0.9] }),
  lnGold: VEC('Líneas · Embudo dorado', { yaw: 0, tilt: 8, zoom: 0.85, y: -0.55 }, { sp: 12, D: 0.16, w: 1.6, bgA: 0, col: 0, c1: '#7a3a00', c2: '#ffb21a', c3: '#fff2a0', V0: [3.0, 1.1, 0.975, -1], V1: [1.0, 2, 1, 0], V2: [0.06, 0.025, 0.0, 0.7], V3: [1.0, 0.68, 0.12, 1.2] }),
  lnSilver: VEC('Líneas · Plata derretida', { yaw: 6, tilt: 18, zoom: 1.15, y: 0.05 }, { sp: 6, D: 0.12, w: 1.3, bgA: 0, col: 0, c1: '#3a4a6a', c2: '#dfe8ff', c3: '#ffffff', V0: [-3.0, 0.0, 0.975, 1], V1: [0, 0, 0, 0], V2: [0.02, 0.03, 0.06, 0.7], V3: [0.6, 0.75, 1.0, 0.5] }),
  lnBlue: VEC('Líneas · Velo azul', { yaw: 0, tilt: 2, zoom: 0.95, y: 0.1 }, { sp: 8, D: 0.09, w: 2.2, bgA: 0, col: 0, dash: 5, c1: '#0a3a8a', c2: '#4ab8ff', c3: '#d8f4ff', V0: [-2.4, 1.6, 0.965, 1], V1: [0, 0, 0, 0], V2: [0.0, 0.03, 0.09, 0.8], V3: [0.2, 0.55, 1.0, 0.7] }),
  lnRainbow: VEC('Líneas · Arcoíris líquido', { yaw: 32, tilt: 6, zoom: 1.0, y: 0.05 }, { sp: 9, D: 0.1, w: 2.6, bgA: 0, col: 1, c1: '#000000', c2: '#ffffff', c3: '#ffffff', V0: [-3.4, 0.0, 0.982, 0], V1: [0, 0, 0, 0], V2: [0.0, 0.0, 0.0, 0.5], V3: [1, 1, 1, 0.35] }),
  lnMagenta: VEC('Líneas · Polvo magenta', { yaw: -62, tilt: -30, roll: -10, zoom: 0.95, y: -0.1 }, { sp: 5, D: 0.07, w: 1.1, bgA: 0, col: 0, dash: 3, c1: '#7a1ac0', c2: '#ff9af8', c3: '#ffffff', V0: [0, 0, 0, 0], V1: [0.25, 2, 0, 1], V2: [0.05, 0.0, 0.12, 0.8], V3: [0.85, 0.3, 1.0, 1.0] }),
});
for (const k of Object.keys(FX)) if (FX[k].vec) FX[k].look = 'vec';
export const FX_LIST = Object.entries(FX).map(([k, v]) => [k, v.n]);
// qué mueve cada gesto en cada efecto (el resto, como en Cara 3D: pellizco = zoom, 1 dedo ↕ = negro, 3 dedos = tono)
// parámetros fx* / fp* que de verdad cambian cada efecto: se miran en su propio GLSL y en cómo está definido
const usesC = {};
export function fxUses(id) { if (usesC[id]) return usesC[id]; const d = FX[id] || {}, G = LOOK[d.look || id] || '', h = k => new RegExp('\\b' + k + '\\b').test(G), U = new Set(['fxSpeed', 'fxKick', 'fpFluid', 'fpPart', 'fpGlitch']);
  if (h('amt') || d.vec || d.slabs || d.mesh) { U.add('fxAmt'); U.add('fxBass'); } if (h('lines') || d.vec || d.threads || d.mesh) U.add('fxLines'); if (h('glitch') || d.hold || (d.scenes || []).some(s => s.win)) U.add('fxGlitch'); if (h('vari') || d.split || d.slabs || d.hands) U.add('fxVar'); if (d.vec) U.add('fxLSp').add('fxLuz').add('fxLuzV');
  if ((d.scenes || []).length > 1) for (const k of ['fxScene', 'fxLen', 'fxAuto', 'fxBeat']) U.add(k); if (d.txt) U.add('fxText'); return usesC[id] = U; }
export const fxHasText = id => !!(FX[id] || {}).txt;
export function fxGestures(id) { const g = (FX[id] || {}).gest; if (!g) return null; const m = { p2: { k: 'hdZoom', mul: 1 } };
  // la escena va a saltos: cada décima de pantalla, una escena (y da la vuelta)
  for (const [s, k] of Object.entries(g)) m[s] = k === 'hdZoom' ? { k, mul: 1 } : k === 'fxScene' ? { k, st: 0.1, wrap: 1 } : { k };
  if (!m.r2) m.r2 = { k: 'fxSpeed' }; return m; }

// ------------------------------------------------------------------ motor
const D2R = Math.PI / 180;
const mul4 = (a, b) => { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k]; return r; };
const xf = (m, p) => { const r = [0, 0, 0, 0]; for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) r[i] += m[k * 4 + i] * (k < 3 ? p[k] : 1); return r; };
const CAMK = ['yaw', 'tilt', 'roll', 'zoom', 'y', 'sx', 'sy'];
const TXT = { pixel: 'LEA-FAR\nVISUALS', stack: 'LEA FAR VISUALS', neon: 'LEA-FAR' };

export class FaceFX {
  constructor(gl, R, head) {
    this.gl = gl; this.R = R; this.head = head; gl.getExtension('EXT_color_buffer_float');
    this.pG = compile(gl, VS_G, FS_G); this.pP = compile(gl, VS_P, FS_G); this.pC = compile(gl, FULLSCREEN_VS, FS_CP); this.pH = null; this.hp = null;
    this.progs = {}; this.qv = gl.createVertexArray(); this.cur = 0; this.tt = 0; this.sc = 0; this.st = 0; this.kenv = 0; this.k0 = 0; this.id = null;
    this.cv = null; this.ang = 0; this.toff = [0, 0]; this.photo = null; this.usePhoto = false; this.mid = null;
    this.TX = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.TX); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); this.lin();
  }
  lin(f = this.gl.LINEAR) { const gl = this.gl; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  prog(id) { const look = (FX[id] && FX[id].look) || id; return this.progs[look] ||= compile(this.gl, FULLSCREEN_VS, PRE + LOOK[look]); }
  // FOTO FIJA: { cv, DW, DH, data, asp, center, unit, eyes } de photoRelief(); null la quita
  setPhoto(r) {
    const gl = this.gl; this.photo = r; if (!r) return;
    if (!this.TP) { this.TP = gl.createTexture(); this.TDp = gl.createTexture(); this.pvao = gl.createVertexArray(); this.pvb = gl.createBuffer(); this.pib = gl.createBuffer(); }
    gl.bindTexture(gl.TEXTURE_2D, this.TP); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, r.cv); this.lin();
    gl.bindTexture(gl.TEXTURE_2D, this.TDp); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, r.DW, r.DH, 0, gl.RGBA, gl.FLOAT, r.data); this.lin();
    const W = r.DW, H = r.DH, v = new Float32Array(W * H * 2), idx = new Uint32Array((W - 1) * (H - 1) * 6); let k = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { v[(y * W + x) * 2] = (x + 0.5) / W; v[(y * W + x) * 2 + 1] = (y + 0.5) / H; }
    for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) { const a = y * W + x, b = a + 1, c = a + W, d = c + 1; idx.set([a, c, b, b, c, d], k); k += 6; }
    gl.bindVertexArray(this.pvao); gl.bindBuffer(gl.ARRAY_BUFFER, this.pvb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.pib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null); this.pn = idx.length;
    // hilos del corte: puntos del relieve cerca del eje
    this.pmid = []; for (let i = 0; i < 60; i++) { const yy = -0.85 + 1.7 * ((i * 0.618) % 1), gy = Math.round((1 - yy) / 2 * (H - 1)), gx = W >> 1, d = r.data[(gy * W + gx) * 4]; if (r.data[(gy * W + gx) * 4 + 1] > 0.5) this.pmid.push([0, yy, d * 0.6]); }
  }
  // puntos de la línea media de la cabeza (para los hilos que cruzan el corte)
  midline() { const m = this.head.m; if (this.mid && this.midM === m) return this.mid; this.midM = m; const out = [], p = m.pos, n = p.length / 3;
    let cy = 0, cz = 0, c = 0; for (let i = 0; i < n; i++) if (Math.abs(p[i * 3]) < 0.035) { cy += p[i * 3 + 1]; cz += p[i * 3 + 2]; c++; } cy /= c || 1; cz /= c || 1;
    for (let i = 0; i < n && out.length < 400; i += 3) if (Math.abs(p[i * 3]) < 0.035 && p[i * 3 + 1] > m.yBot + 0.15) out.push([0, cy + (p[i * 3 + 1] - cy) * 0.86, cz + (p[i * 3 + 2] - cz) * 0.86]);
    return (this.mid = out); }
  targets(W, H) {
    const gl = this.gl; if (this.G && this.G.w === W && this.G.h === H) return;
    if (this.G) { const o = this.G; o.t.forEach(t => gl.deleteTexture(t)); gl.deleteRenderbuffer(o.d); gl.deleteFramebuffer(o.fb); for (const f of this.F) { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.fb); } }
    const mk = fmt => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, W, H); this.lin(); return t; };
    const t = [mk(gl.RGBA8), mk(gl.RGBA16F), mk(gl.RGBA16F)], d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); t.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0));
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]);
    this.G = { t, d, fb, w: W, h: H };
    this.F = [0, 1].map(() => { const x = mk(gl.RGBA8), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t: x, fb: f }; });
    if (this.HB) { gl.deleteTexture(this.HB.t); gl.deleteFramebuffer(this.HB.fb); }
    { const x = mk(gl.RGBA8), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); this.HB = { t: x, fb: f }; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  clearFB() { const gl = this.gl; if (!this.F) return; for (const f of this.F) { gl.bindFramebuffer(gl.FRAMEBUFFER, f.fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); } }
  // escenas: avanzan solas (con corte en el bombo si cae cerca del final) o con el gesto (parámetro fxScene)
  scenes(def, P, dt, edge) {
    const n = def.scenes.length, sp = Math.round(P.fxScene || 0);
    if (sp !== this.lastSP) { if (this.lastSP !== undefined && n > 1) this.go(((sp % n) + n) % n); this.lastSP = sp; }
    this.st += dt * (P.fxSpeed ?? 1) ** 0.5;
    const S = def.scenes[this.sc], d = S.d * (P.fxLen ?? 1);
    if ((P.fxAuto ?? 1) > 0.5 && n > 1 && (this.st >= d || ((P.fxBeat ?? 1) > 0.5 && edge && this.st >= d * 0.85 && d > 0.6))) this.go((this.sc + 1) % n);
  }
  go(i) { this.sc = i; this.st = 0; }
  camera(P, def, S, W, H, dt, lv) {
    const c = S.cam || {}, ph = this.usePhoto, sw = P.hdSwing ?? 0, T = this.tt;
    this.ang += (P.hdSpin ?? 0) * dt;
    const tgt = { yaw: (P.hdYaw || 0) + (c.yaw || 0) + (c.yawV || 0) * this.st + (sw > 0 ? sw * Math.sin(T * 0.5) : this.ang), tilt: (P.hdTilt ?? 0) + (c.tilt || 0) + 2.5 * Math.sin(T * 0.4) * (P.hdSway ?? 1),
      roll: (P.hdRoll || 0) + (c.roll || 0), zoom: (P.hdZoom ?? 1) * (c.zoom || 1), y: (P.hdY || 0) + (c.y || 0), sx: c.sx || 0, sy: c.sy || 0 };
    if (def.split) { const sp = P.hdSpin ?? 0; tgt.yaw = (P.hdYaw || 0) - 35 + 40 * Math.sin(T * 0.45) + (sp ? this.ang : 0); }
    // Long Movie (Cara 3D): la secuencia de planos manda sobre el giro y las escenas, con cortes secos
    const sh = P.hdLM && !ph ? this.head.plano(P, dt) : null;
    if (sh) Object.assign(tgt, { yaw: sh.yaw, tilt: sh.tilt + 0.7 * Math.sin(T * 0.4) * (P.hdSway ?? 1), roll: sh.roll, zoom: sh.zoom, y: 0, sx: 0, sy: 0 });
    else if (this.head) this.head.lmOn = false;
    // transición suave (escenas con ease) o corte seco
    if (!this.cv || !S.ease || sh) this.cv = { ...tgt }; else { const k = 1 - Math.exp(-dt / Math.max(0.05, S.ease * 0.4)); for (const q of CAMK) this.cv[q] += (tgt[q] - this.cv[q]) * k; }
    const v = this.cv; let yaw = v.yaw, tilt = v.tilt;
    if (ph) { yaw = Math.max(-26, Math.min(26, yaw * 0.3)); tilt = Math.max(-14, Math.min(14, tilt * 0.4)); }
    const bounce = def.bounce ? this.kenv * 0.06 : 0, sc = v.zoom * (ph && def.phZ ? def.phZ : 1) * (1 + lv[0] * (P.hdBass ?? 1) * 0.015 + this.kenv * 0.012 * (P.fxKick ?? 1));
    const cy = Math.cos(yaw * D2R), sy = Math.sin(yaw * D2R), cx = Math.cos(tilt * D2R), sx = Math.sin(tilt * D2R), cr = Math.cos(v.roll * D2R), sr = Math.sin(v.roll * D2R);
    const Ry = [cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1], Rx = [1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1], Rz = [cr, sr, 0, 0, -sr, cr, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const ph0 = this.photo, pv = ph ? [ph0.center[0], ph0.center[1] - 0.12 * ph0.unit, 0] : this.head.m.pivot;
    let M = mul4([sc, 0, 0, 0, 0, sc, 0, 0, 0, 0, sc, 0, 0, 0, 0, 1], mul4(Rz, mul4(Rx, Ry))); M = mul4(M, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -pv[0], -pv[1], -pv[2], 1]);
    M[13] += v.y * 0.6 * (ph && def.phZ ? 0.25 : 1) + bounce;
    if (sh) { const m = this.head.m, yC = m.yChin ?? (m.yBot + (m.yTop - m.yBot) * 0.3), Hh = Math.max(0.3, m.yTop - yC), q = [sh.fx * Hh, yC + sh.fy * Hh, (m.gnm ? -0.4 : pv[2]) + sh.fz * Hh];
      M[12] -= M[0] * q[0] + M[4] * q[1] + M[8] * q[2] + M[12]; M[13] -= M[1] * q[0] + M[5] * q[1] + M[9] * q[2] + M[13] - 0.05 - bounce; }
    const fov = (P.hdFov ?? 30) * D2R, tn = Math.tan(fov / 2), asp = W / H;
    // foto fija: encuadre de cabeza y hombros alrededor de la cara (sin salirse de la foto)
    const hH = ph ? Math.min(1.06, Math.max(0.3, 1.45 * ph0.unit)) : 0, dist = ph ? hH / tn * Math.max(1, 0.62 * (H / W)) : 1.45 / tn * Math.max(1, 0.62 * (H / W)), eye = [0, ph ? 0 : 0.05, dist];
    const f = 1 / tn, n = 0.05, fa = 30;
    // sx, sy desplazan la cabeza en la pantalla (x' = x + sx·w): van en la columna de z de la proyección
    const Pm = [f / asp, 0, 0, 0, 0, f, 0, 0, -v.sx, -v.sy, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0];
    const V = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -eye[0], -eye[1], -eye[2], 1];
    return { M: new Float32Array(M), VP: new Float32Array(mul4(Pm, V)), Ma: M, VPa: mul4(Pm, V), eye };
  }
  scr(mt, p, W, H, model = true) { const w = model ? xf(mt.Ma, p) : [...p, 1], c = xf(mt.VPa, w); return [(c[0] / c[3] * 0.5 + 0.5) * W, (c[1] / c[3] * 0.5 + 0.5) * H, w[2]]; }
  geometry(P, mt, W, H, split, offs) {
    const gl = this.gl, ph = this.usePhoto, hd = this.head, p = ph ? this.pP : this.pG, u = p.u;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.G.fb); gl.viewport(0, 0, W, H);
    gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); gl.clearBufferfv(gl.COLOR, 1, [-9, 0, 0, 0]); gl.clearBufferfv(gl.COLOR, 2, [0, 0, 0, 0]);
    gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.useProgram(p.p); gl.uniformMatrix4fv(u.M, false, mt.M); gl.uniformMatrix4fv(u.VP, false, mt.VP);
    const pl = P.hdLMv ?? 26, az = ((P.hdLAz ?? -35) + pl * Math.sin(this.tt * 0.27)) * D2R, el = ((P.hdLEl ?? 25) + pl * 0.4 * Math.sin(this.tt * 0.19 + 1)) * D2R; gl.uniform3f(u.L, Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    if (!ph) hd.huesos(u); gl.uniform1f(u.zs, (P.hdDepth ?? 1) * (ph ? 1 : 1)); gl.uniform1f(u.puff, (P.hdPuff || 0) * 0.05); gl.uniform1f(u.sat, P.hdSat ?? 1); gl.uniform3fv(u.offL, offs[0]); gl.uniform3fv(u.offR, offs[1]); gl.uniform1f(u.isPh, ph ? 1 : 0);
    gl.uniform3fv(u.sideGain, hd.sideGain); gl.uniform3fv(u.backCol, hd.backCol); gl.uniform3fv(u.skin, hd.skin);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ph ? this.TP : hd.TF); gl.uniform1i(u.TF, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, hd.TS); gl.uniform1i(u.TS, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, ph ? this.TDp : hd.TS); gl.uniform1i(u.TD, 2);
    if (ph) { gl.uniform1f(u.hasF, 1); gl.uniform1f(u.hasS, 0); gl.uniform1f(u.useVC, 0); gl.uniform1f(u.asp, this.photo.asp); gl.uniform2f(u.dU, 1 / this.photo.DW, 1 / this.photo.DH); }
    else { gl.uniform1f(u.hasF, hd.hasF ? 1 : 0); gl.uniform1f(u.hasS, hd.hasS ? 1 : 0); gl.uniform1f(u.useVC, hd.useVC ? 1 : 0); }
    gl.bindVertexArray(ph ? this.pvao : hd.vao);
    gl.uniform1f(u.slabOn, 0); gl.uniform3f(u.soff, 0, 0, 0);
    // losas: la cabeza cortada en trozos [x0, x1, y0, y1] (en el modelo); cada uno se pinta aparte con su desplazamiento
    if (this.slabs) { gl.uniform1f(u.half_, 0); gl.uniform1f(u.slabOn, 1); for (const s of this.slabs) { gl.uniform4f(u.slab, s[0], s[1], s[2], s[3]); gl.uniform3f(u.soff, s[4], s[5], s[6]); gl.drawElements(gl.TRIANGLES, ph ? this.pn : hd.nIdx, gl.UNSIGNED_INT, 0); } gl.uniform1f(u.slabOn, 0); gl.uniform3f(u.soff, 0, 0, 0); }
    else for (const h of split ? [-1, 1] : [0]) { gl.uniform1f(u.half_, h); gl.drawElements(gl.TRIANGLES, ph ? this.pn : hd.nIdx, gl.UNSIGNED_INT, 0); }
    gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST);
  }
  // rótulo (fósforo, apilado, neón) en una textura a la medida de la salida
  text(P, def, W, H) {
    const st = def.txt, s = (P.fxStr ?? TXT[st] ?? '').toString().toUpperCase().slice(0, 40), key = [st, s, W, H].join('|');
    if (key === this.txKey) return; this.txKey = key; const gl = this.gl;
    const c = document.createElement('canvas'); c.width = Math.max(64, W >> 1); c.height = Math.max(64, H >> 1); const x = c.getContext('2d'), cw = c.width, ch = c.height, u = Math.min(cw, ch);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
    if (st === 'pixel') { const sm = document.createElement('canvas'), k = Math.max(2, Math.round(ch / 90)); sm.width = Math.ceil(cw / k); sm.height = Math.ceil(ch / k); const y = sm.getContext('2d'), L = s.split(/\n|\/|\s{2,}/).map(q => q.trim()).filter(Boolean);
      const fs = Math.max(7, Math.round(Math.min(sm.width * 0.11, sm.height * 0.075))); y.font = `bold ${fs}px monospace`; y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillStyle = '#fff';
      L.forEach((l, i) => y.fillText(l, sm.width / 2, sm.height * 0.05 + fs * 1.15 * (i + 0.5)));
      x.imageSmoothingEnabled = false; x.shadowColor = 'rgba(255,255,255,0.55)'; x.shadowBlur = u * 0.02; x.drawImage(sm, 0, 0, cw, ch); x.shadowBlur = 0; x.drawImage(sm, 0, 0, cw, ch); }
    else if (st === 'stack') { const L = s.split(/[\s\/]+/).filter(Boolean).slice(0, 6), fs = Math.round(u * 0.05); x.font = `bold ${fs}px sans-serif`;
      if ('letterSpacing' in x) x.letterSpacing = Math.round(fs * 0.3) + 'px';
      L.forEach((l, i) => x.fillText(l, cw / 2, ch * 0.7 + fs * 1.75 * i)); }
    else if (st === 'neon') { const fs = Math.round(u * 0.13); x.font = `900 ${fs}px sans-serif`; x.shadowColor = '#fff'; x.shadowBlur = fs * 0.35; x.globalAlpha = 0.6; x.fillText(s, cw / 2, ch * 0.3); x.shadowBlur = fs * 0.12; x.globalAlpha = 0.9; x.fillText(s, cw / 2, ch * 0.3); }
    gl.bindTexture(gl.TEXTURE_2D, this.TX); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); this.lin();
  }
  draw(P, W, H, t, dt, outT) {
    const gl = this.gl, def = FX[P.hdFx], lv0 = P.lv || [0, 0, 0, 0];
    if (!def) return;
    // envolventes propias: entran en el golpe y caen despacio, y empujan menos (el relieve respira, no salta)
    const ev = this.ev ||= [0, 0, 0]; for (let i = 0; i < 3; i++) ev[i] += (lv0[i] - ev[i]) * (1 - Math.exp(-dt / (lv0[i] > ev[i] ? 0.03 : 0.38)));
    const lv = [ev[0] * 0.6, ev[1] * 0.7, ev[2] * 0.7, lv0[3]]; (this.pu ||= new Pulso()).paso(t, lv0, P.fxSpeed ?? 1, P.fxBass ?? 1);
    const rel = this.head.fxPhotoRel || null; if (rel !== this.photo) this.setPhoto(rel);
    this.usePhoto = !!(this.head.fxUsePhoto && this.photo);
    if (this.id !== P.hdFx) { this.id = P.hdFx; this.sc = 0; this.st = 0; this.lastSP = Math.round(P.fxScene || 0); this.cv = null; this.ang = 0; if (this.F) this.clearFB(); this.txKey = null; }
    this.targets(W, H);
    const edge = lv[3] > 0.5 && this.k0 <= 0.5; this.k0 = lv[3];
    this.kenv = Math.max(this.kenv * Math.exp(-dt * 4.5), edge ? Math.min(1, 0.4 + (P.fxKick ?? 1) * 0.6) : 0);
    this.tt += dt * (P.fxSpeed ?? 1);
    this.scenes(def, P, dt, edge);
    const S = def.scenes[this.sc], mt = this.camera(P, def, S, W, H, dt, lv);
    // tartamudeo (pocos fotogramas por segundo, como el vídeo): se repite la última imagen
    const hold = def.hold && (P.fxGlitch ?? 1) > 0.3 ? Math.floor(this.tt * def.hold) : -1;
    if (hold >= 0 && hold === this.lastHold && this.F) { this.copy(this.F[this.cur], outT, W, H); return; }
    this.lastHold = hold;
    // cabeza partida (Corte de luz): de frente, un hueco estrecho con hilos; de lado, la mitad que queda delante se
    // aparta para que se vea el corte de la otra mitad, encendido
    let offs = [[0, 0, 0], [0, 0, 0]], gap = 0;
    if (def.split) { const vr = P.fxVar ?? 0.5, yw = this.usePhoto ? this.cv.yaw * 0.3 : this.cv.yaw, side = Math.min(1, Math.max(0, (Math.abs(yw) - 12) / 45)), sm = side * side * (3 - 2 * side);
      const un = this.usePhoto ? this.photo.unit : 1; gap = (0.025 + 0.09 * vr) * (1 + this.kenv * 0.3) * un; const far = gap, near = gap + (this.usePhoto ? 0.5 : 1.25) * vr * sm * un;
      const pr0 = this.usePhoto ? [0, 0, 0] : this.head.m.pivot, zR = xf(mt.Ma, [pr0[0] + 0.5, pr0[1], pr0[2]])[2], zL = xf(mt.Ma, [pr0[0] - 0.5, pr0[1], pr0[2]])[2];
      offs = zR > zL ? [[-far, 0, 0], [near, -0.12 * near, 0]] : [[-near, -0.12 * near, 0], [far, 0, 0]]; }
    this.offs = offs;
    // TINTA PARTIDA: cortes verticales en la cabeza (en el modelo) y las losas se separan, suben y bajan por escenas
    this.slabs = null;
    if (def.slabs) { const un = this.usePhoto ? this.photo.unit : 1, tg = S.sl || [[0, 0], [0, 0]], g = (P.fxAmt ?? 1) * (0.6 + 0.4 * (P.fxVar ?? 0.5) * 2);
      const k = 1 - Math.exp(-dt / 0.11), sv = this.slabV || (this.slabV = [[0, 0], [0, 0]]), dr = Math.sin(this.st * 1.1) * 0.018, kk = this.kenv * 0.035;
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) sv[i][j] += (tg[i][j] - sv[i][j]) * k;
      // a la derecha, el trozo de arriba (lado de la cabeza y oreja) es el que sube y se aparta; el hombro de debajo se queda
      const x0 = this.usePhoto ? this.photo.center[0] : 0, cl = x0 + def.cuts[0] * un, cr = x0 + def.cuts[1] * un, gap = 0.012;
      const yN = this.usePhoto ? this.photo.center[1] - 0.62 * un : (this.head.m.yChin ?? -0.7) + 0.06, sh = Math.min(1, Math.abs(sv[0][1]) * 3);
      this.slabs = [[-99, cl, -99, 99, (sv[1][0] * g - gap) * un, (sv[1][1] * g) * un, 0], [cl, cr, -99, 99, 0, 0, 0],
        [cr, 99, yN, 99, (sv[0][0] * g + gap) * un, (sv[0][1] * g + dr * Math.abs(sv[0][1]) * 4 + kk) * un, 0],
        [cr, 99, -99, yN, (gap + 0.03 * sh * g) * un, 0, 0]]; }
    this.geometry(P, mt, W, H, !!def.split, offs);
    if (def.hands) this.handPass(P, def, S, mt, W, H, dt, lv);
    if (def.vec) this.linePass(P, def.vec, W, H, dt, lv);
    const pr = this.prog(P.hdFx), u = pr.u, src = this.F[this.cur], dst = this.F[1 - this.cur];
    if (def.txt) this.text(P, def, W, H);
    gl.useProgram(pr.p); const R = this.R;
    R.bind(0, this.G.t[0], u.G0); R.bind(1, this.G.t[1], u.G1); R.bind(2, this.G.t[2], u.G2); R.bind(3, src.t, u.FB); R.bind(4, this.TX, u.TX); if (def.hands) R.bind(5, this.HB.t, u.HT);
    if (def.mesh) this.meshU(P, u, lv, dt);
    if (def.vec) { R.bind(6, this.LT.t, u.LN); const V = def.vec, dk = Math.pow(V.V0[2], dt * 60);
      const fr = Math.min(4, dt * 60);   // desplazamiento por fotograma a 60 fps: la estela mide lo mismo a cualquier velocidad de refresco
      gl.uniform4f(u.V0, V.V0[0] * (P.fxSpeed ?? 1) * fr, V.V0[1] * fr, V.V0[2] > 0 ? dk : 0, V.V0[3]); gl.uniform4fv(u.V1, V.V1); gl.uniform4fv(u.V2, V.V2); gl.uniform4fv(u.V3, V.V3); }
    const k = S.k || [0, 0, 0, 0], amt = (P.fxAmt ?? 1) * (1 + lv[0] * (P.fxBass ?? 1) * 0.6), ph = this.usePhoto;
    gl.uniform2f(u.res, W, H); gl.uniform1f(u.t, this.tt); gl.uniform1f(u.px, Math.max(0.5, Math.min(W, H) / 1080)); gl.uniform1f(u.sv, S.v || 0); gl.uniform1f(u.st, this.st);
    gl.uniform1f(u.amt, amt); gl.uniform1f(u.lines, P.fxLines ?? 1); gl.uniform1f(u.glitch, (P.fxGlitch ?? 1) * (0.5 + 0.7 * this.kenv + lv[2] * 0.2));   // en reposo, la mitad; el golpe lo dispara gl.uniform1f(u.vari, P.fxVar ?? 0.5); gl.uniform1f(u.spd, P.fxSpeed ?? 1);
    gl.uniform1f(u.lo, lv[0]); gl.uniform1f(u.mi, lv[1]); gl.uniform1f(u.hi, lv[2]); gl.uniform1f(u.kick, lv[3]); gl.uniform1f(u.kenv, this.kenv * (P.fxKick ?? 1));
    gl.uniform1f(u.seed, (this.sc * 7.13) % 13); gl.uniform1f(u.txt, (P.fxText ?? 1) > 0.5 ? 1 : 0); gl.uniform1f(u.isPh, ph ? 1 : 0); gl.uniform4fv(u.K, k);
    const yT = ph ? 1 : this.head.m.yTop, yB = ph ? -1 : this.head.m.yBot; gl.uniform1f(u.yTop, yT); gl.uniform1f(u.yBot, yB);
    gl.uniform1f(u.chin, def.hands ? (ph ? this.photo.center[1] - this.photo.unit * 0.58 : (this.head.m.yChin ?? yB) - 0.06) : -99);
    // cara en pantalla: centro y escala (1 = de la frente a la barbilla)
    const cen = ph ? this.photo.center : [0, (this.head.m.yTop + (this.head.m.yChin ?? this.head.m.yBot)) / 2, 0.05], un = ph ? this.photo.unit : 1;
    const c0 = this.scr(mt, cen, W, H), c1 = this.scr(mt, [cen[0], cen[1] + un, cen[2]], W, H);
    const hs = Math.max(20, Math.hypot(c1[0] - c0[0], c1[1] - c0[1])); gl.uniform3f(u.hc, c0[0], c0[1], hs);
    this.dbg = { hc: [Math.round(c0[0]), Math.round(c0[1]), Math.round(hs)], sc: this.sc, photo: ph, cam: { ...this.cv } };
    const eyes = ph ? this.photo.eyes : (this.head.m.eyes || [[-0.17, -0.03, -0.08], [0.17, -0.03, -0.08]]);
    if (def.em) gl.uniform4f(u.em, (eyes[0][0] + eyes[1][0]) / 2, (eyes[0][1] + eyes[1][1]) / 2, ph ? (eyes[0][2] + eyes[1][2]) / 2 : 0, un);
    const e0 = this.scr(mt, eyes[0], W, H), e1 = this.scr(mt, eyes[1], W, H), [eL, eR] = e0[0] < e1[0] ? [e0, e1] : [e1, e0];
    gl.uniform4f(u.ex, eL[0], eL[1], eR[0], eR[1]);
    let vc = c0; if (S.vc !== undefined) vc = Array.isArray(S.vc) ? this.scr(mt, ph ? [cen[0] + S.vc[0] * un, cen[1] + S.vc[1] * un, cen[2]] : S.vc, W, H) : S.vc === 0 ? eL : eR;
    gl.uniform2f(u.vc, vc[0], vc[1]);
    // segmentos: marco del vórtice o hilos del corte
    const segs = [], sz = [];
    // marco blanco inclinado alrededor de la cabeza (un plano en perspectiva que se balancea un poco)
    if (def.frame) { const a = (-5 + 3 * Math.sin(this.tt * 0.3)) * D2R, hw = Math.min(1.1 * hs, 0.42 * W), hh = Math.min(1.25 * hs, 0.42 * H), ks = 0.07 + 0.03 * Math.sin(this.tt * 0.23);
      const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const X = x * hw * (1 - ks * y), Y = y * hh + x * hh * 0.06; return [c0[0] + X * Math.cos(a) - Y * Math.sin(a), c0[1] + X * Math.sin(a) + Y * Math.cos(a), 0]; });
      for (let i = 0; i < 4; i++) { const A = pts[i], B = pts[(i + 1) % 4]; segs.push(A[0], A[1], B[0], B[1]); sz.push(0, 0); } }
    if (def.threads) { const md = ph ? this.pmid : this.midline(), nT = Math.min(24, Math.round(16 * (P.fxLines ?? 1))); let s0 = 12345;
      const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
      if (md && md.length > 4) for (let i = 0; i < nT; i++) { const A = md[(rnd() * md.length) | 0], B0 = md[(rnd() * md.length) | 0]; let B = B0;
        if (Math.abs(B0[1] - A[1]) > 0.55) B = md.find(q => Math.abs(q[1] - A[1]) < 0.45) || B0;
        const oL = this.offs[0], oR = this.offs[1], pa = this.scr(mt, [A[0] + oL[0], A[1] + oL[1], A[2]], W, H), pb = this.scr(mt, [B[0] + oR[0], B[1] + oR[1], B[2]], W, H); segs.push(pa[0], pa[1], pb[0], pb[1]); sz.push(pa[2], pb[2]); } }
    const ns = segs.length / 4; if (ns) { gl.uniform4fv(u.seg, new Float32Array(segs.concat(new Array(96 - segs.length).fill(0)))); gl.uniform2fv(u.segz, new Float32Array(sz.concat(new Array(48 - sz.length).fill(0)))); }
    gl.uniform1f(u.nseg, ns);
    const ga = this.scr(mt, [this.offs[0][0], cen[1], cen[2]], W, H), gb = this.scr(mt, [this.offs[1][0], cen[1], cen[2]], W, H); gl.uniform2f(u.gapv, (gb[0] - ga[0]) / 2, (gb[1] - ga[1]) / 2);
    // ventanas cubistas: se deslizan durante la escena
    const wn = S.win || [], wa = [], wo = [], sl = Math.sin(this.st * 0.9) * 0.5 + 0.5;
    wn.slice(0, 4).forEach(w => { wa.push(w[0], w[1], w[2], w[3]); wo.push(w[4] * (0.4 + 0.9 * sl) * (P.fxGlitch ?? 1), w[5] * (0.4 + 0.9 * sl) * (P.fxGlitch ?? 1), w[6] + this.st * 0.05, w[7]); });
    if (wn.length) { gl.uniform4fv(u.win, new Float32Array(wa.concat(new Array(16 - wa.length).fill(0)))); gl.uniform4fv(u.wino, new Float32Array(wo.concat(new Array(16 - wo.length).fill(0)))); }
    gl.uniform1f(u.nwin, wn.length);
    if (def.txt === 'neon') { const cyc = Math.floor(this.tt / 16); if (cyc !== this.tcyc) { this.tcyc = cyc; this.toff = [(Math.random() - 0.5) * 0.45, -Math.random() * 0.18]; } }
    gl.uniform2f(u.toff, this.toff[0], this.toff[1]);
    gl.bindVertexArray(this.qv); R.quad(pr, dst, W, H); gl.bindVertexArray(null);
    this.cur = 1 - this.cur; this.copy(dst, outT, W, H);
    // efectos pro encima (fluido, partículas, glitch): con cualquier efecto de cara
    const pa = this.proArgs(P, lv, dt);
    if (pa) { try { if (!this.pro) this.pro = new ProFX(gl, R); this.pro.apply(dst.t, outT, W, H, pa, this.tt, dt, [c0[0], c0[1]]); } catch (e) { if (!this.proErr) { this.proErr = 1; console.warn('Efectos pro', e); } } }
  }
  proArgs(P, lv, dt) {
    const b = this.mb || {}; this.mb = null;
    const a = { fluid: (P.fpFluid ?? 0) + (b.fluid || 0), flow: P.fpFlow ?? 1, swirl: P.fpSwirl ?? 1, fade: P.fpFade ?? 0.97, part: (P.fpPart ?? 0) + (b.part || 0), n: P.fpPartN ?? 20000,
      size: P.fpPartSz ?? 1.5, life: P.fpPartLife ?? 1.5, spd: P.fpPartSp ?? 1, glitch: (P.fpGlitch ?? 0) + (b.glitch || 0), rgb: P.fpRGB ?? 1, blk: P.fpBlocks ?? 1, burst: b.burst || 0, splat: b.splat || 0 };
    if (a.fluid <= 0.01 && a.part <= 0.01 && a.glitch <= 0.01) return null;
    // sin asignación propia (otros efectos de cara): el bombo sopla el fluido y los agudos dan un poco de glitch
    if (!b.own) { const k = lv[3] || 0, up = k > 0.5 && (this.pk || 0) <= 0.5; this.pk = k; if (up && a.fluid > 0.01) a.splat = 1; if (a.glitch > 0.01) a.glitch *= 1 + (lv[2] || 0) * 0.8; }
    return a; }
  // RED DE COLORES: mandos + lo que hace cada banda de audio (graves, medios, agudos) según el preset
  meshU(P, u, lv, dt) {
    const gl = this.gl, e = this.menv || (this.menv = [0, 0, 0]), ed = this.medge || (this.medge = [0, 0, 0]);
    let cells = P.fmCells ?? 150, w = P.fmWidth ?? 1.5, irr = P.fmIrr ?? 0.8, shear = P.fmShear ?? 12, wave = P.fmWave ?? 0.08, hueN = P.fmHue ?? 0.62, bright = P.fmBright ?? 1.1;
    let ray = P.fmRay ?? 0.8, keep = P.fmRayLen ?? 1, rsp = P.fmRaySp ?? 1, rr = P.fmRayR ?? 0.32, bands = Math.round(P.fmBands ?? 0), zoomN = 1, light = P.fmLight ?? 0.7;
    this.mhue = (this.mhue || 0) + (P.fmHueSp ?? 0.05) * dt; const mb = this.mb = { own: 1, fluid: 0, part: 0, glitch: 0, burst: 0, splat: 0 };
    [[lv[0], P.fmABass ?? 1, P.fmABassK ?? 1], [lv[1], P.fmAMid ?? 5, P.fmAMidK ?? 1], [lv[2], P.fmAHigh ?? 4, P.fmAHighK ?? 1]].forEach(([v0, act, k], b) => {
      const v = Math.min(1.5, (v0 || 0) * k), x = e[b] = Math.max(v, e[b] * Math.exp(-dt * 6)), up = v > 0.55 && ed[b] <= 0.55; ed[b] = v;
      switch (Math.round(act)) {
        case 1: ray += 0.9 * x; if (up) this.mkick = 1; break;
        case 2: cells *= 1 + 0.45 * x; break;
        case 3: w *= 1 + 1.3 * x; break;
        case 4: this.mhue += x * dt * 0.9; break;
        case 5: wave += 0.5 * x; break;
        case 6: irr += 1.1 * x; break;
        case 7: zoomN *= 1 - 0.3 * x; break;
        case 8: bright *= 1 + 0.8 * x; break;
        case 9: shear *= 1 + 1.5 * x; break;
        case 10: bands = Math.max(bands, Math.round(2 + 4 * x)); break;
        case 11: keep *= 1 + 1.5 * x; break;
        case 12: mb.fluid += 0.8 * x; if (up) mb.splat = 1 + v; break;
        case 13: mb.part += 0.9 * x; mb.burst = Math.max(mb.burst, x); break;
        case 14: mb.glitch += 0.5 * x * x; break;
      } });
    this.mkick = (this.mkick || 0) * Math.exp(-dt * 5); rr *= 1 - 0.45 * this.mkick; ray += this.mkick * 0.6;
    this.mrot = (this.mrot || 0) + dt * rsp * 0.15;
    gl.uniform4f(u.V0, cells, shear, irr, w); gl.uniform4f(u.V1, hueN, this.mhue + (P.fmHueOff ?? 0.88), light, bright);
    gl.uniform4f(u.V2, Math.max(0.2, keep), 0, ray, rr); gl.uniform4f(u.V3, wave, bands, zoomN, 0);
  }
  // centro y escala de la cara en pantalla (1 = de la frente a la barbilla)
  faceScr(mt, W, H) { const ph = this.usePhoto, cen = ph ? this.photo.center : [0, (this.head.m.yTop + (this.head.m.yChin ?? this.head.m.yBot)) / 2, 0.05], un = ph ? this.photo.unit : 1;
    const c0 = this.scr(mt, cen, W, H), c1 = this.scr(mt, [cen[0], cen[1] + un, cen[2]], W, H); return [c0[0], c0[1], Math.max(20, Math.hypot(c1[0] - c0[0], c1[1] - c0[1]))]; }
  // manos de neón: se deslizan hacia las poses de la escena con una deriva lenta; el bombo abre los dedos y los agudos
  // los mueven; «Variación» decide cuántas (0: ninguna, 2 o 3)
  // líneas vectoriales: tiras de cuadriláteros (sin atributos: todo sale de gl_VertexID) sobre un lienzo negro
  linePass(P, V, W, H, dt, lv) {
    const gl = this.gl; if (!this.pL) this.pL = compile(gl, VS_LN, FS_LN);
    if (!this.LT || this.LT.w !== W || this.LT.h !== H) { if (this.LT) { gl.deleteTexture(this.LT.t); gl.deleteFramebuffer(this.LT.fb); }
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H); this.lin(gl.NEAREST);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); this.LT = { t, fb, w: W, h: H }; }
    const px = Math.max(0.5, Math.min(W, H) / 1080), sp = Math.max(2, V.sp * px / Math.max(0.35, P.fxLines ?? 1)), vert = V.vert ? 1 : 0, len = vert ? H : W, acr = vert ? W : H;
    const amt = (P.fxAmt ?? 1) * (1 + lv[0] * (P.fxBass ?? 1) * 0.6), D = V.D * H * amt, M = Math.max(32, Math.ceil(len / (3 * px))), j0 = -Math.ceil(D * 1.4 / sp) - 1, N = Math.ceil(acr / sp) - j0 + 2;
    this.lph = ((this.lph || 0) + dt * (P.fxLSp ?? 0.4) * 0.5) % 1e4;   // las líneas avanzan: separaciones por segundo
    const u = this.pL.u; gl.bindFramebuffer(gl.FRAMEBUFFER, this.LT.fb);  gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.pL.p); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    this.R.bind(0, this.G.t[0], u.G0); this.R.bind(1, this.G.t[1], u.G1);
    gl.uniform2f(u.res, W, H); gl.uniform1f(u.M, M); gl.uniform1f(u.sp, sp); gl.uniform1f(u.ph, this.lph - Math.floor(this.lph)); gl.uniform1f(u.D, D); gl.uniform1f(u.j0, j0); gl.uniform1f(u.lid, Math.floor(this.lph) - 400); gl.uniform1f(u.luz, (P.fxLuz ?? 1) * 1.7); gl.uniform1f(u.lf, this.pu.ph * 0.16 * (P.fxLuzV ?? 1));
    gl.uniform1f(u.wpx, Math.max(1, Math.round(V.w * px))); gl.uniform1f(u.bgA, V.bgA || 0); gl.uniform1f(u.t, this.tt); gl.uniform1f(u.lo, lv[0]); gl.uniform1f(u.kenv, this.kenv * (P.fxKick ?? 1));
    gl.uniform1f(u.colMode, V.col || 0); gl.uniform1f(u.vert, vert); gl.uniform1f(u.dash, (V.dash || 0) * px);
    for (const k of ['c1', 'c2', 'c3']) { const n = parseInt(V[k].slice(1), 16); gl.uniform3f(u[k], (n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); }
    gl.bindVertexArray(this.qv); gl.drawArrays(gl.TRIANGLES, 0, N * M * 6); gl.bindVertexArray(null); gl.disable(gl.BLEND);
  }
  handPass(P, def, S, mt, W, H, dt, lv) {
    const gl = this.gl, vr = P.fxVar ?? 0.5, n = vr < 0.12 ? 0 : vr < 0.75 ? 2 : 3, tgt = [...(S.hands || def.scenes[0].hands), HAND3].slice(0, n), sp = P.fxSpeed ?? 1, T = this.tt;
    if (!this.hp || this.hp.length !== tgt.length) this.hp = tgt.map(h => [...h]);
    const k = 1 - Math.exp(-dt * 1.3 * Math.max(0.2, sp)), [fx, fy, fs] = this.faceScr(mt, W, H), A = new Float32Array(12), B = new Float32Array(12);
    tgt.forEach((h, i) => { const c = this.hp[i]; for (let j = 0; j < 6; j++) c[j] += (h[j] - c[j]) * k;
      const x = c[0] + 0.07 * Math.sin(T * 0.6 * sp + i * 2.1) + (i === 2 ? 0.55 * Math.sin(T * 0.25 * sp) : 0), y = c[1] + 0.06 * Math.sin(T * 0.8 * sp + i * 3.3), ang = c[2] + 0.13 * Math.sin(T * 0.45 * sp + i * 1.3);
      A.set([fx + x * fs, fy + y * fs, ang, c[3] * fs * 0.82], i * 4);
      B.set([Math.min(1.3, c[4] + 0.12 * Math.sin(T * 1.1 * sp + i) + this.kenv * 0.45), Math.max(0, c[5] + 0.1 * Math.sin(T * 0.9 * sp + i * 2) - this.kenv * 0.3), T * (2 + 5 * (lv[2] || 0)) * sp + i * 3, x > 0 ? -1 : 1], i * 4); });
    const p = this.pH ||= compile(gl, FULLSCREEN_VS, FS_HANDS); gl.useProgram(p.p); gl.uniform4fv(p.u.HA, A); gl.uniform4fv(p.u.HB, B); gl.uniform1f(p.u.nh, n);
    gl.bindVertexArray(this.qv); this.R.quad(p, this.HB, W, H); gl.bindVertexArray(null);
  }
  copy(src, outT, W, H) { const gl = this.gl, u = this.pC.u; gl.useProgram(this.pC.p); this.R.bind(0, src.t, u.S); gl.uniform2f(u.res, W, H); gl.bindVertexArray(this.qv); this.R.quad(this.pC, outT, W, H); gl.bindVertexArray(null); }
}
