// Efectos adicionales: pantalla completa 2D (escultura, Kinect, mosaico, líquido, puntos, código),
// líneas tipo Rutt-Etra y vóxeles extruidos.
const HEAD = `#version 300 es
precision highp float; precision highp int;`;

const COMMON = `
uniform sampler2D V; uniform sampler2D G; uniform float mirror; uniform vec3 pal[4];
float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 palette(float t){ t = clamp(t, 0.0, 1.0) * 3.0;
  return t < 1.0 ? mix(pal[0], pal[1], t) : t < 2.0 ? mix(pal[1], pal[2], t - 1.0) : mix(pal[2], pal[3], t - 2.0); }
float prox(vec2 q){ return texture(G, q).r; }
vec3 vcol(vec2 q){ if (mirror > 0.5) q.x = 1.0 - q.x; return texture(V, q).rgb; }
float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
`;

// ---------- efectos a pantalla completa ----------
import { VIAJA } from './luces.js';
export const FS_FX = HEAD + COMMON + `
uniform sampler2D A; uniform vec2 res; uniform vec2 gsz; uniform float t; uniform vec4 fit; uniform int mode;
uniform vec4 lv; uniform float cell, amt, cut, sparkle, flow, expl, bright, realMix, detail, scan, edgeGlow, exposure, wave, waveFreq, jitter, corta;
out vec4 o;
vec2 toQ(vec2 uv){
  uv.x += sin(uv.y * waveFreq * 6.2832 + t * 3.0) * wave * 0.03;
  uv.y += cos(uv.x * waveFreq * 4.0 + t * 2.3) * wave * 0.02;
  if (jitter > 0.0) uv += (vec2(h2(floor(uv * 12.0) + floor(t * 20.0)), h2(floor(uv * 12.0) + 5.0 + floor(t * 20.0))) - 0.5) * jitter * 0.03;
  vec2 q = (uv - fit.xy) / fit.zw; q.y = 1.0 - q.y; return q; }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
vec3 normalAt(vec2 q, float k){
  vec2 e = 1.5 / gsz;
  float l = prox(q - vec2(e.x, 0.0)) + luma(vcol(q - vec2(e.x, 0.0))) * detail * 0.25;
  float r = prox(q + vec2(e.x, 0.0)) + luma(vcol(q + vec2(e.x, 0.0))) * detail * 0.25;
  float d = prox(q - vec2(0.0, e.y)) + luma(vcol(q - vec2(0.0, e.y))) * detail * 0.25;
  float u = prox(q + vec2(0.0, e.y)) + luma(vcol(q + vec2(0.0, e.y))) * detail * 0.25;
  return normalize(vec3((l - r) * k, (u - d) * k, 1.0));
}
float rbox(vec2 p, vec2 b, float r){ vec2 d = abs(p) - b + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
void main(){
  vec2 px = gl_FragCoord.xy; vec2 uv = px / res; vec3 c = vec3(0);
  float kick = lv.w, low = lv.x, mid = lv.y, high = lv.z;
  if (mode == 3) { // ESCULTURA: relieve iluminado como mármol, niebla de color al fondo
    vec2 q = toQ(uv); float p = prox(q);
    vec3 n = normalAt(q, 6.0 + amt * 30.0);
    vec3 L = normalize(vec3(-0.45, 0.55, 0.75));
    float dif = max(dot(n, L), 0.0), spe = pow(max(dot(reflect(-L, n), vec3(0, 0, 1)), 0.0), 28.0), rim = pow(1.0 - n.z, 2.0);
    vec3 base = mix(pal[2], pal[3], dif);
    c = base * (0.22 + 0.95 * dif) + spe * 0.55 + rim * pal[1] * 0.8;
    float near = smoothstep(cut, cut + 0.35, p);
    c = mix(pal[0] * (0.6 + 0.6 * low), c, near);
  } else if (mode == 4) { // KINECT: blanco cerca, azul medio, negro lejos; con el golpe se rompe en grano
    float g = expl * kick;
    vec2 cellp = floor(px / 2.0);
    vec2 jit = (vec2(h2(cellp + floor(t * 30.0)), h2(cellp.yx + 3.1 + floor(t * 30.0))) - 0.5) * g * 0.12;
    vec2 q = toQ(uv + jit); float p = prox(q);
    float k = smoothstep(cut, cut + 0.02, p);
    float tt = clamp((p - cut) / max(1.0 - cut, 0.05), 0.0, 1.0);
    vec3 n = normalAt(q, 10.0 + amt * 20.0);
    float dif = 0.65 + 0.35 * max(dot(n, normalize(vec3(-0.3, 0.4, 0.85))), 0.0);
    c = palette(tt) * dif * k;
    if (g > 0.01) { float s = h2(px + floor(t * 60.0)); c *= s < g * 0.7 ? 0.0 : (s > 1.0 - g * 0.25 ? 1.8 : 1.0); }
  } else if (mode == 5) { // MOSAICO DE BARRAS: piezas redondeadas horizontales que se desplazan
    float ch = max(3.0, cell), cw = ch * 2.6;
    float row = floor(px.y / ch);
    float off = (sin(row * 0.37 + t * 1.3) * 0.5 + 0.5) * amt * 40.0;
    float gr = h2(vec2(row, floor(t * 8.0)));
    bool glitch = gr < 0.05 + 0.5 * kick * expl;
    if (glitch) off += (h2(vec2(row, floor(t * 12.0) + 9.0)) - 0.5) * 260.0 * (0.3 + expl);
    float w = glitch ? cw * 5.0 : cw;
    vec2 p2 = vec2(px.x + off, px.y);
    vec2 id = vec2(floor(p2.x / w), row);
    vec2 cen = (id + 0.5) * vec2(w, ch) - vec2(off, 0.0);
    vec2 q = toQ(cen / res); float p = prox(q);
    vec3 col = vcol(q);
    vec2 loc = (fract(p2 / vec2(w, ch)) - 0.5) * vec2(w, ch);
    float m = 1.0 - smoothstep(-0.5, 0.5, rbox(loc, vec2(w, ch) * 0.5 - vec2(1.2, 1.0), ch * 0.35));
    vec3 tint = palette(p) * (0.4 + 1.4 * luma(col));
    c = mix(tint, col * 1.2, realMix) * m * (0.25 + 0.75 * smoothstep(cut, cut + 0.1, p) + 0.0);
    c *= 0.85 + 0.3 * high;
  } else if (mode == 6) { // ROSTRO LÍQUIDO: persona en tiras verticales sobre un fluido iridiscente
    vec2 q0 = toQ(uv); float p = prox(q0);
    float m = smoothstep(cut, cut + 0.06, p);
    float sw = max(2.0, cell * 0.5);
    vec2 cq = vec2((floor(px.x / sw) + 0.5) * sw, (floor(px.y / (sw * 1.6)) + 0.5) * sw * 1.6);
    vec3 pc = vcol(toQ(cq / res));
    float stripe = smoothstep(0.0, 0.18, fract(px.x / sw)) * smoothstep(1.0, 0.82, fract(px.x / sw));
    vec2 fp = uv * vec2(res.x / res.y, 1.0) * 2.2;
    float tt = t * (0.08 + 0.25 * flow) ;
    vec2 wv = vec2(fbm(fp + vec2(tt, -tt)), fbm(fp + vec2(5.2 - tt, 1.3 + tt)));
    float f = fbm(fp + wv * (2.0 + 2.0 * mid) + tt);
    vec3 bg = palette(f) * (0.5 + 1.2 * pow(f, 3.0) * (1.0 + 2.0 * low));
    bg += pal[3] * smoothstep(0.62, 0.75, f) * 0.6;
    float bgStripe = 0.75 + 0.25 * stripe;
    c = mix(bg * bgStripe, pc * 1.25 * stripe, m);
  } else if (mode == 7) { // MATRIZ DE PUNTOS: glifos verticales blancos según el brillo
    float ch = max(4.0, cell), cw = ch * 0.62;
    vec2 id = floor(px / vec2(cw, ch)); vec2 cen = (id + 0.5) * vec2(cw, ch);
    vec2 q = toQ(cen / res); float p = prox(q);
    float b = luma(vcol(q)) * smoothstep(cut, cut + 0.05, p);
    b = pow(b, 0.8) * (0.8 + 0.4 * low);
    vec2 loc = (px - cen) / vec2(cw, ch);
    float bar = 1.0 - smoothstep(0.08, 0.14, abs(loc.x));
    float len = 0.1 + 0.38 * b;
    float glyph = b < 0.25 ? (1.0 - smoothstep(0.08, 0.13, length(vec2(loc.x, abs(loc.y) - 0.22)))) : bar * (1.0 - smoothstep(len, len + 0.04, abs(loc.y)));
    c = vec3(glyph * (0.25 + b * 1.3));
  } else if (mode == 8) { // CÓDIGO VIVO: caracteres que forman las figuras
    float ch = max(6.0, cell), cw = ch * 0.6;
    float colI = floor(px.x / cw);
    float fall = t * (0.6 + 2.0 * flow) * (0.5 + h1(colI)) * ch;
    vec2 pp = vec2(px.x, px.y + fall * (1.0 - 0.0));
    vec2 id = floor(pp / vec2(cw, ch)); vec2 loc = fract(pp / vec2(cw, ch));
    vec2 cen = (id + 0.5) * vec2(cw, ch) - vec2(0.0, fall);
    vec2 q = toQ(cen / res); float p = prox(q);
    float m = smoothstep(cut, cut + 0.06, p);
    float b = luma(vcol(q));
    float rate = 2.0 + 10.0 * high;
    float gi = floor(h2(id + floor(t * rate * (0.3 + h2(id)))) * 64.0);
    vec2 auv = (vec2(mod(gi, 16.0), floor(gi / 16.0)) + vec2(loc.x, loc.y)) / vec2(16.0, 4.0);
    float gl = texture(A, auv).r;
    float bgv = step(0.82, h2(id + 0.37)) * 0.18;
    float v = m * (0.25 + 1.3 * b) + bgv * (1.0 - m);
    c = mix(pal[1], pal[3], clamp(v * m, 0.0, 1.0)) * gl * v * 1.6;
  }
  if (h2(px + t) > 1.0 - sparkle) c *= 3.0;
  if (corta > 0.5) c *= smoothstep(0.004, 0.02, prox(toQ(uv)));   // con el foco de la cámara puesto, lo recortado es negro (estos presets pintan también lo lejano)
  o = vec4(1.0 - exp(-c * bright * exposure * 1.3), 1.0);
}`;

// ---------- líneas tipo Rutt-Etra (gl.LINES) ----------
export const VS_LINES = HEAD + COMMON + `
uniform int rows, segs; uniform mat4 mvp; uniform float sep, lumAmt, cut, aspect, scan, edgeGlow, realMix, expl, t, bright, wave, waveFreq, jitter, luz, lph;
uniform vec4 lv;
out vec3 vCol; out float vA;
${VIAJA}
void main(){
  int id = gl_VertexID; int row = id / (2 * segs); int seg = (id / 2) % segs; int e = id % 2;
  float x = (float(seg + e) + 0.5) / float(segs + 1); float y = (float(row) + 0.5) / float(rows);
  vec2 q = vec2(x, y);
  float p = prox(q); vec3 c = vcol(q); float l = luma(c);
  float g = abs(prox(q + vec2(0.004, 0.0)) - prox(q - vec2(0.004, 0.0))) + abs(prox(q + vec2(0.0, 0.004)) - prox(q - vec2(0.0, 0.004)));
  float on = step(cut, p);
  float dz = on * (p - 0.5) * sep;
  float dy = on * (l * lumAmt + p * 0.25) * 0.09;
  vec3 pos = vec3((x - 0.5) * aspect, 0.5 - y + dy, dz);
  if (expl > 0.0) pos.y += (h1(float(row) + floor(t * 20.0)) - 0.5) * expl * lv.w * 0.15;
  pos.z += wave * sin(x * waveFreq * 6.2832 + t * 3.0) * 0.12; pos.y += wave * sin(x * waveFreq * 3.0 - t * 2.0 + float(row) * 0.2) * 0.02;
  if (jitter > 0.0) pos.y += (h1(float(row) * 3.1 + floor(t * 30.0)) - 0.5) * jitter * 0.04;
  gl_Position = mvp * vec4(pos, 1.0);
  vec3 col = mix(palette(p) * (0.35 + 1.2 * l), c * 1.3, realMix);
  col *= 1.0 + edgeGlow * min(g * 25.0, 3.0);
  float lz = luz <= 0.0 ? 0.0 : luz * viaja(float(row), row % 2 == 0 ? x : 1.0 - x, lph, 2.0, 0.008);   // luces que recorren cada línea
  vCol = (col * (luz > 0.0 ? 0.6 : 1.0) + mix(col / max(0.2, max(col.r, max(col.g, col.b))), vec3(1.0), 0.4) * lz * 2.2) * bright * mix(scan * 0.35, 1.0, on); vA = max(on, scan);
}`;
export const FS_LINES = HEAD + `
in vec3 vCol; in float vA; out vec4 o;
void main(){ if (vA < 0.01) discard; o = vec4(vCol * vA, 1.0); }`;

// ---------- vóxeles extruidos (cubos instanciados) ----------
export const VS_VOX = HEAD + COMMON + `
uniform ivec2 vgrid; uniform mat4 mvp; uniform float sep, cut, aspect, realMix, bright, gap, expl, t, wave, waveFreq, jitter;
uniform vec4 lv;
out vec3 vCol; out float vA;
const vec3 CV[8] = vec3[8](vec3(-1,-1,-1), vec3(1,-1,-1), vec3(1,1,-1), vec3(-1,1,-1), vec3(-1,-1,1), vec3(1,-1,1), vec3(1,1,1), vec3(-1,1,1));
const int CI[36] = int[36](4,5,6, 4,6,7, 0,3,2, 0,2,1, 0,4,7, 0,7,3, 1,2,6, 1,6,5, 3,7,6, 3,6,2, 0,1,5, 0,5,4);
const float SH[6] = float[6](1.0, 0.25, 0.55, 0.55, 0.8, 0.4);
void main(){
  int inst = gl_InstanceID; int gx = inst % vgrid.x; int gy = inst / vgrid.x;
  vec2 q = (vec2(gx, gy) + 0.5) / vec2(vgrid);
  float p = prox(q); vec3 c = vcol(q);
  if (p < cut) { gl_Position = vec4(9, 9, 9, 1); vCol = vec3(0); vA = 0.0; return; }
  vec3 v = CV[CI[gl_VertexID]];
  vec2 hs = vec2(aspect / float(vgrid.x), 1.0 / float(vgrid.y)) * 0.5 * (1.0 - gap);
  float depth = 0.01 + p * sep * 0.5;
  vec3 pos = vec3((q.x - 0.5) * aspect + v.x * hs.x, 0.5 - q.y + v.y * hs.y, (p - 0.5) * sep * 0.5 + (v.z * 0.5 - 0.5) * depth);
  if (expl > 0.0) pos += (vec3(h1(float(inst)), h1(float(inst) + 3.3), h1(float(inst) + 7.7)) - 0.5) * expl * lv.w * 0.3;
  pos.z += wave * sin(q.x * waveFreq * 6.2832 + t * 3.0) * 0.12;
  if (jitter > 0.0) pos.z += (h1(float(inst) + floor(t * 30.0)) - 0.5) * jitter * 0.1;
  gl_Position = mvp * vec4(pos, 1.0);
  float shade = SH[gl_VertexID / 6];
  vec3 col = mix(palette(p) * (0.3 + 1.3 * luma(c)), c * 1.2, realMix);
  vCol = col * shade * bright; vA = 1.0;
}`;
export const FS_VOX = HEAD + `
in vec3 vCol; in float vA; out vec4 o;
void main(){ if (vA < 0.5) discard; o = vec4(vCol, 1.0); }`;

// líneas de fondo horizontales discontinuas (como en la referencia de vóxeles)
export const FS_SCAN = HEAD + `
uniform vec2 res; uniform float t, scan, cell; uniform vec3 col; out vec4 o;
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){ vec2 px = gl_FragCoord.xy; float sp = max(8.0, cell * 3.0);
  float y = px.y + sin(px.x * 0.004 + t * 0.6) * 6.0;
  float line = 1.0 - smoothstep(0.0, 1.2, abs(mod(y, sp) - sp * 0.5));
  float dash = step(0.35, h2(vec2(floor(px.x / 28.0), floor(y / sp))));
  o = vec4(col * line * dash * scan * 0.5, 1.0); }`;

// atlas de caracteres para el efecto de código (16×4 glifos)
export function makeGlyphAtlas(gl) {
  const chars = '{}()[];=+-*/<>.,:_#&|!?%$@0123456789abcdefgnprstuvxyzABCDEFHKMNRX';
  const cw = 32, chh = 48, cv = document.createElement('canvas'); cv.width = cw * 16; cv.height = chh * 4;
  const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#fff'; g.font = 'bold 40px ui-monospace, "Cascadia Mono", Consolas, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 64; i++) g.fillText(chars[i % chars.length], (i % 16) * cw + cw / 2, Math.floor(i / 16) * chh + chh / 2 + 2);
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
