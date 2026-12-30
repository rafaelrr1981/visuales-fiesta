// ÍDOLO: un objeto escaneado que pasa de piedra a una piel de cristal irisado cubierta de grecas de luz, rodado en ocho planos con cortes (notas/idolo.md).
//  · La figura es la del usuario (idolo-malla.js la prepara: de pie, base en y = 0, alto 1, centrada). Nada de imágenes: las grecas son fórmulas sobre la superficie.
//  · Grecas a tres tamaños, simétricas a izquierda y derecha: calles anchas, signos y un laberinto finísimo. Cada una escucha una banda.
//  · La piel: paleta cíclica que corre con el ángulo de la vista (película fina), filo encendido, ventanas de luz blancas y desenfoque de lente.
//  · Cámara: PLANOS (idolo-planos.js), medidos de un vídeo de referencia y llevados a las proporciones de cada figura.
// Pasadas: sombra (una vez) → figura (RGBA16F, alfa = distancia) → lente → FIN (halo, tono, grano).
import { hija } from './mandos.js';
import { compile, FULLSCREEN_VS } from './depth.js';
import { tex, cierra } from './nuevos.js';
import { Compas, lim, mez, suave, hex } from './trazo.js';
import { PLANOS, DUR, camara, adapta } from './idolo-planos.js';
import { abre } from './idolo-malla.js';
import { Baul, Cine, ejemplo } from './idolo-cine.js';
import { CARAS_N } from './presets.js';
// los avatares (avatar.js, que solo se carga al poner uno): la cabeza de Google lisa, con tu cara de verdad, o uno de los diez personajes
export const AVATARES = [{ id: 'ava', n: 'Avatar 3D', cara: 0, piel: false }, { id: 'avaTu', n: 'Con tu cara', cara: 0, piel: true }, ...CARAS_N.slice(1).map((n, i) => ({ id: 'ava' + (i + 1), n, cara: i + 1, piel: false }))].map(a => ({ ...a, tipo: 'ava' }));
export const IO_PALS = { Xochipilli: ['#10a090', '#38b068', '#a4b828', '#c0286c', '#8a22b4', '#3a2cb8', '#1c86b8'], Obsidiana: ['#0c1c22', '#1f5a66', '#63c0c4', '#d8f4ee', '#7a8fd0', '#2b2f6a', '#10141f'], Cempasúchil: ['#7a1400', '#d83a00', '#ff8a00', '#ffd23a', '#e0127a', '#7a0f5c', '#2c0a3a'], Jade: ['#023b2c', '#0a7a4e', '#3fc27a', '#c8f59a', '#0fa39a', '#07566a', '#032a33'], Códice: ['#0a4a7a', '#0fa0a0', '#f0b52a', '#e0401c', '#a31422', '#5a1a5c', '#152a5c'], Eléctrico: ['#0014ff', '#00a2ff', '#00ffd5', '#b6ff00', '#ff00c8', '#8a00ff', '#2a00a8'], Plata: ['#1a1e24', '#4a5560', '#9aa8b4', '#eef4f8', '#7f8a99', '#3a4250', '#14181f'] };
export const IO_MUES = Object.values(IO_PALS);
const lin = h => hex(h).map(v => v ** 2.2);
const VS = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aS; layout(location=3) in vec4 aC;
uniform mat4 VP; uniform float esp; out vec3 p, n, s; out vec4 c; out float cav;
#ifdef VIVO
out vec3 pV, sV, rr, hN; out vec4 vE;
//@VIVO@
#endif
void main(){ p = aP; n = aN.xyz; s = aS.xyz; cav = aN.w; c = vec4(aC.rgb, aS.w * .5 + .5); vec3 X = aP;
#ifdef VIVO
  mat3 G = giro(); X = vive(); hN = normalize(mix(octo(M0), octo(M1), kv)); n = G * hN; sV = G * aS.xyz; pV = X; rr = aR.xyz * .45; vE = aE;
#endif
  gl_Position = VP * vec4(X.x, X.y * esp, X.z, 1.); }`;
const VS_S = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; uniform mat4 VP;
#ifdef VIVO
//@VIVO@
#endif
void main(){ vec3 X = aP;
#ifdef VIVO
  X = vive();
#endif
  gl_Position = VP * vec4(X, 1.); }`;
const FS_S = `#version 300 es
precision mediump float; void main(){}`;
// signos de 8 × 8, dibujados aquí mismo: greca escalonada, cruz de puntos, puerta, ojo, rayo y flor
const SIG = ['X.......XX......XXX.XXX.XXXX..X.XXXXX.X.XXXX..X.XXX.XXX.XX......', '..XX.........XX.X..XX..XX......XX......XX..XX..X.XX.........XX..', 'XXXXXXXXX......XX.XXXX.XX.X..X.XX.X..X.XX.X..X.X..X..X..XXX..XXX', '...XX.....XXXX...XX..XX.XX.XX.XXXX.XX.XX.XX..XX...XXXX.....XX...', '.....XX....XXX...XXX....XXXXXXX.....XXX....XXX...XXX....XX......', '...XX...X..XX..X..X..X..XX.XX.XXXX.XX.XX..X..X..X..XX..X...XX...'];
const bits = SIG.map(s => { let a = 0, b = 0; for (let i = 0; i < 64; i++) if (s[i] === 'X') i < 32 ? a |= 1 << i : b |= 1 << (i - 32); return `uvec2(${a >>> 0}u,${b >>> 0}u)`; });
const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow; out vec4 o; in vec3 p, n, s; in vec4 c; in float cav;
uniform vec2 girL; uniform vec3 ojo, dl, der, arr, pal[7]; uniform mat4 VL; uniform sampler2DShadow sombra; uniform float t, est, px, sem, esp, crece, grande, signo, fino, ancho, detE, fase, brillo, filo, vent, piedra, corre, relieve, sim; uniform vec4 B; uniform vec4 onda; uniform float ver;
const uvec2 SG[6] = uvec2[6](${bits.join(',')});
uint pcg(uint v){ uint s = v * 747796405u + 2891336453u, w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float az(ivec2 q, int k){ return float(pcg(uint(q.x) + pcg(uint(q.y) + pcg(uint(k))))) / 4294967295.; }
float h3(vec3 q){ q = fract(q * .1031); q += dot(q, q.zyx + 31.32); return fract((q.x + q.y) * q.z); }
float n3(vec3 q){ vec3 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 iris(float x){ x = fract(x) * 7.; int i = int(x); float f = x - float(i); f = f * f * (3. - 2. * f); return mix(pal[i % 7], pal[(i + 1) % 7], f); }
// muros de un laberinto: cada esquina de la retícula levanta uno, a la derecha, arriba, a la izquierda o abajo. Devuelve la distancia al más cercano, en casillas.
// roto: parte de los muros que faltan. k: cuánto se redondean los rincones
float muros(vec2 q, int k, float roto, float red, out float id){ ivec2 i = ivec2(floor(q)); vec2 f = q - vec2(i); float a = az(i, k), b = az(i + ivec2(1, 0), k), e = az(i + ivec2(0, 1), k), g = az(i + ivec2(1, 1), k); int A = int(a * 4.), Bb = int(b * 4.), E = int(e * 4.), G = int(g * 4.);
  bool aba = A == 0 || Bb == 2, arrb = E == 0 || G == 2, izq = A == 1 || E == 3, dch = Bb == 1 || G == 3; if (roto > 0.) { aba = aba && fract(a * 57.) + fract(b * 31.) > roto * 2.; arrb = arrb && fract(e * 57.) + fract(g * 31.) > roto * 2.; izq = izq && fract(a * 23.) + fract(e * 71.) > roto * 2.; dch = dch && fract(b * 23.) + fract(g * 71.) > roto * 2.; }
  vec4 d = vec4(aba ? f.y : 1., arrb ? 1. - f.y : 1., izq ? f.x : 1., dch ? 1. - f.x : 1.); id = d.x < min(d.y, min(d.z, d.w)) ? a : d.y < min(d.z, d.w) ? e : d.z < d.w ? a + .37 : b + .37; float m = min(min(d.x, d.y), min(d.z, d.w)); if (red <= 0.) return m; vec4 x = exp(-d / red); return max(0., -red * log(x.x + x.y + x.z + x.w)); }
float bit(ivec2 q, int k){ if (q.x < 0 || q.y < 0 || q.x > 7 || q.y > 7) return 0.; int i = q.y * 8 + q.x; uvec2 u = SG[k]; return float(((i < 32 ? u.x >> i : u.y >> (i - 32))) & 1u); }
float signoDe(vec2 q, int k, float w){ q = q * 8. - .5; vec2 i = floor(q), f = clamp((q - i - .5) / max(w * 8., .02) + .5, 0., 1.); ivec2 a = ivec2(i); return mix(mix(bit(a, k), bit(a + ivec2(1, 0), k), f.x), mix(bit(a + ivec2(0, 1), k), bit(a + ivec2(1, 1), k), f.x), f.y); }
float linea(float d, float w, float a){ return smoothstep(a, -a, d - w); }
#ifdef VIVO
//@VIVO@
#else
#define pV p
#define sV s
#endif
float caja(vec3 r, vec3 L, vec2 m, float b){ float d = dot(r, L); if (d < .05) return 0.; vec3 T = normalize(cross(abs(L.y) > .9 ? vec3(1, 0, 0) : vec3(0, 1, 0), L)), U = cross(L, T); vec2 q = abs(vec2(dot(r, T), dot(r, U)) / d) - m; return smoothstep(b, -b, max(q.x, q.y)); }
void main(){
  vec3 P = p, Vv = ojo - vec3(pV.x, pV.y * esp, pV.z); float D = length(Vv); vec3 V = Vv / D, N = normalize(vec3(n.x, n.y * esp, n.z)); if (dot(N, V) < 0.) N = normalize(N - 1.02 * dot(N, V) * V); float nv = clamp(dot(N, V), 0., 1.), fr = 1. - nv, w = px * D / max(nv, .3);
  vec3 Dl = der * girL.x - V * girL.y, Vl = V * girL.x + der * girL.y;   // el estudio de luces, girado alrededor de la figura (ioLuzA)
  float suyo = 0., tez = 0.; vec3 emi = vec3(0.);
#ifdef VIVO
  vec3 alb = tinte(w, t, suyo, emi, tez);
#else
  vec3 alb = pow(c.rgb, vec3(2.2));
#endif
  // zona: el plano desde el que se proyectan las grecas sale de la forma suavizada, así los relieves pequeños no lo rompen
  vec3 S = normalize(s), aS = abs(S); float X = mix(P.x, abs(P.x), sim); vec2 uv = aS.z > max(aS.x, aS.y) * .92 ? vec2(X, P.y) : aS.x > aS.y ? vec2(P.z + 3., P.y) : vec2(X, P.z + 5.); int zo = aS.z > max(aS.x, aS.y) * .92 ? (S.z > 0. ? 0 : 1) : aS.x > aS.y ? 2 : 3; zo += int(sem) * 7;
  float m1 = n3(P * 5.3 + sem), m2 = n3(P * 17.), m3 = n3(P * 2.1 + 7. + t * .05), fld = m1 * .62 + m2 * .22 + (1. - c.a) * -.45; float av = est * 1.5 - .22;
  float cr = smoothstep(-.13, .13, av - fld), cl = smoothstep(-.1, .1, av + .16 - fld);                      // cristal y grecas: las grecas llegan antes
  float on = exp(-pow((P.y + m1 * .12 - onda.x) / .07, 2.)) * onda.y + exp(-pow((P.y + m1 * .12 - onda.z) / .07, 2.)) * onda.w;    // los golpes suben por la figura
  // ---- grecas ----
  float fa = fase + (m3 - .5) * .62 + S.y * .06, id, idf; vec3 L = vec3(0.); float cub = 0.;
  float G = .046 * detE, dg = muros(uv / G + vec2(0., .5), zo, .4, .09, id) * G, wg = G * .085 * ancho, naz = smoothstep(id * .8, id * .8 + .2, crece); dg += (1. - naz) * wg * 1.2;
  float ag = max(w * .9, .0004), rel = linea(dg, wg, ag) * grande, lgr = max(.00035 * detE, w * .7), con = smoothstep(lgr + ag, max(lgr - ag, 0.), abs(dg - wg)) * grande, pul = pow(.5 + .5 * cos((uv.x + uv.y) * 21. - t * corre * 3. + id * 6.283), 14.);
  L += rel * iris(fa + .5 + id * .3) * (.7 + 1.1 * pul * corre) * (.8 + 1.6 * B.x); L += con * (iris(fa + .3 + id * .3) + .03) * (1.5 + 2.4 * pul * corre); cub = max(rel * .75, con);
  { float C = G * .21, idm; vec2 qb = uv / (G * 1.5) + vec2(0., .3); ivec2 ib = ivec2(floor(qb)); vec2 fb = abs(fract(qb) - .5); float hb = az(ib, zo + 61), dm = muros(uv / C, zo + 47, .22, 0., idm) * C, me = linea(dm, C * .11 + w * .15, ag) * step(hb, .5 * signo) * smoothstep(.5, .36, max(fb.x, fb.y) + .12 * az(ivec2(floor(uv / C)), 9)) * smoothstep(wg + C * .3, wg + C * .9, dg) * step(hb * 1.8, crece); L += me * (iris(fa + .2 + hb) + .03) * (1.7 + 2.6 * B.y * (.5 + .5 * sin(t * 3. + hb * 50.))); cub = max(cub, me * .9); }
  { float C = G * .3; vec2 q = uv / C + vec2(.0, .25); ivec2 i = ivec2(floor(q)); float h = az(i, zo + 91), vive = step(h, .17 * signo) * (1. - cub) * smoothstep(wg + C * .12, wg + C * .3, dg) * step(h * 2.2, crece); vec2 f = (fract(q) - .5) * 1.55 + .5; if (az(i, zo + 5) > .5) f.x = 1. - f.x; float g = signoDe(f, int(az(i, zo + 17) * 5.99), w / C * 1.55) * vive, ce = .5 + .5 * sin(t * (1. + h * 9.) + h * 40.); L += g * (iris(fa + .2 + h * 2.) + .02) * (1.3 + 3.2 * B.y * ce); cub = max(cub, g * .9); }
  float C = .0026 * detE, df = muros(uv / C, zo + 33, 0., 0., idf), lj = w / C, mf = mix(linea(df, .14, clamp(lj * .7, .03, .5)), .28, smoothstep(.3, .85, lj)) * fino * (1. - cub) * smoothstep(0., .004, dg - wg); float chi = pow(az(ivec2(floor(uv / (C * 3.))), zo + int(t * 9.)), 18.) * B.z * 9.;
  // ---- cristal ----
  float ed = smoothstep(.02, .5, cav) , hu = smoothstep(.02, .55, -cav); float vo = .5 + .5 * dot(N, normalize(arr * .75 - Dl * .5 + Vl * .55)); vo = vo * vo; vec3 base = iris(fa - .2 + (m1 - .5) * .75) * (.022 + .27 * vo * (.35 + .65 * c.a)) + iris(fa + .45) * .10 * m2 * (1. - vo); vec3 g = base * (1. - .8 * cub) + mf * (iris(fa + .04 + (m1 - .5) * .25) + .01) * (.42 + chi + on * 1.6) * (.3 + .9 * vo) * (.45 + .55 * c.a) + L * (1.05 + 1.9 * on) * (.55 + .45 * c.a);
  float fi = pow(fr, 2.4); g += (iris(fa + fr * .95 + .1) + .015) * fi * 1.35 * filo; g += (iris(fa + .05) + .03) * ed * .62 * filo * (.45 + fr); g *= 1. - .5 * hu; g += iris(fa + .7) * hu * .16 * filo;
  vec3 R = reflect(-V, normalize(mix(N, normalize(sV), .55))); vec3 lf = normalize(Vl * .45 + arr * 1. - Dl * .75), ld = normalize(Vl * .2 + arr * .35 + Dl), lt = normalize(-Vl * .5 + arr * .9 + Dl * .2); float ve = caja(R, lf, vec2(.38, .22), .2) + .55 * caja(R, ld, vec2(.1, .7), .16) + .4 * caja(R, lt, vec2(.9, .2), .15); ve *= .35 + .65 * smoothstep(.25, .8, c.a); { vec3 e = normalize(vec3(dot(R, Dl), dot(R, arr), dot(R, Vl))); float b = pow(.5 + .5 * sin(e.y * 9. + e.x * 4. + 1.), 10.) + .7 * pow(.5 + .5 * sin(e.x * 11. - e.y * 3.), 14.); g += (iris(fa + .1 + e.y * .5) + .035) * b * .34 * vent * c.a; }   // un estudio alrededor: bandas que resbalan por los relieves
  g += vec3(.93, .97, 1.) * ve * .8 * vent * (.55 + .45 * fr + .25 * m2);
  g *= brillo * mix(.55, 1., c.a);
#ifdef VIVO
  g *= mix(1., .28 + 1.6 * sqrt(dot(alb, vec3(.3, .5, .2))), .8 * suyo); g += alb * suyo * .07 + emi * .6; if (vE.y * 255. > 39.5) g *= .28;   // en cristal se le sigue reconociendo: lo claro y lo oscuro de su cara
#endif
  // ---- piedra ----
  vec3 col = g; if (cr < .996) { vec4 q = VL * vec4(pV + N * .006, 1.); q.xyz = q.xyz * .5 + .5; float so = 0.; for (int i = 0; i < 5; i++) so += texture(sombra, vec3(q.xy + vec2(i == 1 ? 1 : i == 2 ? -1 : 0, i == 3 ? 1 : i == 4 ? -1 : 0) * .0011, q.z - .0015)); so /= 5.;
  float fg = smoothstep(.0016, .0004, w), gr = mix(.5, n3(P * 820.) * .55 + n3(P * 1700.) * .45, .35 + .65 * fg), po = smoothstep(.27, .38, n3(P * 470. + 5.)); gr = mix(gr, .5, .75 * suyo); po = mix(po, 1., .85 * suyo); vec3 gb = vec3(n3(P * 900. + 3.), n3(P * 900. + 9.), n3(P * 900. + 17.)) - .5; float li = smoothstep(-.05, 1.05, dot(normalize(N + gb * .35 * (1. - .85 * suyo)), dl)) * so * 1.15; vec3 al = mix(vec3(dot(alb, vec3(.3, .5, .2))), alb, mix(.8, 1., suyo)) * mix(.72, 1., suyo); al = al * (.35 + 1.3 * gr) * mix(1., .45 + .55 * po, .3 + .7 * fg) * (1. - .7 * hu) * (1. + .7 * ed); vec3 st = al * (vec3(1.3, 1.02, .82) * li * .95 * (.3 + .7 * c.a) + vec3(.07, .08, .14) * (.5 + .5 * N.y) * c.a + vec3(.5, .3, .22) * pow(fr, 3.) * .2) * piedra;
  // mientras cambia, la piedra ya coge color en las sombras
  st = mix(st, mix(vec3(dot(st, vec3(.3, .5, .2))), st, .62) * (.66 + 1.2 * iris(fa + .45 + (m1 - .5) * .9)) + iris(fa + fr * .6) * (.05 + .7 * fi + .10 * (1. - li) * c.a) * brillo + vec3(.9, .95, 1.) * ve * .28 * vent, clamp(est * 3.5, 0., 1.) * .85);
  st *= .30 + 1.15 * smoothstep(.0, .30, dot(st, vec3(.3, .5, .2))); st += emi * .8; col = mix(st, g, cr); } col += L * cl * (1. - cr) * .55 * smoothstep(.0, .25, est); col += iris(fa + .3) * exp(-pow((av - fld) / .045, 2.)) * .35 * step(.01, est) * step(est, .99);
  if (esp < 0.) col *= .05 * exp(-P.y * 7.);
  if (ver > 0.) col = ver < 1.5 ? pow(N * .5 + .5, vec3(2.2)) : vec3(cav * .5 + .5);
  o = vec4(min(col, vec3(24.)), D); }`;
// limpia: la figura sale sobre transparente. En el borde, el píxel mezcla figura y vacío: su distancia se toma del vecino que sí está lleno, y la mezcla queda como cobertura
const FS_LIMPIA = `#version 300 es
precision highp float; uniform sampler2D T; layout(location=0) out vec4 o; layout(location=1) out vec4 z; void main(){ ivec2 u = ivec2(gl_FragCoord.xy); vec4 c = texelFetch(T, u, 0); float m = c.a; if (c.a > 0.) for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) m = max(m, texelFetch(T, u + ivec2(x, y), 0).a); o = vec4(c.rgb, m > 0. ? c.a / m : 0.); z = vec4(m, 0., 0., 1.); }`;
// lente: círculo de confusión de verdad (crece con la distancia al foco). Lo de delante desborda sus bordes; lo enfocado no se mancha con lo de detrás. El fondo se pone al final
const FS_LENTE = `#version 300 es
precision highp float; uniform sampler2D T, Z; uniform vec2 res; uniform float foco, ap, rmax, asp; uniform vec3 f0, f1; uniform int N; out vec4 o;
float co(float z){ float k = z <= 0. ? 0. : clamp(ap * (z - foco) / z, -1., 1.) * rmax; return sign(k) * max(abs(k) - .9, 0.) * 1.06; }   // menos de un píxel es nítido
void main(){ vec2 u = gl_FragCoord.xy / res; vec4 c = texture(T, u), s = c; float z0 = texture(Z, u).r, r0 = abs(co(z0)), W = 1.; float a0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.283, rm = r0; if (N > 0) for (int i = 0; i < 12; i++) { float a = float(i) * 2.399963, q = rmax * (i < 5 ? .4 : 1.); float z = texture(Z, u + vec2(cos(a), sin(a)) * q / res).r; if (z0 <= 0. || z < z0) rm = max(rm, abs(co(z))); } rm = min(rm * 1.1, rmax);
  if (rm > .3) for (int i = 0; i < N; i++) { float r = sqrt((float(i) + .5) / float(N)) * rm, a = float(i) * 2.399963 + a0; vec2 v = u + vec2(cos(a), sin(a)) * r / res; vec4 q = texture(T, v); float z = texture(Z, v).r, k = z <= 0. ? r0 : z0 > 0. && z > z0 ? min(abs(co(z)), max(r0 * 1.6, .3)) : abs(co(z)); float w = smoothstep(r - .7, r + .7, k); s += mix(s / W, q, w); W += 1.; }
  s /= W; vec2 b = u - vec2(.5, .62); b.x *= asp; o = vec4(s.rgb + mix(f0, f1, smoothstep(0., .75, length(b))) * (1. - s.a), z0); }`;
const FS_FIN = `#version 300 es
precision highp float; uniform sampler2D T; uniform vec2 res; uniform float halo, abe, vin, grano, t, exp1, sat, tono, contr; out vec4 o;
float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 rota(vec3 c, float a){ const vec3 k = vec3(.57735); float C = cos(a); return c * C + cross(k, c) * sin(a) + k * dot(k, c) * (1. - C); }
void main(){ vec2 u = gl_FragCoord.xy / res, d = u - .5; vec3 c; float a = abe * dot(d, d) * .02; c.r = texture(T, u + d * a).r; c.g = texture(T, u).g; c.b = texture(T, u - d * a).b;
  vec3 b = vec3(0.); for (int i = 1; i < 6; i++) { float l = float(i); vec2 e = exp2(l) / res * .5; b += (textureLod(T, u + e, l).rgb + textureLod(T, u - e, l).rgb + textureLod(T, u + vec2(e.x, -e.y), l).rgb + textureLod(T, u + vec2(-e.x, e.y), l).rgb) * .25 * (.34 - .035 * l); }
  b = max(b - .12, 0.); c = c + b * halo * .3; c *= exp1 * (1. - vin * smoothstep(.25, .85, length(d))); c = max(rota(c, tono), 0.); float y = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(y), c, sat), 0.);
  float m = max(c.r, max(c.g, c.b)); if (m > .6) { float n = .6 + .4 * (1. - exp(-(m - .6) / .4)); c = mix(c * n / m, vec3(n), .5 * smoothstep(1., 4., m)); }   // lo que se pasa conserva el tono y va a blanco poco a poco
  c = pow(c, vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), contr); c += (h(gl_FragCoord.xy + fract(t) * 917.) - .5) * grano; o = vec4(c, 1.); }`;
// ---- matrices ----
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uno = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, pto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function por(a, b) { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; r[i * 4 + j] = s; } return r; }
export function vista(ojo, a, giro = 0, up = [0, 1, 0]) { const z = uno([ojo[0] - a[0], ojo[1] - a[1], ojo[2] - a[2]]); let x = uno(cruz(up, z)), y = cruz(z, x); if (giro) { const c = Math.cos(giro), s = Math.sin(giro), X = x.map((v, i) => v * c + y[i] * s); y = y.map((v, i) => v * c - x[i] * s); x = X; } return { M: [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -pto(x, ojo), -pto(y, ojo), -pto(z, ojo), 1], x, y, z }; }
const persp = (tv, as, n, f) => [1 / (tv * as), 0, 0, 0, 0, 1 / tv, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0];

const FS_CINE = `#version 300 es
precision highp float; uniform sampler2D T; uniform vec2 res, esc; uniform float bri, halo, sat, tono, abe; out vec4 o; vec3 rota(vec3 c, float a){ const vec3 k = vec3(.57735); float C = cos(a); return c * C + cross(k, c) * sin(a) + k * dot(k, c) * (1. - C); }
void main(){ vec2 d = gl_FragCoord.xy / res - .5, u = d * esc + .5; float a = abe * dot(d, d) * .02; vec3 c = vec3(texture(T, u + d * a).r, texture(T, u).g, texture(T, u - d * a).b), b = vec3(0.); for (int i = 3; i < 6; i++) b += textureLod(T, u, float(i)).rgb; c += max(b / 3. - .15, 0.) * halo * .8; c = max(rota(c * bri, tono), 0.); float y = dot(c, vec3(.2126, .7152, .0722)); o = vec4(clamp(mix(vec3(y), c, sat), 0., 1.), 1.); }`;
export class Idolo {
  // R: el Renderer (o null fuera de la app)
  constructor(gl, R) { this.gl = gl; this.R = R; gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear'); gl.getExtension('EXT_color_buffer_half_float'); const c = (v, f) => compile(gl, v, f); this.p = { fig: c(VS, FS), som: c(VS_S, FS_S), limpia: c(FULLSCREEN_VS, FS_LIMPIA), lente: c(FULLSCREEN_VS, FS_LENTE), fin: c(FULLSCREEN_VS, FS_FIN) };
    this.L = {}; this.va = gl.createVertexArray(); this.vacio = gl.createVertexArray(); this.co = new Compas(); this.mal = null; this.T = 0; this.lt = null; this.pl = 0; this.pt = 0; this.est = 0; this.ond = [[9, 0], [9, 0]]; this.fase = 0; this.ng = 0; const s = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES); this.ms = s ? Math.min(4, Math.max(0, ...s)) : 0; }
  cierra() { this.av?.para(); }
  dispose() { const gl = this.gl; this.ci?.cierra(); this.ci = null; this.av?.cierra(); this.av = null; for (const k in this.pv) for (const q of this.pv[k]) gl.deleteProgram(q.p); this.pv = null; for (const k in this.L) { const x = this.L[k]; if (x.t) gl.deleteTexture(x.t); if (x.fb) gl.deleteFramebuffer(x.fb); for (const r of x.rb || []) gl.deleteRenderbuffer(r); } this.quita(); gl.deleteVertexArray(this.va); gl.deleteVertexArray(this.vacio); for (const k in this.p) gl.deleteProgram(this.p[k].p); }
  quita() { const gl = this.gl; if (this.mal) for (const b of this.mal.b) gl.deleteBuffer(b); this.mal = null; }
  // m: { pos: Float32 (3), nrm: Int8 (normal, relieve), sua: Int8 (normal suavizada, hueco), col: Uint8 (4), idx: Uint32, caja: { r: [ancho/2, 1, fondo/2] } }
  pon(m) { const gl = this.gl; this.quita(); gl.bindVertexArray(this.va); const b = [], sube = (l, d, n, ty, no) => { const x = gl.createBuffer(); b.push(x); gl.bindBuffer(gl.ARRAY_BUFFER, x); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, ty, no, 0, 0); }; sube(0, m.pos, 3, gl.FLOAT, false); sube(1, m.nrm, 4, gl.BYTE, true); sube(2, m.sua, 4, gl.BYTE, true); if (m.col) sube(3, m.col, 4, gl.UNSIGNED_BYTE, true); else gl.disableVertexAttribArray(3); if (!m.vivo) for (let i = 4; i < 10; i++) gl.disableVertexAttribArray(i); const e = gl.createBuffer(); b.push(e); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
    this.mal = { b, ni: m.idx.length, planos: m.planos || adapta(PLANOS, m), vivo: m.vivo || null }; this.som = null; }
  // los programas de un avatar: los de siempre con la malla viva y la pintura de su cara
  prog(v) { return (this.pv ||= {})[v.o.cara] ||= (() => { const con = (T, x) => T.replace('precision highp float;', '#define VIVO\nprecision highp float;').replace('//@VIVO@', () => x); return [compile(this.gl, con(VS, Idolo.vivo.VIVO_VS), con(FS, Idolo.vivo.VIVO_FS(v.o.cara))), compile(this.gl, con(VS_S, Idolo.vivo.VIVO_VS), FS_S)]; })(); }
  u(p, U) { const gl = this.gl; gl.useProgram(p.p); let q = 0; for (const k in U) { const l = p.u[k] ?? p.u[k + '[0]'], v = U[k]; if (l == null) continue; if (v && v.t) { gl.activeTexture(gl.TEXTURE0 + q); gl.bindTexture(gl.TEXTURE_2D, v.t); gl.uniform1i(l, q++); } else if (typeof v === 'number') k === 'N' ? gl.uniform1i(l, v) : gl.uniform1f(l, v); else if (v.length === 16) gl.uniformMatrix4fv(l, false, v); else if (v.length === 9) gl.uniformMatrix3fv(l, false, v); else if (v.length === 21) gl.uniform3fv(l, v); else gl['uniform' + v.length + 'fv'](l, v); } }
  // sombra propia de la piedra: solo se rehace cuando la luz, que acompaña a la cámara, ha girado lo bastante para notarse
  sombra(dl) { const gl = this.gl, S = 2048; const vi = this.mal.vivo; if (!vi && this.som && this.dl && pto(this.dl, dl) > 0.99995) return; this.dl = dl; let x = this.L.som; if (!x) { x = this.L.som = { t: gl.createTexture(), fb: gl.createFramebuffer() }; gl.bindTexture(gl.TEXTURE_2D, x.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, S, S); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.bindFramebuffer(gl.FRAMEBUFFER, x.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, x.t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
    const c = [0, 0.5, 0], v = vista([dl[0] * 2, 0.5 + dl[1] * 2, dl[2] * 2], c), e = 0.85, O = [1 / e, 0, 0, 0, 0, 1 / e, 0, 0, 0, 0, -2 / 3, 0, 0, 0, -5 / 3, 1]; this.VL = por(O, v.M); gl.bindFramebuffer(gl.FRAMEBUFFER, x.fb); gl.viewport(0, 0, S, S); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 3); this.u(vi ? this.prog(vi)[1] : this.p.som, { VP: this.VL, ...(vi ? vi.u([0, 0, 0]) : {}) }); gl.bindVertexArray(this.va); vi?.ata(); gl.drawElements(gl.TRIANGLES, this.mal.ni, gl.UNSIGNED_INT, 0); gl.disable(gl.POLYGON_OFFSET_FILL); this.som = x; }
  // destino de la figura: varias muestras por píxel si la gráfica sabe
  lz(W, H, ms) { const gl = this.gl; let x = this.L.fig; if (x && x.w === W && x.h === H && x.ms === ms) return x; if (x) { gl.deleteFramebuffer(x.fb); for (const r of x.rb) gl.deleteRenderbuffer(r); } x = this.L.fig = { w: W, h: H, ms, fb: gl.createFramebuffer(), rb: [gl.createRenderbuffer(), gl.createRenderbuffer()] }; gl.bindFramebuffer(gl.FRAMEBUFFER, x.fb); [[gl.RGBA16F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(([f, a], i) => { gl.bindRenderbuffer(gl.RENDERBUFFER, x.rb[i]); ms > 1 ? gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, f, W, H) : gl.renderbufferStorage(gl.RENDERBUFFER, f, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, x.rb[i]); }); return x; }
  // dibuja la cámara C con el aspecto A en el destino dst
  pinta(C, A, W, H, dst) { const gl = this.gl; if (!this.mal) return false; const az = Math.atan2(C.ojo[0] - C.a[0], C.ojo[2] - C.a[2]) - 0.74 + (A.luz || 0), dl = uno([Math.sin(az) * 0.63, 0.78, Math.cos(az) * 0.63]); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); if (C.est < 0.97 || !this.som) this.sombra(dl); const as = W / H, tv = Math.tan(C.fov / 2) * (as < 0.5625 ? 0.5625 / as : 1), v = vista(C.ojo, C.a, C.giro || 0), VP = por(persp(tv, as, 0.02, 30), v.M), F = this.lz(W, H, A.ms ?? this.ms), I = tex(gl, this.L, 'img', W, H, 'RGBA16F'), O = tex(gl, this.L, 'foc', W, H, 'RGBA16F', true, false, true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, F.fb); gl.viewport(0, 0, W, H); gl.depthMask(true); gl.clearDepth(1); gl.clearColor(0, 0, 0, 0); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.bindVertexArray(this.va); const vi = this.mal.vivo, pf = vi ? this.prog(vi)[0] : this.p.fig; vi?.ata();
    const U = { ...A.u, ...(vi ? vi.u(A.u.B, this.co.g) : {}), ojo: C.ojo, dl, der: v.x, arr: v.y, VP, VL: this.VL, sombra: this.som, px: 2 * tv / H, esp: 1, onda: [this.ond[0][0], this.ond[0][1], this.ond[1][0], this.ond[1][1]] }; const pie = [[1, 1], [1, -1], [-1, 1], [-1, -1]].some(([a, b]) => { const x = a * 0.2, z = b * 0.2, w = VP[3] * x + VP[11] * z + VP[15], y = VP[1] * x + VP[9] * z + VP[13]; return w > 0 && y > -w; }); if (A.suelo > 0 && C.ojo[1] > 0.01 && pie) { this.u(pf, { ...U, esp: -1 }); gl.drawElements(gl.TRIANGLES, this.mal.ni, gl.UNSIGNED_INT, 0); gl.clear(gl.DEPTH_BUFFER_BIT); } this.u(pf, U); gl.drawElements(gl.TRIANGLES, this.mal.ni, gl.UNSIGNED_INT, 0); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.vacio);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, F.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, I.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    const Q = tex(gl, this.L, 'lim', W, H, 'RGBA16F'), Zt = tex(gl, this.L, 'dis', W, H, 'R16F'); if (this.L.dos?.q !== Q.t) { if (this.L.dos) gl.deleteFramebuffer(this.L.dos.fb); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, Q.t, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, Zt.t, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); this.L.dos = { fb, q: Q.t }; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.L.dos.fb); gl.viewport(0, 0, W, H); this.u(this.p.limpia, { T: I }); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, O.fb); this.u(this.p.lente, { T: Q, Z: Zt, asp: as, f0: A.f0, f1: A.f1, res: [W, H], foco: C.foco, ap: C.ap * A.lente, rmax: Math.max(1, H * 0.016), N: A.lente > 0 ? A.muestras : 0 }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, O.t); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst); gl.viewport(0, 0, W, H); this.u(this.p.fin, { T: O, res: [W, H], ...A.fin }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); cierra(gl); return true; }
  // ---- en la app ----
  static ult = '';       // lo que el usuario tiene puesto: id de una figura o de una película; '' = el ejemplo
  static fichas = [];    // lo guardado (idolo-ui.js las mantiene)
  static cociendo = false;   // mientras se calcula una película, la figura se suelta: no caben las dos en el móvil
  static que(P) { const id = P.ioId || Idolo.ult, f = AVATARES.find(a => a.id === id) || Idolo.fichas.find(f => f.id === id); return f || null; }
  static alFallar = null;   // (id, error): lo pone idolo-ui.js
  static vivo = null;    // el módulo de los avatares, cuando se ha cargado
  // un avatar: { be, mapa } es lo que se guardó de tu cara la última vez
  async ponAva(f, op = {}) { const dado = f.piel ? await Baul.dato('avaTu').catch(() => null) : null, M = Idolo.vivo = await import('./avatar.js'); return new M.Avatar(this.gl, this.R, f, { dado, ...op }); }
  async traeAva(k, f) { this.pide = k; this.mal2 = null; try { const a = await this.ponAva(f); if (this.pide !== k) { a.cierra(); return; } this.av = a; this.puesta = k; this.avT = this.lt; } catch (e) { if (this.pide === k) this.falla(k, e); } }
  // si algo no carga (un corte de red, la gráfica ocupada) se prueba dos veces más; si tampoco, se dice y vuelve el ejemplo, nunca una pantalla negra
  falla(k, e) { console.warn('Ídolo', e); if (this.falK !== k) { this.falK = k; this.falN = 0; } this.suelta3D(); this.mal2 = e; this.pide = k; if (++this.falN < 3) setTimeout(() => { if (this.pide === k && this.puesta !== k) this.pide = null; }, 900); else { this.falN = 0; Idolo.alFallar?.(k, e); } }
  // tu cara se guarda en este aparato para que siga ahí sin cámara: a los pocos segundos de verte y otra vez cuando ya te ha visto por los lados
  async apunta(a) { if (!a.piel || a.apu || a.visto < (a.apN ? 500 : 70)) return; a.apu = true; a.apN = 1; try { const d = await a.guarda(); if (d && !a.muerto) { await Baul.deja('avaTu', d); Idolo.alGuardar?.(); } } catch (e) { console.warn('Ídolo', e); } if (a.visto < 500) a.apu = false; }
  // el objeto recién hecho, sin volver a leerlo del disco
  da(k, m) { this.ci?.cierra(); this.ci = null; if (this.av) this.suelta3D(); this.pide = k; this.mal2 = null; this.pon(m); this.puesta = k; }
  async trae(k, f) { this.pide = k; this.mal2 = null; try { const m = f ? abre(await Baul.dato(f.id)) : await ejemplo(); if (this.pide === k) { this.pon(m); this.puesta = k; } } catch (e) { console.warn('Ídolo', e); this.mal2 = e; if (this.pide === k) this.puesta = k; } }
  async traeCine(k, f) { this.pide = k; try { const b = await Baul.dato(f.id); if (this.pide === k && b) { this.ci?.cierra(); this.ci = new Cine(URL.createObjectURL(b), f); this.puesta = k; } else if (this.pide === k) this.falla(k, new Error('falta')); } catch (e) { if (this.pide === k) this.falla(k, e); } }
  // soltar es también olvidar lo pedido: si «pide» se quedaba puesto, nadie lo volvía a pedir y la pantalla seguía en negro para siempre (al pasar de un avatar a otro y al cancelar un vídeo; 30-dic-2026)
  suelta3D() { this.quita(); this.av?.cierra(); this.av = null; this.puesta = this.pide = null; for (const k of ['fig', 'img', 'lim', 'dis', 'som', 'dos', 'foc']) { const x = this.L[k], gl = this.gl; if (!x) continue; if (x.t) gl.deleteTexture(x.t); if (x.fb) gl.deleteFramebuffer(x.fb); for (const q of x.rb || []) gl.deleteRenderbuffer(q); delete this.L[k]; } this.som = null; }
  // el orden de los planos: seguidos, o al azar sin repetir
  orden(P) { return p => { const n = DUR.length; if (!(P.ioAzar > 0.5)) return (p + 1) % n; let q; do q = Math.random() * n | 0; while (q === p); return q; }; }
  draw(P, W, H, t, T) { const gl = this.gl, dt = lim(this.lt == null ? 0.016 : t - this.lt, 0, 0.1); this.lt = t; const co = this.co.paso(t, P.lv, 1, [P.ioGrave ?? 1, P.ioMedio ?? 1, P.ioAgudo ?? 1]), f = Idolo.que(P), peli = f?.tipo === 'peli', k = f ? f.id : 'ejemplo', vel = (P.ioRitmo ?? 1) * (1 + 0.5 * co.b[0] * (P.ioEmp ?? 0.4)), cada = Math.round(P.ioCada ?? 0);
    // cortes al compás: cada tantos golpes (cuatro por compás)
    let corta = false; if (co.fuerte) { this.ng++; if (cada > 0 && this.ng >= cada * 4) { corta = true; this.ng = 0; } }
    if (co.fuerte && (P.ioOnda ?? 1) > 0) { this.nO = 1 - (this.nO || 0); this.ond[this.nO] = [-0.12, 0.9 * co.g * (P.ioOnda ?? 1)]; } for (const o of this.ond) { o[0] += dt * 1.15; o[1] *= Math.exp(-dt * 1.1); }
    if (Idolo.cociendo) { if (this.mal || this.av) this.suelta3D(); return this.R?.aguarda ? this.R.aguarda(T, W, H) : undefined; }
    if (peli) { if (this.mal || this.av) this.suelta3D(); if (this.puesta !== k && this.pide !== k) this.traeCine(k, f); const v = this.puesta === k && this.ci?.toca(vel, this.orden(P)); if (corta && v) this.ci.corta(this.orden(P)(this.ci.sig)); if (!v) return this.R?.aguarda ? this.R.aguarda(T, W, H) : undefined; return this.proyecta(this.ci.v[this.ci.i], P, W, H, t, T, co); }
    if (this.ci) { this.ci.cierra(); this.ci = null; this.puesta = null; } if (f?.tipo === 'ava') { if (this.puesta !== k && this.pide !== k) { if (this.mal || this.av) this.suelta3D(); this.traeAva(k, f); } const a = this.puesta === k ? this.av : null; if (a?.paso(P.srcEl, [co.b[0], co.b[1], co.b[2], co.g > 0.8 ? 1 : 0], W, H)) { if (this.mal?.vivo !== a) this.pon(a.m3); this.apunta(a); } if (a && !a.listo && t - this.avT > 45) a.err = new Error('tarda demasiado'); if (a?.err) this.falla(k, a.err); }
    else { if (this.av) this.suelta3D(); if (this.puesta !== k && this.pide !== k) this.trae(k, f); } if (!this.mal) return this.R?.aguarda ? this.R.aguarda(T, W, H, !!this.mal2) : undefined;
    this.pt += dt * vel / DUR[this.pl]; if (corta || this.pt >= 1) { this.pl = this.orden(P)(this.pl); this.pt = 0; } const fijo = Math.round(P.ioPlano ?? 0); if (fijo > 0) this.pl = fijo - 1;
    this.fase += dt * co.b[1] * 0.12 * (P.ioMedio ?? 1); const j = self.__justo || 0; this.rueda(hija(P, { ioFase: this.fase, ioMuestras: j ? 16 : 28 }), W, H, t, this.pl, this.pt, T.fb, j ? 1 : Math.min(2, this.ms)); }
  // un fotograma de la película en pantalla, llenándola, con la luz del golpe
  // texImage2D y no texSubImage2D: con un vídeo, la segunda baja la imagen al procesador (10 ms contra 1, medido; notas/rendimiento.md)
  proyecta(v, P, W, H, t, T, co) { const gl = this.gl, I = this.L.cin ||= { t: gl.createTexture() }; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, I.t); if (!I.ya) { I.ya = true; for (const [p, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, x); } gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v); } catch { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); return; } gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
    this.p.cine ||= compile(gl, FULLSCREEN_VS, FS_CINE); const a = W / H, b = v.videoWidth / v.videoHeight, z = P.ioZoom ?? 1; gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.vacio); this.u(this.p.cine, { T: I, res: [W, H], esc: [Math.min(1, a / b) / z, Math.min(1, b / a) / z], bri: (P.ioBri ?? 1) * (1 + 0.35 * co.g * (P.ioOnda ?? 1)), halo: (P.ioHalo ?? 0.28) * (1 + 2 * co.g), sat: P.ioSat ?? 1, tono: ((P.ioTono ?? 0) + 0.02 * co.b[1] * (P.ioMedio ?? 1)) * 6.283, abe: (P.ioAbe ?? 0.35) * (1 + 3 * co.b[2] * (P.ioAgudo ?? 1)) }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); cierra(gl); }
  get estado() { return this.puesta === this.pide || !this.pide ? '' : 'Abriendo'; }
  // el plano i en su instante u (0-1). o: mandos de la app (io…); ms: muestras
  rueda(o, W, H, t, i, u, dst, ms) { const C = camara(this.mal.planos, i, u, { zoom: o.ioZoom, yaw: o.gYaw, pit: o.gPit }), A = aspecto(o, t, C.est = lim(C.est + (o.ioCris ?? 0)), this.co.b, i); if (ms) A.ms = ms; return this.pinta(C, A, W, H, dst); }
}
// de los mandos a lo que usa el sombreador
export function aspecto(o, t, est, b = [0, 0, 0], sem = 0) { const v = (k, d) => o[k] ?? d, pal = Object.values(IO_PALS)[Math.round(v('ioPal', 0))].flatMap(lin), la = v('ioLuzA', 0) * Math.PI / 180; return { luz: la, f0: [0.0004, 0.0004, 0.0006].map((q, i) => mez([0.002, 0.0026, 0.007][i], q, suave(est * 1.6))), f1: [0.0002, 0.0002, 0.0004], suelo: v('ioSuelo', 1), lente: v('ioLente', 1), muestras: v('ioMuestras', 40), fin: { halo: v('ioHalo', 0.28), abe: v('ioAbe', 0.35), vin: 0.35, grano: 0.018, t, exp1: v('ioBri', 1), sat: v('ioSat', 1) * mez(1, 1.3, suave(est * 1.4)), tono: v('ioTono', 0) * 6.283, contr: v('ioContr', 0.45) },
  u: { pal, t, est, girL: [Math.cos(la), Math.sin(la)], sem: v('ioSem', 0) + sem, crece: v('ioCrece', 1.2), grande: v('ioCalles', 1), signo: v('ioSignos', 1), fino: v('ioLab', 1), ancho: v('ioAncho', 1), detE: v('ioEsc', 1) * [1.1, 0.75, 1.1, 1.15, 1, 1, 1, 1.1][sem % 8], fase: 0.1 * Math.sin(t * 0.21) + t * 0.02 * (v('ioVel', 0)) + v('ioFase', 0) + [0.02, 0.08, 0, -0.02, 0.1, -0.04, 0.05, 0][sem % 8], brillo: v('ioCristal', 1), filo: v('ioFilo', 1), vent: v('ioVent', 1), piedra: v('ioPiedra', 1), corre: v('ioCorre', 0.6), relieve: 1, sim: v('ioSim', 1), ver: v('ioVer', 0), B: [b[0], b[1], b[2], 0] } }; }
