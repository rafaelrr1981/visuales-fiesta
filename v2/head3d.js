// CARA 3D · el dibujo de la cabeza. La cabeza es la de Doble (cabeza-viva.js: la tuya en directo o un personaje); aquí se pinta girando con sus acabados
// (foto, liso, degradado, iridiscente, bandas, escaneo, busto) y puede hacer de fuente para todos los efectos: va a la textura de vídeo y deja su profundidad exacta.
// También están aquí los detectores de MediaPipe (468 puntos y silueta) que usan Mundos y la foto con relieve de Vector 3D (photoRelief).
import { hija } from './mandos.js';
import { contornoOn } from './contorno.js';
import { Ride } from './coche.js';
import { compile, FULLSCREEN_VS } from './depth.js';
import { CANON_T } from './facemodel.js';
import { FaceFX } from './facefx.js';
import { CAB, CAB_VS, tezGL, LUZ_GL } from './cabeza-viva.js';

const VS = `#version 300 es
precision highp float;
${CAB_VS}uniform mat4 M, VP; uniform float flipY, zs, puff;
out vec3 vW; out vec3 vN; out vec3 vM;
void main(){ vec3 p, n; cabeza(zs, puff, p, n, vM); vec4 w = M * vec4(p, 1.0); vW = w.xyz; vN = normalize(mat3(M) * n); gl_Position = VP * w; gl_Position.y *= flipY; }`;
// k = la cara puesta (caras.js; 0 = la tuya): cada una lleva su pintura, así que se compila la que hace falta
const FS = k => `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in vec3 vM;
uniform float det3, mode, photo, relight, wire, wireN, bands, sat, amb, spec, rim, light, t, gloss, yTop, yBot, hS;
uniform float scanN, scanA, cyc, fans, fanSz, holes, pits, grade, gradeSp, fringe, gAsp;
uniform vec3 L, eye, cA, cB, cC;
out vec4 o;
${tezGL(k)}${k ? `vec3 entorno(vec3 r){ vec3 R1 = normalize(vec3(-L.x * 1.2 + .15, .35, -.75)); float a = dot(r, L), b = dot(r, R1); return mix(vec3(.012, .013, .017), vec3(.10, .105, .12), smoothstep(-.2, .9, r.y)) + light * (smoothstep(.72, .90, a) * 1.5 + smoothstep(.2, .95, a) * .22) + rim * vec3(.75, .85, 1.) * (smoothstep(.66, .86, b) * 1.6 + smoothstep(0., .9, b) * .2) + .45 * smoothstep(.72, .97, sin(r.x * 7. + r.y * 2.)) * smoothstep(.15, .5, r.y) * light; }
${LUZ_GL}` : `vec3 relieve(vec3 n, vec3 p, float h){ vec3 dx = dFdx(p), dy = dFdy(p), r1 = cross(dy, n), r2 = cross(n, dx); float d = dot(dx, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); float l = length(g), m = abs(d) * 1.4; if (l > m) g *= m / max(l, 1e-9); return normalize(abs(d) * n - g); }`}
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
  vec3 n = normalize(vN), v = normalize(eye - vW); if (!gl_FrontFacing) n = -n; Mate m_ = tez(); vec2 rej = rejilla();
  float pa = vE.y * 255.0, pielM = step(pa, 1.5), ojoM = step(1.5, pa) * step(pa, 5.5), so = vE.x, pelo = pa < 1.5 ? smoothstep(0.35, 0.65, vE.z) : 0.0;
  // relieve: el grano de la foto si es tu piel; el esculpido en la pintura si es un personaje
  if (grano() > 0.5) { vec2 h = granoD(); vec3 sx = dFdx(vW), sy = dFdy(vW), r1 = cross(sy, n), r2 = cross(n, sx); float q = dot(sx, r1); n = normalize(abs(q) * n - sign(q) * (h.x * r1 + h.y * r2) * 0.055 * det3); } else n = relieve(n, vW, m_.h * hS * min(det3, 1.5));
  float dif = max(dot(n, L), 0.0), fres = pow(1.0 - max(dot(n, v), 0.0), 3.0), sp = pow(max(dot(reflect(-L, n), v), 0.0), gloss);
  float lit = amb * so * 1.25 + (1.0 - amb) * light * dif * smoothstep(0.0, 0.55, so);
  // el color de la cara, como se ve en una foto (ph)
  vec3 al = max(m_.c, 0.0); { float l = dot(al, vec3(0.299, 0.587, 0.114)); al = max(mix(vec3(l), al, sat), 0.0); } vec3 ph = sqrt(al + min(m_.em, vec3(1.5)) * 0.8), photoLit;
  { vec3 R1 = normalize(vec3(-L.x * 1.2 + 0.15, 0.35, -0.75)); float nl = dot(n, L), nv = max(dot(n, v), 0.0), osc = mix(0.55, 1.0, so), sh = smoothstep(0.02, 0.5, so); vec3 r_;
${k ? `    m_.c = al; m_.ru = clamp(m_.ru, 0.05, 1.0); r_ = mix(al * 1.25 * osc + m_.em, ilumina(m_, n, v, L, R1, vec3(1.06, 1.0, 0.94) * light * 1.35, vec3(0.75, 0.85, 1.0) * rim * 1.5, sh, so) + al * amb * 0.9 * so, max(relight, 0.7));` : `    // piel de verdad: luz principal, relleno frío y contraluz; la piel deja pasar algo de luz roja en el borde de la sombra
    vec3 dl = pielM > 0.5 ? smoothstep(vec3(-0.34, -0.12, -0.06), vec3(1.0, 1.02, 1.04), vec3(nl)) : vec3(max(nl * 0.8 + 0.2, 0.0)); float nh = max(dot(n, normalize(L + v)), 0.0);
    vec3 lz = light * 1.65 * dl * sh * vec3(1.06, 1.0, 0.94) + (amb * 2.2 + 0.05) * so * mix(vec3(0.62, 0.72, 0.95), vec3(1.0), 0.5 + 0.5 * n.y); r_ = al * mix(vec3(1.25 * osc), lz, relight);
    float es = pielM > 0.5 ? (pow(nh, 18.0) * 0.10 + pow(nh, 70.0) * 0.13) * (1.0 - 0.6 * pelo) : 0.0; r_ += vec3(1.0, 0.97, 0.92) * es * spec * 2.5 * light * sh; r_ += pow(1.0 - nv, 3.0) * max(dot(n, R1), 0.0) * 1.6 * rim * vec3(0.75, 0.85, 1.0) * so;
    if (ojoM > 0.5) { if (hayP > 0.5) r_ = al * 1.15; else { r_ *= mix(0.55, 1.0, smoothstep(0.1, 0.6, so)); vec3 rf = reflect(-v, n); r_ += (smoothstep(0.93, 0.965, dot(rf, normalize(L + vec3(0.0, 0.15, 0.25)))) * 0.9 + smoothstep(0.86, 0.95, dot(rf, normalize(vec3(-L.x, 0.5, 0.7)))) * 0.12) * (0.4 + 0.6 * light); } }`}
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
    float det = mix(1.0, clamp(0.35 + lum * 1.25, 0.3, 1.3), 0.75);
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
    vec3 base = ph;
    float lb = dot(base, vec3(0.299, 0.587, 0.114)) * (0.35 + 0.75 * lit);
    lb = clamp((lb - 0.12) * 1.5, 0.0, 1.0);
    float sh = 0.5 + 0.5 * sin(t * gradeSp);
    vec3 dk = mix(cB, vec3(0.22, 0.05, 0.16), 0.45 * sh), md = mix(cA, cA * vec3(1.08, 0.82, 0.9), 0.35 * (1.0 - sh));
    vec3 gr = mix(dk, md, smoothstep(0.0, 0.6, lb)); gr = mix(gr, cC * 0.9, smoothstep(0.62, 1.0, lb) * 0.6);
    c = mix(base * mix(1.0, 0.45 + 0.65 * lit, relight), gr, grade) + spec * sp * 0.15;
    vec2 p = vec2(rej.x * gAsp, rej.y) * scanN;
    float fw = length(fwidth(p)) * 0.7 + 1e-5;
    float dm = triMesh(p), ln = (1.0 - smoothstep(0.55, 1.5, dm / fw)) * smoothstep(2.5, 7.0, 0.7 / fw);   // si los triángulos quedan muy pequeños en pantalla, la malla se aclara
    float cy = mix(1.0, 0.25 + 0.75 * (0.5 + 0.5 * sin(t * 0.9)), cyc);
    // borde inferior: solo quedan triángulos grandes
    float fr = smoothstep(1.0 - fringe, 1.0 - fringe * 0.4, rej.y);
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
  if (mode > 0.5 && mode < 4.5) c *= mix(0.35, 1.0, smoothstep(0.0, 0.8, so));
  if (mode > 0.5 && mode < 4.5) c = mix(c, photoLit, photo);
  // malla de alambre sobre la rejilla del modelo
  vec2 g = rej * vec2(wireN * 2.0, wireN); vec2 fw = fwidth(g); vec2 d = abs(fract(g + 0.5) - 0.5) / max(fw, 1e-4);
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
in vec3 vW;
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
const withTimeout = (p, ms, msg) => { let t; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(msg)), ms); })]).finally(() => clearTimeout(t)); };
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('no se pudo cargar ' + src)); document.head.appendChild(s); }); }
function detector(kind) {
  // si algo falla (sin memoria, sin red) la promesa se descarta para poder reintentar; un envío que no responde ya no
  // deja la app colgada para siempre
  if (kind === 'fm') return fmP ||= (async () => {
    if (!window.FaceMesh) await loadScript('third_party/mediapipe-fm/face_mesh.js');
    const fm = new window.FaceMesh({ locateFile: f => 'third_party/mediapipe-fm/' + f }); fmI = fm;
    fm.setOptions({ maxNumFaces: 1, refineLandmarks: true, minDetectionConfidence: 0.35, minTrackingConfidence: 0.35, selfieMode: false });
    let cb = null; fm.onResults(r => cb && cb(r)); if (fm.initialize) await fm.initialize();
    return img => withTimeout(new Promise((res, rej) => { cb = r => res(r.multiFaceLandmarks && r.multiFaceLandmarks[0]); try { fm.reset && fm.reset(); } catch {} Promise.resolve(fm.send({ image: img })).catch(rej); }), 25000, 'El detector de caras no responde'); })().catch(e => { fmP = null; throw e; });   // reset: cada foto es independiente (sin él, Face Mesh «seguía» la cara de la imagen anterior y fallaba)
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
async function releaseDetectors() { for (const i of [fmI, ssI]) { try { if (i && i.close) await withTimeout(Promise.resolve(i.close()), 4000, ''); } catch {} } fmI = ssI = null; fmP = ssP = null; }
function scaleCanvas(src, max) { const k = Math.min(1, max / Math.max(src.width, src.height)); if (k === 1) return src; const c = document.createElement('canvas');
  c.width = Math.round(src.width * k); c.height = Math.round(src.height * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c; }
async function toCanvas(blob, max = 1024) {
  const bm = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  const k = Math.min(1, max / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
  c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); return c;
}
async function maskOf(cv) {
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
    const full = await toCanvas(blob, 2048), small = scaleCanvas(full, 1024);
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
// sin melena, la figura (cabeza, cuello y hombros) queda baja y pequeña en los planos abiertos: se sube y se acerca un poco, con los hombros cortados por el borde. En los primeros planos, nada
export const sube = z => 0.17 * Math.max(0, Math.min(1, (1.9 - z) / 0.7));
export class Head3D {
  constructor(gl, R) { this.gl = gl; this.R = R; this.pC = null; this.pD = compile(gl, VS, FS_DEPTH); this.pK = compile(gl, FULLSCREEN_VS, FS_COPY); this.pG = compile(gl, FULLSCREEN_VS, FS_GLASS); this.qv = gl.createVertexArray(); this.ang = 0; this.lt = 0; this.kick = 0; this.kickV = 0; }
  // lo que se devuelve al motor si su memoria se soltó y vuelve a hacer falta (render.js, nace)
  recuerda() { return { ang: this.ang }; }
  get m() { return CAB.m; } get ready() { return CAB.listo; }
  // la cabeza (cabeza-viva.js), al día. Falso mientras aún no ha cargado
  vive(P) { const ok = CAB.paso(this.R, { src: P.srcEl, espejo: P.espejo ?? P.mirror, lv: P.lv, vida: { vida: P.hdVida ?? 1, canta: (P.hdGesto ?? 0.6) / 0.6, asiente: P.hdAsiente ?? 1 } }); if (!ok) return false; const k = CAB.puesta; if (this.ck !== k || !this.pC) { const v = this.pC; this.pC = compile(this.gl, VS, FS(k)); this.ck = k; if (v) this.gl.deleteProgram(v.p); } return true; }
  matrices(P, w, h, t, dt, lv) {
    const D = Math.PI / 180, spin = P.hdSpin ?? 25, swing = P.hdSwing ?? 0;
    const edge = lv[3] > 0.5 && this.kick <= 0.5; this.kick = lv[3]; if (edge) this.kickV += (P.hdKick ?? 1) * 26;
    this.kickV *= Math.exp(-dt * 3); this.ang += (spin + this.kickV) * dt; this.giro = (swing > 0 ? swing * D * 2 * Math.cos(this.ang * D * 2) : 1) * (spin + this.kickV) * D;
    let yaw = ((P.hdYaw || 0) + (swing > 0 ? swing * Math.sin(this.ang * D * 2) : this.ang)) * D, tilt = (P.hdTilt ?? 4) * D + 0.04 * Math.sin(t * 0.4) * (P.hdSway ?? 1), roll = (P.hdRoll || 0) * D;
    let sc = (P.hdZoom ?? 1) * (1 + lv[0] * (P.hdBass ?? 1) * 0.02); const pv = this.m.pivot;
    // Long Movie: secuencia de planos con cortes secos (planoDe); sustituye al giro, el zoom y la altura
    const sh = P.hdLM ? this.plano(P, dt) : null;
    if (sh) { yaw = sh.yaw * D; tilt = sh.tilt * D + 0.012 * Math.sin(t * 0.4) * (P.hdSway ?? 1); roll = sh.roll * D; sc = sh.zoom * (1 + lv[0] * (P.hdBass ?? 1) * 0.02); this.lmLuz = [yaw, tilt]; }
    else { this.lmOn = false; this.lmLuz = null; sc *= 1 + sube(P.hdZoom ?? 1) * 0.95; }
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(tilt), sx = Math.sin(tilt), cr = Math.cos(roll), sr = Math.sin(roll);
    // M = escala · Rz · Rx · Ry · T(−pivote)
    const Ry = [cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1], Rx = [1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1], Rz = [cr, sr, 0, 0, -sr, cr, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const mul = (a, b) => { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k]; return r; };
    let M = mul(Rz, mul(Rx, Ry)); M = mul([sc, 0, 0, 0, 0, sc, 0, 0, 0, 0, sc, 0, 0, 0, 0, 1], M); M = mul(M, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -pv[0], -pv[1], -pv[2], 1]);
    if (sh) { // el punto que mira el plano (en la cara) queda en el centro de la imagen
      const m = this.m, yC = m.yChin ?? (m.yBot + (m.yTop - m.yBot) * 0.3), Hh = Math.max(0.3, m.yTop - yC), q = [sh.fx * Hh, yC + sh.fy * Hh, -0.4 + sh.fz * Hh];
      const wx = M[0] * q[0] + M[4] * q[1] + M[8] * q[2] + M[12], wy = M[1] * q[0] + M[5] * q[1] + M[9] * q[2] + M[13];
      M[12] -= wx; M[13] -= wy - 0.05; }
    else M[13] += (P.hdY || 0) * 0.6 + sube(P.hdZoom ?? 1) * 0.75;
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
  uniforms(p, P, mt, t) {
    const gl = this.gl, u = p.u, pal = (HD_PALS[P.hdPal] || HD_PALS['Mármol']).map(hexc), D = Math.PI / 180;
    gl.uniformMatrix4fv(u.M, false, mt.M); gl.uniformMatrix4fv(u.VP, false, mt.VP); gl.uniform1f(u.zs, P.hdDepth ?? 1); gl.uniform1f(u.puff, (P.hdPuff || 0) * 0.05);
    if (u.eye) gl.uniform3fv(u.eye, mt.eye);
    CAB.uni(u, t); if (u.hS) gl.uniform1f(u.hS, CAB.en[3] * Math.hypot(mt.M[0], mt.M[1], mt.M[2]));
    if (p === this.pD) return;
    // la cabeza casi quieta; lo que se mueve es la luz, que pasea despacio y descubre el relieve
    const pl = P.hdLMv ?? 26, lz = this.lmLuz, az = ((P.hdLAz ?? -35) + pl * Math.sin(t * 0.27)) * D + (lz ? lz[0] : 0), el = ((P.hdLEl ?? 25) + pl * 0.4 * Math.sin(t * 0.19 + 1)) * D - (lz ? lz[1] : 0);
    gl.uniform3f(u.L, Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const mode = Math.max(0, HD_MODES.findIndex(m => m[0] === (P.hdMode || 'foto')));
    gl.uniform1f(u.mode, mode); gl.uniform1f(u.photo, P.hdPhoto || 0); gl.uniform1f(u.relight, P.hdRelight ?? 0.5); gl.uniform1f(u.wire, P.hdWire || 0); gl.uniform1f(u.wireN, P.hdWireN ?? 40);
    gl.uniform1f(u.bands, P.hdBands ?? 12); gl.uniform1f(u.sat, P.hdSat ?? 1); gl.uniform1f(u.amb, P.hdAmb ?? 0.25); gl.uniform1f(u.spec, P.hdSpec ?? 0.4); gl.uniform1f(u.rim, P.hdRim ?? 0.5);
    gl.uniform1f(u.light, P.hdLight ?? 1); gl.uniform1f(u.gloss, 8 + (P.hdGloss ?? 0.5) * 80); gl.uniform1f(u.t, t); gl.uniform1f(u.yTop, this.m.yTop); gl.uniform1f(u.yBot, this.m.yBot);
    gl.uniform3fv(u.cA, pal[0]); gl.uniform3fv(u.cB, pal[1]); gl.uniform3fv(u.cC, pal[2]);
    gl.uniform1f(u.det3, P.hdDet ?? 1);
    gl.uniform1f(u.scanN, P.hdScanN ?? 70); gl.uniform1f(u.scanA, P.hdScanA ?? 0.8); gl.uniform1f(u.cyc, P.hdCycle ?? 0.5); gl.uniform1f(u.fans, (P.hdFans ?? 0.25) * (1 + (P.lv ? P.lv[2] : 0) * (P.hdHigh ?? 0)));
    gl.uniform1f(u.fanSz, P.hdFanSz ?? 1); gl.uniform1f(u.holes, P.hdHoles ?? 0.45); gl.uniform1f(u.pits, P.hdPits ?? 0.35); gl.uniform1f(u.grade, P.hdGrade ?? 0.85);
    gl.uniform1f(u.gradeSp, P.hdGradeSp ?? 0.4); gl.uniform1f(u.fringe, P.hdFringe ?? 0.12); gl.uniform1f(u.gAsp, this.m.gAsp);
  }
  pass(p, P, mt, t, fb, w, h, flip, clear) {
    const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h);
    gl.clearColor(...clear); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.useProgram(p.p); gl.uniform1f(p.u.flipY, flip); this.uniforms(p, P, mt, t);
    if (flip < 0) CAB.esp = -CAB.esp; CAB.pinta(); if (flip < 0) CAB.esp = -CAB.esp;   // boca abajo, los triángulos se ven del revés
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
  // medido el 25-dic-2026: con cuatro muestras es el 75 % de lo que cuesta la cabeza; si el aparato va justo, dos y luego ninguna
  // bordes suaves: se dibuja con varias muestras por píxel y se resuelve a la textura de siempre
  suave(V) { const gl = this.gl, q = self.__justo || 0, n = q > 1 ? 0 : Math.min(q ? 2 : 4, this.maxMs ??= gl.getParameter(gl.MAX_SAMPLES)); if (n < 2) return null; if (V.ms?.n === n) return V.ms; if (V.ms) { gl.deleteFramebuffer(V.ms.fb); gl.deleteRenderbuffer(V.ms.c); gl.deleteRenderbuffer(V.ms.d); V.ms = null; } const c = gl.createRenderbuffer(), d = gl.createRenderbuffer(), fb = gl.createFramebuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, V.w, V.h); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, V.w, V.h); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(c); gl.deleteRenderbuffer(d); return null; } return (V.ms = { fb, c, d, n }); }
  pinta(V, P, mt, t, flip, clear) { const gl = this.gl, S = this.suave(V); this.pass(this.pC, P, mt, t, S ? S.fb : V.fb, V.w, V.h, flip, clear); if (S) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, S.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, V.fb); gl.blitFramebuffer(0, 0, V.w, V.h, 0, 0, V.w, V.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); } }
  // recuadros que saltan sobre puntos visibles de la cabeza
  boxes(n, mt, W, H, t) {
    this.bx ||= []; const out = new Float32Array(32), m = CAB.malla(); if (!m) return out; const nv = m.nb;
    for (let i = 0; i < n; i++) { let b = this.bx[i];
      if (!b || t > b.until) { for (let k = 0; k < 8; k++) { const v = (Math.random() * nv) | 0, M = mt.M;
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
  step(P, t) { const dt = Math.min(0.1, Math.max(0, t - (this.lt || t))); this.lt = t; return dt; }
  // vista propia de la pestaña (con fondo)
  draw(P, W, H, t, outT) {
    // presets de efectos sacados de vídeos (facefx.js): cámara, escenas y acabado propios sobre esta cabeza o la foto fija
    if (!this.vive(P)) { this.mt = null; this.R.aguarda(outT, W, H); return; }
    this.rideOn = false; if (P.hdFx === 'coche') { if ((this.ride ||= new Ride(this.gl, this.R, this)).draw(P, W, H, t, outT)) { this.rideOn = true; this.mt = null; return; } P = hija(P, { hdFx: '' }); }   // sin el vídeo: la cabeza sola
    if (P.hdFx) { const dt = this.step(P, t); (this.fx ||= new FaceFX(this.gl, this.R, this)).draw(P, W, H, t, dt, outT); return; }
    const lv = P.lv || [0, 0, 0, 0], dt = this.step(P, t), mt = this.mt = this.matrices(P, W, H, t, dt, lv), bg = hexc(P.hdBg || '#000000');   // mt: dónde está la cabeza en la imagen (la usa capa-dentro.js)
    const V = this.rt('view', W, H, 'b');   // con búfer de profundidad propio
    this.pinta(V, P, mt, t, 1, [...bg, contornoOn(P) ? 0 : 1]); this.mV = V;
    const gl = this.gl;
    if ((P.hdGlass || 0) > 0) { this.glass(P, mt, V, W, H, t, dt, lv, outT); return; }
    const u = this.pK.u; gl.useProgram(this.pK.p); this.R.bind(0, V.t, u.S); gl.uniform2f(u.res, W, H);
    const nb = (P.hdMode === 'scan') ? Math.round(P.hdBoxes ?? 4) : 0; gl.uniform1f(u.nBox, nb);
    if (nb) { gl.uniform4fv(u.box, this.boxes(nb, mt, W, H, t)); gl.uniform3f(u.boxC, 0.75, 0.98, 0.72); }
    gl.bindVertexArray(this.qv); this.R.quad(this.pK, outT, W, H); gl.bindVertexArray(null);
  }
  // dónde está la cabeza (en el alfa), para deshacer su borde (contorno.js)
  mate(P) { return P.hdFx === 'coche' && this.rideOn ? null : P.hdFx && P.hdFx !== 'coche' ? this.fx?.G?.t[0] : this.mV?.t; }
  // la miniatura de una cara guardada: de frente, un poco girada, con la luz de siempre
  retrato(w = 184, h = 228) { const gl = this.gl; if (!CAB.listo) return null; return this.R.mem.con('head', () => { if (!this.vive({})) return null; const g = CAB.g, V = this.rt('mini', w, h, 'b'), P = { hdYaw: -16, hdSway: 0, hdSpin: 0, hdZoom: 1.5, hdRelight: 0.6, hdTilt: 3 }, a = [this.ang, this.kick, this.kickV]; CAB.g = [0, 0, 0]; this.ang = this.kickV = 0; const mt = this.matrices(P, w, h, 0, 0, [0, 0, 0, 0]); this.pass(this.pC, P, mt, 0, V.fb, w, h, -1, [0.05, 0.06, 0.08, 1]); CAB.g = g; [this.ang, this.kick, this.kickV] = a; const b = new Uint8ClampedArray(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, V.fb); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.bindFramebuffer(gl.FRAMEBUFFER, null); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(b, w, h), 0, 0); return c.toDataURL('image/webp', 0.85); }); }
  // como fuente para todos los efectos: pinta en la textura de vídeo (fila 0 = arriba) y deja la distancia exacta
  renderSource(P, t, W, H) { return this.R.mem.con('head', () => this.comoFuente(P, t, W, H)); }
  comoFuente(P, t, W, H) {
    if (!this.vive(P)) return false; this.R.quitaFoco(); const R = this.R, lv = P.lv || [0, 0, 0, 0], dt = this.step(P, t), w = 720, h = Math.max(360, Math.min(1600, Math.round(720 * H / W)));
    if (R._vidOwner !== 'head' && this.src) { this.gl.deleteFramebuffer(this.src.fb); this.gl.deleteRenderbuffer(this.src.d); this.src = null; }
    R._vidOwner = 'head';
    const S = this.rt('src', w, h, 'video'), Dt = this.rt('dep', 224, 224, 'f'), mt = this.matrices(P, w, h, t, dt, lv);
    this.pinta(S, P, mt, t, -1, [0, 0, 0, 1]);
    this.pass(this.pD, P, mt, t, Dt.fb, 224, 224, -1, [mt.eye[2] + 4, 0, 0, 1]);
    R.vw = w; R.vh = h; R.depthOverride = Dt.t; return true;
  }
}
