// VISUALES 2 · CABINA · HORIZONTE RETRO (cbModo 3; lo pidió el usuario el 31-dic-2026 con ocho imágenes de synthwave y seis más pequeñas).
// Un suelo en perspectiva hasta el horizonte que puede ser llano, ondas, bloques, cordillera de polígonos, colinas, pasillo, sala o mar; ocho maneras de trazar las líneas;
// un cielo con su degradado, el resplandor del horizonte, estrellas, rayas y nubes; siete soles que se arrastran con el dedo; niebla al fondo; los hexágonos de Basalto
// integrados de seis maneras; y seis filtros por encima. Todos los colores se eligen uno a uno (o con una paleta).
// La rejilla avanza a tempo (casillas por pulso) y el relieve se lee siempre del mismo sitio del mundo: al avanzar, el terreno no tiembla.
// Pasadas: cielo (y, si toca, los hexágonos de Basalto) → suelo con profundidad (plano lejano, malla lejana, malla cercana, paredes) → acabado con resplandor y filtro.
import { compile, FULLSCREEN_VS } from './depth.js';
import { tex } from './nuevos.js';
import { lim, hex } from './trazo.js';

// paletas: líneas 1 y 2, cielo arriba y en el horizonte, resplandor del horizonte, sol arriba y abajo, niebla, relleno del suelo y hexágonos
export const RC_K = ['RejA', 'RejB', 'CieA', 'CieB', 'Hor', 'SolA', 'SolB', 'Nie', 'Rell', 'Hex'];
export const RC_NOM = { RejA: 'Líneas 1', RejB: 'Líneas 2', CieA: 'Cielo arriba', CieB: 'Cielo en el horizonte', Hor: 'Resplandor del horizonte', SolA: 'Sol arriba', SolB: 'Sol abajo', Nie: 'Niebla del fondo', Rell: 'Relleno del suelo', Hex: 'Hexágonos' };
export const RC_PALS = {
  'Neón doble': ['#ff3df2', '#36a8ff', '#050826', '#1c1458', '#d2a8ff', '#ffffff', '#ff61d8', '#2a1a5e', '#05040c', '#ff3df2'],
  'Valle magenta': ['#4ff0ff', '#3b7bff', '#14061f', '#ff2a8a', '#ff4fa8', '#ffd36a', '#ff2a8a', '#6a1a5a', '#0a0612', '#4ff0ff'],
  'Cañón': ['#38e8ff', '#2a6cff', '#1a0420', '#ff1f6a', '#ff3f7f', '#ffcf6a', '#ff2f7a', '#3a0a3a', '#08030e', '#38e8ff'],
  'Píxel rosa': ['#37d9ff', '#7a5cff', '#2a0838', '#b0186a', '#ff4fb0', '#ff8ae6', '#ff2a9a', '#3c1050', '#0b0716', '#ff4fb0'],
  'Violeta': ['#b44cff', '#7a3cff', '#07041a', '#3a0e5a', '#9a3cff', '#ff5ad0', '#7a2cff', '#2a0a4a', '#06031a', '#b44cff'],
  'Atardecer': ['#48f0ff', '#a050ff', '#2a0a3a', '#ff3c7a', '#ff6a5a', '#ffd25a', '#ff3c8a', '#6a1a50', '#0c0618', '#ffd25a'],
  'Rojo y añil': ['#2f6bff', '#8a2cff', '#5a00e0', '#ff1010', '#ff2a2a', '#6a3cff', '#ff1a6a', '#400a3a', '#060818', '#2f6bff'],
  'Eclipse': ['#ff1a10', '#5a0a08', '#000000', '#120404', '#ff1a10', '#ff3a20', '#300000', '#0a0202', '#030101', '#ff1a10'],
  'Ceniza': ['#d8d2c4', '#6a665e', '#050505', '#1a1a18', '#8a867c', '#f2ead8', '#3a3834', '#141412', '#050505', '#d8d2c4'],
  'Búnker': ['#bfefff', '#2a5a6a', '#000306', '#04121a', '#ff2a10', '#ff2a10', '#400000', '#031016', '#010406', '#bfefff'],
  'Marea negra': ['#6a3cff', '#ff4fd8', '#02010a', '#12062a', '#7a4cff', '#e8e0ff', '#6a3cff', '#0a0420', '#020108', '#ff4fd8'] };
export const RC_MUES = Object.values(RC_PALS).map(p => [p[0], p[1], p[3], p[5]]);
const lin = h => hex(h).map(v => v ** 2.2), G = Math.PI / 180;

const H = `#version 300 es
precision highp float; precision highp int;
float h1(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * n2(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
float hexd(vec2 p){ p = abs(p); return max(dot(p, vec2(.8660254, .5)), p.y); }
// celda de panal: x = distancia al borde (0 en el borde), yz = celda
vec3 hexc(vec2 u){ const vec2 r = vec2(1.7320508, 1.); vec2 h = r * .5, a = mod(u, r) - h, b = mod(u - h, r) - h, g = dot(a, a) < dot(b, b) ? a : b; return vec3(.5 - hexd(g), u - g); }
vec2 rot(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
`;
// ---------- la cámara: todo lo que se proyecta (suelo, paredes, rayos del cielo) usa las mismas cuentas ----------
const CAM = `uniform vec3 cam; uniform float pit, foc, shift, asp, roll;
vec4 proyecta(vec3 P){ vec3 d = P - cam; float c = cos(pit), s = sin(pit); float Y = d.y * c + d.z * s, Z = -d.y * s + d.z * c; vec2 q = rot(vec2(d.x, Y), roll); const float n = .05, f = 6000.; return vec4(q.x * foc * 2. / asp, (q.y * foc + shift * Z) * 2., Z * (f + n) / (f - n) - 2. * f * n / (f - n), Z); }
vec3 rayo(vec2 s){ vec2 q = rot(vec2(s.x, s.y - shift) / foc, -roll); float c = cos(pit), sn = sin(pit); return normalize(vec3(q.x, q.y * c - sn, q.y * sn + c)); }
`;
// ---------- el relieve: ocho formas que se leen en coordenadas del mundo ----------
const ALT = `uniform float amp, calle, tt, resp, gruesa;
float lado(float x){ return smoothstep(calle, calle + 7., abs(x)); }
float hp(vec2 c){ float n = fbm(c * .045 + 7.); return amp * lado(c.x) * (.15 + 1.7 * n * n); }
// cordillera: rejilla de triángulos (la del ruido simplex) con una altura en cada esquina; dentro, plano: caras lisas como en un polígono
vec3 bari(vec2 q, out vec2 P0, out vec2 P1, out vec2 P2){ const float S = 5.6, F = .3660254, Gg = .2113249; vec2 p = q / S, i = floor(p + (p.x + p.y) * F), a = p - i + (i.x + i.y) * Gg, o = a.x > a.y ? vec2(1, 0) : vec2(0, 1);
  P0 = (i - (i.x + i.y) * Gg) * S; P1 = (i + o - (i.x + i.y + 1.) * Gg) * S; P2 = (i + 1. - (i.x + i.y + 2.) * Gg) * S; vec2 v0 = P1 - P0, v1 = P2 - P0, v2 = q - P0; float d00 = dot(v0, v0), d01 = dot(v0, v1), d11 = dot(v1, v1), d20 = dot(v2, v0), d21 = dot(v2, v1), de = d00 * d11 - d01 * d01, b = (d11 * d20 - d01 * d21) / de, c = (d00 * d21 - d01 * d20) / de; return vec3(1. - b - c, b, c); }
float alt(float f, vec2 q){ float x = q.x, z = q.y, r = resp * tt;
  if (f < .5) return 0.;
  if (f < 1.5) { float n = fbm(vec2(x * .07, z * .06) + vec2(0., r * .05)); return amp * lado(x) * (.2 + 1.15 * n) * (.65 + .35 * sin(x * .11 + z * .05 + r * .2)); }
  if (f < 2.5) { vec2 b = floor(q / 2.) * 2. + 1.; float v = lado(b.x) * (.15 + 1.2 * fbm(b * .03 + 3.)); return amp * 1.15 * floor(v * 6. + .5) / 6.; }
  if (f < 3.5) { vec2 a, b, c; vec3 w = bari(q, a, b, c); return w.x * hp(a) + w.y * hp(b) + w.z * hp(c); }
  if (f < 4.5) { float n = fbm(vec2(x * .05, z * .045) + vec2(r * .02, 0.)), cen = smoothstep(25., 80., z) * (1. - smoothstep(4., 34., abs(x))); return amp * (lado(x) * 1.25 * (.35 + n) + cen * 1.1 * fbm(q * .06 + 9.)); }
  if (f < 6.5) return 0.;
  return amp * .2 * (sin(x * .45 + r * 1.1) * .45 + sin(z * .38 - r * 1.6) * .55 + .7 * fbm(q * .16 + vec2(0., -r * .3)) - .35); }
`;
// ---------- el suelo ----------
const VS_T = H + CAM + ALT + `layout(location=0) in vec2 aL; uniform float lat, off, fA, fB, fm, zfin, ancho, techo, plano; out vec3 vW; out float vZ;
void main(){ float fl = floor(off / lat) * lat, fr = off - fl; vec3 P; if (plano < .5) { float zr = aL.y - fr; vec2 q = vec2(aL.x, aL.y + fl); float h = mix(alt(fA, q), alt(fB, q), fm) * (zfin > 100. ? smoothstep(zfin, zfin * .85, zr) : 1.); P = vec3(aL.x, h, zr); vW = vec3(P.x, h, q.y); }
  else { P = vec3(aL.x, aL.y, 0.); vW = P; }
  vZ = 0.; vec4 g = proyecta(P); vZ = g.w; gl_Position = g; }`;
// las paredes y el techo del pasillo y de la sala, y el plano lejano: cuatro esquinas por pieza, en coordenadas del mundo
const VS_P = H + CAM + `layout(location=0) in vec3 aP; uniform float off; out vec3 vW; out float vZ; void main(){ vW = vec3(aP.xy, aP.z + off); vec4 g = proyecta(aP); vZ = g.w; gl_Position = g; }`;
const FS_T = H + `in vec3 vW; in float vZ; uniform float plano, cel, tipo, trazo, neon, mezcla, luzL, baldosa, pulso, zP, deriva, forma, amp, nie, nieD, solRef, solR, asp, hexF, hexT, hexB, k, golpe, hor, brilloH, banda; uniform vec3 cA, cB, cRell, cNie, cSolB, cHex, Lsol, cHor; uniform vec2 res, sol; uniform vec4 mus; out vec4 o;
float ln(float v, float w){ float fw = max(fwidth(v), 1e-5), d = abs(fract(v - .5) - .5) / fw; return (1. - smoothstep(w - .6, w + .6, d)) * (1. - smoothstep(.10, .42, fw)); }
float glw(float v, float w){ float fw = max(fwidth(v), 1e-5), d = abs(fract(v - .5) - .5) / fw; return exp(-d / min(w, .09 / fw)) * (1. - smoothstep(.03, .16, fw)); } /* el halo se apaga antes que la línea: donde las casillas se juntan, sumaría un velo */
vec3 bari2(vec2 q){ const float S = 5.6, F = .3660254, Gg = .2113249; vec2 p = q / S, i = floor(p + (p.x + p.y) * F), a = p - i + (i.x + i.y) * Gg, o = a.x > a.y ? vec2(1, 0) : vec2(0, 1); vec2 P0 = (i - (i.x + i.y) * Gg) * S, P1 = (i + o - (i.x + i.y + 1.) * Gg) * S, P2 = (i + 1. - (i.x + i.y + 2.) * Gg) * S; vec2 v0 = P1 - P0, v1 = P2 - P0, v2 = q - P0; float d00 = dot(v0, v0), d01 = dot(v0, v1), d11 = dot(v1, v1), d20 = dot(v2, v0), d21 = dot(v2, v1), de = d00 * d11 - d01 * d01, b = (d11 * d20 - d01 * d21) / de, c = (d00 * d21 - d01 * d20) / de; return vec3(1. - b - c, b, c); }
void main(){ vec2 g = (plano > .5 && plano < 1.5 ? vec2(vW.z, vW.y) : vec2(vW.x + deriva, vW.z)) / cel; float w = trazo, ti = floor(tipo + .5); vec3 L = vec3(0.); vec3 cz = mix(cA, cB, mezcla);
  float lx = 0., lz = 0., gx = 0., gz = 0.;
  if (ti < .5) { lx = ln(g.x, w * .6); lz = ln(g.y, w * .6); L = cA * lx + cz * lz; }
  else if (ti < 1.5) { lx = ln(g.x, w); lz = ln(g.y, w); gx = glw(g.x, 3. + 7. * neon); gz = glw(g.y, 3. + 7. * neon); L = cA * (lx * 1.3 + gx * .35 * neon) + cz * (lz * 1.3 + gz * .35 * neon); }
  else if (ti < 2.5) { const float dd = .06; L = cA * (ln(g.x - dd, w * .7) + ln(g.y - dd, w * .7)) + cB * (ln(g.x + dd, w * .7) + ln(g.y + dd, w * .7)); L += (cA + cB) * .18 * neon * (glw(g.x, 6.) + glw(g.y, 6.)); }
  else if (ti < 3.5) { L = cA * (ln(g.x / 4., w * 1.5) + ln(g.y / 4., w * 1.5)) * 1.3 + cB * .65 * (ln(g.x, w * .5) + ln(g.y, w * .5)) + cA * .25 * neon * (glw(g.x / 4., 7.) + glw(g.y / 4., 7.)); }
  else if (ti < 4.5) { L = cA * (ln(g.x, w) * 1.3 + glw(g.x, 3. + 7. * neon) * .4 * neon); }
  else if (ti < 5.5) { L = cz * (ln(g.y, w) * 1.3 + glw(g.y, 3. + 7. * neon) * .4 * neon); }
  else if (ti < 6.5) { vec2 fw = max(fwidth(g), 1e-5), d = abs(fract(g - .5) - .5) / fw; float r = length(d); L = mix(cA, cB, mezcla) * (1. - smoothstep(w * 1.6 - .6, w * 1.6 + .6, r)) * 1.6 * (1. - smoothstep(.10, .42, max(fw.x, fw.y))); }
  else { float da = step(.45, fract(g.y * 2. - k * 2.)), db = step(.45, fract(g.x * 2.)); L = cA * ln(g.x, w) * da + cz * ln(g.y, w) * db; L += (cA + cz) * .2 * neon * (glw(g.x, 6.) * da + glw(g.y, 6.) * db); }
  // el suelo de panal: celdas de seis lados en vez de cuadros
  if (hexF > 4.5 && hexF < 5.5 && plano < 1.5) { vec3 hc = hexc(g / (.8 * hexT)); float fw = max(fwidth(hc.x), 1e-5); float vis = 1. - smoothstep(.02, .08, fw), e = (1. - smoothstep(w * .7 - .6, w * .7 + .6, hc.x / fw)) * vis; float on = step(.93 - .05 * hexB, h2(hc.yz + floor(k * 2. + h2(hc.yz) * 5.))); L = cHex * (e * 1.4 + exp(-hc.x / fw / min(3. + 6. * neon, .1 / fw)) * .3 * neon * vis) * hexB + cHex * on * .10 * hexB * vis; }
  // la cordillera: aristas de los polígonos donde hay montaña
  float mt = smoothstep(.04, .5, vW.y / max(amp, .01)); if (forma > 2.5 && forma < 3.5 && plano < .5 && mt > 0.) { vec3 b = bari2(vec2(vW.x, vW.z)); float e = min(b.x, min(b.y, b.z)), fw = max(fwidth(e), 1e-5); float a = (1. - smoothstep(w * .8 - .6, w * .8 + .6, e / fw)) * (1. - smoothstep(.06, .22, fw)); mt *= 1. - smoothstep(.10, .35, fw); L = mix(L, cA * (a * 1.3 + exp(-e / fw / (3. + 6. * neon)) * .35 * neon), mt); }
  // relleno: casi negro, con la luz que viene del sol
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); if (n.y < 0. && plano < .5) n = -n;
  if (plano < .5 && forma > .5 && !(forma > 2.5 && forma < 3.5)) { float st = smoothstep(.45, .85, 1. - abs(n.y)); L += cz * ln(vW.y / cel * 1.5, w * .8) * st; } float dl = max(dot(n, Lsol), 0.); vec3 c = cRell * (.55 + 1.6 * dl * smoothstep(.0, .4, 1. - n.y));
  // baldosas que se encienden y la ola del golpe, que viene del horizonte
  vec2 id = floor(g); float on = step(1. - .07 * baldosa, h2(id + floor(k * 4. + h2(id) * 7.) * .137)); c += mix(cA, cB, h2(id + 3.)) * on * .16 * baldosa * (1. - smoothstep(.15, .5, max(fwidth(g.x), fwidth(g.y))));
  float ola = exp(-pow((vZ - zP) / (1.5 + vZ * .08), 2.)) * pulso * (.4 + golpe); L *= luzL * (1. + 2.2 * ola + .35 * mus.x);
  c += L;
  // reflejo del sol en el suelo
  if (plano < .5 || plano > 2.5) { vec2 s = (gl_FragCoord.xy / res - .5) * vec2(asp, 1.); float dx = abs(s.x - sol.x); c += cSolB * solRef * exp(-dx / max(solR * .55, .01)) * exp(-max(sol.y - s.y, 0.) * 2.2) * .35 * (1. + 1.5 * max(L.r, max(L.g, L.b))); }
  float fz = 1. - exp(-pow(vZ / max(nieD, 1.), 1.5)); c = mix(c, cNie, clamp(fz * nie, 0., 1.));
  float sy = gl_FragCoord.y / res.y - .5; if (plano < .5 || plano > 2.5) c += cHor * brilloH * exp(-max(hor - sy, 0.) / max(banda * 1.1, .004)) * .7 * fz; o = vec4(c, 1.); }`;
// ---------- el cielo ----------
const FS_S = H + CAM + `uniform vec2 res, sol; uniform float h, t, k, curva, brilloH, banda, estrellas, rayas, nubes, nie, solT, solR, solHalo, franjas, hexF, hexT, hexN, hexV, hexB, off; uniform vec3 cCA, cCB, cHor, cNie, cSA, cSB, cA, cB, cHex; uniform vec4 mus; out vec4 o;
void main(){ vec2 u = gl_FragCoord.xy / res; float x = (u.x - .5) * asp, y = u.y - .5, yy = y - h, a = clamp(yy / max(.5 - h, .05), 0., 1.); vec3 c = pow(mix(sqrt(cCB), sqrt(cCA), pow(a, curva)), vec3(2.)); /* el degradado, a la vista (no en luz lineal) */
  float e = exp(-max(yy, 0.) / max(banda, .005)); c += cHor * brilloH * (e * .9 + .12 * exp(-max(yy, 0.) / (banda * 2.5 + .015))) * (.85 + .3 * mus.x); c = mix(c, cNie, clamp(nie * exp(-max(yy, 0.) / (banda * 1.8 + .01)) * .75, 0., 1.));
  if (nubes > 0.) { float n = fbm(vec2(x * 1.2 + t * .008, yy * 3.2 - t * .004)), m = smoothstep(.45, .85, n) * smoothstep(.0, .12, yy) * (1. - smoothstep(.25, .5, yy)); c += mix(cHor, cCA * 3., .4) * m * nubes * .35; }
  if (estrellas > 0.) { vec2 q = gl_FragCoord.xy / (3.5 * max(res.y / 720., .5)); vec2 id = floor(q); float r = h2(id), s = step(1. - .012 * estrellas, r), tw = .55 + .45 * sin(t * (1. + 3. * h2(id + 7.)) + r * 40.); float d = length(fract(q) - .5); c += mix(vec3(1.), cSA, .25) * s * tw * smoothstep(.5, .0, d) * smoothstep(.02, .18, yy) * (1. + 1.2 * mus.z); }
  if (rayas > 0.) { float fw = fwidth(yy * 60.), l = (1. - smoothstep(.0, 1.6, abs(fract(yy * 60. - t * .02) - .5) / max(fw, 1e-4))) * smoothstep(.0, .05, yy); c += mix(cHor, cCA * 2., .4) * l * rayas * .10; }
  // el sol
  float sF = floor(solT + .5); vec2 d = vec2(x, y) - sol; float aa = 1.5 / res.y / max(solR, .01); bool hx = hexF > 2.5 && hexF < 3.5; float r = hx ? hexd(rot(d, k * .02 * hexV) / solR) * 1.1547 : length(d) / solR; vec3 gr = mix(cSB, cSA, smoothstep(-1., 1., d.y / solR));
  if (sF > .5) { float disco = smoothstep(1. + aa, 1. - aa, r), halo = exp(-max(r - 1., 0.) * 3.2) * solHalo * .35 + exp(-max(r - 1., 0.) * 14.) * solHalo * .25;
    if (sF < 1.5) { float yn = d.y / solR, gw = clamp((.25 - yn) / 1.25, 0., 1.) * .62, f = fract(yn * franjas * .5 + t * .04 * (1. + mus.y)); float fwg = fwidth(yn * franjas * .5) * 1.5; disco *= smoothstep(gw - fwg, gw + fwg, f) * step(-1., yn) + step(.25, yn) * (1. - step(.25, yn)); disco = max(disco, smoothstep(1. + aa, 1. - aa, r) * step(.25, yn)); c = mix(c, gr * 1.6, disco) + gr * halo; }
    else if (sF < 2.5) { c = mix(c, gr * 1.5, disco) + gr * halo; }
    else if (sF < 3.5) { float px = solR * .085; vec2 q = (floor(d / px) + .5) * px, f = abs(fract(d / px) - .5); float ins = step(length(q) / solR, 1.) * (1. - smoothstep(.34, .42, max(f.x, f.y))); c = mix(c, mix(cSB, cSA, smoothstep(-1., 1., q.y / solR)) * 1.6, ins) + gr * halo * .8; }
    else if (sF < 4.5) { c = mix(c, cCB * .03, disco); c += cSA * (exp(-abs(r - 1.) / .012) * 1.6 + exp(-max(r - 1., 0.) / .18) * .55 * solHalo) + cSB * exp(-max(r - 1., 0.) / .6) * .5 * solHalo; float an = atan(d.y, d.x); c += cSA * .25 * pow(n2(vec2(an * 9., t * .25)), 5.) * exp(-max(r - 1., 0.) * 2.5) * step(1., r) * solHalo; }
    else if (sF < 5.5) { c += gr * (exp(-pow((r - 1.) / .022, 2.)) * 1.8 + exp(-abs(r - 1.) / .12) * .35 * solHalo); }
    else if (sF < 6.5) { vec2 p = d / solR; float z = sqrt(max(1. - dot(p, p), 0.)), li = smoothstep(-.2, .7, dot(normalize(vec3(p, z)), normalize(vec3(-.55, .35, .75)))), tx = .78 + .22 * fbm(p * 4. + 3.) - .18 * smoothstep(.55, .8, fbm(p * 7. + 11.)); c = mix(c, cSA * tx * (.12 + .88 * li), disco) + cSB * halo * .8; }
    else { float sl = floor(d.y / solR * 7.), dx = (h1(sl + floor(k * 2.) * 13.) - .5) * .35 * solR * (.4 + mus.w); vec2 d2 = vec2(d.x + dx, d.y); float r2 = length(d2) / solR, di = smoothstep(1. + aa, 1. - aa, r2) * step(.18, fract(d.y / solR * 3.5)); c = mix(c, mix(cSB, cSA, smoothstep(-1., 1., d.y / solR)) * 1.6, di) + gr * halo; c.r += di * .25 * step(.5, h1(sl + 3.)); } }
  // el sol hexagonal: aros de seis lados alrededor, que giran despacio uno contra otro
  if (hx) for (int i = 1; i <= 4; i++) { float fi = float(i), q = hexd(rot(d, k * .03 * hexV * (mod(fi, 2.) * 2. - 1.)) / solR) * 1.1547, ra = 1. + fi * .38 * hexT; c += cHex * hexB * exp(-abs(q - ra) * res.y * solR / 2.2) * (1. - fi * .2) * (.7 + .5 * mus.y); }
  // panal en el cielo: un techo de hexágonos que se pierde hacia el horizonte
  if (hexF > 1.5 && hexF < 2.5 && yy > 0.) { vec3 dr = rayo(vec2(x, y)); if (dr.y > .002) { float ta = 14. / dr.y; vec2 p = cam.xz + dr.xz * ta + vec2(0., off * .6); vec3 hc = hexc(p / (4.5 * hexT)); float fw = max(fwidth(hc.x), 1e-5), vis = 1. - smoothstep(.03, .11, fw), li = (1. - smoothstep(.6, 1.8, hc.x / fw)) * vis, on = step(.96 - .05 * hexN, h2(hc.yz + floor(k * 2. + h2(hc.yz) * 3.))) * smoothstep(.0, .25, hc.x), fd = exp(-ta * .03); c = mix(c, cCA * .35, .55 * fd * smoothstep(.0, .1, yy)); c += cHex * hexB * (li * .9 + on * (.25 + .6 * mus.x) * vis) * fd * smoothstep(.0, .06, yy); } }
  // enjambre: hexágonos pequeños que flotan, a dos distancias
  if (hexF > 3.5 && hexF < 4.5 && yy > 0.) for (int l = 0; l < 2; l++) { float fl = float(l), sc = (7. + fl * 6.) / hexT; vec2 q = vec2(x, yy) * sc + vec2(t * .015 * hexV * (1. + fl), -t * .004 * hexV); vec2 id = floor(q), f = fract(q) - .5; float r = h2(id + fl * 31.); if (r < .22 * hexN) { vec2 jt = (vec2(h2(id + 5.), h2(id + 9.)) - .5) * .35; float s = .12 + .22 * h2(id + 2.), hd = abs(hexd(rot(f - jt, t * .1 * hexV * (r - .1)) ) - s), fw = fwidth(q.x); float tw = .5 + .5 * sin(t * (.7 + r * 3.) + r * 50.); c += cHex * hexB * (1. - smoothstep(fw * .8, fw * 2.2, hd)) * tw * (.55 - fl * .2) * smoothstep(.0, .1, yy) * (1. + mus.z); } }
  // muralla de panal: una pared enorme y lejana que asoma por el horizonte, con celdas que se encienden con la música
  if (hexF > 5.5 && yy > 0.) { vec3 dr = rayo(vec2(x, y)); float ta = (160. - cam.z) / max(dr.z, .01); vec3 p = cam + dr * ta; if (p.y > 0.) { vec3 hc = hexc(vec2(p.x, p.y) / (9. * hexT)); float fw = max(fwidth(hc.x), 1e-5), vis = 1. - smoothstep(.06, .2, fw), li = (1. - smoothstep(.6, 1.8, hc.x / fw)) * vis; float alto = 34. * hexT * (.55 + .45 * hexN), sube = 1. - smoothstep(alto * .35, alto, p.y + 6. * n2(vec2(hc.y * .3, 1.))), ola = exp(-pow((p.y - mod(k * 8. * hexV, alto * 1.3)) / (alto * .08), 2.)); float on = step(.9 - .08 * hexN, h2(hc.yz + floor(k * 2. + h2(hc.yz) * 4.))) * smoothstep(.0, .3, hc.x); c = mix(c, cCB * .12, sube * (.45 + .45 * li)); /* las celdas dejan ver lo de detrás, apagado; las aristas tapan */ c += cHex * hexB * (li * (.35 + 1.4 * ola) + on * (.15 + .6 * mus.x) * vis) * sube; } }
  o = vec4(c, 1.); }`;
// ---------- el acabado: resplandor y filtros ----------
const FS_F = H + `uniform sampler2D T; uniform vec2 res; uniform float bri, halo, grano, t, vin, filtro, ff, golpe; uniform vec3 cA; out vec4 o;
vec3 su(vec2 u, float l){ vec2 e = .75 * exp2(l) / res; return .25 * (textureLod(T, u + e * vec2(.5, 1.), l).rgb + textureLod(T, u + e * vec2(-1., .5), l).rgb + textureLod(T, u + e * vec2(-.5, -1.), l).rgb + textureLod(T, u + e * vec2(1., -.5), l).rgb); }
vec3 mira(vec2 u){ float q = log2(min(res.x, res.y) / 420.); vec3 c = textureLod(T, u, 0.).rgb, b = su(u, max(2.2 + q, .5)) * .42 + su(u, max(3.6 + q, 1.)) * .32 + su(u, max(5. + q, 1.5)) * .18 + su(u, max(6.4 + q, 2.)) * .08; return c + b * halo; }
void main(){ vec2 u = gl_FragCoord.xy / res, fc = gl_FragCoord.xy; float F = floor(filtro + .5), fuera = 0.; vec3 c;
  if (F > .5 && F < 1.5) { vec2 p = u * 2. - 1.; p *= 1. + dot(p, p) * .07 * ff; u = p * .5 + .5; fuera = step(1., max(abs(p.x), abs(p.y))); }
  if (F > 1.5 && F < 2.5) { float li = floor(u.y * res.y / 2.), tr = smoothstep(.0, .035, abs(fract(u.y * .7 - t * .09) - .5)); u.x += ((h1(li + floor(t * 30.)) - .5) * .0016 + (1. - tr) * .012 * (h1(floor(t * 12.)) - .3)) * ff; }
  if (F > 3.5 && F < 4.5) { float s = max(3., res.y / 150.) * (.6 + .4 * ff); fc = (floor(gl_FragCoord.xy / s) + .5) * s; u = fc / res; }
  if (F > 4.5 && F < 5.5) { u += (vec2(h1(floor(t * 24.)), h1(floor(t * 24.) + 7.)) - .5) * .0012 * ff; }
  if (F > 5.5) { vec2 bl = floor(u * vec2(6., 28.)); if (h2(bl + floor(t * 7.)) > 1. - .10 * ff * (.35 + golpe)) u.x += (h2(bl + 3.) - .5) * .12 * ff; }
  if (F > 1.5 && F < 2.5) { float s = .0028 * ff; c = vec3(mira(u + vec2(s, 0.)).r, mira(u).g, mira(u - vec2(s, 0.)).b); vec3 cr = su(u, 3.); float Y = dot(c, vec3(.3, .59, .11)); c = mix(c, vec3(Y) + (cr - dot(cr, vec3(.3, .59, .11))) * 1.2, .55 * ff); }
  else c = mira(u);
  c *= bri; c *= 1. - vin * smoothstep(.35, 1.05, length((u - .5) * vec2(1.25, 1.)));
  float m = max(c.r, max(c.g, c.b)); if (m > .55) { float kk = .55 + .45 * (1. - exp(-(m - .55) / .45)); c = mix(c * kk / m, vec3(kk), .45 * smoothstep(1.1, 4.5, m)); } c = max(c, 0.); c = c * c / (c + .0045); c = pow(c, vec3(1. / 2.2));
  if (F > .5 && F < 1.5) { float sl = .5 + .5 * cos(gl_FragCoord.y * 3.14159 * 2. / max(2.5, res.y / 300.)); c *= mix(1., .62 + .38 * sl, ff); float mx = mod(gl_FragCoord.x, 3.); vec3 mk = vec3(step(mx, 1.), step(1., mx) * step(mx, 2.), step(2., mx)); c *= mix(vec3(1.), .55 + mk * 1.1, .38 * ff); c *= 1. - .35 * ff * smoothstep(.55, 1.2, length((u - .5) * 2.)); c *= 1. + .025 * ff * sin(t * 57.); c *= 1. - fuera; }
  if (F > 1.5 && F < 2.5) { c += (h2(gl_FragCoord.xy + fract(t) * 77.) - .5) * .06 * ff; c *= .96 + .04 * sin(gl_FragCoord.y * 1.4 + t * 30.); }
  if (F > 2.5 && F < 3.5) { float Y = dot(c, vec3(.3, .59, .11)); vec3 tn = normalize(cA + .02) * 1.25; c = mix(c, tn * Y * 1.15, ff * .9); c *= mix(1., .8 + .2 * (.5 + .5 * cos(gl_FragCoord.y * 3.14159)), ff); }
  if (F > 3.5 && F < 4.5) { float s = max(3., res.y / 150.) * (.6 + .4 * ff); float d = length(fract(gl_FragCoord.xy / s) - .5); c *= mix(1., smoothstep(.5, .28, d) * 1.55, ff); }
  if (F > 4.5 && F < 5.5) { float bar = (1. - 1. / 2.39 * res.x / res.y) * .5; if (res.x > res.y && (u.y < bar || u.y > 1. - bar)) c *= 1. - ff; c *= 1. + (h1(floor(t * 24.)) - .5) * .05 * ff; c = mix(c, c * vec3(1.04, 1., .93), .5 * ff); c += (h2(gl_FragCoord.xy + fract(t) * 91.) - .5) * .05 * ff; }
  if (F > 5.5) { vec2 bl = floor(u * vec2(6., 28.)); if (h2(bl + floor(t * 7.) + 1.) > 1. - .06 * ff * (.35 + golpe)) c = c.gbr; }
  float r = h2(gl_FragCoord.xy + fract(t) * 91.), r2 = h2(gl_FragCoord.yx + fract(t) * 47.); c += (r + r2 - 1.) * (grano * .026 + 1.1 / 255.); o = vec4(c, 1.); }`;

// las formas: 0 Llano · 1 Ondas · 2 Bloques · 3 Cordillera · 4 Colinas · 5 Pasillo · 6 Sala · 7 Mar. El viaje pasa de una a otra
const VIAJE = [0, 1, 3, 4, 2, 7, 5, 6];
const malla = (gl, x0, x1, z0, z1, n, m) => { const V = new Float32Array(n * m * 2), I = new Uint16Array((n - 1) * (m - 1) * 6); let k = 0; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { V[k++] = x0 + (x1 - x0) * i / (n - 1); V[k++] = z0 + (z1 - z0) * j / (m - 1); } k = 0; for (let j = 0; j < m - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; I.set([a, c, b, b, c, d], k); k += 6; }
  const va = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.bindVertexArray(null); return { va, vb, ib, n: I.length, lat: (z1 - z0) / (m - 1), z1 }; };

export class Retro {
  constructor(gl) { this.gl = gl; const c = (v, f) => compile(gl, v, f); this.p = { s: c(FULLSCREEN_VS, FS_S), t: c(VS_T, FS_T), w: c(VS_P, FS_T), f: c(FULLSCREEN_VS, FS_F) }; this.L = {};
    this.cerca = malla(gl, -40, 40, .25, 40.25, 161, 81); this.lejos = malla(gl, -200, 200, 38, 238, 161, 81);
    this.pv = gl.createVertexArray(); this.pb = gl.createBuffer(); gl.bindVertexArray(this.pv); gl.bindBuffer(gl.ARRAY_BUFFER, this.pb); gl.bufferData(gl.ARRAY_BUFFER, 4 * 3 * 6 * 4, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); this.vacio = gl.createVertexArray(); this.sol = null; }
  // la paleta puesta y los colores elegidos uno a uno
  colores(P) { const pal = Object.values(RC_PALS)[Math.round(P.cbRPal ?? 0)] || RC_PALS['Neón doble'], o = {}; RC_K.forEach((k, i) => { o[k] = lin(P['cbc' + k] || pal[i]); }); return o; }
  // dónde está el sol en la pantalla (0-1, de abajo arriba) y su radio en altos de pantalla: para cogerlo con el dedo
  solEn(x, y) { const s = this.sol; return !!s && s.tipo > 0 && Math.hypot((x - s.x) * s.asp, y - s.y) < Math.max(s.r * 1.25, .05); }
  draw(P, W, Hh, T, k, m, ts, cab) { const gl = this.gl, asp = W / Hh, C = this.colores(P), h = lim(P.cbHor ?? -.04, -.45, .45);
    // ---- la cámara
    const camH = Math.max(.15, P.cbAltura ?? 2), pit = (P.cbIncl ?? 6) * G, foc = 1.15 * (P.cbFoco ?? 1), bal = P.cbBalanceo ?? .3, roll = bal * .025 * Math.sin(k * .21), camX = bal * .6 * Math.sin(k * .13), shift = h - Math.tan(pit) * foc;
    // ---- el avance de la rejilla (casillas por pulso) y el viaje entre formas
    const cel = Math.max(.1, P.cbCelda ?? 1), off = k * 4 * (P.cbAvance ?? .5) * cel, der = k * 4 * (P.cbDeriva ?? 0) * cel; let fA = Math.round(P.cbForma ?? 0), fB = fA, fm = 0; const via = P.cbViaje ?? 0;
    if (via > 0) { const tr = Math.min(via * .9, Math.max(.25, P.cbMorph ?? 4)), q = k / via, i = Math.floor(q), f = (q - i) * via; const s = VIAJE.indexOf(fA), A = VIAJE[(s + i) % 8], B = VIAJE[(s + i + 1) % 8]; fA = A; fB = B; fm = lim((f - (via - tr)) / tr); fm = fm * fm * (3 - 2 * fm); }
    const pared = f => f === 5 || f === 6 ? 1 : 0, techoF = f => f === 6 ? 1 : 0, wp = pared(fA) * (1 - fm) + pared(fB) * fm, tp = techoF(fA) * (1 - fm) + techoF(fB) * fm;
    // ---- el sol
    const solT = Math.round(P.cbSol ?? 1), solR = (P.cbSolT ?? .16) * (1 + .04 * m[0] * (P.cbGrave ?? .8)), sx = (P.cbSolX ?? 0) * asp * .5, sy = h + (P.cbSolY ?? .08); this.sol = { x: .5 + sx / asp, y: .5 + sy, r: solR, asp, tipo: solT };
    const Ls = (() => { const q = [sx / foc, (sy - shift) / foc], c = Math.cos(pit), s = Math.sin(pit), v = [q[0], q[1] * c - s, q[1] * s + c], n = Math.hypot(...v); return [v[0] / n, Math.max(.15, v[1] / n), v[2] / n]; })();
    const hexF = Math.round(P.cbHex ?? 0), golpe = m[3], zP = (1 - ((k * 4) % 1)) * 38, nie = P.cbNiebla ?? .7, nieD = P.cbNieblaD ?? 60;
    // ---- los destinos: la escena en RGBA16F con su profundidad
    const S = tex(gl, this.L, 'S', W, Hh, 'RGBA16F', true, false, true); if (!this.z || this.z.w !== W || this.z.h !== Hh) { if (this.z) { gl.deleteRenderbuffer(this.z.r); gl.deleteFramebuffer(this.z.fb); } const r = gl.createRenderbuffer(), fb = gl.createFramebuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, Hh); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); this.z = { r, fb, w: W, h: Hh }; }
    if (this.z.S !== S.t) { this.z.S = S.t; gl.bindFramebuffer(gl.FRAMEBUFFER, this.z.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, S.t, 0); }
    const u = (p, o) => { gl.useProgram(p.p); let q = 0; for (const kk in o) { const l = p.u[kk], v = o[kk]; if (l == null) continue; if (v.t) { gl.activeTexture(gl.TEXTURE0 + q); gl.bindTexture(gl.TEXTURE_2D, v.t); gl.uniform1i(l, q++); } else if (typeof v === 'number') gl.uniform1f(l, v); else gl['uniform' + v.length + 'fv'](l, v); } };
    const camU = { cam: [camX, camH, 0], pit, foc, shift, asp, roll };
    gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.colorMask(true, true, true, true); gl.bindFramebuffer(gl.FRAMEBUFFER, this.z.fb); gl.viewport(0, 0, W, Hh); gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(this.vacio); u(this.p.s, { ...camU, res: [W, Hh], sol: [sx, sy], h, t: ts, k, curva: P.cbCurva ?? 1, brilloH: P.cbBrilloH ?? 1, banda: P.cbBanda ?? .08, estrellas: P.cbEstrellas ?? .6, rayas: P.cbRayas ?? 0, nubes: P.cbNubes ?? 0, nie, solT, solR, solHalo: P.cbSolHalo ?? 1, franjas: P.cbFranjas ?? 8, hexF, hexT: P.cbHexT ?? 1, hexN: P.cbHexN ?? 1, hexV: P.cbHexV ?? 1, hexB: P.cbHexB ?? 1, off, cCA: C.CieA, cCB: C.CieB, cHor: C.Hor, cNie: C.Nie, cSA: C.SolA, cSB: C.SolB, cA: C.RejA, cB: C.RejB, cHex: C.Hex, mus: m }); gl.drawArrays(gl.TRIANGLES, 0, 3);
    // los hexágonos de Basalto, en el cielo, con sus voces de siempre
    if (hexF === 1 && cab) cab.basaltoEn(P, this.z.fb, W, Hh, h, C.Hex, C.RejB);
    // ---- el suelo, con profundidad
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    const fsU = { res: [W, Hh], sol: [sx, sy], hor: h, brilloH: P.cbBrilloH ?? 1, banda: P.cbBanda ?? .08, cHor: C.Hor, cel, tipo: P.cbTipo ?? 1, trazo: P.cbTrazo ?? 1, neon: P.cbNeon ?? 1, mezcla: P.cbMezcla ?? .5, luzL: (P.cbLuzL ?? 1) * (1 + .5 * m[1] * (P.cbMedio ?? .8)), baldosa: P.cbBaldosa ?? 0, pulso: P.cbPulso ?? .6, zP, golpe, deriva: der, amp: P.cbMonte ?? 4, nie, nieD, solRef: solT ? P.cbSolRef ?? .5 : 0, solR, hexF, hexT: P.cbHexT ?? 1, hexB: P.cbHexB ?? 1, k, cA: C.RejA, cB: C.RejB, cRell: C.Rell, cNie: C.Nie, cSolB: C.SolB, cHex: C.Hex, Lsol: Ls, mus: m };
    const altU = { amp: P.cbMonte ?? 4, calle: P.cbCalle ?? 4, tt: ts, resp: P.cbRespira ?? .3 };
    // el plano lejano, para que el suelo llegue hasta el horizonte
    const pl = (q, plano) => { gl.bindVertexArray(this.pv); gl.bindBuffer(gl.ARRAY_BUFFER, this.pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(q)); u(this.p.w, { ...camU, ...fsU, off, plano, forma: 0 }); gl.drawArrays(gl.TRIANGLES, 0, q.length / 3); };
    const F = 5500, quad = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d];
    pl(quad([-F, 0, 230], [F, 0, 230], [F, 0, F], [-F, 0, F]), 3);
    for (const [M, gr] of [[this.lejos, 1], [this.cerca, 0]]) { gl.bindVertexArray(M.va); u(this.p.t, { ...camU, ...altU, ...fsU, lat: M.lat, off, fA, fB, fm, zfin: M.z1, plano: 0, gruesa: gr, forma: fm < .5 ? fA : fB }); gl.drawElements(gl.TRIANGLES, M.n, gl.UNSIGNED_SHORT, 0); }
    // paredes y techo: suben del suelo y bajan al irse
    if (wp > .01) { const A = Math.max(1, P.cbAncho ?? 8), Tt = Math.max(1, P.cbTecho ?? 7) * Math.max(wp, tp), Z = 400, hp = Tt * wp, q = [...quad([-A, 0, .1], [-A, 0, Z], [-A, hp, Z], [-A, hp, .1]), ...quad([A, 0, .1], [A, hp, .1], [A, hp, Z], [A, 0, Z])]; pl(q, 1); if (tp > .01) pl(quad([-A, Tt, .1], [A, Tt, .1], [A, Tt, Z], [-A, Tt, Z]), 2); }
    gl.disable(gl.DEPTH_TEST);
    // ---- el acabado
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.t); gl.generateMipmap(gl.TEXTURE_2D); gl.bindVertexArray(this.vacio); gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb); gl.viewport(0, 0, W, Hh);
    u(this.p.f, { T: S, res: [W, Hh], bri: (P.cbBri ?? 1) * 1.1, halo: (P.cbHalo ?? 1) * .27, grano: P.cbGrano ?? .5, t: ts, vin: .22, filtro: P.cbFiltro ?? 0, ff: P.cbFiltroF ?? 1, golpe, cA: C.RejA }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); }
  dispose() { const gl = this.gl; for (const kk in this.L) { gl.deleteTexture(this.L[kk].t); gl.deleteFramebuffer(this.L[kk].fb); } if (this.z) { gl.deleteRenderbuffer(this.z.r); gl.deleteFramebuffer(this.z.fb); } for (const M of [this.cerca, this.lejos]) { gl.deleteBuffer(M.vb); gl.deleteBuffer(M.ib); gl.deleteVertexArray(M.va); } gl.deleteBuffer(this.pb); gl.deleteVertexArray(this.pv); gl.deleteVertexArray(this.vacio); for (const kk in this.p) gl.deleteProgram(this.p[kk].p); }
}
