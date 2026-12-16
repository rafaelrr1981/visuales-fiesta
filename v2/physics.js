// FÍSICA: seis motores de simulación en la GPU (y uno en la CPU) que clonan siete vídeos de movimiento físico.
//  memb    membranas: reacción-difusión (Gray-Scott) con difusión anisótropa radial, ríos lisos, esquirlas, fibras y vainas
//  pits    erosión: picaduras de reacción-difusión en un frente que avanza, relieve con luz rasante y sombras largas
//  coral   coral: relieve radial en coordenadas log-polares con zoom infinito, profundidad de campo y grano
//  springs muelles: red de nódulos unidos por muelles helicoidales, simulada con física real (Verlet) en 3D
//  fur     pelo magnético: limaduras alineadas con el campo de polos que se mueven (LIC), basculante (tilt-shift)
//  cloth   tela: tejido arrugado en penumbra, pliegues que se mueven y purpurina que centellea
import { compile, FULLSCREEN_VS } from './depth.js';

const HEAD = `#version 300 es
precision highp float; precision highp int;
float h1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
float h2(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 h22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), u.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p){ float a = 0.0, w = 0.5; for (int i = 0; i < 5; i++) { a += w * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.1; w *= 0.5; } return a; }
vec2 rot(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
uniform sampler2D V; uniform vec4 fit; uniform float mirror;
vec3 camAt(vec2 uv){ vec2 q = (uv - fit.xy) / fit.zw; q.y = 1.0 - q.y; if (mirror > 0.5) q.x = 1.0 - q.x; return texture(V, clamp(q, 0.0, 1.0)).rgb; }
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
`;

// ===================================================================== MEMBRANAS / EROSIÓN (reacción-difusión)
const FS_RD_INIT = HEAD + `
uniform vec2 res; uniform float seed, dens, full;
out vec4 o;
void main(){
  vec2 c = gl_FragCoord.xy; float v = 0.0;
  if (full > 0.5) { float n = vn(c * 0.35 + seed); v = n > 0.45 ? 0.3 + 0.1 * h2(c + seed) : 0.0; o = vec4(1.0 - v * 1.6, v, 0.0, 1.0); return; }
  vec2 g = floor(c / 9.0); if (h2(g + seed) < dens) { vec2 ctr = (g + 0.2 + 0.6 * h22(g + seed * 1.7)) * 9.0; if (length(c - ctr) < 3.5) v = 0.5; }
  v += 0.04 * step(0.985, h2(c + seed * 3.0));
  o = vec4(1.0 - v, v, 0.0, 1.0);
}`;
// paso de Gray-Scott con difusión anisótropa (las células se estiran en radial alrededor de los atractores)
const FS_RD = HEAD + `
uniform sampler2D S; uniform vec2 res; uniform float dsc, t, Fa, Ka, Fb, Kb, aniso, swirl, rivAmt, rivScale, rivSpeed, aspect, camAmt, front, frontScale, frontSpeed, mode;
uniform vec4 att[3]; uniform vec4 inj;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / res, px = 1.0 / res;
  vec4 c = texture(S, uv);
  // dirección local: radial a los atractores (o el flujo del ruido lejos de ellos)
  vec2 dir = vec2(0.0); float wsum = 0.0;
  for (int i = 0; i < 3; i++) { vec2 d = (uv - att[i].xy) * vec2(aspect, 1.0); float r = length(d) + 1e-4;
    float w = att[i].z * exp(-r / max(0.02, att[i].w)); dir += normalize(d) * w; wsum += w; }
  float th = fbm(uv * vec2(aspect, 1.0) * 2.0 + t * 0.01) * 6.2832; vec2 nd = vec2(cos(th), sin(th));
  float an = aniso * clamp(wsum, 0.0, 1.0);
  dir = length(dir) > 1e-3 ? normalize(dir) : nd; dir = normalize(mix(dir, vec2(-dir.y, dir.x), swirl * 0.5));
  vec2 er = dir * px, et = vec2(-dir.y, dir.x) * px;
  vec4 a1 = texture(S, uv + er), a2 = texture(S, uv - er), b1 = texture(S, uv + et), b2 = texture(S, uv - et);
  vec2 Lr = a1.xy + a2.xy - 2.0 * c.xy, Lt = b1.xy + b2.xy - 2.0 * c.xy;
  float U = c.x, Vv = c.y;
  float lapU = Lr.x + Lt.x, lapV = (1.0 + an) * Lr.y + (1.0 - an) * Lt.y;
  // mapa de parámetros: patrón (A) o zona lisa (B) según los ríos / el frente
  float m = 0.0;
  if (mode < 0.5) { float rv = fbm(uv * vec2(aspect, 1.0) * rivScale + vec2(t * rivSpeed, -t * rivSpeed * 0.6)); m = smoothstep(0.03, 0.0, abs(rv - 0.5) - rivAmt * 0.09); }
  else { float fr = fbm(uv * vec2(aspect, 1.0) * frontScale + vec2(t * frontSpeed * 0.7, t * frontSpeed)); m = 1.0 - smoothstep(front - 0.02, front + 0.02, fr); }
  float F = mix(Fa, Fb, m) + mode * (vn(uv * vec2(aspect, 1.0) * 30.0) - 0.5) * 0.004, K = mix(Ka, Kb, m);
  float uvv = U * Vv * Vv;
  float nU = U + (0.2097 * dsc * lapU - uvv + F * (1.0 - U));
  float nV = Vv + (0.105 * dsc * lapV + uvv - (F + K) * Vv);
  // inyecciones: golpe de bombo y cámara
  if (inj.z > 0.0) { float d = length((uv - inj.xy) * vec2(aspect, 1.0)); if (d < inj.z) { nV = max(nV, 0.45 * inj.w); nU = min(nU, 0.55); } }
  if (camAmt > 0.0) { float L = lum(camAt(uv)); float e = smoothstep(0.55, 0.8, L) * camAmt; nV = mix(nV, max(nV, 0.3), e * 0.15); }
  o = vec4(clamp(nU, 0.0, 1.0), clamp(nV, 0.0, 1.0), m, 1.0);
}`;
const FS_ME_OUT = HEAD + `
uniform sampler2D S; uniform vec2 res, sres; uniform float t, aspect, wallC, wallW, glow, haze, grain, inv, fiber, shards, gain, gamma, rivAmt, rivScale, rivSpeed;
uniform vec4 att[3]; uniform vec4 pod[6]; uniform vec4 podS[6]; uniform float nPod, podGlow;
out vec4 o;
float sdTri(vec2 p, float r){ const float k = 1.7320508; p.x = abs(p.x) - r; p.y = p.y + r / k; if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0; p.x -= clamp(p.x, -2.0 * r, 0.0); return -length(p) * sign(p.y); }
float river(vec2 uv){ float rv = fbm(uv * vec2(aspect, 1.0) * rivScale + vec2(t * rivSpeed, -t * rivSpeed * 0.6)); return abs(rv - 0.5); }
void main(){
  vec2 uv = gl_FragCoord.xy / res; float v = texture(S, uv).y;
  // venas: el núcleo de cada gusano de la reacción-difusión, fino y brillante
  vec2 tx = 1.0 / sres; float gx = texture(S, uv + vec2(tx.x, 0.0)).y - texture(S, uv - vec2(tx.x, 0.0)).y, gy = texture(S, uv + vec2(0.0, tx.y)).y - texture(S, uv - vec2(0.0, tx.y)).y;
  float g = length(vec2(gx, gy)) * 0.5 + 1e-4;                 // pendiente por texel de simulación
  float dpx = abs(v - wallC) / g * (res.x / sres.x);           // distancia al contorno en píxeles de pantalla
  float bz = smoothstep(0.45, 0.75, fbm(uv * vec2(aspect, 1.0) * 1.6 - t * 0.015));   // zonas fuera de foco
  float ww = wallW * (1.0 + 2.5 * bz);
  float wall = exp(-dpx * dpx / (ww * ww * 400.0)) * smoothstep(0.004, 0.02, g) / (1.0 + 1.6 * bz);
  float vb = 0.0, vb2 = 0.0;
  for (int i = 0; i < 8; i++) { float a = float(i) * 0.785 + 0.39; vec2 dd = vec2(cos(a), sin(a)) / sres;
    vb += texture(S, uv + dd * 3.0).y; vb2 += texture(S, uv + dd * 9.0 * (1.0 + float(i & 1))).y; } vb /= 8.0; vb2 /= 8.0;
  wall *= 0.12 + 0.88 * smoothstep(0.2, 0.8, vn(uv * vec2(aspect, 1.0) * 40.0 + t * 0.05)) * (0.5 + 0.5 * vn(uv * vec2(aspect, 1.0) * 6.0 - t * 0.02));
  float c = wall * 0.9 + glow * 0.5 * smoothstep(0.05, 0.4, vb) * 0.5;
  if (fiber > 0.0) { float zm = smoothstep(0.5, 0.68, fbm(uv * vec2(aspect, 1.0) * 2.2 + vec2(t * 0.02, -t * 0.013))); c = mix(c, c * zm * 1.2, fiber); }
  // ríos: niebla gris con el patrón desenfocado debajo y un filo más claro
  float d = river(uv), w = rivAmt * 0.07;
  float fog = smoothstep(w + 0.035, w - 0.01, d);
  float edge = exp(-pow((d - w) / 0.012, 2.0)) * step(0.001, rivAmt);
  float fogC = haze * (0.75 + 1.1 * smoothstep(0.0, 0.35, vb2)) * (0.85 + 0.3 * fbm(uv * 7.0 + t * 0.03));
  c = mix(c, fogC + wall * 0.18, fog) + edge * haze * 0.45;
  c += haze * 0.22 * smoothstep(0.0, 0.3, vb2) * (1.0 - fog);
  // esquirlas brillantes junto al primer atractor
  if (shards > 0.0) { vec2 q = (uv - att[0].xy) * vec2(aspect, 1.0);
    for (int i = 0; i < 10; i++) { float fi = float(i); vec2 off = (h22(vec2(fi, 3.0)) - 0.5) * 0.1 + 0.006 * vec2(sin(t * 0.7 + fi), cos(t * 0.5 + fi * 2.0));
      vec2 lq = rot(q - off, t * 0.15 * (h1(fi) - 0.5) + fi); lq.y *= 1.0 + 1.5 * h1(fi * 7.0);
      float dt = sdTri(lq, 0.007 + 0.011 * h1(fi * 3.3)); c += shards * (smoothstep(0.0015, 0.0, dt) * (0.7 + 0.3 * h1(fi * 5.0)) + 0.2 * exp(-max(dt, 0.0) * 250.0)); } }
  // vainas translúcidas: elipsoide con borde de Fresnel, nervios meridianos, brillo interior y un hilo que sale de la punta
  for (int i = 0; i < 6; i++) { if (float(i) >= nPod) break; vec2 q = (uv - pod[i].xy) * vec2(aspect, 1.0); q = rot(q, -pod[i].z);
    vec2 e = q / podS[i].xy; float dd = length(e);
    float inside = smoothstep(1.0, 0.96, dd), nz = sqrt(max(0.0, 1.0 - dd * dd));
    float rim = pow(1.0 - nz, 3.0) * inside + exp(-pow((dd - 1.0) / 0.03, 2.0)) * 0.6;
    float sAcross = e.y / sqrt(max(0.02, 1.0 - e.x * e.x)), phi = asin(clamp(sAcross, -1.0, 1.0));
    float mer = pow(abs(cos(phi * podS[i].z + 0.3 * sin(e.x * 4.0 + t * 0.5))), 30.0) * inside * nz;
    float fib = vn(vec2(e.x * 3.0, phi * 30.0) + float(i) * 7.0) * inside;
    float core = exp(-pow(length((e - vec2(0.1, 0.3)) * vec2(0.8, 2.2)) * 1.4, 2.0)) * inside;
    float thread = exp(-pow(q.y / 0.0015, 2.0)) * step(podS[i].x * 0.95, q.x) * smoothstep(podS[i].x * 6.0, podS[i].x, q.x);
    c = mix(c, c * 0.35, inside * 0.7);
    c += podGlow * pod[i].w * (rim * 1.2 + mer * 0.5 + fib * 0.2 + core * 1.1 + thread * 0.8); }
  c = pow(max(c, 0.0) * gain, gamma);
  c += (h2(gl_FragCoord.xy + fract(t * 7.0) * 91.0) - 0.5) * grain;
  c = mix(c, 0.9 - c * 0.85, inv);
  o = vec4(vec3(c) * vec3(0.96, 0.98, 1.04), 1.0);
}`;
// relieve de erosión: meseta con picaduras, luz rasante, sombras largas y fibra direccional
const FS_PI_OUT = HEAD + `
uniform sampler2D S; uniform vec2 res, sres; uniform float t, aspect, depthA, lAz, lEl, shadowL, streak, rimA, base, grain, gain, blurE;
out vec4 o;
float H(vec2 uv){ vec4 s = texture(S, uv); float zone = smoothstep(0.7, 0.2, s.z); return 1.0 - depthA * zone * smoothstep(0.2, 0.06, s.y); }
void main(){
  vec2 uv = gl_FragCoord.xy / res, px = 1.0 / sres;
  float h = H(uv), hx = H(uv + vec2(px.x, 0.0)) - H(uv - vec2(px.x, 0.0)), hy = H(uv + vec2(0.0, px.y)) - H(uv - vec2(0.0, px.y));
  vec2 L2 = vec2(cos(lAz), sin(lAz)); vec3 L = normalize(vec3(L2 * cos(lEl), sin(lEl)));
  vec3 n = normalize(vec3(-hx * 6.0, -hy * 6.0, 1.0));
  float dif = max(0.0, dot(n, L));
  // sombra: se busca terreno más alto en dirección a la luz
  float sh = 0.0, tanE = tan(lEl);
  for (int i = 1; i <= 28; i++) { float k = float(i) * shadowL / 28.0; vec2 q = uv + L2 * k * vec2(1.0 / aspect, 1.0);
    float rise = H(q) - h - k * tanE * 4.0; sh = max(sh, smoothstep(0.0, 0.06, rise) * (1.0 - float(i) / 34.0)); }
  // fibra direccional (arañazos finos en la dirección de la luz) + grano
  vec2 sq = rot(uv * vec2(aspect, 1.0), -lAz);
  float fib = vn(sq * vec2(9.0, 220.0)) * 0.6 + vn(sq * vec2(30.0, 600.0)) * 0.4;
  float grit = fbm(uv * vec2(aspect, 1.0) * 60.0);
  float alb = base * (0.75 + streak * (fib - 0.5) * 0.9 + 0.35 * (grit - 0.5));
  float pit = smoothstep(0.92, 0.55, h);
  float c = alb * (0.25 + 0.95 * dif) * (1.0 - 0.85 * sh);
  c *= 1.0 - pit * 0.92;
  // borde brillante del lado iluminado de cada picadura
  float rim = smoothstep(0.02, 0.12, dot(vec2(-hx, -hy), L2) * 8.0) * smoothstep(0.98, 0.8, h) * (1.0 - pit * 0.6);
  c += rimA * rim * 0.8;
  c *= 1.0 - blurE * 0.35 * pow(abs(uv.x - 0.5) * 2.0, 3.0);
  c = c * gain + (h2(gl_FragCoord.xy + fract(t * 5.0) * 77.0) - 0.5) * grain;
  o = vec4(vec3(c) * vec3(0.97, 0.98, 1.03), 1.0);
}`;

// ===================================================================== CORAL (log-polar, zoom infinito)
const FS_CO = HEAD + `
uniform vec2 res; uniform float t, zoom, P, n0, nVar, width, sharp, twist, tilt, light, grain, stri, rough, gain, camAmt, wobble, morph;
uniform vec2 ctr;
out vec4 o;
float petals(float k){ float m = floor(morph) + k * 0.0; float sel = h1(k * 1.37 + 0.5 * floor(morph + k * 0.13));
  float n = n0 * (sel < 0.45 ? 1.0 : 2.0) + (nVar > 0.5 ? floor((h1(k * 3.1) - 0.5) * nVar * 0.5) * 2.0 : 0.0); return max(3.0, n); }
// costilla redondeada en theta (cuenta n), que se ensancha en la punta del pétalo
float rib(float th, float n, float v){
  float a = fract(th * n / 6.2832 + 0.5) - 0.5;
  float w = width * 0.5 * (0.7 + 0.6 * smoothstep(0.3, 0.8, v)) * (1.0 - 0.3 * smoothstep(0.9, 1.0, v));
  float q = a / max(0.05, w); return pow(max(0.0, 1.0 - q * q), sharp);
}
float height(vec2 q){
  float r = length(q) + 1e-5, th = atan(q.y, q.x);
  float u = log(r) + zoom; th += twist * 0.15 * u + 0.08 * wobble * sin(u * 3.0 + t * 0.2);
  float k = floor(u / P), v = u / P - k;
  float hk = rib(th, petals(k), v), hn = rib(th, petals(k + 1.0), v - 1.0 + 1.0);
  float hp = rib(th, petals(k - 1.0), 1.0);
  float bl = smoothstep(0.55, 1.0, v);                     // la costilla se bifurca hacia el anillo siguiente
  float h = mix(hk, rib(th, petals(k + 1.0), 0.2), bl * 0.85);
  h = mix(mix(hp, hk, smoothstep(0.0, 0.25, v)), h, smoothstep(0.0, 0.3, v));
  h *= 0.8 + 0.2 * sin(3.1416 * clamp(v * 0.9 + 0.1, 0.0, 1.0));   // el pétalo se hincha en medio y baja en la unión
  h += rough * (fbm(vec2(th * 4.0, u * 5.0)) - 0.5) * 0.25;
  return h;
}
void main(){
  vec2 p = (gl_FragCoord.xy - 0.5 * res) / res.y; vec2 q = p - ctr;
  q /= 1.0 + tilt * q.y;                                   // perspectiva: se ve de lado
  float r = length(q) + 1e-5;
  float e = 0.0025 * r;
  float h = height(q), hx = height(q + vec2(e, 0.0)) - h, hy = height(q + vec2(0.0, e)) - h;
  if (camAmt > 0.0) { vec2 uv = gl_FragCoord.xy / res; float L = lum(camAt(uv)); h += camAmt * L * 0.5; }
  vec3 n = normalize(vec3(-hx / e * r * 0.3, -hy / e * r * 0.3, 1.0));
  vec3 L = normalize(vec3(-0.2, 0.75, 0.6));
  float dif = max(0.0, dot(n, L)), ao = mix(0.04, 1.0, smoothstep(0.0, 0.8, h));
  float c = (0.12 + 0.88 * dif) * ao * light * 0.62;
  float tex = fbm(vec2(atan(q.y, q.x) * 9.0, (log(r) + zoom) * 14.0));
  c *= 0.82 + 0.36 * tex;
  // estrías finas en los flancos y purpurina blanca
  float slope = length(vec2(hx, hy)) / e * r;
  c += stri * 0.12 * smoothstep(0.2, 1.2, slope) * pow(abs(sin((log(r) + zoom) * 260.0 + atan(q.y, q.x) * 3.0)), 6.0) * ao;
  float sp = step(1.0 - 0.012 * grain, h2(floor(gl_FragCoord.xy * 0.75) + floor(t * 2.0) * 0.0 + floor((log(r) + zoom) * 40.0)));
  c += sp * smoothstep(0.3, 0.9, h) * 0.55 * grain;
  // el centro (anillos demasiado pequeños) se funde en una sombra
  float ringPx = r * P * res.y; c *= smoothstep(2.0, 9.0, ringPx) * 0.85 + 0.15 * smoothstep(0.5, 2.0, ringPx);
  o = vec4(vec3(c * gain) * vec3(0.96, 0.95, 1.02), r);
}`;
const FS_DOF = HEAD + `
uniform sampler2D S; uniform vec2 res, ctr; uniform float amt, focus, t, grain, vig, mode;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / res, p = (gl_FragCoord.xy - 0.5 * res) / res.y;
  float k = mode < 0.5 ? smoothstep(focus, focus + 0.55, length(p - ctr)) : smoothstep(focus, focus + 0.5, abs(uv.y - ctr.y));
  float rad = amt * k * 14.0; vec3 acc = texture(S, uv).rgb; float w = 1.0;
  if (rad > 0.5) for (int i = 0; i < 16; i++) { float a = float(i) * 2.39996, rr = sqrt((float(i) + 0.5) / 16.0) * rad;
    acc += texture(S, uv + vec2(cos(a), sin(a)) * rr / res).rgb; w += 1.0; }
  vec3 c = acc / w;
  c *= 1.0 - vig * pow(length(uv - 0.5) * 1.35, 2.5);
  c += (h2(gl_FragCoord.xy + fract(t * 9.0) * 51.0) - 0.5) * grain * 0.06;
  o = vec4(c, 1.0);
}`;

// ===================================================================== MUELLES (red 3D simulada en la CPU)
const VS_SP = `#version 300 es
precision highp float;
layout(location=0) in vec4 a0; layout(location=1) in vec4 a1;   // a0: x, y, tamaño px, z · a1: tipo, ángulo, brillo, semilla
uniform float blurK, focusZ, maxPt;
out vec4 vA; out float vBlur;
void main(){ gl_Position = vec4(a0.xy, 0.0, 1.0); float b = abs(a0.w - focusZ) * blurK; vBlur = b; gl_PointSize = min(maxPt, a0.z * (1.0 + b * 0.35)); vA = a1; }`;
const FS_SP = HEAD + `
in vec4 vA; in float vBlur; uniform float t, texA, gain;
out vec4 o;
void main(){
  vec2 pc = gl_PointCoord * 2.0 - 1.0; pc.y = -pc.y; float soft = 0.04 + vBlur * 0.25;
  if (vA.x < 0.5) {      // nódulo: disco irregular con relieve de pliegues (como una nuez o una célula)
    float ang = atan(pc.y, pc.x), sd = vA.w;
    float d = length(pc) * (1.0 + 0.11 * (vn(vec2(ang * 1.6 + sd * 10.0, sd)) - 0.5) + 0.05 * sin(ang * 3.0 + sd * 6.0));
    float a = smoothstep(1.0, 1.0 - soft * 2.5, d); if (a < 0.003) discard;
    vec3 n = vec3(pc * 0.95, sqrt(max(0.0, 1.0 - d * d)));
    vec2 tq = rot(pc, vA.y) * 2.4 + sd * 13.0;
    float wr = 1.0 - abs(vn(tq) * 2.0 - 1.0), wr2 = 1.0 - abs(vn(tq * 2.3 + 4.0) * 2.0 - 1.0);
    float fold = smoothstep(0.75, 0.98, max(wr, wr2 * 0.9));
    float dif = max(0.0, dot(normalize(n + vec3(0.0, 0.0, 0.4)), normalize(vec3(-0.3, 0.5, 0.8))));
    float c = (0.35 + 0.65 * dif) * (0.72 + 0.28 * vn(tq * 0.7)) - texA * fold * 0.3 + texA * 0.15 * smoothstep(0.85, 1.0, wr);
    c *= vA.z * gain * 1.0; float al = a * mix(1.0, 0.55, clamp(vBlur, 0.0, 1.0));
    o = vec4(vec3(c) * vec3(0.97, 0.98, 1.03) * al, al);
  } else {               // espira del muelle vista de lado: una barra corta y blanda
    vec2 q = rot(pc, -vA.y); float th = 0.11 + vBlur * 0.2;
    float a = smoothstep(0.92, 0.92 - soft * 3.0, abs(q.x)) * smoothstep(th, th * 0.35, abs(q.y)); if (a < 0.003) discard;
    float c = vA.z * gain * (0.7 + 0.3 * (1.0 - abs(q.x))); float al = a * mix(1.0, 0.5, clamp(vBlur, 0.0, 1.0));
    o = vec4(vec3(c) * al, al);
  }
}`;
const FS_FADE = HEAD + `
uniform sampler2D S; uniform vec2 res; uniform float k;
out vec4 o;
void main(){ o = vec4(texture(S, gl_FragCoord.xy / res).rgb * k, 1.0); }`;

// ===================================================================== PELO MAGNÉTICO (LIC sobre un campo de polos)
const FS_FIELD = HEAD + `
uniform vec2 res; uniform float t, aspect, tilt, turb, swirlA, camAmt, nP;
uniform vec4 poles[8];      // x, y, carga, giro
out vec4 o;
vec2 plane(vec2 uv){ vec2 s = uv * 2.0 - 1.0; return vec2(s.x * aspect, s.y) / (1.0 - tilt * s.y * 0.8); }
void main(){
  vec2 uv = gl_FragCoord.xy / res, p = plane(uv), f = vec2(0.0); float mag = 0.0;
  for (int i = 0; i < 8; i++) { if (float(i) >= nP) break; vec2 d = p - poles[i].xy; float r2 = dot(d, d) + 0.0015;
    vec2 rad = d / r2 * poles[i].z, tg = vec2(-d.y, d.x) / r2 * poles[i].w * swirlA; f += rad + tg; mag += 1.0 / (r2 * 18.0 + 1.0); }
  // turbulencia de fondo (rizo del ruido)
  float e = 0.02; vec2 qn = p * 2.4 + t * 0.03;
  float n0 = fbm(qn), nx = fbm(qn + vec2(e, 0.0)), ny = fbm(qn + vec2(0.0, e));
  f += vec2(ny - n0, -(nx - n0)) / e * turb * 0.35;
  if (camAmt > 0.0) { vec2 px = 2.0 / res; float a = lum(camAt(uv + vec2(px.x, 0.0))) - lum(camAt(uv - vec2(px.x, 0.0))), b = lum(camAt(uv + vec2(0.0, px.y))) - lum(camAt(uv - vec2(0.0, px.y)));
    f += vec2(-b, a) * camAmt * 25.0; mag += length(vec2(a, b)) * camAmt * 6.0; }
  float L = length(f) + 1e-5;
  o = vec4(f / L * 0.5 + 0.5, clamp(mag, 0.0, 1.0), clamp(L * 0.05, 0.0, 1.0));
}`;
const FS_LIC = HEAD + `
uniform sampler2D Fd, N; uniform vec2 res; uniform float t, aspect, tilt, len, dens, nP, dash, holeR, haze, gain, flow, contrast;
uniform vec4 poles[8]; uniform vec4 links[4]; uniform float nL;
out vec4 o;
vec2 plane(vec2 uv){ vec2 s = uv * 2.0 - 1.0; return vec2(s.x * aspect, s.y) / (1.0 - tilt * s.y * 0.8); }
float nz(vec2 uv){ vec2 p = plane(uv); return texture(N, p * dens + vec2(0.0, t * flow)).r; }
void main(){
  vec2 uv = gl_FragCoord.xy / res; vec4 F = texture(Fd, uv);
  float acc = nz(uv), wsum = 1.0; float stepL = len / 20.0;
  for (int dirI = 0; dirI < 2; dirI++) { float sg = dirI == 0 ? 1.0 : -1.0; vec2 q = uv;
    for (int i = 0; i < 20; i++) { vec2 d = texture(Fd, q).xy * 2.0 - 1.0; q += sg * d * stepL * vec2(1.0 / aspect, 1.0) * (1.0 - tilt * (q.y * 2.0 - 1.0) * 0.6);
      float w = 1.0 - float(i) / 21.0; acc += nz(q) * w; wsum += w; } }
  float lic = acc / wsum;
  // contraste alto: hebras finas y brillantes sobre negro, más densas donde el campo es fuerte
  float clump = smoothstep(0.35, 0.7, fbm(plane(uv) * 1.8 + t * 0.02));
  float s = smoothstep(0.27, 0.27 + 0.13 / contrast, lic); s = s * s * 1.3;
  float strength = mix(0.08, 1.0, max(F.z * 0.8, clump));
  float c = s * strength * gain + haze * (0.15 + 0.5 * fbm(plane(uv) * 4.0 + t * 0.02)) * (1.0 - strength * 0.5);
  // núcleos oscuros con un rizo brillante y línea de puntos entre parejas de polos
  vec2 p = plane(uv);
  for (int i = 0; i < 8; i++) { if (float(i) >= nP) break; float d = length(p - poles[i].xy); c *= smoothstep(holeR * 0.3, holeR, d); c += exp(-pow((d - holeR) / (holeR * 0.3), 2.0)) * gain * 0.4; }
  for (int i = 0; i < 4; i++) { if (float(i) >= nL) break; vec2 a = links[i].xy, b = links[i].zw, ab = b - a; float h = clamp(dot(p - a, ab) / dot(ab, ab), 0.1, 0.9);
    float d = length(p - a - ab * h); float ds = step(0.4, fract(h * length(ab) * 26.0 - t * 0.5));
    c += dash * exp(-d * d / 0.00003) * ds * 0.9; }
  o = vec4(vec3(c), 1.0);
}`;

// ===================================================================== TELA
const FS_CL = HEAD + `
uniform vec2 res; uniform float t, aspect, scale, soft, amp, sharpC, warp, glit, glitSz, sheen, weave, light, gain, camAmt, speed;
out vec4 o;
float ridge(vec2 p){ float r = 1.0 - abs(vn(p) * 2.0 - 1.0); return r * r; }
float H(vec2 p){
  vec2 q = p + warp * vec2(fbm(p * 0.45 + t * speed * 0.3), fbm(p * 0.45 + 7.0 - t * speed * 0.3)) * 0.9;
  // tejido arrugado: ondas triangulares en varias direcciones (pliegues que se cruzan) → caras planas y aristas vivas
  float h = 0.0;
  for (int i = 0; i < 6; i++) { float fi = float(i);
    float a = h1(fi * 3.1) * 3.1416 + t * speed * (h1(fi * 1.7) - 0.5) * 0.5; vec2 n = vec2(cos(a), sin(a));
    float fr = 0.35 + 0.5 * h1(fi * 6.1);
    float x = dot(q, n) * fr + h1(fi * 8.3) * 5.0 + 0.25 * sin(dot(q, vec2(-n.y, n.x)) * 0.7 + fi + t * speed);
    float d = fract(x) - 0.5; float sf = soft * mix(1.0, 0.2, sharpC * step(0.3, h1(fi * 9.0)));
    h += (0.25 + 0.3 * h1(fi * 5.0)) / fr * sqrt(d * d + sf * sf); }
  h += 0.05 * ridge(q * 1.7 + 3.0) + 0.04 * ridge(q * 4.0);
  return h * amp;
}
void main(){
  vec2 uv = gl_FragCoord.xy / res, p = (uv - 0.5) * vec2(aspect, 1.0) * scale;
  float e = 0.003 * scale;
  float h = H(p), hx = H(p + vec2(e, 0.0)) - h, hy = H(p + vec2(0.0, e)) - h;
  if (camAmt > 0.0) { float L0 = lum(camAt(uv)); vec2 px = 2.0 / res; h += camAmt * L0;
    hx += camAmt * (lum(camAt(uv + vec2(px.x, 0.0))) - L0) * 0.5; hy += camAmt * (lum(camAt(uv + vec2(0.0, px.y))) - L0) * 0.5; }
  vec3 n = normalize(vec3(-hx / e * 0.9, -hy / e * 0.9, 1.0));
  vec3 L = normalize(vec3(-0.5, 0.55, 0.65)), Hh = normalize(L + vec3(0.0, 0.0, 1.0));
  float dif = max(0.0, dot(n, L));
  float lit = smoothstep(0.55, 1.0, dif);
  // superficie aterciopelada: grano fino que solo se ve donde da la luz; tejido en las caras planas
  float fine = h2(floor(gl_FragCoord.xy / max(1.0, glitSz * 0.6)));
  vec2 fd = normalize(vec2(-hy, hx) + 1e-5);
  float wv = 0.5 + 0.5 * sin(dot(p, vec2(fd.y, -fd.x)) * 520.0 / scale);
  float c = light * (0.008 + 0.3 * lit * (0.2 + 1.3 * fine * fine * fine) * (1.0 - weave * 0.4 * wv));
  c += sheen * 0.35 * pow(max(0.0, dot(n, Hh)), 30.0);
  // purpurina: puntitos con su propia normal que destellan cuando miran a la luz
  vec2 cell = floor(gl_FragCoord.xy / glitSz); vec2 rn = h22(cell) * 2.0 - 1.0;
  vec3 gn = normalize(n + vec3(rn * 0.5, 0.0));
  float g = step(0.35, h2(cell + 7.0)) * pow(max(0.0, dot(gn, Hh)), 60.0);
  vec2 f = fract(gl_FragCoord.xy / glitSz) - 0.5; g *= smoothstep(0.55, 0.05, length(f));
  c += glit * g * (0.15 + 1.6 * smoothstep(0.3, 0.8, dif));
  o = vec4(vec3(c * gain) * vec3(0.97, 0.98, 1.02), 1.0);
}`;

const ATT = 3;
function rnd(s) { let x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); }

export class Physics {
  constructor(gl, R) {
    this.gl = gl; this.R = R; gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
    this.p = {}; this.lt = 0; this.kick = 0; this.vao = gl.createVertexArray(); this.resetReq = true;
    this.att = [[0.5, 0.5, 1, 0.25, 0.01, 0.007], [0.2, 0.7, 0.7, 0.2, -0.008, 0.01], [0.8, 0.25, 0.6, 0.2, 0.006, -0.009]];
    this.pods = []; this.zoom = 0; this.morph = 0; this.poles = []; this.sp = null; this.touch = null; this.invT = 0;
  }
  prog(k, vs, fs) { return this.p[k] || (this.p[k] = compile(this.gl, vs, fs)); }
  T(key, w, h, fmt, filt, wrap) { const gl = this.gl, o = this[key]; if (o && o.w === w && o.h === h && o.fmt === fmt) return o;
    if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.fb); }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (fmt === 'f') gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else if (fmt === 'F') gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const fl = filt || gl.LINEAR, wr = wrap || gl.CLAMP_TO_EDGE;
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, fl], [gl.TEXTURE_MAG_FILTER, fl], [gl.TEXTURE_WRAP_S, wr], [gl.TEXTURE_WRAP_T, wr]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return (this[key] = { t, fb, w, h, fmt }); }
  reset() { this.resetReq = true; this.sp = null; this.poles = []; }
  shake() { this.shakeReq = true; }
  poke(x, y) { this.touch = [x, y]; }
  camU(u, P, W, H) { const gl = this.gl; this.R.bind(7, this.R.video, u.V); gl.uniform4fv(u.fit, this.R.coverFit(W, H)); gl.uniform1f(u.mirror, P.mirror ? 1 : 0); }
  draw(P, W, H, t, outT) {
    const gl = this.gl, dt = Math.min(0.1, Math.max(0, t - (this.lt || t))); this.lt = t;
    const lv = P.lv || [0, 0, 0, 0], edge = lv[3] > 0.5 && this.kick <= 0.5; this.kick = lv[3];
    const kick = (edge && (P.phKick ?? 1) > 0) || this.shakeReq; this.shakeReq = false;
    const mode = P.phMode || 'memb';
    if (mode !== this.lastMode) { this.lastMode = mode; this.resetReq = true; }
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    if (mode === 'memb' || mode === 'pits') this.rd(P, W, H, t, dt, lv, kick, outT, mode);
    else if (mode === 'coral') this.coral(P, W, H, t, dt, lv, kick, outT);
    else if (mode === 'springs') this.springs(P, W, H, t, dt, lv, kick, outT);
    else if (mode === 'fur') this.fur(P, W, H, t, dt, lv, kick, outT);
    else this.cloth(P, W, H, t, dt, lv, kick, outT);
  }
  // ------------------------------------------------------------- reacción-difusión
  rd(P, W, H, t, dt, lv, kick, outT, mode) {
    const gl = this.gl, R = this.R, pits = mode === 'pits';
    const sw = Math.max(96, Math.round(W * (pits ? (P.piRes ?? 0.5) : (P.meRes ?? 0.6)))), sh = Math.max(64, Math.round(sw * H / W));
    const fmt = 'f', A = this.T('rda', sw, sh, fmt, gl.LINEAR, gl.REPEAT), B = this.T('rdb', sw, sh, fmt, gl.LINEAR, gl.REPEAT);
    const pInit = this.prog('rdi', FULLSCREEN_VS, FS_RD_INIT), pStep = this.prog('rd', FULLSCREEN_VS, FS_RD);
    let warm = 0;
    if (this.resetReq || this.rdW !== sw || this.rdH !== sh) { this.resetReq = false; this.rdW = sw; this.rdH = sh;
      gl.useProgram(pInit.p); gl.uniform2f(pInit.u.res, sw, sh); gl.uniform1f(pInit.u.seed, Math.random() * 100); gl.uniform1f(pInit.u.dens, pits ? 0.45 : 0.6); gl.uniform1f(pInit.u.full, pits ? 1 : 0);
      R.quad(pInit, A, sw, sh); this.rdCur = A; this.rdOther = B; this.warmLeft = pits ? 600 : 700; }
    if (this.warmLeft > 0) { warm = Math.min(this.warmLeft, 90); this.warmLeft -= warm; }
    // atractores que derivan despacio
    const aspect = W / H, speed = pits ? 0 : (P.meDrift ?? 1);
    for (const a of this.att) { a[0] += a[4] * dt * speed; a[1] += a[5] * dt * speed; if (a[0] < 0.1 || a[0] > 0.9) a[4] *= -1; if (a[1] < 0.1 || a[1] > 0.9) a[5] *= -1; }
    const att = new Float32Array(12); const na = pits ? 0 : Math.round(P.meCenters ?? 1);
    for (let i = 0; i < ATT; i++) { const a = this.att[i]; att.set([a[0], a[1], i < na ? (P.meRadial ?? 1) * a[2] : 0, (P.meReach ?? 0.3) * a[3] / 0.25], i * 4); }
    const steps = Math.round((pits ? (P.piSpeed ?? 8) : (P.meSpeed ?? 10)) * (1 + lv[0] * (P.phBass ?? 1) * 0.25)) + warm;
    // patrón: de manchas (0) a laberinto (1)
    const pat = pits ? (P.piPat ?? 0.3) : (P.mePat ?? 0.55);
    const Fa = pits ? 0.028 + pat * 0.008 : 0.026 + pat * 0.017, Ka = pits ? 0.054 + pat * 0.003 : 0.059 + pat * 0.002;
    let inj = [0, 0, 0, 0];
    if (kick) inj = [Math.random(), Math.random(), 0.04 + 0.05 * Math.random(), 1];
    if (this.touch) { inj = [this.touch[0], this.touch[1], 0.05, 1]; this.touch = null; }
    gl.useProgram(pStep.p); const u = pStep.u; gl.uniform1f(u.dsc, pits ? (P.piScale ?? 1) : (P.meScale ?? 0.6));
    gl.uniform2f(u.res, sw, sh); gl.uniform1f(u.aspect, aspect); gl.uniform4fv(u.att, att);
    gl.uniform1f(u.Fa, Fa); gl.uniform1f(u.Ka, Ka); gl.uniform1f(u.Fb, pits ? Fa : Fa + 0.006); gl.uniform1f(u.Kb, pits ? Ka : Ka - 0.001);
    gl.uniform1f(u.aniso, pits ? 0.1 : (P.meAniso ?? 0.6)); gl.uniform1f(u.swirl, P.meSwirl || 0);
    gl.uniform1f(u.rivAmt, P.meRiver ?? 0.6); gl.uniform1f(u.rivScale, P.meRivScale ?? 1.3); gl.uniform1f(u.rivSpeed, (P.meRivSpeed ?? 0.02));
    gl.uniform1f(u.front, P.piFront ?? 0.5); gl.uniform1f(u.frontScale, P.piFrontSc ?? 1.4); gl.uniform1f(u.frontSpeed, P.piFrontSp ?? 0.02);
    gl.uniform1f(u.mode, pits ? 1 : 0); gl.uniform1f(u.camAmt, (pits ? P.piCam : P.meCam) || 0); this.camU(u, P, W, H);
    for (let i = 0; i < steps; i++) {
      gl.uniform1f(u.t, t); gl.uniform4fv(u.inj, i === 0 ? inj : [0, 0, 0, 0]);
      R.bind(0, this.rdCur.t, u.S); R.quad(pStep, this.rdOther, sw, sh); const tmp = this.rdCur; this.rdCur = this.rdOther; this.rdOther = tmp; }
    if (pits) {
      const p = this.prog('pio', FULLSCREEN_VS, FS_PI_OUT), v = p.u; gl.useProgram(p.p); R.bind(0, this.rdCur.t, v.S);
      gl.uniform2f(v.res, W, H); gl.uniform2f(v.sres, sw, sh); gl.uniform1f(v.t, t); gl.uniform1f(v.aspect, aspect);
      gl.uniform1f(v.depthA, P.piDepth ?? 0.8); gl.uniform1f(v.lAz, ((P.piLAz ?? 150) * Math.PI) / 180); gl.uniform1f(v.lEl, ((P.piLEl ?? 14) * Math.PI) / 180);
      gl.uniform1f(v.shadowL, P.piShadow ?? 0.12); gl.uniform1f(v.streak, P.piStreak ?? 0.8); gl.uniform1f(v.rimA, P.piRim ?? 0.8);
      gl.uniform1f(v.base, P.piBase ?? 0.6); gl.uniform1f(v.grain, (P.phGrain ?? 0.5) * 0.08); gl.uniform1f(v.gain, (P.phGain ?? 1) * (1 + lv[2] * 0.2)); gl.uniform1f(v.blurE, 1);
      R.quad(p, outT, W, H); return;
    }
    // vainas (fibras y vainas): pocas, flotando y girando
    const nPod = Math.round(P.mePods || 0);
    while (this.pods.length < nPod) { const s = this.pods.length + 1; this.pods.push({ x: rnd(s), y: rnd(s * 3), a: rnd(s * 5) * 6.28, vx: (rnd(s * 7) - 0.5) * 0.02, vy: (rnd(s * 9) - 0.5) * 0.02, va: (rnd(s * 11) - 0.5) * 0.3, l: 0.08 + 0.06 * rnd(s * 13), w: 0.42 + 0.2 * rnd(s * 17), ribs: 4 + Math.floor(rnd(s * 19) * 5), life: 0 }); }
    const pod = new Float32Array(24), podS = new Float32Array(24);
    for (let i = 0; i < Math.min(6, nPod); i++) { const q = this.pods[i]; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.va * dt; q.life = Math.min(1, q.life + dt * 0.3);
      if (q.x < -0.1) q.x = 1.1; if (q.x > 1.1) q.x = -0.1; if (q.y < -0.1) q.y = 1.1; if (q.y > 1.1) q.y = -0.1;
      pod.set([q.x, q.y, q.a, q.life], i * 4); podS.set([q.l * (P.mePodSz ?? 1), q.l * q.w * (P.mePodSz ?? 1), q.ribs, 0], i * 4); }
    // inversión: a golpes (bombo) o fija
    if (kick && (P.meInvKick || 0) > 0) this.invT = 1;
    this.invT = Math.max(0, this.invT - dt * 1.5);
    const p = this.prog('meo', FULLSCREEN_VS, FS_ME_OUT), v = p.u; gl.useProgram(p.p); R.bind(0, this.rdCur.t, v.S);
    gl.uniform2f(v.res, W, H); gl.uniform2f(v.sres, sw, sh); gl.uniform1f(v.t, t); gl.uniform1f(v.aspect, aspect);
    gl.uniform1f(v.wallC, P.meWallC ?? 0.22); gl.uniform1f(v.wallW, P.meWall ?? 0.05); gl.uniform1f(v.glow, P.meGlow ?? 0.6); gl.uniform1f(v.haze, P.meHaze ?? 0.3);
    gl.uniform1f(v.grain, (P.phGrain ?? 0.5) * 0.1); gl.uniform1f(v.inv, Math.min(1, (P.meInv || 0) + this.invT * (P.meInvKick || 0))); gl.uniform1f(v.fiber, P.meFiber || 0);
    gl.uniform1f(v.shards, (P.meShards ?? 0.8) * (1 + lv[2] * (P.phHigh ?? 1))); gl.uniform1f(v.gain, (P.phGain ?? 1)); gl.uniform1f(v.gamma, P.meGamma ?? 1);
    gl.uniform1f(v.rivAmt, P.meRiver ?? 0.6); gl.uniform1f(v.rivScale, P.meRivScale ?? 1.3); gl.uniform1f(v.rivSpeed, P.meRivSpeed ?? 0.02); gl.uniform4fv(v.att, att); gl.uniform4fv(v.pod, pod); gl.uniform4fv(v.podS, podS); gl.uniform1f(v.nPod, Math.min(6, nPod)); gl.uniform1f(v.podGlow, P.mePodGlow ?? 1);
    R.quad(p, outT, W, H);
  }
  // ------------------------------------------------------------- coral
  coral(P, W, H, t, dt, lv, kick, outT) {
    const gl = this.gl, R = this.R, sc = P.coQual ?? 0.6, w = Math.max(64, Math.round(W * sc)), h = Math.max(64, Math.round(H * sc));
    const S = this.T('coS', w, h, 'b', gl.LINEAR);
    const pulse = 1 + (P.coPulse ?? 0.6) * Math.sin(t * 0.45);
    this.zoom += dt * (P.coSpeed ?? 0.35) * pulse * (1 + lv[0] * (P.phBass ?? 1) * 0.3);
    if (kick) this.zoomKick = (this.zoomKick || 0) + 0.25 * (P.phKick ?? 1);
    if (this.zoomKick > 0) { const d = Math.min(this.zoomKick, dt * 2); this.zoom += d; this.zoomKick -= d; }
    this.morph += dt * (P.coMorph ?? 0.05);
    const p = this.prog('co', FULLSCREEN_VS, FS_CO), u = p.u; gl.useProgram(p.p);
    gl.uniform2f(u.res, w, h); gl.uniform1f(u.t, t); gl.uniform1f(u.zoom, this.zoom); gl.uniform1f(u.P, P.coRing ?? 0.85);
    gl.uniform1f(u.n0, P.coPetals ?? 12); gl.uniform1f(u.nVar, P.coVar ?? 5); gl.uniform1f(u.width, P.coWidth ?? 0.78); gl.uniform1f(u.sharp, P.coRound ?? 0.6);
    gl.uniform1f(u.twist, P.coTwist ?? 0.5); gl.uniform1f(u.tilt, P.coTilt ?? 0.35); gl.uniform1f(u.light, P.coLight ?? 1); gl.uniform1f(u.grain, P.coGlitter ?? 1);
    gl.uniform1f(u.stri, P.coStri ?? 1); gl.uniform1f(u.rough, P.coRough ?? 0.6); gl.uniform1f(u.gain, P.phGain ?? 1); gl.uniform1f(u.camAmt, P.coCam || 0);
    gl.uniform1f(u.wobble, P.coWobble ?? 0.5); gl.uniform1f(u.morph, this.morph); gl.uniform2f(u.ctr, (P.coCx ?? 0) * 0.3, (P.coCy ?? 0.08) * 0.3);
    this.camU(u, P, W, H); R.quad(p, S, w, h);
    const d = this.prog('dof', FULLSCREEN_VS, FS_DOF), v = d.u; gl.useProgram(d.p); R.bind(0, S.t, v.S);
    gl.uniform2f(v.res, W, H); gl.uniform2f(v.ctr, (P.coCx ?? 0) * 0.3, (P.coCy ?? 0.08) * 0.3); gl.uniform1f(v.amt, (P.coDof ?? 1) * W / 720);
    gl.uniform1f(v.focus, P.coFocus ?? 0.15); gl.uniform1f(v.t, t); gl.uniform1f(v.grain, P.phGrain ?? 0.5); gl.uniform1f(v.vig, 0.35); gl.uniform1f(v.mode, 0);
    R.quad(d, outT, W, H);
  }
  // ------------------------------------------------------------- muelles
  springsInit(P) {
    const N = Math.round(P.spNodes ?? 44), nodes = [];
    for (let i = 0; i < N; i++) { let x, y, z; do { x = Math.random() * 2 - 1; y = Math.random() * 2 - 1; z = Math.random() * 2 - 1; } while (x * x + y * y + z * z > 1);
      nodes.push({ p: [x * 1.1, y * 1.1, z * 1.1], v: [0, 0, 0], s: Math.random(), r: 0.75 + 0.5 * Math.random(), rot: Math.random() * 6.28, wr: (Math.random() - 0.5) * 0.6 }); }
    const edges = [], has = new Set();
    for (let i = 0; i < N; i++) { const d = nodes.map((n, j) => [j, (n.p[0] - nodes[i].p[0]) ** 2 + (n.p[1] - nodes[i].p[1]) ** 2 + (n.p[2] - nodes[i].p[2]) ** 2]).filter(x => x[0] !== i).sort((a, b) => a[1] - b[1]);
      const k = 1 + (Math.random() < 0.6 ? 1 : 0) + (Math.random() < 0.2 ? 1 : 0);
      for (let m = 0; m < k; m++) { const j = d[m][0], key = Math.min(i, j) + '_' + Math.max(i, j); if (has.has(key)) continue; has.add(key); edges.push({ a: i, b: j, L: Math.max(0.38, Math.sqrt(d[m][1])) }); } }
    this.sp = { nodes, edges, rot: 0, N };
  }
  springs(P, W, H, t, dt, lv, kick, outT) {
    const gl = this.gl, R = this.R;
    if (!this.sp || this.sp.N !== Math.round(P.spNodes ?? 44) || this.resetReq) { this.resetReq = false; this.springsInit(P); }
    const S = this.sp, nodes = S.nodes, k = P.spStiff ?? 18, damp = P.spDamp ?? 0.9, Lm = P.spLen ?? 1, wander = P.spWander ?? 0.6, grav = P.spGather ?? 0.8;
    if (kick) for (const n of nodes) { const a = (P.spKickA ?? 1) * 2.5; n.v[0] += (Math.random() - 0.5) * a; n.v[1] += (Math.random() - 0.5) * a; n.v[2] += (Math.random() - 0.5) * a; }
    if (this.touch) { const [tx, ty] = this.touch; this.touch = null; for (const n of nodes) { const a = 3; n.v[0] += (n.p[0] - (tx * 2 - 1)) * a * 0.5 + (Math.random() - 0.5); n.v[1] += (n.p[1] - (ty * 2 - 1)) * a * 0.5 + (Math.random() - 0.5); } }
    const sub = 4, h = dt / sub;
    for (let s = 0; s < sub; s++) {
      const f = nodes.map(() => [0, 0, 0]);
      for (const e of S.edges) { const A = nodes[e.a], B = nodes[e.b]; const d = [B.p[0] - A.p[0], B.p[1] - A.p[1], B.p[2] - A.p[2]]; const L = Math.hypot(...d) + 1e-6;
        const F = k * (L - e.L * Lm) / L; for (let c = 0; c < 3; c++) { f[e.a][c] += F * d[c]; f[e.b][c] -= F * d[c]; } }
      for (let i = 0; i < nodes.length; i++) { const A = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) { const B = nodes[j]; const d = [B.p[0] - A.p[0], B.p[1] - A.p[1], B.p[2] - A.p[2]]; const L2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
          if (L2 < 0.1225) { const L = Math.sqrt(L2) + 1e-4, F = -10 * (0.35 - L) / L; for (let c = 0; c < 3; c++) { f[i][c] += F * d[c]; f[j][c] -= F * d[c]; } } }
        const r = Math.hypot(...A.p); for (let c = 0; c < 3; c++) f[i][c] -= grav * A.p[c] * Math.max(0, r - 1.0) * 3;
        const ph = t * 0.4 + A.s * 30; f[i][0] += wander * Math.sin(ph * 1.3); f[i][1] += wander * Math.cos(ph * 1.1 + 2); f[i][2] += wander * Math.sin(ph * 0.9 + 4); }
      for (let i = 0; i < nodes.length; i++) { const n = nodes[i]; for (let c = 0; c < 3; c++) { n.v[c] = (n.v[c] + f[i][c] * h) * Math.pow(1 - damp * 0.5, h); n.p[c] += n.v[c] * h; } n.rot += n.wr * h; }
    }
    // cámara que orbita y proyección en perspectiva
    S.rot += dt * (P.spRot ?? 0.15) * (1 + 0.3 * lv[1] * (P.phMid ?? 1));
    const ca = Math.cos(S.rot), sa = Math.sin(S.rot), tl = (P.spTilt ?? 0.3), ct = Math.cos(tl), st = Math.sin(tl), zoomS = P.spZoom ?? 1;
    const aspect = W / H, foc = 1.7 * zoomS, items = [];
    const proj = (p) => { let x = p[0] * ca + p[2] * sa, z = -p[0] * sa + p[2] * ca, y = p[1]; const y2 = y * ct - z * st, z2 = y * st + z * ct; const zz = z2 + 3.2; return [x * foc / zz / aspect, y2 * foc / zz, zz]; };
    const scr = nodes.map(n => proj(n.p)), nodeSz = (P.spNode ?? 1) * 0.13 * H, coilR = (P.spCoilR ?? 1) * 0.055, turns = Math.round(P.spTurns ?? 12), bright = (P.spBright ?? 1);
    for (let i = 0; i < nodes.length; i++) { const q = scr[i]; items.push([q[0], q[1], nodeSz * nodes[i].r / q[2], q[2], 0, nodes[i].rot, bright, nodes[i].s]); }
    for (const e of S.edges) { const A = nodes[e.a].p, B = nodes[e.b].p, a = scr[e.a], b = scr[e.b];
      const ang = Math.atan2((b[1] - a[1]) * H, (b[0] - a[0]) * W) + Math.PI / 2;
      for (let m = 1; m < turns; m++) { const s = m / turns; const p = [A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s, A[2] + (B[2] - A[2]) * s]; const q = proj(p);
        const len = Math.hypot((b[0] - a[0]) * W, (b[1] - a[1]) * H) / turns;
        items.push([q[0], q[1], Math.max(4, coilR * 2 * foc / q[2] * H * 0.5 * 0.62), q[2], 1, ang, bright * 0.75 * (0.6 + 0.4 * Math.min(1, len / 8)), 0]); } }
    items.sort((x, y) => y[3] - x[3]);
    const data = new Float32Array(items.length * 8); items.forEach((it, i) => data.set(it, i * 8));
    if (!this.spBuf) { this.spBuf = gl.createBuffer(); this.spVao = gl.createVertexArray(); gl.bindVertexArray(this.spVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.spBuf);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16); gl.bindVertexArray(null); }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.spBuf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    // eco: lo anterior se apaga poco a poco bajo el fotograma nuevo
    const A = this.T('spA', W, H, 'b'), B = this.T('spB', W, H, 'b'), echo = P.spEcho || 0;
    const pf = this.prog('fade', FULLSCREEN_VS, FS_FADE); gl.useProgram(pf.p); R.bind(0, A.t, pf.u.S); gl.uniform2f(pf.u.res, W, H); gl.uniform1f(pf.u.k, echo * 0.92);
    gl.bindVertexArray(this.vao); R.quad(pf, B, W, H);
    const p = this.prog('sp', VS_SP, FS_SP), u = p.u; gl.useProgram(p.p);
    gl.uniform1f(u.t, t); gl.uniform1f(u.texA, P.spTex ?? 1); gl.uniform1f(u.gain, (P.phGain ?? 1) * (1 + lv[0] * (P.phBass ?? 1) * 0.3));
    gl.uniform1f(u.maxPt, this.maxPt || (this.maxPt = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1])); gl.uniform1f(u.blurK, (P.spDof ?? 1) * 0.55); gl.uniform1f(u.focusZ, 3.2 + (P.spFocus ?? 0));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindFramebuffer(gl.FRAMEBUFFER, B.fb); gl.viewport(0, 0, W, H); gl.bindVertexArray(this.spVao); gl.drawArrays(gl.POINTS, 0, items.length);
    gl.disable(gl.BLEND); gl.bindVertexArray(this.vao);
    this.spA = B; this.spB = A;
    gl.useProgram(pf.p); R.bind(0, B.t, pf.u.S); gl.uniform1f(pf.u.k, 1); R.quad(pf, outT, W, H);
  }
  // ------------------------------------------------------------- pelo magnético
  fur(P, W, H, t, dt, lv, kick, outT) {
    const gl = this.gl, R = this.R, aspect = W / H;
    const nPairs = Math.round(P.fuPairs ?? 2);
    if (this.poles.length !== nPairs * 2) { this.poles = []; for (let i = 0; i < nPairs; i++) { const x = (Math.random() - 0.5) * 1.2 * aspect, y = (Math.random() - 0.5) * 1.0, a = Math.random() * 6.28, d = 0.25;
      this.poles.push({ p: [x - Math.cos(a) * d, y - Math.sin(a) * d], v: [0, 0], q: 1, s: Math.random() < 0.5 ? 1 : -1, mate: 2 * i + 1 }, { p: [x + Math.cos(a) * d, y + Math.sin(a) * d], v: [0, 0], q: -1, s: Math.random() < 0.5 ? 1 : -1, mate: 2 * i }); } }
    // física de los polos: muelle con su pareja, repulsión mutua, paseo, rebote en los bordes
    const wander = P.fuWander ?? 0.5, rest = P.fuGap ?? 0.35;
    for (let i = 0; i < this.poles.length; i++) { const A = this.poles[i], M = this.poles[A.mate]; let f = [0, 0];
      const d = [M.p[0] - A.p[0], M.p[1] - A.p[1]], L = Math.hypot(...d) + 1e-4; f[0] += (L - rest) * d[0] / L * 1.5; f[1] += (L - rest) * d[1] / L * 1.5;
      for (let j = 0; j < this.poles.length; j++) { if (j === i || j === A.mate) continue; const B = this.poles[j], e = [A.p[0] - B.p[0], A.p[1] - B.p[1]], l2 = e[0] * e[0] + e[1] * e[1] + 0.01; f[0] += e[0] / l2 * 0.08; f[1] += e[1] / l2 * 0.08; }
      f[0] += wander * Math.sin(t * 0.37 + i * 2.1) * 0.4; f[1] += wander * Math.cos(t * 0.29 + i * 1.3) * 0.4;
      if (Math.abs(A.p[0]) > 0.75 * aspect) f[0] -= Math.sign(A.p[0]) * 2; if (Math.abs(A.p[1]) > 0.8) f[1] -= Math.sign(A.p[1]) * 2;
      if (kick) { A.v[0] += (Math.random() - 0.5) * 0.8; A.v[1] += (Math.random() - 0.5) * 0.8; }
      A.v[0] = (A.v[0] + f[0] * dt) * Math.pow(0.4, dt); A.v[1] = (A.v[1] + f[1] * dt) * Math.pow(0.4, dt); }
    for (const A of this.poles) { A.p[0] += A.v[0] * dt * (P.fuSpeed ?? 1); A.p[1] += A.v[1] * dt * (P.fuSpeed ?? 1); }
    const poles = new Float32Array(32), links = new Float32Array(16);
    this.poles.forEach((A, i) => poles.set([A.p[0], A.p[1], A.q * (P.fuCharge ?? 1), A.s], i * 4));
    for (let i = 0; i < nPairs; i++) links.set([...this.poles[2 * i].p, ...this.poles[2 * i + 1].p], i * 4);
    if (!this.noiseT) { const n = 256, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const v = Math.pow(Math.random(), 2.2) * 255; d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
      this.noiseT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.noiseT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
    const fw = Math.round(W / 4), fh = Math.round(H / 4), Fd = this.T('fuF', fw, fh, 'f', gl.LINEAR);
    const sc = P.fuQual ?? 0.6, lw = Math.round(W * sc), lh = Math.round(H * sc), Lt = this.T('fuL', lw, lh, 'b', gl.LINEAR);
    const tilt = P.fuTilt ?? 0.45;
    { const p = this.prog('fuf', FULLSCREEN_VS, FS_FIELD), u = p.u; gl.useProgram(p.p);
      gl.uniform2f(u.res, fw, fh); gl.uniform1f(u.t, t); gl.uniform1f(u.aspect, aspect); gl.uniform1f(u.tilt, tilt); gl.uniform1f(u.turb, P.fuTurb ?? 0.5);
      gl.uniform1f(u.swirlA, P.fuSwirl ?? 0.8); gl.uniform1f(u.camAmt, P.fuCam || 0); gl.uniform1f(u.nP, this.poles.length); gl.uniform4fv(u.poles, poles); this.camU(u, P, W, H); R.quad(p, Fd, fw, fh); }
    { const p = this.prog('ful', FULLSCREEN_VS, FS_LIC), u = p.u; gl.useProgram(p.p); R.bind(0, Fd.t, u.Fd); R.bind(1, this.noiseT, u.N);
      gl.uniform2f(u.res, lw, lh); gl.uniform1f(u.t, t); gl.uniform1f(u.aspect, aspect); gl.uniform1f(u.tilt, tilt); gl.uniform1f(u.len, (P.fuLen ?? 1) * 0.05); gl.uniform1f(u.contrast, P.fuContrast ?? 1);
      gl.uniform1f(u.dens, (P.fuDens ?? 1) * 1.9 * lh / 2.0 / 256.0); gl.uniform1f(u.nP, this.poles.length); gl.uniform4fv(u.poles, poles); gl.uniform4fv(u.links, links); gl.uniform1f(u.nL, (P.fuDash ?? 1) > 0 ? nPairs : 0);
      gl.uniform1f(u.dash, P.fuDash ?? 1); gl.uniform1f(u.holeR, P.fuHole ?? 0.035); gl.uniform1f(u.haze, P.fuHaze ?? 0.35); gl.uniform1f(u.gain, (P.phGain ?? 1) * (1 + lv[2] * (P.phHigh ?? 1) * 0.12)); gl.uniform1f(u.flow, P.fuFlow ?? 0.01);
      R.quad(p, Lt, lw, lh); }
    const d = this.prog('dof', FULLSCREEN_VS, FS_DOF), v = d.u; gl.useProgram(d.p); R.bind(0, Lt.t, v.S);
    gl.uniform2f(v.res, W, H); gl.uniform2f(v.ctr, 0, 0.5 + (P.fuFocus ?? 0) * 0.4); gl.uniform1f(v.amt, (P.fuDof ?? 1) * W / 720); gl.uniform1f(v.focus, 0.22);
    gl.uniform1f(v.t, t); gl.uniform1f(v.grain, P.phGrain ?? 0.5); gl.uniform1f(v.vig, 0.6); gl.uniform1f(v.mode, 1); R.quad(d, outT, W, H);
  }
  // ------------------------------------------------------------- tela
  cloth(P, W, H, t, dt, lv, kick, outT) {
    const gl = this.gl, R = this.R;
    this.clT = (this.clT || 0) + dt * (1 + lv[0] * (P.phBass ?? 1));
    if (kick) this.clK = 1; this.clK = Math.max(0, (this.clK || 0) - dt * 1.2);
    const p = this.prog('cl', FULLSCREEN_VS, FS_CL), u = p.u; gl.useProgram(p.p);
    gl.uniform2f(u.res, W, H); gl.uniform1f(u.t, this.clT); gl.uniform1f(u.aspect, W / H); gl.uniform1f(u.scale, P.clScale ?? 2.4);
    gl.uniform1f(u.soft, P.clSoft ?? 0.12); gl.uniform1f(u.amp, (P.clAmp ?? 1) * (1 + this.clK * 0.3)); gl.uniform1f(u.sharpC, P.clCrease ?? 0.6); gl.uniform1f(u.warp, P.clWarp ?? 0.5);
    gl.uniform1f(u.glit, (P.clGlit ?? 1) * (1 + lv[2] * (P.phHigh ?? 1))); gl.uniform1f(u.glitSz, Math.max(1.5, (P.clGlitSz ?? 1) * 2.2 * W / 720)); gl.uniform1f(u.sheen, P.clSheen ?? 0.6);
    gl.uniform1f(u.weave, P.clWeave ?? 0.6); gl.uniform1f(u.light, P.clLight ?? 1); gl.uniform1f(u.gain, P.phGain ?? 1); gl.uniform1f(u.camAmt, P.clCam || 0); gl.uniform1f(u.speed, P.clSpeed ?? 0.12);
    this.camU(u, P, W, H); R.quad(p, outT, W, H);
  }
}
export const PH_MODES = [['memb', 'Membranas'], ['pits', 'Erosión'], ['coral', 'Coral'], ['springs', 'Muelles'], ['fur', 'Pelo magnético'], ['cloth', 'Tela']];
