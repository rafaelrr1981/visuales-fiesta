// VISUALES 2 · DOBLE (vista «doble»): tu cabeza en 3D, pegada a la cara en directo. El usuario lo pidió al ver el modelo GNM de Google en un vídeo de b2bk.fr hecho con TouchDesigner (29-dic-2026).
// Cómo va tan pegada: la cámara se guarda en un anillo de imágenes y se enseña la del instante que ya está calculado (unas centésimas tarde), no la última. Cara e imagen son siempre del mismo momento.
// Todo lo que cuesta (red, ajuste, 17.821 puntos y sus normales) va en doble-worker.js; aquí solo se sube el resultado y se dibuja.
// Idea (ARTE.md): la forma eres tú y no se toca; la música mueve la luz. Graves = luz principal, agudos = contraluz y destellos, golpe = una onda que nace en la nariz. Si se corta en rodajas, cada una es una
// pieza con su muelle: el golpe sube de abajo arriba y las abre; por dentro hay luz.
import { compile, FULLSCREEN_VS } from './depth.js';
import { Compas, lim, mez, dado, hex } from './trazo.js';
import { ESC } from './molde.js';
import { Hilo } from './doble-hilo.js';
import { mm, expo, loga, tras } from './calca.js';
import { Multitud, PIV, TOPE, OLAS } from './multitud.js';
import { contornoOn } from './contorno.js';
import { carasGL, LUZ_GL, NCARAS } from './caras.js';
import { Dentro, DENTRO_GL, ATL, VSW, FSW, Z0 } from './dentro.js';
import { Detector, MARCAS } from './detector.js';
import { Jano } from './jano.js';
import { Gesto, GESTO, HUECO_GL, huellaVS, huellaFS } from './gestos-piel.js';
import { Piel, PIEL_GL, pielVS, pielFS } from './piel.js';

// base = la materia; l = luz principal; r = contraluz; a = acento (onda, cortes y dentro)
export const DL_PALS = { 'Estudio': ['#c4c2bd', '#fff2d8', '#62a8ff', '#ff8a4c'], 'Sodio': ['#b9a893', '#ffb45e', '#18d6d0', '#ffdf8a'], 'Carmín': ['#b8a6a6', '#ff5a4a', '#5a3dff', '#ff2f6d'], 'Luna': ['#aeb6c6', '#dce8ff', '#6d5cff', '#9fe8ff'], 'Ácido': ['#a3a89a', '#d9ff4a', '#b04dff', '#ff3df0'], 'Oro': ['#c9a25c', '#ffd98a', '#ff4f9a', '#fff1c0'], 'Neón': ['#6f6a86', '#ff4fd8', '#22d3ff', '#b7ff4a'], 'Ceniza': ['#8f8d8a', '#ffffff', '#c9ced6', '#ffffff'] };
export const DL_MUES = Object.fromEntries(Object.entries(DL_PALS));

const COMUN = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;
// de los dos resultados (antes y después) al instante de la imagen: posición en la cámara, normal y lo que sirve para dibujar
const VERT = `
layout(location=0) in vec3 P0; layout(location=1) in vec2 N0; layout(location=2) in vec3 P1; layout(location=3) in vec2 N1; layout(location=4) in vec4 aS; layout(location=5) in vec4 aE;
#ifdef MULTI
// una de la multitud: sitio y tamaño, giro (cuaternión), estirón, y paleta, luz, ola y anillos
layout(location=6) in vec4 iP; layout(location=7) in vec4 iQ; layout(location=8) in vec4 iE; layout(location=9) in vec4 iC; flat out vec4 vI;
vec3 gira(vec3 v){ return v + 2. * cross(iQ.xyz, cross(iQ.xyz, v) + iQ.w * v); }
#endif
uniform mat3 A, B, G; uniform vec3 T, Td; uniform vec4 rod; uniform float k, tam, mir; uniform vec2 eje;
out vec3 vS, vN, vR, vC; out vec4 vE; out float vCu;
#if MAT == 5
out vec3 vH;
#endif
vec3 oct(vec2 e){ vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y)); if (n.z < 0.) n.xy = (1. - abs(n.yx)) * vec2(n.x < 0. ? -1. : 1., n.y < 0. ? -1. : 1.); return n; }
vec3 pone(){ vec3 p = mix(P0, P1, k) * ${ESC.toFixed(3)}, n = normalize(mix(oct(N0), oct(N1), k));
#if MAT == 5
  vH = n;
#endif
  float cu = max(aS.w, 0.); mat3 X = A * (1. - cu) + B * cu; vC = X * p + T;   // vC: donde está de verdad en la imagen (de ahí sale el detalle)
  float c = cos(rod.w), s = sin(rod.w); vec2 q = p.xz - eje; p.xz = eje + vec2(c * q.x + s * q.y, -s * q.x + c * q.y); n.xz = vec2(c * n.x + s * n.z, -s * n.x + c * n.z); p += rod.xyz; p *= mix(tam, 1., cu); X = G * X; vec3 v = X * p + T + Td; vN = normalize(X * n); vS = vec3(v.x * mir, v.yz); vN.x *= mir; vR = aS.xyz * ${ESC.toFixed(3)}; vE = aE; vCu = cu;
#ifdef MULTI
  v = X * p; v.x *= mir; v.y -= ${PIV}; vec3 es = vec3(iE.x, iE.y, iE.x); vS = gira(v * es) * iP.w + iP.xyz; vN = normalize(gira(vN / es)); vC = vec3(0., 0., -1.); vI = iC;
#endif
  return vS; }
`;
const VS = COMUN + VERT + `uniform vec2 pr; void main(){ vec3 s = pone(); gl_Position = vec4(pr * s.xy, (6.08 * -s.z - 0.96) / 5.92, -s.z); }`;
// DENTRO (dentro.js): la cabeza abierta como un mapa. Se queda con lo que está más lejos del eje: los párpados tapan el ojo, y la piel, la boca por dentro
const VSA = COMUN + VERT + ATL + `void main(){ pone(); gl_Position = vec4(uvA(enA(vR)) * 2. - 1., 1. - length(vec2(vR.x, vR.z - Z0)) * 8., 1.); }`;
const VSS = COMUN + VERT + `uniform mat3 Lm; uniform vec4 Lc; void main(){ vec3 q = (pone() - Lc.xyz) * Lm; gl_Position = vec4(q.xy / Lc.w, -q.z / (Lc.w * 1.6), 1.); }`;
const CORTE = `uniform vec4 cor, vis; // cor: desde, hasta (altura en reposo), inclinación, si corta. vis: hasta dónde se ha formado, por dónde acaba el busto
float alt(vec3 r){ return r.y + cor.z * r.x * smoothstep(-.115, -.06, r.y); }
bool fuera(vec3 r){ return (cor.w > .5 && (alt(r) < cor.x || alt(r) >= cor.y)) || r.y > vis.x || r.y < vis.y; }`;
const FSS = COMUN + `in vec3 vR; ${CORTE} void main(){ if (fuera(vR)) discard; }`;
const FS = COMUN + `in vec3 vS, vN, vR, vC; in vec4 vE; in float vCu; uniform sampler2D V; uniform highp sampler2DShadow S; ${CORTE}
#ifdef CORTA
#define FUERA if (fuera(vR)) discard;
#else
#define FUERA
#endif
uniform mat3 Lm, G; uniform vec4 Lc, luz, onda, ojo0, ojo1; uniform vec2 foc, vt; uniform vec3 Lk, Lr; uniform float mir, det, tin, apaga, dentro, t, chis, chE, suelo, contra, anillos, giro, haySom, hayCam, mono, blan; uniform vec3 ban; out vec4 o;
#ifdef MULTI
flat in vec4 vI; uniform vec3 PL[16];
#define cB PL[int(vI.x) * 4]
#define cK PL[int(vI.x) * 4 + 1]
#define cR PL[int(vI.x) * 4 + 2]
#define cA PL[int(vI.x) * 4 + 3]
#define APAGA (apaga * vI.y)
#define ANILLOS (anillos * vI.w)
#else
uniform vec3 cB, cK, cR, cA;
#define APAGA apaga
#define ANILLOS anillos
#endif
float hh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hV(float n){ return fract(sin(n * 12.9898 + 4.137) * 43758.5453); }
float lu(vec2 q, float l){ return dot(textureLod(V, q, l).rgb, vec3(.3, .59, .11)); }
float som(vec3 s, vec3 n){ if (haySom < .5) return 1.; vec3 q = ((s + n * .004) - Lc.xyz) * Lm; q = vec3(q.xy / Lc.w, -q.z / (Lc.w * 1.6)) * .5 + .5; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return 1.; q.z -= .003; float a = hh(gl_FragCoord.xy) * 6.28, v = 0.; for (float i = 0.; i < 6.; i++) { float r = sqrt((i + .5) / 6.) * blan, f = a + i * 2.4; v += texture(S, vec3(q.xy + r * vec2(cos(f), sin(f)), q.z)); } return v / 6.; }
// el estudio que refleja el metal: dos ventanas de luz, una línea de suelo y, si hay cámara, el sitio de verdad desenfocado
vec3 entorno(vec3 r){ vec3 c = mix(vec3(.012, .013, .017), vec3(.10, .105, .12), smoothstep(-.2, .9, r.y)); float a = dot(r, Lk), b = dot(r, Lr); c += cK * luz.x * (smoothstep(.72, .90, a) * 1.5 + smoothstep(.2, .95, a) * .22); c += cR * contra * (smoothstep(.66, .86, b) * 1.6 + smoothstep(0., .9, b) * .2); float f = r.x * 7. + r.y * 2. + giro; c += cK * .45 * smoothstep(.72, .97, sin(f)) * smoothstep(.15, .5, r.y) * luz.x; if (hayCam > .5 && r.z > -.2) { vec2 q = vec2(.5 + .42 * r.x * mir, .5 - .42 * r.y); vec3 k = textureLod(V, q, 4.2).rgb; c += k * k * .75 * smoothstep(-.2, .35, r.z); } return c; }
${ATL}${PIEL_GL}#if MAT == 5
in vec3 vH; uniform vec4 mus;
//@CARA@
#endif
#ifdef ATLAS
uniform float ladoM; uniform vec4 ojA, ojB, retra;
#endif
#ifdef ATLAS
// el retrato que se va a romper: la luz de la cabeza, la foto de tu piel si hay cámara y, si no, cejas, labios y unos ojos que miran
vec3 retrato(vec3 c, vec2 A, vec3 n, vec3 v, float parte, float iris, vec2 q, float lz, float bo, float nl){
  // luz de retrato: una ventana alta a un lado, casi sin relleno y un contra. De ahí salen las sombras duras que luego muerden las tramas
  vec3 k1 = normalize(Lk + vec3(0., .20, .62)); float kd = max(dot(n, k1), 0.), so = som(vS, normalize(vN)), l0 = pow(kd, 1.12) * mix(.30, 1., so) * .66 + .045 + .30 * pow(max(dot(n, Lr), 0.), 1.4) + .20 * pow(max(dot(n, normalize(k1 + v)), 0.), 22.) * so; l0 *= mix(.22, 1., smoothstep(.05, .85, vE.x)); float l = mix(l0, dot(c, vec3(.3, .59, .11)), .12); vec4 e = A.x * ojB.x > 0. ? ojB : ojA; vec2 d = A - e.xy; d.x *= sign(e.x);
  float pe = hh(floor(vec2(A.x * 9. + A.y * 3., A.y * 2.5))) * .5 + hh(floor(vec2(A.x * 17. - A.y * 4., A.y * 4.))) * .5, foto = 0.;
#ifdef CON_CAM
  foto = retra.x * bo * smoothstep(.05, .35, dot(normalize(vN * vec3(mir, 1., 1.)), normalize(-vC))); if (foto > .01) { float me = max(lu(q, max(lz + log2(.055), 0.)), .08), f = lu(q, max(lz + log2(.0004), 0.)) / me * .50; l = mix(l, f * mix(1., .55 + .9 * l, .45), foto); }
#endif
  float pin = MAT == 5 ? 0. : 1. - foto; if (pin > .02) { // cejas de pelos, labios más oscuros y ojos con su iris: sin cámara la cabeza también tiene que mirar
    float u = clamp((d.x + 2.05) / 4.5, 0., 1.), cy = 2.02 + .62 * sin(u * 2.1) - .55 * u * u, gr = mix(.36, .10, u * u), ce = smoothstep(gr, gr * .35, abs(d.y - cy) + .10 * (pe - .5)) * smoothstep(0., .07, u) * smoothstep(1., .82, u); l *= 1. - pin * ce * (.40 + .42 * pe);
    vec2 b = vec2(A.x, A.y - e.y + 7.05); float an = clamp(1. - b.x * b.x / 7.3, 0., 1.), la = b.y > 0. ? smoothstep(.80 * an + .02, .62 * an, b.y + .16 * exp(-b.x * b.x * 5.)) : smoothstep(1.02 * an + .02, .80 * an, -b.y); l *= 1. - pin * la * step(.01, an) * (.36 + .10 * hh(floor(A * vec2(14., 3.)))); 
    if (parte > 1.5 && parte < 5.5) { vec2 g = d - retra.yz; float r = length(g) / .62, fi = hh(vec2(floor(atan(g.y, g.x) * 11.), 3.)), ir = smoothstep(1.03, .93, r), ni = smoothstep(.45, .38, r), w = mix(.88 - .30 * smoothstep(.5, 1.6, abs(d.x)), mix(.20, .62, fi * smoothstep(.30, .85, r)) * smoothstep(1.03, .80, r) + .05, ir); w = mix(w, .015, ni); w *= .45 + .55 * smoothstep(.55, .10, d.y); w += smoothstep(.16, .10, length(g - vec2(-.20, .20))) * .95; l = mix(l, w * (.70 + .35 * l), pin); }
    else { float pa = exp(-pow((length(vec2(d.x * .92, (d.y + .25) * 1.55)) - 1.62) / .10, 2.)) * smoothstep(-.1, .5, d.y); l *= 1. - pin * .34 * pa; }
    l *= 1. + pin * .07 * (hh(floor(A * 26.)) - .5) * step(5.5, parte + 6. * step(parte, 1.5)); }
  return vec3(l); }
#endif
void main(){ FUERA bool cara = gl_FrontFacing;
#ifdef ATLAS
  vec2 Am = enA(vR); if (abs(uvA(Am).x * ladoM - gl_FragCoord.x) > 3.) discard;   // los triángulos que cruzan por detrás
#endif
  vec3 n = normalize(vN), v = normalize(-vS); float ao = vE.x, parte0 = floor(vE.y * 255. + .5), parte = parte0 > 15.5 ? 0. : vE.y * 255., ojoM = step(1.5, parte) * step(parte, 5.5);
  float filo = cor.w > .5 ? min(alt(vR) - cor.x, cor.y - alt(vR)) : 9., ral = filo / (cor.y - cor.x < 1. ? cor.y - cor.x : .04), nz = distance(vR, vec3(0., .083, .125)); vec3 c;
  float frente = exp(-pow((nz - onda.x) / .016, 2.)) * onda.y, borde = exp(-pow((vis.x - vR.y) / .006, 2.)) * vis.z;
#ifdef CORTA
  if (!cara) { // por dentro: hueco y con luz propia, más viva junto a los cortes
    float nv = max(dot(-n, v), 0.); c = cB * cB * .05 * (.4 + nv) + cA * cA * dentro * (.07 + .40 * nv * nv + .9 * exp(-ral * 7.)); c = sqrt(c / (1. + c * .5)) * APAGA; c += max(suelo - max(c.r, max(c.g, c.b)), 0.) * vec3(.84, .90, 1.); o = vec4(c, 1.); return; }   // suelo: en una capa sin fondo negro, lo oscuro de la cabeza no puede ser transparente
#endif
  float nv = max(dot(n, v), 0.), dist = -vC.z; vec2 kf = foc / dist, q = vec2(.5 + foc.x * vC.x / dist, .5 - foc.y * vC.y / dist); float lz = log2(kf.x * vt.x), l1 = 0.; float D = 0., bo = 0.;
  // el detalle fino (arrugas, barba, pelo, tela) sale de la cámara, en su sitio exacto: solo lo pequeño (de 1 a 7 mm), nunca la luz ni la forma
#ifdef CON_CAM
  bo = smoothstep(0., .07, min(min(q.x, 1. - q.x), min(q.y, 1. - q.y)));   // al borde de la imagen el detalle se va poco a poco: si no, se veía el recuadro de la cámara en una cabeza a medio salir
  if (bo > 0.) { float a = max(lz + log2(.0011), 0.), b = a + 2.7; vec2 ex = vec2(.0013, 0.) * kf.x, ey = vec2(0., .0013) * kf.y; l1 = lu(q, b); float w = 1. / (l1 + .09), k = 2.2; vec4 h = vec4(lu(q + ex, a), lu(q - ex, a), lu(q + ey, a), lu(q - ey, a)) - vec4(lu(q + ex, b), lu(q - ex, b), lu(q + ey, b), lu(q - ey, b)); h = tanh(h * w * k); D = tanh((lu(q, a) - l1) * w * k);
    float dd = det * bo * (1. - .85 * ojoM) * mix(1., .55, vE.z) * mix(1., .8, vCu); vec3 g = G * vec3(h.x - h.y, h.w - h.z, 0.); g.x *= mir; g *= .42 * dd; n = normalize(n - (g - n * dot(g, n))); nv = max(dot(n, v), 0.); }
#endif
  // los ojos, tallados: el iris hundido y la niña más honda
  float iris = 0., oj = 1.; if (ojoM > .5) { float d = min(distance(vR, ojo0.xyz), distance(vR, ojo1.xyz)); iris = 1. - smoothstep(.0050, .0062, d); float ni = 1. - smoothstep(.0020, .0027, d); ao *= .85; oj = mix(1., .34, iris) * mix(1., .16, ni); }
  float s = som(vS, normalize(vN)), nl = dot(n, Lk), nr = dot(n, Lr), hu = smoothstep(0., .75, ao); vec3 H = normalize(Lk + v), Hr = normalize(Lr + v), b = cB * cB, K = cK * cK * luz.x, Rr = cR * cR * contra; if (parte > 5.5) { Rr *= .10; K *= .8; } float tinta = mix(1., clamp(.42 + 1.1 * l1, .3, 1.25), tin * bo * (1. - ojoM)) * (1. + .30 * tin * bo * D) * oj;
  // tu cara de verdad (piel.js): tu color en vez del de la materia, con la luz del preset
  float pw = 0.; vec3 al = vec3(0.), lam = vec3(0.); if (rostro > .001 && parte < 15.5) { vec4 z = piel_(vR); al = z.rgb; pw = z.a; tinta = mix(tinta, 1., pw); if (pw > .001) { vec3 dl = smoothstep(vec3(-.24, -.14, -.10), vec3(1.), vec3(nl)) * mix(vec3(.12, .07, .05), vec3(1.), s); float on = 1. / (1. + 1.3 * (1. - hu)); lam = al * 1.9 * (K * 1.15 * dl * on + Rr * 1.15 * pow(max(nr * .92 + .08, 0.), 1.2) * on + (vec3(.045, .050, .060) + K * .06 + Rr * .04) * hu); } }
#if MAT == 0
  { // ARCILLA: mate, con peso; la sombra deja pasar un poco de color en su borde y el contraluz barre todo el lado
    vec3 dl = smoothstep(vec3(-.20, -.10, -.06), vec3(1., 1.03, 1.05), vec3(nl)) * mix(vec3(.10, .05, .04), vec3(1.), s); float on = 1. / (1. + 1.6 * (1. - hu)); c = b * tinta * (K * 1.18 * dl * on + Rr * 1.25 * pow(max(nr * .92 + .08, 0.), 1.15) * on + (vec3(.034, .040, .052) + K * .040 + Rr * .035) * hu * hu * (.66 + .34 * n.y)); float e = pow(max(dot(n, H), 0.), 26.) * .11 * s * step(0., nl) + 0.; c += K * e + Rr * pow(max(dot(n, Hr), 0.), 22.) * .16; c += Rr * pow(1. - nv, 3.) * .50 * max(nr + .35, 0.) * hu; c += K * pow(1. - nv, 4.) * .16 * s; }
#elif MAT == 1
  { // CROMO: refleja el estudio y el sitio donde estás
    vec3 r = reflect(-v, n), e = entorno(r); float f = .62 + .38 * pow(1. - nv, 4.); c = e * mix(vec3(1.), b * 1.7, .55) * f * mix(.25, 1., hu) * mix(.55, 1., s); }
#elif MAT == 2
  { // OBSIDIANA: negro pulido; solo se ve por sus filos de luz
    vec3 r = reflect(-v, n), e = entorno(r); float f = .05 + .95 * pow(1. - nv, 3.2); c = e * f * hu * 1.25; c += Rr * pow(1. - nv, 2.4) * smoothstep(-.1, .7, nr) * 1.6 + K * pow(1. - nv, 2.4) * smoothstep(-.1, .7, nl) * 1.3; c += K * pow(max(dot(n, H), 0.), 180.) * 1.6 * s; c *= hu; }
#elif MAT == 3
  { // ANILLOS: cortes de nivel como un mapa, y cuentas de luz que dan la vuelta a la cabeza
    float y = alt(vR) * ANILLOS, i = floor(y), f = fract(y), w = fwidth(y), ln = 1. - smoothstep(.02, .02 + 1.35 * w, abs(f - .5)); ln *= smoothstep(1.1, .45, w); float an = atan(vR.x, vR.z + .02) / 6.28318 + .5, h = clamp((vR.y + .10) / .30, 0., 1.), e = h < .33 ? ban.x : h < .62 ? ban.y : ban.z, luzV = 0.; for (float j = 0.; j < 3.; j++) { float g = i * 17.31 + j * 3.77, ve = .35 + 1.5 * hV(g) * hV(g + .5), d = fract(hV(g + 1.3) + giro * .055 * ve * (hV(g + 8.) < .5 ? -1. : 1.) - an); luzV += (d < .5 ? exp(-d * 26.) : exp(-pow((1. - d) * 160., 2.))) * step(.45, hV(g + 6.1)) * (.4 + .9 * hV(g + 7.7)); }
    float fo = .18 + .82 * smoothstep(-.1, 1., nl) * s; vec3 lc = mix(b * 1.2, K, .35); c = b * .012 * hu + ln * (lc * (.10 + .55 * fo) * (.55 + 1.2 * e) + (cA * cA * 2.2 + .55 * luzV) * luzV * (.6 + 2.2 * e) + Rr * .55 * smoothstep(0., .8, nr)); }
#elif MAT == 5
  { // UNA DE LAS CARAS (caras.js): su pintura y su relieve
    float px = max(length(dFdx(vR)), length(dFdy(vR))) * .75; Mate m = Mate(b, 0., .6, vec3(0.), 0., 0., 0.); pintaCara(vR, normalize(vH), parte0, vE, px, t, mus, m); vec3 r = relieve(normalize(vN), vS, m.h * length(dFdx(vS)) / max(length(dFdx(vR)), 1e-7)); c = ilumina(m, r, v, Lk, Lr, K, Rr, s, hu); n = r; nv = max(dot(n, v), 0.); }
#else
  { // CERA: la luz está dentro y se escapa por donde la cabeza es fina
    float fi = pow(1. - nv, 1.6), g = .30 + .70 * smoothstep(-.4, .9, nl) * mix(.45, 1., s); vec3 in_ = cA * cA * (dentro * .6 + .35) * (.05 + 1.5 * fi * fi + .75 * (1. - hu)); c = b * b * tinta * (K * 1.0 * g * g * vec3(1., .86, .78) + Rr * .25 * max(nr, 0.) + vec3(.02, .022, .03)) + in_ * (1. - .7 * iris); c += K * pow(max(dot(n, H), 0.), 40.) * .28 * s + Rr * pow(1. - nv, 3.) * .5 * max(nr + .3, 0.); }
#endif
  if (pw > .001) {   // el volumen lo pone la piel iluminada; cada materia deja encima lo suyo
#if MAT == 0
    c = mix(c, lam + c * .10, pw);
#elif MAT == 1
    c = mix(c, lam * .85 + c * (.20 + .75 * pow(1. - nv, 2.5)), pw);
#elif MAT == 2
    c = mix(c, lam * .55 + c * .85, pw);
#elif MAT == 3
    c = mix(c, lam * .16 + al * dot(c, vec3(.34)) * 4.2 + c * .18, pw);
#else
    c = mix(c, lam * .80 + c * .42, pw);
#endif
    iris *= 1. - pw; }
  if (iris > .5) c += (K + .2) * pow(max(dot(normalize(vN), normalize(H + vec3(0., .06, 0.))), 0.), 420.) * .8;
  if (parte > 5.5) c *= vec3(1.06, 1.02, .96) * .8;
  // onda del golpe, chispas de los agudos, filo de los cortes y línea por donde se va formando
  c += cA * cA * frente * (.10 + .9 * pow(1. - nv, 1.5) + .42 * hu * hu * (.25 + .75 * smoothstep(-.5, .9, nl))); if (chis > .01) { vec3 z = vR * chE, i = floor(z), f = fract(z) - .5; float a = hh(i.xy + i.z * vec2(37.1, 17.7)); if (a > .955) { vec3 j = f - .5 * (vec3(hh(i.yz + 3.), hh(i.zx + 5.), hh(i.xy + 9.)) - .5); c += (K + Rr) * chis * exp(-dot(j, j) * 26.) * pow(max(0., sin(t * (5. + 8. * hh(i.xy + 7.)) + a * 700.)), 10.) * 2.6 * hu; } } c += cA * cA * (exp(-filo * 1500.) * 1.1 + exp(-ral * 9.) * .22) * dentro * step(.5, cor.w) + cA * cA * borde * 3.;
#ifdef MULTI
  c += cA * cA * vI.z * (.16 * hu + 1.15 * pow(1. - nv, 2.2));   // la ola que cruza la multitud
#endif
  c = max(c, 0.) * luz.y * mix(1., .5, smoothstep(-.03, -.13, vR.y) * vCu); float m = max(c.r, max(c.g, c.b)); if (m > .42) c *= (.42 + .58 * (1. - exp(-(m - .42) / .58))) / m; c = sqrt(c);
#ifdef ATLAS
  c = retrato(c, Am, n, v, parte, iris, q, lz, bo, nl);
#endif
  if (mono > .001) c = mix(c, vec3(dot(c, vec3(.3, .59, .11))), mono); c *= APAGA; c += max(suelo - max(c.r, max(c.g, c.b)), 0.) * vec3(.84, .90, 1.); o = vec4(c + (hh(gl_FragCoord.xy + fract(t) * 91.) - .5) / 255., 1.); }`;
// la cabeza rota: cada punto pregunta al mapa qué le toca
const FSD = COMUN + `
#ifdef CARETA
#define LADO vR.x
#else
#define LADO ala.x
#endif
in vec3 vS, vN, vR, vC; in vec4 vE; in float vCu; ${CORTE}
#ifdef CORTA
#define FUERA if (fuera(vR)) discard;
#else
#define FUERA
#endif
uniform float cuanto, apaga, suelo, t; uniform vec3 cA, Lr, Lk; out vec4 o;
#ifdef MULTI
flat in vec4 vI;
#endif
` + DENTRO_GL + `uniform float cuello, corteY; uniform vec4 ala;
#if defined(HUECO) || defined(CARETA)
` + HUECO_GL + `#endif
void main(){ FUERA if (cuello > 1.5) { if (vR.y > corteY) discard; } else if (cuello > .5 && (vCu > .35 || vR.z < .022)) discard; vec3 c; float zz,
#ifdef ALA
  // una hoja del tríptico: media cara, solo piel. Por fuera, su trama; por dentro, hueca y limpia, con la luz de verdad; en el corte, un filo encendido
  tr = vE.y * 255. > 15.5 ? 0. : vE.y * 255.;
#ifdef CARETA
  float ov = length((enA(vR) - ova.xy) / ova.zw); if (tr > 1.5 || vCu > .35 || vR.z < .010 || ov > 1.) discard;
#else
  if (tr > 1.5 || vCu > .35 || vR.z < .010 || vR.x * ala.x < 0.) discard;
#endif
  { vec2 e = enA(vR) - (LADO > 0. == oj1.x > 0. ? oj1.xy : oj0.xy); if (length((e - vec2(0., .10)) / vec2(1.75, .74)) < 1. || length(e / vec2(3.2, 2.)) < 1. && length(vec2(vR.x, vR.z - Z0)) < ala.z) discard; } float
#endif
  nv = max(dot(normalize(vN), normalize(-vS)), 0.); 
#ifdef HUECO
  float pt = vE.y * 255.; if (pt > 15.5) pt = 0.; vec2 Ah = enA(vR); bool car = hue.x > .5 && hue.x < 1.5; if (pt < 1.5 && vCu < .35 && vR.z > -.008 && hueco(Ah) || car && pt > 6.5) discard;   // en la careta quedan los ojos y los dientes
#endif
  if (capa.w * vR.x < 0.) discard;   // una mitad (el preset ha partido la cabeza)
#ifdef HUECO
  bool abajo = vCu > .30 && vR.y < corteY - .03;
#else
  bool abajo = true;
#endif
  if (capa.x > .5 && capa.z > .5 && !gl_FrontFacing && abajo) { o = vec4(textureLod(SC, gl_FragCoord.xy / capaR, 0.).rgb, 1.); return; }   // por debajo del busto, lo del preset
#if defined(ALA) || defined(HUECO)
  if (!gl_FrontFacing) { vec3 n = -normalize(vN), v = normalize(-vS), k1 = normalize(Lk + vec3(0., .25, .55)); float d = max(dot(n, k1), 0.), hu = smoothstep(.02, .085, length(vec2(vR.x, vR.z - .02))), l = (.085 + .92 * pow(d, 1.25) + .46 * pow(max(dot(n, Lr), 0.), 1.5) + .22 * pow(max(dot(n, normalize(k1 + v)), 0.), 26.)) * mix(.35, 1., hu); vec2 A = enA(vR); float px = max(length(vec2(length(dFdx(vR)), length(dFdy(vR)))) * 70., .004);
    l = l / (1. + .55 * l * l); if (ala.w > .5) { float F = vR.y * 100. * 2.1 + vR.x * 60. - td * .8, w = fwidth(F), u = abs(fract(F) - .5) * 2.; l = mix(.015, l * 1.1, smoothstep(-w, w, mix(.04, .96, l) - u)); } c = tinte(vec3(l) + (dh(floor(A / .05)) - .5) * .025, A); }
#else
  if (!gl_FrontFacing) { c = cuello > 1.5 ? vec3(0.) : vec3(.02) + cA * .10; }
#endif
#ifdef HUECO
  else if (car && pt > 1.5) c = pt < 5.5 ? bola(vR, normalize(vN), normalize(-vS), Lk) : hueso(normalize(vN), normalize(-vS), Lk, Lr);
#endif
  else { c = dentro_(vR, vCu, zz); vec3 lim = c; if (capa.x > .5) { lim = capa.z > .5 ? textureLod(SC, gl_FragCoord.xy / capaR, 0.).rgb : cA_(enA(vR), 0.); if (crudo > .5) c = lim; } else lim = cA_(enA(vR), 0.);
    if (capa.x > .5 && capa.z > .5 && crudo > .5) { o = vec4(c, 1.); return; }   // encima de otro preset, lo que está limpio es su imagen, píxel a píxel
    if (capa.x < .5) c = mix(lim, c, cuanto); c *= mix(.34, 1., smoothstep(0., .42, nv)); vec3 n = normalize(vN); c += tinte(vec3(.93, .96, 1.), enA(vR)) * (.62 * pow(1. - nv, 2.6) * smoothstep(-.15, .75, dot(n, Lr)) + .16 * pow(1. - nv, 3.) * smoothstep(0., .8, dot(n, Lk))) * step(vCu, .5); if (capa.x > .5) c = mix(lim, c, cuanto); }
#ifdef HUECO
  if (car && vCu < .35 && vR.z > 0. && pt < 1.5) { float x = length((Ah - ova.xy) / ova.zw) - 1., w = max(fwidth(x), .002); c = mix(c, vec3(.96), smoothstep(.020 + w, .020, x) * hue.y); }
#endif
#ifdef CARETA
  { float x = 1. - ov, w = max(fwidth(x), .002); c = mix(c, vec3(.96), smoothstep(.022 + w, .022, x)); c *= ala.y; }
#elif defined(ALA)
  { float x = abs(vR.x) * 100., w = max(fwidth(x), .02); c = mix(c, vec3(.96) , smoothstep(.13 + w, .13, x)); c *= ala.y; }
#endif
  c *= apaga;
#ifdef MULTI
  c *= vI.y;
#endif
  c += max(suelo - max(c.r, max(c.g, c.b)), 0.) * vec3(.84, .90, 1.); o = vec4(c, 1.); }`;
// otra cabeza mayor y transparente alrededor: solo se ve por fuera de la de verdad
const FSG = COMUN + `in vec3 vS, vN, vR; in float vCu; uniform float apaga; out vec4 o; void main(){ if (vCu > .5 || vR.z > .018) discard; float nv = abs(dot(normalize(vN), normalize(-vS))), f = pow(1. - nv, 1.3); o = vec4(vec3(.86, .87, .84) * (.55 + .45 * f), (.20 + .42 * f) * apaga); }`;
// la cámara de detrás: su luz, su color y una sombra suave de la cabeza sobre los hombros
const FONDO = COMUN + `uniform sampler2D V; uniform vec4 fit, lab; uniform vec2 res; uniform float mir, luzC, satC, hay, bor, alf; uniform vec3 cR; out vec4 o; void main(){ vec2 u = gl_FragCoord.xy / res, q = (u - fit.xy) / fit.zw; q.y = 1. - q.y; if (mir < 0.) q.x = 1. - q.x; vec3 c = hay > .5 ? textureLod(V, clamp(q, 0., 1.), bor).rgb : vec3(0.); c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, satC) * luzC; if (lab.w > 0.) { vec2 d = (u - lab.xy) * vec2(res.x / res.y, 1.); c *= 1. - .35 * exp(-dot(d, d) / (lab.z * lab.z)); } o = vec4(c, alf); }`;

const m0 = T => T.replace('precision highp float;', '#define MAT 0\nprecision highp float;');   // para los programas que no pintan ninguna materia
const alt = (y, x, inc) => { const k = lim((y + 0.115) / 0.055); return y + inc * x * k * k * (3 - 2 * k); };
const RES = 12, LAM = 6;   // bytes por punto; copias como mucho
export class Doble {
  // capa: sin hilo ni cámara, solo para dibujar lo de «Dentro» encima de otro preset (capa-dentro.js)
  constructor(gl, R, capa) { this.gl = gl; this.R = R; this.C = new Compas(); this.mu = new Multitud(); this.cen = [0, 0, 0]; this.G = new Map(); this.an = []; this.libres = []; this.ret = 60; this.nc = 0; this.uT = 0; this.vN = -1; this.fase = 0; this.on = 9; this.calma = 0; this.ten = 0; this.drop = 0; this.rod = []; this.gol = -9; this.nd = 0; this.kn = 0; this.sem = 0; this.r = dado(Date.now() & 65535); this.pide = 0; this.sin = 9; this.vao = gl.createVertexArray(); this.pp = {}; this.cara = 0; if (!capa) this.ps = compile(gl, m0(VSS), FSS); this.sms = []; if (!capa) this.pf = compile(gl, FULLSCREEN_VS, FONDO); this.nada = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.nada); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }
  // el programa justo para lo que se va a pintar
  prog(mat, corta, cam, multi) { const k = mat + (mat === 5 ? 'k' + this.cara : '') + (corta ? 'c' : '') + (cam ? 'v' : '') + (multi ? 'm' : ''), con = T => (mat === 5 ? T.replace('//@CARA@', () => carasGL(this.cara) + LUZ_GL) : T).replace('precision highp float;', `#define MAT ${mat}\n${corta ? '#define CORTA\n' : ''}${cam ? '#define CON_CAM\n' : ''}${multi ? '#define MULTI\n' : ''}precision highp float;`); return this.pp[k] ||= compile(this.gl, con(VS), con(FS)); }
  progA(mat, cam) { const G = mat === 5 ? FS.replace('//@CARA@', () => carasGL(this.cara) + LUZ_GL) : FS; return this.pp['a' + mat + (mat === 5 ? 'k' + this.cara : '') + (cam ? 'v' : '')] ||= compile(this.gl, VSA.replace('precision highp float;', `#define MAT ${mat}\nprecision highp float;`), G.replace('precision highp float;', `#define MAT ${mat}\n#define ATLAS\n${cam ? '#define CON_CAM\n' : ''}precision highp float;`)); }
  progD(corta, multi, hue) { const con = T => T.replace('precision highp float;', `#define MAT 0\n${hue ? '#define HUECO\n' : ''}${corta ? '#define CORTA\n' : ''}${multi ? '#define MULTI\n' : ''}precision highp float;`); return this.pp['d' + (corta ? 'c' : '') + (multi ? 'm' : '') + (hue ? 'h' : '')] ||= compile(this.gl, con(VS), con(FSD)); }
  progK() { return this.pp.careta ||= compile(this.gl, m0(VS), FSD.replace('precision highp float;', '#define ALA\n#define CARETA\nprecision highp float;')); }
  progL() { return this.pp.huella ||= compile(this.gl, m0(huellaVS(COMUN, VERT, ESC)), m0(huellaFS(COMUN))); }
  progH() { return this.pp.hoja ||= compile(this.gl, m0(VS), FSD.replace('precision highp float;', '#define ALA\nprecision highp float;')); }
  atrib(x, y) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, x.b); gl.vertexAttribPointer(0, 3, gl.SHORT, true, RES, 0); gl.vertexAttribPointer(1, 2, gl.SHORT, true, RES, 8); gl.bindBuffer(gl.ARRAY_BUFFER, y.b); gl.vertexAttribPointer(2, 3, gl.SHORT, true, RES, 0); gl.vertexAttribPointer(3, 2, gl.SHORT, true, RES, 8); }
  recuerda() { return { sem: this.sem }; }
  cierra() { this.h?.cierra(); this.h = null; this.pi?.cierra(); }
  status() { const h = this.h; return !h || h.state === 'mal' ? (h ? 'No arranca el detector de caras' + (h.err ? ': ' + h.err.message : '') : 'Cargando…') : h.state !== 'ready' ? 'Cargando la cabeza y el detector… ' + Math.round((h.prog || 0) * 100) + ' %' : h.faceState === 'error' ? 'No ha llegado el detector de caras: cabeza inventada' : !this.hay ? 'Sin cámara: cabeza inventada' : this.caras ? (this.caras > 1 ? this.caras + ' caras' : 'Cara encontrada') + ` · ${Math.round(h.ms || 0)} ms` : 'Busca una cara: ponte delante de la cámara'; }
  // otra cara trae otra malla, con más o menos puntos: la de ahora sigue viéndose hasta que llega el primer resultado calculado con la nueva
  llegaMolde(f) { if (!this.f) this.monta(f); else this.fp = f; }
  estrena() { const gl = this.gl; for (const G of this.G.values()) { for (const q of G.L) this.libres.push(q.b); G.L = []; } for (const b of [this.bs, ...(this.bm || []), this.bn]) gl.deleteBuffer(b); gl.deleteVertexArray(this.vao); gl.deleteVertexArray(this.vam); this.vao = gl.createVertexArray(); for (const S of this.sms) if (S) S.u = null; this.uAct = null; this.monta(this.fp); this.fp = null; }
  // la malla que no cambia: triángulos, forma en reposo, cuello, luz ambiente y materia
  monta(f) { const m = this.R.mem; (m ? g => m.con(this.nom || 'doble', g) : g => g())(() => { const gl = this.gl; this.f = f; this.bs = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bs); gl.bufferData(gl.ARRAY_BUFFER, f.b, gl.STATIC_DRAW); this.bi = gl.createBuffer(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, f.ix, gl.STATIC_DRAW); this.bl = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bl); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, f.li, gl.STATIC_DRAW); for (const v of [this.vao, this.vam = gl.createVertexArray()]) { gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, this.bs); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.SHORT, true, RES, 0); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 4, gl.UNSIGNED_BYTE, true, RES, 8); for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i); } for (let i = 6; i < 10; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
    // la multitud: sus dos mallas pequeñas y dónde va cada cabeza
    this.bm = [this.bi, this.bl, ...[f.mi, f.mn].map(x => { const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, x, gl.STATIC_DRAW); return b; })]; this.nm = [f.ix, f.li, f.mi, f.mn].map(x => x.length); this.bn = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bn); gl.bufferData(gl.ARRAY_BUFFER, TOPE * 64, gl.DYNAMIC_DRAW); const p = new Int16Array(f.b); this.yR = Float32Array.from({ length: f.n }, (_, i) => p[i * 6 + 1] / 32767 * ESC); this.xR = Float32Array.from({ length: f.n }, (_, i) => p[i * 6] / 32767 * ESC); this.rk = ''; const ey = f.ojos[0][1] * 100, w = i => p[i * 6 + 3] / 32767; this.mar = Object.entries(MARCAS).map(([k, m]) => { let b = -1, mv = 1e9; for (let i = 0; i < f.nb; i++) { const x = p[i * 6] / 32767 * ESC, z = p[i * 6 + 2] / 32767 * ESC - Z0, d = Math.hypot(Math.atan2(x, z) * 10 - m[0], p[i * 6 + 1] / 32767 * ESC * 100 - ey - m[1]) - Math.hypot(x, z) * 30; if (d < mv) { mv = d; b = i; } } return { k, i: b, cu: Math.max(0, w(b)) }; }); this.iT = this.yR.indexOf(Math.max(...this.yR)); const an = this.anc = new Float32Array(24); this.yW = [f.y[0] * 100 + 6, f.y[1] * 100]; for (let i = 0; i < f.nb; i++) { if (w(i) > 0.5) continue; const k = Math.round((p[i * 6 + 1] / 32767 * ESC * 100 - this.yW[0]) / (this.yW[1] - this.yW[0]) * 23); if (k >= 0 && k < 24 && p[i * 6 + 2] / 32767 * ESC > -0.02) an[k] = Math.max(an[k], Math.abs(p[i * 6]) / 32767 * ESC * 100 * 0.97); } }); }
  mete(q, W, H) { const g = this.gl, m = this.R.mem; (m ? f => m.con('doble', f) : f => f())(() => { if (this.fp && q.ver === this.fp.ver) this.estrena(); if (q.ver !== undefined && q.ver !== this.f.ver) return; let P = this.G.get(q.id); if (!P) this.G.set(q.id, P = { id: q.id, L: [], v: 0, man: !!q.man }); const b = this.libres.pop() || g.createBuffer(); g.bindVertexArray(null); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, q.buf, g.DYNAMIC_DRAW); const V = new Int16Array(q.buf.buffer || q.buf), lm = this.mar ? this.mar.map(m => [V[m.i * 6] / 32767 * ESC, V[m.i * 6 + 1] / 32767 * ESC, V[m.i * 6 + 2] / 32767 * ESC]) : null; P.L.push({ lm, tope: V[(this.iT || 0) * 6 + 1] / 32767 * ESC, ts: q.ts, b, A: q.A, B: q.B, t: q.t, fx: q.f / W, fy: q.f / H, boca: q.boca }); P.ult = performance.now(); }); }
  llega(d) { const n = performance.now(); this.caras = d.caras; this.dbg = d.err; if (d.gente.length) { const r = n - d.gente[0].ts + 6; this.ret = Math.min(900, r > this.ret ? this.ret + (r - this.ret) * 0.5 : this.ret + (r - this.ret) * 0.04); } for (const q of d.gente) this.mete(q, d.W, d.H); }
  posado(d) { this.pide = 0; this.mete(d.q, d.W, d.H); }
  // ---------- el anillo de imágenes ----------
  guarda(vw, vh, now, W, H) { const gl = this.gl, R = this.R, k = Math.min(1, 1280 / Math.max(vw, vh), Math.max(0.5, Math.max(W / vw, H / vh))), w = Math.max(2, Math.round(vw * k)), h = Math.max(2, Math.round(vh * k)), tope = Math.min(10, 3 + Math.ceil(this.ret / 30)); if (this.an.length && (this.an[0].w !== w || this.an[0].h !== h)) this.vacia(); let s = this.an.length < tope ? null : this.an.reduce((a, b) => b.ts < a.ts ? b : a); if (!s) { const t = gl.createTexture(), lv = Math.min(8, Math.floor(Math.log2(Math.max(w, h))) + 1); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, lv, gl.RGBA8, w, h); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); this.an.push(s = { t, fb, w, h }); }
    if (!this.pc) this.pc = compile(gl, FULLSCREEN_VS, COMUN + 'uniform sampler2D T; uniform vec2 res; out vec4 o; void main(){ o = vec4(texture(T, gl_FragCoord.xy / res).rgb, 1.); }'); gl.useProgram(this.pc.p); gl.disable(gl.BLEND); R.bind(0, R.video, this.pc.u.T); gl.uniform2f(this.pc.u.res, w, h); gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, s.fb); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); s.ts = now; s.mip = false; return s; }
  vacia() { for (const s of this.an) { this.gl.deleteTexture(s.t); this.gl.deleteFramebuffer(s.fb); } this.an = []; }
  // la cabeza en un instante: entre los dos resultados que lo rodean
  en(P, ts) { const L = P.L; if (!L.length) return null; let b = L.findIndex(q => q.ts >= ts); if (b < 0) b = L.length - 1; const y = L[b], x = L[Math.max(0, b - 1)], k = y === x || y.ts === x.ts ? 1 : lim((ts - x.ts) / (y.ts - x.ts)); const cruza = y.ts - x.ts > 900, u = cruza ? 1 : k, gira = (A, B) => { const r = loga(mm(B, tras(A))); return mm(expo(r[0] * u, r[1] * u, r[2] * u), A); }; return { x: cruza ? y : x, y, k: u, A: u > 0.999 ? y.A : gira(x.A, y.A), B: u > 0.999 ? y.B : gira(x.B, y.B), t: y.t.map((q, i) => x.t[i] + (q - x.t[i]) * u), fx: y.fx, fy: y.fy, boca: x.boca + (y.boca - x.boca) * u }; }
  limpia(td, atras) { for (const [id, P] of this.G) { while (P.L.length > 2 && P.L[1].ts < td - atras - 40) this.libres.push(P.L.shift().b); if (P.v <= 0 && performance.now() - P.ult > 1500) { for (const q of P.L) this.libres.push(q.b); this.G.delete(id); } } while (this.libres.length > 12) this.gl.deleteBuffer(this.libres.pop()); }
  // ---------- rodajas ----------
  // cada triángulo va a las rodajas que pisa: así no se dibuja la cabeza entera una vez por rodaja
  parte(n, inc, y0, y1) { const k = [n, inc.toFixed(3), y0.toFixed(3)].join(); if (k === this.rk) return; this.rk = k; const al = (y1 - y0) / n, corta = I => { const L = Array.from({ length: n }, () => []); for (let t = 0; t < I.length; t += 3) { const h = [0, 1, 2].map(j => alt(this.yR[I[t + j]], this.xR[I[t + j]], inc)), a = lim(Math.floor((Math.min(...h) - y0) / al), 0, n - 1), b = lim(Math.floor((Math.max(...h) - y0) / al), 0, n - 1); for (let i = a; i <= b; i++) L[i].push(I[t], I[t + 1], I[t + 2]); } return L; }, o = []; [this.tr, this.trl] = [this.f.ix, this.f.li].map(I => corta(I).map(l => { const d = { o: o.length * 2, n: l.length }; for (const v of l) o.push(v); return d; })); const gl = this.gl; this.br ||= gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.br); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, Uint16Array.from(o), gl.DYNAMIC_DRAW); this.rod = Array.from({ length: n }, (_, i) => this.rod[i] || { x: 0, v: 0, a: 0, w: 0, s: 0, u: 0 }); }
  muelles(P, n, dt, t) { const C = this.C, am = P.dlAbre ?? 0, ex = this.drop, te = this.ten; this.rod.forEach((q, i) => { const h = (i + 0.5) / n, pie = i ? 1 : 0.12, e = h < 0.34 ? C.b[0] : h < 0.67 ? C.b[1] : C.b[2], tg = this.gol + i * 0.03; if (t >= tg && this.gol > 0 && q.g !== this.gol) { q.g = this.gol; const f = (0.55 + 0.9 * e) * (P.dlGolpe ?? 1), s = (i % 2 ? 1 : -1) * (0.6 + 0.8 * this.azar(i, this.kn)); q.v += s * f * am * 1.1 * pie; q.w += pie * s * f * (P.dlTuerce ?? 0.5) * am * 7; q.u += f * am * 0.42; } const ab = ex * (P.dlDrop ?? 1), xo = ab * 0.075 * (this.azar(i, 3 + this.nd) - 0.5) * 2, ao = ab * 1.9 * (this.azar(i, 5 + this.nd) - 0.5) + (P.dlTuerce ?? 0.5) * am * 0.5 * Math.sin(this.fase * 0.35 + i * 0.55) * (0.35 + e), xp = xo * pie, ap = ao * pie, K = 170 * (1 + 2 * te), z = 11 + 10 * te; q.v += ((xp - q.x) * K - q.v * z) * dt; q.x += q.v * dt; q.w += ((ap - q.a) * K * 0.55 - q.w * z * 0.8) * dt; q.a += q.w * dt; q.u += ((0 - q.s) * K - q.u * z) * dt; q.s = Math.max(-0.006, q.s + q.u * dt); }); }
  azar(i, s) { const x = Math.sin(i * 12.9898 + s * 78.233 + 1.7) * 43758.5453; return x - Math.floor(x); }
  estalla() { if (this.drop > 0.6) return; this.drop = 1; this.on = 0; this.nd = (this.nd || 0) + 1; if (this.camb) this.sem++; }

  // ---------- lo que rodea a «Dentro»: perfiles, franjas que se salen, la cabeza transparente, las barras y el detector ----------
  alrededor(D, o) { const gl = this.gl, { P, C, dt, W, H, vivos, U, tm, tam, mir } = o, R = D.R; if (!vivos.length || o.solo < 0.02) { o.fondo(); return; }
    const otra = (p, q, esc, ang, li) => { gl.useProgram(p.p); U(p, 'pr', o.zoom(q)); U(p, 'A', tm(q.A)); U(p, 'B', tm(q.B)); U(p, 'G', tm(o.Gr)); U(p, 'T', q.t); U(p, 'Td', ang ? [o.Td[0], o.Td[1], o.Td[2] - 0.040] : o.Td); U(p, 'k', q.k); U(p, 'tam', tam * esc); U(p, 'mir', mir); U(p, 'eje', o.eje); U(p, 'rod', [Math.sign(ang) * 0.030, 0, 0, ang]); U(p, 'cor', [0, 0, 0, 0]); U(p, 'vis', [9, -9, 0, 0]); o.ata(q.x, q.y, li); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, li ? this.bl : this.bi); gl.drawElements(gl.TRIANGLES, (li ? this.f.li : this.f.ix).length, gl.UNSIGNED_SHORT, 0); };
    const ge = this.ges, z0 = vivos[0], pinG = p => { gl.useProgram(p.p); o.ponD(p, 0); U(p, 'pr', o.zoom(z0.q)); U(p, 'A', tm(z0.q.A)); U(p, 'B', tm(z0.q.B)); U(p, 'G', tm(o.Gr)); U(p, 'T', z0.q.t); U(p, 'Td', o.Td); U(p, 'k', z0.q.k); U(p, 'tam', tam); U(p, 'mir', mir); U(p, 'cor', [0, 0, 0, 0]); U(p, 'vis', [9, -9, 0, 0]); U(p, 'eje', [0, 0.004]); U(p, 'rod', [0, 0, 0, 0]); U(p, 'apaga', z0.G.v * (P.dlBri ?? 1)); }, maG = li => { o.ata(z0.q.x, z0.q.y, li); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, li ? this.bl : this.bi); gl.drawElements(gl.TRIANGLES, li ? this.f.li.length : this.f.nib ?? this.f.ix.length, gl.UNSIGNED_SHORT, 0); };
    gl.enable(gl.DEPTH_TEST); vivos.forEach(({ G, q }, i) => { if (R.per) { const p = this.pp.dc || this.progD(true, false); gl.useProgram(p.p); o.ponD(p, i); U(p, 'cuanto', 0); U(p, 'apaga', G.v * 1.35); gl.disable(gl.CULL_FACE); U(p, 'cuello', 1); for (const a of [-1, 1]) otra(p, q, 0.985, a * (1.32 + 0.06 * Math.sin(this.fase * 0.3 + a) + 0.10 * C.g), true); U(p, 'cuello', 0); }
      if (R.ala && !i) { const p = this.progH(), jn = this.jan, oj = this.f.ojos[0], rO = Math.hypot(oj[0], oj[2] - Z0) + 0.0075; gl.useProgram(p.p); o.ponD(p, 0); U(p, 'pr', o.zoom(q)); U(p, 'A', tm(q.A)); U(p, 'B', tm(q.B)); U(p, 'G', tm(o.Gr)); U(p, 'T', q.t); U(p, 'Td', o.Td); U(p, 'k', q.k); U(p, 'tam', tam); U(p, 'mir', mir); U(p, 'cor', [0, 0, 0, 0]); U(p, 'vis', [9, -9, 0, 0]); gl.disable(gl.CULL_FACE); jn.L.forEach((h, j) => { const e = jn.hoja(h, P, C); if (e.e > 4 || e.e < -0.2) return; gl.uniform4fv(p.ls.Z, h.Z); gl.uniform4fv(p.ls.Y, h.Y); U(p, 'apaga', G.v * (P.dlBri ?? 1)); for (const a of [-1, 1]) { U(p, 'eje', [a * 0.070, 0.004]); U(p, 'ala', [a, e.luz, rO, h.n % 2]); U(p, 'rod', [a * e.x, 0, e.z, a * e.ang]); const li = e.e > 1.3; o.ata(q.x, q.y, li); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, li ? this.bl : this.bi); gl.drawElements(gl.TRIANGLES, li ? this.f.li.length : this.f.nib ?? this.f.ix.length, gl.UNSIGNED_SHORT, 0); } }); }
      if (o.gk && !i) { const pon = pinG, malla = maG;
        if (o.gk === 'careta') { const oj = this.f.ojos[0], rO = Math.hypot(oj[0], oj[2] - Z0) + 0.0075, L = ge.caretas(P); if (L.length) { const p = this.progK(); pon(p); gl.disable(gl.CULL_FACE); for (const c of L) { const Zs = ge.Zs[c.n]; if (Zs) gl.uniform4fv(p.ls.Z, Zs); U(p, 'ala', [1, c.luz, rO, 1]); U(p, 'rod', [c.x, c.y, c.z, c.a]); malla(c.n > 1); } } }
        else if (o.gk !== 'huella') ge.pinta({ RA: this.gm.RA, yy: this.gm.yy, barba: this.gm.ba, U, pon }); }
      if (R.sale && (P.dlDenS ?? 1) > 0.01) { const p = this.pw ||= compile(gl, VSW, FSW); gl.useProgram(p.p); gl.bindVertexArray(null); o.ponD(p, i); U(p, 'pr', o.zoom(q)); U(p, 'A', tm(q.A)); U(p, 'G', tm(o.Gr)); U(p, 'T', q.t); U(p, 'Td', o.Td); U(p, 'tam', tam); U(p, 'mir', mir); U(p, 'yy', this.yW); U(p, 'bajo', C.b[0]); gl.uniform1fv(p.an ??= gl.getUniformLocation(p.p, 'an'), this.anc); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } });
    o.fondo();
    // las líneas van sumadas sobre lo que haya detrás: después del fondo
    if (o.gk === 'huella') { const p = this.progL(); pinG(p); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); for (const c of ge.capas(P)) { U(p, 'cap', [c.e, c.d, 1.05 * Math.max(1, H / 900), c.n]); U(p, 'apaga', z0.G.v * (P.dlBri ?? 1) * c.luz); maG(true); } gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); }
    if (R.cas) { const p = this.pg ||= compile(gl, VS.replace('precision highp float;', '#define MAT 0\nprecision highp float;'), FSG); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); for (const { G, q } of vivos) { gl.useProgram(p.p); U(p, 'apaga', G.v); otra(p, q, 1.085 + 0.02 * C.b[0], 0, true); } gl.cullFace(gl.BACK); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true); }
    // la cara más cercana lleva el detector
    const cant = P.dlDenD ?? 1, { G, q } = vivos[0], pr = o.zoom(q), Gv = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]], pone = (p, cu = 0) => { const X = q.A.map((a, i) => a * (1 - cu) + q.B[i] * cu), t = mez(tam, 1, cu), v = Gv(o.Gr, Gv(X, p.map(x => x * t))); return [v[0] + q.t[0] + o.Td[0], v[1] + q.t[1] + o.Td[1], v[2] + q.t[2] + o.Td[2]]; }, pan = v => [(0.5 + 0.5 * pr[0] * v[0] * mir / -v[2]) * W, (0.5 + 0.5 * pr[1] * v[1] / -v[2]) * H], cen = pone([0, 0.09, Z0]), e = pr[1] * H / 2 / -cen[2] * 0.01 * tam, M = {};
    const a = q.x.lm, b = q.y.lm; if (a && b) this.mar.forEach((m, i) => { const v = pone(a[i].map((x, j) => x + (b[i][j] - x) * q.k), m.cu), d = [v[0] - cen[0], v[1] - cen[1], v[2] - cen[2]], z = -(d[0] * v[0] + d[2] * v[2]) / (Math.hypot(d[0], d[2]) * Math.hypot(v[0], v[2]) || 1); M[m.k] = [...pan(v), m.cu > 0.5 ? 1 : z]; });
    const T = this.det ||= new Detector(gl); T.paso(D.rec, cant > 0.01 ? M : {}, e, W, H, { dt, C, cant: cant * G.v, seg: G.man ? 0.8 : 0.95, w: this.jan ? this.jan.w : 0, yaw: Math.atan2(q.A[2], q.A[8]) * 57.3, pit: Math.asin(Math.max(-1, Math.min(1, -q.A[5]))) * 57.3 });
    const ey = D.oj_[1], pt = (x, y) => pan(pone([x * 0.0085, (ey + y) * 0.01, 0.118])), L = D.barras(P, C, dt).map(([x0, x1, y0, y1, c, al]) => { const p = pt(x0, y0), u = pt(x1, y0), v = pt(x0, y1); return [p[0], p[1], u[0] - p[0], u[1] - p[1], v[0] - p[0], v[1] - p[1], c, al * G.v]; }); if (L.length) { const n = T.n, F = T.F.slice(0, n * 14); T.n = 0; T.barras(L); T.F.set(F, T.n * 14); T.n += n; } T.dibuja(W, H); }

  // ---------- destinos ----------
  dest(W, H) { const gl = this.gl, ju = self.__justo || 0, ca = this.nom === 'capadentro', n = Math.min(ca ? ju ? 0 : 2 : ju > 1 ? 0 : ju || W * H > 1.25e6 ? 2 : 4, this.mx ??= gl.getParameter(gl.MAX_SAMPLES)), k = W + 'x' + H + ':' + n; if (this.dk === k) return this.fm; if (this.fm) { gl.deleteFramebuffer(this.fm.fb); gl.deleteRenderbuffer(this.fm.c); gl.deleteRenderbuffer(this.fm.d); } this.dk = k; const c = gl.createRenderbuffer(), d = gl.createRenderbuffer(), fb = gl.createFramebuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, W, H); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, ca ? gl.DEPTH_COMPONENT16 : gl.DEPTH_COMPONENT24, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); gl.bindRenderbuffer(gl.RENDERBUFFER, null); return this.fm = { fb, c, d }; }
  sombra(i) { if (this.sms[i]) return this.sms[i]; const gl = this.gl, S = 1024, t = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, S, S); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return this.sms[i] = { t, fb, S }; }

  draw(P, W, H, t, out) { const gl = this.gl, R = this.R, now = performance.now(), src = P.srcEl, C = this.C.paso(t, P.lv, 1, [P.dlGrave ?? 1, P.dlMedio ?? 1, P.dlAgudo ?? 1]), dt = C.dt, g = P.dlGolpe ?? 1, vel = P.dlVel ?? 1, sg = (now - (this.nt || now)) / 1000; this.nt = now;
    const vw = src ? src.videoWidth || src.naturalWidth || src.width || 0 : 0, vh = src ? src.videoHeight || src.naturalHeight || src.height || 0 : 0, hay = this.hay = vw > 1 && vh > 1 && !(src.readyState < 2), mir = hay && P.mirror ? -1 : 1, nc = Math.round(lim(P.dlCaras ?? 2, 1, 4));
    // ---- el hilo
    let h = this.h; if (h && this.nc !== nc) { this.nc = nc; h.op.cara = nc; if (h.state === 'ready') h.manda(h.dlg); } if (!h) { this.nc = nc; h = this.h = new Hilo(nc, this); } h.uso = now; if (h.state === 'off') h.init(1, false); h.vigila(now); if (h.faceState === 'error' && hay && now - (this.tR ||= now) > 20000) { this.tR = now; h.manda(h.dlg); }
    const quien = Math.round(lim(P.dlCara ?? 0, 0, NCARAS - 1)); this.cara = this.f ? this.f.cara : quien;   // quien: la cara pedida (caras.js); cara: la que ya está puesta
    const mat0 = Math.round(P.dlMat ?? 0), mat = this.cara && (P.dlPint ?? 1) > 0.5 ? 5 : mat0, camL = P.dlCam ?? 0.85, acto = (P.dlEsc || 0) > 7.5, conDet = !acto && mat !== 3 && !this.cara && ((P.dlDet ?? 1) > 0.01 || (mat === 0 || mat === 4) && (P.dlTinta ?? 0.35) > 0.01) && (P.dlOtra ?? 0) < 0.99; if (!acto) { this.prog(mat, true, conDet); this.prog(mat, false, conDet); }   // los programas se preparan mientras carga la cabeza, no cuando ya se está viendo
    if (!this.f) { R.aguarda(out, W, H, h.state === 'mal'); return; }
    // ---- música: tensión y drop, luz y reloj
    const [bg, bm, ba] = C.b; if (C.musica && bg < 0.16 && bm + ba > 0.12) this.calma += dt; else if (bg > 0.35) { if (this.calma > 2.6 && C.g > 0.5) this.estalla(); this.calma = 0; } const est = P.dirEst; let Te = lim((this.calma - 1.8) / 5); if (est) { Te = est === 'subida' ? 0.35 + 0.65 * (P.dirU || 0) : est === 'hueco' ? 1 : 0; if (est === 'estallido' && this.uE !== est) this.estalla(); this.uE = est; } if (P.dlTiro !== this.uTi) { if (this.uTi !== undefined) this.estalla(); this.uTi = P.dlTiro; }
    this.ten += (Te - this.ten) * dt * (Te > this.ten ? 1.2 : 7); this.drop *= Math.exp(-dt / 1.5); if (this.drop < 0.004) this.drop = 0; this.on += dt; this.fase = (this.fase + dt * vel * (0.5 + 1.6 * bg + 0.7 * bm)) % 6283; this.kn = C.kn; if (C.fuerte && g > 0) { this.gol = t; if (C.kn % 2 === 0 || this.on > 0.8) this.on = 0; } this.camb = (P.dlOtra ?? 0) > 0.05; const cu = Math.round(P.dlCada ?? 0); if (this.camb && cu && C.fuerte && C.kn % (cu * 4) === 0) this.sem++;
    // ---- la imagen de ahora entra en el anillo y, si el hilo está libre, se le manda
    const foto = this.foto = (P.dlFoto ?? 0) > 0.5 && !(!acto && (Math.round(P.dlDen || 0) || mat === 5)), usaCam = hay && (foto || !acto && (camL > 0.003 || conDet || mat === 1 || mat === 2)), mips = foto || conDet || mat === 1 || mat === 2 || (P.dlCamBor ?? 0) > 0.01;
    const op = { cara: quien, cari: P.dlCari ?? 1, ges: P.dlGesto ?? 1, otra: Math.max(P.dlOtra ?? 0, acto && this.act ? this.act.otra : 0), sem: (P.dlSem || 0) * 7 + this.sem }; if (hay) { if (R.vidN !== this.vN) { this.vN = R.vidN; if (usaCam) this.guarda(vw, vh, now, W, H); else if (this.an.length) this.vacia(); if (h.face && h.puede()) h.manda1(src, now, op); } this.sin = this.caras ? 0 : this.sin + sg; } else { this.sin = 9; this.caras = 0; }
    // ---- nadie delante: la cabeza inventada
    const sola = (P.dlSola ?? 1) > 0.5 && this.sin > 1.6; if (sola && h.w && !this.pide && now - (this.tm || 0) > 24) { this.pide = now; h.w.postMessage({ tipo: 'posa', ts: now, W: hay ? vw : W, H: hay ? vh : H, lv: [bg, bm, ba, C.g > 0.8 ? 1 : 0], dt: (now - (this.tm || now - 30)) / 1000, op }); this.tm = now; } if (this.pide && now - this.pide > 1500) this.pide = 0;
    // ---- qué instante se enseña
    const conCara = [...this.G.values()].some(q => !q.man), rt = conCara ? this.ret : 0; this.rv = (this.rv ?? 0) + lim(rt - (this.rv ?? 0), -sg * 160, sg * 260); const td = now - this.rv; let im = null; for (const s of this.an) if (s.ts <= td + 4 && (!im || s.ts > im.ts)) im = s; if (!im) for (const s of this.an) if (!im || s.ts < im.ts) im = s; if (!hay) im = null; const ti = im ? im.ts : td; if (im && mips && !im.mip) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, im.t); gl.generateMipmap(gl.TEXTURE_2D); im.mip = true; } if (im && im.fi !== mips) { im.fi = mips; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, im.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); }
    const eA = Math.round(P.dlEsc || 0), ju = self.__justo || 0, mu = this.mu, nE = Math.round(P.dlEsc || 0) || mu.hay ? 0 : Math.min(Math.round(P.dlEco ?? 0), ju > 1 ? 1 : ju ? 3 : LAM), dE = (P.dlEcoT ?? 0.18) * 1000, vivos = []; for (const G of this.G.values()) { const ok = G.man ? sola : now - G.ult < Math.max(420, this.ret * 1.6); G.v = lim(G.v + (ok ? sg * 1.7 : -sg * 2.6)); if (G.v <= 0) continue; const q = this.en(G, G.man ? now - 55 : ti); if (q) vivos.push({ G, q }); }
    // ---- fondo
    const F = this.dest(W, H), fit = hay ? R.coverFit(W, H) : [0, 0, 1, 1]; gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.colorMask(true, true, true, true); gl.depthMask(true);
    const pal = (DL_PALS[Object.keys(DL_PALS)[Math.round(P.dlPal ?? 0)]] || DL_PALS.Estudio).map(hex);
    // ---- luces: la principal pasea despacio y la empujan los graves; el contraluz va por el otro lado
    const la = ((P.dlLuzA ?? -80) + 22 * (P.dlPasea ?? 1) * Math.sin(this.fase * 0.23)) / 57.3, le = 0.52 + 0.16 * Math.sin(this.fase * 0.17 + 1), Lk = [Math.sin(la) * Math.cos(le), Math.sin(le), Math.cos(la) * Math.cos(le)], lr = la + 2.55 + 0.25 * Math.sin(this.fase * 0.31), Lr = [Math.sin(lr) * 0.95, 0.12, Math.cos(lr) * 0.95 + 0.35], nr = Math.hypot(...Lr); Lr.forEach((x, i) => { Lr[i] = x / nr; });
    const lk = (P.dlLuz ?? 1) * (0.66 + 0.62 * bg + 0.45 * C.g * g + 1.1 * this.drop) * (1 - 0.72 * this.ten), co = (P.dlContra ?? 1) * (0.62 + 1.1 * ba + 0.8 * this.drop), Lx = [Lk[2], 0, -Lk[0]], lx = Math.hypot(...Lx); Lx.forEach((x, i) => { Lx[i] = x / lx; }); const Ly = [Lk[1] * Lx[2] - Lk[2] * Lx[1], Lk[2] * Lx[0] - Lk[0] * Lx[2], Lk[0] * Lx[1] - Lk[1] * Lx[0]], Lm = [...Lx, ...Ly, ...Lk];
    // ---- rodajas
    const [y0, y1] = this.f.y, nR = Math.round(P.dlRod ?? 0), corta = nR > 1 && ((P.dlAbre ?? 0) > 0.01 || (P.dlSep ?? 0) > 0.01), inc = Math.tan((P.dlInc ?? 0) / 57.3), yB = mez(y1 * 0.02 - 0.005, y0 + 0.004, P.dlBusto ?? 1); if (corta) { const m = Math.abs(inc) * 0.09; this.parte(nR, inc, -0.075 - m, y1 + m + 0.001); this.muelles(P, nR, Math.min(dt, 0.033), t); }
    this.gd = (this.gd || 0) + ((sola && this.ugk && this.ugk !== 'careta' ? (this.ugk === 'huella' ? -0.10 : -0.16) : 0) - (this.gd || 0)) * Math.min(1, dt * 2.5);   // la cabeza sin nadie enseña el lado que se rompe
    const gy = this.gd + (P.gYaw || 0) / 57.3 + (P.dlGiro ? this.fase * 0.4 * P.dlGiro : 0), gp = (P.gPit || 0) / 57.3, Gr = mm(expo(0, gy * mir, 0), expo(gp, 0, 0)), tam = (P.dlTam ?? 1) * (1 + 0.05 * C.g * g * (P.dlLate ?? 0.4) + 0.12 * this.drop * (P.dlLate ?? 0.4)), dentro = (P.dlDentro ?? 1) * (0.35 + 1.5 * bg + 1.1 * C.g * g + 1.8 * this.drop), eje = [0, 0.03];
    const tm = A => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]], U = (p, k, v) => { const l = p.u[k]; if (l == null) return; if (typeof v === 'number') gl.uniform1f(l, v); else if (v.length === 9) gl.uniformMatrix3fv(l, false, v); else gl['uniform' + v.length + 'fv'](l, v); };
    const ata = (x, y, li) => { gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, corta ? this.br : li ? this.bl : this.bi); this.atrib(x, y); };
    const sep = P.dlSep ?? 0, pinta = (p, q, v, Td, li) => { U(p, 'A', tm(q.A)); U(p, 'B', tm(q.B)); U(p, 'G', tm(Gr)); U(p, 'T', q.t); U(p, 'Td', Td); U(p, 'k', q.k); U(p, 'tam', tam); U(p, 'mir', mir); U(p, 'eje', eje); U(p, 'vis', [mez(y0, y1 + 0.02, v < 1 ? 1 - Math.pow(1 - v, 2) : 1), yB, v < 1 ? 1 : 0, 0]); ata(q.x, q.y, li);
      if (!corta) { U(p, 'rod', [0, 0, 0, 0]); U(p, 'cor', [0, 0, 0, 0]); gl.drawElements(gl.TRIANGLES, (li ? this.f.li : this.f.ix).length, gl.UNSIGNED_SHORT, 0); return; } const m = Math.abs(inc) * 0.09, a = -0.075 - m, al = (y1 + m + 0.001 - a) / nR; const paso = (r, i) => i ? Math.max(0, r.s) * 0.16 + sep * al * 0.55 : 0; let sube = -0.38 * this.rod.reduce((s, r, i) => s + paso(r, i), 0); this.rod.forEach((r, i) => { sube += paso(r, i); const d = (li ? this.trl : this.tr)[i]; if (!d.n) return; U(p, 'rod', [r.x, sube, r.x * 0.35 * (i % 3 - 1), r.a]); U(p, 'cor', [i ? a + al * i : -9, i === nR - 1 ? 9 : a + al * (i + 1), inc, 1]); gl.drawElements(gl.TRIANGLES, d.n, gl.UNSIGNED_SHORT, d.o); }); };
    // ---- cada cabeza: su sombra propia y ella
    // las cabezas de delante primero y la cámara al final: lo tapado no se pinta. Todo en una sola pasada (en un móvil, dejarla a medias para hacer una sombra obliga a guardar y volver a leer la pantalla entera)
    vivos.sort((a, b) => b.q.t[2] - a.q.t[2]); const conS = mat !== 3 && ju < 2 && vivos.length < 3 && mu.niv < 2, lleno = !corta && (P.dlBusto ?? 1) > 0.99 && Math.abs(gp) < 0.4; const lab = vivos.length && hay && !sola ? (() => { const q = vivos[0].q, w = -q.t[2]; return [0.5 + fit[2] * q.fx * q.t[0] * mir / w, 0.5 + fit[3] * q.fy * (q.t[1] - 0.09) / w, 0.13 * q.fy * fit[3] / w * tam, 1]; })() : [0, 0, 1, 0];
    // ---- tu cara de verdad: el mapa de la piel, con la imagen y la cabeza del mismo instante (piel.js)
    if (foto && im) { const pi = this.pi ||= new Piel(gl, () => compile(gl, m0(pielVS(COMUN, VERT)), m0(pielFS(COMUN)))); this.sinP = 0; for (const { G, q } of vivos.filter(e => !e.G.man).slice(0, 2)) pi.pinta(G.id, im, im.ts, U, p => { const I = [1, 0, 0, 0, 1, 0, 0, 0, 1], a = q.A, n = [a[1] * 0.09 + a[2] * 0.09, a[4] * 0.09 + a[5] * 0.09, a[7] * 0.09 + a[8] * 0.09], z = -(q.t[2] + n[2]); U(p, 'A', tm(q.A)); U(p, 'B', tm(q.B)); U(p, 'G', I); U(p, 'T', q.t); U(p, 'Td', [0, 0, 0]); U(p, 'k', q.k); U(p, 'tam', 1); U(p, 'mir', mir); U(p, 'eje', eje); U(p, 'rod', [0, 0, 0, 0]); U(p, 'foc', [q.fx, q.fy]); U(p, 'qc', [0.5 + q.fx * (q.t[0] + n[0]) / z, 0.5 - q.fy * (q.t[1] + n[1]) / z]); ata(q.x, q.y, false); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bi); gl.drawElements(gl.TRIANGLES, this.f.nib ?? this.f.ix.length, gl.UNSIGNED_SHORT, 0); }); } else if (this.pi?.M.size && ++this.sinP > 90) this.pi.cierra();
    const piel = G => foto && !G.man ? this.pi?.de(G.id) : null, ponPiel = (p, G) => { const t = piel(G); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t || this.nada); gl.uniform1i(p.u.PI ?? null, 2); U(p, 'rostro', t ? P.dlFotoA ?? 1 : 0); };
    // ---- los actos (actos.js): una escena entera con su propia cámara, su luz y su acabado. Se cargan la primera vez que se piden
    if (eA >= 8) { const conA = f => R.mem ? R.mem.con('dobleacto', f) : f(); if (this.act && (this.uAct !== this.f.ver || R.mem && R.dobleActo !== this.act)) { R.mem?.suelta('dobleActo'); this.act = this.pact = null; }   // llevan su propia cuenta de memoria: al cambiar de cara o dejar los actos se borra lo suyo sin soltar Doble
      if (!this.act) { if (!this.pact) { this.pact = import('./vigia.js').then(m => conA(() => { this.act = R.dobleActo = new m.Actos(gl, this); this.uAct = this.f.ver; }), e => { this.eact = e; console.error(e); }); } R.aguarda(out, W, H, !!this.eact); this.limpia(td, 0); return; } vivos.sort((x, y) => (x.G.man - y.G.man) || x.q.t[2] < y.q.t[2] ? 1 : -1); if (vivos.length) conA(() => this.act.dibuja(eA, { P, C, dt, W, H, t, now, ti, f: this.f, G: vivos[0].G, q: vivos[0].q, vivos, mir, pal, mat, piel: piel(vivos[0].G) || this.nada, rostro: piel(vivos[0].G) ? P.dlFotoA ?? 1 : 0, lk, co, dentro, fase: this.fase, ten: this.ten, drop: this.drop, on: this.on, im, fit, est, ts: vivos[0].G.man ? now - 55 : ti }, out)); else { gl.bindFramebuffer(gl.FRAMEBUFFER, out.fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); } this.limpia(td, this.act.atras || 0); this.uv = vivos.length; return; }
    // ---- la multitud (multitud.js): qué escena toca y, sin cámara detrás, a qué sitio de la escena va la tuya
    mu.detalle(sg, self.__meta || 60); mu.paso(P, dt, C, { ten: this.ten, drop: this.drop, est, on: this.on }, t); let Td = [0, 0, 0]; const zoom = q => [2 * fit[2] * q.fx, 2 * fit[3] * q.fy], hayM = mu.hay && vivos.length > 0; if (hayM) { const c = [0, 0, 0]; for (const { q } of vivos) { c[0] += q.t[0] * mir / vivos.length; c[1] += q.t[1] / vivos.length; c[2] -= q.t[2] / vivos.length; } const T = mu.mide(zoom(vivos[0].q), c, !(im && camL > 0.02), dt); if (T) Td = [(T[0] - c[0]) * mir, T[1] - c[1], c[2] - T[2]]; } const solo = hayM && !mu.yo ? 1 - mu.peso : 1;
    // ---- Dentro: el mapa de cada cabeza (dos como mucho) y qué le pasa ahora
    const D = !acto && Math.round(P.dlDen || 0) ? (this.den ||= new Dentro(gl)) : null; if (D) { D.paso(P, C, dt, { ten: this.ten, drop: this.drop, on: this.on }); this.dD = D.datos(P, C, this.f, this); this.sinD = 0; } else if (this.den?.M && ++this.sinD > 90) this.den.cierra();
    const gk = D && !hayM && vivos.length ? GESTO[D.rec] : null, ge = gk ? this.ges ||= new Gesto(gl) : null; this.ugk = gk; if (ge) { if (im && camL > 0.02) { const q = vivos[0].q, hw = -q.t[2] / zoom(q)[0]; ge.sitio = [hw + q.t[0], hw - q.t[0]]; } else ge.sitio = null; ge.paso(D.rec, P, C, dt, { ten: this.ten, drop: this.drop }, D); if (gk === 'careta') this.dD = D.datos(P, C, this.f, this); this.sinG = 0; } else if (this.ges?.rec && ++this.sinG > 90) this.ges.cierra();
    const jn = D && (D.R.tor || D.R.ala) && !hayM ? (this.jan ||= new Jano(gl)) : null, sinC = !(im && camL > 0.02); if ((jn || gk && gk !== 'tiras') && sinC && vivos.length) { const { q } = vivos[0], z = -q.t[2], n = Math.max(zoom(q)[0] * (gk === 'careta' ? 0.120 + 0.112 * Math.min(1.2, P.dlDenS ?? 1) : gk ? 0.120 + (gk === 'cubos' ? 0.045 : 0.022) * Math.min(1.2, P.dlDenS ?? 1) : D.R.ala ? 0.232 * (0.4 + 0.6 * Math.min(1.1, P.dlDenS ?? 1)) : 0.128) * (P.dlTam ?? 1) / 0.95, z); Td = [gk ? -ge.lado() * (0.45 + 0.55 * Math.min(1.2, P.dlDenS ?? 1)) : 0, 0, z - n]; } const dr = { ten: this.ten, drop: this.drop }; if (jn) { if (D.R.tor) jn.torno(P, C, Math.min(dt, 0.05), dr); else { if (this.uJ !== D.rec + '.' + D.uS) jn.L = []; jn.triptico(P, C, dt, dr, D); this.dD = D.datos(P, C, this.f, this); } this.uJ = D.rec + '.' + D.uS; this.sinJ = 0; } else if (this.jan?.b || this.jan?.L.length) { if (++this.sinJ > 90) this.jan.cierra(); }
    // ---- sombras propias: una imagen por cabeza, y solo se rehace si algo se ha movido (la cámara va a 30 y el dibujo a 60 o más)
    vivos.forEach((z, i) => { const q = z.q; z.sm = null; if (!conS) return; const S = z.sm = this.sombra(i), nu = !S.u || corta || z.G.v < 1 || S.id !== z.G.id || S.ti !== (z.G.man ? now : ti) || Math.abs(S.tam - tam) > 0.004 || S.gy !== gy || S.gp !== gp || now - S.en > 90 || Math.abs(S.tx - Td[0]) + Math.abs(S.ty - Td[1]) + Math.abs(S.tz - Td[2]) > 0.0015; if (!nu) return; Object.assign(S, { id: z.G.id, ti: z.G.man ? now : ti, tam, gy, gp, tx: Td[0], ty: Td[1], tz: Td[2], en: now, u: { Lm, Lc: [(q.t[0] + Td[0]) * mir, q.t[1] + Td[1] + 0.045 * tam, q.t[2] + Td[2] + 0.02, 0.185 * Math.max(1, tam) * (corta ? 1.35 + sep * 0.5 : 1)] } }); const p = this.ps; gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, S.fb); gl.viewport(0, 0, S.S, S.S); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 3); U(p, 'Lm', S.u.Lm); U(p, 'Lc', S.u.Lc); pinta(p, q, z.G.v, Td, true); gl.disable(gl.POLYGON_OFFSET_FILL); });
    const fondo = () => { gl.bindVertexArray(null); gl.disable(gl.CULL_FACE); gl.depthRange(1, 1); gl.useProgram(this.pf.p); R.bind(0, im ? im.t : this.nada, this.pf.u.V); U(this.pf, 'fit', fit); U(this.pf, 'lab', lab); U(this.pf, 'res', [W, H]); U(this.pf, 'mir', mir); U(this.pf, 'luzC', camL * (1 - 0.55 * this.ten) * (1 + 0.18 * C.g * g * camL)); U(this.pf, 'satC', P.dlCamSat ?? 1); U(this.pf, 'hay', im ? 1 : 0); U(this.pf, 'alf', contornoOn(P) ? 0 : 1); U(this.pf, 'bor', (P.dlCamBor ?? 0) * 6); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthRange(0, 1); };
    const ponD = (p, i) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, D.M[Math.min(i, D.M.length - 1)].t); gl.uniform1i(p.u.AT, 0); const d = this.dD; for (const k of ['bnd', 'ova', 'oj0', 'oj1', 'fan', 'D1', 'D2', 'lag', 'mo']) U(p, k, d[k]); p.ls ??= Object.fromEntries(['Z', 'Y', 'ed', 'K'].map(k => [k, gl.getUniformLocation(p.p, k)])); gl.uniform4fv(p.ls.Z, d.Z); gl.uniform4fv(p.ls.Y, d.Y); gl.uniform1fv(p.ls.ed, d.ed); gl.uniform3fv(p.ls.K, d.K); U(p, 'tq', d.tq); U(p, 'td', d.td); U(p, 'gol', d.gol); U(p, 'cuanto', P.dlDenA ?? 1); U(p, 'Lr', Lr); U(p, 'Lk', Lk); U(p, 'suelo', P.sinNegro ? 0.21 : 0); U(p, 'cA', pal[3]); U(p, 'apaga', P.dlBri ?? 1); };
    gl.bindFramebuffer(gl.FRAMEBUFFER, F.fb); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clearColor(0, 0, 0, contornoOn(P) ? 0 : 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.frontFace(mir > 0 ? gl.CCW : gl.CW);
    const comun = (p, q, m, sm, ve, G) => { const pr = zoom(q); R.bind(0, im ? im.t : this.nada, p.u.V); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sm ? sm.t : null); if (p.u.S != null) gl.uniform1i(p.u.S, 1); U(p, 'pr', pr); U(p, 'Lm', sm ? sm.u.Lm : Lm); U(p, 'Lc', sm ? sm.u.Lc : [0, 0, 0, 1]); U(p, 'haySom', sm ? 1 : 0); U(p, 'hayCam', ve); ponPiel(p, G); U(p, 'foc', [q.fx, q.fy]); U(p, 'vt', im ? [im.w, im.h] : [1, 1]); U(p, 'Lk', Lk); U(p, 'Lr', Lr); U(p, 'cB', pal[0]); U(p, 'cK', pal[1]); U(p, 'cR', pal[2]); U(p, 'cA', pal[3]); U(p, 'det', ve * (piel(G) ? 0.55 : 1) * (P.dlDet ?? 1) * lim(1 - Math.max(op.otra, Math.abs(op.cari - 1) * 0.35)));
      U(p, 'tin', ve * (P.dlTinta ?? 0.35) * (1 - op.otra)); U(p, 'dentro', dentro); U(p, 't', t % 1000); U(p, 'chis', (P.dlChispa ?? 0.6) * ba * (m === 0 || m === 4 ? 0.6 : 1)); U(p, 'chE', 2 ** lim(Math.floor(Math.log2(pr[1] * H / 2 * tam / -(q.t[2] + Td[2]) / 9)), 5, 11)); U(p, 'suelo', P.sinNegro ? 0.21 : 0); U(p, 'contra', co); U(p, 'anillos', P.dlAnillos ?? 260); U(p, 'giro', this.fase * 2.2); U(p, 'luz', [lk, P.dlBri ?? 1, 0, 0]); U(p, 'onda', [this.on * 0.62, (P.dlOnda ?? 1) * Math.exp(-this.on * 2.6) * (this.on < 3 ? 1 : 0), 0, 0]); U(p, 'ojo0', [...this.f.ojos[0], 0]); U(p, 'ojo1', [...this.f.ojos[1], 0]); U(p, 'blan', 5.5 / 1024 / Math.max(1, tam)); U(p, 'mono', lim(1 - (P.dlSat ?? 1))); U(p, 'ban', [0.35 + bg, 0.35 + bm, 0.35 + ba]); U(p, 'apaga', 1); if (m === 5) U(p, 'mus', [bg, bm, ba, C.g * g]); };
    if (D) { vivos.slice(0, 2).forEach(({ G, q, sm }, i) => { const M = D.mapa(i), ve = im && !G.man ? 1 : 0, p = this.progA(mat === 3 ? 0 : mat, ve && im.mip); gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, M.fb); gl.viewport(0, 0, M.S, M.S); gl.disable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); comun(p, q, mat === 3 ? 0 : mat, sm, ve, { man: 1 }); U(p, 'ladoM', M.S); const d = this.dD; U(p, 'ojA', d.oj0); U(p, 'ojB', d.oj1); U(p, 'retra', [this.cara ? 0 : P.dlDenP ?? 1, 0, 0, 0]); U(p, 'mono', 0); U(p, 'onda', [0, 0, 0, 0]); U(p, 'chis', 0); U(p, 'suelo', 0); U(p, 'vis', [9, -9, 0, 0]); const un = corta; U(p, 'A', tm(q.A)); U(p, 'B', tm(q.B)); U(p, 'G', tm(Gr)); U(p, 'T', q.t); U(p, 'Td', Td); U(p, 'k', q.k); U(p, 'tam', tam); U(p, 'mir', mir); U(p, 'eje', eje); U(p, 'rod', [0, 0, 0, 0]); U(p, 'cor', [0, 0, 0, 0]); ata(q.x, q.y, false); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bi); gl.drawElements(gl.TRIANGLES, this.f.nib ?? this.f.ix.length, gl.UNSIGNED_SHORT, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, M.t); gl.generateMipmap(gl.TEXTURE_2D); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, F.fb); gl.viewport(0, 0, W, H); }
    const tor = jn && D.R.tor && vivos.length ? 1 : 0, yyT = [0, 0]; if (tor) { const { q } = vivos[0], ib = this.mar.findIndex(m => m.k === 'ba'); yyT[0] = q.y.lm[ib][1] - 0.040; yyT[1] = Math.max(q.x.tope, q.y.tope) + 0.0004; jn.mide({ esc: ESC.toFixed(3), U, q, yy: yyT, P, C, AT: D.M[0].t, n: this.f.nib ?? this.f.ix.length, ata: () => { ata(q.x, q.y, false); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bi); } }); gl.bindFramebuffer(gl.FRAMEBUFFER, F.fb); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, contornoOn(P) ? 0 : 1); }
    if (gk) { const { q } = vivos[0], ib = this.mar.findIndex(m => m.k === 'ba'), ba = q.y.lm[ib][1], yy = [ba - 0.035, Math.max(q.x.tope, q.y.tope) + 0.0004]; this.gm = { yy, ba, RA: null }; if (gk === 'tiras' || gk === 'cubos') { this.gm.RA = (this.jan ||= new Jano(gl)).radios({ esc: ESC.toFixed(3), U, q, yy, n: this.f.nib ?? this.f.ix.length, ata: () => { ata(q.x, q.y, false); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bi); } }); this.jan.b ||= null; this.sinJ = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, F.fb); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, contornoOn(P) ? 0 : 1); } }
    for (const [iD, { G, q, sm }] of vivos.entries()) { if (solo < 0.02) break; const hue = gk && !iD ? ge.hueco() : 0, ent = lleno && G.v >= 1 && !tor && !hue, p = D ? this.progD(!ent, false, !!hue) : this.prog(mat, !ent, conDet); gl.useProgram(p.p); if (ent) gl.enable(gl.CULL_FACE); else gl.disable(gl.CULL_FACE); if (D) { U(p, 'pr', zoom(q)); ponD(p, iD); } else comun(p, q, mat, sm, im && !G.man ? 1 : 0, G);
      U(p, 'apaga', solo * (D ? P.dlBri ?? 1 : 1)); if (hue) { U(p, 'hue', [hue, lim(ge.s * 3), 0, 0]); U(p, 'ala', [1, 1, 0, 1]); gl.uniform3fv(p.oj3 ??= gl.getUniformLocation(p.p, 'oj3'), this.f.ojos.flatMap(e => [e[0], e[1], e[2] - 0.012])); ge.casillas(); gl.uniform1i(p.u.HU, 3); } if (D) { U(p, 'cuello', tor && !iD ? 2 : 0); U(p, 'corteY', this.f.ojos[0][1] - 0.149); } pinta(p, q, G.v, jn && D.R.ala && !iD ? [Td[0], Td[1], Td[2] - 0.020 * (1 - lim(jn.hoja(jn.L[0] || { n: 0 }, P, C).e))] : Td); if (D) U(p, 'cuello', 0);
      if (tor && !iD) { const g = mm(Gr, q.A), l = [mir * Lk[0], Lk[1] + 0.2, Lk[2] + 0.62], h = Math.hypot(...l), Lh = [0, 1, 2].map(i => (g[i] * l[0] + g[3 + i] * l[1] + g[6 + i] * l[2]) / h); jn.pinta({ U, yy: yyT, Lh, pon: p => { ponD(p, 0); U(p, 'apaga', solo * G.v * (P.dlBri ?? 1)); U(p, 'pr', zoom(q)); U(p, 'A', tm(q.A)); U(p, 'G', tm(Gr)); U(p, 'T', q.t); U(p, 'Td', Td); U(p, 'tam', tam); U(p, 'mir', mir); } }); gl.useProgram(this.progD(!ent, false).p); }
      // ecos: dónde estabas hace un momento, detrás y apagándose
      if (nE) { U(p, 'haySom', 0); const l = P.dlEcoX ?? 1, d = P.dlEcoZ ?? 0.6, t0 = G.man ? now - 55 : ti; for (let i = 1; i <= nE; i++) { if (G.L[0].ts > t0 - i * dE + 30) break; const e = this.en(G, t0 - i * dE), n = l > 0.05 ? Math.ceil(i / 2) : i; U(p, 'apaga', Math.pow(0.66, n) * G.v); pinta(p, e, G.v, [l * 0.115 * n * (i % 2 ? 1 : -1) * mir, 0, -d * 0.085 * n], true); } } }
    // ---- las demás: una llamada por cada grupo que comparte materia, malla, retraso y persona
    if (hayM) { const bus = (P.dlBusto ?? 1) < 0.99, de = [...vivos].sort((a, b) => a.G.id - b.G.id), L = mu.lista(P, H, de.length, mat, dt), g2 = [], mo = {}, dR = (P.dlOla ?? 0.16) * 1000; let nue = 0; for (const e of L) if (D) e.m = 0; else if (!this.pp[e.m + (bus ? 'c' : '') + 'm'] && nue++) e.m = this.pp[mat + (bus ? 'c' : '') + 'm'] ? mat : L[0].m; else this.prog(e.m, bus, false, true);   // un programa nuevo por fotograma como mucho
      for (let i = 0, j; i < L.length; i = j) { j = i + 1; while (j < L.length && L[j].k === L[i].k && L[j].m === L[i].m) j++; g2.push({ e: L[i], i, n: j - i }); } g2.sort((a, b) => a.e.z - b.e.z); gl.bindVertexArray(this.vam); gl.bindBuffer(gl.ARRAY_BUFFER, this.bn); if (L.length) gl.bufferSubData(gl.ARRAY_BUFFER, 0, mu.buf, 0, L.length * 16); if (bus) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE);
      const mx = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), PL = new Float32Array([...pal, pal[0], pal[2], pal[1], pal[3], pal[0].map(x => x * 0.5), pal[1], pal[2], pal[3], mx(pal[0], pal[3], 0.6), pal[1], pal[2], pal[1]].flat()); let up = null; for (const { e, i, n } of g2) { const p = D ? this.progD(bus, true) : this.prog(e.m, bus, false, true), { G, q } = de[e.pe]; if (p !== up) { up = p; gl.useProgram(p.p); if (D) { U(p, 'pr', zoom(q)); ponD(p, 0); } else comun(p, q, e.m, null, 0, G); p.pl ??= gl.getUniformLocation(p.p, 'PL'); gl.uniform3fv(p.pl, PL); U(p, 'tam', tam); U(p, 'mir', mir); U(p, 'G', tm(Gr)); U(p, 'cor', [0, 0, 0, 0]); U(p, 'vis', [9, yB, 0, 0]); }
        if (!D) ponPiel(p, G); const x = mo[e.pe + '.' + e.ol] ||= this.en(G, (G.man ? now - 55 : ti) - e.ol * dR); U(p, 'A', tm(x.A)); U(p, 'B', tm(x.B)); U(p, 'k', x.k); U(p, 'apaga', G.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bm[e.lod]); gl.bindBuffer(gl.ARRAY_BUFFER, x.x.b); gl.vertexAttribPointer(0, 3, gl.SHORT, true, RES, 0); gl.vertexAttribPointer(1, 2, gl.SHORT, true, RES, 8); gl.bindBuffer(gl.ARRAY_BUFFER, x.y.b); gl.vertexAttribPointer(2, 3, gl.SHORT, true, RES, 0); gl.vertexAttribPointer(3, 2, gl.SHORT, true, RES, 8); gl.bindBuffer(gl.ARRAY_BUFFER, this.bn); for (let a = 0; a < 4; a++) gl.vertexAttribPointer(6 + a, 4, gl.FLOAT, false, 64, i * 64 + a * 16); gl.drawElementsInstanced(gl.TRIANGLES, this.nm[e.lod], gl.UNSIGNED_SHORT, 0, n); } }
    if (D) this.alrededor(D, { P, C, dt, W, H, vivos, zoom, tm, U, Gr, Td, tam, mir, eje, ata, ponD, y0, solo, fondo, corta, gy, gp, gk }); else fondo();
    gl.frontFace(gl.CCW); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, F.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, out.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.limpia(td, Math.max(nE * dE, hayM ? (OLAS - 1) * (P.dlOla ?? 0.16) * 1000 : 0)); this.uv = vivos.length; }
}
