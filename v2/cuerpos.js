// VISUALES 2 · CUERPO 3D · LOS CUERPOS (mando «Cuerpo», cuForma). Lee v2/notas/cuerpo.md, apartado «Cuerpos».
// El mismo baile y otro cuerpo, como los «trajes» de Universal Everything: la marioneta y el esqueleto de Google no cambian, cambia lo que se
// dibuja encima. Lo que se lee de lejos en una pista es la silueta y la luz, no la anatomía: por eso unos cuerpos cambian la silueta (piezas,
// caras planas, figuras) y otros el material; la música enciende el cuerpo (costuras, aristas, destellos), no lo deforma.
//   baja      = Prisma: la malla de Google reducida a caras planas (colapso de medias aristas con error cuadrático), cada cara con sus vértices.
//   piezas    = Androide y Esqueleto (de cristal): piezas rígidas, cada una atada a una junta de control (el giro entero, sin el reparto de la torsión).
//   gnm       = Neón (más piezas de armadura) y Látex: la misma malla de Google con otro material.
//   cubos, teselas, cristales, poliedros = Vóxel, Espejos, Cristales y Poliedros: el volumen hecho figuras sobre puntos repartidos por la piel (`reparte`).
// La cabeza: con «La del cuerpo» (cuCab 0) cada cuerpo trae la suya (CAB_DE: un personaje de caras.js, el cráneo, o su material o sus figuras sobre la
// cabeza de Google); con tu cara o un personaje, la cabeza la dibuja cuerpo-cara.js y aquí va solo lo de debajo del cuello.
import { compile } from './depth.js';
import { carasGL, LUZ_GL } from './caras.js';

// 30-dic-2026: el usuario quitó Estatua y Humano del selector (Humano sigue siendo el cuerpo de los presets antiguos: valor 0, escondido)
export const FORMAS = ['Humano', 'Prisma', 'Androide', 'Esqueleto', 'Neón', 'Látex', 'Vóxel', 'Espejos', 'Cristales', 'Poliedros', 'Armilar', 'Forja'];
const TIPO = [null, 'baja', 'piezas', 'piezas', 'gnm', 'gnm', 'cubos', 'teselas', 'cristales', 'poliedros', 'piezas', 'piezas'];
// con «La del cuerpo»: qué cabeza trae cada cuerpo (índice de cuCab; 0 = la de Google con el material del cuerpo)
export const CAB_DE = [0, 5, 7, 0, 4, 0, 0, 0, 0, 0, 0, 0];
const ECOS = 5, CTL = 100;   // índices de junta ≥ 100 = juntas de control (textura propia)
const lim = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// vectores
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]), nor = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// un eje perpendicular a u, lo más parecido a q
const perp = (u, q) => { let p = sub(q, mul(u, dot(q, u))); if (len(p) < 1e-4) p = sub([1, 0, 0], mul(u, u[0])); return nor(p); };

// ---------------------------------------------------------------- sombreadores
const H = `#version 300 es
precision highp float; precision highp int;
`;
const VS_F = H + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in uvec4 aI; layout(location=3) in vec4 aW; layout(location=4) in float aM; layout(location=5) in float aC; layout(location=6) in float aL; layout(location=9) in vec4 aX;
uniform highp sampler2D B, BJ; uniform int fila, filaJ; uniform mat4 VP; uniform float plano, tamP, alto, golpe, tiro, grave, mand; uniform vec3 Lp, bisagra; uniform vec4 ond[4];
out vec3 vP, vN, vR; out float vM, vC, vL; out vec4 vX;
float olasV(float c){ float s = 0.0; for (int i = 0; i < 4; i++) { float x = (c - ond[i].x) / ond[i].z; s += ond[i].y * exp(-x * x); } return s; }
float hx3(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 gira(vec3 v, vec3 k, float a){ float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }
void main(){ vec3 q = aP, nq = aN; float tp = aX.w;
  if (tp > 2.5 && tp < 4.5) { // cubo y poliedro: crecen con la ola que pasa y salen despedidos con el drop; el poliedro, además, gira sobre sí
    float w = olasV(aC), h = hx3(floor(aX.xyz * 157.0 + 0.5)); vec3 d = normalize(vec3(aX.x, (aX.y - 1.0) * 0.35, aX.z) + vec3(0.0, 0.0, 1e-4)), l = (aP - aX.xyz) * (0.84 + 0.55 * min(w, 1.2) + 0.25 * grave);
    if (tp > 3.5) { vec3 k = normalize(vec3(hx3(floor(aX.xyz * 157.0) + 1.0), hx3(floor(aX.xyz * 157.0) + 2.0), hx3(floor(aX.xyz * 157.0) + 3.0)) - 0.5 + 1e-3); float a = (tiro * (3.0 + 5.0 * h) + min(w, 1.2) * 0.7) * (h > 0.5 ? 1.0 : -1.0); l = gira(l, k, a); nq = gira(nq, k, a); }
    q = aX.xyz + l + d * tiro * (0.15 + 0.6 * h); }
  else if (tp > 5.5 && tp < 6.5) q += aN * tiro * (0.02 + 0.14 * hx3(floor(aX.xyz * 157.0 + 0.5)));   // tesela: se levanta con el drop
  else if (tp > 0.5 && tp < 1.5) q += aN * (tiro * (0.04 + 0.22 * aX.z) + grave * 0.004 * aX.z);   // cara plana: se separa con el drop
  if (tp > 4.5 && tp < 5.5) { float c = cos(mand), s = sin(mand); vec3 d = q - bisagra; q = bisagra + vec3(d.x, d.y * c - d.z * s, d.y * s + d.z * c); nq = vec3(nq.x, nq.y * c - nq.z * s, nq.y * s + nq.z * c); }   // mandíbula
  vec4 p = vec4(q, 1.0); vec3 o = vec3(0.0), n = vec3(0.0);
  for (int k = 0; k < 4; k++) { float w = aW[k]; if (w <= 0.0) continue; uint id = aI[k]; vec4 r0, r1, r2;
    if (id >= ${CTL}u) { int i = int(id - ${CTL}u) + filaJ; r0 = texelFetch(BJ, ivec2(0, i), 0); r1 = texelFetch(BJ, ivec2(1, i), 0); r2 = texelFetch(BJ, ivec2(2, i), 0); }
    else { int i = int(id) + fila; r0 = texelFetch(B, ivec2(0, i), 0); r1 = texelFetch(B, ivec2(1, i), 0); r2 = texelFetch(B, ivec2(2, i), 0); }
    o += w * vec3(dot(r0, p), dot(r1, p), dot(r2, p)); n += w * vec3(dot(r0.xyz, nq), dot(r1.xyz, nq), dot(r2.xyz, nq)); }
  if (plano > 0.5 && plano < 1.5) { o -= Lp * (o.y / Lp.y); o.y = 0.002; }
  if (plano > 1.5) { o.y = -o.y; n.y = -n.y; }
  vP = o; vN = n; vR = aX.w > 2.5 && (aX.w < 4.5 || aX.w > 5.5) ? aP : q; vM = aM; vC = aC; vL = aL; vX = aX; gl_Position = VP * vec4(o, 1.0); gl_PointSize = tamP * alto / max(gl_Position.w, 0.2); }`;

const FS_F = H + `in vec3 vP, vN, vR; in float vM, vC, vL; in vec4 vX; out vec4 o;
uniform int est, forma; uniform vec3 eye, Lk, Lr, cB, cA, cR, cF; uniform vec4 ond[4], mus; uniform float luz, amb, t, alfa, sombra, onda, mGNM, tiro;
${carasGL(-1)}
vec3 Ka, Ra;
// lo que se refleja: un estudio con dos tiras de luz (la principal y el contraluz) y, en Látex, cajas de luz verticales como en una sesión de moda
vec3 entorno(vec3 r){ float a = dot(r, Lk), b = dot(r, Lr); vec3 e = mix(vec3(.010, .011, .014), vec3(.085, .09, .105), smoothstep(-.2, .9, r.y)) + Ka * (smoothstep(.72, .90, a) * 1.5 + smoothstep(.2, .95, a) * .2) + Ra * (smoothstep(.66, .86, b) * 1.6 + smoothstep(0., .9, b) * .2);
  if (forma == 5) { float az = atan(r.z, r.x); e = vec3(.004) + Ka * 2.2 * smoothstep(.93, .985, cos(az * 3. + .6)) * smoothstep(-.35, .15, r.y) * smoothstep(.95, .55, r.y) + Ra * 2.6 * smoothstep(.70, .88, b) + vec3(.9, .9, 1.) * .9 * smoothstep(.93, .99, r.y); }
  if (forma == 7) { e = mix(cB * .05 + vec3(.01), Ka * .16, smoothstep(-.3, .9, r.y)) + Ra * .08 * pow(max(1. - abs(r.y), 0.), 3.); for (int i = 0; i < 14; i++) { float fi = float(i), an = fi * 2.39 + t * (.18 + .04 * mod(fi, 3.)) * (mod(fi, 2.) * 2. - 1.); vec3 d = normalize(vec3(cos(an), sin(fi * 2.3) * .6 + .1, sin(an))); e += mix(Ka, Ra, fract(fi * .37)) * smoothstep(.990, .998, dot(r, d)) * (5. + 3. * fract(fi * .61)); } }   // focos de discoteca que giran
  if (forma == 10) e += vec3(.30, .24, .16) * smoothstep(.15, .95, r.y) * luz + vec3(.10, .085, .06) * smoothstep(.6, -.2, abs(r.y)) * luz;   // armilar: una cúpula cálida y un horizonte, para que el oro se lea como oro
  return e; }
float hx3(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
${LUZ_GL}
float olas(float c){ float s = 0.0; for (int i = 0; i < 4; i++) { float x = (c - ond[i].x) / ond[i].z; s += ond[i].y * exp(-x * x); } return s; }
float ancho(float x){ return max(fwidth(x), 1e-5); }
// la línea de una rejilla en metros (paso k), con su anchura w y el borde a un píxel
float rej(float x, float k, float w){ float d = abs(fract(x / k + .5) - .5) * k, a = ancho(x); return smoothstep(w + a, w - a, d); }
void main(){ if (sombra > 0.5) { o = vec4(0.0, 0.0, 0.0, alfa); return; }
  vec3 v = normalize(eye - vP), n = vN; float ln_ = length(n); n = ln_ > 1e-7 ? n / ln_ : v; if (!gl_FrontFacing) n = -n;
  float m = floor(vM + 0.5); if (m < 9.5) { if (m == 2.0) discard; if (mGNM > 0.5) m = m == 1.0 ? mGNM + 5.0 : m >= 3.0 ? mGNM + 6.0 : mGNM; }
  if (est == 12) { o = vec4(length(vP - eye), 0.0, 0.0, 1.0); return; }
  float nv = max(dot(n, v), 0.0), fr = pow(1.0 - nv, 3.0), w = olas(vC) * onda, alt = smoothstep(.15, 1.65, vR.y); vec3 acc = mix(cA, cR, forma == 4 ? alt : 0.);
  if (est == 11) { o = vec4(cB * 0.035 * (0.4 + 0.6 * max(dot(n, Lk), 0.0)) + cF, 1.0); return; }
  if (est == 10) { vec3 c = (acc * (0.55 + 0.6 * fr) + cR * 0.25 * max(dot(n, Lr), 0.0)) * luz * (0.65 + 0.35 * nv) + mix(acc, vec3(1.0), 0.6) * w * 2.2; o = vec4(c * alfa * clamp(vL / 0.018, 0.12, 1.0), 1.0); return; }
  if (est == 2) { vec3 c = acc * (0.035 + 1.25 * pow(1.0 - nv, 2.2)) * luz + cR * 0.06 * fr + mix(acc, vec3(1.0), 0.5) * w * (0.35 + 1.4 * fr); if (m == 21. || m == 23.) c *= 0.45; o = vec4(c * alfa, 1.0); return; }
  if (est == 3) { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; float di = max(dot(n, Lk), 0.0), k = exp(-r * 3.0);
    vec3 c = (acc * (0.25 + 0.75 * di) + cR * fr * 0.6) * luz * 0.55 + mix(acc, vec3(1.0), 0.4) * w * 1.6; o = vec4(c * k * alfa * clamp(vL / 0.016, 0.2, 1.0), 1.0); return; }
  // ---- Arcilla: el material de cada cuerpo, con la luz de las cabezas (caras.js)
  Mate q = Mate(vec3(.5), 0., .4, vec3(0.), 0., 0., .2); float ao = 1., lav = 1.; vec3 sube = vec3(0.);   // sube = luz propia que no se comprime
  float pul = mus.w;   // golpe (1 al caer, baja en unos 200 ms)
  if (m == 10.) { // PRISMA: cada cara un color pastel; a veces ajedrez, degradado o cromo; la arista, un tubo de luz
    float h = vX.z, h2 = fract(h * 7.13 + .21); vec3 b = vec3(vX.xy, 1. - vX.x - vX.y), bw = max(fwidth(b), vec3(1e-5)), qq = b / bw; float d = min(qq.x, min(qq.y, qq.z));
    vec3 A = vec3(1., .34, .66), Bc = vec3(.30, .84, 1.), C = vec3(.56, .36, 1.), D = vec3(1., .74, .42), F = vec3(.93, .90, 1.); q.c = h < .26 ? A : h < .52 ? C : h < .74 ? Bc : h < .86 ? D : F; q.ru = .22; q.pi = .1;
    if (h2 > .82) { vec3 g = floor(vR / .016); float c = mod(g.x + g.y + g.z, 2.); q.c = mix(vec3(.05, .02, .16), q.c, mix(c, .5, smoothstep(.004, .009, length(fwidth(vR))))); } else if (h2 > .64) q.c = mix(q.c, vec3(.10, .04, .36), smoothstep(.0, .9, b.x)); else if (h2 < .09) { q.c = vec3(.9, .92, 1.); q.me = 1.; q.ru = .10; }
    float fl = step(1. - mus.x * .22, fract(h * 13.7 + floor(t * 2.) * .37)) * pul;   // con el bombo, algunas caras se encienden
    vec3 ne = mix(cA, cR, smoothstep(.3, 1.6, vR.y)); float ed = smoothstep(1.6, .4, d), glo = exp(-d * .45);
    q.em = ne * (ed * (.75 + 2.2 * mus.x * pul + 1.1 * mus.y + 2.0 * w) + glo * (.04 + .25 * mus.x * pul)) + q.c * fl * .9 + q.c * w * .5; }
  else if (m >= 20. && m < 30.) { // ANDROIDE: porcelana en carcasas, juntas de grafito y costuras de luz
    float s = vX.x, an = vX.z, gr = smoothstep(.035, .0, min(s, 1. - s)) * step(vX.w, 1.5);
    if (m == 20.) { q.c = mix(vec3(.90, .885, .865), cB * 1.25, .18); q.ru = .24; q.pi = .25; q.h = -.0012 * (rej(an * 6.2832, 6.2832 / 2., .03) * step(vX.w, .5) + gr); ao = 1. - .5 * gr; }
    else if (m == 21.) { q.c = vec3(.045, .045, .05); q.me = .85; q.ru = .32; }
    else if (m == 22.) { q.c = vec3(.03); q.ru = .2; q.em = acc * (.35 + 2.6 * w + 1.6 * mus.x * pul + .5 * mus.y); }
    else if (m == 23.) { q.c = vec3(.012); q.ru = .55; }
    else if (m == 25.) { q.c = vec3(.02, .02, .025); q.me = .2; q.ru = .06; q.em = acc * .08 * (1. + 3. * w); }   // ojos: cristal oscuro
    else { q.c = vec3(.05); q.ru = .5; } }
  else if (m >= 30. && m < 40.) { // ESQUELETO DE CRISTAL (lo pidió el usuario: nada realista). Se suma a lo de detrás: borde que se abre en colores como un prisma, brillo de cristal, cáustica en el centro de cada hueso y orbes de luz en las juntas
    if (m == 35.) discard;
    float rim = 1. - nv; vec3 tin = mix(acc, cR, .5 + .5 * sin(vR.y * 7. + vX.z * 6.2832)), rf = reflect(-v, n);
    vec3 disp = vec3(pow(rim, 1.7), pow(rim, 2.2), pow(rim, 2.8));
    float sp = pow(max(dot(rf, Lk), 0.), 90.) * 1.5 + pow(max(dot(rf, Lr), 0.), 30.) * .5 + smoothstep(.93, .99, rf.y) * .35, core = pow(nv, 6.) * (.3 + .7 * cn3(vR * 95. + vec3(0., t * .3, 0.))) * smoothstep(.004, .03, length(fwidth(n)));
    vec3 c = (tin * disp * 1.1 + mix(tin, vec3(1.), .45) * core * .3 + vec3(sp) + cB * .025) * luz;
    c += mix(tin, vec3(1.), .4) * w * (.3 + 1.7 * rim) + tin * pul * mus.x * .4 * rim;
    if (m == 31.) c *= .6;
    if (m == 32.) c = mix(acc, vec3(1.), .5) * (.7 + 2.4 * w + 1.5 * pul * mus.x) * (.35 + .65 * nv);
    o = vec4(c * alfa, alfa); return; }
  else if (m >= 50. && m < 60.) { // NEÓN: traje negro satinado con una rejilla de luz pegada al cuerpo; placas de armadura con el filo encendido
    float g = max(rej(vR.y, .055, .0011), max(rej(vR.x, .07, .0009), rej(vR.z, .07, .0009)) * .8);
    q.c = vec3(.016, .016, .022); q.me = .35; q.ru = .26;
    if (m == 51.) { q.c = vec3(.035, .035, .045); q.me = .85; q.ru = .18; float s = vX.x, an = vX.z; g = max(smoothstep(.06, .0, min(min(s, 1. - s), min(an, 1. - an) * 2.)) * 1.4, g * .3); }
    if (m == 55.) { q.c = vec3(.01); q.em = acc * (1. + 2.5 * w); g = 0.; }
    if (m == 56.) g = 0.;
    float run = .5 + .5 * sin(vR.y * 14. - t * 3.);   // la luz sube por las líneas
    q.em += acc * g * (.55 + .5 * run * mus.y + 3.0 * w + 1.4 * mus.x * pul); }
  else if (m >= 60. && m < 70.) { // LÁTEX: negro de espejo; lo hacen las cajas de luz que se reflejan y el contraluz
    q.c = vec3(.006, .006, .008); q.me = .12; q.ru = .075; q.pi = 0.;
    if (m == 65.) { q.c = vec3(.01); q.ru = .03; q.em = cR * .05; }
    if (m == 66.) q.c = vec3(.012, .006, .006);
    q.em += cR * pow(1. - nv, 4.) * (.4 + 1.2 * w) * luz + acc * w * .5 * fr; }
  else if (m >= 70. && m < 80.) { // VÓXEL: cubos de plástico con el canto oscuro; color por altura en cuatro escalones
    vec3 lc = (vR - vX.xyz) / max(vL, 1e-4); vec3 aq = abs(lc); float s1 = max(aq.x, max(aq.y, aq.z)), s3 = min(aq.x, min(aq.y, aq.z)), s2 = aq.x + aq.y + aq.z - s1 - s3, ca = smoothstep(.80, .93, s2);
    float hc = ch3(floor(vX.xyz * 157. + .5) + 7.), e = floor(alt * 5. + .9 * hc - .45) / 4.;   // degradado en escalones, con los bordes mezclados como un dibujo de píxeles
    q.c = mix(cA, cR, clamp(e, 0., 1.)) * (floor(hc * 3.) / 3. * .35 + .72); if (hc > .93) q.c = mix(q.c, vec3(1.), .6); if (hc < .07) q.c = cB * 1.4 + .04; q.ru = .5; q.pi = .1;
    q.c *= 1. - .78 * ca; q.em = acc * w * (1.2 - ca) + q.c * pul * mus.x * step(.85, hc) * .9; }
  else if (m >= 80. && m < 90.) { // ESPEJOS: teselas de espejo como una bola de discoteca; destellan cuando un foco cae en su ángulo y con el golpe
    if (m == 80.) { vec3 nr = normalize(cross(dFdx(vR), dFdy(vR))), tt = abs(nr.y) > .95 ? vec3(1., 0., 0.) : normalize(cross(vec3(0., 1., 0.), nr)), bb = cross(nr, tt), lc = vR - vX.xyz; float h = hx3(floor(vX.xyz * 157. + .5)), bo = smoothstep(.72, .96, max(abs(dot(lc, tt)), abs(dot(lc, bb))) / max(vL, 1e-4));
      q.c = vec3(.92); q.me = 1.; q.ru = .045 + .05 * h; ao = 1. - .8 * bo;
      float ch = step(.982 - .03 * mus.z, fract(h * 31.7 + floor(t * 7.) * .173)); q.em = vec3(1.) * ch * (.4 + 1.2 * mus.z) + mix(acc, vec3(1.), .5) * (w * 1.3 + pul * mus.x * step(.75, h) * 1.4) * (1. - bo); }
    else { q.c = vec3(.012); q.ru = .7; } }
  else if (m >= 90. && m < 100.) { // CRISTALES: prismas que brotan de la piel; la luz entra por la base y sale por la punta
    if (m == 90.) { float s = clamp(length(vR - vX.xyz) / max(vL, 1e-4), 0., 1.), h = hx3(floor(vX.xyz * 157. + .5)); vec3 tin = mix(acc, cR, h); float rim = pow(1. - nv, 2.);
      q.c = mix(tin, vec3(1.), .2) * .1; q.me = .55; q.ru = .035 + .04 * h; q.pi = 0.;
      q.em = tin * (rim * (.3 + .6 * s) + s * s * (.25 + .5 * mus.y)) + mix(tin, vec3(1.), .5) * w * (.4 + 1.8 * s) + tin * pul * mus.x * step(.65, h) * 1.3; }
    else { q.c = vec3(.012, .011, .016); q.me = .5; q.ru = .14; } }
  else if (m >= 100. && m < 110.) { // POLIEDROS: cada cara de un color de la paleta; algunos de espejo
    vec3 nr = normalize(cross(dFdx(vR), dFdy(vR))), ce = floor(vX.xyz * 157. + .5); float h = hx3(ce), hf = hx3(floor(nr * 4. + .5) * 7.1 + ce); vec3 P0 = mix(cA, cR, h);
    q.c = hf < .4 ? P0 : hf < .7 ? mix(P0, vec3(1.), .5) : P0 * .3 + cB * .12; q.ru = .3; q.me = .05; if (h > .9) { q.c = vec3(.9); q.me = 1.; q.ru = .07; }
    q.em = P0 * w * 1.1 + q.c * pul * mus.x * step(.8, hf) * .8; }
  else if (m >= 110. && m < 120.) { // ARMILAR: oro pulido; una cuenta de luz corre por cada varilla y cada aro, y la ola de la música los enciende
    vec3 oro = clamp(cB * 1.3 + .05, 0., 1.); float run = pow(.5 + .5 * sin(vX.x * 12.566 - t * 2.2 + vX.y * 6.2832), 10.);
    if (m == 110.) { q.c = oro; q.me = 1.; q.ru = .13 + .08 * vX.y; q.em = acc * (w * (.25 + 1.6 * run) + run * (.04 + .22 * mus.y)); }
    else if (m == 111.) { q.c = mix(oro, vec3(1.), .25); q.me = 1.; q.ru = .05; q.em = acc * w * .3; }
    else { q.c = vec3(.02); q.em = mix(acc, vec3(1.), .45 * nv * nv) * (.2 + .8 * nv * nv) * (.45 + 2.6 * w + 1.4 * mus.x * pul); } }
  else if (m >= 120. && m < 130.) { // FORJA: hierro tiznado que arde por los cantos, más por dentro (el calor sale del hueco); las brasas se mueven despacio y suben
    vec3 hot = mix(cA, vec3(1., .86, .62), .3); float br = cn3(vR * 55. + vec3(0., -t * .6, t * .2)), fl = smoothstep(.25, .85, br);
    if (m == 120.) { float cara = vX.z, filo = cara > 3.5 ? pow(1. - (cara - 4.), 6.) * .8 + pow(cara - 4., 12.) * .25 : cara > 2.5 ? .7 : cara > 1.5 ? 1. : .45;
      q.c = vec3(.013, .011, .010) + cB * .02; q.me = .5; q.ru = .5 + .15 * vX.y;
      q.em = hot * filo * (.03 + 2.4 * fl * fl * fl) * (.45 + 2.2 * w + 1.2 * mus.x * pul) + hot * w * filo * .1; }
    else if (m == 121.) { q.c = vec3(.02, .018, .017); q.me = .8; q.ru = .34; q.em = cA * fl * fl * .12 * (1. + 4. * w); }
    else if (m == 122.) { q.c = vec3(.02); q.em = hot * (.35 + .6 * fl + 2.4 * w + 1.5 * mus.x * pul); }
    else { q.c = vec3(.02); q.em = mix(hot, vec3(1.), .55) * (1.1 + 1.8 * w + 2. * mus.x * pul); } }
  Ka = vec3(1., .93, .82) * luz * .95; Ra = cR * cR * 1.5 * luz;
  if (forma == 7) { Ka = mix(cA, vec3(1.), .35) * luz; Ra = cR * luz * 1.2; }   // espejos: los focos son los colores
  vec3 nn = q.h != 0. ? relieve(n, vP, q.h) : n;
  vec3 c = ilumina(q, nn, v, Lk, Lr, Ka, Ra, 1., ao);
  c = max(c, 0.) * .82; { float x = max(c.r, max(c.g, c.b)); if (x > .36) c *= (.36 + .64 * (1. - exp(-(x - .36) / .64))) / x; } c = sqrt(c);
  c *= .55 + .45 * smoothstep(-.05, .35, vP.y);
  c += cA * w * (.06 + .35 * fr) * lav + sube;
  o = vec4(c, alfa); }`;

// ---------------------------------------------------------------- malla de piezas
class Malla {
  constructor() { this.P = []; this.N = []; this.J = []; this.M = []; this.C = []; this.L = []; this.X = []; this.T = []; }
  get n() { return this.P.length / 3; }
  v(p, j, m, c, l, x) { this.P.push(p[0], p[1], p[2]); this.N.push(0, 0, 0); this.J.push(j); this.M.push(m); this.C.push(c); this.L.push(l); this.X.push(x[0], x[1], x[2], x[3]); return this.n - 1; }
  t(a, b, c) { this.T.push(a, b, c); }
  // normales suaves dentro de una pieza (de i0 en adelante)
  normales(i0, t0) { const P = this.P, N = this.N, T = this.T; for (let k = t0; k < T.length; k += 3) { const a = T[k], b = T[k + 1], c = T[k + 2], e1 = [P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]], e2 = [P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]], f = cross(e1, e2); for (const i of [a, b, c]) { N[i * 3] += f[0]; N[i * 3 + 1] += f[1]; N[i * 3 + 2] += f[2]; } }
    for (let i = i0; i < this.n; i++) { const q = nor([N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]); N[i * 3] = q[0]; N[i * 3 + 1] = q[1]; N[i * 3 + 2] = q[2]; } }
}
// secciones (θ → punto de la circunferencia unidad deformada)
const SEC = { red: th => [Math.cos(th), Math.sin(th)], cua: (p = 4) => th => { const c = Math.cos(th), s = Math.sin(th); return [Math.sign(c) * Math.abs(c) ** (2 / p), Math.sign(s) * Math.abs(s) ** (2 / p)]; } };
// Constructor de piezas sobre el esqueleto en reposo (con la identidad puesta). cam(j, p) = distancia por el esqueleto desde la cadera (para la luz).
class Piezas {
  constructor(B, cam, rnd) { this.B = B; this.cam = cam; this.rnd = rnd; }
  // Tubo de a a b: perfil = [[s, rx, ry, duro?]] (s 0-1 por el eje; radios en metros a lo largo de e1 y e2), sección, lados, juntas, material.
  // o.e1 = hacia dónde mira el radio rx; o.ang = [desde, hasta] para piezas abiertas (láminas curvas); o.tapa = cerrar los extremos.
  tubo(j, a, b, perfil, o = {}) { const B = this.B, i0 = B.n, t0 = B.T.length, u = nor(sub(b, a)), L = len(sub(b, a)), e1 = perp(u, o.e1 || [0, 0, 1]), e2 = cross(u, e1), sec = o.sec || SEC.red, n = o.lados || 14, m = o.m ?? 20, r0 = this.rnd(), ang = o.ang, abierto = !!ang, nn = abierto ? n + 1 : n, lr = o.l ?? Math.max(0.004, L / Math.max(4, perfil.length));
    const anillos = []; perfil.forEach((pp, k) => { const veces = pp[3] && k > 0 && k < perfil.length - 1 ? 2 : 1; for (let v = 0; v < veces; v++) anillos.push(pp); });
    const fila = (pp) => { const s = pp[0], c = add(a, mul(u, s * L + (pp[4] || 0))), base = B.n; for (let i = 0; i < nn; i++) { const f = abierto ? i / n : i / n, th = abierto ? ang[0] + (ang[1] - ang[0]) * f : f * Math.PI * 2, q = sec(th), off = add(mul(e1, q[0] * pp[1]), mul(e2, q[1] * pp[2])); B.v(add(c, off), j, m, this.cam(j, add(c, off)), lr, [s, r0, abierto ? f : f, o.w ?? 0]); } return base; };
    const bases = anillos.map(fila);
    for (let k = 0; k + 1 < bases.length; k++) { if (anillos[k] === anillos[k + 1]) continue; const A = bases[k], C = bases[k + 1]; for (let i = 0; i < n; i++) { const i1 = abierto ? i + 1 : (i + 1) % n; B.t(A + i, C + i, C + i1); B.t(A + i, C + i1, A + i1); } }
    B.normales(i0, t0);
    if (o.tapa) for (const [k, sg] of [[0, -1], [anillos.length - 1, 1]]) { const pp = anillos[k]; if (pp[1] < 1e-4) continue; const c = add(a, mul(u, pp[0] * L + (pp[4] || 0))), base = B.n, ce = B.v(c, j, m, this.cam(j, c), lr, [pp[0], r0, 0, o.w ?? 0]); for (let i = 0; i < n; i++) { const th = i / n * Math.PI * 2, q = sec(th); B.v(add(c, add(mul(e1, q[0] * pp[1]), mul(e2, q[1] * pp[2]))), j, m, this.cam(j, c), lr, [pp[0], r0, i / n, o.w ?? 0]); }
      const nd = mul(u, sg); for (let i = 0; i <= n; i++) { const x = ce + i; B.N[x * 3] = nd[0]; B.N[x * 3 + 1] = nd[1]; B.N[x * 3 + 2] = nd[2]; } for (let i = 0; i < n; i++) { const p = base + 1 + i, q = base + 1 + (i + 1) % n; if (sg > 0) B.t(ce, p, q); else B.t(ce, q, p); } }
    return { u, e1, e2, L }; }
  // bola (esfera achatada si r es un vector)
  bola(j, c, r, o = {}) { const rr = Array.isArray(r) ? r : [r, r, r], N = o.lados || 12, pf = []; for (let k = 0; k <= N / 2; k++) { const f = k / (N / 2), th = -Math.PI / 2 + f * Math.PI; pf.push([f, Math.cos(th), Math.cos(th)]); }
    const u = o.eje || [0, 1, 0], a = sub(c, mul(u, rr[1])), b = add(c, mul(u, rr[1])); const pr = pf.map(p => [p[0], p[1] * rr[0], p[2] * rr[2]]); pr[0][1] = pr[0][2] = 0; pr[pr.length - 1][1] = pr[pr.length - 1][2] = 0;
    // el perfil en s con la forma de la esfera: s = (1 - cos)/2
    for (let k = 0; k < pr.length; k++) pr[k][0] = (1 - Math.cos(k / (pr.length - 1) * Math.PI)) / 2;
    return this.tubo(j, a, b, pr, { lados: N, m: o.m ?? 21, e1: o.e1 || [1, 0, 0], w: o.w ?? 2, l: o.l }); }
  // hueso largo: caña fina y cabezas gruesas (perfil de hueso de verdad), con la sección algo aplastada
  hueso(j, a, b, r, o = {}) { const c1 = o.c1 ?? 2.0, c2 = o.c2 ?? 1.8, pf = []; const N = o.n || 12; for (let k = 0; k <= N; k++) { const s = k / N, e = 1 + (c1 - 1) * Math.exp(-(((s - .02) / .09) ** 2)) + (c2 - 1) * Math.exp(-(((s - .98) / .09) ** 2)), cap = Math.sqrt(lim(Math.min(s, 1 - s) / .03)); pf.push([s, r * e * (.35 + .65 * cap), r * e * (o.ap ?? .85) * (.35 + .65 * cap)]); }
    return this.tubo(j, a, b, pf, { lados: o.lados || 9, m: o.m ?? 30, e1: o.e1, w: 1, l: o.l ?? r * 2, tapa: true }); }
  // curva (lista de puntos) hecha tubo: costillas, clavículas
  curva(j, pts, r, o = {}) { const B = this.B, i0 = B.n, t0 = B.T.length, n = o.lados || 7, m = o.m ?? 30, base = []; let e1p = o.e1 || [0, 1, 0];
    for (let k = 0; k < pts.length; k++) { const p = pts[k], tg = nor(sub(pts[Math.min(k + 1, pts.length - 1)], pts[Math.max(k - 1, 0)])), e1 = perp(tg, e1p), e2 = cross(tg, e1), s = k / (pts.length - 1), rr = typeof r === 'function' ? r(s) : r, ry = rr * (o.ap ?? 1), b0 = B.n;
      for (let i = 0; i < n; i++) { const th = i / n * Math.PI * 2; B.v(add(p, add(mul(e1, Math.cos(th) * ry), mul(e2, Math.sin(th) * rr))), j, m, this.cam(j, p), rr * 2, [s, 0, i / n, 1]); } base.push(b0); e1p = e1; }
    for (let k = 0; k + 1 < base.length; k++) for (let i = 0; i < n; i++) { const A = base[k], C = base[k + 1], i1 = (i + 1) % n; B.t(A + i, C + i, C + i1); B.t(A + i, C + i1, A + i1); }
    B.normales(i0, t0); }
  // lámina: un contorno (puntos en orden) con grosor g según la normal nd; para escápulas y el esternón
  lamina(j, pts, nd, g, o = {}) { const B = this.B, i0 = B.n, t0 = B.T.length, m = o.m ?? 30, n = pts.length, c = mul(pts.reduce((s, p) => add(s, p), [0, 0, 0]), 1 / n), d = mul(nor(nd), g / 2);
    const ca = [B.v(add(c, d), j, m, this.cam(j, c), g * 4, [.5, 0, 0, 1]), B.v(sub(c, d), j, m, this.cam(j, c), g * 4, [.5, 0, 0, 1])], an = [], bn = []; for (const p of pts) { an.push(B.v(add(p, d), j, m, this.cam(j, p), g * 4, [0, 0, 0, 1])); bn.push(B.v(sub(p, d), j, m, this.cam(j, p), g * 4, [0, 0, 0, 1])); }
    for (let i = 0; i < n; i++) { const k = (i + 1) % n; B.t(ca[0], an[i], an[k]); B.t(ca[1], bn[k], bn[i]); B.t(an[i], bn[i], bn[k]); B.t(an[i], bn[k], an[k]); }
    B.normales(i0, t0); }
  // triángulo con la cara hacia nd: con las dos caras a la vista, el sombreado no se invierte
  tri(a, b, c, nd) { const P = this.B.P, f = cross([P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]], [P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]]); if (dot(f, nd) < 0) this.B.t(a, c, b); else this.B.t(a, b, c); }
  // varilla recta de a a b
  varilla(j, a, b, r, o = {}) { if (len(sub(b, a)) < 1e-4) return; return this.tubo(j, a, b, [[0, r, r], [1, r, r]], { lados: o.lados || 6, m: o.m ?? 110, tapa: o.tapa ?? true, e1: o.e1, w: 0, l: o.l ?? r * 4 }); }
  // aro (toro) alrededor del eje ax: R = radio (o [a lo largo de e1, de e2]); r = [grueso hacia fuera, ancho a lo largo del eje]; p = sección (2 redonda, 5 cinta plana)
  aro(j, c, ax, R, r, o = {}) { const B = this.B, u = nor(ax), e1 = perp(u, o.e1 || [0, 1, 0]), e2 = cross(u, e1), N = o.n || 32, n = o.lados || 6, m = o.m ?? 110, Ra = Array.isArray(R) ? R : [R, R], rr = Array.isArray(r) ? r : [r, r], p = o.p || 2, r0 = this.rnd(), l = o.l ?? Math.max(rr[0], rr[1]) * 4, base = B.n;
    const se = x => Math.sign(x) * Math.abs(x) ** (2 / p), gr = x => Math.sign(x) * Math.abs(x) ** (2 - 2 / p);
    for (let k = 0; k < N; k++) { const th = k / N * 2 * Math.PI, ct = Math.cos(th), st = Math.sin(th), P0 = add(c, add(mul(e1, ct * Ra[0]), mul(e2, st * Ra[1]))), T = nor(add(mul(e1, -st * Ra[0]), mul(e2, ct * Ra[1]))), rd = nor(cross(T, u));
      for (let i = 0; i < n; i++) { const ph = (i + .5) / n * 2 * Math.PI, cp = Math.cos(ph), sp = Math.sin(ph), q = add(P0, add(mul(rd, se(cp) * rr[0]), mul(u, se(sp) * rr[1]))), nn = nor(add(mul(rd, gr(cp) / rr[0]), mul(u, gr(sp) / rr[1]))), x = B.v(q, j, m, this.cam(j, q), l, [k / N, r0, i / n, 0]); B.N[x * 3] = nn[0]; B.N[x * 3 + 1] = nn[1]; B.N[x * 3 + 2] = nn[2]; } }
    for (let k = 0; k < N; k++) for (let i = 0; i < n; i++) { const k1 = (k + 1) % N, i1 = (i + 1) % n, a = base + k * n + i, b = base + k1 * n + i, cc = base + k1 * n + i1, d = base + k * n + i1, nd = [B.N[a * 3], B.N[a * 3 + 1], B.N[a * 3 + 2]]; this.tri(a, b, cc, nd); this.tri(a, cc, d, nd); } }
  // arandela: chapa de grosor g entre un contorno de fuera (A) y otro de dentro (D), con el mismo número de puntos, perpendicular a u. Cada cara con sus vértices (cantos vivos).
  // o.abierta = arco con tapas en los extremos. aX = [o.s, azar, cara (1 canto de fuera, 2 canto de dentro, 3 tapa; en las caras planas, de 4 junto al hueco a 5 en el borde), 0]
  arandela(j, A, D, u, g, o = {}) { const B = this.B, m = o.m ?? 120, N = A.length, un = nor(u), h = mul(un, g / 2), dn = mul(un, -1), r0 = this.rnd(), sv = o.s ?? 0, l = o.l ?? g * 3, ab = !!o.abierta, cen = mul(D.reduce((q, p) => add(q, p), [0, 0, 0]), 1 / N);
    const V = (p, n, cara) => { const i = B.v(p, j, m, this.cam(j, p), l, [sv, r0, cara, 0]); B.N[i * 3] = n[0]; B.N[i * 3 + 1] = n[1]; B.N[i * 3 + 2] = n[2]; return i; };
    const canto = (C, k, fuera) => { const a = C[ab ? Math.max(0, k - 1) : (k + N - 1) % N], b = C[ab ? Math.min(N - 1, k + 1) : (k + 1) % N]; let n = nor(cross(sub(b, a), un)); if ((dot(n, sub(C[k], cen)) < 0) === fuera) n = mul(n, -1); return n; };
    const tira = (P1, P2, nf, c1, c2 = c1) => { const i1 = [], i2 = []; for (let k = 0; k < N; k++) { const n1 = nf(k); i1.push(V(P1[k], n1, c1)); i2.push(V(P2[k], n1, c2)); } for (let k = 0; k < (ab ? N - 1 : N); k++) { const k1 = (k + 1) % N, nd = nf(k); this.tri(i1[k], i2[k], i2[k1], nd); this.tri(i1[k], i2[k1], i1[k1], nd); } };
    const At = A.map(p => add(p, h)), Ab = A.map(p => sub(p, h)), Dt = D.map(p => add(p, h)), Db = D.map(p => sub(p, h));
    tira(At, Dt, () => un, 5, 4); tira(Ab, Db, () => dn, 5, 4); tira(At, Ab, k => canto(A, k, true), 1); tira(Dt, Db, k => canto(D, k, false), 2);
    if (ab) for (const [k, sg] of [[0, -1], [N - 1, 1]]) { const t = mul(nor(sub(A[Math.min(N - 1, k + 1)], A[Math.max(0, k - 1)])), sg), q = [V(At[k], t, 3), V(Ab[k], t, 3), V(Db[k], t, 3), V(Dt[k], t, 3)]; this.tri(q[0], q[1], q[2], t); this.tri(q[0], q[2], q[3], t); } }
}

// ---------------------------------------------------------------- medidas del cuerpo (para que las piezas tengan sus proporciones)
// por junta de control: radios alrededor del hueso por tramos; por altura: anchura y fondo del tronco
function mide(M, P, H) {
  const nj = M.nj, J = j => [M.jpI[j * 3], M.jpI[j * 3 + 1], M.jpI[j * 3 + 2]], top = new Int16Array(M.nv);
  for (let i = 0; i < M.nv; i++) { let b = 0; for (let k = 1; k < 4; k++) if (M.ww[i * 4 + k] > M.ww[i * 4 + b]) b = k; top[i] = M.ci[M.wi[i * 4 + b]]; }
  const hijo = j => { const h = M.hijos[j].filter(k => !/eye/.test(M.juntas[k])); return h.find(k => /middle_1$/.test(M.juntas[k])) ?? h[0]; };
  const R = {}, NB = 8;
  for (let j = 0; j < nj; j++) { const k = hijo(j); if (k === undefined) continue; const a = J(j), b = J(k), u = nor(sub(b, a)), L = len(sub(b, a)) || 1, e1 = perp(u, [0, 0, 1]), e2 = cross(u, e1), rx = new Float32Array(NB), ry = new Float32Array(NB), cu = new Float32Array(NB), VX = Array.from({ length: NB }, () => []), VY = Array.from({ length: NB }, () => []);
    for (let i = 0; i < M.nv; i++) { if (top[i] !== j || H[i] || M.mat[i]) continue; const d = sub([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], a), s = dot(d, u) / L; if (s < -0.1 || s > 1.1) continue; const bi = Math.min(NB - 1, Math.max(0, Math.floor(s * NB))); VX[bi].push(Math.abs(dot(d, e1))); VY[bi].push(Math.abs(dot(d, e2))); cu[bi]++; }
    const q80 = A => { if (!A.length) return 0; A.sort((x, y) => x - y); return A[Math.min(A.length - 1, Math.floor(A.length * .8))] * 1.04; }; for (let bi = 0; bi < NB; bi++) { rx[bi] = q80(VX[bi]); ry[bi] = q80(VY[bi]); }
    // tramos sin puntos: los vecinos
    for (let it = 0; it < NB; it++) for (let bi = 0; bi < NB; bi++) if (!cu[bi]) { const v = [bi - 1, bi + 1].filter(x => x >= 0 && x < NB && cu[x]); if (v.length) { rx[bi] = v.reduce((s, x) => s + rx[x], 0) / v.length; ry[bi] = v.reduce((s, x) => s + ry[x], 0) / v.length; cu[bi] = 0.5; } }
    R[j] = { k, a, b, u, L, e1, e2, rx, ry, r: s => { const f = lim(s) * NB - .5, i = Math.max(0, Math.min(NB - 2, Math.floor(f))), t = lim(f - i); return [rx[i] + (rx[i + 1] - rx[i]) * t, ry[i] + (ry[i + 1] - ry[i]) * t]; } }; }
  // el tronco por alturas (cm): medio ancho, delante y detrás
  const TR = new Set(['hips', 'spine_1', 'spine_2', 'spine_3', 'neck', 'left_shoulder', 'right_shoulder'].map(n => M.ix[n])), y0 = 0.6, NY = 120, an = new Float32Array(NY), fr = new Float32Array(NY).fill(-9), at = new Float32Array(NY).fill(9), cx = new Float32Array(NY);
  for (let i = 0; i < M.nv; i++) { if (!TR.has(top[i]) || H[i] || M.mat[i]) continue; const y = P[i * 3 + 1], k = Math.floor((y - y0) * 100); if (k < 0 || k >= NY) continue; an[k] = Math.max(an[k], Math.abs(P[i * 3])); fr[k] = Math.max(fr[k], P[i * 3 + 2]); at[k] = Math.min(at[k], P[i * 3 + 2]); cx[k]++; }
  for (let it = 0; it < 6; it++) for (let k = 0; k < NY; k++) if (!cx[k]) { const v = [k - 1, k + 1].filter(x => x >= 0 && x < NY && cx[x]); if (v.length) { an[k] = Math.max(...v.map(x => an[x])); fr[k] = Math.max(...v.map(x => fr[x])); at[k] = Math.min(...v.map(x => at[x])); cx[k] = .5; } }
  const tronco = y => { const k = Math.max(0, Math.min(NY - 1, Math.round((y - y0) * 100))); return { an: an[k] || 0.12, fr: fr[k] > -8 ? fr[k] : 0.1, at: at[k] < 8 ? at[k] : -0.1 }; };
  // la base de la cabeza de Google (donde empiezan las piezas): altura más baja y medidas de ese anillo
  let yb = 9; for (let i = 0; i < M.nv; i++) if (H[i] && !M.mat[i]) yb = Math.min(yb, P[i * 3 + 1]); let bx = 0, bf = -9, bt = 9; for (let i = 0; i < M.nv; i++) if (H[i] && !M.mat[i] && P[i * 3 + 1] < yb + 0.035) { bx = Math.max(bx, Math.abs(P[i * 3])); bf = Math.max(bf, P[i * 3 + 2]); bt = Math.min(bt, P[i * 3 + 2]); }
  let pie = 9, cima = -9; for (let i = 0; i < M.nv; i++) { pie = Math.min(pie, P[i * 3 + 1]); cima = Math.max(cima, P[i * 3 + 1]); }
  return { J, R, tronco, cuello: { y: yb, x: bx, f: bf, t: bt }, alto: cima - pie, pie, top }; }

// ---------------------------------------------------------------- ANDROIDE
function androide(Z, md, M) { const J = md.J, R = md.R, ix = M.ix, cap = (n) => ix[n];
  const s = md.alto / 1.72;
  // extremidad: carcasa con los cantos biselados, costura de luz al empezar, núcleo oscuro que asoma por las juntas y una bola en la junta
  const tramo = (n, s0, s1, k = 1.06, o = {}) => { const j = cap(n), r = R[j]; if (!r) return; const rr = x => { const q = r.r(x); return [Math.max(q[0], .018 * s) * k, Math.max(q[1], .018 * s) * k]; };
    const A = rr(s0 + .03), Bm = rr((s0 + s1) / 2), C = rr(s1 - .03), sec = SEC.cua(o.p ?? 2.5);
    Z.tubo(j, r.a, r.b, [[s0, A[0] * .78, A[1] * .78], [s0 + .035, A[0], A[1], 1], [(s0 + s1) / 2, Bm[0] * (o.pan ?? 1.04), Bm[1] * (o.pan ?? 1.04)], [s1 - .05, C[0] * .96, C[1] * .96, 1], [s1, C[0] * .74, C[1] * .74]], { sec, lados: 18, m: 20, tapa: true, e1: o.e1 });
    Z.tubo(j, r.a, r.b, [[s0 + .05, A[0] * 1.012, A[1] * 1.012], [s0 + .065, A[0] * 1.012, A[1] * 1.012]], { sec, lados: 18, m: 22, e1: o.e1 });
    const q0 = rr(0.02); Z.tubo(j, r.a, r.b, [[-.06, q0[0] * .5, q0[1] * .5], [s0 + .06, q0[0] * .5, q0[1] * .5]], { lados: 10, m: 23, tapa: true });
    if (o.bola !== false) Z.bola(j, r.a, Math.min(q0[0], q0[1]) * (o.bola ?? .7), { m: 21 }); };
  for (const L of ['left', 'right']) {
    tramo(L + '_arm', .14, .88, .98, { pan: 1.06 }); tramo(L + '_elbow', .1, .9, .98);
    tramo(L + '_leg', .12, .88, .93, { p: 2.7, pan: 1.02 }); tramo(L + '_knee', .1, .88, .96, { p: 2.7, pan: 1.06 });
    // hombrera: media cáscara sobre el hombro, atada al brazo
    { const j = cap(L + '_arm'), r = R[j]; if (r) { const q = r.r(.15), rad = Math.max(q[0], q[1]) * 1.1, c = add(r.a, mul([0, 1, 0], rad * .12)); Z.tubo(j, add(c, mul(r.u, -rad * .55)), add(c, mul(r.u, rad * .75)), [[0, rad * .55, rad * .5], [.25, rad * .92, rad * .85, 1], [.7, rad, rad * .9], [1, rad * .7, rad * .6]], { sec: SEC.cua(3), lados: 18, m: 20, ang: [-0.6 * Math.PI, 0.6 * Math.PI], e1: [0, 1, 0], w: 1 }); } }
    // rodillera
    { const j = cap(L + '_knee'), r = R[j]; if (r) { const q = r.r(0), rad = Math.max(q[0], q[1]); Z.bola(j, add(r.a, [0, 0, rad * .55]), [rad * .62, rad * .7, rad * .4], { m: 20, lados: 12 }); } }
    // mano: palma redondeada, falanges y nudillos
    { const j = cap(L + '_hand'), h = J(j), mi = J(cap(L + '_hand_middle_1')), ii = J(cap(L + '_hand_index_1')), pi = J(cap(L + '_hand_pinky_1')), u = nor(sub(mi, h)), ew = perp(u, sub(ii, pi)), an = len(sub(ii, pi)) * .5 + .012 * s, gr = .016 * s;
      Z.tubo(j, add(h, mul(u, -.01)), add(mi, mul(u, .008)), [[0, an * .65, gr * .8], [.15, an * .95, gr, 1], [.85, an, gr * .95], [1, an * .9, gr * .8]], { sec: SEC.cua(4), lados: 16, m: 20, tapa: true, e1: ew });
      for (const d of ['thumb', 'index', 'middle', 'ring', 'pinky']) for (let k = 1; k <= 3; k++) { const a = cap(`${L}_hand_${d}_${k}`), b = cap(`${L}_hand_${d}_${k + 1}`); if (a === undefined || b === undefined) continue; const pa = J(a), pb = J(b), rr = (d === 'thumb' ? (k === 1 ? .0125 : .0095) : .0085) * s * (1 - (k - 1) * .1);
        Z.tubo(a, pa, pb, [[.08, rr * .8, rr * .7], [.16, rr, rr * .9, 1], [.86, rr * .92, rr * .82, 1], [.98, rr * .7, rr * .6]], { sec: SEC.cua(3.2), lados: 8, m: 20, tapa: true, e1: ew, l: .006 }); Z.bola(a, pa, rr * .72, { lados: 8, l: .005 }); }
      Z.bola(j, h, gr * 1.1, { lados: 10 }); }
    // pie: zapato de carcasa con suela de goma
    { const j = cap(L + '_foot'), f = J(j), to = J(cap(L + '_toe_base')), y0 = md.pie, ad = nor([to[0] - f[0], 0, to[2] - f[2]]), al = Math.max(.06, f[1] - y0) * .9, talon = add([f[0], y0 + al * .5, f[2]], mul(ad, -.055 * s)), punta = add([to[0], y0 + al * .5, to[2]], mul(ad, .07 * s)), an = .045 * s, lat = [ad[2], 0, -ad[0]];
      Z.tubo(j, talon, punta, [[0, an * .7, al * .55, 0, 0], [.08, an * .95, al * .7, 1], [.55, an, al * .55], [.92, an * .85, al * .3, 1], [1, an * .6, al * .2]].map(p => [p[0], p[1], p[2], p[3]]), { sec: SEC.cua(4), lados: 16, m: 20, tapa: true, e1: lat });
      Z.tubo(j, [talon[0], y0 + .006 * s, talon[2]], [punta[0], y0 + .006 * s, punta[2]], [[0, an * .72, .007 * s], [1, an * .62, .006 * s]], { sec: SEC.cua(5), lados: 16, m: 23, tapa: true, e1: lat }); }
  }
  // tronco: pelvis, tres anillos de cintura sobre un núcleo oscuro, pecho y cuello
  const yH = J(ix.hips)[1], y1 = J(ix.spine_1)[1], y2 = J(ix.spine_2)[1], y3 = J(ix.spine_3)[1], cu = md.cuello, zc = y => { const t = md.tronco(y); return (t.fr + t.at) / 2; };
  const seccion = (y, k = 1.08) => { const t = md.tronco(y); return [t.an * k, (t.fr - t.at) / 2 * k]; };
  const bloque = (j, ya, yb, ys, k, o = {}) => { const pf = ys.map(([f, kk, d]) => { const y = ya + (yb - ya) * f, q = seccion(y, k * kk); return [f, q[0], q[1], d, 0]; }), zm = zc((ya + yb) / 2); Z.tubo(j, [0, ya, zm], [0, yb, zm], pf, { sec: SEC.cua(o.p ?? 3.4), lados: 22, m: o.m ?? 20, tapa: o.tapa ?? true, e1: [1, 0, 0], w: o.w ?? 1 }); };
  bloque(ix.hips, yH - .1 * s, yH + .04 * s, [[0, .74], [.12, .93, 1], [.6, .97], [.88, .95, 1], [1, .84]], .97, { p: 2.6 });
  Z.tubo(ix.spine_1, [0, yH, zc(y1)], [0, y3, zc(y2)], [[0, .06 * s, .045 * s], [1, .07 * s, .05 * s]], { lados: 12, m: 23, tapa: true });
  [[ix.spine_1, yH + .055 * s, y1 + (y2 - y1) * .35], [ix.spine_1, y1 + (y2 - y1) * .4, y2 - .01], [ix.spine_2, y2, y2 + (y3 - y2) * .45]].forEach(([j, a, b], i) => { bloque(j, a, b, [[0, .8], [.25, .9, 1], [.75, .9, 1], [1, .8]], .74 - i * .03, { p: 2.6 }); const zm = zc((a + b) / 2), q = seccion((a + b) / 2, (.74 - i * .03) * .92); Z.tubo(j, [0, a + (b - a) * .19, zm], [0, a + (b - a) * .21, zm], [[0, q[0] * .97, q[1] * .97], [1, q[0] * .97, q[1] * .97]], { sec: SEC.cua(3.4), lados: 22, m: 22, e1: [1, 0, 0] }); });
  // pecho: desde la mitad de spine_2-spine_3 hasta tapar la base del cuello de la cabeza
  const yt = cu.y + .03 * s, yc = y2 + (y3 - y2) * .5; { const pf = [[0, .78], [.08, .9, 1], [.55, 1.04], [.78, 1.0], [.9, .9, 1], [1, .6]].map(([f, kk, d]) => { const y = yc + (yt - yc) * f; let q = seccion(Math.min(y, y3 + .03), .97 * kk); if (f >= .9) q = [Math.max(cu.x * 1.22, q[0] * kk), Math.max((cu.f - cu.t) / 2 * 1.25, q[1] * kk)]; return [f, q[0], q[1], d, 0]; }), zm = zc(y3); Z.tubo(ix.spine_3, [0, yc, zm], [0, yt, (cu.f + cu.t) / 2], pf, { sec: SEC.cua(2.6), lados: 26, m: 20, tapa: false, e1: [1, 0, 0], w: 1 }); }
  // cuello: anillos oscuros y un collar con su costura de luz
  { const nk = ix.neck, c = [(0), cu.y, (cu.f + cu.t) / 2], rx = cu.x * 1.05, rz = (cu.f - cu.t) / 2 * 1.08; Z.tubo(nk, add(c, [0, -.01, 0]), add(c, [0, .035 * s, 0]), [[0, rx * 1.12, rz * 1.12], [.2, rx * 1.12, rz * 1.12, 1], [.25, rx * 1.02, rz * 1.02, 1], [1, rx * .98, rz * .98]], { sec: SEC.cua(2.6), lados: 22, m: 20, e1: [1, 0, 0], w: 1 }); Z.tubo(nk, add(c, [0, .012, 0]), add(c, [0, .016, 0]), [[0, rx * 1.13, rz * 1.13], [1, rx * 1.13, rz * 1.13]], { sec: SEC.cua(2.6), lados: 22, m: 22, e1: [1, 0, 0] }); }
  // la columna de luz de la espalda
  { const zb = md.tronco(y3 - .05).at - .004; Z.tubo(ix.spine_3, [0, yc + .03, zb + .002], [0, yt - .04, md.tronco(yt - .04).at - .002], [[0, .004, .004], [1, .004, .004]], { lados: 6, m: 22, tapa: true }); } }

// ---------------------------------------------------------------- NEÓN: placas de armadura sobre el traje (hombreras dobles, peto, cuello alto, brazales y espinilleras), con el filo encendido
function armadura(Z, md, M) { const J = md.J, R = md.R, ix = M.ix, cap = n => ix[n], s = md.alto / 1.72, O = { sec: SEC.cua(2.6), lados: 16, m: 51, w: 1 };
  const placa = (n, s0, s1, k, ang, e1, o = {}) => { const j = cap(n), r = R[j]; if (!r) return; const pf = [[s0, ...r.r(s0).map(x => Math.max(x, .02 * s) * k * .96)], [s0 + (s1 - s0) * .2, ...r.r(s0 + .1).map(x => Math.max(x, .02 * s) * k), 1], [s1 - (s1 - s0) * .15, ...r.r(s1 - .1).map(x => Math.max(x, .02 * s) * k * (o.fin ?? 1)), 1], [s1, ...r.r(s1).map(x => Math.max(x, .02 * s) * k * (o.fin ?? 1) * .95)]]; Z.tubo(j, r.a, r.b, pf, { ...O, ang, e1 }); };
  for (const L of ['left', 'right']) {
    // hombreras: dos láminas por encima del hombro, la de fuera más corta
    { const j = cap(L + '_arm'), r = R[j]; if (r) { const q = r.r(.15), rad = Math.max(q[0], q[1]); for (const [k, a0, a1, d] of [[1.42, -.1, .62, -.55], [1.62, .0, .42, -.35]]) Z.tubo(j, add(r.a, mul(r.u, rad * d)), add(r.a, mul(r.u, rad * (a1 + .35) * 1.9)), [[0, rad * k * .62, rad * k * .55], [.25, rad * k * .95, rad * k * .85, 1], [.8, rad * k, rad * k * .92, 1], [1, rad * k * .82, rad * k * .72]], { ...O, lados: 18, ang: [-.62 * Math.PI, .62 * Math.PI], e1: [0, 1, 0] }); } }
    placa(L + '_elbow', .28, .86, 1.18, [-.7 * Math.PI, .7 * Math.PI], [0, 1, 0], { fin: .92 });   // brazal por fuera del antebrazo
    placa(L + '_knee', .1, .7, 1.16, [-.55 * Math.PI, .55 * Math.PI], [0, 0, 1], { fin: .85 });     // espinillera
    placa(L + '_leg', .08, .4, 1.1, [-.45 * Math.PI, .45 * Math.PI], [L === 'left' ? 1 : -1, 0, 0]);   // escarcela a un lado del muslo
  }
  // peto: la parte de delante del pecho, en dos láminas; y el cuello alto por detrás
  const y2 = J(ix.spine_2)[1], y3 = J(ix.spine_3)[1], cu = md.cuello, zc = y => { const t = md.tronco(y); return (t.fr + t.at) / 2; };
  // el peto en dos láminas (pecho y esternón), pegadas al traje: una sola placa grande se leía como un cartel
  for (const [f0, f1] of [[.42, 1], [.08, .38]]) { const ya = y2 + (y3 - y2) * f0 * 1.6 - .02 * s, yb = f1 === 1 ? cu.y + .01 * s : y2 + (y3 - y2) * .62, pf = [0, .2, .8, 1].map((f, i) => { const y = ya + (yb - ya) * f, t = md.tronco(Math.min(y, y3 + .04)), k = [1.0, 1.04, 1.04, .98][i]; return [f, (t.fr - t.at) / 2 * k, Math.max(t.an * k * .97, f1 === 1 && i === 3 ? cu.x * 1.25 : 0), i === 1 || i === 2 ? 1 : 0]; });
    Z.tubo(ix.spine_3, [0, ya, zc(ya)], [0, yb, f1 === 1 ? (cu.f + cu.t) / 2 : zc(yb)], pf, { ...O, lados: 22, ang: f1 === 1 ? [-.25 * Math.PI, .25 * Math.PI] : [-.15 * Math.PI, .15 * Math.PI], e1: [0, 0, 1] }); }
  { const c = [0, cu.y - .01, (cu.f + cu.t) / 2], rx = cu.x * 1.25, rz = (cu.f - cu.t) / 2 * 1.3; Z.tubo(ix.spine_3, c, add(c, [0, .075 * s, 0]), [[0, rz, rx], [.3, rz * 1.02, rx * 1.02, 1], [1, rz * 1.12, rx * 1.1]], { ...O, lados: 20, ang: [.62 * Math.PI, 1.38 * Math.PI], e1: [0, 0, 1] }); }
  // cinturón con su hebilla de luz
  { const y = J(ix.hips)[1] + .05 * s, t = md.tronco(y), c = [0, y, (t.fr + t.at) / 2]; Z.tubo(ix.hips, c, add(c, [0, .03 * s, 0]), [[0, (t.fr - t.at) / 2 * 1.05, t.an * 1.05], [1, (t.fr - t.at) / 2 * 1.05, t.an * 1.05]], { sec: SEC.cua(3), lados: 22, m: 51, tapa: false, e1: [0, 0, 1], w: 1, ang: [-.98 * Math.PI, .98 * Math.PI] });
    Z.bola(ix.hips, [0, y + .015 * s, t.fr + .006], [.018 * s, .012 * s, .005 * s], { m: 55, lados: 10, eje: [0, 1, 0] }); } }

// ---------------------------------------------------------------- ESQUELETO
function esqueleto(Z, md, M) { const J = md.J, ix = M.ix, cap = n => ix[n], s = md.alto / 1.72;
  for (const L of ['left', 'right']) { const sg = L === 'left' ? 1 : -1;
    const brazo = J(cap(L + '_arm')), codo = J(cap(L + '_elbow')), mun = J(cap(L + '_hand')), cad = J(cap(L + '_leg')), rod = J(cap(L + '_knee')), tob = J(cap(L + '_foot')), dedo = J(cap(L + '_toe_base'));
    // húmero, radio y cúbito
    Z.hueso(cap(L + '_arm'), add(brazo, [0, .008, 0]), codo, .0105 * s, { c1: 2.3, c2: 2.2 });
    { const u = nor(sub(mun, codo)), e = perp(u, [0, 0, 1]); Z.hueso(cap(L + '_elbow'), add(codo, mul(e, .011 * s)), add(mun, mul(e, .009 * s)), .0062 * s, { c1: 1.7, c2: 2.3 }); Z.hueso(cap(L + '_elbow'), add(add(codo, mul(e, -.009 * s)), mul(u, -.012)), add(mun, mul(e, -.011 * s)), .0058 * s, { c1: 2.4, c2: 1.7 }); }
    // fémur con su cuello hacia la cadera, tibia, peroné y rótula
    { const cab = add(cad, [-sg * .01 * s, .02 * s, 0]), tro = add(cad, [sg * .035 * s, -.035 * s, 0]); Z.bola(cap(L + '_leg'), cab, .021 * s, { m: 30, lados: 10 }); Z.hueso(cap(L + '_leg'), cab, tro, .011 * s, { c1: 1, c2: 1.6 }); Z.hueso(cap(L + '_leg'), tro, add(rod, [0, .01, 0]), .0125 * s, { c1: 1.8, c2: 2.3 }); }
    { const u = nor(sub(tob, rod)), e = perp(u, [1 * sg, 0, 0]); Z.hueso(cap(L + '_knee'), add(rod, [0, -.006, .004]), add(tob, [0, .015, 0]), .0115 * s, { c1: 2.4, c2: 1.7 }); Z.hueso(cap(L + '_knee'), add(add(rod, mul(e, .022 * s)), [0, -.03, -.008]), add(add(tob, mul(e, .022 * s)), [0, .005, -.005]), .0045 * s, { c1: 1.6, c2: 1.8 }); Z.bola(cap(L + '_knee'), add(rod, [0, .018 * s, .035 * s]), [.016 * s, .02 * s, .008 * s], { m: 30, lados: 10 }); }
    // mano: carpo, metacarpos y falanges
    { const j = cap(L + '_hand'); for (let k = 0; k < 6; k++) Z.bola(j, add(mun, [sg * (.004 + .006 * (k % 3)) * s, -.008 * s - .006 * Math.floor(k / 3) * s, (.006 * (k % 2) - .003) * s]), .0055 * s, { m: 30, lados: 8, l: .004 });
      for (const d of ['index', 'middle', 'ring', 'pinky']) { const b1 = J(cap(`${L}_hand_${d}_1`)), base = mix(mun, b1, .18); Z.hueso(j, base, b1, .0042 * s, { c1: 1.7, c2: 1.9, lados: 7, n: 8, l: .004 }); }
      { const t1 = J(cap(`${L}_hand_thumb_1`)), t2 = J(cap(`${L}_hand_thumb_2`)); Z.hueso(cap(`${L}_hand_thumb_1`), t1, t2, .0045 * s, { c1: 1.7, c2: 1.9, lados: 7, n: 8, l: .004 }); }
      for (const d of ['thumb', 'index', 'middle', 'ring', 'pinky']) for (let k = d === 'thumb' ? 2 : 1; k <= 3; k++) { const a = cap(`${L}_hand_${d}_${k}`), b = cap(`${L}_hand_${d}_${k + 1}`); Z.hueso(a, J(a), mix(J(a), J(b), .92), (.0037 - .0005 * k) * s, { c1: 1.6, c2: 1.5, lados: 6, n: 6, l: .003 }); } }
    // pie: talón, astrágalo, metatarsos en abanico y dedos
    { const j = cap(L + '_foot'), y0 = md.pie, ad = nor([dedo[0] - tob[0], 0, dedo[2] - tob[2]]), lat = [ad[2] * sg, 0, -ad[0] * sg];
      Z.bola(j, [tob[0] - ad[0] * .045 * s, y0 + .025 * s, tob[2] - ad[2] * .045 * s], [.017 * s, .02 * s, .03 * s], { m: 30, lados: 10, eje: [0, 1, 0] }); Z.bola(j, add(tob, [0, -.012 * s, 0]), .016 * s, { m: 30, lados: 10 });
      Z.bola(j, add(add(tob, mul(ad, .04 * s)), [0, -.03 * s, 0]), [.024 * s, .013 * s, .03 * s], { m: 30, lados: 10, eje: [0, 1, 0], e1: lat });
      for (let k = 0; k < 5; k++) { const f = k / 4 - .5, a = add(add(tob, mul(ad, .055 * s)), mul(lat, f * .032 * s)), b = add([dedo[0], y0 + .014 * s, dedo[2]], mul(lat, f * .05 * s)), jj = cap(L + '_toe_base'); Z.hueso(j, add(a, [0, -.03 * s, 0]), b, (k === 0 ? .0068 : .0052) * s, { c1: 1.5, c2: 1.6, lados: 7, n: 8 }); Z.hueso(jj, b, add(b, mul(ad, (k === 0 ? .028 : .02) * s)), .0042 * s, { c1: 1.4, c2: 1.3, lados: 6, n: 6 }); } } }
  // columna: 5 lumbares, 12 dorsales y 7 cervicales, por la línea de la espalda; cada una con su cuerpo y su apófisis hacia atrás
  const cad = [ix.hips, ix.spine_1, ix.spine_2, ix.spine_3, ix.neck, ix.head], pj = cad.map(j => J(j)), cu = md.cuello, yc0 = J(ix.hips)[1] + .05 * s, ycT = J(ix.head)[1] - .02 * s;
  const enCad = y => { for (let i = 0; i + 1 < pj.length; i++) if (y <= pj[i + 1][1] || i === pj.length - 2) { const t = lim((y - pj[i][1]) / ((pj[i + 1][1] - pj[i][1]) || 1)); return { j: cad[i], p: mix(pj[i], pj[i + 1], t) }; } };
  const NV = 24, vert = []; for (let k = 0; k < NV; k++) { const f = k / (NV - 1), y = yc0 + (ycT - yc0) * Math.pow(f, .92), q = enCad(y), tr = md.tronco(y), z = y < cu.y ? tr.at * .45 + q.p[2] * .55 + .02 * s : q.p[2] - .012 * s, lum = k < 5, cerv = k >= 17, r = (lum ? .021 : cerv ? .011 : .015) * s, al = (lum ? .016 : cerv ? .008 : .011) * s; vert.push({ j: q.j, p: [0, y, z], r, al, lum, cerv }); }
  for (const v of vert) { const { j, p, r, al } = v; Z.tubo(j, add(p, [0, -al / 2, 0]), add(p, [0, al / 2, 0]), [[0, r * .9, r * .75], [.15, r, r * .82, 1], [.85, r, r * .82, 1], [1, r * .9, r * .75]], { lados: 10, m: 30, tapa: true, e1: [1, 0, 0] });
    Z.tubo(j, add(p, [0, al * .2, -r * .7]), add(p, [0, -(v.lum ? .012 : .022) * s, -(r + (v.cerv ? .016 : .028) * s)]), [[0, r * .35, r * .22], [1, r * .12, r * .08]], { lados: 6, m: 30, tapa: true, e1: [1, 0, 0] });
    Z.tubo(j, add(p, [-(r + (v.lum ? .022 : .014) * s), 0, -r * .5]), add(p, [r + (v.lum ? .022 : .014) * s, 0, -r * .5]), [[0, r * .14, r * .12], [.5, r * .3, r * .22], [1, r * .14, r * .12]], { lados: 6, m: 30, tapa: true });
    if (vert.indexOf(v) < NV - 1) { const w = vert[vert.indexOf(v) + 1]; Z.tubo(j, add(p, [0, al / 2, 0]), add(w.p, [0, -w.al / 2, 0]), [[0, r * .85, r * .7], [1, w.r * .85, w.r * .7]], { lados: 10, m: 31 }); } }
  // costillas: 12 pares, de cada dorsal hacia delante y abajo; las 7 primeras llegan al esternón (con cartílago), las dos últimas flotan
  const dor = vert.slice(5, 17).reverse(), yE0 = dor[0].p[1] - .015 * s; let yE1 = yE0;
  dor.forEach((v, i) => { const y = v.p[1], tr = md.tronco(y - .02), a = Math.max(.06, tr.an * .86 - .008), fz = tr.fr - .012 * s, bz = v.p[2] - .004, zc_ = (fz + bz) / 2, b = (fz - bz) / 2, caida = (.06 + .06 * i / 11) * s, fin = i < 7 ? .94 : i < 10 ? .82 : .55, jj = i < 6 ? ix.spine_3 : ix.spine_2;
    for (const sg of [1, -1]) { const pts = []; const N = 14; for (let k = 0; k <= N; k++) { const ph = .08 + (fin * Math.PI - .08) * k / N; pts.push([sg * a * Math.sin(ph) * (1 + .12 * Math.sin(ph * 2)), y - caida * (1 - Math.cos(ph)) / 2, zc_ - b * Math.cos(ph)]); }
      pts.unshift([sg * .012 * s, y, bz]); Z.curva(jj, pts, s2 => (.0026 + .0009 * Math.sin(s2 * Math.PI)) * s, { lados: 6, ap: 2.6, e1: [0, 1, 0] });
      if (i < 10) { const e = pts[pts.length - 1], yd = i < 7 ? y - caida - .01 * s : y - caida * .5; const dst = [sg * .016 * s, Math.max(yd - .03 * s, yE0 - .02 * s - i * .016 * s), fz + .004]; Z.curva(jj, [e, mix(e, dst, .5), dst], .0034 * s, { lados: 5, m: 31, ap: .6 }); if (i < 7) yE1 = Math.min(yE1, dst[1]); } } });
  { const fz = md.tronco(yE0 - .05).fr - .006 * s; Z.lamina(ix.spine_3, [[-.012 * s, yE0 + .02 * s, fz], [.012 * s, yE0 + .02 * s, fz], [.016 * s, yE0 - .01, fz], [.012 * s, yE1, fz - .006], [0, yE1 - .02 * s, fz - .01], [-.012 * s, yE1, fz - .006], [-.016 * s, yE0 - .01, fz]], [0, 0, 1], .006 * s); }
  // clavículas y escápulas
  for (const L of ['left', 'right']) { const sg = L === 'left' ? 1 : -1, j = cap(L + '_shoulder'), br = J(cap(L + '_arm')), fz = md.tronco(yE0).fr - .01 * s, ini = [sg * .018 * s, yE0 + .018 * s, fz], fin = add(br, [-sg * .012 * s, .02 * s, .0]);
    Z.curva(j, [ini, add(mix(ini, fin, .35), [0, .006, .012 * s]), add(mix(ini, fin, .7), [0, .01, -.004]), fin], s2 => (.0052 + .0018 * Math.sin(s2 * 3)) * s, { lados: 7 });
    const at = md.tronco(br[1] - .05).at + .012 * s; Z.lamina(j, [[br[0] - sg * .025 * s, br[1] + .01 * s, at + .022 * s], [sg * .05 * s, br[1] + .004 * s, at], [sg * .062 * s, br[1] - .125 * s, at + .006 * s], [sg * (Math.abs(br[0]) - .045 * s), br[1] - .07 * s, at + .012 * s]], [0, 0, -1], .004 * s);
    Z.bola(j, add(br, [-sg * .01 * s, .005, -.012 * s]), .013 * s, { m: 30, lados: 8 }); }
  // orbes de luz en las juntas grandes (el esqueleto de cristal no quiere ser anatómico: es una lámpara)
  for (const n of ['neck', 'left_arm', 'right_arm', 'left_elbow', 'right_elbow', 'left_hand', 'right_hand', 'left_leg', 'right_leg', 'left_knee', 'right_knee', 'left_foot', 'right_foot']) { const j = cap(n); if (j !== undefined) Z.bola(j, J(j), (/hand|foot|neck/.test(n) ? .0085 : .011) * s, { m: 32, lados: 10, l: .01 }); }
  // pelvis: las alas abiertas por delante, el sacro, las cavidades de la cadera y el pubis
  { const hp = J(ix.hips), y = hp[1], tr = md.tronco(y), zm = (tr.fr + tr.at) / 2 - .005, an = Math.max(.09, tr.an * .82), fo = (tr.fr - tr.at) / 2 * .78;
    Z.tubo(ix.hips, [0, y - .05 * s, zm], [0, y + .075 * s, zm - .012], [[0, fo * .45, an * .36], [.3, fo * .62, an * .58], [.72, fo * .92, an * 1.0], [1, fo * .86, an * 1.08]], { lados: 24, m: 30, ang: [.42 * Math.PI, 1.58 * Math.PI], e1: [0, 0, 1], w: 1, l: .012 });
    Z.lamina(ix.hips, [[-.035 * s, y + .05 * s, tr.at + .02 * s], [.035 * s, y + .05 * s, tr.at + .02 * s], [.022 * s, y - .04 * s, tr.at + .018 * s], [0, y - .075 * s, tr.at + .028 * s], [-.022 * s, y - .04 * s, tr.at + .018 * s]], [0, 0, -1], .012 * s);
    const ci = J(cap('left_leg')), cd = J(cap('right_leg')); for (const c of [ci, cd]) Z.tubo(ix.hips, add(c, [Math.sign(c[0]) * .004, .022 * s, 0]), add(c, [Math.sign(c[0]) * .022 * s, .022 * s, 0]), [[0, .026 * s, .026 * s], [1, .03 * s, .03 * s]], { lados: 12, m: 30, tapa: false, e1: [0, 1, 0] });
    Z.curva(ix.hips, [add(ci, [-.01 * s, .01 * s, .005]), [.02 * s, y - .06 * s, tr.fr - .03 * s], [-.02 * s, y - .06 * s, tr.fr - .03 * s], add(cd, [.01 * s, .01 * s, .005])], .0075 * s, { lados: 7 }); } }

// ---------------------------------------------------------------- corte horizontal del cuerpo en reposo: el radio de fuera por ángulo alrededor de (cx, cz), sin huecos y suavizado. θ = 0 hacia +x, π/2 hacia delante (+z)
function contorno(P, usa, y, dy, cx, cz, NB) { const R = new Float32Array(NB);
  for (const i of usa) { if (Math.abs(P[i * 3 + 1] - y) > dy) continue; const x = P[i * 3] - cx, z = P[i * 3 + 2] - cz, r = Math.hypot(x, z), b = Math.floor((Math.atan2(z, x) / (2 * Math.PI) + 1) * NB) % NB; if (r > R[b]) R[b] = r; }
  const lle = [...R.keys()].filter(b => R[b] > 0); if (!lle.length) return null;
  for (let b = 0; b < NB; b++) if (!R[b]) { let a = b, c = b, da = 0, dc = 0; while (!R[a = (a + NB - 1) % NB] && da < NB) da++; while (!R[c = (c + 1) % NB] && dc < NB) dc++; R[b] = (R[a] * (dc + 1) + R[c] * (da + 1)) / (da + dc + 2); }
  const S = new Float32Array(NB); for (let b = 0; b < NB; b++) S[b] = (R[(b + NB - 1) % NB] + 2 * R[b] + R[(b + 1) % NB]) / 4; return S; }
// la cabeza de Google en reposo (sin ojos ni dientes, por encima del cuello): sus vértices y su caja
function cabezaReposo(md, M, P, H) { const usa = []; let lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < M.nv; i++) { if (!H[i] || M.mat[i] || P[i * 3 + 1] < md.cuello.y + .005) continue; usa.push(i); for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[i * 3 + k]); hi[k] = Math.max(hi[k], P[i * 3 + k]); } }
  return { usa, c: mix(lo, hi, .5), r: mul(sub(hi, lo), .5), lo, hi }; }

// ---------------------------------------------------------------- ARMILAR (para Espejo de oro): un esqueleto hueco de instrumento astronómico. Cada tramo es una jaula de varillas de oro que se cruzan en rombos,
// cada junta un giroscopio de tres aros con su cuenta, el tronco una jaula de farol ceñida en la cintura con la columna de luz dentro y la cabeza, una esfera armilar con un núcleo encendido
function armilar(Z, Zc, md, M, P, H) { const J = md.J, R = md.R, ix = M.ix, cap = n => ix[n], s = md.alto / 1.72, ORO = 110, CUE = 111, NUC = 112, gS = .0034 * s, BANDA = [.0017 * s, .0052 * s];
  // jaula de un tramo: varillas en espiral que siguen el volumen del cuerpo y se juntan de dos en dos en los aros; dentro, un hilo de luz
  const jaula = (n, s0, s1, o = {}) => { const j = cap(n), r = R[j]; if (!r) return; const NS = o.ns || 4, kr = o.k ?? 1, tw = 2 * Math.PI / NS / 2;
    const pt = (sx, th) => { const q = r.r(sx), rx = Math.max(q[0], .017 * s) * kr, ry = Math.max(q[1], .017 * s) * kr; return add(add(r.a, mul(r.u, sx * r.L)), add(mul(r.e1, Math.cos(th) * rx), mul(r.e2, Math.sin(th) * ry))); };
    for (let i = 0; i < NS; i++) { const th0 = (i + .5) * 2 * Math.PI / NS, sg = i % 2 ? 1 : -1, pts = []; for (let k = 0; k <= 14; k++) { const f = k / 14; pts.push(pt(s0 + (s1 - s0) * f, th0 + sg * tw * (f * 2 - 1))); } Z.curva(j, pts, gS, { lados: 5, m: ORO }); }
    for (const [sx, an] of [[s0, 1], [(s0 + s1) / 2, .55], [s1, 1]]) { const q = r.r(sx), rx = Math.max(q[0], .017 * s) * kr, ry = Math.max(q[1], .017 * s) * kr; Z.aro(j, add(r.a, mul(r.u, sx * r.L)), r.u, [rx + gS * .6, ry + gS * .6], [BANDA[0], BANDA[1] * an], { e1: r.e1, p: 5, lados: 6, n: 28, m: ORO }); }
    Z.varilla(j, add(r.a, mul(r.u, (s0 - .02) * r.L)), add(r.a, mul(r.u, (s1 + .02) * r.L)), .0024 * s, { m: NUC, lados: 6 }); };
  // giroscopio: tres aros anidados en ejes distintos y una cuenta de espejo en el centro
  const giro = (j, c, Rg, u, e1) => { if (j === undefined) return; u = nor(u); e1 = perp(u, e1 || [0, 0, 1]); const e2 = cross(u, e1);
    Z.aro(j, c, u, Rg, BANDA, { e1, p: 5, lados: 6, n: 30, m: ORO }); Z.aro(j, c, e1, Rg * .84, [BANDA[0], BANDA[1] * .8], { e1: u, p: 5, lados: 6, n: 28, m: ORO }); Z.aro(j, c, add(mul(e2, .8), mul(u, .6)), Rg * .68, [BANDA[0] * .9, BANDA[1] * .6], { e1: u, p: 5, lados: 6, n: 26, m: ORO });
    Z.bola(j, c, Rg * .3, { m: CUE, lados: 12 }); };
  const rg = (n, s0 = 0, k = 1) => { const r = R[cap(n)]; if (!r) return .03 * s; const q = r.r(s0); return Math.max(q[0], q[1], .015 * s) * k; };
  for (const L of ['left', 'right']) { const sg = L === 'left' ? 1 : -1;
    jaula(L + '_arm', .1, .9); jaula(L + '_elbow', .08, .92); jaula(L + '_leg', .12, .92, { ns: 6, k: .96 }); jaula(L + '_knee', .07, .93);
    for (const [n, k] of [['_arm', 1.12], ['_elbow', 1.08], ['_leg', .78], ['_knee', 1.05]]) { const j = cap(L + n), r = R[j]; if (r) giro(j, r.a, rg(L + n, 0, k), r.u, r.e1); }
    // muñeca y tobillo, más pequeños
    { const j = cap(L + '_hand'), r = R[j]; if (r) giro(j, r.a, .024 * s, r.u, r.e1); }
    { const j = cap(L + '_foot'), f = J(j); giro(j, f, .03 * s, sub(J(cap(L + '_toe_base')), f), [0, 1, 0]); }
    // mano: marco de la palma, metacarpos, falanges de varilla y un aro en cada nudillo
    { const j = cap(L + '_hand'), h = J(j), mi = J(cap(L + '_hand_middle_1')), ii = J(cap(L + '_hand_index_1')), pi = J(cap(L + '_hand_pinky_1')), u = nor(sub(mi, h)), ew = perp(u, sub(ii, pi)), an = len(sub(ii, pi)) * .5 + .01 * s;
      Z.aro(j, mix(h, mi, .55), cross(u, ew), [an, len(sub(mi, h)) * .5], [BANDA[0] * .8, BANDA[1] * .55], { e1: ew, p: 5, lados: 6, n: 28, m: ORO });
      for (const d of ['index', 'middle', 'ring', 'pinky']) Z.varilla(j, mix(h, J(cap(`${L}_hand_${d}_1`)), .15), J(cap(`${L}_hand_${d}_1`)), .0019 * s, { m: ORO, lados: 5 });
      for (const d of ['thumb', 'index', 'middle', 'ring', 'pinky']) for (let k = 1; k <= 3; k++) { const a = cap(`${L}_hand_${d}_${k}`), b = cap(`${L}_hand_${d}_${k + 1}`); if (a === undefined || b === undefined) continue; const pa = J(a), pb = J(b), du = sub(pb, pa), rr = (d === 'thumb' ? .0021 : .0018) * s;
        Z.varilla(a, pa, add(pa, mul(du, .9)), rr, { m: ORO, lados: 5 }); Z.aro(a, pa, du, rr * 2.6, [rr * .55, rr * 1.1], { p: 5, lados: 6, n: 14, m: ORO }); } }
    // pie: la suela es un aro tumbado; del tobillo bajan cuatro varillas
    { const j = cap(L + '_foot'), f = J(j), to = J(cap(L + '_toe_base')), y0 = md.pie, ad = nor([to[0] - f[0], 0, to[2] - f[2]]), lat = [ad[2], 0, -ad[0]], ta = add([f[0], y0 + .006 * s, f[2]], mul(ad, -.06 * s)), pu = add([to[0], y0 + .006 * s, to[2]], mul(ad, .07 * s)), c = mix(ta, pu, .5), lg = len(sub(pu, ta)) / 2, an = .042 * s;
      Z.aro(j, c, [0, 1, 0], [lg, an], [BANDA[0], BANDA[1] * .7], { e1: ad, p: 5, lados: 6, n: 32, m: ORO });
      for (const q of [ta, add(pu, mul(ad, -.03 * s)), add(c, mul(lat, an * .9)), add(c, mul(lat, -an * .9))]) Z.varilla(j, f, q, .0021 * s, { m: ORO, lados: 5 });
      Z.aro(cap(L + '_toe_base') ?? j, to, lat, .022 * s, [BANDA[0] * .8, BANDA[1] * .6], { e1: [0, 1, 0], p: 5, lados: 6, n: 22, m: ORO }); } }
  // tronco: jaula de farol de doce varillas que giran al subir y se cruzan en la cintura; un aro en cada junta de la columna
  const yH = J(ix.hips)[1], y1 = J(ix.spine_1)[1], y2 = J(ix.spine_2)[1], y3 = J(ix.spine_3)[1], cu = md.cuello, yB = yH - .085 * s, yT = cu.y + .012 * s, zc = y => { const t = md.tronco(y); return (t.fr + t.at) / 2; };
  const sec = y => { const t = md.tronco(Math.min(y, y3 + .03)), f = lim((y - y3) / Math.max(.01, yT - y3)), cin = 1 - .07 * Math.exp(-(((y - y1) / (.09 * s)) ** 2)); let A = t.an * 1.02 * cin, D = (t.fr - t.at) / 2 * 1.04 * cin; A = A + (cu.x * 1.45 - A) * f * f; D = D + ((cu.f - cu.t) / 2 * 1.5 - D) * f * f; return [A, D, zc(Math.min(y, y3)) + ((cu.f + cu.t) / 2 - zc(Math.min(y, y3))) * f * f]; };
  const tramos = [[ix.hips, yB, y1], [ix.spine_1, y1, y2], [ix.spine_2, y2, y3], [ix.spine_3, y3, yT]], NM = 12;
  for (let i = 0; i < NM; i++) { const ph0 = (i + .5) * 2 * Math.PI / NM, sg = i % 2 ? 1 : -1;
    for (const [j, ya, yb] of tramos) { const pts = []; for (let k = 0; k <= 6; k++) { const y = ya + (yb - ya) * k / 6, [A, D, z] = sec(y), ph = ph0 + sg * (2 * Math.PI / NM) * ((y - yB) / (yT - yB) - .5); pts.push([A * Math.cos(ph), y, z + D * Math.sin(ph)]); } Z.curva(j, pts, gS * .95, { lados: 5, m: ORO }); } }
  for (const [j, y, an] of [[ix.hips, yB, 1.3], [ix.spine_1, y1, 1], [ix.spine_2, y2, .7], [ix.spine_3, y3, 1], [ix.spine_3, yT, 1.4]]) { const [A, D, z] = sec(y); Z.aro(j, [0, y, z], [0, 1, 0], [A + gS * .5, D + gS * .5], [BANDA[0], BANDA[1] * an], { e1: [1, 0, 0], p: 5, lados: 6, n: 48, m: ORO }); }
  // la columna: cuentas de espejo ensartadas en un hilo de luz, por la línea de la espalda
  { const cad = [ix.hips, ix.spine_1, ix.spine_2, ix.spine_3, ix.neck], pj = cad.map(j => J(j)), y0c = yB + .03 * s, y1c = cu.y + .03 * s, NV = 16; let prev = null;
    for (let k = 0; k < NV; k++) { const y = y0c + (y1c - y0c) * k / (NV - 1), i = Math.max(0, pj.findIndex((p, q) => q + 1 < pj.length && y <= pj[q + 1][1])), j = cad[i < 0 ? 3 : i], t = md.tronco(Math.min(y, y3)), z = y < cu.y ? t.at + (t.fr - t.at) * .3 : (cu.f + cu.t) / 2 - .01 * s, p = [0, y, z];
      Z.bola(j, p, (.0105 - .004 * k / NV) * s, { m: CUE, lados: 10 }); if (prev) Z.varilla(prev.j, prev.p, p, .0026 * s, { m: NUC, lados: 6 }); prev = { j, p }; } }
  // clavículas: dos varillas del cuello alto a cada hombro; caderas: del aro de la pelvis a cada giroscopio
  for (const L of ['left', 'right']) { const sg = L === 'left' ? 1 : -1, j = cap(L + '_shoulder'), br = J(cap(L + '_arm')), [A, D, z] = sec(yT); if (j !== undefined) for (const dz of [-.6, .6]) Z.varilla(j, [sg * A * .8, yT, z + dz * D], add(br, [0, .01 * s, dz * .02 * s]), gS * .9, { m: ORO, lados: 5 });
    const lg = J(cap(L + '_leg')), [Ap, Dp, zp] = sec(yB); for (const dz of [-.7, .7]) Z.varilla(ix.hips, [sg * Ap * .85, yB, zp + dz * Dp * .7], lg, gS * .9, { m: ORO, lados: 5 }); }
  // cuello: tres aros pequeños
  { const nk = ix.neck, c = [0, cu.y, (cu.f + cu.t) / 2]; for (let k = 0; k < 3; k++) Z.aro(nk, add(c, [0, .012 * s * k, 0]), [0, 1, 0], [cu.x * (1.05 - .06 * k), (cu.f - cu.t) / 2 * (1.08 - .06 * k)], [BANDA[0], BANDA[1] * .55], { e1: [1, 0, 0], p: 5, lados: 6, n: 30, m: ORO }); }
  // CABEZA (solo con «La del cuerpo»): esfera armilar con la forma de la cabeza. Cuatro meridianos, una diadema a la altura de los ojos, una órbita inclinada, el eje y un núcleo de luz
  const K = cabezaReposo(md, M, P, H), jh = ix.head, hc = K.c, hr = mul(K.r, 1.04);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4, ax = [Math.cos(a), 0, Math.sin(a)], d = [-ax[2], 0, ax[0]], rh = 1 / Math.hypot(d[0] / hr[0], d[2] / hr[2]); Zc.aro(jh, hc, ax, [hr[1], rh], [BANDA[0], BANDA[1] * (k % 2 ? .6 : .9)], { e1: [0, 1, 0], p: 5, lados: 6, n: 40, m: ORO }); }
  { const ye = (J(ix.left_eye)[1] + J(ix.right_eye)[1]) / 2, f = Math.sqrt(Math.max(.2, 1 - ((ye - hc[1]) / hr[1]) ** 2)); Zc.aro(jh, [hc[0], ye, hc[2]], [0, 1, 0], [hr[0] * f * 1.05, hr[2] * f * 1.05], [BANDA[0] * 1.2, BANDA[1] * 2.1], { e1: [1, 0, 0], p: 5, lados: 6, n: 44, m: ORO }); }
  Zc.aro(jh, hc, [Math.sin(.41), Math.cos(.41), .15], Math.max(hr[0], hr[2]) * 1.28, [BANDA[0] * .8, BANDA[1] * .5], { e1: [1, 0, 0], p: 5, lados: 6, n: 48, m: ORO });
  Zc.varilla(jh, add(hc, [0, -hr[1] * 1.12, 0]), add(hc, [0, hr[1] * 1.18, 0]), gS * .8, { m: ORO, lados: 6 });
  Zc.bola(jh, hc, Math.min(hr[0], hr[2]) * .3, { m: NUC, lados: 14 });
  for (const sgy of [-1, 1]) Zc.bola(jh, add(hc, [0, sgy * hr[1] * 1.18, 0]), gS * 2.2, { m: CUE, lados: 10 }); }

// ---------------------------------------------------------------- FORJA (para Brasa): el cuerpo cortado en láminas de hierro huecas, ensartadas en una columna y unos huesos de hierro con radios, como costillas.
// Las láminas siguen el contorno de verdad del tronco y de la cabeza; arden por los cantos (más por dentro, como si el calor viniera del hueco) y la ola de la música las enciende una a una
function forja(Z, Zc, md, M, P, H) { const J = md.J, R = md.R, ix = M.ix, cap = n => ix[n], s = md.alto / 1.72, LAM = 120, HIE = 121, ASC = 122, OJO = 125, rnd = azar(1201);
  const elipse = (c, e1, e2, rx, ry, N, p = 2.3) => { const out = []; for (let k = 0; k < N; k++) { const th = (k + .5) / N * 2 * Math.PI, ct = Math.cos(th), st = Math.sin(th), x = Math.sign(ct) * Math.abs(ct) ** (2 / p), y = Math.sign(st) * Math.abs(st) ** (2 / p); out.push(add(c, add(mul(e1, x * rx), mul(e2, y * ry)))); } return out; };
  const radio = (j, a, b, r) => Z.varilla(j, a, b, r, { m: HIE, lados: 4 });
  // un tramo: hueso de hierro hexagonal y láminas cada 2,6 cm, una de cada cuatro más gruesa; cada lámina sujeta con tres radios que giran en espiral
  const tramo = (n, s0, s1, o = {}) => { const j = cap(n), r = R[j]; if (!r) return; const nu = (o.nu ?? .0095) * s, paso = .036 * s / r.L, NL = Math.max(2, Math.round((s1 - s0) / paso));
    Z.varilla(j, add(r.a, mul(r.u, (s0 - .04) * r.L)), add(r.a, mul(r.u, (s1 + .02) * r.L)), nu, { m: HIE, lados: 6 });
    for (let k = 0; k <= NL; k++) { const sx = s0 + (s1 - s0) * k / NL, may = k % 3 === 0, q = r.r(sx), rx = Math.max(q[0], .016 * s) * (may ? 1.05 : 1), ry = Math.max(q[1], .016 * s) * (may ? 1.05 : 1), c = add(r.a, mul(r.u, sx * r.L)), an = Math.min(.0085 * s, Math.min(rx, ry) * .26) * (may ? 1.3 : 1);
      Z.arandela(j, elipse(c, r.e1, r.e2, rx, ry, 16), elipse(c, r.e1, r.e2, rx - an, ry - an, 16), r.u, (may ? .0068 : .0042) * s, { m: LAM, s: sx });
      const a0 = k * .55; for (let z = 0; z < 3; z++) { const th = a0 + z * 2 * Math.PI / 3, d = add(mul(r.e1, Math.cos(th)), mul(r.e2, Math.sin(th))), dr = 1 / Math.hypot(Math.cos(th) / (rx - an), Math.sin(th) / (ry - an)); radio(j, add(c, mul(d, nu * .8)), add(c, mul(d, dr * .98)), .0015 * s); } } };
  // junta: un nudo de hierro con un aro de brasa
  const nudo = (j, c, rr, u) => { if (j === undefined) return; Z.bola(j, c, rr, { m: HIE, lados: 10 }); Z.aro(j, c, u, rr * 1.15, [rr * .12, rr * .3], { p: 2, lados: 6, n: 24, m: ASC }); };
  for (const L of ['left', 'right']) {
    tramo(L + '_arm', .1, .9); tramo(L + '_elbow', .08, .92, { nu: .0085 }); tramo(L + '_leg', .1, .92, { nu: .012 }); tramo(L + '_knee', .07, .93, { nu: .011 });
    for (const [n, k] of [['_arm', .021], ['_elbow', .018], ['_hand', .014], ['_leg', .026], ['_knee', .022], ['_foot', .018]]) { const j = cap(L + n), r = R[j]; nudo(j, J(j), k * s, r ? r.u : [0, 1, 0]); }
    // mano: palma en tres láminas, dedos de hierro con un anillo en cada falange
    { const j = cap(L + '_hand'), h = J(j), mi = J(cap(L + '_hand_middle_1')), ii = J(cap(L + '_hand_index_1')), pi = J(cap(L + '_hand_pinky_1')), u = nor(sub(mi, h)), ew = perp(u, sub(ii, pi)), nw = cross(u, ew), an = len(sub(ii, pi)) * .5 + .008 * s, gr = .012 * s;
      for (let k = 0; k < 3; k++) { const c = mix(h, mi, .2 + .3 * k); Z.arandela(j, elipse(c, ew, nw, an, gr, 16), elipse(c, ew, nw, an - .006 * s, gr - .005 * s, 16), u, .0035 * s, { m: LAM, s: k / 3 }); }
      Z.varilla(j, h, mi, .006 * s, { m: HIE, lados: 6 });
      for (const d of ['thumb', 'index', 'middle', 'ring', 'pinky']) for (let k = 1; k <= 3; k++) { const a = cap(`${L}_hand_${d}_${k}`), b = cap(`${L}_hand_${d}_${k + 1}`); if (a === undefined || b === undefined) continue; const pa = J(a), pb = J(b), du = nor(sub(pb, pa)), e1 = perp(du, ew), e2 = cross(du, e1), rr = (d === 'thumb' ? .0034 : .003) * s, c = mix(pa, pb, .5);
        Z.varilla(a, pa, mix(pa, pb, .92), rr * .7, { m: HIE, lados: 5 }); Z.arandela(a, elipse(c, e1, e2, rr * 2.3, rr * 2, 10), elipse(c, e1, e2, rr * 1.3, rr * 1.1, 10), du, .0022 * s, { m: LAM, s: k / 4 }); } }
    // pie: láminas de talón a punta sobre un hueso de hierro
    { const j = cap(L + '_foot'), f = J(j), to = J(cap(L + '_toe_base')), y0 = md.pie, ad = nor([to[0] - f[0], 0, to[2] - f[2]]), lat = [ad[2], 0, -ad[0]], ta = add([f[0], y0 + .03 * s, f[2]], mul(ad, -.055 * s)), pu = add([to[0], y0 + .018 * s, to[2]], mul(ad, .07 * s));
      Z.varilla(j, ta, pu, .007 * s, { m: HIE, lados: 6 }); Z.varilla(j, f, mix(ta, pu, .35), .008 * s, { m: HIE, lados: 6 });
      for (let k = 0; k <= 7; k++) { const t = k / 7, c = mix(ta, pu, t), al = (.03 - .018 * t) * s, an = (.034 + .012 * Math.sin(t * 3)) * s, cc = add(c, [0, -.004 * s, 0]); Z.arandela(j, elipse(cc, lat, [0, 1, 0], an, al, 16), elipse(cc, lat, [0, 1, 0], an - .008 * s, Math.max(al - .008 * s, al * .4), 16), ad, .0042 * s, { m: LAM, s: t }); } } }
  // tronco: cortes horizontales con el contorno de verdad; los del vientre se abren por delante y dejan ver la columna
  const yH = J(ix.hips)[1], y1 = J(ix.spine_1)[1], y2 = J(ix.spine_2)[1], y3 = J(ix.spine_3)[1], cu = md.cuello, yB = yH - .08 * s, yT = cu.y - .004 * s;
  const TR = new Set(['hips', 'spine_1', 'spine_2', 'spine_3', 'neck', 'left_shoulder', 'right_shoulder'].map(n => ix[n])), usaT = []; for (let i = 0; i < M.nv; i++) if (TR.has(md.top[i]) && !H[i] && !M.mat[i]) usaT.push(i);
  const junta = y => y < y1 ? ix.hips : y < y2 ? ix.spine_1 : y < y3 ? ix.spine_2 : ix.spine_3, zEsp = y => { const t = md.tronco(Math.min(y, y3)); return t.at + (t.fr - t.at) * .26; }, NB = 32;
  const NT = Math.round((yT - yB) / (.032 * s)); let prev = null;
  for (let k = 0; k <= NT; k++) { const y = yB + (yT - yB) * k / NT, t = md.tronco(Math.min(y, y3 + .02)), cz = (t.fr + t.at) / 2, Rr = contorno(P, usaT, y, .012 * s, 0, cz, NB); if (!Rr) continue; const j = junta(y), may = k % 3 === 0, wd = (may ? .024 : .016) * s, vientre = y > yH + .01 * s && y < y2 + (y3 - y2) * .2;
    const bins = []; for (let b = 0; b < NB; b++) { const th = (b + .5) / NB * 2 * Math.PI, df = Math.abs(((th - Math.PI / 2 + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI); if (vientre && df < .62) continue; bins.push(th); }
    if (vientre) { const i0 = bins.findIndex((th, q) => q > 0 && th - bins[q - 1] > 2 * Math.PI / NB * 1.5); if (i0 > 0) bins.push(...bins.splice(0, i0).map(th => th + 2 * Math.PI)); }
    const Rf = th => { const f = (th / (2 * Math.PI) * NB - .5 + NB) % NB, a = Math.floor(f), c = (a + 1) % NB, w = f - a; return Rr[a] * (1 - w) + Rr[c] * w; };
    const A = bins.map(th => [Math.cos(th) * Rf(th) * 1.02, y, cz + Math.sin(th) * Rf(th) * 1.02]), D = bins.map(th => { const r = Rf(th) * 1.02, ri = Math.max(r - wd, r * .5); return [Math.cos(th) * ri, y, cz + Math.sin(th) * ri]; });
    Z.arandela(j, A, D, [0, 1, 0], (may ? .0065 : .0042) * s, { m: LAM, s: (y - yB) / (yT - yB), abierta: vientre });
    // la columna y dos radios hacia atrás, a cada lado
    const ze = zEsp(y), pe = [0, y, ze]; for (const sg of [-1, 1]) { const th = Math.PI * 1.5 + sg * .75, r = Math.max(Rf(th) * 1.02 - wd, Rf(th) * .5) * .98; radio(j, pe, [Math.cos(th) * r, y, cz + Math.sin(th) * r], .0017 * s); }
    if (prev) Z.varilla(prev.j, prev.p, pe, .0105 * s, { m: HIE, lados: 6 }); Z.bola(j, pe, .014 * s, { m: HIE, lados: 8 }); prev = { j, p: pe }; }
  // clavículas y caderas: barras de hierro hasta los nudos
  for (const L of ['left', 'right']) { const sg = L === 'left' ? 1 : -1, js = cap(L + '_shoulder'); if (js !== undefined) Z.varilla(js, [sg * .02 * s, yT - .01 * s, zEsp(yT) + .02 * s], J(cap(L + '_arm')), .0075 * s, { m: HIE, lados: 6 }); Z.varilla(ix.hips, [0, yH, zEsp(yH)], J(cap(L + '_leg')), .0095 * s, { m: HIE, lados: 6 }); }
  // cuello: tres anillos y su hueso
  { const nk = ix.neck, c = [0, cu.y, (cu.f + cu.t) / 2]; Z.varilla(nk, [0, cu.y - .03 * s, zEsp(cu.y)], add(c, [0, .05 * s, -.005 * s]), .0085 * s, { m: HIE, lados: 6 }); for (let k = 0; k < 3; k++) { const cc = add(c, [0, .014 * s * k + .004 * s, 0]), rx = cu.x * (1 - .05 * k), rz = (cu.f - cu.t) / 2 * (1 - .05 * k); Z.arandela(nk, elipse(cc, [1, 0, 0], [0, 0, 1], rx, rz, 24), elipse(cc, [1, 0, 0], [0, 0, 1], rx - .009 * s, rz - .009 * s, 24), [0, 1, 0], .004 * s, { m: LAM, s: 1 }); } }
  // CABEZA (solo con «La del cuerpo»): tu cabeza cortada en láminas huecas, con dos brasas por ojos
  const K = cabezaReposo(md, M, P, H), jh = ix.head, NH = 40, y0h = K.lo[1] + .006 * s, y1h = K.hi[1] - .004 * s, NC = Math.max(8, Math.round((y1h - y0h) / (.0125 * s)));
  for (let k = 0; k <= NC; k++) { const y = y0h + (y1h - y0h) * k / NC, Rr = contorno(P, K.usa, y, .0055 * s, K.c[0], K.c[2], NH); if (!Rr) continue; const mx = Math.max(...Rr); if (mx < .012 * s) continue; const wd = Math.min(.0085 * s, mx * .35);
    const A = [], D = []; for (let b = 0; b < NH; b++) { const th = (b + .5) / NH * 2 * Math.PI, r = Rr[b] * 1.01, ri = Math.max(r - wd, r * .55); A.push([K.c[0] + Math.cos(th) * r, y, K.c[2] + Math.sin(th) * r]); D.push([K.c[0] + Math.cos(th) * ri, y, K.c[2] + Math.sin(th) * ri]); }
    Zc.arandela(jh, A, D, [0, 1, 0], .0034 * s, { m: LAM, s: 1 + k / NC }); }
  for (const e of ['left_eye', 'right_eye']) if (ix[e] !== undefined) Zc.bola(jh, add(J(ix[e]), [0, 0, -.004 * s]), .0062 * s, { m: OJO, lados: 10 });
  Zc.varilla(jh, [0, cu.y + .02 * s, zEsp(cu.y)], add(K.c, [0, -.01 * s, -.01 * s]), .0075 * s, { m: HIE, lados: 6 }); }

// ---------------------------------------------------------------- PRISMA: colapso de medias aristas con error cuadrático (Garland y Heckbert), sin mover ningún vértice
// P = posiciones; T = triángulos (índices de P); fijo = vértices que no se mueven (la costura con la cabeza); peso = cuánto cuesta quitar cada uno
function* poligona(P, T0, fijo, peso, objetivo) {
  const nT = T0.length / 3, T = Int32Array.from(T0), vivo = new Uint8Array(nT).fill(1), nv = P.length / 3, Q = new Float64Array(nv * 10), vt = new Map(), ver = new Int32Array(nv), muerto = new Uint8Array(nv);
  const lst = i => { let l = vt.get(i); if (!l) { l = []; vt.set(i, l); } return l; };
  const nTri = (a, b, c) => { const e1 = [P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]], e2 = [P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]]; return cross(e1, e2); };
  for (let t = 0; t < nT; t++) { const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2]; for (const i of [a, b, c]) lst(i).push(t); const f = nTri(a, b, c), ar = len(f); if (ar < 1e-12) continue; const n = mul(f, 1 / ar), d = -dot(n, [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]]), k = ar * .5, q = [n[0] * n[0], n[0] * n[1], n[0] * n[2], n[0] * d, n[1] * n[1], n[1] * n[2], n[1] * d, n[2] * n[2], n[2] * d, d * d];
    for (const i of [a, b, c]) { const w = k * (peso ? peso[i] : 1); for (let z = 0; z < 10; z++) Q[i * 10 + z] += q[z] * w; } if (t % 600 === 599) yield; }
  const coste = (u, v) => { if (fijo[u]) return Infinity; const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], q = z_ => Q[u * 10 + z_] + Q[v * 10 + z_]; return q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9); };
  // montón binario de [coste, u, v, ver u, ver v]
  const Hc = [], Hu = [], Hv = [], Hs = [], Ht = []; let hn = 0;
  const empuja = (c, u, v) => { let i = hn++; Hc[i] = c; Hu[i] = u; Hv[i] = v; Hs[i] = ver[u]; Ht[i] = ver[v]; while (i > 0) { const p = (i - 1) >> 1; if (Hc[p] <= Hc[i]) break; for (const A of [Hc, Hu, Hv, Hs, Ht]) { const x = A[p]; A[p] = A[i]; A[i] = x; } i = p; } };
  const saca = () => { const r = [Hc[0], Hu[0], Hv[0], Hs[0], Ht[0]]; hn--; if (hn > 0) { for (const A of [Hc, Hu, Hv, Hs, Ht]) A[0] = A[hn]; let i = 0; for (;;) { const l = i * 2 + 1, d = l + 1; let m = i; if (l < hn && Hc[l] < Hc[m]) m = l; if (d < hn && Hc[d] < Hc[m]) m = d; if (m === i) break; for (const A of [Hc, Hu, Hv, Hs, Ht]) { const x = A[m]; A[m] = A[i]; A[i] = x; } i = m; } } return r; };
  const arista = (a, b) => { const c1 = coste(a, b), c2 = coste(b, a); if (c1 <= c2) { if (c1 < Infinity) empuja(c1, a, b); } else if (c2 < Infinity) empuja(c2, b, a); };
  const vis = new Set(); for (let t = 0; t < nT; t++) { for (let k = 0; k < 3; k++) { const a = T[t * 3 + k], b = T[t * 3 + (k + 1) % 3], key = a < b ? a * 131072 + b : b * 131072 + a; if (!vis.has(key)) { vis.add(key); arista(a, b); } } if (t % 600 === 599) yield; }
  let vivos = nT, n = 0;
  while (vivos > objetivo && hn > 0) { const [c, u, v, su, sv] = saca(); if (muerto[u] || muerto[v] || su !== ver[u] || sv !== ver[v]) continue;
    // ¿se da la vuelta alguna cara al mover u a v?
    const lu = vt.get(u) || [], np = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]; let ok = true, quita = 0;
    for (const t of lu) { if (!vivo[t]) continue; const a = T[t * 3], b = T[t * 3 + 1], d = T[t * 3 + 2]; if (a === v || b === v || d === v) { quita++; continue; } const f0 = nTri(a, b, d); const o = [a, b, d].map(i => i === u ? np : [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), f1 = cross(sub(o[1], o[0]), sub(o[2], o[0])); if (dot(f0, f1) <= 0.25 * len(f0) * len(f1)) { ok = false; break; } }
    if (!ok || !quita) { ver[u]++; continue; }
    const lv = lst(v); for (const t of lu) { if (!vivo[t]) continue; const a = T[t * 3], b = T[t * 3 + 1], d = T[t * 3 + 2]; if (a === v || b === v || d === v) { vivo[t] = 0; vivos--; continue; } for (let k = 0; k < 3; k++) if (T[t * 3 + k] === u) T[t * 3 + k] = v; lv.push(t); }
    for (let z = 0; z < 10; z++) Q[v * 10 + z] += Q[u * 10 + z]; muerto[u] = 1; ver[u]++; ver[v]++; vt.delete(u);
    const vec = new Set(); for (const t of lv) if (vivo[t]) for (let k = 0; k < 3; k++) { const i = T[t * 3 + k]; if (i !== v) vec.add(i); } vt.set(v, lv.filter(t => vivo[t]));
    for (const i of vec) arista(v, i);
    if (++n % 120 === 0) yield; }
  const o = []; for (let t = 0; t < nT; t++) if (vivo[t]) o.push(T[t * 3], T[t * 3 + 1], T[t * 3 + 2]); return o; }

// ---------------------------------------------------------------- el cráneo del esqueleto (craneo.bin, en centímetros de la cara canónica de MediaPipe: x a la izquierda de la persona, y arriba, z adelante)
// se pone por los ojos: el punto medio de los rabillos (detrás, a la altura del globo) va al punto medio de las juntas de los ojos y la distancia entre ellos da la escala
function* craneo(yo, C, M, camJ) { const ab = yo.crAB, dv = new DataView(ab), nV = dv.getUint32(4, true), nI = dv.getUint32(8, true), mn = [0, 1, 2].map(i => dv.getFloat32(12 + i * 4, true)), mx = [0, 1, 2].map(i => dv.getFloat32(24 + i * 4, true));
  let off = 36; const Pq = new Int16Array(ab, off, nV * 3); off += nV * 6 + nV * 3; const part = new Uint8Array(ab, off, nV); off += nV; if (nV % 2) off += 1; off += (-off) & 3; const I = new Uint16Array(ab, off, nI * 3);
  const P = new Float32Array(nV * 3); for (let i = 0; i < nV * 3; i++) { const k = i % 3; P[i] = mn[k] + (Pq[i] / 32767 * .5 + .5) * (mx[k] - mn[k]); }
  const ji = M.ix.left_eye, jd = M.ix.right_eye, ei = [C.J[ji * 3], C.J[ji * 3 + 1], C.J[ji * 3 + 2]], ed = [C.J[jd * 3], C.J[jd * 3 + 1], C.J[jd * 3 + 2]], p0 = mix(ei, ed, .5), esc = len(sub(ei, ed)) / 6.30, c0 = [0, 2.62, 2.3];
  const aB = q => add(p0, mul(sub(q, c0), esc)); if (!yo.crT) { const gen = poligona(P, I, new Uint8Array(nV), null, 7000); let r; while (!(r = gen.next()).done) yield; yo.crT = r.value; } const T = yo.crT;
  const B = new Malla(), map = new Int32Array(nV).fill(-1), jh = M.ix.head; for (let t = 0; t < T.length; t++) { const i = T[t]; if (map[i] < 0) { const p = aB([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); map[i] = B.v(p, jh, 30, camJ(jh, p), .006, [0, 0, 0, part[i] ? 5 : 0]); } }
  for (let t = 0; t < T.length; t += 3) B.t(map[T[t]], map[T[t + 1]], map[T[t + 2]]); B.normales(0, 0); B.bis = aB([0, .3, -3.6]); return B; }

// ---------------------------------------------------------------- puntos para las figuras: uno por celda de una rejilla del cuerpo en reposo (el vértice más cercano al centro); fino en la cabeza y las manos
function reparte(M, P, esCab, top, paso, fino) { const usa = new Uint8Array(M.nv); for (let t = 0; t < M.nt; t++) { const a = M.tri[t * 3], b = M.tri[t * 3 + 1], c = M.tri[t * 3 + 2]; if (M.mat[a] || M.mat[b] || M.mat[c]) continue; const d = esCab[t] ? 2 : 1; for (const i of [a, b, c]) usa[i] |= d; }
  const mejor = [new Map(), new Map()];
  for (let i = 0; i < M.nv; i++) { if (!usa[i]) continue; const n = M.juntas[top[i]] || '', cab = (usa[i] & 2) && !(usa[i] & 1) ? 1 : 0, fi = cab || /hand/.test(n), c = fi ? fino : paso, g = [0, 1, 2].map(k => Math.floor(P[i * 3 + k] / c)), key = g.join(',') + (fi ? 'f' : ''), d = g.reduce((s, x, k) => s + (P[i * 3 + k] - (x + .5) * c) ** 2, 0), o = mejor[cab].get(key); if (!o || d < o.d) mejor[cab].set(key, { i, d, c, p: [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]] }); }
  return mejor.map(m => [...m.values()]); }
function normalesReposo(M, P) { const N = new Float32Array(M.nv * 3); for (let t = 0; t < M.nt; t++) { const a = M.tri[t * 3], b = M.tri[t * 3 + 1], c = M.tri[t * 3 + 2], f = cross([P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]], [P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]]); for (const i of [a, b, c]) for (let k = 0; k < 3; k++) N[i * 3 + k] += f[k]; }
  for (let i = 0; i < M.nv; i++) { const q = nor([N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]); N[i * 3] = q[0]; N[i * 3 + 1] = q[1]; N[i * 3 + 2] = q[2]; } return N; }
// octaedro, tetraedro e icosaedro (radio 1); las caras se sacan de las aristas más cortas
const SOLIDOS = (() => { const fi = (1 + Math.sqrt(5)) / 2, sol = V => { V = V.map(nor); let m = 9; for (let a = 0; a < V.length; a++) for (let b = a + 1; b < V.length; b++) m = Math.min(m, len(sub(V[a], V[b]))); const ar = (a, b) => Math.abs(len(sub(V[a], V[b])) - m) < 1e-3, c = [];
    for (let a = 0; a < V.length; a++) for (let b = a + 1; b < V.length; b++) for (let d = b + 1; d < V.length; d++) if (ar(a, b) && ar(b, d) && ar(a, d)) c.push([a, b, d]); return { v: V, c }; };
  return [sol([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]), sol([[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]), sol([[0, 1, fi], [0, -1, fi], [0, 1, -fi], [0, -1, -fi], [1, fi, 0], [-1, fi, 0], [1, -fi, 0], [-1, -fi, 0], [fi, 0, 1], [-fi, 0, 1], [fi, 0, -1], [-fi, 0, -1]])]; })();

// ---------------------------------------------------------------- el motor
export class Formas {
  constructor(fx) { const gl = this.gl = fx.gl; this.fx = fx; this.p = compile(gl, VS_F, FS_F); this.g = {}; this.k = 0; this.cab = -1; this.verI = -1; this.obra = null; this.listoK = 0;
    const M = fx.M; this.tJ = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tJ); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 3, M.nj * ECOS); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    this.SJ = new Float32Array(M.nj * 12);
    // qué es cabeza (malla de GNM Head) y qué no es piel (ojos, dientes, lengua: van siempre con la cabeza)
    const Hd = this.Hd = new Uint8Array(M.nv); for (const b of M.cab) Hd[b] = 1;
    const esCab = this.esCab = new Uint8Array(M.nt); for (let t = 0; t < M.nt; t++) { const a = M.tri[t * 3], b = M.tri[t * 3 + 1], c = M.tri[t * 3 + 2]; esCab[t] = (Hd[a] && Hd[b] && Hd[c]) || M.mat[a] || M.mat[b] || M.mat[c] ? 1 : 0; } }
  // la cabeza que trae cada cuerpo con «La del cuerpo»
  cabeza(k) { return CAB_DE[k] || 0; }
  // matrices de piel de las juntas de control (giro entero de cada junta), 3×4 por filas
  mats(C) { const M = this.fx.M, W = C.W, Jr = C.J, S = new Float32Array(M.nj * 12); for (let j = 0; j < M.nj; j++) { const o = j * 16, x = Jr[j * 3], y = Jr[j * 3 + 1], z = Jr[j * 3 + 2]; for (let r = 0; r < 3; r++) { const a = W[o + r], b = W[o + 4 + r], c = W[o + 8 + r]; S[j * 12 + r * 4] = a; S[j * 12 + r * 4 + 1] = b; S[j * 12 + r * 4 + 2] = c; S[j * 12 + r * 4 + 3] = W[o + 12 + r] - (a * x + b * y + c * z); } } return S; }
  sube(fila, S) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.tJ); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, this.fx.M.nj * fila, 3, this.fx.M.nj, gl.RGBA, gl.FLOAT, S); }
  // cada fotograma: qué cuerpo y qué cabeza. Construye lo que falte poco a poco (sin parar la imagen) y, cuando está, quita del cuerpo de Google lo que tapa
  pon(k, cab) { const fx = this.fx, C = fx.C; if (C.ver !== this.verI) { this.verI = C.ver; for (const g of Object.values(this.g)) if (g && g.iden) g.viejo = true; }
    const gk = this.g[k]; if (k && (!gk || gk.viejo) && !this.obra) { this.obraK = k; this.obra = this.construye(k); }
    if (this.obra) { const t0 = performance.now(), q = this.obraK; try { while (performance.now() - t0 < 9) { const r = this.obra.next(); if (r.done) { if (this.g[q]) this.borra(this.g[q]); this.g[q] = r.value; this.obra = null; break; } } } catch (e) { console.warn('Cuerpo 3D, cuerpo', e); this.obra = null; if (this.g[q]) this.borra(this.g[q]); this.g[q] = { tri: [], lin: [], pts: [], mal: true }; } }
    const gp = this.g[k]; if (gp && gp.pend && !this.obra) { const t0 = performance.now(); try { while (performance.now() - t0 < 7) { if (gp.pend.next().done) { gp.pend = null; break; } } } catch (e) { console.warn('Cuerpo 3D, cráneo', e); gp.pend = null; } }
    const ok = k && this.g[k] && !this.g[k].mal ? k : 0, cl = ok ? (cab ? 1 : 2) : 0; if (ok !== this.k || cl !== this.cl) { this.k = ok; this.cl = cl; fx.filF = !cl ? null : cl === 1 ? (ok === 3 || ok >= 10 ? this.sinCuello() : (t => !this.esCab[t])) : (() => true); fx.ponTri(); }
    return this.k; }
  // el esqueleto con una cabeza (tu cara o un personaje): la cabeza de Google sin el cuello ni los hombros, que flota sobre las cervicales
  sinCuello() { const fx = this.fx, M = fx.M, C = fx.C, yc = C.J[M.ix.neck * 3 + 1] + 0.035 * (C.J[M.ix.head * 3 + 1] - C.J[M.ix.neck * 3 + 1]) / 0.1, P = C.P; return t => { if (!this.esCab[t]) return true; for (let k = 0; k < 3; k++) { const i = M.tri[t * 3 + k]; if (!M.mat[i] && P[i * 3 + 1] < yc) return true; } return false; }; }
  borra(g) { const gl = this.gl; for (const b of g.bu || []) gl.deleteBuffer(b); for (const v of g.va || []) gl.deleteVertexArray(v); }
  // ---- construir
  *construye(k) { const fx = this.fx, gl = this.gl, M = fx.M, C = fx.C, tipo = TIPO[k], g = { tri: [], lin: [], pts: [], bu: [], va: [], iden: true }, eb = (d, n32) => { const b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, n32 ? new Uint32Array(d) : new Uint16Array(d), gl.STATIC_DRAW); g.bu.push(b); return b; };
    const H = this.Hd, M2 = Object.assign(Object.create(M), { jpI: C.J });
    // la cabeza de Google con el material del cuerpo (solo con «La del cuerpo»): triángulos de la cabeza sobre los búferes del cuerpo
    const cabezaGNM = (mat) => { const T = [], E = new Set(), Ls = [], V = new Set(); for (let t = 0; t < M.nt; t++) if (this.esCab[t]) { const q = [M.tri[t * 3], M.tri[t * 3 + 1], M.tri[t * 3 + 2]]; T.push(...q); for (let a = 0; a < 3; a++) { const x = q[a], y = q[(a + 1) % 3], key = x < y ? x * 65536 + y : y * 65536 + x; V.add(x); if (!E.has(key)) { E.add(key); Ls.push(x, y); } } }
      g.cab = { tri: [{ va: fx.va, eb: eb(T), n: T.length, re: fx.bT, mG: mat }], lin: [{ va: fx.vaL, eb: eb(Ls), n: Ls.length, re: fx.bL, mG: mat }], pts: [{ va: fx.va, eb: eb([...V]), n: V.size, re: fx.bT, mG: mat }] }; };
    // una malla propia (piezas, caras planas o cubos) en su VAO
    const sube = (B, n32, de = g) => { const va = gl.createVertexArray(); gl.bindVertexArray(va); g.va.push(va); const at = (loc, data, n, tipo, ent) => { const b = gl.createBuffer(); g.bu.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); if (ent) gl.vertexAttribIPointer(loc, n, tipo, 0, 0); else gl.vertexAttribPointer(loc, n, tipo, false, 0, 0); };
      at(0, new Float32Array(B.P), 3, gl.FLOAT); at(1, new Float32Array(B.N), 3, gl.FLOAT); at(2, B.I || Uint8Array.from(B.J.flatMap(j => [j + CTL, 0, 0, 0])), 4, gl.UNSIGNED_BYTE, true); at(3, B.Wt || Float32Array.from(B.J.flatMap(() => [1, 0, 0, 0])), 4, gl.FLOAT); at(4, new Float32Array(B.M), 1, gl.FLOAT); at(5, new Float32Array(B.C), 1, gl.FLOAT); at(6, new Float32Array(B.L), 1, gl.FLOAT); at(9, new Float32Array(B.X), 4, gl.FLOAT);
      const b = gl.createBuffer(); g.bu.push(b); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, n32 ? new Uint32Array(B.T) : new Uint16Array(B.T), gl.STATIC_DRAW); gl.bindVertexArray(null);
      const tp = n32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, E = new Set(), Ls = []; for (let i = 0; i < B.T.length; i += 3) for (let a = 0; a < 3; a++) { const x = B.T[i + a], y = B.T[i + (a + 1) % 3], key = x < y ? x * 1048576 + y : y * 1048576 + x; if (!E.has(key)) { E.add(key); Ls.push(x, y); } }
      de.tri.push({ va, eb: null, n: B.T.length, tp }); de.lin.push({ va, eb: eb(B.lin || Ls, n32), n: (B.lin || Ls).length, tp, re: b }); de.pts.push({ va, n: B.P.length / 3, arr: true }); };
    // distancia por el esqueleto desde la cadera, para la luz que recorre el cuerpo
    const D = new Float32Array(M.nj), Jp = j => [C.J[j * 3], C.J[j * 3 + 1], C.J[j * 3 + 2]]; for (let j = 1; j < M.nj; j++) D[j] = D[M.par[j]] + len(sub(Jp(j), Jp(M.par[j])));
    const camJ = (j, p) => D[j] + Math.max(0, len(sub(p, Jp(j))) * .7);
    if (tipo === 'piezas') { const md = mide(M2, C.P, H); yield; const B = new Malla(), Z = new Piezas(B, camJ, azar(k * 977));
      const Bc = k >= 10 ? new Malla() : null, Zc = Bc && new Piezas(Bc, camJ, azar(k * 131));   // Armilar y Forja traen su cabeza en una malla aparte (solo se dibuja con «La del cuerpo»)
      if (k === 2) androide(Z, md, M); else if (k === 10) armilar(Z, Zc, md, M, C.P, H); else if (k === 11) forja(Z, Zc, md, M, C.P, H); else esqueleto(Z, md, M); yield; sube(B, B.n > 65000); yield;
      if (Bc) { const dc = { tri: [], lin: [], pts: [] }; sube(Bc, Bc.n > 65000, dc); g.cab = dc; }
      if (k === 3) { // la cabeza del esqueleto: mientras se prepara el cráneo de Rayos X (Babylon.js Assets, CC BY 4.0), la de Google de hueso
        cabezaGNM(30); const yo = this; g.pend = (function* () { if (!yo.crAB) { let ab = null, er = null; fetch(new URL('./craneo.bin', import.meta.url)).then(r => r.arrayBuffer()).then(b => { ab = b; }).catch(e => { er = e; }); while (!ab && !er) yield; if (!ab) return; yo.crAB = ab; }
          const K = yield* craneo(yo, C, M, camJ); yo.bis = K.bis; yo.jaw = M.ex.findIndex(e => e.nom === 'jaw_drop'); const dc = { tri: [], lin: [], pts: [] }; sube(K, K.n > 65000, dc); g.cab = dc; })(); } }
    else if (tipo === 'gnm') { const T = [], E = new Set(), Ls = [], V = new Set(); for (let t = 0; t < M.nt; t++) if (!this.esCab[t]) { const q = [M.tri[t * 3], M.tri[t * 3 + 1], M.tri[t * 3 + 2]]; T.push(...q); for (let a = 0; a < 3; a++) { const x = q[a], y = q[(a + 1) % 3], key = x < y ? x * 65536 + y : y * 65536 + x; V.add(x); if (!E.has(key)) { E.add(key); Ls.push(x, y); } } }
      const mat = k === 4 ? 50 : 60; g.tri.push({ va: fx.va, eb: eb(T), n: T.length, re: fx.bT, mG: mat }); g.lin.push({ va: fx.vaL, eb: eb(Ls), n: Ls.length, re: fx.bL, mG: mat }); g.pts.push({ va: fx.va, eb: eb([...V]), n: V.size, re: fx.bT, mG: mat }); cabezaGNM(mat); g.iden = false;
      if (k === 4) { yield; const md = mide(M2, C.P, H), B = new Malla(), Z = new Piezas(B, camJ, azar(55)); armadura(Z, md, M); sube(B, B.n > 65000); g.iden = true; } }
    else if (tipo === 'cubos') { // cubos en una rejilla del cuerpo en reposo: cada uno con los pesos de su punto; los de la cabeza y las manos, más pequeños
      const cam = fx.cam01 ? fx.cam01() : null, md = mide(M2, C.P, H), s = md.alto / 1.72, hechos = [new Map(), new Map()], sel = [[], []];
      const usa = new Uint8Array(M.nv); for (let t = 0; t < M.nt; t++) { const a = M.tri[t * 3], b = M.tri[t * 3 + 1], c = M.tri[t * 3 + 2]; if (M.mat[a] || M.mat[b] || M.mat[c]) continue; const d = this.esCab[t] ? 2 : 1; for (const i of [a, b, c]) usa[i] |= d; }
      for (let i = 0; i < M.nv; i++) { if (!usa[i]) continue; const n = M.juntas[md.top[i]] || '', cab = (usa[i] & 2) && !(usa[i] & 1) ? 1 : 0, fino = cab || /hand/.test(n), c = (fino ? .0165 : .031) * s, key = [0, 1, 2].map(k => Math.floor(C.P[i * 3 + k] / c)).join(',') + (fino ? 'f' : ''); if (hechos[cab].has(key)) continue; hechos[cab].set(key, 1); sel[cab].push([i, c, key.split(',').map((x, k) => (parseFloat(x) + .5) * c)]); }
      yield; const FC = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
      const hazCubos = lista => { const B = new Malla(), nv = lista.length * 24, I = new Uint8Array(nv * 4), Wt = new Float32Array(nv * 4), Ln = [];
        for (const [i, c, ce] of lista) { const h = c * .46; for (const f of FC) { const a = f[0] ? [0, 1, 0] : [1, 0, 0], b = cross(f, a), b0 = B.n; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = add(ce, add(mul(f, h), add(mul(a, u * h), mul(b, v * h)))), x = B.v(p, 0, 70, cam ? cam[i] : 1, h, [ce[0], ce[1], ce[2], 3]); B.N[x * 3] = f[0]; B.N[x * 3 + 1] = f[1]; B.N[x * 3 + 2] = f[2]; for (let z = 0; z < 4; z++) { I[x * 4 + z] = M.wi[i * 4 + z]; Wt[x * 4 + z] = M.ww[i * 4 + z] / 255; } }
          B.t(b0, b0 + 1, b0 + 2); B.t(b0, b0 + 2, b0 + 3); if (dot(cross(sub([B.P[(b0 + 1) * 3], B.P[(b0 + 1) * 3 + 1], B.P[(b0 + 1) * 3 + 2]], [B.P[b0 * 3], B.P[b0 * 3 + 1], B.P[b0 * 3 + 2]]), sub([B.P[(b0 + 2) * 3], B.P[(b0 + 2) * 3 + 1], B.P[(b0 + 2) * 3 + 2]], [B.P[b0 * 3], B.P[b0 * 3 + 1], B.P[b0 * 3 + 2]])), f) < 0) { const T = B.T, k = T.length - 6; [T[k + 1], T[k + 2]] = [T[k + 2], T[k + 1]]; [T[k + 4], T[k + 5]] = [T[k + 5], T[k + 4]]; }
          for (let e = 0; e < 4; e++) Ln.push(b0 + e, b0 + (e + 1) % 4); } }
        B.I = I; B.Wt = Wt; B.lin = Ln; return B; };
      sube(hazCubos(sel[0]), true); const dc = g.cab = { tri: [], lin: [], pts: [] }; sube(hazCubos(sel[1]), true, dc); }
    else if (tipo === 'teselas' || tipo === 'cristales' || tipo === 'poliedros') { // el volumen hecho figuras, como el Vóxel: puntos repartidos por la piel en reposo, cada uno con los pesos de su vértice
      const cam = fx.cam01 ? fx.cam01() : null, md = mide(M2, C.P, H), s = md.alto / 1.72, rnd = azar(k * 7919), P = C.P;
      const paso = { teselas: [.024, .013], cristales: [.035, .021], poliedros: [.034, .018] }[tipo], sel = reparte(M, P, this.esCab, md.top, paso[0] * s, paso[1] * s), Nr = normalesReposo(M, P);
      yield;
      const haz = lista => { const B = new Malla(), I = [], Wt = [], Ln = [];
        // una cara plana (polígono convexo en orden) con su normal hacia fuera; todos sus vértices con los pesos del punto i
        const cara = (pts, i, ce, cod, l, m, nd) => { const b0 = B.n; let nn = nor(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))); const fl = nd && dot(nn, nd) < 0; if (fl) nn = mul(nn, -1);
          for (const p of pts) { const x = B.v(p, 0, m, cam ? cam[i] : 1, l, [ce[0], ce[1], ce[2], cod]); B.N[x * 3] = nn[0]; B.N[x * 3 + 1] = nn[1]; B.N[x * 3 + 2] = nn[2]; for (let z = 0; z < 4; z++) { I.push(M.wi[i * 4 + z]); Wt.push(M.ww[i * 4 + z] / 255); } }
          for (let k2 = 1; k2 + 1 < pts.length; k2++) fl ? B.t(b0, b0 + k2 + 1, b0 + k2) : B.t(b0, b0 + k2, b0 + k2 + 1); for (let e = 0; e < pts.length; e++) Ln.push(b0 + e, b0 + (e + 1) % pts.length); };
        for (const { i, p, c } of lista) { const n = [Nr[i * 3], Nr[i * 3 + 1], Nr[i * 3 + 2]];
          if (tipo === 'teselas') { const t = Math.abs(n[1]) > .95 ? [1, 0, 0] : nor(cross([0, 1, 0], n)), b = cross(n, t), h = c * .43, ce = add(p, mul(n, .0025)); cara([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => add(ce, add(mul(t, u * h), mul(b, v * h)))), i, ce, 6, h, 80, n); }
          else if (tipo === 'cristales') { const cl = .5 + .5 * Math.sin(p[0] * 23 + p[1] * 9) * Math.sin(p[2] * 19 + p[1] * 13), L = c * (.3 + 1.25 * Math.pow(rnd(), 1.6) * (.3 + .9 * cl)), r = c * (.3 + .17 * rnd()), ax = nor(add(n, mul([rnd() - .5, rnd() - .5, rnd() - .5], .5))), e1 = perp(ax, [0, 1, 0]), e2 = cross(ax, e1), base = sub(p, mul(ax, .004)), top = add(base, mul(ax, L)), pu = add(top, mul(ax, r * 1.15)), a0 = rnd() * 6.283;
            const ani = o => [0, 1, 2, 3, 4, 5].map(q => { const th = a0 + q * Math.PI / 3; return add(o, add(mul(e1, Math.cos(th) * r), mul(e2, Math.sin(th) * r))); }), A = ani(base), Tp = ani(top), lt = L + r * 1.15;
            for (let q = 0; q < 6; q++) { const q1 = (q + 1) % 6, mid = mul(add(A[q], A[q1]), .5), out = nor(sub(mid, base)); cara([A[q], A[q1], Tp[q1], Tp[q]], i, base, 7, lt, 90, out); cara([Tp[q], Tp[q1], pu], i, base, 7, lt, 90, nor(add(out, ax))); } }
          else { const cc = mul(add(p.map((x, z) => Math.floor(x / c) * c + c / 2), mul(n, 0)), 1), r = c * (.5 + .22 * rnd()), qr = nor([rnd() - .5, rnd() - .5, rnd() - .5, rnd() - .5].slice(0, 3)), ang = rnd() * 6.283, rot = v => { const cs = Math.cos(ang), sn = Math.sin(ang); return add(add(mul(v, cs), mul(cross(qr, v), sn)), mul(qr, dot(qr, v) * (1 - cs))); }, F = SOLIDOS[Math.floor(rnd() * 2.999)];
            for (const fc of F.c) { const pts = fc.map(j => add(cc, mul(rot(F.v[j]), r))), mid = mul(pts.reduce((a2, b2) => add(a2, b2), [0, 0, 0]), 1 / pts.length); cara(pts, i, cc, 4, r, 100, nor(sub(mid, cc))); } } }
        B.I = Uint8Array.from(I); B.Wt = Float32Array.from(Wt); B.lin = Ln; return B; };
      // bajo los espejos y los cristales, la piel de Google oscura (la junta de la bola y la obsidiana de la geoda)
      if (tipo !== 'poliedros') { const mat = tipo === 'teselas' ? 81 : 91, T = []; for (let t = 0; t < M.nt; t++) if (!this.esCab[t]) T.push(M.tri[t * 3], M.tri[t * 3 + 1], M.tri[t * 3 + 2]); g.tri.push({ va: fx.va, eb: eb(T), n: T.length, re: fx.bT, mG: mat }); cabezaGNM(mat); } else g.cab = { tri: [], lin: [], pts: [] };
      sube(haz(sel[0]), true); yield; sube(haz(sel[1]), true, g.cab); }
    else if (tipo === 'baja') { // caras planas: una vez por sesión (la malla no cambia con la identidad, solo de sitio)
      if (!this.bajaT) { const T = [], fijo = new Uint8Array(M.nv), peso = new Float32Array(M.nv).fill(1); for (let t = 0; t < M.nt; t++) { const q = [M.tri[t * 3], M.tri[t * 3 + 1], M.tri[t * 3 + 2]]; if (this.esCab[t]) { for (const i of q) fijo[i] = 1; continue; } T.push(...q); }
        const md0 = mide(M2, C.P, H); for (let i = 0; i < M.nv; i++) { const n = M.juntas[md0.top[i]] || ''; peso[i] = /hand_/.test(n) ? 40 : /hand$/.test(n) ? 12 : /foot|toe/.test(n) ? 6 : 1; }
        const gen = poligona(C.P, T, fijo, peso, Math.max(1200, Math.min(2600, T.length / 3 * .12)) | 0); let r; while (!(r = gen.next()).done) yield; this.bajaT = r.value; }
      const T = this.bajaT, B = new Malla(), cam = fx.cam01 ? fx.cam01() : null, rnd = azar(31), I = new Uint8Array(T.length * 4), Wt = new Float32Array(T.length * 4);
      for (let t = 0; t < T.length; t += 3) { const q = [T[t], T[t + 1], T[t + 2]], p = q.map(i => [C.P[i * 3], C.P[i * 3 + 1], C.P[i * 3 + 2]]), f0 = cross(sub(p[1], p[0]), sub(p[2], p[0])); if (len(f0) < 1e-9) continue; const f = nor(f0), h = rnd(), l = (len(sub(p[1], p[0])) + len(sub(p[2], p[1])) + len(sub(p[0], p[2]))) / 3;
        const x0 = B.n; q.forEach((i, a) => { const x = B.v(p[a], 0, 10, cam ? cam[i] : 1, l, [a === 0 ? 1 : 0, a === 1 ? 1 : 0, h, 1]); B.N[x * 3] = f[0]; B.N[x * 3 + 1] = f[1]; B.N[x * 3 + 2] = f[2]; for (let z = 0; z < 4; z++) { I[x * 4 + z] = M.wi[i * 4 + z]; Wt[x * 4 + z] = M.ww[i * 4 + z] / 255; } }); B.t(x0, x0 + 1, x0 + 2); }
      B.I = I.slice(0, B.n * 4); B.Wt = Wt.slice(0, B.n * 4); sube(B, B.n > 65000); }
    return g; }
  // ---- dibujar (con los mismos datos del fotograma que el cuerpo: S de cuerpofx.js)
  dibuja(estilo, plano, fila, alfa, modo, S) { const g = this.k && this.g[this.k]; if (!g || g.mal || !g.tri) return; const gl = this.gl, fx = this.fx, M = fx.M, p = this.p, U = p.u; gl.useProgram(p.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fx.tB); gl.uniform1i(U.B, 0); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.tJ); gl.uniform1i(U.BJ, 2); gl.activeTexture(gl.TEXTURE0);
    gl.uniformMatrix4fv(U.VP, false, S.VP); gl.uniform3fv(U.eye, S.eye); gl.uniform3fv(U.Lk, S.Lk); gl.uniform3fv(U.Lr, S.Lr); gl.uniform3fv(U.Lp, S.Lp); gl.uniform3fv(U.cB, S.pal.b); gl.uniform3fv(U.cA, S.pal.a); gl.uniform3fv(U.cR, S.pal.r); gl.uniform3fv(U.cF, S.pal.f); gl.uniform4fv(U.ond, S.ond); gl.uniform4fv(U.mus, S.mus);
    gl.uniform1f(U.luz, S.luz); gl.uniform1f(U.amb, 1); gl.uniform1f(U.t, S.t); gl.uniform1f(U.onda, S.onda ?? 1); gl.uniform1f(U.alto, S.alto); gl.uniform1f(U.tamP, S.tamP); gl.uniform1f(U.tiro, S.tiro || 0); gl.uniform1f(U.grave, S.mus[0]); gl.uniform1i(U.forma, this.k); const jw = this.jaw ?? -1, gu = fx.C.gu; gl.uniform1f(U.mand, jw >= 0 && gu ? Math.min(0.45, gu[jw] * 0.42) : 0); if (this.bis) gl.uniform3fv(U.bisagra, this.bis);
    gl.uniform1i(U.est, estilo); gl.uniform1f(U.plano, plano); gl.uniform1i(U.fila, fila * M.nd); gl.uniform1i(U.filaJ, fila * M.nj); gl.uniform1f(U.alfa, alfa); gl.uniform1f(U.sombra, plano === 1 ? 1 : 0);
    // sin preguntar a la gráfica cómo estaba la mezcla (getParameter la obliga a acabar lo pendiente: 270 ms por fotograma en GitHub): cuerpofx dibuja con estilo 0 sin mezcla o, si es transparente, con SRC_ALPHA
    const vidrio = this.k === 3 && estilo === 0 && plano !== 1; if (vidrio) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); }
    gl.vertexAttrib4f(9, 0, 0, 0, 0); const lista = modo === gl.LINES ? g.lin : modo === gl.POINTS ? g.pts : g.tri, cab = this.cl === 2 && g.cab ? (modo === gl.LINES ? g.cab.lin : modo === gl.POINTS ? g.cab.pts : g.cab.tri) : null;
    for (const it of cab ? [...lista, ...cab] : lista) { gl.uniform1f(U.mGNM, it.mG || 0); gl.bindVertexArray(it.va); if (it.arr) { gl.drawArrays(gl.POINTS, 0, it.n); continue; } if (it.eb) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, it.eb); gl.drawElements(modo, it.n, it.tp || gl.UNSIGNED_SHORT, 0); if (it.eb && it.re) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, it.re); }
    gl.bindVertexArray(null); if (vidrio) { gl.depthMask(true); if (alfa < 0.99) gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); else gl.disable(gl.BLEND); } }
  cierra() { for (const g of Object.values(this.g)) if (g) this.borra(g); this.g = {}; this.gl.deleteTexture(this.tJ); }
}
// para probar sin gráfica (tools/cuerpo/formas.mjs)
export const _prueba = { mide, androide, esqueleto, armadura, armilar, forja, contorno, cabezaReposo, poligona, Malla, Piezas, azar, reparte, normalesReposo, SOLIDOS };
