// Render de la nube de puntos de profundidad + estelas + presentación.
import { hija } from './mandos.js';
import { Memoria, SUELTOS } from './memoria.js';
import { Lee } from './lee.js';
import { Mosh, moshOn } from './mosh.js';
import { compile, makeTarget, FULLSCREEN_VS } from './depth.js';
import { Sim } from './sim.js';
import { Analog } from './analog.js';
import { Vectors } from './vectors.js';
import { Mesa2 } from './mesa2.js';
import { BodyFX } from './bodyfx.js';
import { Flower } from './flower.js';
import { Strata } from './strata.js';
import { ColorFlow } from './colorflow.js';
import { Spectrum } from './spectrum.js';
import { VideoSynth } from './synth.js';
import { Mosaic } from './mosaic.js';
import { Physics } from './physics.js';
import { FaceScan } from './face.js';
import { Growth } from './grow.js';
import { Head3D } from './head3d.js';
import { LongMovie } from './longmovie.js';
import { Circuit } from './circuit.js';
import { World } from './worlds.js';
import { Diorama } from './diorama.js';
import { PixelFX } from './pfx.js';
import { Anillos } from './anillos.js';
import { Vector3D } from './vec3d.js';
import { Filamentos } from './filamentos.js';
import { RayosX } from './rayosx.js';
import { Doble } from './doble.js';
import { Aura, Esfera } from './motionfx.js';
import { Foto3D } from './foto3d.js';
import { Apariciones } from './apariciones.js';
import { CuerpoFX } from './cuerpofx.js';
import { MultiCamFX } from './multicam.js';
import { Nuevos } from './nuevos.js';
import { Pixel2 } from './pixel2.js';
import { Esculturas } from './esculturas.js';
import { MateriaFX } from './materia.js';
import { Palpito } from './palpito.js';
import { IaFX } from './ia.js';
import { Anemonas } from './anemonas.js';
import { Cordillera } from './cordillera.js';
import { Recinto } from './recinto.js';
import { Cabina } from './cabina.js';
import { Idolo } from './idolo.js';
import { Trazos } from './trazos.js';
import { Techotree } from './techotree.js';
import { Contorno, contornoOn, mate } from './contorno.js';
import { CapaDentro, dentroOn } from './capa-dentro.js';
import { Manos } from './manos.js';
import { Part3 } from './part3.js';
import { Pulso, BARRE_GL, VIAJA } from './luces.js';
import { FS_FX, VS_LINES, FS_LINES, VS_VOX, FS_VOX, FS_SCAN, makeGlyphAtlas } from './fx.js';
// efectos que se dibujan solos, sin cámara ni vídeo: la única lista (aquí, en el bucle de app.js y en el director)
// vistas que nunca miran la distancia aunque necesiten la cámara (las de SOLOS tampoco, mientras no la pidan). Las demás la piden de entrada y, si en 1,5 s no la han mirado, se apaga
const SIN_HONDO = new Set(['rx', 'grow', 'camera', 'ar-scan', 'ar-rain', 'skel', 'phys', 'mosaic', 'circ', 'vec']), OCIO = 1500;
// y estas, solo en alguno de sus modos
const HONDO_SI = { flor: P => Math.round(P.fShape ?? 0) === 4, strata: P => Math.round(P.sSrc || 0) === 1, cflow: P => (P.cfLift || 0) > 0 };
export const SOLOS = new Set(['head', 'world', 'spectro', 'synth', 'p3d', 'dio', 'rings', 'v3d', 'fil', 'techo', 'manos', 'part3', 'aura', 'esfera', 'foto', 'apar', 'mc', 'nuev', 'pix2', 'palp', 'mate', 'escu', 'iag', 'anem', 'trazo', 'cuer', 'cord', 'reci', 'doble', 'idol', 'cabi']);
const FS_POST = `#version 300 es
precision highp float;
uniform sampler2D O; uniform sampler2D V; uniform vec2 res; uniform float t; uniform vec4 fit; uniform float mirror, bgReal;
uniform vec4 cam, cam2, bar; uniform vec2 dir; uniform float contrast, sat, hue, temp, gammaOut, bloom, chroma, vignette, grain, strobe, invert, kaleido, master, black;
out vec4 o;
${BARRE_GL}
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 samp(vec2 uv){
  vec2 d = (uv - 0.5) * chroma * 0.012;
  return vec3(texture(O, uv + d).r, texture(O, uv).g, texture(O, uv - d).b);
}
void main(){
  vec2 uv = gl_FragCoord.xy / res;
  if (cam.w > 1.0) { // cámara con los graves: zoom, desplazamiento, giro y perspectiva (como mover una cámara delante de la imagen)
    vec2 q = uv - 0.5; q.x *= res.x / res.y; float w = 1.0 + q.x * cam2.x + q.y * cam2.y, cs = cos(cam.z), sn = sin(cam.z);
    q = mat2(cs, -sn, sn, cs) * (q / w / cam.w) + cam.xy; q.x *= res.y / res.x; uv = clamp(q + 0.5, 0.001, 0.999); }
  if (kaleido >= 2.0) { // simetría caleidoscópica
    vec2 c = uv - 0.5; c.x *= res.x / res.y; float r = length(c), a = atan(c.y, c.x);
    float seg = 6.2831853 / kaleido; a = mod(a, seg); a = abs(a - seg * 0.5);
    c = r * vec2(cos(a), sin(a)); c.x /= res.x / res.y; uv = clamp(c + 0.5, 0.0, 1.0);
  }
  vec3 c = samp(uv);
  if (bgReal > 0.0) { // imagen real de la cámara por debajo del efecto (mezcla «trama»)
    vec2 q = (uv - fit.xy) / fit.zw; q.y = 1.0 - q.y; if (mirror > 0.5) q.x = 1.0 - q.x;
    vec3 cam = texture(V, clamp(q, 0.0, 1.0)).rgb * bgReal;
    c = 1.0 - (1.0 - c) * (1.0 - cam);
  }
  if (bloom > 0.0) c += (textureLod(O, uv, 2.0).rgb * 0.5 + textureLod(O, uv, 4.0).rgb * 0.8 + textureLod(O, uv, 6.0).rgb) * bloom * 0.45;
  c = barre(c, uv, res, bar);   // luz que barre (luces.js)
  float y = dot(c, vec3(0.299, 0.587, 0.114));
  // tono (rotación en YIQ)
  if (hue != 0.0) { float I = dot(c, vec3(0.596, -0.274, -0.322)), Q = dot(c, vec3(0.211, -0.523, 0.312));
    float ch = cos(hue), sh = sin(hue); float I2 = I * ch - Q * sh, Q2 = I * sh + Q * ch;
    c = vec3(y + 0.956 * I2 + 0.621 * Q2, y - 0.272 * I2 - 0.647 * Q2, y - 1.106 * I2 + 1.703 * Q2); }
  c = mix(vec3(y), c, sat);
  c = (c - 0.5) * contrast + 0.5;
  c *= vec3(1.0 + temp * 0.25, 1.0, 1.0 - temp * 0.25);
  c = pow(max(c, 0.0), vec3(1.0 / gammaOut));
  if (dir.x != 1.0) { c = max(c, 0.0); c = dir.x < 1.0 ? c * dir.x : c * dir.x / (1.0 + c * (dir.x - 1.0)); }   // luz del director: al subir no quema los blancos
  c = max(c - black, 0.0) / max(1.0 - black, 0.05);   // cantidad de negro: sube el punto negro
  if (dir.y > 0.0) { vec2 d = gl_FragCoord.xy / res - 0.5; float r = length(d * vec2(1.0, sqrt(res.y / res.x))); c *= 1.0 - dir.y * smoothstep(0.16, 0.62, r); }   // túnel de la subida
  vec2 v = (gl_FragCoord.xy / res - 0.5); c *= 1.0 - vignette * smoothstep(0.25, 0.85, length(v * vec2(1.0, res.y / res.x) * 1.6));
  c += (h2(gl_FragCoord.xy + fract(t) * 100.0) - 0.5) * grain * 0.25;
  c = mix(c, vec3(1.0), clamp(strobe, 0.0, 1.0));
  c = mix(c, 1.0 - c, invert);
  // lo que pasa de 1 tira a blanco poco a poco conservando el tono, en vez de quemar cada canal por su cuenta
  { float m = max(c.r, max(c.g, c.b)); if (m > 1.0) c = mix(c / m, vec3(1.0), clamp((m - 1.0) * 0.45, 0.0, 0.85)); }
  o = vec4(clamp(c, 0.0, 1.0) * master, 1.0);
}`;
const FS_FUNDE = `#version 300 es
precision highp float;
uniform sampler2D O; uniform vec2 res; uniform float p, modo; out vec4 o;
float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  // modo 1 (estallido): lo viejo se abre hacia fuera y se va; modo 0: primero se apaga lo oscuro y lo último en irse es la luz
  vec2 uv = gl_FragCoord.xy / res - 0.5; uv /= 1.0 + (modo > 0.5 ? 0.45 * p : 0.06 * p); vec3 c = texture(O, uv + 0.5).rgb; float l = max(c.r, max(c.g, c.b)), a;
  if (modo > 0.5) a = (1.0 - p) * (1.0 - p); else { float k = 0.15 + 0.75 * sqrt(l) + 0.1 * h(floor(gl_FragCoord.xy)); a = 1.0 - smoothstep(k - 0.25, k + 0.05, p * 1.25); }
  o = vec4(c * a, a);
}`;
const FS_BLEND = `#version 300 es
precision highp float;
uniform sampler2D B; uniform sampler2D T; uniform sampler2D M; uniform vec2 res; uniform vec4 fit; uniform float flipY, opacity, first, hasM, mfol, hasC; uniform sampler2D C; uniform int mode;
uniform vec4 xf; uniform float asp;   // capa movida con los dedos: desplazamiento (x, y), giro y tamaño
out vec4 o;
float ov(float b, float s){ return b < 0.5 ? 2.0 * b * s : 1.0 - 2.0 * (1.0 - b) * (1.0 - s); }
float sl(float b, float s){ return s < 0.5 ? b - (1.0 - 2.0 * s) * b * (1.0 - b) : b + (2.0 * s - 1.0) * ((b < 0.25 ? ((16.0 * b - 12.0) * b + 4.0) * b : sqrt(b)) - b); }
vec3 blend(vec3 b, vec3 s){
  if (mode == 1) return min(b, s);                                   // oscurecer
  if (mode == 2) return b * s;                                       // multiplicar
  if (mode == 3) return 1.0 - min(vec3(1.0), (1.0 - b) / max(s, 1e-3)); // subexposición de color
  if (mode == 4) return max(b, s);                                   // aclarar
  if (mode == 5) return 1.0 - (1.0 - b) * (1.0 - s);                 // trama
  if (mode == 6) return min(vec3(1.0), b / max(1.0 - s, 1e-3));      // sobreexposición de color
  if (mode == 7) return min(vec3(1.0), b + s);                       // sobreexposición lineal (añadir)
  if (mode == 8) return vec3(ov(b.r, s.r), ov(b.g, s.g), ov(b.b, s.b)); // superponer
  if (mode == 9) return vec3(sl(b.r, s.r), sl(b.g, s.g), sl(b.b, s.b)); // luz suave
  if (mode == 10) return vec3(ov(s.r, b.r), ov(s.g, b.g), ov(s.b, b.b)); // luz fuerte
  if (mode == 11) return abs(b - s);                                 // diferencia
  if (mode == 12) return b + s - 2.0 * b * s;                        // exclusión
  if (mode == 13) return max(vec3(0.0), b - s);                      // restar
  return s;                                                          // normal
}
void main(){
  vec2 uv = gl_FragCoord.xy / res;
  vec3 b = first > 0.5 ? vec3(0.0) : texture(B, uv).rgb;
  vec2 p = uv - 0.5 - xf.xy; p.x *= asp; float cr = cos(-xf.z), sr = sin(-xf.z); p = vec2(cr * p.x - sr * p.y, sr * p.x + cr * p.y) / max(xf.w, 1e-3); p.x /= asp;
  vec2 q = (p + 0.5 - fit.xy) / fit.zw; if (flipY > 0.5) q.y = 1.0 - q.y;
  float inside = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
  vec3 s = texture(T, clamp(q, 0.0, 1.0)).rgb;
  vec2 mu = mfol > 0.5 ? p + 0.5 : uv;   // máscara fija en la pantalla o que se mueve con la capa (la de personas, siempre con la capa)
  float mk = hasM > 0.5 ? texture(M, vec2(mu.x, 1.0 - mu.y)).r : 1.0;   // máscara de la capa
  // un color por persona: el brillo es del efecto y el color, de quien esté más cerca (quien.js); lo muy brillante tira a blanco
  if (hasC > 0.003) { vec3 k = texture(C, vec2(mu.x, 1.0 - mu.y)).rgb; float km = max(k.r, max(k.g, k.b)), y = max(s.r, max(s.g, s.b)); if (km > 0.02) { k /= km; s = mix(s, y * mix(k, vec3(1.0), smoothstep(0.82, 1.0, y) * 0.35), hasC); } }
  if (mode == 14) { float m = max(s.r, max(s.g, s.b)), a = smoothstep(0.0, 0.2, m); o = vec4(mix(b, s + b * (1.0 - a), opacity * inside * mk), 1.0); return; }   // sin fondo: el negro es transparente y lo demás tapa
  o = vec4(mix(b, blend(b, s), opacity * inside * mk), 1.0);
}`;
const FX_MODES = { sculpt: 3, kinect: 4, dash: 5, liquid: 6, dots: 7, code: 8 };

const HEAD = `#version 300 es
precision highp float; precision highp int;`;

// 224×224: profundidad en metros -> proximidad 0..1 normalizada + suavizado temporal
const FS_PROX = HEAD + `
uniform sampler2D D; uniform sampler2D P; uniform vec2 range; uniform float keep; uniform float gamma; uniform vec4 crop; uniform float bandOn;
out vec4 o;
void main(){ ivec2 f = ivec2(gl_FragCoord.xy);
  vec2 uv = gl_FragCoord.xy / 224.0; uv = (uv - crop.xy) / crop.zw;
  float d = texture(D, uv).r;
  float p = clamp((range.y - d) / max(range.y - range.x, 1e-3), 0.0, 1.0);
  p = pow(p, gamma);
  if (bandOn > 0.5 && (d < range.x || d > range.y)) p = 0.0;   // franja de enfoque: lo de fuera desaparece
  float prev = texelFetch(P, f, 0).r;
  o = vec4(mix(p, prev, keep), 0.0, 0.0, 1.0); }`;

// FRANJA DE ENFOQUE: con el enfoque manual de la cámara a una distancia d, solo queda lo que está entre d·0,8 y d·1,2
// (metros de la red de profundidad); lo demás se apaga en la imagen de la cámara, así ningún efecto lo usa.
const FS_BAND = HEAD + `
uniform sampler2D V, D; uniform vec2 size, band; uniform vec4 crop; uniform float mirror;
out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / size; vec3 c = texture(V, uv).rgb;
  vec2 du = uv; if (mirror > 0.5) du.x = 1.0 - du.x; du = (du - crop.xy) / crop.zw;
  float d = texture(D, du).r, e = band.x * 0.04;
  float k = smoothstep(band.x - e, band.x + e, d) * (1.0 - smoothstep(band.y - e, band.y + e, d));
  o = vec4(c * k, 1.0); }`;

// miniatura 32×32 de la profundidad para calcular el rango (lectura barata en CPU)
const FS_SMALL = HEAD + `
uniform sampler2D D; out vec4 o;
void main(){ ivec2 f = ivec2(gl_FragCoord.xy); o = texelFetch(D, f*7 + 3, 0); }`;

// sobremuestreo bilateral conjunto: la imagen a resolución completa guía los bordes
const FS_UPS = HEAD + `
uniform sampler2D P; uniform sampler2D C; uniform sampler2D V; uniform vec2 gridSize; uniform float sharp; uniform float mirror;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / gridSize;
  vec2 vuv = uv; if (mirror > 0.5) vuv.x = 1.0 - vuv.x;
  vec3 g = texture(V, vuv).rgb;
  vec2 lp = uv * 224.0 - 0.5; ivec2 b = ivec2(floor(lp)); vec2 fr = lp - vec2(b);
  float acc = 0.0, wsum = 0.0;
  for (int j = -1; j <= 2; j++) for (int i = -1; i <= 2; i++) {
    ivec2 q = clamp(b + ivec2(i, j), ivec2(0), ivec2(223));
    vec2 dd = vec2(float(i), float(j)) - fr;
    float ws = exp(-dot(dd, dd) * 0.9);
    vec3 c = texelFetch(C, q, 0).rgb; vec3 dc = c - g;
    float wc = exp(-dot(dc, dc) * sharp);
    float w = ws * wc + 1e-5;
    acc += texelFetch(P, q, 0).r * w; wsum += w;
  }
  o = vec4(acc / wsum, 0.0, 0.0, 1.0); }`;

// remuestrea la salida del modelo de detalle a 224×224 (con signo: mayor = más lejos)
const FS_RES = HEAD + `
uniform sampler2D S; uniform float sgn; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / 224.0; o = vec4(sgn * texture(S, uv).r, 0.0, 0.0, 1.0); }`;

const VS_POINTS = HEAD + `
uniform sampler2D G; uniform sampler2D V; uniform ivec2 grid; uniform mat4 mvp;
uniform float sep, psize, cut, edge, expl, time, aspect, realMix, detail, sparkle, bright, fog, viewH, mirror, swirl, wave, waveFreq, jitter, luz, lph;
uniform vec3 pal[4];
out vec3 vCol; out float vA;
${VIAJA}
float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
vec3 h3(float n){ return vec3(h1(n), h1(n + 17.31), h1(n + 41.7)); }
vec3 palette(float t){ t = clamp(t, 0.0, 1.0) * 3.0;
  return t < 1.0 ? mix(pal[0], pal[1], t) : t < 2.0 ? mix(pal[1], pal[2], t - 1.0) : mix(pal[2], pal[3], t - 2.0); }
void main(){
  int id = gl_VertexID; int gx = id % grid.x; int gy = id / grid.x;
  vec2 uv = (vec2(gx, gy) + 0.5) / vec2(grid);
  float p = texelFetch(G, ivec2(gx, gy), 0).r;
  float px = texelFetch(G, ivec2(min(gx + 1, grid.x - 1), gy), 0).r;
  float py = texelFetch(G, ivec2(gx, min(gy + 1, grid.y - 1)), 0).r;
  float grad = max(abs(p - px), abs(p - py)) * float(grid.y) / 160.0;
  vec2 vuv = uv; if (mirror > 0.5) vuv.x = 1.0 - vuv.x;
  vec3 c = texture(V, vuv).rgb;
  if (p < cut || grad > edge) { gl_Position = vec4(9.0, 9.0, 9.0, 1.0); gl_PointSize = 0.0; vCol = vec3(0); vA = 0.0; return; }
  vec3 pos = vec3((uv.x - 0.5) * aspect, 0.5 - uv.y, (p - 0.5) * sep);
  float r = h1(float(id) * 0.618);
  if (expl > 0.0) { vec3 dir = normalize(h3(float(id)) - 0.5 + vec3(0.0, 0.0, 0.35)); pos += dir * expl * (0.15 + 0.85 * r) * (0.4 + p); }
  pos.z += wave * (sin(pos.x * waveFreq * 6.2832 + time * 3.0) * 0.12 + cos(pos.y * waveFreq * 4.0 + time * 2.3) * 0.08);
  if (jitter > 0.0) pos += (h3(float(id) + floor(time * 30.0)) - 0.5) * jitter * 0.06;
  if (swirl != 0.0) { float a = swirl * (1.0 - p) * 2.0; float cs = cos(a), sn = sin(a); pos.xy = mat2(cs, -sn, sn, cs) * pos.xy; }
  gl_Position = mvp * vec4(pos, 1.0);
  // cada punto con su tamaño y su brillo, y luces que corren por las filas de la nube, cada una a su velocidad
  float q3 = h1(float(id) * 2.17 + 5.0), lz = luz <= 0.0 ? 0.0 : luz * viaja(float(gy), gy % 2 == 0 ? uv.x : 1.0 - uv.x, lph, 2.0, 0.012);
  gl_PointSize = clamp(psize * viewH / 900.0 * (1.6 / gl_Position.w) * (0.6 + 0.9 * q3 * q3 * q3 + 0.5 * min(lz, 1.5)), 1.0, 48.0);
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  vec3 pc = palette(p) * mix(1.0, 0.35 + 1.3 * lum, detail);
  vec3 col = mix(pc, c * 1.15, realMix);
  col *= mix(1.0, 0.25 + 0.75 * p, fog);
  if (h1(float(id) * 1.37 + floor(time * 24.0)) > 1.0 - sparkle) col *= 4.0;
  vCol = (col * (0.22 + 1.1 * q3 * q3 * q3) + mix(col, vec3(dot(col, vec3(0.4))), 0.3) * lz * 1.6) * bright; vA = 1.0;
}`;

const FS_POINTS = HEAD + `
in vec3 vCol; in float vA; out vec4 o;
void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; if (r > 1.0) discard;
  o = vec4(vCol * (1.0 - r * r) * vA, 1.0); }`;

const FS_FADE = HEAD + `
uniform sampler2D S; uniform float decay; out vec4 o;
void main(){ vec3 c = texelFetch(S, ivec2(gl_FragCoord.xy), 0).rgb; o = vec4(max(c * decay - 0.004, 0.0), 1.0); }`;

const FS_PRESENT = HEAD + `
uniform sampler2D S; uniform sampler2D G; uniform sampler2D V; uniform vec2 res; uniform float exposure; uniform int mode;
uniform vec4 fit; uniform vec3 pal[4]; uniform float mirror;
out vec4 o;
vec3 palette(float t){ t = clamp(t, 0.0, 1.0) * 3.0;
  return t < 1.0 ? mix(pal[0], pal[1], t) : t < 2.0 ? mix(pal[1], pal[2], t - 1.0) : mix(pal[2], pal[3], t - 2.0); }
void main(){
  vec2 uv = gl_FragCoord.xy / res;
  vec3 c;
  if (mode == 1) { // mapa de profundidad 2D
    vec2 q = (uv - fit.xy) / fit.zw; q.y = 1.0 - q.y;
    if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) { o = vec4(0, 0, 0, 1); return; }
    c = palette(texture(G, q).r);
  } else if (mode == 2) { // cámara sin efecto
    vec2 q = (uv - fit.xy) / fit.zw; q.y = 1.0 - q.y; if (mirror > 0.5) q.x = 1.0 - q.x;
    if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) { o = vec4(0, 0, 0, 1); return; }
    c = texture(V, q).rgb;
  } else {
    c = max(texture(S, uv).rgb, 0.0); float m = max(c.r, max(c.g, c.b)), k = 1.0 - exp(-m * exposure); c = mix(c / max(m, 1e-4) * k, vec3(k), 0.3 * k * k * k);   // la suma de puntos sube de luz sin perder el color
  }
  o = vec4(c, 1.0); }`;

function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

// matrices (columna mayor)
function persp(fov, a, n, f) { const t = 1 / Math.tan(fov / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
function mul(a, b) { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; }
function rotY(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }
function rotX(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
function trans(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; }

const FS_COPYR = `#version 300 es
precision highp float; uniform sampler2D S; uniform vec2 res; out vec4 o;
void main(){ float d = clamp(texture(S, gl_FragCoord.xy / res).r, 0.0, 1.0); o = vec4(d, d, d, 1.0); }`;
// orden de los filtros de una capa: Flujo líquido (lq), Mosh en 3D (mh) e Imagen (img, el posprocesado)
export const FX_ORD = ['lq', 'mh', 'img'];
export function fxOrden(P) { const o = String(P.fxOrd || '').split(',').filter(k => FX_ORD.includes(k)); for (const k of FX_ORD) if (!o.includes(k)) o.push(k); return o; }
const NEUTRAL = { mirror: 0, bgReal: 0, contrast: 1, saturation: 1, hue: 0, temp: 0, gammaOut: 1, mesa: 0, mesa2: 0, black: 0, bloom: 0, chroma: 0, vignette: 0, grain: 0, strobe: 0, lv: null, invert: 0, kaleido: 0, master: 1 };

// Visuales 2 · auras de los juegos: llamas (o electricidad) alrededor de la silueta de cada jugador. M = 4 siluetas en los
// 4 canales; se toman muestras por debajo del punto, desplazadas con ruido, para que el fuego suba; solo cuenta fuera del cuerpo.
const FS_AURA = `#version 300 es
precision highp float;
uniform sampler2D M; uniform vec2 Wh, Of, Sz; uniform float Mir, T, Kp;
uniform vec3 C0, C1, C2, C3; uniform vec4 I, E;
out vec4 o;
float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hs(i), hs(i+vec2(1,0)), f.x), mix(hs(i+vec2(0,1)), hs(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a*vn(p); p = p*2.03 + 11.7; a *= 0.5; } return s; }
vec4 mk(vec2 s){ float x = Mir > 0.5 ? Wh.x - s.x : s.x; vec2 uv = vec2((x - Of.x)/Sz.x, (s.y - Of.y)/Sz.y);
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec4(0); return texture(M, uv); }
void main(){
  vec2 s = vec2(gl_FragCoord.x, Wh.y - gl_FragCoord.y), q = s / Wh.y;
  vec2 n1 = vec2(fbm(q*6.0 + vec2(0.0, T*1.7)), fbm(q*6.0 + vec2(5.2, T*2.1)));
  float R = Wh.y * 0.06;
  vec4 acc = vec4(0); float ws = 0.0;
  for (int i = 1; i <= 7; i++){ float f = float(i)/7.0; vec2 off = vec2((n1.x-0.5)*R*1.1*f, R*f*(0.5 + 0.9*n1.y)); float w = 1.0 - f*0.7; acc += mk(s + off)*w; ws += w; }
  acc /= ws;
  vec4 sd = vec4(0); for (int i = 0; i < 6; i++){ float a = float(i)*1.0472 + T*0.7; sd += mk(s + vec2(cos(a), sin(a))*R*0.32); } sd /= 6.0;
  vec4 core = mk(s);
  vec4 g = clamp(max(acc*1.25, sd) - core*1.15, 0.0, 1.0);
  vec4 rim = clamp(sd - core*0.6, 0.0, 1.0) * clamp(core*2.0, 0.0, 1.0);   // borde de luz por dentro del cuerpo
  float fl = 0.55 + 0.9*fbm(q*vec2(16.0, 5.0) + vec2(0.0, T*3.2));
  float el = smoothstep(0.47, 0.5, fbm(q*28.0 + vec2(T*7.0, -T*5.0))) * smoothstep(0.52, 0.49, fbm(q*28.0 + vec2(T*7.0, -T*5.0)) - 0.02);
  // tipos de aura (E, uno por persona): 0 halo de color, 1 eléctrica, 2 fuego que baña la silueta, 3 líquido que la cubre y gotea
  bool fire = any(lessThan(abs(E - 2.0), vec4(0.5))), wet = any(lessThan(abs(E - 3.0), vec4(0.5)));
  vec4 dn = vec4(0); float rip = 0.0, fla = 0.0;
  if (wet) { float ws2 = 0.0; for (int i = 1; i <= 6; i++){ float f = float(i)/6.0; float w = 1.0 - f*0.8; dn += mk(s - vec2(sin(q.y*30.0 + T*2.0 + float(i))*R*0.06, R*f*1.5))*w; ws2 += w; } dn /= ws2;
    rip = 0.5 + 0.5*sin((q.x*0.8 + q.y)*64.0 - T*5.0 + fbm(q*8.0 + T*0.5)*9.0); }
  if (fire) fla = fbm(q*vec2(9.0, 3.5) + vec2(0.0, T*4.5));
  vec3 col = vec3(0.0); vec3 Cs[4] = vec3[4](C0, C1, C2, C3);
  for (int i = 0; i < 4; i++){
    float Ik = I[i]; if (Ik <= 0.0) continue; float kd = E[i], gi = g[i], ci = core[i], ri = rim[i]; vec3 C = Cs[i];
    if (kd < 1.5) { float a = smoothstep(0.04, 0.75, gi*fl) * Ik, w = clamp(kd, 0.0, 1.0), e = w * gi * 1.6 * (0.35 + 2.2*el) * Ik;
      col += C*(a*(1.0 - w) + e) + vec3(1.0)*pow(a, 3.0)*0.9 + C*ri*Ik*0.8; }
    else if (kd < 2.5) { float tongue = smoothstep(0.3, 0.85, fla + 0.25*fl - 0.2), up = clamp(acc[i]*1.3 - ci*0.35, 0.0, 1.0);
      float t = clamp((up*fl*0.85 + ci*(0.12 + 0.6*tongue)) * min(Ik, 1.0) * 0.95, 0.0, 0.97);
      vec3 fc = t < 0.35 ? mix(vec3(0.0), vec3(0.85, 0.1, 0.02), t/0.35) : t < 0.7 ? mix(vec3(0.85, 0.1, 0.02), vec3(1.0, 0.55, 0.06), (t - 0.35)/0.35) : mix(vec3(1.0, 0.55, 0.06), vec3(1.0, 0.95, 0.7), (t - 0.7)/0.3);
      col += fc + vec3(1.0, 0.75, 0.35)*ri*min(Ik, 1.0)*0.45; }
    else { float wetc = ci*(0.22 + 0.35*rip*rip), drip = clamp(dn[i]*1.3 - ci, 0.0, 1.0)*(0.55 + 0.45*fbm(q*vec2(34.0, 2.5) + vec2(0.0, -T*2.5)));
      col += (C*0.85 + vec3(0.75, 0.92, 1.0)*pow(rip, 12.0)*ci*1.2)*(wetc + drip)*min(Ik, 1.0) + vec3(0.9, 0.97, 1.0)*ri*ri*Ik*0.7 + C*smoothstep(0.05, 0.6, gi)*Ik*0.35; }
  }
  o = vec4(col, 1.0);
}`;

// motores 3D para Partículas 3D (se elige en el panel). Para añadir otro: un módulo con la misma interfaz y una línea aquí.
// Cada motor tiene además su grupo de mandos propios en P3D_PARAMS (presets.js, campo eng = id), que solo se ve con ese motor
export const P3_ENGINES = [
  { id: 'three', label: 'three.js', mod: './p3d.js', cls: 'P3D' },
  { id: 'babylon', label: 'Babylon.js', mod: './p3db.js', cls: 'P3DB' },
  { id: 'playcanvas', label: 'PlayCanvas', mod: './p3dp.js', cls: 'P3DP' },
  { id: 'webgpu', label: 'WebGPU directo', mod: './p3dw.js', cls: 'P3DW' },
  { id: 'ogl', label: 'OGL', mod: './p3do.js', cls: 'P3DO' },
];
// three.js no cierra su contexto de WebGL si el lienzo se lo damos nosotros, y su textura de vídeo se queda escuchando al vídeo
function cierraP3D(m) { try { m.camTex?.dispose?.(); } catch {} try { m.dispose(); } catch {} const c = m.canvas; if (c && !m.gpu) setTimeout(() => { try { c.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); } catch {} }, 300); }
export class Renderer {
  // Pixel FX: un único motor para toda la app (todas las capas comparten el mismo contexto WebGL)
  static p3Va = new Set();   // motores 3D que ya han arrancado bien en este aparato
  // ---------- quién mira qué: los motores leen la cámara y la distancia de aquí, y mientras dibujan (mira = este Renderer) cada lectura queda apuntada.
  // Con eso la red de profundidad y la subida de la imagen solo trabajan si hacen falta, también en los motores que aún no existen
  static mira = null;
  get grid() { this.ve('h'); return this._g; } set grid(v) { this._g = v; } get prox() { this.ve('h'); return this._px; } set prox(v) { this._px = v; }
  get pi() { this.ve('h'); return this._pi; } set pi(v) { this._pi = v; } get dTex() { this.ve('h'); return this._dt; } set dTex(v) { this._dt = v; }
  get video() { this.ve('v'); return this._v; } set video(v) { this._v = v; } get vidRaw() { this.ve('v'); return this._vr; } set vidRaw(v) { this._vr = v; }
  ve(k) { if (Renderer.mira === this) { if (k === 'h') this.tHon = this.ahora; this.tVid = this.ahora; } }
  // el preset que se va a dibujar: al cambiar se vuelve a empezar la cuenta (y se recuerda lo aprendido del que se deja)
  toca(P) { const k = P.view + '|' + P.name, n = performance.now(); this.bg = (P.bgReal || 0) > 0; if (k !== this.kP) { const S = Renderer.sabe; if (this.kP && n - this.tK > 2 * OCIO) S.set(this.kP, n - this.tHon < OCIO); this.kP = k; this.tK = n; const v = P.view || 'cloud', h = S.has(k) ? S.get(k) : P.mesa && P.keyOn !== false || (HONDO_SI[v] ? HONDO_SI[v](P) : !(SOLOS.has(v) || SIN_HONDO.has(v))); this.sup = h; this.tHon = h ? n : -1e9; this.tVid = h || !SOLOS.has(v) ? n : -1e9; }
    if (this.sup && (!this._g || !this.net.lista) && !this.depthOverride) this.tHon = n;   // aún no ha podido mirarla: se está cargando
    if (n - this.tHon < OCIO || P.focusBand && n - this.tVid < OCIO) { this.hon = true; if (!this.depthOverride && !(P.useDetail && this.hasDetail)) this.net.pide(); } else this.hon = false; this.vid = this.hon || this.bg || n - this.tVid < OCIO; return this.hon; }
  static sabe = new Map();
  // programas que solo usan algunos presets: se preparan la primera vez que hacen falta, no al abrir la app
  get pProx() { return this._pProx ||= this.mem.sin(() => { const gl = this.gl; return compile(gl, FULLSCREEN_VS, FS_PROX); }); }
  get pBand() { return this._pBand ||= this.mem.sin(() => { const gl = this.gl; return compile(gl, FULLSCREEN_VS, FS_BAND); }); }
  get pSmall() { return this._pSmall ||= this.mem.sin(() => { const gl = this.gl; return compile(gl, FULLSCREEN_VS, FS_SMALL); }); }
  get pUps() { return this._pUps ||= this.mem.sin(() => { const gl = this.gl; return compile(gl, FULLSCREEN_VS, FS_UPS); }); }
  get pPts() { return this._pPts ||= this.mem.sin(() => { const gl = this.gl; return compile(gl, VS_POINTS, FS_POINTS); }); }
  get pFade() { return this._pFade ||= this.mem.sin(() => { const gl = this.gl; return compile(gl, FULLSCREEN_VS, FS_FADE); }); }
  get pRes() { return this._pRes ||= this.mem.sin(() => { const gl = this.gl; return compile(gl, FULLSCREEN_VS, FS_RES); }); }
  get pPresent() { return this._pPresent ||= this.mem.sin(() => { const gl = this.gl; return compile(gl, FULLSCREEN_VS, FS_PRESENT); }); }
  get pFx() { return this._pFx ||= this.mem.sin(() => { const gl = this.gl; return compile(gl, FULLSCREEN_VS, FS_FX); }); }
  get pLines() { return this._pLines ||= this.mem.sin(() => { const gl = this.gl; return compile(gl, VS_LINES, FS_LINES); }); }
  get pVox() { return this._pVox ||= this.mem.sin(() => { const gl = this.gl; return compile(gl, VS_VOX, FS_VOX); }); }
  get pScan() { return this._pScan ||= this.mem.sin(() => { const gl = this.gl; return compile(gl, FULLSCREEN_VS, FS_SCAN); }); }
  get sim() { return this._sim ||= this.mem.con('fluid', () => new Sim(this.gl, this)); } set sim(v) { this._sim = v; }
  static p3Fail = {};   // motores 3D que no arrancan en este aparato (y por qué)
  get pfx() { return Renderer._pfx || (Renderer._pfx = new PixelFX(this.gl)); }
  constructor(gl, net) {
    this.gl = gl; this.net = net; this.mem = new Memoria(this); if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('La gráfica no admite texturas de coma flotante');
                this.detD = makeTarget(gl, 224, 224); this.detSrc = gl.createTexture(); this.hasDetail = false; this.detSize = [0, 0];     this.prox = [makeTarget(gl, 224, 224), makeTarget(gl, 224, 224)]; this.pi = 0;
    this.small = makeTarget(gl, 32, 32);
    this.smallBuf = new Float32Array(32 * 32 * 4);
    this.range = [0.8, 4]; this.frame = 0;
    this.video = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.video);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    this.vidRaw = this.video;   // imagen de la cámara tal cual (this.video puede ser la versión recortada por la franja de enfoque)
    this.vw = 16; this.vh = 9; this.grid = null; this.scene = null; this.si = 0;
    this.vao = gl.createVertexArray();
            this.atlas = makeGlyphAtlas(gl);
    this.pPost = compile(gl, FULLSCREEN_VS, FS_POST); this.outT = null;
  }
  // guardado para la próxima capa: sin las imágenes del tamaño de la pantalla (se vuelven a crear solas)
  // lo que Renderer guarda para unos pocos presets también se suelta: la escena acumulada (dos imágenes grandes) y la rejilla de la distancia
  ocio(n, ms) { if (this.vidB && !this.hon && n - this.tHon > ms) { this.gl.deleteTexture(this.vidB); this.vidB = null; this.enB = false; this.medio = null; } if (this.scene && n - (this.tEsc || 0) > ms) { for (const x of this.scene) this.free(x); this.scene = null; } if (this._g && !this.hon && n - this.tHon > ms) { this.free(this._g); this._g = null; if (this.vband) { this.free(this.vband); this.vband = null; } } }
  adelgaza() { for (const k of ['outT', 'lay', '_g']) { if (this[k]) this.free(this[k]); this[k] = null; } for (const x of this.scene || []) this.free(x); this.scene = null; this.mem.limpia(0); this.net.cierra(); }
  ensureOut(W, H) {
    if (this.outT && this.outT.w === W && this.outT.h === H) return;
    if (this.outT) this.free(this.outT);
    this.outT = this.mipTarget(W, H);
  }
  mipTarget(W, H) {
    const gl = this.gl;
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    const lv = Math.floor(Math.log2(Math.max(W, H))) + 1;
    gl.texStorage2D(gl.TEXTURE_2D, lv, gl.RGBA8, W, H);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { t, fb, w: W, h: H };
  }
  // compone las capas (de abajo arriba) y devuelve el destino final
  // color de un píxel de una textura (0..1), para tocar capas: si bajo el dedo hay algo visible de esa capa
  // copia reducida (n × n, RGBA de 8 bits, de abajo arriba) de una textura del tamaño de la pantalla
  sampleGrid(tex, W, H, n) {
    const gl = this.gl; if (!this.gridFb) { this.gridFb = [gl.createFramebuffer(), gl.createFramebuffer()]; this.gridT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.gridT); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, n, n); }
    const [a, b] = this.gridFb; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, a); gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, b); gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.gridT, 0);
    while (gl.getError()) {} gl.disable(gl.SCISSOR_TEST); gl.blitFramebuffer(0, 0, W, H, 0, 0, n, n, gl.COLOR_BUFFER_BIT, gl.LINEAR); const ok = !gl.getError();
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, b); const o = new Uint8Array(n * n * 4); if (ok) gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, o);
    gl.bindFramebuffer(gl.FRAMEBUFFER, a); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return ok ? o : null;
  }
  composite(layers, W, H) {
    const gl = this.gl;
    if (!this.comp || this.comp[0].w !== W || this.comp[0].h !== H) {
      if (this.comp) this.comp.forEach(c => this.free(c));
      this.comp = [this.mipTarget(W, H), this.mipTarget(W, H)];
    }
    if (!this.pBlend) this.pBlend = compile(gl, FULLSCREEN_VS, FS_BLEND);
    const u = this.pBlend.u; gl.useProgram(this.pBlend.p); gl.disable(gl.BLEND);
    let i = 0, first = true;
    for (const L of layers) {
      if (!L.visible || L.kind === 'mask') continue;
      let tex, fit, flip;
      if (L.kind === 'main' || L.kind === 'fx') { tex = L.outTex || (L.kind === 'main' ? (this.viewT || this.outT).t : null); if (!tex) continue; fit = [0, 0, 1, 1]; flip = 0; }
      else {
        if (!L.tex || !L.w) continue;
        tex = L.tex; flip = 1;
        const a = L.w / L.h, c = W / H; let fw = 1, fh = 1;
        if (L.fit === 'contain') { if (a > c) fh = c / a; else fw = a / c; } else { if (a > c) fw = a / c; else fh = c / a; }
        fit = [(1 - fw) / 2, (1 - fh) / 2, fw, fh]; if (L.espejo) fit = [fit[0] + fw, fit[1], -fw, fh];
      }
      // más pequeña que la pantalla: hacen falta sus copias reducidas (sin ellas la capa salía negra al encogerla)
      if (L.xf && L.xf.s < 0.98 && L.kind !== 'video' && !L.mip) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D); }
      const dst = this.comp[i % 2], src = this.comp[(i + 1) % 2];
      this.bind(0, src.t, u.B); this.bind(1, tex, u.T);
      gl.uniform2f(u.res, W, H); gl.uniform4fv(u.fit, fit); gl.uniform1f(u.flipY, flip); gl.uniform1f(u.opacity, L.opacity);
      const X = L.xf; gl.uniform4f(u.xf, X ? X.x : 0, X ? X.y : 0, X ? X.r : 0, X ? X.s : 1); gl.uniform1f(u.asp, W / H);
      gl.uniform1f(u.first, first ? 1 : 0); gl.uniform1i(u.mode, L.mode || 0);
      this.bind(2, L.maskTex || tex, u.M); gl.uniform1f(u.hasM, L.maskTex ? 1 : 0); const pp = L.ppTex ? L.ppA || 0 : 0; this.bind(3, pp ? L.ppTex : tex, u.C); gl.uniform1f(u.hasC, pp); gl.uniform1f(u.mfol, L.maskFollow || pp ? 1 : 0);
      this.quad(this.pBlend, dst, W, H); first = false; i++;
    }
    if (first) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.comp[0].fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return this.comp[0]; }
    return this.comp[(i - 1) % 2];
  }
  luzU(u, P, t) { const U = this.puL ||= new Pulso(); U.paso(t, P.lv || undefined, P.barreV ?? 1, 1); this.gl.uniform1f(u.luz, (P.barre || 0) * 1.5); this.gl.uniform1f(u.lph, U.ph * 0.14); }
  post(P, W, H, t, srcT = this.outT, dst = null) {
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, srcT.t); if (P.bloom > 0) gl.generateMipmap(gl.TEXTURE_2D);
    const u = this.pPost.u; gl.useProgram(this.pPost.p); gl.disable(gl.BLEND);
    this.bind(0, srcT.t, u.O); gl.uniform2f(u.res, W, H); gl.uniform1f(u.t, t);
    this.bind(1, this.video, u.V); gl.uniform4fv(u.fit, this.coverFit(W, H)); gl.uniform1f(u.mirror, P.mirror ? 1 : 0); gl.uniform1f(u.bgReal, P.bgReal || 0);
    gl.uniform1f(u.contrast, P.contrast); gl.uniform1f(u.sat, P.saturation); gl.uniform1f(u.hue, P.hue * Math.PI / 180); gl.uniform1f(u.temp, P.temp);
    gl.uniform1f(u.gammaOut, P.gammaOut); gl.uniform1f(u.black, P.mesa || P.mesa2 ? 0 : P.black || 0); gl.uniform1f(u.bloom, P.bloom); gl.uniform1f(u.chroma, P.chroma); gl.uniform1f(u.vignette, P.vignette);
    gl.uniform1f(u.grain, P.grain); gl.uniform1f(u.strobe, P.strobe * (P.lv ? P.lv[3] : 0)); gl.uniform1f(u.invert, P.invert);
    { const c = P.view === 'v3d' ? null : this.camFx(P, t), D = P.dir, dz = D ? D.zoom : 1; gl.uniform2f(u.dir, (D ? D.luz : 1) * (P.dirExp || 1), D ? D.tunel : 0); const pz = 1 + (P.dirPunch || 0);
      gl.uniform4f(u.cam, c ? c.x : 0, c ? c.y : 0, (c ? c.r : 0) + (D ? D.giro / Math.max(W / H, H / W) : 0), (c ? c.z : 1) * (dz > 1.0005 ? dz : 1) * pz); gl.uniform4f(u.cam2, c ? c.yaw : 0, c ? c.pit : 0, 0, 0); }
    { const U = this.puB ||= new Pulso(); if ((P.barre || 0) > 0) U.paso(t, P.lv || undefined, P.barreV ?? 1, 0.7); const b = this.barU = [P.barre || 0, U.ph * 0.105, U.r, Math.exp(-U.r * 2.2)]; gl.uniform4f(u.bar, P.mesa ? 0 : b[0], b[1], b[2], b[3]); }   // la mesa lo aplica al final, en su pantalla
    gl.uniform1f(u.kaleido, Math.round(P.kaleido)); gl.uniform1f(u.master, P.master);
    this.quad(this.pPost, dst, W, H);
  }
  // ---------- cambio de preset del director: se guarda lo que se ve y se deshace sobre lo nuevo ----------
  foto(W, H) { const gl = this.gl; this.ft ||= gl.createTexture(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, this.ft); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, W, H, 0);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  // luz media de lo último dibujado (para saber si un efecto que se está preparando enseña algo)
  brillo(W, H) { const gl = this.gl, n = Math.floor(Math.log2(Math.max(W, H))); gl.bindTexture(gl.TEXTURE_2D, this.outT.t); gl.generateMipmap(gl.TEXTURE_2D); const fb = this.pickFb || (this.pickFb = gl.createFramebuffer()); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.outT.t, Math.max(0, n - 2)); const w = Math.max(1, W >> Math.max(0, n - 2)), h = Math.max(1, H >> Math.max(0, n - 2)), a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); while (gl.getError()) {}
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); let s = 0; for (let i = 0; i < a.length; i += 4) s += a[i] + a[i + 1] + a[i + 2]; return s / (w * h * 765); }
  funde(p, modo, W, H) { const gl = this.gl; if (!this.pFunde) this.pFunde = compile(gl, FULLSCREEN_VS, FS_FUNDE); const u = this.pFunde.u; gl.useProgram(this.pFunde.p); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.bind(0, this.ft, u.O); gl.uniform2f(u.res, W, H); gl.uniform1f(u.p, p); gl.uniform1f(u.modo, modo); this.quad(this.pFunde, null, W, H); gl.disable(gl.BLEND); }
  // temblor y zoom de cámara con los graves: sube rápido con el golpe y vuelve solo a su sitio. Con silencio no hace nada
  camFx(P, t) { const sh = P.camShake || 0, zm = P.camZoom || 0, lv = P.lv; const C = this.camS ||= { e: 0, k: 0, t }; const dt = Math.min(0.1, Math.max(0, t - C.t)); C.t = t; if (!lv || (sh < 0.002 && zm < 0.002)) { C.e = C.k = 0; return null; }
    const b = Math.pow(Math.min(1, lv[0] || 0), 1.4); C.e += (b - C.e) * Math.min(1, dt * (b > C.e ? 22 : 5)); C.k += ((lv[3] || 0) - C.k) * Math.min(1, dt * ((lv[3] || 0) > C.k ? 30 : 7)); const e = C.e * 0.7 + C.k * 0.5; if (e < 0.004) return null;
    const n = (a, s) => Math.sin(t * a + s) * 0.6 + Math.sin(t * a * 1.73 + s * 2.1) * 0.4, A = sh * e, x = n(41, 0.3) * A * 0.011, y = n(47, 1.9) * A * 0.011, r = n(31, 4.2) * A * 0.009, yaw = n(13, 2.2) * A * 0.09, pit = n(11, 5.1) * A * 0.09;
    return { x, y, r, yaw, pit, e, z: 1.0005 + zm * e * 0.13 + A * 0.075 }; }
  // Visuales 2 · capas anidadas: la imagen de otra capa (una textura del mismo contexto) entra como si fuera la cámara.
  // Se copia dándole la vuelta en vertical, porque las texturas de vídeo van con la fila de arriba primero.
  copyTo(srcT, dst, W, H) { const gl = this.gl;
    if (!this.pCopyN) this.pCopyN = compile(gl, FULLSCREEN_VS, `#version 300 es
precision highp float; uniform sampler2D T; uniform vec2 res; out vec4 o;
void main(){ o = vec4(texture(T, gl_FragCoord.xy / res).rgb, 1.0); }`);
    const u = this.pCopyN.u; gl.useProgram(this.pCopyN.p); gl.disable(gl.BLEND); this.bind(0, srcT.t, u.T); gl.uniform2f(u.res, W, H); this.quad(this.pCopyN, dst, W, H); }
  uploadTex(tex, W, H) {
    const gl = this.gl; this.enB = false; this.medio = null; if (this.vid === false) { this.vw = W; this.vh = H; this._vidOwner = 'cam'; this.depthOverride = null; this.vidN = (this.vidN || 0) + 1; this.vidFijo = false; return; }
    if (!this.pCopyF) this.pCopyF = compile(gl, FULLSCREEN_VS, `#version 300 es
precision highp float; uniform sampler2D T; uniform vec2 res; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / res; o = vec4(texture(T, vec2(uv.x, 1.0 - uv.y)).rgb, 1.0); }`);
    if (!this.vidFb || this.vidFbW !== W || this.vidFbH !== H) {
      gl.bindTexture(gl.TEXTURE_2D, this.vidRaw); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      this.vidFb ||= gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.vidFb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.vidRaw, 0);
      this.vidFbW = W; this.vidFbH = H; }
    const u = this.pCopyF.u; gl.useProgram(this.pCopyF.p); gl.disable(gl.BLEND); this.bind(0, tex, u.T); gl.uniform2f(u.res, W, H);
    this.quad(this.pCopyF, { fb: this.vidFb }, W, H);
    this.video = this.vidRaw; this.vw = W; this.vh = H; this._vidOwner = 'cam'; this.depthOverride = null; this.vidN = (this.vidN || 0) + 1; this.vidFijo = false;
  }
  // la cámara va a 30 y el dibujo a 60: la red entera caía en uno de cada dos fotogramas, que tardaba el doble (se nota como tembleque). Se reparte: media red en este fotograma y media en
  // el siguiente. La imagen nueva espera en otra textura hasta que su distancia está lista, para que nunca se vea una con la distancia de otra. Si el dibujo no va más deprisa que la cámara, entera
  uploadVideo(el, w, h) {
    const gl = this.gl, parte = this.hon && this.net.lista && !(performance.now() < (this.entera || 0)) && !this.hasDetail; if (this.medio) this.remata(true); this.enB = parte; if (parte && !this.vidB) { this.vidB = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.vidB); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
    if (!parte) this.video = this.vidRaw;
    if (this.vid !== false) { if (!parte) this.vidFbW = 0; gl.bindTexture(gl.TEXTURE_2D, parte ? this.vidB : this.vidRaw); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el); }   // si nadie mira la imagen, no se sube
    this.vw = w; this.vh = h; this._vidOwner = 'cam'; this.depthOverride = null; this.vidN = (this.vidN || 0) + 1; this.vidFijo = !!el.naturalWidth;   // foto: no hay movimiento que medir
  }
  ensureGrid(density) {
    const longSide = Math.round(160 + 360 * density);
    const a = this.vw / this.vh; let gw, gh;
    if (a >= 1) { gw = longSide; gh = Math.max(8, Math.round(longSide / a)); } else { gh = longSide; gw = Math.max(8, Math.round(longSide * a)); }
    if (!this.grid || this.grid.w !== gw || this.grid.h !== gh) { if (this.grid) this.free(this.grid); this.grid = makeTarget(this.gl, gw, gh, 'RGBA16F', this.gl.LINEAR); }
  }
  ensureScene(w, h) { this.tEsc = performance.now();
    if (!this.scene || this.scene[0].w !== w || this.scene[0].h !== h) {
      if (this.scene) this.scene.forEach(s => this.free(s));
      this.scene = [makeTarget(this.gl, w, h, 'RGBA16F', this.gl.LINEAR), makeTarget(this.gl, w, h, 'RGBA16F', this.gl.LINEAR)];
      for (const s of this.scene) { this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, s.fb); this.gl.clearColor(0, 0, 0, 1); this.gl.clear(this.gl.COLOR_BUFFER_BIT); }
    }
  }
  free(t) { this.gl.deleteTexture(t.t); this.gl.deleteFramebuffer(t.fb); }
  quad(prog, target, w, h) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : this.redirect ? this.redirect.fb : null); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  bind(unit, tex, loc) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(loc, unit); }

  setDetail(r, sgn) {
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.detSrc);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, r.w, r.h, 0, gl.RED, gl.FLOAT, r.data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.disable(gl.BLEND); gl.useProgram(this.pRes.p); this.bind(0, this.detSrc, this.pRes.u.S); gl.uniform1f(this.pRes.u.sgn, sgn);
    this.quad(this.pRes, this.detD, 224, 224); this.hasDetail = true;
  }
  // Ejecuta la red y actualiza el mapa de proximidad (solo cuando llega un fotograma nuevo)
  updateDepth(P) {
    const mirror = P.mirror ? 1 : 0; if (!this.enB) this.video = this.vidRaw;
    this.imgT = performance.now(); this.imgN = (this.imgN || 0) + 1;
    if (!this.toca(P)) { this.cambiaB(); return; }   // nadie mira la distancia: la red no trabaja
    if (!this.depthOverride && !(P.useDetail && this.hasDetail) && !this.net.pide()) { this.cambiaB(); return; }   // se está cargando
    const a = this.vw / this.vh, pad = P.fit === 'pad'; if (this.depthOverride || P.useDetail && this.hasDetail) this.cambiaB();
    let dTex;
    if (this.depthOverride) { this.crop = [0, 0, 1, 1]; this.net.prep(this.video, this.crop, mirror); dTex = this.depthOverride; }   // profundidad exacta (cabeza 3D)
    else if (P.useDetail && this.hasDetail) { this.crop = [0, 0, 1, 1]; this.net.prep(this.video, this.crop, mirror); dTex = this.detD.t; }
    else {
      this.crop = !pad ? [0, 0, 1, 1] : a < 1 ? [0.5 - 0.5 / a, 0, 1 / a, 1] : [0, 0.5 - 0.5 * a, 1, a];
      if (this.enB) { this.net.run(this.vidB, this.crop, mirror, 1); this.medio = { P, mirror, n: 0 }; return; }
      dTex = this.net.run(this.video, this.crop, mirror);
    }
    this.acaba(P, dTex, mirror);
  }
  cambiaB() { if (!this.enB) return; this.enB = false; const a = this._vr; this._vr = this.vidB; this.vidB = a; this._v = this._vr; this.vidFbW = 0; }
  // segunda mitad
  remata(pronto) { const m = this.medio; this.medio = null; if (!m || !this.net.lista) { this.cambiaB(); return; } if (pronto) this.entera = performance.now() + 5000;   // la imagen siguiente ha llegado antes: el dibujo va al paso de la cámara
    const d = this.net.run(this.vidB, this.crop, m.mirror, 2); this.enB = true; this.cambiaB(); this.acaba(m.P, d, m.mirror); }
  // de la distancia en bruto a la que usan los efectos
  acaba(P, dTex, mirror) { const gl = this.gl;
    this.dTex = dTex; gl.disable(gl.BLEND);
    // rango automático: lectura asíncrona (PBO + fence) para no parar la GPU esperando
    if (!this.pbo) { this.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, 32 * 32 * 16, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); }
    if (this.fence) {
      const st = gl.clientWaitSync(this.fence, 0, 0);
      if (st === gl.ALREADY_SIGNALED || st === gl.CONDITION_SATISFIED) {
        gl.deleteSync(this.fence); this.fence = null; this.justRead = true;
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, this.smallBuf); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        const v = []; for (let i = 0; i < 1024; i++) { const x = this.smallBuf[i * 4]; if (Number.isFinite(x)) v.push(x); }
        if (v.length > 100) { v.sort((a, b) => a - b);
          const lo = v[Math.floor(v.length * 0.02)], hi = v[Math.floor(v.length * 0.98)];
          const k = 0.25; this.range[0] += (lo - this.range[0]) * k; this.range[1] += (Math.max(hi, lo + 0.05) - this.range[1]) * k; }
      }
    }
    if (this.justRead) this.justRead = false;
    else if (!this.fence && this.frame++ % 2 === 0) {
      gl.useProgram(this.pSmall.p); this.bind(0, dTex, this.pSmall.u.D); this.quad(this.pSmall, this.small, 32, 32);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.small.fb); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo);
      gl.readPixels(0, 0, 32, 32, gl.RGBA, gl.FLOAT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    }
    const src = this.prox[this.pi], dst = this.prox[1 - this.pi]; this.pi = 1 - this.pi;
    const u = this.pProx.u; gl.useProgram(this.pProx.p);
    this.bind(0, dTex, u.D); this.bind(1, src.t, u.P);
    const span = this.range[1] - this.range[0];
    // con franja de enfoque, el relieve se reparte solo dentro de la franja (más detalle donde está el foco)
    const fb = P.focusBand && this._vidOwner === 'cam' && !this.depthOverride ? P.focusBand : null;
    if (fb) gl.uniform2f(u.range, fb[0], fb[1]); else gl.uniform2f(u.range, this.range[0] + span * P.near, this.range[1] - span * P.far * 0.5); gl.uniform1f(u.bandOn, fb ? 1 : 0);
    gl.uniform1f(u.keep, P.smooth * 0.92); gl.uniform1f(u.gamma, P.gamma); gl.uniform4fv(u.crop, this.crop);
    this.quad(this.pProx, dst, 224, 224);
    if (P.focusBand && this._vidOwner === 'cam' && !this.depthOverride) {
      const W = this.vw, H = this.vh; if (!this.vband || this.vband.w !== W || this.vband.h !== H) { if (this.vband) this.free(this.vband); this.vband = makeTarget(gl, W, H, 'RGBA8', gl.LINEAR); this.vband.w = W; this.vband.h = H; }
      const ub = this.pBand.u; gl.useProgram(this.pBand.p); this.bind(0, this.vidRaw, ub.V); this.bind(1, dTex, ub.D);
      gl.uniform2f(ub.size, W, H); gl.uniform2f(ub.band, P.focusBand[0], P.focusBand[1]); gl.uniform4fv(ub.crop, this.crop); gl.uniform1f(ub.mirror, mirror);
      this.quad(this.pBand, this.vband, W, H); this.video = this.vband.t; }
    this.ensureGrid(P.density);
    const g = this.grid, uu = this.pUps.u; gl.useProgram(this.pUps.p);
    this.bind(0, dst.t, uu.P); this.bind(1, this.net.tex.input.t, uu.C); this.bind(2, this.video, uu.V);
    gl.uniform2f(uu.gridSize, g.w, g.h); gl.uniform1f(uu.sharp, P.sharp * 40); gl.uniform1f(uu.mirror, mirror);
    this.quad(this.pUps, g, g.w, g.h);
    if (P.view === 'fluid' || P.view === 'particles') this.mem.con('fluid', () => this.sim.onFrame(P));
  }

  // un motor nuevo, con lo que recordaba si su memoria se soltó antes (memoria.js)
  nace(k, C) { return this.mem.con(k, () => Object.assign(new C(this.gl, this), this.dejo?.[SUELTOS[k]])); }
  ensureHead() { return this.head ||= this.nace('head', Head3D); }
  // al soltar un motor: lo que no es de esta gráfica se cierra aquí (Partículas 3D lleva la suya) y nadie se queda apuntando a sus texturas
  alSoltar(k, m) {
    if (k === 'p3d') { this.p3dTok = (this.p3dTok || 0) + 1; this.p3dKind = null; this.p3dT = 0; this.p3dDep = null; if (m && typeof m === 'object') cierraP3D(m); }
    if (k === 'head' && m) { if (this.depthOverride && this.depthOverride === m.dep?.t) this.depthOverride = null; if (this._vidOwner === 'head') this._vidOwner = null; } }
  // mientras un motor carga no se corta a negro: la última imagen se queda y se va apagando. En una capa recién puesta (sin imagen reciente), negro
  aguarda(out, W, H, negro) { const gl = this.gl, n = performance.now(); this.cargando = n; gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, out.fb); gl.viewport(0, 0, W, H);
    if (negro || out !== this.outT || n - (this.vivo || 0) > 400) { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return; }
    if (n - (this.agT || 0) > 400) this.agT = n - 33; if (n - this.agT < 30) return;   // a saltos de 33 ms: con 8 bits, apagar muy poco cada vez no apaga nada
    const k = Math.exp(-(n - this.agT) / 700); this.agT = n; gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ZERO, gl.CONSTANT_COLOR, gl.ZERO, gl.ONE); gl.blendColor(k, k, k, 1); gl.useProgram(this.pFade.p); this.bind(0, this.video, this.pFade.u.S); gl.uniform1f(this.pFade.u.decay, 0); this.quad(this.pFade, out, W, H); gl.disable(gl.BLEND); gl.blendColor(0, 0, 0, 0); }
  coverFit(W, H) { const vAsp = this.vw / this.vh, cAsp = W / H; let fw = 1, fh = 1; if (vAsp > cAsp) fw = vAsp / cAsp; else fh = cAsp / vAsp; return [(1 - fw) / 2, (1 - fh) / 2, fw, fh]; }
  draw(P, W, H, t, layers) { if (this.part3 && P.view !== 'part3') this.part3.sleep(t);
    const gl = this.gl; if (this.medio && this.medio.n++) this.remata();
    this.ensureOut(W, H);
    this.ahora = performance.now(); if (!this.kP || this.kP !== P.view + '|' + P.name) this.toca(P);
    if (this._g || !this.hon || SOLOS.has(P.view) || SIN_HONDO.has(P.view)) { const m = Renderer.mira; Renderer.mira = this; try { this.drawScene(P, W, H, t); } finally { Renderer.mira = m; } }
    else if (this.hon && this.net.espera) this.aguarda(this.outT, W, H);
    else { gl.bindFramebuffer(gl.FRAMEBUFFER, this.outT.fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    // Flujo líquido y Mosh en 3D (mosh.js): cualquier efecto, ya dibujado, pasa por ellos antes de las capas y del posprocesado
    // Visuales 2: el orden de los filtros es de cada capa (P.fxOrd: «lq,mh,img»); «img» es el posprocesado de imagen. Si algún filtro
    // va después de «img», la imagen se procesa antes y al final solo se copia
    this.viewT = this.outT; this.imgDone = false;
    if (moshOn(P) && !this.moshErr) { const m0 = Renderer.mira; Renderer.mira = this; try { this.mem.con('mosh', () => { const Mo = (this.mosh ||= new Mosh(gl, this)), ord = fxOrden(P), act = ord.filter(k => k === 'img' || (P[k] || 0) > 0.004);
        if (act.indexOf('img') === act.length - 1) this.viewT = Mo.run(P, W, H, t, this.outT, SOLOS.has(P.view), act);
        else { Mo.prep(P, W, H, t, this.outT, SOLOS.has(P.view)); let c = this.outT, n = 0;
          for (const k of act) { if (k === 'img') { const pre = this.preT ||= []; if (!pre[n % 2] || pre[n % 2].w !== W || pre[n % 2].h !== H) { if (pre[n % 2]) this.free(pre[n % 2]); pre[n % 2] = this.mipTarget(W, H); }
              this.post(P, W, H, t, c, pre[n % 2]); c = pre[n % 2]; n++; } else c = Mo.stage(k, c); }
          this.viewT = c; this.imgDone = true; } }); }
      catch (e) { this.moshErr = e; this.viewT = this.outT; this.imgDone = false; console.warn('Flujo líquido / Mosh 3D', e); } finally { Renderer.mira = m0; } }
    else if (this.mosh) this.mosh.apaga();
    const useLayers = layers && layers.some(L => (L.kind === 'video' && L.visible) || (L.maskTex && L.visible) || (L.ppTex && L.ppA > 0.003 && L.visible)) || (layers && layers.some(L => L.kind === 'main' && (!L.visible || L.opacity < 1 || L.mode || (L.xf && (L.xf.x || L.xf.y || L.xf.r || L.xf.s !== 1)))));
    const src = useLayers ? this.composite([...layers].reverse(), W, H) : this.viewT;
    // cadena: posprocesado → Mesa 2 (mezclador, realimentación, señal NTSC) → Mesa (CRT y glitch) → pantalla
    const m1 = P.mesa ? f => this.mem.con('analog', f) : null, m2 = P.mesa2 ? f => this.mem.con('mesa2', f) : null; if (m1 && !this.analog) this.analog = m1(() => new Analog(this.gl, this));
    if (m2 && !this.mesa2) this.mesa2 = m2(() => new Mesa2(this.gl, this));
    const aT = m1 ? m1(() => this.analog.target(W, H)) : null, bT = m2 ? m2(() => this.mesa2.target(W, H)) : null;
    if (this.imgDone) this.copyTo(src, bT || aT, W, H); else this.post(P, W, H, t, src, bT || aT);
    if (P.mesa2 || P.mesa) { const m = Renderer.mira; Renderer.mira = this; try { if (m2) m2(() => this.mesa2.run(P, W, H, t, aT)); if (m1) m1(() => this.analog.run(P, W, H, t)); } finally { Renderer.mira = m; } }
    this.vivo = performance.now();
  }
  // Visuales 2 · Partículas 3D: el motor elegido (three.js, Babylon.js…) dibuja en su propio lienzo y aquí se copia a la
  // textura del efecto, así capas, posprocesado, proyector y grabación siguen igual con cualquier motor.
  // Cada motor es un módulo aparte que se descarga solo al elegirlo y tiene la misma interfaz: create(), frame(), probe(), dispose()
  drawP3D(...a) { this.mem.con('p3d', () => this.pintaP3D(...a)); }   // también la llama Long Movie
  pintaP3D(P, W, H, t, out = this.outT, dep = null) {
    const gl = this.gl;
    let want = P3_ENGINES[Math.round(P.p3Engine || 0)] || P3_ENGINES[0]; if (Renderer.p3Fail[want.id]) want = P3_ENGINES[0];
    if (this.p3dKind !== want.id) { if (this.p3d && typeof this.p3d === 'object') cierraP3D(this.p3d); this.p3d = null; this.p3dKind = want.id; this.p3dT = 0; }
    if (!this.p3d) { this.p3d = 'cargando'; this.p3dErr = null; const tok = this.p3dTok = (this.p3dTok || 0) + 1, eng = want;
      // three.js: primero WebGPU; si este navegador no deja copiar su lienzo a la app, se repite con WebGL2 (siempre se puede copiar).
      // Los demás motores van con WebGPU; si no hay o no se puede copiar, se vuelve a three.js y se avisa en el panel
      import(eng.mod).then(async m => { const C = m[eng.cls]; let p = await C.create().catch(e => { if (eng.id !== 'three') throw e; return null; });
        if (!p || !this.p3dCopyOK(p.probe(64, 32))) { if (p) p.dispose();
          // three.js vuelve a WebGL2; los otros motores siguen en WebGPU pero entregan la imagen leída de la GPU (un fotograma de retraso)
          p = eng.id === 'three' ? await C.create({ webgl: true }) : eng.id === 'ogl' ? null : await C.create({ readback: true });
          if (!p) throw new Error('no se puede copiar su imagen'); }
        if (tok !== this.p3dTok) { cierraP3D(p); return; }
        p.engineLabel = eng.label; this.p3d = p; Renderer.p3Va.add(eng.id); }).catch(e => { if (tok !== this.p3dTok) return; console.warn('Partículas 3D · ' + eng.label, e);
        if (eng.id !== 'three') { Renderer.p3Fail[eng.id] = (e && e.message) || String(e); this.p3d = null; this.p3dKind = null; } else { this.p3d = 'error'; this.p3dErr = e; } }); }
    if (typeof this.p3d !== 'object') { this.aguarda(out, W, H, this.p3d === 'error'); return; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fb);
    const dt = this.p3dT ? Math.max(0, Math.min(0.1, t - this.p3dT)) : 1 / 60; this.p3dT = t; this.p3dN = (this.p3dN || 0) + 1;
    const ju = self.__justo || 0; if (ju && (P.p3Count ?? 4) > 1) P = Object.assign(Object.create(P), { p3Count: Math.max(1, (P.p3Count ?? 4) - ju), p3Size: (P.p3Size ?? 1) * (1 + ju * 0.15) });   // el aparato no llega: la mitad de partículas (o la cuarta parte), algo mayores
    const cv = this.p3d.frame(P, W, H, t, dt, { touch: P.p3T, srcEl: P.srcEl, depth: () => dep ? dep : (this.p3dN % 2 && this.p3dDep) ? this.p3dDep : (this.p3dDep = this.readProx()) });
    if (!cv) return;   // todavía sin imagen (lectura de la GPU en curso): se queda la anterior
    gl.bindTexture(gl.TEXTURE_2D, out.t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    try { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, cv); } catch (e) { console.warn(e); }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  }
  // Visuales 2 · Esqueletos (Cara 3D): cuerpos y manos detectados en la imagen, dibujados en un lienzo 2D y copiados aquí
  drawSkel(P, W, H, t) {
    const gl = this.gl;
    if (!this.skel) { this.skel = 'cargando'; import('./skel.js').then(m => { this.skel = new m.SkelFX(); }).catch(e => { this.skel = 'error'; this.skelErr = e; console.warn('Esqueletos', e); }); }
    if (typeof this.skel !== 'object') { this.aguarda(this.outT, W, H, this.skel === 'error'); return; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.outT.fb);
    const now = performance.now(), dt = this.skT ? Math.min(0.1, (now - this.skT) / 1000) : 1 / 60; this.skT = now;
    const cv = this.skel.frame(P, W, H, t, dt, P.srcEl);
    gl.bindTexture(gl.TEXTURE_2D, this.outT.t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    try { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, cv); } catch (e) { console.warn(e); }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    const au = this.skel.aura; if (au && au.on && au.data) this.drawAura(au, W, H, t);
    // ráfagas de Pixel FX donde alguien hace un movimiento chulo (golpe, patada, salto, brazos arriba, estrella)
    const ev = this.skel.events; if (ev && ev.length && (P.skCool ?? 0.8) > 0.01 && (P.skCoolPfx ?? 1) > 0.5) { const X = this.pfx, gh = 180, gw = Math.round(gh * W / H); X.size('skel', gw, gh);
      for (const e of ev.splice(0)) if (e.fx) X.play(e.fx, { x: e.x / e.W * gw, y: e.y / e.H * gh, seed: (Math.random() * 999) | 0, flip: Math.random() < 0.5 }, 'skel'); }
    else if (ev) ev.length = 0;
    if (Renderer._pfx && Renderer._pfx.count('skel')) { const X = Renderer._pfx; X.size('skel', Math.round(180 * W / H), 180); X.tick(); X.drawOver('skel', this.outT.fb, W, H); }
  }
  drawAura(au, W, H, t) {
    const gl = this.gl; if (!this.pAura) { try { this.pAura = compile(gl, FULLSCREEN_VS, FS_AURA); } catch (e) { console.warn(e); this.pAura = 'x'; } }
    if (this.pAura === 'x') return;
    if (!this.auraTex) { this.auraTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.auraTex); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
    gl.bindTexture(gl.TEXTURE_2D, this.auraTex);
    if (this.auraVer !== au.ver) { this.auraVer = au.ver; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, au.w, au.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, au.data); }
    const P = this.pAura, u = P.u; gl.useProgram(P.p); this.bind(0, this.auraTex, u.M);
    gl.uniform2f(u.Wh, W, H); gl.uniform2f(u.Of, au.xf[0], au.xf[1]); gl.uniform2f(u.Sz, au.xf[2], au.xf[3]); gl.uniform1f(u.Mir, au.xf[4]); gl.uniform1f(u.T, t);
    for (let i = 0; i < 4; i++) gl.uniform3f(u['C' + i], au.cols[i * 3], au.cols[i * 3 + 1], au.cols[i * 3 + 2]);
    gl.uniform4f(u.I, au.ints[0], au.ints[1], au.ints[2], au.ints[3]); gl.uniform4f(u.E, au.kinds[0], au.kinds[1], au.kinds[2], au.kinds[3]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindFramebuffer(gl.FRAMEBUFFER, this.outT.fb); gl.viewport(0, 0, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
  }
  p3dCopyOK(cv) { const gl = this.gl, t = gl.createTexture(), fb = gl.createFramebuffer(), px = new Uint8Array(4);
    try { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.readPixels(8, 8, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    catch (e) { console.warn(e); } finally { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteTexture(t); }
    return px[0] > 200 && px[1] < 60; }
  // profundidad de la cámara en pequeño (96×96, 8 bits) para las partículas que salen de la imagen
  readProx(n = 96) { return this.mem.sin(() => this.leeProx(n)); }
  leeProx(n) {
    const gl = this.gl; if (!this.pCopyR) this.pCopyR = compile(gl, FULLSCREEN_VS, FS_COPYR);
    if (!this.pxS) { this.pxS = makeTarget(gl, n, n, 'RGBA8', gl.LINEAR); this.pxBuf = new Uint8Array(n * n * 4); }
    gl.useProgram(this.pCopyR.p); gl.disable(gl.BLEND); this.bind(0, this.prox[this.pi].t, this.pCopyR.u.S); gl.uniform2f(this.pCopyR.u.res, n, n);
    this.quad(this.pCopyR, this.pxS, n, n); (this.pxL ||= new Lee(gl)).pasa(this.pxS.fb, n, n, this.pxBuf);
    return { data: this.pxBuf, w: n, h: n };
  }
  // Visuales 2 · capas de efecto: dibuja el preset completo (escena + posprocesado + Mesa) en una textura propia
  // en vez de en la pantalla, para mezclarlo después con las demás capas
  drawLayer(P, W, H, t) {
    if (!this.lay || this.lay.w !== W || this.lay.h !== H) { if (this.lay) this.free(this.lay); this.lay = this.mipTarget(W, H); }
    this.redirect = this.lay; try { this.draw(P, W, H, t, null); } finally { this.redirect = null; }
    return this.lay;
  }
  // copia fija de una capa: mientras se edita con los dedos no se vuelve a dibujar
  congela(t, W, H) { const gl = this.gl, c = this.mipTarget(W, H); this.copyTo({ t }, c, W, H); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.t); gl.generateMipmap(gl.TEXTURE_2D); return c; }
  clearLayer(W, H) { const gl = this.gl; if (!this.lay || this.lay.w !== W || this.lay.h !== H) { if (this.lay) this.free(this.lay); this.lay = this.mipTarget(W, H); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.lay.fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return this.lay; }
  // mezcla final de varias capas de efecto: compone y copia a la pantalla sin retocar el color (cada capa ya trae el suyo)
  present(layers, W, H, t) { const c = this.composite([...layers].reverse(), W, H); this.post(NEUTRAL, W, H, t, c, null); }
  // un efecto que falla no puede congelar la app: antes el error cortaba el fotograma entero, se repetía en cada uno (volviendo a compilar) y en pantalla
  // se quedaba la imagen del preset anterior. Ahora se deja en negro, se avisa una vez y se vuelve a probar a los 20 s o al cambiar de preset
  drawScene(P, W, H, t) { const v = P.view || 'cloud', gl = this.gl, M = this.malos ||= new Map(), m = M.get(v), now = performance.now(); if (v !== this.vAnt) { this.vAnt = v; if (m && now - m.t > 1500) M.delete(v); }
    const negro = () => { gl.bindVertexArray(null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); for (const c of [gl.RASTERIZER_DISCARD, gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(c); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.bindFramebuffer(gl.FRAMEBUFFER, this.outT.fb); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); };
    const q = M.get(v); if (q && q.n > 2 && now - q.t < 20000) { negro(); return; }
    try { const cn = contornoOn(P), c0 = this.cargando; this.sinMate = false; this.mem.con(v, () => this.escena(P, W, H, t)); if (cn && !this.sinMate && this.cargando === c0) this.mem.con('contorno', () => (this.cnt ||= new Contorno(gl)).pinta(P, W, H, t, this.outT)); if (q) M.delete(v); }   // el borde de cabezas y cuerpos (contorno.js)
    catch (e) { if (gl.isContextLost()) return; const n = (q ? Math.min(q.n, 3) : 0) + 1; M.set(v, { n, t: now }); console.warn('Efecto ' + v, e); try { negro(); } catch {} if (n === 3) try { Renderer.fallo?.(v, e); } catch {} } }
  escena(P, W, H, t) {
    const gl = this.gl;
    if (P.view && P.view.startsWith('ar-')) P = hija(P, { view: 'camera' });
    if (P.view === 'head') { const h = this.ensureHead(); h.draw(P, W, H, t, this.outT); if (contornoOn(P)) { const m = h.mate(P); if (m) mate(gl, m, W, H, this.outT); else this.sinMate = true; }
      if (dentroOn(P) && h.mt) this.mem.con('capadentro', () => (this.capD ||= this.nace('capadentro', CapaDentro)).pinta(P, W, H, t, this.outT, h.mt)); return; }   // «Dentro», encima de cualquiera de ellos
    if (P.view === 'p3d') { this.drawP3D(P, W, H, t); return; }
    if (P.view === 'skel') { this.drawSkel(P, W, H, t); return; }
    if (P.view === 'rings') { if (!this.rings) this.rings = new Anillos(this.gl, this); this.rings.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'part3') { if (!this.part3) this.part3 = new Part3(this.gl, this); this.part3.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'manos') { if (!this.manos) this.manos = new Manos(this.gl, this); this.manos.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'fil') { if (!this.fil) this.fil = new Filamentos(this.gl, this); this.fil.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'aura' || P.view === 'esfera') { const k = '_' + P.view; (this[k] ||= new (P.view === 'aura' ? Aura : Esfera)(this.gl, this)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'trazo') { (this.trz ||= new Trazos(this.gl)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'idol') { (this.idol ||= this.nace('idol', Idolo)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'cabi') { (this.cabi ||= this.nace('cabi', Cabina)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'reci') { (this.reci ||= this.nace('reci', Recinto)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'cord') { (this.cord ||= this.nace('cord', Cordillera)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'anem') { (this.ane ||= new Anemonas(this.gl)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'iag') { P.hayIm = !!this.vidN; (this.iag ||= new IaFX(this.gl, this)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'palp') { (this.palp ||= new Palpito(this.gl, this)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'mate') { (this.mate ||= new MateriaFX(this.gl, this)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'escu') { (this.escu ||= new Esculturas(this.gl, this)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'pix2') { (this.px2 ||= new Pixel2(this.gl)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'nuev') { (this.nuv ||= new Nuevos(this.gl)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'mc') { (this.mcfx ||= new MultiCamFX(this.gl)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'apar') { (this.apar ||= new Apariciones(this.gl, this)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'cuer') { (this.cuer ||= new CuerpoFX(this.gl, this)).draw(P, W, H, t, this.outT); if (contornoOn(P) && !this.cuer.silueta(this.outT, W, H)) this.sinMate = true; return; }
    if (P.view === 'foto') { (this.f3d ||= new Foto3D(this.gl, this)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'doble') { (this.doble ||= this.nace('doble', Doble)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'rx') { if (!this.rx) this.rx = new RayosX(this.gl, this); this.rx.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'techo') { if (!this.techo) this.techo = new Techotree(this.gl, this); this.techo.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'v3d') { (this.v3d ||= this.nace('v3d', Vector3D)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'dio') { if (!this.dio) this.dio = new Diorama(this.gl, this); this.dio.places = this.places || Renderer.places || []; this.dio.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'long') { if (!this.long) this.long = new LongMovie(gl, this); this.long.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'grow') { if (!this.grow) this.grow = new Growth(gl, this); this.grow.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'face') { const f = (this.face ||= this.nace('face', FaceScan)); f.draw(P, W, H, t, this.outT); if (contornoOn(P)) mate(gl, f.target(W, H).t, W, H, this.outT); return; }
    if (P.view === 'phys') { if (!this.phys) this.phys = new Physics(gl, this); this.phys.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'mosaic') { if (!this.mosaic) this.mosaic = new Mosaic(gl, this); this.mosaic.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'spectro') { if (!this.spectro) this.spectro = new Spectrum(gl, this); this.spectro.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'synth') { if (!this.synth) this.synth = new VideoSynth(gl, this); this.synth.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'cflow') { if (!this.cflow) this.cflow = new ColorFlow(gl, this); this.cflow.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'strata') { if (!this.strata) this.strata = new Strata(gl, this); this.strata.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'flor') { (this.flower ||= this.nace('flor', Flower)).draw(P, W, H, t, this.outT); return; }
    if (P.view === 'body') { if (!this.body) this.body = new BodyFX(gl, this); this.body.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'world') { if (!this.world) this.world = new World(gl, this); this.world.items = this.worldItems || this.world.items; this.world.input = this.gameInput; this.world.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'circ') { if (!this.circ) this.circ = new Circuit(gl, this); this.circ.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'vec') { if (!this.vec) this.vec = new Vectors(gl, this); this.vec.draw(P, W, H, t, this.outT); return; }
    if (P.view === 'fluid' || P.view === 'particles') this.sim.step(P, t);
    if (P.view === 'fluid') { if (!this.sim.drawFluid(P, this.outT, W, H)) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.outT.fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); } return; }
    const pal = P.palette.flatMap(hex);
    const vAsp = this.vw / this.vh, cAsp = W / H;
    const lv = P.lv || [0, 0, 0, 0];
    if (FX_MODES[P.view]) {
      const u = this.pFx.u; gl.useProgram(this.pFx.p); gl.disable(gl.BLEND);
      this.bind(0, this.video, u.V); this.bind(1, this.grid.t, u.G); this.bind(2, this.atlas, u.A);
      gl.uniform1f(u.mirror, P.mirror ? 1 : 0); gl.uniform3fv(u.pal, pal); gl.uniform2f(u.res, W, H); gl.uniform2f(u.gsz, this.grid.w, this.grid.h);
      gl.uniform1f(u.t, t); gl.uniform4fv(u.fit, this.coverFit(W, H)); gl.uniform1i(u.mode, FX_MODES[P.view]); gl.uniform4fv(u.lv, lv);
      const dpr = H / Math.max(1, gl.canvas.clientHeight || H);
      gl.uniform1f(u.cell, P.cell * dpr); gl.uniform1f(u.amt, P.sep); gl.uniform1f(u.cut, P.cut); gl.uniform1f(u.sparkle, P.sparkle);
      gl.uniform1f(u.flow, P.swirl + 0.5); gl.uniform1f(u.expl, P.expl + 0.0); gl.uniform1f(u.bright, P.bright); gl.uniform1f(u.realMix, P.realMix);
      gl.uniform1f(u.detail, P.detail); gl.uniform1f(u.scan, P.scan); gl.uniform1f(u.edgeGlow, P.edgeGlow); gl.uniform1f(u.exposure, P.exposure);
      gl.uniform1f(u.wave, P.wave); gl.uniform1f(u.waveFreq, P.waveFreq); gl.uniform1f(u.jitter, P.jitter);
      this.quad(this.pFx, this.outT, W, H); return;
    }
    if (P.view === 'depth' || P.view === 'camera') {
      const u = this.pPresent.u; gl.useProgram(this.pPresent.p); gl.disable(gl.BLEND);
      const G = P.view === 'depth' ? this.grid.t : this.video; this.bind(0, G, u.G); this.bind(1, this.video, u.V); this.bind(2, G, u.S);   // la cámara tal cual no mira la distancia
      let fw = 1, fh = 1; if (vAsp > cAsp) fh = cAsp / vAsp; else fw = vAsp / cAsp;
      gl.uniform4f(u.fit, (1 - fw) / 2, (1 - fh) / 2, fw, fh); gl.uniform2f(u.res, W, H);
      gl.uniform1i(u.mode, P.view === 'depth' ? 1 : 2); gl.uniform3fv(u.pal, pal); gl.uniform1f(u.mirror, P.mirror ? 1 : 0);
      this.quad(this.pPresent, this.outT, W, H); return;
    }
    this.ensureScene(W, H);
    const src = this.scene[this.si], dst = this.scene[1 - this.si]; this.si = 1 - this.si;
    gl.disable(gl.BLEND);
    gl.useProgram(this.pFade.p); this.bind(0, src.t, this.pFade.u.S); gl.uniform1f(this.pFade.u.decay, P.trail);
    this.quad(this.pFade, dst, W, H);
    if (P.scan > 0 && P.view === 'voxel') {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      const su = this.pScan.u; gl.useProgram(this.pScan.p); gl.uniform2f(su.res, W, H); gl.uniform1f(su.t, t); gl.uniform1f(su.scan, P.scan);
      gl.uniform1f(su.cell, P.cell * H / Math.max(1, gl.canvas.clientHeight || H)); gl.uniform3fv(su.col, hex(P.palette[2]));
      this.quad(this.pScan, dst, W, H); gl.disable(gl.BLEND);
    }
    // cámara virtual
    const fov = (P.fov || 40) * Math.PI / 180, half = Math.tan(fov / 2);
    const fitH = Math.max(0.5, 0.5 * vAsp / cAsp);
    const dist = (fitH / half) * 1.08 / P.zoom;
    const yaw = (P.rotate + P.orbitAmp * Math.sin(t * P.orbitSpeed)) * Math.PI / 180;
    const pitch = (P.tilt + P.orbitAmp * 0.35 * Math.sin(t * P.orbitSpeed * 0.73 + 1.3)) * Math.PI / 180;
    const mvp = mul(persp(fov, cAsp, 0.05, 50), mul(trans(0, 0, -dist), mul(rotX(pitch), rotY(yaw))));
    gl.bindVertexArray(this.vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, W, H);
    if (P.view === 'particles') {
      this.sim.drawParticles(P, dst, W, H, t);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
    } else if (P.view === 'lines') {
      const u = this.pLines.u; gl.useProgram(this.pLines.p);
      this.bind(0, this.grid.t, u.G); this.bind(1, this.video, u.V);
      const rows = Math.round(40 + 160 * P.density), segs = 360;
      gl.uniform1i(u.rows, rows); gl.uniform1i(u.segs, segs); gl.uniformMatrix4fv(u.mvp, false, mvp);
      gl.uniform1f(u.mirror, P.mirror ? 1 : 0); gl.uniform3fv(u.pal, pal); gl.uniform4fv(u.lv, lv);
      gl.uniform1f(u.sep, P.sep); gl.uniform1f(u.lumAmt, P.detail); gl.uniform1f(u.cut, P.cut); gl.uniform1f(u.aspect, vAsp);
      gl.uniform1f(u.scan, P.scan); gl.uniform1f(u.edgeGlow, P.edgeGlow); gl.uniform1f(u.realMix, P.realMix); gl.uniform1f(u.expl, P.expl); gl.uniform1f(u.t, t);
      gl.uniform1f(u.bright, P.bright * 0.6); this.luzU(u, P, t); gl.uniform1f(u.wave, P.wave); gl.uniform1f(u.waveFreq, P.waveFreq); gl.uniform1f(u.jitter, P.jitter);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.drawArrays(gl.LINES, 0, rows * segs * 2);
    } else if (P.view === 'voxel') {
      const u = this.pVox.u; gl.useProgram(this.pVox.p);
      this.bind(0, this.grid.t, u.G); this.bind(1, this.video, u.V);
      const long = Math.round(30 + 90 * P.density); const vg = vAsp >= 1 ? [long, Math.max(4, Math.round(long / vAsp))] : [Math.max(4, Math.round(long * vAsp)), long];
      gl.uniform2i(u.vgrid, vg[0], vg[1]); gl.uniformMatrix4fv(u.mvp, false, mvp);
      gl.uniform1f(u.mirror, P.mirror ? 1 : 0); gl.uniform3fv(u.pal, pal); gl.uniform4fv(u.lv, lv);
      gl.uniform1f(u.sep, P.sep); gl.uniform1f(u.cut, P.cut); gl.uniform1f(u.aspect, vAsp); gl.uniform1f(u.realMix, P.realMix);
      gl.uniform1f(u.bright, P.bright * 0.5); gl.uniform1f(u.gap, 0.12); gl.uniform1f(u.expl, P.expl); gl.uniform1f(u.t, t); gl.uniform1f(u.wave, P.wave); gl.uniform1f(u.waveFreq, P.waveFreq); gl.uniform1f(u.jitter, P.jitter);
      // la profundidad se resuelve con un búfer de profundidad propio
      if (!this.depthRB || this.depthRB.w !== W || this.depthRB.h !== H) {
        if (this.depthRB) gl.deleteRenderbuffer(this.depthRB.rb);
        const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H);
        this.depthRB = { rb, w: W, h: H };
      }
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depthRB.rb);
      gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, vg[0] * vg[1]);
      gl.disable(gl.DEPTH_TEST);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, null);
    } else {
      const u = this.pPts.u; gl.useProgram(this.pPts.p);
      this.bind(0, this.grid.t, u.G); this.bind(1, this.video, u.V);
      gl.uniform2i(u.grid, this.grid.w, this.grid.h); gl.uniformMatrix4fv(u.mvp, false, mvp);
      gl.uniform1f(u.sep, P.sep); gl.uniform1f(u.psize, P.size); gl.uniform1f(u.cut, P.cut); gl.uniform1f(u.edge, P.edge >= 0.99 ? 99 : 0.15 + P.edge * 2.5);
      gl.uniform1f(u.expl, P.expl); gl.uniform1f(u.time, t); gl.uniform1f(u.aspect, vAsp); gl.uniform1f(u.realMix, P.realMix);
      gl.uniform1f(u.detail, P.detail); gl.uniform1f(u.sparkle, P.sparkle); gl.uniform1f(u.bright, P.bright * 0.9 * (520 / (160 + 360 * P.density))); this.luzU(u, P, t);
      gl.uniform1f(u.fog, P.fog); gl.uniform1f(u.viewH, H); gl.uniform1f(u.mirror, P.mirror ? 1 : 0); gl.uniform1f(u.swirl, P.swirl);
      gl.uniform3fv(u.pal, pal); gl.uniform1f(u.wave, P.wave); gl.uniform1f(u.waveFreq, P.waveFreq); gl.uniform1f(u.jitter, P.jitter);
      if (P.blend === 'normal') { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); } else { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); }
      gl.drawArrays(gl.POINTS, 0, this.grid.w * this.grid.h);
    }
    gl.disable(gl.BLEND);
    const pu = this.pPresent.u; gl.useProgram(this.pPresent.p);
    this.bind(0, dst.t, pu.S); this.bind(1, this.grid.t, pu.G); this.bind(2, this.video, pu.V);
    gl.uniform2f(pu.res, W, H); gl.uniform1f(pu.exposure, P.exposure); gl.uniform1i(pu.mode, 0); gl.uniform3fv(pu.pal, pal);
    this.quad(this.pPresent, this.outT, W, H);
  }
}
