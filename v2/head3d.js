// CARA 3D: avatar 3D de una cabeza a partir de una foto de frente y otra de perfil, todo en el teléfono.
//  · MediaPipe Face Mesh (478 puntos 3D) da la forma de la cara en la foto frontal.
//  · MediaPipe Selfie Segmentation recorta la silueta en las dos fotos: el ancho de la cabeza sale de la frontal y
//    el contorno de frente y nuca, del perfil (casco visual). La cara se incrusta en ese casco.
//  · El color sale de las dos fotos (frente para la cara, perfil para lados y nuca) con el tono igualado.
//  · Se dibuja girando con varios acabados (foto, liso, degradado, iridiscente, bandas, alambre) y puede hacer de
//    fuente para todos los efectos de la app: se pinta en la textura de vídeo y deja su profundidad exacta.
import { Ride } from './coche.js';
import { compile, FULLSCREEN_VS } from './depth.js';
import { CANON_V, CANON_T } from './facemodel.js';
import { FaceFX } from './facefx.js';
import { PIEL_VS, CAB, generica } from './cabeza.js';

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUF; layout(location=3) in vec2 aUS; layout(location=4) in vec3 aG; layout(location=5) in vec4 aC;
${PIEL_VS}uniform mat4 M, VP; uniform float flipY, zs, puff;
out vec3 vW; out vec3 vN; out vec3 vMN; out vec2 vUF; out vec2 vUS; out vec3 vG; out vec3 vM; out vec4 vC;
void main(){
  vec3 p = aP; p.z *= zs; vec3 n = normalize(vec3(aN.xy * zs, aN.z)); p += n * puff; hueso(p, n, zs);
  vec4 w = M * vec4(p, 1.0); vW = w.xyz; vN = normalize(mat3(M) * n); vMN = n; vUF = aUF; vUS = aUS; vG = aG; vM = aP; vC = aC;
  gl_Position = VP * w; gl_Position.y *= flipY;
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in vec3 vMN; in vec2 vUF; in vec2 vUS; in vec3 vG; in vec3 vM; in vec4 vC; in vec4 vX;
uniform sampler2D TF, TS; uniform float det3, hasF, hasS, useVC, mode, photo, relight, wire, wireN, bands, sat, amb, spec, rim, light, t, gloss, yTop, yBot;
uniform float scanN, scanA, cyc, fans, fanSz, holes, pits, grade, gradeSp, fringe, gAsp, body;
uniform vec3 L, eye, cA, cB, cC, sideGain, backCol, skin;
out vec4 o;
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 h22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float segD(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
vec2 jp(vec2 c){ return c + 0.5 + (h22(c) - 0.5) * 0.9; }
// malla triangular irregular (como la de un escaneo): puntos desordenados unidos con su vecino derecho, de arriba y una diagonal
float triMesh(vec2 p){ vec2 c = floor(p); float d = 1e9;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 q = c + vec2(i, j), a = jp(q);
    d = min(d, segD(p, a, jp(q + vec2(1.0, 0.0)))); d = min(d, segD(p, a, jp(q + vec2(0.0, 1.0))));
    if (h21(q * 1.7) < 0.5) d = min(d, segD(p, a, jp(q + vec2(1.0, 1.0)))); else d = min(d, segD(p, jp(q + vec2(1.0, 0.0)), jp(q + vec2(0.0, 1.0)))); }
  return d; }
vec3 hue(float h){ return clamp(abs(fract(h + vec3(0.0, 2.0, 1.0) / 3.0) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
void main(){
  vec3 n = normalize(vN), v = normalize(eye - vW), mn = normalize(vMN);
  // cabeza nueva: el grano de la piel, las cejas y los labios de la foto se levantan un poco (relieve sacado de la textura)
  float pielM = step(0.9, vX.x), ojoM = 1.0 - step(0.2, vX.x), peloM = step(0.7, vX.x) * step(vX.x, 0.8), so = det3 > 0.0 ? vX.y : 1.0;
  if (det3 > 0.0 && pielM > 0.5) { const vec3 K = vec3(0.299, 0.587, 0.114); vec2 ux = dFdx(vUF), uy = dFdy(vUF); if (abs(ux.x) + abs(uy.x) < 0.3) { float lo = 4.0, h0 = dot(texture(TF, vUF).rgb - textureLod(TF, vUF, lo).rgb, K), hx = dot(texture(TF, vUF + ux).rgb - textureLod(TF, vUF + ux, lo).rgb, K), hy = dot(texture(TF, vUF + uy).rgb - textureLod(TF, vUF + uy, lo).rgb, K);
    vec3 sx = dFdx(vW), sy = dFdy(vW), r1 = cross(sy, n), r2 = cross(n, sx); float dt_ = dot(sx, r1); vec3 gr = sign(dt_) * (clamp(hx - h0, -0.12, 0.12) * r1 + clamp(hy - h0, -0.12, 0.12) * r2) * 0.055 * det3; n = normalize(abs(dt_) * n - gr); } }
  float dif = max(dot(n, L), 0.0), fres = pow(1.0 - max(dot(n, v), 0.0), 3.0), sp = pow(max(dot(reflect(-L, n), v), 0.0), gloss);
  float lit = amb * mix(1.0, so * 1.25, step(0.001, det3)) + (1.0 - amb) * light * dif * mix(1.0, smoothstep(0.0, 0.55, so), step(0.001, det3));
  // color de las fotos: frente en la cara, perfil en los lados y la nuca
  float wF = max(vG.z, smoothstep(0.15, 0.6, mn.z));
  vec3 cf = useVC > 0.5 ? vC.rgb : hasF > 0.5 ? texture(TF, vUF).rgb : skin;
  vec3 cs = hasS > 0.5 ? texture(TS, vUS).rgb * sideGain : (mn.z < -0.1 ? backCol : cf);
  vec3 ph = mix(cs, cf, wF);
  float pelo = useVC > 0.5 || hasF < 0.5 ? 0.0 : clamp((1.0 - texture(TF, vUF).a) / 0.37, 0.0, 1.0) * wF;
  float l = dot(ph, vec3(0.299, 0.587, 0.114)); ph = mix(vec3(l), ph, sat);
  vec3 photoLit = ph * mix(1.0, lit * 1.15, relight) + spec * sp * 0.35 * (1.0 - 0.85 * pelo);
  if (det3 > 0.0) { // piel, pelo y ojos de verdad: luz principal, relleno frío y contraluz; la piel deja pasar algo de luz roja en el borde de la sombra
    vec3 al = ph * ph, R1 = normalize(vec3(-L.x * 1.2 + 0.15, 0.35, -0.75)); float nl = dot(n, L), nv = max(dot(n, v), 0.0), osc = mix(0.55, 1.0, so);
    vec3 dl = pielM > 0.5 ? smoothstep(vec3(-0.34, -0.12, -0.06), vec3(1.0, 1.02, 1.04), vec3(nl)) : vec3(max(nl * 0.8 + 0.2, 0.0)); vec3 H_ = normalize(L + v); float nh = max(dot(n, H_), 0.0), sh = smoothstep(0.02, 0.5, so);
    vec3 lz = light * 1.65 * dl * sh * vec3(1.06, 1.0, 0.94) + (amb * 2.2 + 0.05) * so * mix(vec3(0.62, 0.72, 0.95), vec3(1.0), 0.5 + 0.5 * n.y); vec3 r_ = al * mix(vec3(1.25 * osc), lz, relight);
    float es = pielM > 0.5 ? pow(nh, 18.0) * 0.10 + pow(nh, 70.0) * 0.13 : peloM > 0.5 ? 0.0 : 0.0; if (peloM > 0.5) { vec3 T = normalize(cross(vec3(1.0, 0.0, 0.0), n) + vec3(0.0, 1e-3, 0.0)); float th = dot(T, H_) + (h21(vec2(floor(vUF.x * 1400.0), 3.0)) - 0.5) * 0.34; es = (pow(max(0.0, 1.0 - th * th), 40.0) * (0.035 + 0.5 * dot(al, vec3(0.33)))) * sh; r_ += al * pow(max(0.0, 1.0 - th * th), 9.0) * 0.9 * light * sh * relight; }
    r_ += vec3(1.0, 0.97, 0.92) * es * spec * 2.5 * light * sh; r_ += (pow(1.0 - nv, 3.0) * max(dot(n, R1), 0.0) * 1.6 + (peloM > 0.5 ? pow(max(dot(-v, R1) , 0.0), 4.0) * 0.1 : 0.0)) * rim * vec3(0.75, 0.85, 1.0) * so * (peloM > 0.5 ? al * 2.0 + 0.03 : vec3(1.0));
    if (ojoM > 0.5) { r_ *= mix(0.55, 1.0, smoothstep(0.1, 0.6, so)); vec3 rf = reflect(-v, n); float vent = smoothstep(0.93, 0.965, dot(rf, normalize(L + vec3(0.0, 0.15, 0.25)))) * 0.9 + smoothstep(0.86, 0.95, dot(rf, normalize(vec3(-L.x, 0.5, 0.7)))) * 0.12; r_ += vent * (0.4 + 0.6 * light); }
    r_ = max(r_, 0.0); photoLit = sqrt(r_ * (1.0 + r_ * 0.12) / (1.0 + 0.42 * r_)); }
  float hgt = clamp((vM.y - yBot) / max(yTop - yBot, 1e-3), 0.0, 1.0);
  vec3 c;
  if (mode < 0.5) c = photoLit;
  else if (mode < 1.5) c = cA * lit * 0.92 + spec * sp * 0.6 + rim * fres * cC * 0.6;
  else if (mode < 2.5) c = mix(cB, cA, hgt) * lit + spec * sp + rim * fres * cC;
  else if (mode < 3.5) { float h = dot(n, v) * 0.8 + vM.y * 0.25 + t * 0.05;
    c = mix(mix(cA, cB, 0.5 + 0.5 * sin(h * 6.2832)), cC, 0.5 + 0.5 * sin(h * 6.2832 + 2.1)) * (0.35 + 0.75 * lit) + rim * fres * hue(h) * 1.2 + spec * sp; }
  else if (mode > 5.5) {
    // BUSTO: piedra clara que conserva el detalle de la foto (ojos, cejas, boca), luz roja de frente y contraluz azul violeta
    float lum = dot(ph, vec3(0.299, 0.587, 0.114));
    float det = body > 0.5 ? 1.0 : mix(1.0, clamp(0.35 + lum * 1.25, 0.3, 1.3), 0.75);
    float grain = 0.9 + 0.1 * h21(floor(vM.xy * 220.0) + floor(vM.z * 97.0));
    vec3 alb = vec3(0.88, 0.85, 0.83) * det * grain;
    float dk = max(dot(n, L), 0.0), wrap = max(dot(n, L) * 0.6 + 0.4, 0.0);
    vec3 R1 = normalize(vec3(0.8, 0.3, -0.55)), R2 = normalize(vec3(-0.85, 0.35, -0.4));
    float fr = pow(1.0 - max(dot(n, v), 0.0), 2.0);
    float rimL = fr * (max(dot(n, R1), 0.0) * 1.2 + max(dot(n, R2), 0.0) * 0.8) + fr * 0.25 + max(dot(n, R1), 0.0) * 0.18;
    float spk = pow(max(dot(reflect(-L, n), v), 0.0), 14.0);
    c = alb * (cA * light * (pow(dk, 1.35) * 0.8 + wrap * 0.06) + cB * (amb * 0.22 + 0.015)) + cB * rim * rimL * 0.85 * mix(0.6, 1.0, grain) + cC * spec * spk * 0.18;
    c *= mix(0.4, 1.0, smoothstep(yBot - 0.9, yBot + 0.35, vM.y));   // pecho y hombros en penumbra
  }
  else if (mode > 4.5) {
    // ESCANEO: textura teñida, malla irregular, abanicos con huecos, picaduras, borde inferior desmallado
    vec3 base = (hasF > 0.5 || useVC > 0.5) ? ph : cA;
    float lb = dot(base, vec3(0.299, 0.587, 0.114)) * (0.35 + 0.75 * lit);
    lb = clamp((lb - 0.12) * 1.5, 0.0, 1.0);
    float sh = 0.5 + 0.5 * sin(t * gradeSp);
    vec3 dk = mix(cB, vec3(0.22, 0.05, 0.16), 0.45 * sh), md = mix(cA, cA * vec3(1.08, 0.82, 0.9), 0.35 * (1.0 - sh));
    vec3 gr = mix(dk, md, smoothstep(0.0, 0.6, lb)); gr = mix(gr, cC * 0.9, smoothstep(0.62, 1.0, lb) * 0.6);
    c = mix(base * mix(1.0, 0.45 + 0.65 * lit, relight), gr, grade) + spec * sp * 0.15;
    vec2 p = vec2(vG.x * gAsp, vG.y) * scanN;
    float fw = length(fwidth(p)) * 0.7 + 1e-5;
    float dm = triMesh(p), ln = (1.0 - smoothstep(0.55, 1.5, dm / fw)) * smoothstep(2.5, 7.0, 0.7 / fw);   // si los triángulos quedan muy pequeños en pantalla, la malla se aclara
    float cy = mix(1.0, 0.25 + 0.75 * (0.5 + 0.5 * sin(t * 0.9)), cyc);
    // borde inferior: solo quedan triángulos grandes
    float fr = smoothstep(1.0 - fringe, 1.0 - fringe * 0.4, vG.y);
    if (fr > 0.0) { vec2 pc = p * 0.3; float dc = triMesh(pc + 7.0), lc = 1.0 - smoothstep(0.6, 1.6, dc / (length(fwidth(pc)) * 0.7 + 1e-5));
      if (lc < 0.5 && h21(floor(pc * 1.3)) < fr * 1.2) discard; ln = max(ln * (1.0 - fr), lc); }
    // abanicos
    vec2 q = p / 6.0, qc = floor(q); float fanL = 0.0, fanD = 0.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 cc = qc + vec2(i, j); if (h21(cc + 3.1) > fans) continue;
      vec2 hub = jp(cc + 11.0) - 11.0, d = q - hub; float R = fanSz * (0.35 + 0.35 * h21(cc + 5.7)), r = length(d) / R; if (r > 1.0) continue;
      float K = 14.0 + floor(h21(cc + 2.2) * 18.0), a = atan(d.y, d.x) / 6.2832 * K + h21(cc); float sec = floor(a), f = fract(a);
      float half_ = 3.14159 / K, off = (f - 0.5) * 2.0 * half_, hs = h21(vec2(sec, cc.x * 7.0 + cc.y)), rl = 0.45 + 0.55 * hs;
      bool hole = hs < holes && r * cos(off) < rl * cos(half_) && r > 0.06;
      if (hole) discard;
      fanL = max(fanL, (1.0 - smoothstep(0.5, 1.6, min(f, 1.0 - f) * r * 6.2832 / K * R / (length(fwidth(q)) * 0.8 + 1e-5))) * (1.0 - smoothstep(0.75, 1.0, r)) * smoothstep(0.02, 0.22, r)); fanD = max(fanD, 1.0 - smoothstep(0.8, 1.0, r)); }
    // picaduras
    vec2 pp = p * 1.6, pcl = floor(pp); vec2 pj = jp(pcl + 17.0) - 17.0; float pr = 0.12 + 0.18 * h21(pcl + 9.0);
    float pit = h21(pcl + 4.4) < pits ? 1.0 - smoothstep(pr * 0.6, pr, length(pp - pj)) : 0.0;
    c *= (1.0 - pit * 0.85) * (1.0 - fanD * 0.35);
    c = mix(c, cC * (0.75 + 0.3 * lit), clamp(ln * scanA * cy * 0.7 + fanL * scanA * 0.8, 0.0, 1.0));
    if (!gl_FrontFacing) c *= 0.12;
  }
  else { float b = vM.z * bands + t * 0.15; float f = fract(b), w = fwidth(b) * 1.5;
    float line = 1.0 - smoothstep(0.0, w + 0.02, min(f, 1.0 - f));
    c = mix(mix(cB, cA, step(0.5, fract(b * 0.5))) * lit, cC * 1.4, line) + spec * sp + rim * fres * cC; }
  if (det3 > 0.0 && mode > 0.5 && mode < 4.5) c *= mix(0.35, 1.0, smoothstep(0.0, 0.8, so));
  if (mode > 0.5 && mode < 4.5) c = mix(c, photoLit, photo);
  // malla de alambre sobre la rejilla del modelo
  vec2 g = vG.xy * vec2(wireN * 2.0, wireN); vec2 fw = fwidth(g); vec2 d = abs(fract(g + 0.5) - 0.5) / max(fw, 1e-4);
  float line = 1.0 - smoothstep(0.0, 1.2, min(d.x, d.y));
  c = mix(c, cC * (1.2 + fres), wire * line);
  o = vec4(max(c, 0.0), 1.0);
}`;
const FS_COPY = `#version 300 es
precision highp float;
uniform sampler2D S; uniform vec2 res; uniform vec4 box[8]; uniform float nBox; uniform vec3 boxC;
out vec4 o;
void main(){ vec2 f = gl_FragCoord.xy; o = texture(S, f / res);
  // recuadros de seguimiento (como el software de escaneo)
  for (int i = 0; i < 8; i++) { if (float(i) >= nBox) break; vec4 b = box[i];
    vec2 d = min(abs(f - b.xy), abs(f - b.zw)); bool inX = f.x >= b.x - 1.0 && f.x <= b.z + 1.0, inY = f.y >= b.y - 1.0 && f.y <= b.w + 1.0;
    if ((d.x < 1.3 && inY) || (d.y < 1.3 && inX)) o.rgb = mix(o.rgb, boxC, 0.85); } }`;
// CRISTAL: una franja a la altura de los ojos se desliza en horizontal como una barra de vidrio grueso (refracción,
// cantos brillantes, a veces partida en dos piezas con una ranura oscura), como en el vídeo de referencia
const FS_GLASS = `#version 300 es
precision highp float;
uniform sampler2D S; uniform vec2 res; uniform float bandY, bandH, tiltK, sh1, sh2, edgeX, gapW, amt, px;
uniform vec3 edgeC;
out vec4 o;
vec3 tap(vec2 q){ return vec3(texture(S, (q + vec2(1.6 * px, 0.0)) / res).r, texture(S, q / res).g, texture(S, (q - vec2(1.6 * px, 0.0)) / res).b); }
void main(){ vec2 f = gl_FragCoord.xy; vec3 col = texture(S, f / res).rgb;
  float yc = bandY + (f.x - res.x * 0.5) * tiltK, d = f.y - yc, hb = bandH * 0.5;
  if (amt > 0.0 && abs(d) < hb) {
    float sh = gapW > 0.0 && f.x > edgeX ? sh2 : sh1;
    vec3 g = tap(vec2(f.x - sh, yc + d * 0.94)) * 1.12 + edgeC * 0.008;
    if (gapW > 0.0) { float e = abs(f.x - edgeX); g = mix(g * 0.06, g, smoothstep(gapW * 0.5, gapW * 0.5 + 2.0 * px, e)); g += edgeC * 0.5 * (1.0 - smoothstep(0.0, 1.5 * px, abs(e - gapW * 0.5))); }
    col = mix(col, g, amt); }
  float e = abs(abs(d) - hb);
  float lumE = dot(texture(S, f / res).rgb, vec3(0.33));
  col += edgeC * amt * ((1.0 - smoothstep(0.0, 1.1 * px, e)) * (0.32 + 1.2 * lumE) + 0.06 * exp(-e / (5.0 * px)));
  o = vec4(col, 1.0); }`;
const FS_DEPTH = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in vec3 vMN; in vec2 vUF; in vec2 vUS; in vec3 vG; in vec3 vM; in vec4 vX;
uniform vec3 eye;
out vec4 o;
void main(){ o = vec4(length(vW - eye), 0.0, 0.0, 1.0); }`;

function hexc(h) { const n = parseInt((h || '#000000').slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
// tonos: color principal, secundario y de acento (brillo de borde, líneas)
export const HD_PALS = {
  'Mármol': ['#f2efe8', '#9a958c', '#ffffff'], 'Cromo': ['#d8e4f0', '#3a4658', '#9ff4ff'], 'Neón': ['#ff4fd8', '#2f74ff', '#00f0ff'],
  'Oro': ['#ffd27a', '#7a3d0a', '#fff4d0'], 'Lava': ['#ff6a1f', '#3a0008', '#ffe08a'], 'Holograma': ['#7af7ff', '#5a2dff', '#ff7af0'],
  'Arcilla': ['#c47a55', '#5a2e1f', '#ffd0b0'], 'Busto': ['#ff3346', '#5b3dff', '#ffd2dc'], 'Fósforo': ['#3dff8a', '#003a18', '#d8ffe8'], 'Escáner': ['#a6b83a', '#1a2808', '#f4f0c4'],
};
export const HD_MODES = [['foto', 'Foto'], ['liso', 'Liso'], ['grad', 'Degradado'], ['iris', 'Iridiscente'], ['bands', 'Bandas'], ['scan', 'Escaneo'], ['busto', 'Busto']];

// ---------------------------------------------------------------- detectores (se cargan solo al crear el modelo)
let fmP = null, ssP = null, fmI = null, ssI = null;
export const withTimeout = (p, ms, msg) => { let t; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(msg)), ms); })]).finally(() => clearTimeout(t)); };
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('no se pudo cargar ' + src)); document.head.appendChild(s); }); }
function detector(kind) {
  // si algo falla (sin memoria, sin red) la promesa se descarta para poder reintentar; un envío que no responde ya no
  // deja la app colgada para siempre
  if (kind === 'fm') return fmP ||= (async () => {
    if (!window.FaceMesh) await loadScript('third_party/mediapipe-fm/face_mesh.js');
    const fm = new window.FaceMesh({ locateFile: f => 'third_party/mediapipe-fm/' + f }); fmI = fm;
    fm.setOptions({ maxNumFaces: 1, refineLandmarks: true, minDetectionConfidence: 0.35, minTrackingConfidence: 0.35, selfieMode: false });
    let cb = null; fm.onResults(r => cb && cb(r)); if (fm.initialize) await fm.initialize();
    return img => withTimeout(new Promise((res, rej) => { cb = r => res(r.multiFaceLandmarks && r.multiFaceLandmarks[0]); try { fm.reset && fm.reset(); } catch {} Promise.resolve(fm.send({ image: img })).catch(rej); }), 25000, 'El detector de caras no responde'); })()   // reset: cada foto es independiente (sin él, Face Mesh «seguía» la cara de la imagen anterior y fallaba).catch(e => { fmP = null; throw e; });
  return ssP ||= (async () => {
    if (!window.SelfieSegmentation) await loadScript('third_party/mediapipe-ss/selfie_segmentation.js');
    const ss = new window.SelfieSegmentation({ locateFile: f => 'third_party/mediapipe-ss/' + f }); ssI = ss;
    ss.setOptions({ modelSelection: 0, selfieMode: false });
    let cb = null; ss.onResults(r => cb && cb(r)); if (ss.initialize) await ss.initialize();
    return img => withTimeout(new Promise((res, rej) => { cb = r => res(r.segmentationMask); Promise.resolve(ss.send({ image: img })).catch(rej); }), 25000, 'El recorte de silueta no responde'); })().catch(e => { ssP = null; throw e; });
}
// malla de cara (468 puntos) de una imagen, o undefined si no hay una cara humana (Mundos la usa para no tomar perros por personas)
export async function faceMeshPoints(img) { const f = await detector('fm'); return f(img); }
// al terminar se liberan los dos modelos: dejan de ocupar memoria y contextos gráficos del móvil (se recargan si hace falta)
export async function releaseDetectors() { for (const i of [fmI, ssI]) { try { if (i && i.close) await withTimeout(Promise.resolve(i.close()), 4000, ''); } catch {} } fmI = ssI = null; fmP = ssP = null; }
function scaleCanvas(src, max) { const k = Math.min(1, max / Math.max(src.width, src.height)); if (k === 1) return src; const c = document.createElement('canvas');
  c.width = Math.round(src.width * k); c.height = Math.round(src.height * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c; }
function cropCanvas(src, cx, cy, side, max = 1024) { side = Math.min(side, Math.max(src.width, src.height)); let x0 = Math.round(cx - side / 2), y0 = Math.round(cy - side / 2);
  const w = Math.min(src.width, Math.round(side)), h = Math.min(src.height, Math.round(side)); x0 = Math.max(0, Math.min(src.width - w, x0)); y0 = Math.max(0, Math.min(src.height - h, y0));
  const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, x0, y0, w, h, 0, 0, c.width, c.height); return c; }
// foto de frente: se busca la cara en la foto entera y, si sale pequeña (foto de móvil de medio cuerpo, cara lejos),
// se recorta la cabeza de la foto a resolución completa y se vuelve a analizar: más acierto y textura mucho más nítida.
// Si Face Mesh no la encuentra, el detector de largo alcance localiza la cara y se intenta sobre el recorte
export async function findFront(blob, opt, status = () => {}) {
  const full = blob instanceof HTMLCanvasElement ? blob : await toCanvas(blob, 3072), small = scaleCanvas(full, 1024), fm = await withTimeout(detector('fm'), 60000, 'No se pudo cargar el detector de caras. Cierra otras apps o recarga y vuelve a probar.');
  const boxOf = (l, ox = 0, oy = 0, sw = 1, sh = 1) => { const xs = l.map(p => p.x); return { cx: ox + (Math.min(...xs) + Math.max(...xs)) / 2 * sw, cy: oy + (l[10].y + l[152].y) / 2 * sh, fh: Math.abs(l[152].y - l[10].y) * sh }; };
  // recorta la cabeza de la foto a resolución completa (caja normalizada a la foto) y vuelve a leer la cara
  const refine = async B => { const fhp = B.fh * full.height; status('Recortando la cabeza a resolución completa…');
    const crop = cropCanvas(full, B.cx * full.width, (B.cy + B.fh * 0.3) * full.height, fhp * 3.6, opt.max || 1024),   // cabeza y hombros: el encuadre en el que mejor recorta la silueta
      l = await fm(crop); return l ? { cv: crop, lm: l } : null; };
  const lm = await fm(small);
  if (lm) { const B = boxOf(lm); if (B.fh < 0.38) { const r = await refine(B); if (r) return r; } return { cv: opt.max ? scaleCanvas(full, opt.max) : small, lm }; }
  if (opt.findFace) { status('Buscando la cara más lejos…'); const d = await opt.findFace(small).catch(() => null);
    if (d) { const b = d.boundingBox, r = await refine({ cx: b.xCenter, cy: b.yCenter, fh: b.height * 1.15 }); if (r) return r; } }
  // último recurso: recorre la foto a trozos solapados (caras lejanas en fotos grandes)
  status('Buscando la cara en toda la foto…');
  for (const f of [0.55, 0.35]) { const T = Math.round(Math.min(full.width, full.height) * f), st = Math.round(T / 2), sw = T / full.width, sh = T / full.height;
    for (let y0 = 0; y0 < full.height - st / 2; y0 += st) for (let x0 = 0; x0 < full.width - st / 2; x0 += st) {
      const ox = Math.max(0, Math.min(x0, full.width - T)), oy = Math.max(0, Math.min(y0, full.height - T)), l = await fm(cropCanvas(full, ox + T / 2, oy + T / 2, T, 768));
      if (l) { const r = await refine(boxOf(l, ox / full.width, oy / full.height, sw, sh)); if (r) return r; } } }
  return null;
}
// foto de perfil: igual, si la persona sale de cuerpo entero se recorta la cabeza (hasta el cuello) antes de leer el contorno
async function findSide(blob, status) {
  const full = await toCanvas(blob, 3072), small = scaleCanvas(full, 1024), m0 = await maskOf(small), w = m0.w, h = m0.h;
  let top = 0; const rowW = y => { let a = -1, b = -1; for (let x = 0; x < w; x++) if (m0.d[y * w + x] > 0.5) { if (a < 0) a = x; b = x; } return a < 0 ? null : [a, b]; };
  while (top < h && !rowW(top)) top++; if (top >= h - 10) return { cv: small, mask: m0 };
  let maxW = 0, neck = -1, x0 = 1e9, x1 = -1;
  for (let y = top; y < h; y++) { const r = rowW(y); if (!r) continue; const wd = r[1] - r[0]; if (y - top > 6 && wd < maxW * 0.78 && neck < 0) neck = y; if (neck >= 0 && wd > maxW * 1.1) break; maxW = Math.max(maxW, wd); if (neck < 0) { x0 = Math.min(x0, r[0]); x1 = Math.max(x1, r[1]); } }
  const headH = (neck > 0 ? neck : top + maxW * 1.2) - top; if (headH > h * 0.42 || headH < 8) return { cv: small, mask: m0 };
  status('Recortando la cabeza del perfil…'); const k = full.width / w, crop = cropCanvas(full, (x0 + x1) / 2 * k, (top + headH * 0.75) * k, headH * 2.2 * k, 1024);
  return { cv: crop, mask: await maskOf(crop) };
}
async function toCanvas(blob, max = 1024) {
  const bm = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  const k = Math.min(1, max / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
  c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); return c;
}
function pixels(cv) { return cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, cv.width, cv.height).data; }
export async function maskOf(cv) {
  const seg = await detector('ss'), m = await seg(cv), w = Math.round(cv.width / 2), h = Math.round(cv.height / 2);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(m, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, out = new Float32Array(w * h); let amin = 255;
  for (let i = 0; i < w * h; i++) amin = Math.min(amin, d[i * 4 + 3]);
  const useA = amin < 250; for (let i = 0; i < w * h; i++) out[i] = (useA ? d[i * 4 + 3] : d[i * 4]) / 255;
  // suaviza el borde del recorte
  const t = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) { let s = 0, n = 0; for (let k = -2; k <= 2; k++) { const q = Math.min(w - 1, Math.max(0, xx + k)); s += out[y * w + q]; n++; } t[y * w + xx] = s / n; }
  for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) { let s = 0, n = 0; for (let k = -2; k <= 2; k++) { const q = Math.min(h - 1, Math.max(0, y + k)); s += t[q * w + xx]; n++; } out[y * w + xx] = s / n; }
  return { w, h, d: out, at(u, v) { const xi = Math.round(u * (w - 1)), yi = Math.round(v * (h - 1)); return xi < 0 || yi < 0 || xi >= w || yi >= h ? 0 : out[yi * w + xi]; } };
}
// ---------------------------------------------------------------- FOTO FIJA para los presets de efectos
// La foto se recorta a la persona (silueta de Selfie Segmentation) y se le calcula un relieve: una cúpula que sale de la
// silueta (cabeza, cuello y cuerpo redondeados), la forma de la cara de Face Mesh encima (la z de sus 468 puntos) y un
// poco de detalle de la luz. Devuelve la foto recortada, el relieve (alto y máscara) y dónde quedan la cara y los ojos.
function boxBlur(a, W, H, r) { const t = new Float32Array(a.length);
  for (let y = 0; y < H; y++) { let s = 0, n = 0; for (let x = -r; x <= r; x++) if (x >= 0 && x < W) { s += a[y * W + x]; n++; }
    for (let x = 0; x < W; x++) { t[y * W + x] = s / n; const xo = x - r, xi = x + r + 1; if (xo >= 0) { s -= a[y * W + xo]; n--; } if (xi < W) { s += a[y * W + xi]; n++; } } }
  for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let y = -r; y <= r; y++) if (y >= 0 && y < H) { s += t[y * W + x]; n++; }
    for (let y = 0; y < H; y++) { a[y * W + x] = s / n; const yo = y - r, yi = y + r + 1; if (yo >= 0) { s -= t[yo * W + x]; n--; } if (yi < H) { s += t[yi * W + x]; n++; } } }
  return a; }
export async function photoRelief(blob, status = () => {}) {
  try {
    status('Leyendo la foto fija…');
    const full = await toCanvas(blob, 2048), small = scaleCanvas(full, 1024), sw = small.width;
    let mask = null, lm = null;
    try { status('Recortando la silueta…'); mask = await withTimeout(maskOf(small), 60000, 'sin silueta'); } catch (e) { console.warn(e); }
    try { status('Buscando la cara…'); const fm = await withTimeout(detector('fm'), 60000, 'sin detector'); lm = await fm(small); } catch (e) { console.warn(e); }
    // encuadre: la silueta (y la cara) con un margen
    let x0 = 1, y0 = 1, x1 = 0, y1 = 0, cnt = 0;
    if (mask) for (let y = 0; y < mask.h; y++) for (let x = 0; x < mask.w; x++) if (mask.d[y * mask.w + x] > 0.5) { cnt++; const u = x / (mask.w - 1), v = y / (mask.h - 1); x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
    const useMask = !!mask && cnt > mask.w * mask.h * 0.01 && cnt < mask.w * mask.h * 0.97;
    if (!useMask) { x0 = 0; y0 = 0; x1 = 1; y1 = 1; }
    if (lm) for (const q of lm) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
    const mx = (x1 - x0) * 0.06 + 0.01, my = (y1 - y0) * 0.05 + 0.01;
    x0 = Math.max(0, x0 - mx); x1 = Math.min(1, x1 + mx); y0 = Math.max(0, y0 - my); y1 = Math.min(1, y1 + my);
    const cw0 = (x1 - x0) * full.width, ch0 = (y1 - y0) * full.height, kk = Math.min(1, 1024 / Math.max(cw0, ch0));
    const cv = document.createElement('canvas'); cv.width = Math.max(8, Math.round(cw0 * kk)); cv.height = Math.max(8, Math.round(ch0 * kk));
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.imageSmoothingQuality = 'high'; cx.drawImage(full, x0 * full.width, y0 * full.height, cw0, ch0, 0, 0, cv.width, cv.height);
    status('Calculando el relieve…');
    // rejilla del relieve (256 en el lado largo); unidades del mundo: la foto mide 2 de alto
    const asp = cv.width / cv.height, DW = asp >= 1 ? 256 : Math.max(16, Math.round(256 * asp)), DH = asp >= 1 ? Math.max(16, Math.round(256 / asp)) : 256, N = DW * DH, s = 2 / DH;
    const M = new Float32Array(N);
    for (let gy = 0; gy < DH; gy++) for (let gx = 0; gx < DW; gx++) M[gy * DW + gx] = useMask ? mask.at(x0 + (gx + 0.5) / DW * (x1 - x0), y0 + (gy + 0.5) / DH * (y1 - y0)) : 1;
    // distancia al borde de la silueta (chaflán en dos pasadas)
    const Dd = new Float32Array(N); for (let i = 0; i < N; i++) Dd[i] = M[i] > 0.5 ? 1e6 : 0;
    const at = (x, y) => (x < 0 || y < 0 || x >= DW || y >= DH) ? 0 : Dd[y * DW + x];
    for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) { const i = y * DW + x; if (Dd[i]) Dd[i] = Math.min(Dd[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414); }
    for (let y = DH - 1; y >= 0; y--) for (let x = DW - 1; x >= 0; x--) { const i = y * DW + x; if (Dd[i]) Dd[i] = Math.min(Dd[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414); }
    // cara: los triángulos de Face Mesh con su profundidad
    const toG = q => [(q.x - x0) / (x1 - x0) * DW - 0.5, (q.y - y0) / (y1 - y0) * DH - 0.5, q.z * DW / (x1 - x0)];
    const FZ = new Float32Array(N), FC = new Float32Array(N); let L = null, Fh = 0;
    if (lm) { L = lm.map(toG); Fh = Math.hypot(L[10][0] - L[152][0], L[10][1] - L[152][1]);
      const zB = Math.max(L[234][2], L[454][2], L[10][2], L[152][2]);   // borde de la cara: altura 0
      for (let t = 0; t < CANON_T.length; t += 3) { const a = L[CANON_T[t]], b = L[CANON_T[t + 1]], c = L[CANON_T[t + 2]];
        const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(den) < 1e-9) continue;
        const ax = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), bx = Math.min(DW - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
        const ay = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), by = Math.min(DH - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
        for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) {
          const w1 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den, w2 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den, w3 = 1 - w1 - w2;
          if (w1 < -0.02 || w2 < -0.02 || w3 < -0.02) continue;
          const i = y * DW + x; FZ[i] = Math.max(FZ[i], zB - (w1 * a[2] + w2 * b[2] + w3 * c[2])); FC[i] = 1; } }
      boxBlur(FC, DW, DH, Math.max(1, Math.round(Fh * 0.06))); }
    // cúpula: sección circular hasta el radio de una cabeza; lo más ancho (cuerpo) queda en meseta
    const R = Math.max(4, Fh ? Fh * 0.55 : Math.min(DW, DH) * 0.16);
    const Hh = new Float32Array(N);
    for (let i = 0; i < N; i++) { const d = Math.min(Dd[i], R); Hh[i] = Math.sqrt(Math.max(0, d * (2 * R - d))) * 0.75 + FC[i] * FZ[i] * 0.9; }
    // detalle de la luz (paso alto de la luminancia): pelo, ropa, arrugas
    const lc = document.createElement('canvas'); lc.width = DW; lc.height = DH; const lx = lc.getContext('2d', { willReadFrequently: true }); lx.drawImage(cv, 0, 0, DW, DH);
    const px = lx.getImageData(0, 0, DW, DH).data, Lu = new Float32Array(N); for (let i = 0; i < N; i++) Lu[i] = (px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114) / 255;
    const Lb = boxBlur(Float32Array.from(Lu), DW, DH, 5);
    for (let i = 0; i < N; i++) Hh[i] = (Hh[i] + (Lu[i] - Lb[i]) * 9 * (M[i] > 0.5 ? 1 : 0)) * s;
    boxBlur(Hh, DW, DH, 1);
    const data = new Float32Array(N * 4); for (let i = 0; i < N; i++) { data[i * 4] = Hh[i]; data[i * 4 + 1] = M[i]; data[i * 4 + 3] = 1; }
    // cara y ojos en coordenadas del modelo (x de −asp a asp, y de 1 arriba a −1 abajo)
    const toM = q => { const gx = Math.max(0, Math.min(DW - 1, Math.round(q[0]))), gy = Math.max(0, Math.min(DH - 1, Math.round(q[1]))); return [((q[0] + 0.5) / DW * 2 - 1) * asp, 1 - (q[1] + 0.5) / DH * 2, Hh[gy * DW + gx]]; };
    const mid = (a, b) => [(L[a][0] + L[b][0]) / 2, (L[a][1] + L[b][1]) / 2];
    const center = L ? toM(mid(10, 152)) : [0, 0.2, Hh[(DH >> 1) * DW + (DW >> 1)]], unit = L ? Fh * s : 0.6;
    const eyes = L ? [toM(mid(33, 133)), toM(mid(362, 263))] : [[center[0] - 0.17 * unit, center[1] + 0.2 * unit, center[2]], [center[0] + 0.17 * unit, center[1] + 0.2 * unit, center[2]]];
    status(lm ? 'Foto fija lista: cara encontrada y relieve calculado.' : useMask ? 'Foto fija lista (no encuentro la cara: relieve solo de la silueta).' : 'Foto fija lista (sin silueta ni cara: se usa la foto entera).');
    return { cv, DW, DH, data, asp, center, unit, eyes, face: !!lm };
  } finally { releaseDetectors(); }
}
function meanColor(px, W, pts, r) { let s = [0, 0, 0], n = 0;
  for (const [x, y] of pts) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const xi = Math.round(x + dx), yi = Math.round(y + dy), i = (yi * W + xi) * 4; if (i < 0 || i >= px.length) continue; s[0] += px[i]; s[1] += px[i + 1]; s[2] += px[i + 2]; n++; }
  return n ? s.map(v => v / n / 255) : null; }
function interp(arr, x) { const i = Math.max(0, Math.min(arr.length - 1.001, x)), a = Math.floor(i), f = i - a; return arr[a] * (1 - f) + arr[Math.min(arr.length - 1, a + 1)] * f; }
const MID = [10, 151, 9, 8, 168, 6, 197, 195, 5, 4, 1, 19, 94, 2, 164, 0, 11, 12, 13, 14, 15, 16, 17, 18, 200, 199, 175, 152];

// ---------------------------------------------------------------- análisis: de fotos a funciones de forma
function faceFromCanon() {
  const P = []; for (let i = 0; i < 468; i++) P.push([CANON_V[i * 3], CANON_V[i * 3 + 1], CANON_V[i * 3 + 2]]);
  const H = Math.hypot(P[10][0] - P[152][0], P[10][1] - P[152][1]), O = P[168], zn = P[1][2];
  return P.map(p => [(p[0] - O[0]) / H, (p[1] - O[1]) / H, (p[2] - zn) / H]);
}
export function analyzeFront(lm, cv, mask) {
  const w = cv.width, h = cv.height, P = lm.map(p => [p.x * w, p.y * h, p.z * w]);
  const a = Math.atan2(P[263][1] - P[33][1], P[263][0] - P[33][0]), ca = Math.cos(a), sa = Math.sin(a), O = P[168];
  const H = Math.hypot(P[10][0] - P[152][0], P[10][1] - P[152][1]);
  const face = P.slice(0, 468).map(p => { const dx = p[0] - O[0], dy = p[1] - O[1]; return [(dx * ca + dy * sa) / H, -(-dx * sa + dy * ca) / H, -(p[2] - P[1][2]) / H]; });
  const uv = (X, Y) => { const rx = X * H, ry = -Y * H; return [(O[0] + rx * ca - ry * sa) / w, (O[1] + rx * sa + ry * ca) / h]; };
  const inside = (X, Y) => { const [u, v] = uv(X, Y); return mask ? mask.at(u, v) : 0; };
  return { face, uv, inside, H, w, h };
}
function analyzeSide(cv, mask, flip) {
  const w = mask.w, h = mask.h, L = new Float32Array(h).fill(-1), R = new Float32Array(h).fill(-1);
  for (let y = 0; y < h; y++) { let best = 0, bs = -1, s = -1; for (let x = 0; x <= w; x++) { const on = x < w && mask.d[y * w + x] > 0.5;
      if (on && s < 0) s = x; if (!on && s >= 0) { if (x - s > best) { best = x - s; bs = s; } s = -1; } }
    if (best > w * 0.02) { L[y] = bs; R[y] = bs + best - 1; } }
  let top = 0; while (top < h && L[top] < 0) top++; if (top >= h - 10) return null;
  let D = 0; for (let y = top; y < Math.min(h, top + (h - top) * 0.45); y++) if (L[y] >= 0) D = Math.max(D, R[y] - L[y]);
  const Hs = Math.min(h - 1 - top, D * 1.25), band = [top + 2, Math.min(h - 3, Math.round(top + Hs))];
  const bump = A => { let s = 0; for (let y = band[0]; y < band[1]; y += 2) if (A[y - 2] >= 0 && A[y + 2] >= 0) s += Math.abs(A[y + 2] - 2 * A[y] + A[y - 2]); return s; };
  let dir = bump(R) > bump(L) ? 1 : -1; if (flip) dir = -dir;
  const fc = y => { const yi = Math.max(top, Math.min(h - 1, Math.round(y))); let k = yi; while (k > top && L[k] < 0) k--; return dir > 0 ? R[k] : L[k]; };
  const bc = y => { const yi = Math.max(top, Math.min(h - 1, Math.round(y))); let k = yi; while (k > top && L[k] < 0) k--; return dir > 0 ? L[k] : R[k]; };
  let nose = Math.round(top + Hs * 0.5), best = -1e9;
  for (let y = Math.round(top + Hs * 0.35); y <= Math.round(top + Hs * 0.7); y++) { const v = dir * fc(y); if (L[y] >= 0 && v > best) { best = v; nose = y; } }
  return { w, h, top, nose, dir, fc, bc, cvw: cv.width, cvh: cv.height, Hs };
}

// ---------------------------------------------------------------- malla: casco visual + cara incrustada
// BUSTO: hombros con pliegues de ropaje bajo el cuello y corona de laurel a la altura del nacimiento del pelo,
// calculados a partir de la cabeza construida (así encajan con cualquier cara)
function buildExtras(m) {
  const P = m.pos, nv = P.length / 3, yT = m.yTop, yB = m.yChin != null ? Math.max(m.yBot, m.yChin - 0.34) : m.yBot, pos = [], nrm = [], idx = [];
  let nz = 0, nn = 0, nr = 0; for (let k = 0; k < nv; k++) { const y = P[k * 3 + 1]; if (y > yB && y < yB + 0.12) { nz += P[k * 3 + 2]; nn++; nr = Math.max(nr, Math.abs(P[k * 3])); } }
  const zc = nn ? nz / nn : 0, rN = Math.max(0.16, Math.min(0.45, nr || 0.3));
  const yL = m.yChin != null ? yT - (yT - m.yChin) * 0.2 : yT - (yT - yB) * 0.2; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let k = 0; k < nv; k++) { if (Math.abs(P[k * 3 + 1] - yL) > 0.03) continue; x0 = Math.min(x0, P[k * 3]); x1 = Math.max(x1, P[k * 3]); z0 = Math.min(z0, P[k * 3 + 2]); z1 = Math.max(z1, P[k * 3 + 2]); }
  if (x1 < x0) { x0 = -0.5; x1 = 0.5; z0 = -0.9; z1 = 0.1; }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rx = (x1 - x0) / 2, rz = (z1 - z0) / 2;
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  // hombros: superelipse que se ensancha bajo el cuello; pliegues diagonales delante
  const NU = 96, NV = 44, G = [];
  for (let j = 0; j <= NV; j++) { const v = j / NV, s = sm(0.04, 0.4, v), y = yB + 0.07 - v * 1.4, ax = mix(rN * 1.04, 1.32, s), az = mix(rN * 1.04, 0.6, sm(0.04, 0.32, v)), pw = mix(2, 3.1, s), zC = zc - 0.06 * s;
    for (let i = 0; i <= NU; i++) { const a = i / NU * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), ex = Math.sign(sa) * Math.abs(sa) ** (2 / pw), ez = Math.sign(ca) * Math.abs(ca) ** (2 / pw);
      const fold = 0.035 * Math.sin(9 * a + 8 * v + 1.6 * Math.sin(4 * a)) * sm(0.32, 0.85, v) * (0.35 + 0.65 * Math.max(0, ca)), k = 1 + fold;
      G.push([ex * ax * k, y - 0.06 * s * s, zC + ez * az * k]); } }
  const W = NU + 1, gp = (i, j) => G[Math.max(0, Math.min(NV, j)) * W + ((i + NU) % NU)];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const p = gp(i, j), a = gp(i + 1, j), b = gp(i - 1, j), c = gp(i, j + 1), d = gp(i, j - 1);
    const t1 = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], t2 = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    let n = [t1[1] * t2[2] - t1[2] * t2[1], t1[2] * t2[0] - t1[0] * t2[2], t1[0] * t2[1] - t1[1] * t2[0]]; const o = [p[0], 0, p[2] - zc]; if (n[0] * o[0] + n[2] * o[2] < 0) n = n.map(q => -q);
    const l = Math.hypot(...n) || 1; pos.push(...p); nrm.push(n[0] / l, n[1] / l, n[2] / l); }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); }
  // corona de laurel: hojas a los dos lados que apuntan hacia delante, en dos filas
  const leaf = (a, row, side, sc) => { const R = 0.97 + row * 0.03, B = [cx + rx * R * Math.sin(a), yL + row * 0.07 + 0.015 * Math.sin(a * 7), cz + rz * R * Math.cos(a)];
    let N = [Math.sin(a) / rx, 0.15, Math.cos(a) / rz]; let l = Math.hypot(...N); N = N.map(q => q / l);
    let T = [rx * Math.cos(a) * -side, 0, -rz * Math.sin(a) * -side]; l = Math.hypot(...T) || 1; T = T.map(q => q / l);
    const up = row ? 0.28 : 0.06; T = [T[0] - N[0] * 0.05, T[1] + up, T[2] - N[2] * 0.05]; l = Math.hypot(...T); T = T.map(q => q / l);
    let Wd = [N[1] * T[2] - N[2] * T[1], N[2] * T[0] - N[0] * T[2], N[0] * T[1] - N[1] * T[0]]; l = Math.hypot(...Wd) || 1; Wd = Wd.map(q => q / l);
    const Ll = 0.27 * sc, Wl = 0.075 * sc, S = 6, base = pos.length / 3;
    for (let k = 0; k <= S; k++) { const u = k / S, w = Wl * Math.sin(Math.PI * Math.pow(u, 0.8)), lift = 0.014 * Math.sin(Math.PI * u), cen = [B[0] + T[0] * u * Ll, B[1] + T[1] * u * Ll, B[2] + T[2] * u * Ll];
      for (const sgn of [1, 0, -1]) { pos.push(cen[0] + Wd[0] * w * sgn + N[0] * (sgn ? 0 : lift), cen[1] + Wd[1] * w * sgn + N[1] * (sgn ? 0 : lift), cen[2] + Wd[2] * w * sgn + N[2] * (sgn ? 0 : lift));
        const nn2 = [N[0] + Wd[0] * 0.5 * sgn, N[1] + Wd[1] * 0.5 * sgn, N[2] + Wd[2] * 0.5 * sgn], l2 = Math.hypot(...nn2); nrm.push(nn2[0] / l2, nn2[1] / l2, nn2[2] / l2); } }
    for (let k = 0; k < S; k++) for (let q = 0; q < 2; q++) { const a0 = base + k * 3 + q, b0 = a0 + 1, c0 = a0 + 3, d0 = c0 + 1; idx.push(a0, c0, b0, b0, c0, d0); } };
  for (const side of [-1, 1]) for (let i = 0; i < 15; i++) for (const row of [0, 1]) { const a = side * (0.36 + (i + row * 0.5) / 15 * 2.55); leaf(a, row, side, 0.85 + 0.3 * Math.sin(i * 1.7 + row)); }
  return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint32Array(idx) };
}
function buildMesh(face, F, S, opt) {
  const NA = 192, NY = 200;
  const yFaceTop = face[10][1], yChin = face[152][1], yNose = face[1][1];
  let xs = face.map(p => p[0]), faceHalf = (Math.max(...xs) - Math.min(...xs)) / 2;
  // anchura de la cara por alturas (respaldo si no hay silueta frontal)
  const bins = 64, fy0 = yChin, fy1 = yFaceTop, fhw = new Float32Array(bins);
  for (const p of face) { const b = Math.max(0, Math.min(bins - 1, Math.floor((p[1] - fy0) / (fy1 - fy0) * bins))); fhw[b] = Math.max(fhw[b], Math.abs(p[0])); }
  for (let i = 1; i < bins; i++) if (!fhw[i]) fhw[i] = fhw[i - 1];
  for (let it = 0; it < 4; it++) { const t = Float32Array.from(fhw); for (let i = 1; i < bins - 1; i++) fhw[i] = (t[i - 1] + 2 * t[i] + t[i + 1]) / 4; }
  const faceHW = Y => Y < fy0 ? fhw[0] : Y > fy1 ? fhw[bins - 1] : interp(fhw, (Y - fy0) / (fy1 - fy0) * bins - 0.5);
  // perfil medio de la cara (Z por alturas) desde los puntos de la línea media
  const mid = MID.map(i => face[i]).sort((a, b) => b[1] - a[1]);
  const midZ = Y => { if (Y >= mid[0][1]) return mid[0][2]; if (Y <= mid[mid.length - 1][1]) return mid[mid.length - 1][2];
    for (let i = 0; i < mid.length - 1; i++) if (Y <= mid[i][1] && Y >= mid[i + 1][1]) { const f = (mid[i][1] - Y) / (mid[i][1] - mid[i + 1][1] + 1e-6); return mid[i][2] * (1 - f) + mid[i + 1][2] * f; } return 0; };
  // cara: Z rasterizado (máximo) sobre su caja, con cobertura suavizada para fundirla con el casco
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9; for (const p of face) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  const RX = 150, RY = 180, zr = new Float32Array(RX * RY).fill(-1e9), cov = new Float32Array(RX * RY);
  const gx = x => (x - minX) / (maxX - minX) * (RX - 1), gy = y => (maxY - y) / (maxY - minY) * (RY - 1);
  for (let k = 0; k < CANON_T.length; k += 3) { const A = face[CANON_T[k]], B = face[CANON_T[k + 1]], Cc = face[CANON_T[k + 2]];
    const ax = gx(A[0]), ay = gy(A[1]), bx = gx(B[0]), by = gy(B[1]), cx = gx(Cc[0]), cy = gy(Cc[1]);
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(RX - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(RY - 1, Math.ceil(Math.max(ay, by, cy)));
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(den) < 1e-9) continue;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const l1 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / den, l2 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / den, l3 = 1 - l1 - l2;
      if (l1 < -0.02 || l2 < -0.02 || l3 < -0.02) continue; const z = l1 * A[2] + l2 * B[2] + l3 * Cc[2], i = y * RX + x; if (z > zr[i]) zr[i] = z; cov[i] = 1; } }
  const blur = (a, r) => { const t = new Float32Array(a.length); for (let y = 0; y < RY; y++) for (let x = 0; x < RX; x++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const q = Math.min(RX - 1, Math.max(0, x + k)); s += a[y * RX + q]; n++; } t[y * RX + x] = s / n; }
    for (let y = 0; y < RY; y++) for (let x = 0; x < RX; x++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const q = Math.min(RY - 1, Math.max(0, y + k)); s += t[q * RX + x]; n++; } a[y * RX + x] = s / n; } };
  for (let e = 0; e < 3; e++) { const c0 = Float32Array.from(cov); for (let y = 1; y < RY - 1; y++) for (let x = 1; x < RX - 1; x++) { const i = y * RX + x; if (c0[i] && (!c0[i - 1] || !c0[i + 1] || !c0[i - RX] || !c0[i + RX])) cov[i] = 0; } }   // fuera los bordes inclinados
  // borde de la cara por filas (para que el cráneo llegue justo hasta él)
  const edgeAt = Y => { const yi = Math.round(gy(Y)); if (yi < 0 || yi >= RY) return null; let l = -1, r = -1; for (let x = 0; x < RX; x++) if (cov[yi * RX + x]) { if (l < 0) l = x; r = x; }
    if (l < 0 || r - l < 6) return null; const X = q => minX + q / (RX - 1) * (maxX - minX); return [X(l), zr[yi * RX + l], X(r), zr[yi * RX + r]]; };
  // fuera de la cara se prolonga su relieve (relleno por difusión) para que el empalme con el cráneo no deje escalón
  let sum = 0, cnt = 0; for (let i = 0; i < zr.length; i++) if (cov[i]) { sum += zr[i]; cnt++; } const zmean = cnt ? sum / cnt : 0;
  for (let i = 0; i < zr.length; i++) if (!cov[i]) zr[i] = zmean;
  for (let it = 0; it < 160; it++) for (let y = 0; y < RY; y++) for (let x = 0; x < RX; x++) { const i = y * RX + x; if (cov[i]) continue;
    let s2 = 0, n = 0; if (x > 0) { s2 += zr[i - 1]; n++; } if (x < RX - 1) { s2 += zr[i + 1]; n++; } if (y > 0) { s2 += zr[i - RX]; n++; } if (y < RY - 1) { s2 += zr[i + RX]; n++; } zr[i] = s2 / n; }
  const covB = Float32Array.from(cov); blur(covB, 9); blur(covB, 9);
  const zs = Float32Array.from(zr); blur(zs, 2);
  const faceAt = (x, y) => { const fx = gx(x), fy = gy(y); if (fx < 0 || fy < 0 || fx > RX - 1 || fy > RY - 1) return [zmean, 0];
    const xi = Math.min(RX - 2, Math.floor(fx)), yi = Math.min(RY - 2, Math.floor(fy)), ax = fx - xi, ay = fy - yi, i = yi * RX + xi;
    const z = (zs[i] * (1 - ax) + zs[i + 1] * ax) * (1 - ay) + (zs[i + RX] * (1 - ax) + zs[i + RX + 1] * ax) * ay;
    const c = (covB[i] * (1 - ax) + covB[i + 1] * ax) * (1 - ay) + (covB[i + RX] * (1 - ax) + covB[i + RX + 1] * ax) * ay;
    const w = Math.min(1, Math.max(0, (c - 0.22) / 0.56)); return [z, w * w * (3 - 2 * w)]; };
  // altura de la coronilla
  let yTop = yFaceTop + 0.3;
  if (F && F.inside(0, yFaceTop) > 0.5) { yTop = yFaceTop; while (yTop < yFaceTop + 1.2 && (F.inside(0, yTop + 0.01) > 0.5 || F.inside(-0.08, yTop + 0.01) > 0.5 || F.inside(0.08, yTop + 0.01) > 0.5)) yTop += 0.01; }
  const yBot = yChin - (opt.neck ?? 0.7);
  // silueta frontal → semiancho y centro por fila
  const W = new Float32Array(NY + 1), C = new Float32Array(NY + 1), Zf = new Float32Array(NY + 1), Zb = new Float32Array(NY + 1), Ys = new Float32Array(NY + 1);
  const skullC = -0.52, skullR = 0.5, headMidY = (yTop + yChin) / 2 + 0.08, headHR = (yTop - yChin) / 2 + 0.06;
  for (let j = 0; j <= NY; j++) {
    const Y = yTop - (yTop - yBot) * Math.pow(j / NY, 1.0); Ys[j] = Y;
    const e = Math.max(0, 1 - ((Y - headMidY) / headHR) ** 2), genW = Y > yChin + 0.05 ? Math.max(0.43 * Math.sqrt(e), Y < yFaceTop - 0.05 ? faceHW(Y) + 0.02 : 0) : 0.3;
    let w = Y < yChin + 0.05 ? 0.27 : genW, c = 0;
    if (F) { let xr = 0, xl = 0; const step = 0.005;
      if (F.inside(0, Y) > 0.5 || F.inside(0.05, Y) > 0.5 || F.inside(-0.05, Y) > 0.5) { while (xr < 1.6 && F.inside(xr + step, Y) > 0.5) xr += step; while (xl > -1.6 && F.inside(xl - step, Y) > 0.5) xl -= step; w = (xr - xl) / 2; c = (xr + xl) / 2; }
      else w = 0; }
    if (Y < yChin) { w = Math.min(w || 0.27, 0.28 + 0.06 * (yChin - Y)); c *= 0.3; }
    if (Y < yChin + 0.35 && Y > yChin - 0.05) w = Math.max(w, faceHW(Y) + 0.01);
    W[j] = Math.max(w, 0); C[j] = c;
    // contorno de frente y nuca: del perfil o genérico
    let zf, zb;
    if (S) { const r = S.top + (Y - S.yTop) / S.s; zf = S.dir * (S.fc(r) - S.fc(S.nose)) * S.sAbs; zb = S.dir * (S.bc(r) - S.fc(S.nose)) * S.sAbs; }
    else {
      zf = Y > yFaceTop ? midZ(yFaceTop) - 0.55 * ((Y - yFaceTop) / Math.max(0.05, yTop - yFaceTop)) ** 2 * Math.max(0.05, yTop - yFaceTop) * 1.6 : Y >= yChin ? midZ(Y) : midZ(yChin) - Math.min(0.24, (yChin - Y) * 1.6);
      zb = Y > yChin + 0.08 ? Math.min(skullC - skullR * Math.sqrt(Math.max(0.0, 1 - ((Y - headMidY) / (headHR + 0.02)) ** 2)) * 1.05, -0.8) : -0.82; }
    if (Y < yFaceTop && Y > yChin) { const hw = faceHW(Y) * 0.62, zc2 = Math.max(faceAt(hw, Y)[0], faceAt(-hw, Y)[0]); zf = Math.min(zf, zc2 + 0.08); }   // el casco no lleva la nariz: la pone la cara
    if (S && Y < yChin) { zf = Math.min(zf, midZ(yChin) - 0.12); zb = Math.max(zb, zf - 0.75); }   // cuello: sin hombros ni pelo suelto
    if (S && Y >= yChin) zb = Math.max(zb, zf - 1.35);
    if (!(zf - zb > 0.08)) zb = zf - 0.08;
    Zf[j] = zf; Zb[j] = zb;
  }
  // las siluetas de fotos reales traen ruido: mediana (quita picos) y suavizado
  const med = (A, r) => { const t = Float32Array.from(A); for (let j = r; j <= NY - r; j++) { const w = Array.from(t.subarray(j - r, j + r + 1)).sort((a, b) => a - b); A[j] = w[r]; } };
  for (const A of [W, C, Zf, Zb]) { if (F || S) med(A, 5); const it = F || S ? 9 : 1;
    for (let k = 0; k < it; k++) { const t = Float32Array.from(A); for (let j = 2; j < NY - 1; j++) A[j] = (t[j - 2] + t[j - 1] * 2 + t[j] * 3 + t[j + 1] * 2 + t[j + 2]) / 9; } }
  W[0] = 0;
  // exponente de la mitad delantera por fila: el casco pasa por el borde de la cara (sin escalón de máscara)
  const exF = new Float32Array(NY + 1).fill(0.82);
  for (let j = 0; j <= NY; j++) { const e = edgeAt(Ys[j]); if (!e) continue; const zc = (Zf[j] + Zb[j]) / 2, a = (Zf[j] - Zb[j]) / 2; let acc = 0, n = 0;
    for (const [xe, ze] of [[e[0], e[1]], [e[2], e[3]]]) { const sx = Math.abs(xe - C[j]) / Math.max(W[j], 1e-3), tz = (ze - zc) / Math.max(a, 1e-3); if (sx >= 0.98 || tz <= 0.02 || tz >= 1) continue;
      let ex = 0.82; for (let k = 0; k < 6; k++) { const se = Math.pow(sx, 1 / ex), ce = Math.sqrt(Math.max(1e-4, 1 - se * se)); ex = Math.min(1.3, Math.max(0.3, Math.log(tz) / Math.log(ce))); } acc += ex; n++; }
    if (n) exF[j] = acc / n; }
  for (let k = 0; k < 6; k++) { const t = Float32Array.from(exF); for (let j = 1; j < NY; j++) exF[j] = (t[j - 1] + 2 * t[j] + t[j + 1]) / 4; }
  // rejilla: anillos por altura × ángulo (0 = de frente, π/2 = derecha)
  const nV = (NY + 1) * (NA + 1) + 1, pos = new Float32Array(nV * 3), uvF = new Float32Array(nV * 2), uvS = new Float32Array(nV * 2), g = new Float32Array(nV * 3), ex = 0.82;
  for (let j = 0; j <= NY; j++) { const Y = Ys[j], zc = (Zf[j] + Zb[j]) / 2, a = (Zf[j] - Zb[j]) / 2;
    for (let i = 0; i <= NA; i++) { const th = i / NA * Math.PI * 2, s = Math.sin(th), c = Math.cos(th), k = j * (NA + 1) + i;
      const ee = c > 0 ? exF[j] : ex; let x = C[j] + W[j] * Math.sign(s) * Math.pow(Math.abs(s), ee), z = zc + a * Math.sign(c) * Math.pow(Math.abs(c), ee), fw = 0;
      if (c > 0) { const [fz, wgt] = faceAt(x, Y); if (wgt > 0) { z = z + (fz - z) * wgt; fw = wgt; } }
      pos.set([x, Y, z], k * 3); g.set([i / NA, j / NY, fw], k * 3);
      if (F) { const [u, v] = F.uv(x, Y); uvF.set([Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v))], k * 2); }
      if (S) { const r = S.top + (Y - S.yTop) / S.s, col = S.fc(S.nose) + S.dir * z / S.sAbs; uvS.set([col / S.w, r / S.h], k * 2); } } }
  const last = nV - 1, jb = NY; pos.set([C[jb], Ys[jb], (Zf[jb] + Zb[jb]) / 2], last * 3); g.set([0, 1, 0], last * 3);
  const idx = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  for (let i = 0; i < NA; i++) { const a = NY * (NA + 1) + i; idx.push(a, last, a + 1); }
  // normales por acumulación de triángulos, orientadas hacia fuera
  const nrm = new Float32Array(nV * 3);
  for (let t = 0; t < idx.length; t += 3) { const A = idx[t] * 3, B = idx[t + 1] * 3, Cc = idx[t + 2] * 3;
    const ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2], vx = pos[Cc] - pos[A], vy = pos[Cc + 1] - pos[A + 1], vz = pos[Cc + 2] - pos[A + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const q of [A, B, Cc]) { nrm[q] += nx; nrm[q + 1] += ny; nrm[q + 2] += nz; } }
  // costura: suma las normales de la primera y última columna
  for (let j = 0; j <= NY; j++) { const a = j * (NA + 1) * 3, b = (j * (NA + 1) + NA) * 3; for (let c = 0; c < 3; c++) { const s = nrm[a + c] + nrm[b + c]; nrm[a + c] = s; nrm[b + c] = s; } }
  for (let k = 0; k < nV; k++) { const l = Math.hypot(nrm[k * 3], nrm[k * 3 + 1], nrm[k * 3 + 2]) || 1; nrm[k * 3] /= l; nrm[k * 3 + 1] /= l; nrm[k * 3 + 2] /= l; }
  const front = Math.round(NY * 0.4) * (NA + 1); if (nrm[front * 3 + 2] < 0) for (let k = 0; k < nrm.length; k++) nrm[k] = -nrm[k];
  const avg = (a, b) => [(face[a][0] + face[b][0]) / 2, (face[a][1] + face[b][1]) / 2, (face[a][2] + face[b][2]) / 2];
  return { pos, nrm, uvF, uvS, g, idx: new Uint32Array(idx), yTop, yBot, yChin, eyes: [avg(33, 133), avg(362, 263)], pivot: [0, (yTop + yChin) / 2, (Zf[Math.round(NY * 0.3)] + Zb[Math.round(NY * 0.3)]) / 2] };
}

function computeNormals(pos, idx) { const n = new Float32Array(pos.length);
  for (let t = 0; t < idx.length; t += 3) { const A = idx[t] * 3, B = idx[t + 1] * 3, C = idx[t + 2] * 3;
    const ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2], vx = pos[C] - pos[A], vy = pos[C + 1] - pos[A + 1], vz = pos[C + 2] - pos[A + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const q of [A, B, C]) { n[q] += nx; n[q + 1] += ny; n[q + 2] += nz; } }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n; }
// lector mínimo de glTF binario (.glb): mallas sin comprimir con su transformación, UV, colores de vértice y la textura base
export async function parseGLB(buf) {
  const dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('No es un archivo .glb');
  let off = 12, json = null, bin = null;
  while (off < buf.byteLength) { const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
    if (type === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, off + 8, len))); else if (type === 0x004E4942) bin = new Uint8Array(buf, off + 8, len); off += 8 + len; }
  if (!json) throw new Error('GLB sin descripción');
  const ext = json.extensionsUsed || []; if (ext.includes('KHR_draco_mesh_compression') || ext.includes('EXT_meshopt_compression')) throw new Error('Este .glb está comprimido (Draco/Meshopt). Expórtalo sin compresión.');
  const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  const acc = i => { const a = json.accessors[i], bv = json.bufferViews[a.bufferView], T = CT[a.componentType], n = NC[a.type], cnt = a.count;
    const stride = bv.byteStride || n * T.BYTES_PER_ELEMENT, start = bin.byteOffset + (bv.byteOffset || 0) + (a.byteOffset || 0), out = new Float32Array(cnt * n), d = new DataView(bin.buffer);
    const rd = { 5120: (o) => d.getInt8(o), 5121: o => d.getUint8(o), 5122: o => d.getInt16(o, true), 5123: o => d.getUint16(o, true), 5125: o => d.getUint32(o, true), 5126: o => d.getFloat32(o, true) }[a.componentType];
    const norm = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] || 1 : 1;
    for (let k = 0; k < cnt; k++) for (let c = 0; c < n; c++) out[k * n + c] = rd(start + k * stride + c * T.BYTES_PER_ELEMENT) / norm;
    return { v: out, n }; };
  const mat4 = nd => { if (nd.matrix) return nd.matrix.slice(); const t = nd.translation || [0, 0, 0], r = nd.rotation || [0, 0, 0, 1], s = nd.scale || [1, 1, 1], [x, y, z, w] = r;
    return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
      2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1]; };
  const mul = (a, b) => { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k]; return r; };
  const P = [], N = [], U = [], C = [], I = []; let base = 0, image = null, hasN = true, hasU = false, hasC = false;
  const visit = (ni, parent) => { const nd = json.nodes[ni], M = mul(parent, mat4(nd));
    if (nd.mesh != null) for (const pr of json.meshes[nd.mesh].primitives) { if (pr.mode != null && pr.mode !== 4) continue;
      const pa = acc(pr.attributes.POSITION).v, cnt = pa.length / 3;
      for (let k = 0; k < cnt; k++) { const x = pa[k * 3], y = pa[k * 3 + 1], z = pa[k * 3 + 2]; P.push(M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]); }
      if (pr.attributes.NORMAL != null) { const na = acc(pr.attributes.NORMAL).v; for (let k = 0; k < cnt; k++) { const x = na[k * 3], y = na[k * 3 + 1], z = na[k * 3 + 2]; N.push(M[0] * x + M[4] * y + M[8] * z, M[1] * x + M[5] * y + M[9] * z, M[2] * x + M[6] * y + M[10] * z); } } else hasN = false;
      if (pr.attributes.TEXCOORD_0 != null) { hasU = true; const ua = acc(pr.attributes.TEXCOORD_0).v; for (let k = 0; k < ua.length; k++) U.push(ua[k]); } else for (let k = 0; k < cnt * 2; k++) U.push(0);
      if (pr.attributes.COLOR_0 != null) { hasC = true; const ca = acc(pr.attributes.COLOR_0); for (let k = 0; k < cnt; k++) C.push(ca.v[k * ca.n], ca.v[k * ca.n + 1], ca.v[k * ca.n + 2], 1); } else for (let k = 0; k < cnt; k++) C.push(1, 1, 1, 1);
      if (pr.indices != null) { const ia = acc(pr.indices).v; for (let k = 0; k < ia.length; k++) I.push(ia[k] + base); } else for (let k = 0; k < cnt; k++) I.push(k + base);
      if (!image && pr.material != null) { const mt = json.materials[pr.material], ti = mt && mt.pbrMetallicRoughness && mt.pbrMetallicRoughness.baseColorTexture;
        if (ti) { const tx = json.textures[ti.index], im = json.images[tx.source]; if (im.bufferView != null) { const bv = json.bufferViews[im.bufferView]; image = new Blob([bin.slice(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength)], { type: im.mimeType || 'image/png' }); } } }
      base += cnt; }
    for (const ch of nd.children || []) visit(ch, M); };
  const scene = json.scenes ? json.scenes[json.scene || 0] : { nodes: json.nodes.map((_, i) => i) };
  for (const ni of scene.nodes) visit(ni, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  if (!P.length) throw new Error('El .glb no tiene mallas');
  return { pos: new Float32Array(P), nrm: hasN ? new Float32Array(N) : null, uv: hasU ? new Float32Array(U) : null, col: hasC && !image ? new Float32Array(C) : null, idx: new Uint32Array(I), image };
}

// Long Movie de Cara 3D: planos medidos de un vídeo de referencia (los 4 primeros, con sus duraciones 4,5 · 2,5 · 3,5 · 3 s de 13,5 s)
// y 4 más del mismo estilo. Cada plano va de «a» a «b»: giro (yaw, °, + = la cara mira a la derecha de la imagen), inclinación (tilt, °,
// + = cámara desde arriba), ladeo (roll, °), zoom, y el punto que queda en el centro (fx, fy, fz, en alturas de cara: fy 0 = barbilla,
// 1 = coronilla; fz hacia delante). w = peso en la duración total.
export const HD_SHOTS = [
  { n: 'Plano medio de tres cuartos', w: 4.5, a: { yaw: 12, tilt: 6, roll: 0, zoom: 1.28, fx: 0, fy: 0.36, fz: 0 }, b: { yaw: 30, tilt: 8, roll: -2, zoom: 1.32, fx: 0, fy: 0.5, fz: 0 } },
  { n: 'Primerísimo plano en contrapicado', w: 2.5, a: { yaw: 40, tilt: -18, roll: -5, zoom: 3.05, fx: 0, fy: 0.22, fz: 0.25 }, b: { yaw: 12, tilt: -20, roll: -2, zoom: 3.25, fx: 0, fy: 0.17, fz: 0.25 } },
  { n: 'Primer plano de perfil desde arriba', w: 3.5, a: { yaw: -62, tilt: 16, roll: -9, zoom: 2.1, fx: 0, fy: 0.5, fz: 0.05 }, b: { yaw: -32, tilt: 14, roll: -6, zoom: 2.3, fx: 0, fy: 0.46, fz: 0.05 } },
  { n: 'Frontal desde arriba', w: 3.0, a: { yaw: 0, tilt: 11, roll: 0, zoom: 1.5, fx: 0, fy: 0.5, fz: 0 }, b: { yaw: 0, tilt: 12, roll: 0, zoom: 1.75, fx: 0, fy: 0.47, fz: 0 } },
  { n: 'Detalle del ojo', w: 2.5, a: { yaw: 28, tilt: 4, roll: 3, zoom: 3.3, fx: 0.16, fy: 0.55, fz: 0.25 }, b: { yaw: 16, tilt: 3, roll: 1, zoom: 3.6, fx: 0.16, fy: 0.55, fz: 0.25 } },
  { n: 'Nuca y oreja', w: 3.0, a: { yaw: 125, tilt: 8, roll: 0, zoom: 1.5, fx: 0, fy: 0.45, fz: -0.1 }, b: { yaw: 98, tilt: 6, roll: 0, zoom: 1.7, fx: 0, fy: 0.45, fz: -0.05 } },
  { n: 'Plano americano en contrapicado', w: 3.5, a: { yaw: -24, tilt: -15, roll: 2, zoom: 1.02, fx: 0, fy: 0.12, fz: 0 }, b: { yaw: -8, tilt: -11, roll: 0, zoom: 1.12, fx: 0, fy: 0.18, fz: 0 } },
  { n: 'Cenital que baja a la cara', w: 3.0, a: { yaw: 10, tilt: 38, roll: 4, zoom: 1.3, fx: 0, fy: 0.65, fz: 0 }, b: { yaw: -6, tilt: 24, roll: 0, zoom: 1.5, fx: 0, fy: 0.55, fz: 0.05 } },
];
export class Head3D {
  constructor(gl, R) {
    this.gl = gl; this.R = R; this.pC = compile(gl, VS, FS); this.pD = compile(gl, VS, FS_DEPTH); this.pK = compile(gl, FULLSCREEN_VS, FS_COPY); this.pG = compile(gl, FULLSCREEN_VS, FS_GLASS); this.qv = gl.createVertexArray();
    this.ang = 0; this.lt = 0; this.kick = 0; this.kickV = 0; this.ready = false; this.hasF = false; this.hasS = false;
    this.sideGain = [1, 1, 1]; this.backCol = [0.12, 0.08, 0.06]; this.skin = [0.82, 0.66, 0.56];
    this.TF = this.tex(); this.TS = this.tex(); this.setMesh(buildMesh(faceFromCanon(), null, null, {})); this.generic = true; this.cv = 0;
    // sin foto sale una persona inventada, en cuanto carga el modelo (cabeza.js). Todas las capas comparten la misma cabeza (CAB)
    if (!CAB.act && !CAB.glb) generica(window.__cabSem || 12); }
  // la cabeza que hay puesta (CAB): la malla y la textura se suben cuando cambia; cada fotograma, solo los puntos que se mueven
  toma() { if (this.cv === CAB.ver) return; this.cv = CAB.ver; if (CAB.glb) { this.vida = null; const v = this.cv; this.loadGLB(CAB.glb, CAB.rot).then(r => { if (v === this.cv) CAB.info?.(r); }).catch(e => CAB.info?.(null, e)); return; }
    const c = CAB.act; if (!c || !c.sale) return; this.useVC = false; if (this.ct !== c.tex || this.cc !== c.pelo.color) { this.upTex(this.TF, c.textura()); this.ct = c.tex; this.cc = c.pelo.color; } this.hasF = true; this.hasS = false; this.setMesh(c.sale.mesh); this.vida = c.vida; this.vv = c.vida.ver; this.generic = !!c.inventada; }
  vive(P) { this.toma(); const v = this.vida, m = this.m; if (!v || !m.gnm) return; v.tick({ vida: P.hdVida, gesto: P.hdGesto, asiente: P.hdAsiente, aire: P.hdAire, lv: P.lv, giro: this.giro || 0, copia: CAB.copia }); if (this.vv === v.ver) return; this.vv = v.ver; const gl = this.gl, a = m.npes * 3; [m.pos, m.nrm].forEach((d, k) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.bufs[k]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, m.nk * 3); if (!k) gl.bufferSubData(gl.ARRAY_BUFFER, a * 4, d, a, d.length - a); }); }
  tex() { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([200, 170, 150, 255]));
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
  upTex(t, cv) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv); const g = cv instanceof ImageData; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, g ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, g ? gl.REPEAT : gl.CLAMP_TO_EDGE); if (g) { gl.generateMipmap(gl.TEXTURE_2D); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); } }
  setMesh(m) {
    const gl = this.gl; this.m = m; this.useVC = !!m.col; if (!this.vao) { this.vao = gl.createVertexArray(); this.bufs = [0, 1, 2, 3, 4].map(() => gl.createBuffer()); this.ib = gl.createBuffer(); this.qvao = gl.createVertexArray(); }
    gl.bindVertexArray(this.vao);
    [[m.pos, 3], [m.nrm, 3], [m.uvF, 2], [m.uvS, 2], [m.g, 3]].forEach(([a, n], k) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.bufs[k]); gl.bufferData(gl.ARRAY_BUFFER, a, k < 2 && m.gnm ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, 0, 0); });
    if (!this.cbuf) this.cbuf = gl.createBuffer();
    if (m.col) { gl.bindBuffer(gl.ARRAY_BUFFER, this.cbuf); gl.bufferData(gl.ARRAY_BUFFER, m.col, gl.STATIC_DRAW); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 0, 0); }
    else { gl.disableVertexAttribArray(5); gl.vertexAttrib4f(5, 1, 1, 1, 1); }
    this.xbuf ||= gl.createBuffer(); if (m.mat) { gl.bindBuffer(gl.ARRAY_BUFFER, this.xbuf); gl.bufferData(gl.ARRAY_BUFFER, m.mat, gl.STATIC_DRAW); gl.enableVertexAttribArray(6); gl.vertexAttribPointer(6, 4, gl.FLOAT, false, 0, 0); } else gl.disableVertexAttribArray(6);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
    this.nIdx = m.idx.length; this.ready = true; this.extra = null;
    if (!m.col && !m.template) { try { const e = buildExtras(m); if (!this.xvao) { this.xvao = gl.createVertexArray(); this.xb = [gl.createBuffer(), gl.createBuffer(), gl.createBuffer()]; }
      gl.bindVertexArray(this.xvao); [[e.pos, 3], [e.nrm, 3]].forEach(([a, n], k) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.xb[k]); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, 0, 0); });
      for (const k of [2, 3, 4, 5]) gl.disableVertexAttribArray(k);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.xb[2]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, e.idx, gl.STATIC_DRAW); gl.bindVertexArray(null); this.extra = e.idx.length; } catch (er) { console.warn(er); } }
  }
  matrices(P, w, h, t, dt, lv) {
    const D = Math.PI / 180, spin = P.hdSpin ?? 25, swing = P.hdSwing ?? 0;
    const edge = lv[3] > 0.5 && this.kick <= 0.5; this.kick = lv[3]; if (edge) this.kickV += (P.hdKick ?? 1) * 26;
    this.kickV *= Math.exp(-dt * 3); this.ang += (spin + this.kickV) * dt; this.giro = (swing > 0 ? swing * D * 2 * Math.cos(this.ang * D * 2) : 1) * (spin + this.kickV) * D;
    let yaw = ((P.hdYaw || 0) + (swing > 0 ? swing * Math.sin(this.ang * D * 2) : this.ang)) * D, tilt = (P.hdTilt ?? 4) * D + 0.04 * Math.sin(t * 0.4) * (P.hdSway ?? 1), roll = (P.hdRoll || 0) * D;
    let sc = (P.hdZoom ?? 1) * (1 + lv[0] * (P.hdBass ?? 1) * 0.02); const pv = this.m.pivot;
    // Long Movie: secuencia de planos con cortes secos (planoDe); sustituye al giro, el zoom y la altura
    const sh = P.hdLM ? this.plano(P, dt) : null;
    if (sh) { yaw = sh.yaw * D; tilt = sh.tilt * D + 0.012 * Math.sin(t * 0.4) * (P.hdSway ?? 1); roll = sh.roll * D; sc = sh.zoom * (1 + lv[0] * (P.hdBass ?? 1) * 0.02); this.lmLuz = [yaw, tilt]; }
    else { this.lmOn = false; this.lmLuz = null; }
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(tilt), sx = Math.sin(tilt), cr = Math.cos(roll), sr = Math.sin(roll);
    // M = escala · Rz · Rx · Ry · T(−pivote)
    const Ry = [cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1], Rx = [1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1], Rz = [cr, sr, 0, 0, -sr, cr, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const mul = (a, b) => { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k]; return r; };
    let M = mul(Rz, mul(Rx, Ry)); M = mul([sc, 0, 0, 0, 0, sc, 0, 0, 0, 0, sc, 0, 0, 0, 0, 1], M); M = mul(M, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -pv[0], -pv[1], -pv[2], 1]);
    if (sh) { // el punto que mira el plano (en la cara) queda en el centro de la imagen
      const m = this.m, yC = m.yChin ?? (m.yBot + (m.yTop - m.yBot) * 0.3), Hh = Math.max(0.3, m.yTop - yC), q = [sh.fx * Hh, yC + sh.fy * Hh, (m.gnm ? -0.4 : pv[2]) + sh.fz * Hh];
      const wx = M[0] * q[0] + M[4] * q[1] + M[8] * q[2] + M[12], wy = M[1] * q[0] + M[5] * q[1] + M[9] * q[2] + M[13];
      M[12] -= wx; M[13] -= wy - 0.05; }
    else M[13] += (P.hdY || 0) * 0.6;
    const fov = (P.hdFov ?? 30) * D, dist = 1.45 / Math.tan(fov / 2) * Math.max(1, 0.62 * (h / w)), eye = [0, 0.05, dist];
    const f = 1 / Math.tan(fov / 2), n = 0.05, fa = 30, asp = w / h;
    const Pm = [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0];
    const V = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -eye[0], -eye[1], -eye[2], 1];
    return { M: new Float32Array(M), VP: new Float32Array(mul(Pm, V)), eye };
  }
  // plano actual de la secuencia: la duración total se reparte entre los planos según su peso; dentro de cada plano la cámara se
  // desliza despacio de «a» a «b» (arranque y frenada suaves) y entre planos hay corte seco
  plano(P, dt) {
    const n = Math.max(1, Math.min(HD_SHOTS.length, Math.round(P.hdLMN ?? 4))), T = Math.max(2, P.hdLMT ?? 14);
    // cada vez que se enciende, se abre o se reinicia el preset (o cambia el número de planos), los planos se barajan
    if (!this.lmOn || !this.lmOrd || this.lmOrd.length !== n) { this.lmOn = true; this.lmT = 0; const o = [...Array(n).keys()];
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } this.lmOrd = o; }
    const S = this.lmOrd.map(k => HD_SHOTS[k]), W = S.reduce((s, x) => s + x.w, 0);
    this.lmT = ((this.lmT || 0) + dt) % T; let u = this.lmT / T * W, i = 0;
    while (i < n - 1 && u >= S[i].w) { u -= S[i].w; i++; }
    const k = Math.min(1, u / S[i].w), e = k * 0.6 + 0.4 * (0.5 - 0.5 * Math.cos(Math.PI * k)), a = S[i].a, b = S[i].b, o = { i, n };
    for (const key of ['yaw', 'tilt', 'roll', 'zoom', 'fx', 'fy', 'fz']) o[key] = a[key] + (b[key] - a[key]) * e;
    this.lmShot = this.lmOrd[i]; return o;
  }
  // cuello y cabeza por separado (la cabeza nueva): los hombros se quedan quietos y la cabeza asiente
  huesos(u) { const gl = this.gl, m = this.m, h = this.vida && this.vida.hueso; gl.vertexAttrib4f(6, 1, 1, 1, 0); if (!m.gnm || !h) { gl.uniform4f(u.jN, 0, 0, 0, 0); return; } gl.uniform4f(u.jN, ...m.jn, 1); gl.uniform4f(u.jH, ...m.jh, 1); gl.uniformMatrix3fv(u.rN, false, h.n); gl.uniformMatrix3fv(u.rH, false, h.h); gl.uniform4f(u.aire, ...h.aire); }
  uniforms(p, P, mt, t) {
    const gl = this.gl, u = p.u, pal = (HD_PALS[P.hdPal] || HD_PALS['Mármol']).map(hexc), D = Math.PI / 180;
    gl.uniformMatrix4fv(u.M, false, mt.M); gl.uniformMatrix4fv(u.VP, false, mt.VP); gl.uniform1f(u.zs, P.hdDepth ?? 1); gl.uniform1f(u.puff, (P.hdPuff || 0) * 0.05);
    if (u.eye) gl.uniform3fv(u.eye, mt.eye);
    this.huesos(u);
    if (p === this.pD) return;
    // la cabeza casi quieta; lo que se mueve es la luz, que pasea despacio y descubre el relieve
    const pl = P.hdLMv ?? 26, lz = this.lmLuz, az = ((P.hdLAz ?? -35) + pl * Math.sin(t * 0.27)) * D + (lz ? lz[0] : 0), el = ((P.hdLEl ?? 25) + pl * 0.4 * Math.sin(t * 0.19 + 1)) * D - (lz ? lz[1] : 0);
    gl.uniform3f(u.L, Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const mode = Math.max(0, HD_MODES.findIndex(m => m[0] === (P.hdMode || 'foto')));
    gl.uniform1f(u.mode, mode); gl.uniform1f(u.photo, P.hdPhoto || 0); gl.uniform1f(u.relight, P.hdRelight ?? 0.5); gl.uniform1f(u.wire, P.hdWire || 0); gl.uniform1f(u.wireN, P.hdWireN ?? 40);
    gl.uniform1f(u.bands, P.hdBands ?? 12); gl.uniform1f(u.sat, P.hdSat ?? 1); gl.uniform1f(u.amb, P.hdAmb ?? 0.25); gl.uniform1f(u.spec, P.hdSpec ?? 0.4); gl.uniform1f(u.rim, P.hdRim ?? 0.5);
    gl.uniform1f(u.light, P.hdLight ?? 1); gl.uniform1f(u.gloss, 8 + (P.hdGloss ?? 0.5) * 80); gl.uniform1f(u.t, t); gl.uniform1f(u.yTop, this.m.yTop); gl.uniform1f(u.yBot, this.m.yBot);
    gl.uniform3fv(u.cA, pal[0]); gl.uniform3fv(u.cB, pal[1]); gl.uniform3fv(u.cC, pal[2]);
    gl.uniform3fv(u.sideGain, this.sideGain); gl.uniform3fv(u.backCol, this.backCol); gl.uniform3fv(u.skin, this.skin);
    gl.uniform1f(u.det3, this.m.gnm ? Math.max(0.001, P.hdDet ?? 1) : 0); gl.uniform1f(u.hasF, this.hasF ? 1 : 0); gl.uniform1f(u.hasS, this.hasS ? 1 : 0); gl.uniform1f(u.useVC, this.useVC ? 1 : 0);
    gl.uniform1f(u.scanN, P.hdScanN ?? 70); gl.uniform1f(u.scanA, P.hdScanA ?? 0.8); gl.uniform1f(u.cyc, P.hdCycle ?? 0.5); gl.uniform1f(u.fans, (P.hdFans ?? 0.25) * (1 + (P.lv ? P.lv[2] : 0) * (P.hdHigh ?? 0)));
    gl.uniform1f(u.fanSz, P.hdFanSz ?? 1); gl.uniform1f(u.holes, P.hdHoles ?? 0.45); gl.uniform1f(u.pits, P.hdPits ?? 0.35); gl.uniform1f(u.grade, P.hdGrade ?? 0.85);
    gl.uniform1f(u.gradeSp, P.hdGradeSp ?? 0.4); gl.uniform1f(u.fringe, P.hdFringe ?? 0.12); gl.uniform1f(u.gAsp, this.m.gAsp || 1.4); gl.uniform1f(u.body, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.TF); gl.uniform1i(u.TF, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.TS); gl.uniform1i(u.TS, 1);
  }
  pass(p, P, mt, t, fb, w, h, flip, clear) {
    const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h);
    gl.clearColor(...clear); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.useProgram(p.p); gl.uniform1f(p.u.flipY, flip); this.uniforms(p, P, mt, t);
    gl.bindVertexArray(this.vao); gl.drawElements(gl.TRIANGLES, this.nIdx, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null);
    if (this.extra && p === this.pC && P.hdMode === 'busto' && (P.hdBust ?? 1) > 0) { gl.uniform1f(p.u.body, 1); gl.bindVertexArray(this.xvao); gl.drawElements(gl.TRIANGLES, this.extra, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null); gl.uniform1f(p.u.body, 0); }
    gl.disable(gl.DEPTH_TEST);
  }
  rt(key, w, h, fmt) { const gl = this.gl, o = this[key]; if (o && o.w === w && o.h === h) return o;
    if (o) { gl.deleteFramebuffer(o.fb); gl.deleteRenderbuffer(o.d); if (o.own) gl.deleteTexture(o.t); }
    const t = fmt === 'video' ? this.R.video : gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (fmt === 'f') gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    if (o && o.ms) { gl.deleteFramebuffer(o.ms.fb); gl.deleteRenderbuffer(o.ms.c); gl.deleteRenderbuffer(o.ms.d); }
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    return (this[key] = { t, fb, d, w, h, own: fmt !== 'video' }); }
  // bordes suaves (el pelo son miles de hebras finas): se dibuja con varias muestras por píxel y se resuelve a la textura de siempre
  suave(V) { const gl = this.gl, n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); if (!this.m.gnm || n < 2) return null; if (V.ms) return V.ms; const c = gl.createRenderbuffer(), d = gl.createRenderbuffer(), fb = gl.createFramebuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, V.w, V.h); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, V.w, V.h); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(c); gl.deleteRenderbuffer(d); return null; } return (V.ms = { fb, c, d }); }
  pinta(V, P, mt, t, flip, clear) { const gl = this.gl, S = this.suave(V); this.pass(this.pC, P, mt, t, S ? S.fb : V.fb, V.w, V.h, flip, clear); if (S) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, V.fb); gl.blitFramebuffer(0, 0, V.w, V.h, 0, 0, V.w, V.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); } }
  // recuadros que saltan sobre puntos visibles de la cabeza
  boxes(n, mt, W, H, t) {
    this.bx ||= []; const out = new Float32Array(32), m = this.m, nv = m.pos.length / 3;
    for (let i = 0; i < n; i++) { let b = this.bx[i];
      if (!b || t > b.until) { for (let k = 0; k < 8; k++) { const v = (Math.random() * nv) | 0, x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2], M = mt.M;
          const nz = M[2] * m.nrm[v * 3] + M[6] * m.nrm[v * 3 + 1] + M[10] * m.nrm[v * 3 + 2]; if (nz < 0.3) continue;
          b = { v, w: 14 + Math.random() * 46, h: 14 + Math.random() * 60, until: t + 0.15 + Math.random() * (Math.random() < 0.3 ? 2.5 : 0.6) }; break; }
        this.bx[i] = b; }
      if (!b) continue; const p = [m.pos[b.v * 3], m.pos[b.v * 3 + 1], m.pos[b.v * 3 + 2], 1], M = mt.M, VP = mt.VP, w = [0, 0, 0, 0], c = [0, 0, 0, 0];
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) w[r] += M[k * 4 + r] * p[k];
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) c[r] += VP[k * 4 + r] * w[k];
      const sx = (c[0] / c[3] * 0.5 + 0.5) * W, sy = (c[1] / c[3] * 0.5 + 0.5) * H, k2 = W / 720;
      out.set([sx - b.w * k2 / 2, sy - b.h * k2 / 2, sx + b.w * k2 / 2, sy + b.h * k2 / 2], i * 4); }
    return out;
  }
  proj(mt, p, W, H) { const M = mt.M, VP = mt.VP, w = [0, 0, 0, 0], c = [0, 0, 0, 0], q = [p[0], p[1], p[2], 1];
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) w[r] += M[k * 4 + r] * q[k];
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) c[r] += VP[k * 4 + r] * w[k];
    return [(c[0] / c[3] * 0.5 + 0.5) * W, (c[1] / c[3] * 0.5 + 0.5) * H]; }
  // la barra de cristal sigue los ojos de la cabeza: se proyectan la frente y la base de la nariz
  glass(P, mt, V, W, H, t, dt, lv, outT) {
    const gl = this.gl, u = this.pG.u, sp = P.hdGlassSp ?? 1, mv = P.hdGlassMv ?? 1, zf = 0.08;
    const top = this.proj(mt, [0, 0.13, zf], W, H), bot = this.proj(mt, [0, -0.21, zf], W, H), L = this.proj(mt, [-0.5, -0.04, -0.15], W, H), Rr = this.proj(mt, [0.5, -0.04, -0.15], W, H);
    const hw = Math.max(20, Math.abs(Rr[0] - L[0])), hcx = (L[0] + Rr[0]) / 2;
    if (lv[3] > 0.5 && !(this.gk0 > 0.5)) this.gk = (P.hdKick ?? 1) * (Math.random() < 0.5 ? -1 : 1); this.gk0 = lv[3]; this.gk = (this.gk || 0) * Math.exp(-dt * 5);
    this.gt = (this.gt || 0) + dt * sp;
    const T = this.gt, base = hw * mv * (0.07 + 0.11 * Math.sin(T * 0.55) + 0.04 * Math.sin(T * 1.3 + 1)) + this.gk * hw * 0.14;
    const gc = Math.sin(T * 0.31 + 0.5), gap = gc > 0.15 ? (gc - 0.15) / 0.85 : 0;
    gl.useProgram(this.pG.p); this.R.bind(0, V.t, u.S); gl.uniform2f(u.res, W, H);
    gl.uniform1f(u.bandY, (top[1] + bot[1]) / 2); gl.uniform1f(u.bandH, Math.abs(top[1] - bot[1]) * (P.hdGlassH ?? 1)); gl.uniform1f(u.tiltK, 0.09 + 0.03 * Math.sin(T * 0.21));
    gl.uniform1f(u.sh1, base); gl.uniform1f(u.sh2, base + hw * 0.24 * mv * gap); gl.uniform1f(u.edgeX, hcx + hw * 0.55 * Math.sin(T * 0.23 + 2)); gl.uniform1f(u.gapW, gap > 0 ? hw * 0.07 * gap + 2 : 0);
    gl.uniform1f(u.amt, Math.min(1, P.hdGlass)); gl.uniform1f(u.px, Math.max(1, H / 1080)); gl.uniform3f(u.edgeC, 0.78, 0.82, 1.0);
    gl.bindVertexArray(this.qv); this.R.quad(this.pG, outT, W, H); gl.bindVertexArray(null);
  }
  // modelo 3D externo (.glb): un escaneo de fotogrametría o lo que devuelve la IA en la nube
  async loadGLB(blob, rotX = 0) {
    const g = await parseGLB(await blob.arrayBuffer());
    let { pos, nrm, uv, col, idx } = g;
    if (rotX % 4) { const k = rotX % 4, rot = (a, b) => { for (let i = 0; i < a.length; i += 3) { const y = a[i + 1], z = a[i + 2]; a[i + 1] = -z; a[i + 2] = y; } };
      for (let r = 0; r < k; r++) { rot(pos); if (nrm) rot(nrm); } }
    // centra y escala a la altura de la cabeza de la app
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i += 3) for (let c = 0; c < 3; c++) { mn[c] = Math.min(mn[c], pos[i + c]); mx[c] = Math.max(mx[c], pos[i + c]); }
    const sc = 2.0 / Math.max(1e-6, Math.max(mx[1] - mn[1], (mx[0] - mn[0]) * 0.8, (mx[2] - mn[2]) * 0.8)), ctr = mn.map((v, c) => (v + mx[c]) / 2);
    for (let i = 0; i < pos.length; i += 3) for (let c = 0; c < 3; c++) pos[i + c] = (pos[i + c] - ctr[c]) * sc;
    const yTop = (mx[1] - ctr[1]) * sc, yBot = (mn[1] - ctr[1]) * sc, nv = pos.length / 3;
    if (!nrm) nrm = computeNormals(pos, idx);
    const gA = new Float32Array(nv * 3); for (let k = 0; k < nv; k++) gA.set([Math.atan2(pos[k * 3], pos[k * 3 + 2]) / 6.2832 + 0.5, (yTop - pos[k * 3 + 1]) / (yTop - yBot), 1], k * 3);
    const m = { pos, nrm, uvF: uv || new Float32Array(nv * 2), uvS: new Float32Array(nv * 2), g: gA, col, idx, yTop, yBot, pivot: [0, 0, 0], gAsp: Math.PI * Math.max(mx[0] - mn[0], mx[2] - mn[2]) / Math.max(1e-6, mx[1] - mn[1]) * 0.8 };
    if (g.image) { const bm = await createImageBitmap(g.image); const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; c.getContext('2d').drawImage(bm, 0, 0); this.upTex(this.TF, c); this.hasF = true; }
    else this.hasF = false;
    this.hasS = false; this.sideGain = [1, 1, 1]; this.ct = null; this.setMesh(m); this.generic = false;
    return { verts: nv, tris: idx.length / 3, tex: !!g.image, vc: !!col };
  }
  step(P, t) { const dt = Math.min(0.1, Math.max(0, t - (this.lt || t))); this.lt = t; this.vive(P); return dt; }
  // vista propia de la pestaña (con fondo)
  draw(P, W, H, t, outT) {
    // presets de efectos sacados de vídeos (facefx.js): cámara, escenas y acabado propios sobre esta cabeza o la foto fija
    if (P.hdFx === 'coche') { if ((this.ride ||= new Ride(this.gl, this.R, this)).draw(P, W, H, t, outT)) return; P = { ...P, hdFx: '' }; }   // sin el vídeo: la cabeza sola
    if (P.hdFx) { const dt = this.step(P, t); (this.fx ||= new FaceFX(this.gl, this.R, this)).draw(P, W, H, t, dt, outT); return; }
    const lv = P.lv || [0, 0, 0, 0], dt = this.step(P, t), mt = this.matrices(P, W, H, t, dt, lv), bg = hexc(P.hdBg || '#000000');
    const V = this.rt('view', W, H, 'b');   // con búfer de profundidad propio
    this.pinta(V, P, mt, t, 1, [...bg, 1]);
    const gl = this.gl;
    if ((P.hdGlass || 0) > 0) { this.glass(P, mt, V, W, H, t, dt, lv, outT); return; }
    const u = this.pK.u; gl.useProgram(this.pK.p); this.R.bind(0, V.t, u.S); gl.uniform2f(u.res, W, H);
    const nb = (P.hdMode === 'scan') ? Math.round(P.hdBoxes ?? 4) : 0; gl.uniform1f(u.nBox, nb);
    if (nb) { gl.uniform4fv(u.box, this.boxes(nb, mt, W, H, t)); gl.uniform3f(u.boxC, 0.75, 0.98, 0.72); }
    gl.bindVertexArray(this.qv); this.R.quad(this.pK, outT, W, H); gl.bindVertexArray(null);
  }
  // como fuente para todos los efectos: pinta en la textura de vídeo (fila 0 = arriba) y deja la distancia exacta
  renderSource(P, t, W, H) {
    const R = this.R, lv = P.lv || [0, 0, 0, 0], dt = this.step(P, t), w = 720, h = Math.max(360, Math.min(1600, Math.round(720 * H / W)));
    if (R._vidOwner !== 'head' && this.src) { this.gl.deleteFramebuffer(this.src.fb); this.gl.deleteRenderbuffer(this.src.d); this.src = null; }
    R._vidOwner = 'head';
    const S = this.rt('src', w, h, 'video'), Dt = this.rt('dep', 224, 224, 'f'), mt = this.matrices(P, w, h, t, dt, lv);
    this.pinta(S, P, mt, t, -1, [0, 0, 0, 1]);
    this.pass(this.pD, P, mt, t, Dt.fb, 224, 224, -1, [mt.eye[2] + 4, 0, 0, 1]);
    R.vw = w; R.vh = h; R.depthOverride = Dt.t;
  }
}
export { buildMesh, faceFromCanon };
