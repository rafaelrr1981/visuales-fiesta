// VISUALES 2 · PARTÍCULAS 3D CON OGL (WebGL2)
// El quinto motor, y el único que no necesita WebGPU: OGL (la librería mínima de WebGL2 de los creativos) con la simulación
// en texturas (cada partícula es un píxel de tres texturas de coma flotante, que se reescriben a la vez) y un acabado propio
// de OGL: el mapa de flujo (Flowmap) arrastra la imagen como un líquido allí por donde pasa el dedo o, solo, un pincel que se
// mueve con la música, y separa los colores según la velocidad; además posterizado y bloom.
// Misma simulación que los demás motores (traducida de p3wgsl.js a GLSL) y misma interfaz: create(), frame(), probe(), dispose().
import { Renderer, Camera, Transform, Program, Mesh, Geometry, Triangle, RenderTarget, Texture, Flowmap, Vec2 } from 'ogl';
import { NP, IINIT, p3Config, p3Params, shapeData } from './p3wgsl.js';

// U[0..19] = Params de p3wgsl.js (C, touch, bpos, pal0-3, a, b, c, d, e, f, g, h, i, l1p, l2p, l1c, l2c)
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform vec4 U[20];
#define uC U[0]
#define uTouch U[1]
#define uBpos U[2]
#define uA U[7]
#define uB U[8]
#define uCc U[9]
#define uD U[10]
#define uE U[11]
#define uF U[12]
#define uG U[13]
#define uH U[14]
#define uI U[15]
#define uL1p U[16]
#define uL2p U[17]
#define uL1c U[18]
#define uL2c U[19]
const float PI2 = 6.2831853;
float hashu(uint x) { uint s = x * 747796405u + 2891336453u; uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return float((w >> 22u) ^ w) / 4294967295.0; }
vec3 ramp(float t) { float x = clamp(t, 0.0, 1.0) * 3.0; float i = floor(x); float f = smoothstep(0.0, 1.0, fract(x));
  vec3 a = U[3].xyz, b = U[4].xyz; if (i >= 0.5) { a = U[4].xyz; b = U[5].xyz; } if (i >= 1.5) { a = U[5].xyz; b = U[6].xyz; } if (i >= 2.5) { a = U[6].xyz; b = U[6].xyz; } return mix(a, b, f); }
`;
// ---------- simulación (un píxel por partícula, tres salidas)
const SIM_VS = `#version 300 es
in vec2 position; void main() { gl_Position = vec4(position, 0.0, 1.0); }`;
const SIM_FS = HEAD + `
uniform sampler2D tPos, tVel, tCol, camTex, depTex; uniform float side;
layout(location = 0) out vec4 oPos; layout(location = 1) out vec4 oVel; layout(location = 2) out vec4 oCol;
uint II;
float rnd(uint k) { return hashu(II + uint(uF.z) * 7919u + k); }
float rnd0(uint k) { return hashu(II + k); }
vec3 unitv(float a, float b) { float z = a * 2.0 - 1.0; float r = sqrt(max(0.0, 1.0 - z * z)); float ph = b * PI2; return vec3(r * cos(ph), z, r * sin(ph)); }
vec3 g3(ivec3 p) { uint h = (uint(p.x) * 73856093u) ^ (uint(p.y) * 19349663u) ^ (uint(p.z) * 83492791u); return unitv(hashu(h), hashu(h ^ 0x9e3779b9u)); }
float gn(vec3 p) { ivec3 i = ivec3(floor(p)); vec3 f = fract(p); vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float n000 = dot(g3(i), f), n100 = dot(g3(i + ivec3(1, 0, 0)), f - vec3(1, 0, 0)), n010 = dot(g3(i + ivec3(0, 1, 0)), f - vec3(0, 1, 0)), n110 = dot(g3(i + ivec3(1, 1, 0)), f - vec3(1, 1, 0));
  float n001 = dot(g3(i + ivec3(0, 0, 1)), f - vec3(0, 0, 1)), n101 = dot(g3(i + ivec3(1, 0, 1)), f - vec3(1, 0, 1)), n011 = dot(g3(i + ivec3(0, 1, 1)), f - vec3(0, 1, 1)), n111 = dot(g3(i + ivec3(1, 1, 1)), f - vec3(1, 1, 1));
  return 1.4 * mix(mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y), mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y), u.z); }
vec3 nz3(vec3 p) { return vec3(gn(p), gn(p + vec3(31.4, 17.1, 5.9)), gn(p + vec3(-11.7, 41.3, 23.9))); }
vec3 curl(vec3 p) { float e = 0.08; vec3 n0 = nz3(p), nx = nz3(p + vec3(e, 0, 0)), ny = nz3(p + vec3(0, e, 0)), nz = nz3(p + vec3(0, 0, e));
  return vec3((ny.z - n0.z) - (nz.y - n0.y), (nz.x - n0.x) - (nx.z - n0.z), (nx.y - n0.y) - (ny.x - n0.x)) / e; }
vec3 shapeOf(float sh) {
  float u = hashu(II + 11u), v = hashu(II + 23u), w = hashu(II + 37u);
  if (sh < 0.5) return unitv(u, v);
  float a = u * PI2, b = v * PI2;
  if (sh < 1.5) return vec3(cos(a) * (1.0 + cos(b) * 0.38), sin(b) * 0.38, sin(a) * (1.0 + cos(b) * 0.38));
  if (sh < 2.5) { vec3 q = vec3(u, v, w) * 2.0 - 1.0; return q / max(abs(q.x), max(abs(q.y), abs(q.z))) * 0.8; }
  if (sh < 3.5) { float ha = u * 18.849556 + step(0.5, w) * 3.1415927; return vec3(cos(ha) * 0.55, u * 2.4 - 1.2, sin(ha) * 0.55); }
  float k = floor(w * 3.0), rr = 0.7 + k * 0.28; vec3 ra = vec3(cos(a) * rr, 0.0, sin(a) * rr); float tl = k * 1.05;
  return vec3(ra.x, ra.y * cos(tl) - ra.z * sin(tl), ra.y * sin(tl) + ra.z * cos(tl)); }
void spawn(bool first, inout vec4 P, inout vec4 V, inout vec4 Cc) {
  float m = uA.z, age = first ? rnd(5u) : 0.0;
  Cc = vec4(rnd(31u), rnd(32u), rnd(33u), 0.0);
  if (m < 0.5) { P = vec4(unitv(rnd(1u), rnd(2u)) * pow(rnd(3u), 0.33) * uD.z, age); V = vec4(unitv(rnd(6u), rnd(7u)) * 0.2, rnd0(9u)); }
  else if (m < 4.5) { float sc = 1.0 / uC.w; P = vec4(uC.xyz + (vec3(rnd(1u), rnd(2u), rnd(3u)) - 0.5) * sc * 2.2, age); V = vec4(0, 0, 0, rnd0(9u)); }
  else if (m < 5.5) { float r = pow(rnd(1u), 0.6) * 3.2 + 0.15, arm = floor(rnd(2u) * 3.0) * (PI2 / 3.0), a = arm + r * 1.3 + (rnd(3u) - 0.5) * 0.9;
    P = vec4(cos(a) * r, (rnd(4u) - 0.5) * 0.12 / (r + 0.4), sin(a) * r, age); float vo = sqrt(1.4 / (r + 0.1)) * uCc.y; V = vec4(-sin(a) * vo, 0.0, cos(a) * vo, rnd0(9u)); }
  else if (m < 6.5) { P = vec4(shapeOf(uCc.z) * uD.y, age); V = vec4(0, 0, 0, rnd0(9u)); }
  else if (m < 7.5) { P = vec4(0.0, -50.0, 0.0, first ? rnd(5u) + 1.0 : 1.5); V = vec4(0, 0, 0, rnd0(9u)); }
  else if (m < 8.5) { float a = rnd(1u) * PI2, r = mix(1.1, 4.5, pow(rnd(2u), 0.7)), z = first ? rnd(3u) * -48.0 + 6.0 : rnd(3u) * -6.0 - 42.0;
    P = vec4(cos(a) * r, sin(a) * r, z, 0.0); V = vec4(0, 0, 0, rnd0(9u)); }
  else { vec2 q = vec2(rnd(1u), rnd(2u)); float d = texture(depTex, q).r; vec4 im = texture(camTex, vec2(q.x, 1.0 - q.y));
    bool ok = d > 0.06 && uH.w > 0.5;
    P = vec4((q.x - 0.5) * uI.x * 3.2, (q.y - 0.5) * 3.2, d * uH.z - uH.z * 0.5, ok ? age * 0.2 : 1.5); V = vec4(unitv(rnd(6u), rnd(7u)) * 0.05, rnd0(9u)); Cc = vec4(im.rgb, 1.0); }
}
vec3 lor(vec3 Q, float m) { float x = Q.x, y = Q.y, z = Q.z;
  if (m < 1.5) return vec3((y - x) * 10.0, x * (28.0 - z) - y, x * y - z * (8.0 / 3.0));
  if (m < 2.5) return vec3((z - 0.7) * x - y * 3.5, x * 3.5 + (z - 0.7) * y, 0.6 + z * 0.95 - z * z * z / 3.0 - (x * x + y * y) * (1.0 + z * 0.25) + z * x * x * x * 0.1);
  if (m < 3.5) return vec3(sin(y) - x * 0.208186, sin(z) - y * 0.208186, sin(x) - z * 0.208186);
  return vec3(-1.89 * x - 4.0 * y - 4.0 * z - y * y, -1.89 * y - 4.0 * z - 4.0 * x - z * z, -1.89 * z - 4.0 * x - 4.0 * y - x * x); }
void main() {
  ivec2 px = ivec2(gl_FragCoord.xy); II = uint(px.y) * uint(side) + uint(px.x);
  vec4 P = texelFetch(tPos, px, 0), V = texelFetch(tVel, px, 0), Cc = texelFetch(tCol, px, 0);
  if (II >= uint(uI.z)) { oPos = P; oVel = V; oCol = Cc; return; }
  if (uI.w > 0.5) { spawn(true, P, V, Cc); oPos = P; oVel = V; oCol = Cc; return; }
  float own = 0.35 + 1.5 * hashu(II + 91u) * hashu(II + 92u) + 0.35 * hashu(II + 93u), m = uA.z, dt = uA.y * uA.w * own;   // cada partícula con su reloj
  bool isAtt = m > 0.5 && m < 4.5, ages = m < 0.5 || isAtt || (m > 6.5 && m < 7.5) || m > 8.5;
  float lifeK = ages ? (isAtt ? 0.35 : 1.0) : 0.0;
  P.w = P.w + uA.y / (uB.z * (0.6 + V.w * 0.8)) * lifeK;
  if (P.w >= 1.0 && (m < 0.5 || isAtt || m > 8.5)) spawn(false, P, V, Cc);
  vec3 P3 = P.xyz, V3 = V.xyz; float mus = 1.0 + uD.w * 0.5;
  if (m < 0.5) { V3 += curl(P3 * uB.y + vec3(0.0, uA.x * 0.07, 0.0)) * uB.x * mus * dt * 0.9; V3.y += uCc.x * dt; V3 -= P3 * dt * 0.05; V3 *= max(0.0, 1.0 - uB.w * dt * 6.0); P3 += V3 * dt; }
  else if (m < 4.5) { float h = min(uF.w * uA.w * min(uA.y * 60.0, 2.0) * own, uF.w * 3.0); vec3 k1 = lor(P3, m), k2 = lor(P3 + k1 * h * 0.5, m);
    V3 = k2 * h / uA.y; P3 += k2 * h; P3 += nz3(P3 * 3.0 + uA.x) * uB.x * 0.0015 / uC.w;
    if (!(length(P3 - uC.xyz) * uC.w < 3.0)) { spawn(false, P, V, Cc); P3 = P.xyz; V3 = V.xyz; } }
  else if (m < 5.5) { float r2 = dot(P3, P3) + 0.08; V3 += -P3 * (1.4 / (r2 * sqrt(r2))) * dt; V3.y += -P3.y * 2.5 * dt;
    V3 += curl(P3 * uB.y * 0.8 + uA.x * 0.05) * uB.x * 0.25 * mus * dt; V3 *= 1.0 - uB.w * dt * 0.5; P3 += V3 * dt; }
  else if (m < 6.5) { vec3 tgt = mix(shapeOf(uCc.z), shapeOf(uCc.w), smoothstep(0.0, 1.0, uD.x)) * uD.y * (1.0 + uD.w * 0.06);
    V3 += (tgt - P3) * dt * 9.0; V3 += curl(P3 * uB.y * 1.6 + uA.x * 0.2) * uB.x * mus * dt * 0.6; V3 *= max(0.0, 1.0 - (uB.w + 0.15) * dt * 10.0); P3 += V3 * dt; }
  else if (m < 7.5) { if (uE.z > 0.5 && hashu(II + 17u + uint(uF.z)) < uE.w) { P3 = uBpos.xyz; V3 = unitv(rnd(41u), rnd(42u)) * (1.3 + rnd(43u) * 1.6) * uF.x; P.w = 0.0; Cc = vec4(fract(uBpos.w * 0.618), rnd(44u), 0.0, 0.0); }
    V3.y += (uCc.x - 0.9) * dt; V3 *= 1.0 - (uB.w + 0.5) * dt; P3 += V3 * dt; }
  else if (m < 8.5) { float sp = dt * 14.0 * mus, an = uCc.y * dt * 0.25, ca = cos(an), sa = sin(an);
    P3 = vec3(P3.x * ca - P3.y * sa, P3.x * sa + P3.y * ca, P3.z + sp); V3 = vec3(0.0, 0.0, sp / max(dt, 0.0001)); P3 += curl(P3 * uB.y * 0.3) * uB.x * dt * 0.3; if (P3.z > 7.0) P3.z -= 48.0; }
  else { V3 += curl(P3 * uB.y * 1.5 + uA.x * 0.15) * uB.x * mus * dt * 0.5; V3.y += uCc.x * dt * 0.5; V3 *= max(0.0, 1.0 - uB.w * dt * 4.0); P3 += V3 * dt; }
  if (uTouch.w > 0.5) { vec3 d = uTouch.xyz - P3; float r2 = max((dot(d, d) + 0.05) / (uC.w * uC.w), 0.05); V3 += normalize(d) * uF.y * dt * 3.0 / r2 / uC.w; if (m < 0.5 || m > 4.5) P3 += normalize(d) * uF.y * dt * 0.6 / r2; }
  if (uE.z > 0.5 && (m < 0.5 || (m > 5.5 && m < 6.5) || m > 8.5)) V3 += normalize(P3 + vec3(0.0001)) * uF.x * (rnd(45u) * 1.5 + 0.5);
  oPos = vec4(P3, P.w); oVel = vec4(V3, V.w); oCol = Cc;
}`;
// ---------- dibujo
const LOOK = `
uniform sampler2D tPos, tVel, tCol; uniform float side; uniform mat4 viewMatrix, projectionMatrix;
vec4 st(sampler2D t, uint i) { return texelFetch(t, ivec2(int(i % uint(side)), int(i / uint(side))), 0); }
vec4 look(uint ii, vec3 wpos, float vz) {
  vec4 p = st(tPos, ii), v = st(tVel, ii), c = st(tCol, ii); float ageA = p.w, m = uA.z;
  float speed = length(v.xyz) * uC.w, pr = hashu(ii + 77u), cby = uG.w;
  float tc = pr; if (cby < 0.5) tc = speed / 2.5; else if (cby < 1.5) tc = ageA; else if (cby < 2.5) tc = wpos.y * 0.25 + 0.5;
  vec3 base = ramp(tc); if (m > 6.5 && m < 7.5) base = ramp(fract(c.x + c.y * 0.25)); if (m > 8.5) base = c.rgb * 1.4;
  bool fades = m < 4.5 || (m > 6.5 && m < 7.5) || m > 8.5;
  float lf = fades ? smoothstep(0.0, 0.08, ageA) * (1.0 - smoothstep(0.65, 1.0, ageA)) * step(ageA, 0.999) : 1.0;
  float coc = abs(vz - uH.x) * uH.y * 0.35, bok = 1.0 + coc;
  float hb = hashu(ii + 78u), fw = length(wpos) - fract(uA.x * 0.11 + hb * 0.07) * 3.4; base *= 0.5 + 2.0 * hb * hb * hb * hb + 1.1 * exp(-fw * fw * 26.0);
  float pr2 = pr * pr, sz = uG.x * (0.42 + 0.3 * pr + 1.5 * pr2 * pr2 * pr2) * (1.0 + uE.y * 0.15) * pow(max(lf, 0.0001), 0.3);
  return vec4(base * lf / (bok * bok), sz * bok); }
`;
const PT_VS = HEAD + LOOK + `
in vec2 corner; in float id; out vec2 vUv; out vec4 vCol;
void main() {
  uint ii = uint(id); vec3 wpos = (st(tPos, ii).xyz - uC.xyz) * uC.w; vec4 vp = viewMatrix * vec4(wpos, 1.0); vec4 L = look(ii, wpos, -vp.z);
  vec2 q = corner;
  if (uE.x > 0.5 && uE.x < 1.5) { vec3 v3 = (viewMatrix * vec4(st(tVel, ii).xyz, 0.0)).xyz; vec2 vv = vec2(vp.x * v3.z - v3.x * vp.z, vp.y * v3.z - v3.y * vp.z); float ang = atan(vv.y, vv.x);
    float k = 1.0 + length(st(tVel, ii).xyz) * uC.w * uG.z * 0.6; q = vec2(q.x * k, q.y); q = vec2(q.x * cos(ang) - q.y * sin(ang), q.x * sin(ang) + q.y * cos(ang)); }
  gl_Position = projectionMatrix * vec4(vp.xyz + vec3(q * L.a, 0.0), 1.0); vUv = corner + 0.5;
  vCol = vec4(L.rgb * uG.y * uI.y, uE.x > 0.5 ? 1.2 : 1.8);
}`;
const PT_FS = `#version 300 es
precision highp float; in vec2 vUv; in vec4 vCol; out vec4 o;
void main() { float d = length(vUv - 0.5) * 2.0; float soft = pow(clamp(1.0 - d, 0.0, 1.0), vCol.a); o = vec4(vCol.rgb * soft, 1.0); }`;
const MESH_VS = HEAD + LOOK + `
in vec3 position; in vec3 normal; in float id; out vec3 vN; out vec3 vW; out vec3 vCol;
vec3 rot(vec3 p, vec3 e) { float cx = cos(e.x), sx = sin(e.x), cy = cos(e.y), sy = sin(e.y); vec3 a = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx); return vec3(a.x * cy + a.z * sy, a.y, -a.x * sy + a.z * cy); }
void main() {
  uint ii = uint(id); float pr = hashu(ii + 77u); vec3 wpos = (st(tPos, ii).xyz - uC.xyz) * uC.w; vec4 vp = viewMatrix * vec4(wpos, 1.0); vec4 L = look(ii, wpos, -vp.z);
  vec3 e = vec3(pr * 6.28 + uA.x * (pr - 0.5), hashu(ii + 78u) * 6.28 + uA.x * 0.7, 0.0); float s = L.a * (uE.x > 2.5 ? 1.1 : 1.3);
  vec3 w = rot(position, e) * s + wpos; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); vN = rot(normal, e); vW = w; vCol = L.rgb;
}`;
const MESH_FS = HEAD + `
uniform vec3 cameraPosition; in vec3 vN; in vec3 vW; in vec3 vCol; out vec4 o;
void main() {
  vec3 n = normalize(vN), vdir = normalize(cameraPosition - vW), base = vCol * 0.8, c = base * 0.12, kd = normalize(vec3(3.0, 5.0, 4.0));
  c += base * max(dot(n, kd), 0.0) * 0.9 + pow(max(dot(n, normalize(kd + vdir)), 0.0), 40.0) * 0.5;
  for (int k = 0; k < 2; k++) { vec4 lp = k == 0 ? uL1p : uL2p, lc = k == 0 ? uL1c : uL2c; vec3 ld = lp.xyz - vW; float dd = length(ld); vec3 l = ld / dd; float att = lp.w / (1.0 + dd * dd * 0.35);
    c += (base * max(dot(n, l), 0.0) + pow(max(dot(n, normalize(l + vdir)), 0.0), 60.0) * 0.8) * lc.rgb * att; }
  o = vec4(c + vCol * uG.y * 0.18 * uI.y, 1.0);
}`;
// ---------- posprocesado (a pantalla completa)
const FS_VS = `#version 300 es
in vec2 position; in vec2 uv; out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position, 0.0, 1.0); }`;
const FADE_FS = `#version 300 es
precision highp float; uniform vec4 fade; out vec4 o; void main() { o = fade; }`;
const BRIGHT_FS = `#version 300 es
precision highp float; uniform sampler2D tMap; uniform float th; in vec2 vUv; out vec4 o;
void main() { vec3 c = texture(tMap, vUv).rgb; float b = max(c.r, max(c.g, c.b)); o = vec4(min(c * clamp((b - th) / max(b, 1e-4), 0.0, 1.0), vec3(20.0)), 1.0); }`;
const BLUR_FS = `#version 300 es
precision highp float; uniform sampler2D tMap; uniform vec2 dir; in vec2 vUv; out vec4 o;
void main() { vec3 c = texture(tMap, vUv).rgb * 0.227; c += (texture(tMap, vUv + dir * 1.385).rgb + texture(tMap, vUv - dir * 1.385).rgb) * 0.316; c += (texture(tMap, vUv + dir * 3.231).rgb + texture(tMap, vUv - dir * 3.231).rgb) * 0.070; o = vec4(c, 1.0); }`;
const FINAL_FS = `#version 300 es
precision highp float; uniform sampler2D tScene, tBloom, tFlow; uniform float bloom, flowAmt, rgb, post, expo, t; uniform vec2 res; in vec2 vUv; out vec4 o;
vec3 aces(vec3 x) { return clamp(x * (x * 2.51 + 0.03) / (x * (x * 2.43 + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  vec3 fl = texture(tFlow, vUv).rgb; vec2 off = fl.rg * flowAmt * 0.25; float sp = length(fl.rg) * rgb * 0.03;   // el líquido arrastra la imagen; donde corre más, se separan los colores
  vec2 uv = vUv - off; vec2 dr = normalize(fl.rg + 1e-5) * sp;
  vec3 c = vec3(texture(tScene, uv + dr).r, texture(tScene, uv).g, texture(tScene, uv - dr).b) + texture(tBloom, uv).rgb * bloom;
  c = aces(c * expo);
  if (post > 0.01) { float lv = mix(24.0, 3.0, clamp(post, 0.0, 1.0)); c = floor(c * lv + 0.5) / lv; }
  o = vec4(pow(c, vec3(1.0 / 2.2)), 1.0);
}`;

export class P3DO {
  static async create(opt = {}) { const p = new P3DO(); p.init(opt); return p; }
  init() {
    this.canvas = document.createElement('canvas'); this.canvas.width = 640; this.canvas.height = 360;
    const r = this.renderer = new Renderer({ canvas: this.canvas, webgl: 2, dpr: 1, alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    const gl = this.gl = r.gl; if (!r.isWebgl2) throw new Error('OGL necesita WebGL2');
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('Sin texturas de coma flotante (EXT_color_buffer_float)');
    gl.getExtension('OES_texture_float_linear');
    this.gpu = false; this.name = 'OGL (WebGL2)'; this.st = {}; this.N = 0; this.rkind = -1; this.U = new Float32Array(NP); this.Ua = new Array(NP).fill(0);   // OGL quiere los arrays de uniformes como Array normal
    this.camera = new Camera(gl, { fov: 45, near: 0.05, far: 300 });
    const tri = new Triangle(gl); this.tri = tri;
    const prog = (vertex, fragment, uniforms, o = {}) => new Program(gl, { vertex, fragment, uniforms, depthTest: false, depthWrite: false, cullFace: false, ...o });
    this.simU = { U: { value: this.Ua }, side: { value: 1 }, tPos: { value: null }, tVel: { value: null }, tCol: { value: null }, camTex: { value: null }, depTex: { value: null } };
    this.simMesh = new Mesh(gl, { geometry: tri, program: prog(SIM_VS, SIM_FS, this.simU) });
    this.fade = { value: [0, 0, 0, 0.1] }; this.fadeMesh = new Mesh(gl, { geometry: tri, program: prog(SIM_VS, FADE_FS, { fade: this.fade }, { transparent: true }) });
    this.brightU = { tMap: { value: null }, th: { value: 1 } }; this.brightMesh = new Mesh(gl, { geometry: tri, program: prog(FS_VS, BRIGHT_FS, this.brightU) });
    this.blurU = { tMap: { value: null }, dir: { value: new Vec2() } }; this.blurMesh = new Mesh(gl, { geometry: tri, program: prog(FS_VS, BLUR_FS, this.blurU) });
    this.finalU = { tScene: { value: null }, tBloom: { value: null }, tFlow: { value: null }, bloom: { value: 0 }, flowAmt: { value: 0 }, rgb: { value: 0 }, post: { value: 0 }, expo: { value: 1 }, t: { value: 0 }, res: { value: new Vec2() } };
    this.finalMesh = new Mesh(gl, { geometry: tri, program: prog(FS_VS, FINAL_FS, this.finalU) });
    this.flow = new Flowmap(gl, { size: 256, falloff: 0.25, dissipation: 0.96 }); this.brush = new Vec2(0.5, 0.5); this.brushV = new Vec2();
    this.depData = new Uint8Array(96 * 96 * 4); this.depTex = new Texture(gl, { image: this.depData, width: 96, height: 96, generateMipmaps: false, flipY: false, minFilter: gl.LINEAR });
    this.camTex = new Texture(gl, { image: new Uint8Array(16).fill(255), width: 2, height: 2, generateMipmaps: false }); this.simU.camTex.value = this.camTex; this.simU.depTex.value = this.depTex;
  }
  build(N, rk) {
    const gl = this.gl, side = Math.ceil(Math.sqrt(N));
    const RT = () => new RenderTarget(gl, { width: side, height: side, color: 3, type: gl.FLOAT, format: gl.RGBA, internalFormat: gl.RGBA32F, minFilter: gl.NEAREST, magFilter: gl.NEAREST, depth: false, generateMipmaps: false });
    this.sim = [RT(), RT()]; this.cur = 0; this.side = side; this.simU.side.value = side;
    const ids = new Float32Array(N); for (let i = 0; i < N; i++) ids[i] = i;
    let geo, prog;
    const LU = { U: { value: this.Ua }, side: { value: side }, tPos: { value: null }, tVel: { value: null }, tCol: { value: null } };
    if (rk < 2) { geo = new Geometry(gl, { corner: { size: 2, data: new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5]) }, id: { instanced: 1, size: 1, data: ids } });
      prog = new Program(gl, { vertex: PT_VS, fragment: PT_FS, uniforms: LU, transparent: true, depthTest: false, depthWrite: false, cullFace: false }); prog.setBlendFunc(gl.ONE, gl.ONE); }
    else { const sh = shapeData(rk), V = sh.length / 8, pos = new Float32Array(V * 3), nrm = new Float32Array(V * 3); for (let i = 0; i < V; i++) { pos.set(sh.subarray(i * 8, i * 8 + 3), i * 3); nrm.set(sh.subarray(i * 8 + 4, i * 8 + 7), i * 3); }
      geo = new Geometry(gl, { position: { size: 3, data: pos }, normal: { size: 3, data: nrm }, id: { instanced: 1, size: 1, data: ids } });
      prog = new Program(gl, { vertex: MESH_VS, fragment: MESH_FS, uniforms: LU, depthTest: true, depthWrite: true, cullFace: gl.BACK }); }
    if (this.mesh) { this.mesh.geometry.remove(); }
    this.mesh = new Mesh(gl, { geometry: geo, program: prog, frustumCulled: false }); this.LU = LU;
    this.N = N; this.rkind = rk; this.st.N = N; this.st.needInit = true;
  }
  targets(W, H) {
    if (this.tw === W && this.th === H) return; this.tw = W; this.th = H; const gl = this.gl;
    const hdr = (w, h, depth) => new RenderTarget(gl, { width: Math.max(1, w), height: Math.max(1, h), type: gl.HALF_FLOAT, format: gl.RGBA, internalFormat: gl.RGBA16F, depth: !!depth, minFilter: gl.LINEAR, generateMipmaps: false });
    this.scene = hdr(W, H, true); this.half = hdr(W >> 1, H >> 1); this.bA = hdr(W >> 2, H >> 2); this.bB = hdr(W >> 2, H >> 2); this.fresh = true;
  }
  frame(P, W, H, t, dt, ext) {
    const gl = this.gl, r = this.renderer, cfg = p3Config(P);
    if (cfg.N !== this.N || cfg.rk !== this.rkind) this.build(cfg.N, cfg.rk);
    if (this.canvas.width !== W || this.canvas.height !== H) r.setSize(W, H);
    this.targets(W, H);
    if (cfg.mode === 9) this.feedCam(ext); else this.st.camOn = 0;
    const ci = p3Params(this.st, P, W, H, t, dt, ext, this.U, this.rkind >= 2 ? 1 : 4), init = !!this.st.needInit; if (init) { this.U[IINIT] = 1; this.st.needInit = false; }
    for (let k = 0; k < NP; k++) this.Ua[k] = this.U[k];
    // simulación: lee de una pareja de texturas y escribe en la otra
    const a = this.sim[this.cur], b = this.sim[1 - this.cur]; this.simU.tPos.value = a.textures[0]; this.simU.tVel.value = a.textures[1]; this.simU.tCol.value = a.textures[2];
    r.render({ scene: this.simMesh, target: b, clear: false }); this.cur = 1 - this.cur; if (init) { this.U[IINIT] = 0; this.Ua[IINIT] = 0; }
    this.LU.tPos.value = b.textures[0]; this.LU.tVel.value = b.textures[1]; this.LU.tCol.value = b.textures[2];
    // cámara
    const cam = this.camera; cam.perspective({ fov: ci.fov, aspect: W / H, near: 0.05, far: 300 }); cam.position.set(...ci.pos); cam.lookAt(ci.target);
    // escena en HDR (estela: sin borrar, con velo)
    const tr = Math.min(0.985, P.p3Trail ?? 0), trail = tr > 0.01 && !init && !this.fresh, bg = ci.bg; this.fresh = false;
    gl.clearColor(bg[0], bg[1], bg[2], 1);
    if (trail) { this.fade.value = [bg[0], bg[1], bg[2], Math.pow(1 - tr, Math.min(3, dt * 60))]; r.render({ scene: this.fadeMesh, target: this.scene, clear: false }); r.color = false; }
    r.render({ scene: init ? (this.empty ||= new Transform()) : this.mesh, camera: cam, target: this.scene, clear: true }); r.color = true;   // sin estela se borra todo; con estela, solo la profundidad
    // bloom: brillos a la mitad y desenfoque a un cuarto (dos vueltas)
    this.brightU.tMap.value = this.scene.texture; this.brightU.th.value = 1.0; r.render({ scene: this.brightMesh, target: this.half });
    let src = this.half.texture; for (let k = 0; k < 2; k++) { this.blurU.tMap.value = src; this.blurU.dir.value.set((1 + k * 2) / (W >> 2), 0); r.render({ scene: this.blurMesh, target: this.bA });
      this.blurU.tMap.value = this.bA.texture; this.blurU.dir.value.set(0, (1 + k * 2) / (H >> 2)); r.render({ scene: this.blurMesh, target: this.bB }); src = this.bB.texture; }
    // mapa de flujo: el dedo, o un pincel que da vueltas y empuja con el bombo
    const T = ext && ext.touch, lv = ci.lv, mu = ci.mu, fl = this.flow; fl.aspect = W / H;
    if (T && T.on) { const nx = T.x, ny = 1 - T.y; this.brushV.set((nx - this.brush.x) / Math.max(dt, 1e-3) * 0.02, (ny - this.brush.y) / Math.max(dt, 1e-3) * 0.02); this.brush.set(nx, ny); }
    else { const nx = 0.5 + 0.32 * Math.sin(t * 0.7) * Math.cos(t * 0.23), ny = 0.5 + 0.28 * Math.sin(t * 0.53 + 1), k = (0.6 + lv[0] * mu * 2.5) * 0.02;
      this.brushV.set((nx - this.brush.x) / Math.max(dt, 1e-3) * k, (ny - this.brush.y) / Math.max(dt, 1e-3) * k); this.brush.set(nx, ny); }
    fl.mouse.copy(this.brush); fl.velocity.lerp(this.brushV, 0.5); fl.mesh.program.uniforms.uFalloff.value = (P.p3oFlowR ?? 0.5) * 0.25; fl.update();
    // composición en pantalla
    const F = this.finalU; F.tScene.value = this.scene.texture; F.tBloom.value = this.bB.texture; F.tFlow.value = fl.uniform.value;
    F.bloom.value = (P.p3Bloom ?? 0.8) * 1.1; F.flowAmt.value = (P.p3oFlow ?? 0.6); F.rgb.value = P.p3oRGB ?? 0.6; F.post.value = P.p3oPost ?? 0; F.expo.value = P.p3Exp ?? 1; F.t.value = t; F.res.value.set(W, H);
    r.render({ scene: this.finalMesh });
    return this.canvas;
  }
  feedCam(ext) {
    const st = this.st; st.camOn = 0; const el = ext && ext.srcEl; if (!el) return;
    const w = el.videoWidth || el.naturalWidth, h = el.videoHeight || el.naturalHeight; if (!w || !h) return;
    this.camTex.image = el; this.camTex.needsUpdate = true; this.simU.camTex.value = this.camTex;
    const d = ext.depth && ext.depth(); if (d && d.w === 96) { this.depData.set(d.data); this.depTex.image = this.depData; this.depTex.needsUpdate = true; }
    st.camAsp = w / h; st.camOn = 1;
  }
  probe(W, H) { const gl = this.gl; this.renderer.setSize(W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(1, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return this.canvas; }
  dispose() { try { const e = this.gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } catch {} }
  get modeNow() { return this.st.modeNow; }
  set modeNow(v) { this.st.modeNow = v; }
}
