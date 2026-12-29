// VISUALES 2 · LAS CARAS: diez personajes esculpidos sobre la cabeza GNM de Google (gnm.js). Como comparten su malla, parpadean, hablan y gesticulan con los puntos de la cara de la persona.
// Lo pidió el usuario (29-dic-2026): «además de ese hombre gris, diez caras con otra estética». Las usan Doble (doble.js), Cuerpo 3D (cuerpofx.js) e Ídolo (avatar.js).
// Cada una son tres cosas: la forma (caras-forma.js: cuánto se mueve cada punto de la malla y las piezas que lleva puestas), la pintura (aquí, GLSL por fórmula sobre el sitio en reposo de cada punto:
// nítida a cualquier distancia y sin imágenes) y el color del cuerpo que le va. Los dos de dibujos son personajes nuestros: no copies ninguno que exista.
// Una cara nueva = su fila aquí, su función en FORMAS (caras-forma.js) y su `pintaCara` en GLSL.
export const CARAS = [
  { id: 'tuya', n: 'La tuya', cu: [0.62, 0.62, 0.64, 0, 0.5] },
  { id: 'maniqui', n: 'Maniquí 84', cu: [0.86, 0.80, 0.77, 0, 0.28] },
  { id: 'apolo', n: 'Apolo pastel', cu: [0.82, 0.80, 0.84, 0, 0.34] },
  { id: 'ocaso', n: 'Ocaso', cu: [0.10, 0.04, 0.26, 0.4, 0.25] },
  { id: 'poligono', n: 'Polígono 86', cu: [0.62, 0.45, 0.85, 0, 0.5] },
  { id: 'cables', n: 'Cables', cu: [0.055, 0.06, 0.075, 0.5, 0.38] },
  { id: 'visera', n: 'Visera', cu: [0.80, 0.82, 0.85, 0, 0.2] },
  { id: 'oni', n: 'Oni neón', cu: [0.045, 0.045, 0.055, 0.5, 0.35] },
  { id: 'fibra', n: 'Fibra', cu: [0.012, 0.02, 0.05, 0.3, 0.14] },
  { id: 'chorlito', n: 'Chorlito', cu: [0.60, 0.42, 0.88, 0, 0.6] },
  { id: 'tocho', n: 'Tocho', cu: [0.95, 0.36, 0.22, 0, 0.6] },
];
export const NCARAS = CARAS.length;
// piezas que llevan puestas (código de `parte` en la malla; las de la cabeza de Google llegan hasta 9)
export const PZ = { cromo: 16, negro: 17, lente: 18, luz: 19, espuma: 20, cable: 21, hueso: 22, pelo: 23, fibra: 24, visor: 25, blanco: 26, oro: 27, tinta: 28, rizo: 29, rojo: 30 };

// lo que cada cara dice de un punto: color (lineal), metal, rugosidad, luz propia, altura del relieve (m), dibujo animado (0-1), piel (deja pasar la luz)
export const MATE_GL = `
struct Mate { vec3 c; float me, ru; vec3 em; float h, to, pi; };
`;
const COMUN = `
#define PI 3.14159265
float ch1(float n){ return fract(sin(n * 12.9898 + 4.137) * 43758.5453); }
float ch2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float cn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ch2(i), ch2(i + vec2(1, 0)), f.x), mix(ch2(i + vec2(0, 1)), ch2(i + vec2(1, 1)), f.x), f.y); }
float ch3(vec3 q){ q = fract(q * .1031); q += dot(q, q.zyx + 31.32); return fract((q.x + q.y) * q.z); }
float cn3(vec3 q){ vec3 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(mix(ch3(i), ch3(i + vec3(1,0,0)), f.x), mix(ch3(i + vec3(0,1,0)), ch3(i + vec3(1,1,0)), f.x), f.y), mix(mix(ch3(i + vec3(0,0,1)), ch3(i + vec3(1,0,1)), f.x), mix(ch3(i + vec3(0,1,1)), ch3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float cfb(vec3 q){ return cn3(q) * .55 + cn3(q * 2.1 + 7.) * .28 + cn3(q * 4.3 + 13.) * .17; }
// a = media anchura del borde suave (m): nunca menos que un píxel
float li(float d, float w, float a){ return smoothstep(w + a, w - a, abs(d)); }
float de(float d, float a){ return smoothstep(a, -a, d); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, e = b - a; return length(q - e * clamp(dot(q, e) / dot(e, e), 0., 1.)); }
float caj(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
mat2 gi(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
// ángulo alrededor de la cabeza (en metros sobre un radio de 8 cm) y altura: el plano donde se dibuja lo que da la vuelta
vec2 vue(vec3 r){ return vec2(atan(r.x, r.z - .012) * .08, r.y); }
const vec3 OJI = vec3(.0309, .0932, .0942);
// labios: 1 dentro. lb.x > 0 = el de arriba
float labios(vec3 r, float a, float g, out float arr){ vec2 b = vec2(r.x, r.y - .0212); float an = clamp(1. - b.x * b.x / .000700, 0., 1.), up = (.0096 * an - .0016 * exp(-b.x * b.x * 42000.)) * g, lo = .0104 * pow(an, .8) * g; arr = step(0., b.y); return step(.085, r.z) * step(.001, an) * (b.y > 0. ? de(b.y - up, a) : de(-b.y - lo, a)); }
// el ojo: d = distancia al centro del iris en reposo (la malla del ojo gira con la mirada, así que el dibujo la sigue)
vec3 ojoDe(vec3 r, out float d, out float an){ vec3 o = vec3(r.x < 0. ? -OJI.x : OJI.x, OJI.yz), q = r - o; d = length(q.xy); an = atan(q.y, q.x); return q; }
// un circuito: pistas que bajan, doblan a 45° y acaban en un punto. Devuelve la distancia a la pista; id, cuál es
float pistas(vec2 p, float paso, float s, out float id, out float al){ float x = p.x / paso, k = floor(x), m = 9.; id = 0.; al = 0.; for (float j = -1.; j < 2.; j++) { float n = k + j, h = ch1(n * 7.3 + s), y0 = (h - .5) * .09, dob = (ch1(n * 3.1 + s + 5.) - .5) * 2.2; float cx = n + .5 + clamp((p.y - y0) / paso * .55, 0., 1.) * sign(dob) * step(.35, abs(dob)); float d = abs(x - cx) * paso * .85, fin = .015 + .07 * ch1(n * 5.7 + s + 9.); d = max(d, abs(p.y - y0 * .4) - fin); float pu = length(vec2((x - cx) * paso, abs(p.y - y0 * .4) - fin)) - paso * .22; d = min(d, max(pu, 0.)); if (d < m) { m = d; id = ch1(n + s * 3.); al = p.y; } } return m; }
`;
const GL = [];
// ---------- 1 · MANIQUÍ 84: plástico satinado con maquillaje de escaparate y media cara abierta: placa, luces y un ojo que no es suyo ----------
GL[1] = `
float mqPanel(vec3 r){ vec2 p = vue(r) - vec2(.052, .064); p = gi(-.16) * p; float d = caj(p, vec2(.0205, .033), .006); d = max(d, p.x * .75 - p.y * .66 - .0275); return max(d, .02 - r.z); }
void pintaCara(vec3 r, vec3 n, float pa, vec4 e, float px, float t, vec4 mu, inout Mate m){
  float a = max(px, .00012), ax = abs(r.x), arr; vec2 u = vue(r);
  m.c = vec3(.90, .80, .755); m.ru = .30; m.pi = .35;
  if (pa > 15.5) { if (pa < 16.5) { m.c = vec3(.82, .84, .88); m.me = 1.; m.ru = .16; } else if (pa < 17.5) { m.c = vec3(.02); m.ru = .3; } else if (pa < 19.5) { m.c = vec3(.02); m.em = vec3(1., .10, .16) * (1.6 + 3. * mu.x); } else { m.c = vec3(.9, .07, .10); m.ru = .2; } return; }
  if (pa > 5.5) { m.c = pa < 6.5 ? vec3(.92, .92, .95) : pa < 8.5 ? vec3(.40, .03, .07) : vec3(.05); m.ru = .2; return; }
  if (pa > 1.5) { float d, an; vec3 q = ojoDe(r, d, an); bool rob = r.x > 0.; m.ru = .06; m.pi = 0.; if (rob) { float ar = li(d - .0046, .00055, a) + li(d - .0027, .0003, a), ran = step(.5, fract(an / 6.2832 * 12.)); m.c = vec3(.03); m.me = .8; m.em = vec3(1., .08, .12) * (ar * (1.4 + 2.5 * mu.x) + de(d - .0014, a) * (3. + 6. * mu.w)) + vec3(1., .3, .1) * li(d - .0060, .0004, a) * ran * 1.2; } else { float ir = de(d - .0060, a); m.c = mix(vec3(.93), mix(vec3(.05, .28, .62), vec3(.25, .75, .95), smoothstep(.0055, .002, d) * (.6 + .4 * ch1(floor(an * 9.)))), ir); m.c = mix(m.c, vec3(.01), de(d - .0025, a) + li(d - .0059, .0004, a)); } return; }
  // el pelo: laca cromada, peinada hacia atrás con surcos
  float pel = smoothstep(.35, .65, e.z), sur = atan(r.x, r.y - .052) * 26.;
  // pintura de la cara: sombra de ojos en cuña hasta la sien, colorete en diagonal y labios
  vec2 q = vec2(ax, r.y); float par = smoothstep(.052, .060, r.z), so1 = seg(q, vec2(.020, .1035), vec2(.050, .1130)), so2 = seg(q, vec2(.044, .1080), vec2(.066, .1240)), so = min(so1 - .0078, so2 - .0090); vec3 cs = mix(vec3(.95, .04, .42), vec3(.05, .20, .95), smoothstep(.026, .056, ax)); float ms = smoothstep(.0050, -.0055, so) * step(.0905, r.y) * smoothstep(.026, .062, r.z); m.c = mix(m.c, cs, ms * .92);
  float ce = seg(q, vec2(.0165, .1170), vec2(.036, .1255)), ce2 = seg(q, vec2(.036, .1255), vec2(.0545, .1185)); ce = min(ce - .0019, ce2 - .0011); m.c = mix(m.c, vec3(.03, .02, .03), de(ce, a + .0003) * step(.05, r.z));
  float ray = seg(q, vec2(.0455, .0915), vec2(.0600, .1000)) - .0011 * smoothstep(.062, .045, ax); m.c = mix(m.c, vec3(.01), de(ray, a) * step(.05, r.z));
  float co = seg(q, vec2(.043, .050), vec2(.070, .080)); m.c = mix(m.c, vec3(.92, .10, .30), smoothstep(.014, .001, co) * .62 * smoothstep(.012, .055, r.z));
  float la = labios(r, a + .0002, 1.06, arr); m.c = mix(m.c, vec3(.78, .012, .05), la); m.ru = mix(m.ru, .10, la); if (pa > .5) { m.c = vec3(.62, .02, .05); m.ru = .15; }
  m.c = mix(m.c, vec3(.80, .83, .90), pel); m.me = pel; m.ru = mix(m.ru, .17, pel); m.pi *= 1. - pel; m.h += pel * (.00055 * sin(sur) + .00022 * sin(sur * 3.1 + r.z * 40.));
  // juntas de fábrica: por la coronilla y delante de las orejas, y el cuello de anillos cromados
  float ju = min(abs(r.z + .004 - .10 * max(0., .03 - r.y)), 9.), cu = 1. - smoothstep(-.036, -.032, r.y), hom = smoothstep(-.0615, -.0625, r.y - .10 * max(0., ax - .05)); float jl = li(ju, .0004, a) * (1. - cu) * (1. - pel); m.c *= 1. - .85 * jl; m.h -= .0006 * smoothstep(.0014, .0, ju) * (1. - cu);
  float an = r.y * 1000. / 6.4, ani = abs(fract(an) - .5); if (cu > .5 && hom < .5) { m.c = mix(vec3(.75, .78, .84), vec3(.02), smoothstep(.36, .44, ani)); m.me = 1.; m.ru = .2; m.pi = 0.; m.h -= .0016 * smoothstep(.2, .5, ani); m.em += vec3(1., .06, .20) * smoothstep(.45, .49, ani) * (.35 + 2. * mu.x); } else if (cu > .5) { float d = abs(r.y - .10 * max(0., ax - .05) + .0655); m.c = mix(m.c, vec3(.80, .83, .88), de(d - .0022, a)); m.me = de(d - .0022, a); m.ru = mix(m.ru, .16, m.me); m.h += .0012 * smoothstep(.0030, .0012, d); m.c *= 1. - .8 * li(ax, .0004, a) * (1. - m.me); }
  // la mitad abierta
  float p = mqPanel(r); if (p < .004 && r.x > 0. && pel < .5) { float bo = li(p + .0003, .0007, a), de_ = de(p + .0010, a); vec2 v = gi(-.16) * (u - vec2(.052, .064)); float id, al, pi_ = pistas(v, .0021, 3., id, al), tr = li(pi_, .00028, a);
      vec2 cg = v / .0098 + vec2(.5, .3), ci = floor(cg), cf = (fract(cg) - .5) * .0098; float chp = caj(cf, vec2(.0034, .0026) * (.6 + .5 * ch2(ci)), .0003), hay = step(.42, ch2(ci + 3.)), pat = step(.5, fract(cf.x / .0011)) * step(abs(abs(cf.y) - .0032), .0006) * step(abs(cf.x), .003);
      vec3 pl = mix(vec3(.004, .045, .040), vec3(.75, .50, .16), tr); float bri = .3 + .7 * step(.35, id), cor = pow(.5 + .5 * cos((al * 260. - t * (3. + 5. * id) + id * 40.)), 18.); vec3 lz = mix(vec3(.05, .95, 1.), vec3(1., .12, .55), step(.66, id)) * tr * bri * (.22 + 1.8 * cor * (.4 + mu.y * 1.6)); float ch_ = de(chp, a) * hay; pl = mix(pl, vec3(.012), ch_); pl = mix(pl, vec3(.8), pat * hay * (1. - ch_)); lz *= 1. - ch_; float led = de(length(cf - vec2(.0022, -.0014)) - .0006, a) * ch_; lz += vec3(1., .3, .08) * led * step(.5, fract(t * (1. + 3. * ch2(ci)) + ch2(ci + 9.))) * 4.;
      m.c = mix(m.c, pl, de_); m.me = mix(m.me, tr * (1. - ch_), de_); m.ru = mix(m.ru, .32, de_); m.em = mix(m.em, lz, de_); m.pi *= 1. - de_; m.h += de_ * (.0011 * ch_ + .0002 * tr); m.c = mix(m.c, vec3(.78, .80, .85), bo); m.me = mix(m.me, 1., bo); m.ru = mix(m.ru, .2, bo); }
}`;
// ---------- 2 · APOLO PASTEL: mármol de museo bañado en pintura holográfica que gotea, con grietas de neón ----------
GL[2] = `
void pintaCara(vec3 r, vec3 n, float pa, vec4 e, float px, float t, vec4 mu, inout Mate m){
  float a = max(px, .00015); vec2 u = vue(r); vec3 q = r * 22.; float v0 = cfb(q + 2.5 * cfb(q * .7 + 3.)), ve = pow(1. - abs(v0 * 2. - 1.), 14.), v1 = cfb(q * 2.3 + 11. + 2. * v0), vf = pow(1. - abs(v1 * 2. - 1.), 22.);
  m.c = mix(vec3(.86, .83, .86), vec3(.70, .62, .78), .55 * smoothstep(.35, .75, v0)); m.c = mix(m.c, vec3(.42, .30, .52), ve * .42 + vf * .28); m.ru = .33; m.pi = .8;
  if (pa > 5.5 && pa < 10.) { m.c *= vec3(.55, .42, .5); return; }
  // sin pupila pintada: el iris va tallado, como en las estatuas
  if (pa > 1.5 && pa < 5.5) { float d, an; ojoDe(r, d, an); m.h -= .0004 * li(d - .0058, .0004, a) + .0009 * de(d - .0022, a * 2.); m.c *= 1. - .35 * li(d - .0058, .0004, a) - .45 * de(d - .0022, a * 2.); return; }
  // la pintura, echada por la cabeza: cubre los rizos y baja en goterones por la frente, las sienes y la nuca
  float ba = 0., bor = 0.; if (pa > 28.5) { ba = 1.; } else if (r.y > -.03) { float y0 = .137 - .030 * smoothstep(.03, .10, abs(u.x)) + .006 * sin(u.x * 41. + 1.), g = u.x / .0135; for (float k = -1.; k < 2.; k++) { float i = floor(g) + k, h1 = ch1(i + 3.), h2 = ch1(i + 17.), lar = .012 + .085 * h1 * h1, anc = .0021 + .0026 * h2, x = (i + .5 + .5 * (h2 - .5)) * .0135; vec2 p = vec2(u.x - x + .0012 * sin(r.y * 60. + i), r.y - (y0 - lar)); float cu = p.y > 0. ? abs(p.x) - anc * (.62 + .75 * smoothstep(lar * .55, lar, p.y)) : length(p * vec2(1., .8)) - anc * 1.05; cu = min(cu, length(p * vec2(1., .72)) - anc * 1.25); float mn = min(cu, y0 - r.y); bor = k < -.5 ? mn : min(bor, mn); } ba = de(bor, a); m.h += .0011 * smoothstep(.0002, -.0022, bor); }
  vec3 w = vec3(dot(n, vec3(.3, .8, .5)), dot(n, vec3(-.6, .2, .77)), 0.); float f = w.x * .8 + w.y * .55 + r.y * 4. + t * .03 + .25 * mu.y; vec3 ho = .5 + .5 * cos(6.2832 * (f + vec3(.0, .33, .62))); ho = mix(vec3(1., .10, .58), ho * ho, .50); ho = mix(ho, vec3(.06, .72, 1.), .60 * smoothstep(.10, .19, r.y) * (.5 + .5 * sin(u.x * 30.)));
  m.c = mix(m.c, ho * 1.05, ba); m.ru = mix(m.ru, .12, ba); m.me = mix(m.me, .10, ba); m.em += ho * ba * (.05 + .16 * mu.y); m.pi *= 1. - ba;
  // grietas: tres líneas quebradas con luz dentro
  float gr = 9.; { vec2 p = u - vec2(-.030, .150); p.x += .004 * sin(p.y * 210.) + .0022 * sin(p.y * 520. + 1.); gr = min(gr, max(abs(p.x + p.y * .35), -p.y - .075)); p = u - vec2(-.018, .118); p.y += .003 * sin(p.x * 330.); gr = min(gr, max(abs(p.y + p.x * .5), abs(p.x + .02) - .022)); p = u - vec2(.045, .10); p.x += .003 * sin(p.y * 270. + 2.); gr = min(gr, max(abs(p.x - p.y * .6), abs(p.y) - .032)); }
  if (pa < 15.5) { float gw = fwidth(gr); if (gw < .004) gr *= clamp(px * 1.35 / max(gw, 1e-6), .3, 1.); float k = smoothstep(.0009, .0002, gr); m.h -= .0010 * smoothstep(.0014, .0, gr); m.c *= 1. - .8 * k; m.em += mix(vec3(1., .10, .60), vec3(.1, .85, 1.), smoothstep(.06, .14, r.y)) * (li(gr, .00045, a) * (1.2 + 5. * mu.x) + exp(-gr * 420.) * (.05 + .30 * mu.x)); }
}`;
// ---------- 3 · OCASO: un sol de los ochenta partido en franjas sobre noche violeta, con rejilla en el cráneo, gafas de espejo y cascos ----------
GL[3] = `
float palmera(vec2 p, float s){ p /= s; float tr = max(abs(p.x - .12 * p.y * p.y) - .035 * (1.2 - p.y * .5), max(-p.y, p.y - 1.)), h = 9.; vec2 q = p - vec2(.12, 1.); for (float i = 0.; i < 7.; i++) { float a = -.5 + i * .69, l = .52 + .12 * ch1(i); vec2 d = vec2(cos(a), sin(a) * .55 + .12), w = q; float k = clamp(dot(w, normalize(d)) / l, 0., 1.); vec2 c = normalize(d) * k * l + vec2(0., -.42 * k * k); h = min(h, length(w - c) - .055 * sin(PI * min(k * 1.02 + .02, 1.)) * (1. - .3 * k)); } return min(tr, h) * s; }
void pintaCara(vec3 r, vec3 n, float pa, vec4 e, float px, float t, vec4 mu, inout Mate m){
  float a = max(px, .00015), arr; vec2 u = vue(r);
  if (pa > 15.5) { if (pa < 16.5) { m.c = vec3(.85, .86, .9); m.me = 1.; m.ru = .15; } else if (pa < 17.5) { m.c = vec3(.025, .022, .04); m.ru = .32; } else if (pa < 18.5) { // espejo de las gafas: dentro hay una playa
      vec2 v = vec2(r.x, r.y - .089); float ho = v.y + .004; vec3 ci = mix(vec3(1., .52, .10), mix(vec3(1., .06, .42), vec3(.10, .03, .42), smoothstep(.008, .028, ho)), smoothstep(-.002, .012, ho)); float ox = r.x < 0. ? r.x + .037 : r.x - .037; float so = length(vec2(ox, ho - .006)) - .0105; float fr_ = smoothstep(.35, .5, abs(fract((ho - .006) * 330.) - .5)) * step(ho, .008); ci = mix(ci, vec3(1., .88, .30), de(so, a) * (1. - fr_)); float pe = 1. / max(-ho, .0008); vec2 gd = vec2(ox * pe * 1.3, pe * .012 - t * .6); float re = max(li(abs(fract(gd.x) - .5) - .5, .05, .06 + a * pe * 1.5), li(abs(fract(gd.y) - .5) - .5, .07, .08 + a * pe * pe * .02)); ci = ho < 0. ? mix(vec3(.05, .01, .16), vec3(.15, .95, 1.), re * smoothstep(-.0005, -.006, ho)) : ci; float pl = min(palmera(vec2(ox + .019, ho + .002), .0225), palmera(vec2(-ox + .020, ho + .002), .0165)); ci = mix(ci, vec3(.012, .0, .03), de(pl, a)); m.c = ci * .5; m.me = .55; m.ru = .05; m.em = ci * (.55 + .55 * mu.x); }
    else if (pa < 20.5) { float po = cn3(r * 1500.) * .6 + cn3(r * 700.) * .4; m.c = vec3(1., .22, .03) * (.45 + .75 * po); m.ru = .95; m.h = .0012 * po; } else if (pa < 27.5) { m.c = vec3(1., .70, .26); m.me = 1.; m.ru = .16; } return; }
  if (pa > 5.5) { m.c = pa < 6.5 ? vec3(.85, .9, 1.) : vec3(.35, .02, .20); m.ru = .2; return; }
  if (pa > 1.5) { float d, an; ojoDe(r, d, an); m.c = mix(vec3(.9, .85, 1.), vec3(.1, .9, 1.), de(d - .006, a)); m.c = mix(m.c, vec3(.01), de(d - .0027, a)); m.em = vec3(.1, .9, 1.) * li(d - .0045, .0012, a) * .8; m.ru = .06; return; }
  m.c = vec3(.055, .012, .17); m.me = .55; m.ru = .24;
  // el sol: ocupa la cara; las franjas se abren hacia abajo y suben despacio
  vec2 p = u - vec2(0., .078); float d = length(p * vec2(1., .92)) - .072, al = clamp((p.y + .072) / .144, 0., 1.), ab = mix(.62, .02, pow(al, .75)), ban = abs(fract(p.y * 78. - t * .10) - .5) * 2.;
  float so = de(d, a) * (1. - smoothstep((1. - ab) - a * 156., (1. - ab) + a * 156., ban)); vec3 cs = mix(vec3(1., .03, .42), mix(vec3(1., .20, .16), vec3(1., .78, .12), smoothstep(.45, 1., al)), smoothstep(.05, .55, al)); m.c = mix(m.c, cs, so); m.me = mix(m.me, 0., so); m.ru = mix(m.ru, .34, so); m.em += cs * so * (.10 + .55 * mu.x); m.h += .0009 * so; m.pi = so * .3;
  // la rejilla del cráneo y del cuello
  float cra = smoothstep(.004, .010, d); vec2 g = vec2(u.x / .0126, (r.y > .05 ? length(r.xz) * -1. : r.y) / .0126 + t * .15); vec2 f = abs(fract(g) - .5); float w = .035, k = .5 - w; float re = max(smoothstep(k - a * 80., k + a * 80., f.x), smoothstep(k - a * 80., k + a * 80., f.y)), lej = exp(-max(d, 0.) * 16.); m.em += vec3(.06, .85, 1.) * re * cra * (.30 + 1.5 * mu.y) * (.35 + .65 * lej); m.c = mix(m.c, vec3(.05, .5, .6), re * cra);
  float la = labios(r, a + .0002, 1.04, arr); m.c = mix(m.c, vec3(.02, .75, .85), la); m.em = mix(m.em, vec3(.0, .30, .36) * (.4 + mu.y), la); m.ru = mix(m.ru, .08, la); m.me = mix(m.me, .3, la); if (pa > .5) { m.c = vec3(.02, .4, .5); m.em = vec3(0.); }
}`;
// ---------- 4 · POLÍGONO 86: la primera infografía, en pastel: caras planas y aristas de tubo de neón ----------
GL[4] = `
void pintaCara(vec3 r, vec3 n, float pa, vec4 e, float px, float t, vec4 mu, inout Mate m){
  float a = max(px, .00015);
  if (pa > 5.5 && pa < 31.5) { m.c = pa < 6.5 ? vec3(.95) : vec3(.55, .10, .40); return; }
  if (pa > 1.5 && pa < 6.) { float d, an; vec3 q = ojoDe(r, d, an); float cu = max(abs(q.x), abs(q.y)); m.ru = .2; m.c = mix(vec3(.98), vec3(.02, .02, .08), de(cu - .0055, a)); m.c = mix(m.c, vec3(.05, .95, 1.), de(max(abs(q.x + .0016), abs(q.y - .0016)) - .0013, a)); m.em = vec3(.05, .95, 1.) * de(max(abs(q.x + .0016), abs(q.y - .0016)) - .0013, a) * (1. + 3. * mu.z); return; }
  if (pa < 31.5) { m.c = vec3(.9, .25, .5); return; }
  // cada cara, un color y a veces un ajedrez o un degradado; la arista, un tubo fino de luz
  float i = pa - 32., h = ch1(i * 1.7 + 2.), h2 = ch1(i * 3.1 + 9.); vec3 b = vec3(e.zw, 1. - e.z - e.w), bw = fwidth(b), q = b / max(bw, vec3(1e-5)); float d = min(q.x, min(q.y, q.z)) * px, mb = min(b.x, min(b.y, b.z));
  vec3 A = vec3(1., .34, .66), B = vec3(.30, .84, 1.), C = vec3(.56, .36, 1.), D = vec3(1., .74, .42), F = vec3(.93, .90, 1.); m.c = h < .26 ? A : h < .52 ? C : h < .74 ? B : h < .86 ? D : F; m.ru = .22; m.pi = .1;
  if (h2 > .80) { vec2 v = vue(r) / .0042; float c = mod(floor(v.x) + floor(v.y), 2.); m.c = mix(vec3(.05, .02, .16), m.c, mix(c, .5, smoothstep(.0012, .0035, a))); } else if (h2 > .62) m.c = mix(m.c, vec3(.10, .04, .36), smoothstep(.0, .9, b.x)); else if (h2 < .10) { m.c = vec3(.9, .92, 1.); m.me = 1.; m.ru = .10; }
  float pul = smoothstep(.16, .0, abs(fract(r.y * 3. - t * .35) - .5)); vec3 ne = mix(vec3(1., .10, .62), vec3(.05, .92, 1.), smoothstep(-.02, .13, r.y)); m.em += ne * (de(d - .00055, a) * (.85 + 2.6 * mu.x * pul + 1.2 * mu.y) + exp(-d * 700.) * (.05 + .30 * mu.x * pul));
}`;
// ---------- 5 · CABLES: pirata de la red. Media cabeza rapada con circuitos bajo la piel, placas atornilladas, lente en un ojo y rastas de cable ----------
GL[5] = `
void pintaCara(vec3 r, vec3 n, float pa, vec4 e, float px, float t, vec4 mu, inout Mate m){
  float a = max(px, .00012), arr, ax = abs(r.x); vec2 u = vue(r);
  if (pa > 15.5) { if (pa < 16.5) { m.c = vec3(.55, .57, .62); m.me = 1.; m.ru = .3; } else if (pa < 17.5) { m.c = vec3(.018); m.ru = .42; } else if (pa < 18.5) { float d = length(r.xy - vec2(-OJI.x, OJI.y)); m.c = vec3(.01, .0, .02); m.ru = .04; m.me = .5; m.em = vec3(1., .05, .10) * (li(d - .0085, .0007, a) * 1.4 + li(d - .0052, .0004, a) * 2. + de(d - .0021, a) * (4. + 6. * mu.w) + li(abs(r.x + OJI.x) , .0003, a) * de(d - .0075, a) * .5) ; } else if (pa < 19.5) { m.c = vec3(.02); m.em = vec3(.05, .95, 1.) * (1. + 4. * mu.z); }
    else { // el cable: fundas trenzadas, abrazaderas y tramos de fibra por los que corre luz (e.w = por dónde va, e.z = cuál es)
      float id = e.z, s = e.w * 26., k = floor(s), f = fract(s), q = ch1(floor(id * 255. + .5) + 3.); vec3 co = q < .68 ? vec3(.016, .017, .022) : q < .80 ? vec3(.0, .35, .42) : q < .92 ? vec3(.55, .02, .20) : vec3(.62, .40, .02); float tr = mix(.5 + .5 * sin(s * 22.), .5, smoothstep(.0006, .0016, a)); m.c = co * (.7 + .5 * tr); m.ru = .55; m.h = .0003 * tr; float ab = step(ch1(k + id * 91.), .22); if (ab > .5) { m.c = vec3(.6, .62, .68); m.me = 1.; m.ru = .25; m.h = 0.; } float fi = step(.62, q) * step(.5, ch1(k * .5 + id * 37.)); float cor = pow(.5 + .5 * cos(e.w * 30. - t * (2. + 3. * q) + id * 60.), 12.); m.em = (q < .82 ? vec3(.05, .9, 1.) : vec3(1., .15, .6)) * fi * (1. - ab) * (.05 + cor * (.5 + 2.6 * mu.y)); } return; }
  if (pa > 5.5) { m.c = pa < 6.5 ? vec3(.75, .78, .82) : pa < 8.5 ? vec3(.28, .05, .06) : vec3(.05); m.me = pa < 6.5 ? .9 : 0.; m.ru = .25; return; }
  if (pa > 1.5) { float d, an; ojoDe(r, d, an); m.ru = .05; float ir = de(d - .0060, a); vec3 ci = vec3(.05, .9, 1.); m.c = mix(vec3(.05, .055, .07), vec3(.0, .12, .15), ir); float ra = step(.5, fract(an / 6.2832 * 18. + t * .05)); m.em = ci * (li(d - .0050, .0006, a) * ra * 1.6 + li(d - .0031, .00035, a) * 1.6 + smoothstep(.006, .003, d) * ir * .12); m.c = mix(m.c, vec3(0.), de(d - .0024, a)); return; }
  // la piel: oscura, con brillo de metal cepillado muy fino
  m.c = vec3(.185, .105, .078); m.c *= .82 + .36 * cfb(r * 90.); m.ru = .42; m.pi = .6; float poro = cn3(r * 1400.); m.h += .00006 * poro;
  float rap = smoothstep(.35, .65, e.z); float pun = step(.62, ch2(floor(vec2(u.x, r.y - r.z * .8) * 1500.))); m.c = mix(m.c, m.c * mix(.35, .75, 1. - pun), rap); m.ru = mix(m.ru, .6, rap);
  float la = labios(r, a + .0004, 1.0, arr); m.c = mix(m.c, vec3(.012), la * .92); m.ru = mix(m.ru, .18, la);
  // circuitos bajo la piel: bajan de la sien al cuello; los medios los recorren
  float zo = smoothstep(.030, .046, ax) * smoothstep(-.10, -.07, r.y) * (1. - smoothstep(.12, .14, r.y) * step(r.x, 0.)); float id, al, d = pistas(vec2(u.x * sign(r.x) + .01 * sin(r.y * 20.), r.y), .0052, 21., id, al), pi_ = li(d, .00034, a) * zo * step(.32, id); float cor = pow(.5 + .5 * cos(al * 95. + t * (1.6 + 3. * id) + id * 50.), 16.); vec3 cl = mix(vec3(.04, .9, 1.), vec3(1., .10, .55), step(.8, id)); m.em += cl * pi_ * (.16 + cor * (.7 + 3. * mu.y)) + cl * exp(-max(d, 0.) * 900.) * zo * step(.32, id) * cor * .10 * (1. + mu.y); m.h -= .0002 * pi_;
  // placas: ceja, mandíbula y nuca, con tornillos
  vec2 q = vec2(r.x, r.y); float p1 = caj(gi(-.22) * (vec2(r.x, r.y) - vec2(-.036, .1275)), vec2(.021, .0062), .002); p1 = max(p1, .055 - r.z); float p2 = caj(gi(.42) * (vec2(ax, r.y) - vec2(.053, .006)), vec2(.0062, .020), .0025); p2 = max(p2, -.01 - r.z); float p3 = caj(u - vec2(.0, .115), vec2(.0045, .022), .002); p3 = max(p3, .03 - r.z); float p = min(p1, min(p2, p3)); float pl = de(p, a), bo = li(p, .0005, a); vec2 tq = p == p1 ? gi(-.22) * (q - vec2(-.036, .1275)) : p == p2 ? gi(.42) * (vec2(ax, r.y) - vec2(.053, .006)) : u - vec2(.0, .115); vec2 te = p == p1 ? vec2(.0172, 0.) : p == p2 ? vec2(0., .0162) : vec2(0., .0182); float to_ = length(abs(tq) - te) - .0017;
  m.c = mix(m.c, vec3(.52, .54, .60) * (.75 + .4 * cn2(vec2(tq.x * 3000., tq.y * 90.))), pl); m.me = mix(m.me, 1., pl); m.ru = mix(m.ru, .34, pl); m.pi *= 1. - pl; m.em *= 1. - pl; m.h += .0010 * smoothstep(.0004, -.0006, p) - .0004 * bo; float tt = de(to_, a) * pl; m.c = mix(m.c, vec3(.25), tt); m.h += .0004 * tt - .0008 * li(dot(tq * sign(tq) - te, vec2(.7, .7)), .0003, a) * tt; m.c *= 1. - .8 * bo;
  m.em += vec3(1., .10, .16) * pl * li(p + .0022, .00028, a) * step(p1, .001) * (1. + 4. * mu.x);
}`;
// ---------- 6 · VISERA: androide de cerámica blanca con una banda de luces que toca la canción ----------
GL[6] = `
void pintaCara(vec3 r, vec3 n, float pa, vec4 e, float px, float t, vec4 mu, inout Mate m){
  float a = max(px, .00012), arr, ax = abs(r.x); vec2 u = vue(r); m.c = vec3(.84, .86, .89); m.ru = .16; m.pi = .12;
  if (pa > 15.5) { if (pa < 16.5) { m.c = vec3(.55, .57, .62); m.me = 1.; m.ru = .22; } else if (pa < 17.5) { m.c = vec3(.012); m.ru = .28; } else if (pa < 19.5) { m.c = vec3(.02); m.em = mix(vec3(1., .18, .55), vec3(1., .55, .08), e.w) * (.9 + 3.5 * (e.z < .5 ? mu.x : mu.z)); }
    else if (pa < 25.5) { // la pantalla: puntos de 1,7 mm. Dos ojos que laten en medio y, a los lados, la canción en columnas
      m.c = vec3(.006); m.ru = .06; float ce = .00172; vec2 g = vec2(u.x, r.y - .0945) / ce, i = floor(g), f = fract(g) - .5; float pu = de((length(f) - .36) * ce, a), le = smoothstep(.0012, .0004, a), x = abs(i.x + .5), b = x < 22. ? mu.x : x < 34. ? mu.y : mu.z; float col = ch1(floor(x) + 3.), al = (1.2 + 11. * b * (.35 + .65 * col) * (.7 + .3 * sin(t * (5. + 9. * col) + x))) ; float bar = step(abs(i.y + .5), al) * step(20., x); vec2 o = vec2(x - 12.5, i.y + .5); float par = smoothstep(.0, .5, abs(fract(t * .23) - .5) * 22. - .15), oj = step(max(abs(o.x) - 1., 0.) * .8 + abs(o.y) / max(.12, par), 4.6 + 1.5 * mu.w) * step(.0, 1.) ; float ojo_ = step(length(vec2(o.x * .82, o.y / max(.15, par))), 5.2 + 1.2 * mu.x), pup = step(length(vec2(o.x - 1.2 * sin(t * .7) * sign(i.x), o.y) ), 1.7) * par; float v = max(bar, ojo_ - pup); vec3 cl = mix(vec3(1., .42, .05), vec3(1., .06, .42), smoothstep(14., 40., x)); cl = mix(cl, vec3(1., .85, .5), ojo_ * .5); float ba = .035 + .10 * step(.92, ch2(i + floor(t * 7.))) * mu.z; m.em = cl * (mix(.62, pu * 1.5, le) * (v * (1.5 + 1.2 * b) + ba)); } return; }
  if (pa > 5.5) { m.c = pa < 6.5 ? vec3(.9) : vec3(.03); m.ru = .2; return; } if (pa > 1.5) { m.c = vec3(.01); m.ru = .1; return; }
  // costuras de las piezas: mentón, pómulos, cráneo en gajos y cuello de goma
  float ju = 9.; ju = min(ju, abs(seg(vec2(ax, r.y), vec2(.030, .046), vec2(.046, -.012)) - .0) + step(r.z, .03) * 9.); ju = min(ju, abs(r.y - .118 - .25 * max(0., .03 - r.z)) + step(.13, r.y) * 9.); ju = min(ju, abs(ax - .030 - .12 * max(0., .12 - r.y)) + step(r.y, .128) * 9.); ju = min(ju, abs(length(vec2(ax * .8, r.y - .021)) - .0335) + step(r.z, .06) * 9.);
  ju = min(ju, 9.); { float w = fwidth(ju); if (w < .004) ju *= clamp(px * 1.35 / max(w, 1e-6), .25, 1.); } float su = li(ju, .00042, a); m.c = mix(m.c, vec3(.01), su); m.ru = mix(m.ru, .6, su); m.h -= .0010 * smoothstep(.0016, .0002, ju); float cu = 1. - smoothstep(-.028, -.024, r.y + .15 * max(0., .05 - r.z));
  if (cu > .5) { float hom = smoothstep(-.0600, -.0610, r.y - .10 * max(0., ax - .05)), ri = abs(fract(r.y * 1000. / 5.2) - .5); m.c = mix(vec3(.014), m.c, hom); m.ru = mix(.55, .16, hom); m.h -= .0016 * smoothstep(.15, .5, ri) * (1. - hom); m.em += vec3(1., .10, .45) * li(r.y - .10 * max(0., ax - .05) + .0625, .0008, a) * (.8 + 3. * mu.x); }
  float la = labios(r, a + .0002, 1.0, arr); m.c = mix(m.c, vec3(.018), la); m.ru = mix(m.ru, .3, la); if (pa > .5) m.c = vec3(.02);
  float lz = li(ju, .00016, a) * smoothstep(.10, .0, abs(fract(r.y * 2.4 + ax * 3. - t * .45) - .5)); m.em += vec3(1., .16, .5) * lz * (1. + 4. * mu.y); vec2 q = vec2(ax - .0185, r.y + .0045); float re = 9.; for (float k = -1.; k < 2.; k++) re = min(re, caj(gi(.5) * (q - vec2(k * .0042, k * -.0008)), vec2(.0009, .0042), .0009)); re += step(r.z, .06) * 9.; m.c = mix(m.c, vec3(.0), de(re, a)); m.h -= .0012 * de(re, a + .0003); m.em += vec3(1., .35, .06) * de(re + .0003, a) * (.15 + 2.2 * mu.y);
}`;
// ---------- 7 · ONI NEÓN: máscara lacada de demonio, con pan de oro, cuernos y costuras de luz ----------
GL[7] = `
void pintaCara(vec3 r, vec3 n, float pa, vec4 e, float px, float t, vec4 mu, inout Mate m){
  float a = max(px, .00012), arr, ax = abs(r.x); vec2 u = vue(r); vec3 ne = vec3(.05, .95, 1.);
  if (pa > 15.5) { if (pa < 16.5) { m.c = vec3(.6); m.me = 1.; m.ru = .25; } else if (pa < 17.5) { m.c = vec3(.015); m.ru = .3; } else if (pa < 19.5) { m.c = vec3(.02); m.em = ne * (1. + 4. * mu.x); }
    else if (pa < 22.5) { // cuernos: hueso oscuro con anillos; la punta, encendida
      float s = e.w, ri = .5 + .5 * sin(s * 95.); m.c = mix(vec3(.045, .03, .035), vec3(.62, .50, .36), smoothstep(.35, .95, s)); m.c *= .7 + .45 * ri; m.ru = .28; m.h = .0009 * ri * (1. - s); float gr = smoothstep(.80, 1., ri) * (1. - smoothstep(.55, .8, s)); m.em = vec3(1., .10, .20) * gr * (.12 + 1.8 * mu.x * pow(.5 + .5 * cos(s * 9. - t * 5.), 4.)) + ne * smoothstep(.90, .99, s) * (1. + 4. * mu.w); }
    else if (pa < 23.5) { m.c = vec3(.016, .014, .022) * (.6 + .9 * ch1(floor(e.z * 255. + .5))); m.ru = .34; m.em = vec3(1., .06, .16) * smoothstep(.72, 1., e.w) * (.12 + 1.1 * mu.y) * step(.55, ch1(floor(e.z * 255. + .5) + 7.)); }
    else if (pa < 26.5) { m.c = vec3(.88, .82, .66); m.ru = .18; } else { m.c = vec3(1., .66, .22); m.me = 1.; m.ru = .2; } return; }
  if (pa > 5.5) { m.c = pa < 6.5 ? vec3(1., .66, .22) : pa < 8.5 ? vec3(.30, .0, .02) : vec3(.02); m.me = pa < 6.5 ? 1. : 0.; m.ru = .22; return; }
  if (pa > 1.5) { float d, an; vec3 q = ojoDe(r, d, an); m.ru = .06; m.c = mix(vec3(.95, .62, .10), vec3(.55, .05, .0), de(d - .0066, a)); m.em = mix(vec3(.55, .28, .02), vec3(1., .25, .02) * li(d - .0045, .0016, a) * 1.6, de(d - .0066, a)) * (.5 + 1.2 * mu.x); float ni = max(abs(q.x) * 2.6, abs(q.y) * .8) - .0032; m.c = mix(m.c, vec3(0.), de(ni, a)); m.em *= 1. - de(ni, a); return; }
  // laca roja con fondo negro que asoma en los hundidos, y pinceladas de oro que siguen el gesto
  float som = 1. - e.x, la0 = cfb(r * 40.); m.c = mix(vec3(.62, .010, .016), vec3(.16, .0, .012), smoothstep(.25, .75, som + .18 * la0)); m.ru = .13 + .12 * la0; m.pi = .08;
  vec2 q = vec2(ax, r.y); float o1 = seg(q, vec2(.013, .1120), vec2(.034, .1225)) - .0042, o2 = seg(q, vec2(.034, .1225), vec2(.060, .1430)) - mix(.0040, .0006, smoothstep(.034, .060, ax)); float ce = min(o1, o2) + step(r.z, .035) * 9.; float ra = 9.; for (float i = 0.; i < 3.; i++) { float d = abs(length((q - vec2(.020, .040 - .002 * i)) * vec2(1., 1.15)) - (.0215 + .0052 * i)) - .0011 * (1. - .22 * i); d += step(q.x, .022 + .002 * i) * 9. + step(.070, q.y) * 9. + smoothstep(.002, -.004, q.y) * .004; ra = min(ra, d); } ra += step(r.z, .03) * 9.;
  float fr_ = min(seg(q, vec2(.0, .135), vec2(.0, .158)) - .0024 * smoothstep(.160, .137, q.y), abs(length((q - vec2(0., .137)) * vec2(1.2, 1.)) - .0115) - .0008 + step(q.y, .138) * 9.) + step(r.z, .02) * 9.; float oro = max(de(ce, a), max(de(ra, a), de(fr_, a))); m.c = mix(m.c, vec3(1., .66, .22), oro); m.me = mix(m.me, 1., oro); m.ru = mix(m.ru, .22, oro); m.h += .0009 * smoothstep(.0008, -.0010, min(ce, min(ra, fr_)));
  float l = labios(r, a + .0002, 1.12, arr); m.c = mix(m.c, vec3(.012), l * (1. - oro)); m.ru = mix(m.ru, .12, l); if (pa > .5) m.c = vec3(.02);
  // costuras de luz: la máscara está montada sobre otra cosa
  float ju = min(abs(ax - .0705 - .06 * (r.y - .06)), 9.) + step(r.y, -.012) * 9. + step(.128, r.y) * 9.; ju = min(ju, abs(seg(q, vec2(.0, .0), vec2(.036, -.006)) - .0) + step(r.z, .06) * 9. + step(ax, .006) * 9.); { float w = fwidth(ju); if (w < .004) ju *= clamp(px * 1.35 / max(w, 1e-6), .15, 1.) ; ju /= clamp(length(vec2(n.y, n.z)), .22, 1.); } m.em += ne * li(ju, .0006, a) * (.6 + 3.2 * mu.y); m.c *= 1. - .9 * smoothstep(.0022, .0004, ju); m.h -= .0008 * smoothstep(.0020, .0003, ju);
  float cu = 1. - smoothstep(-.030, -.026, r.y); if (cu > .5) { vec2 g = vec2(u.x / .0085, r.y / .0078); g.x += .5 * mod(floor(g.y), 2.); vec2 f = fract(g) - .5; float es = length(vec2(f.x, max(f.y + .1, 0.) * 1.)) - .46; m.c = mix(vec3(.02, .02, .026), vec3(.004), smoothstep(-.03, .03, es)); m.me = .6; m.ru = .3; m.h = .0010 * smoothstep(.1, -.3, es); m.em = ne * smoothstep(.0, .05, es) * .05 * (1. + 6. * mu.x); }
}`;
// ---------- 8 · FIBRA: vidrio oscuro con luz dentro y una melena de fibra óptica ----------
GL[8] = `
void pintaCara(vec3 r, vec3 n, float pa, vec4 e, float px, float t, vec4 mu, inout Mate m){
  float a = max(px, .00012), arr; vec2 u = vue(r); float id = e.z;
  vec3 A = vec3(.05, .55, 1.), B = vec3(.85, .10, 1.), C = vec3(.10, 1., .72);
  if (pa > 15.5) { float q = ch1(floor(id * 255. + .5) + 1.), s = e.w; vec3 cl = q < .5 ? A : q < .82 ? B : C; float cor = pow(.5 + .5 * cos(s * (7. + 5. * q) - t * (1.6 + 3.4 * q) - id * 70.), 10.); m.c = vec3(.012, .02, .04); m.ru = .12; m.em = cl * (.035 + cor * (.30 + 1.7 * (q < .5 ? mu.x : q < .82 ? mu.y : mu.z))) + mix(cl, vec3(1.), .55) * smoothstep(.955, .985, s) * (1.6 + 5. * mu.z * step(.5, ch1(q * 91. + floor(t * 6.)))); return; }
  if (pa > 5.5) { m.c = pa < 6.5 ? vec3(.35, .55, .75) : vec3(.02, .03, .08); m.em = pa < 6.5 ? A * .12 : vec3(0.); m.ru = .1; return; }
  if (pa > 1.5) { float d, an; ojoDe(r, d, an); m.c = vec3(.01, .015, .03); m.ru = .04; float ra = .5 + .5 * sin(an * 26. + 3. * ch1(floor(an * 13.))); m.em = mix(C, A, smoothstep(.002, .006, d)) * de(d - .0062, a) * (.25 + .75 * ra) * smoothstep(.0020, .0032, d) * (1.1 + 2.4 * mu.y); return; }
  m.c = vec3(.010, .016, .042); m.ru = .09; m.me = .25; m.pi = 1.;
  // dentro se ve una red: nudos que se encienden y los hilos que los unen
  vec3 g = r * 74.; vec3 i = floor(g), f = fract(g); float m1 = 9., m2 = 9., hh_ = 0.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 c = vec3(x, y, z), k = i + c, o = c + .5 + .42 * (vec3(ch3(k), ch3(k + 19.), ch3(k + 37.)) * 2. - 1.) - f; float d = dot(o, o); if (d < m1) { m2 = m1; m1 = d; hh_ = ch3(k + 71.); } else m2 = min(m2, d); }
  float re = sqrt(m2) - sqrt(m1), w = a * 74.; float hi = smoothstep(.05 + w, .0, re), nu = smoothstep(.20 + w, .0, sqrt(m1)); float la_ = pow(.5 + .5 * sin(t * (1. + 3. * hh_) + hh_ * 40.), 6.); vec3 cl = mix(A, B, smoothstep(.02, .16, r.y + .03 * sin(t * .3))); m.em = cl * (hi * (.035 + .45 * mu.y * la_ + .8 * mu.x * exp(-pow((length(r - vec3(0., .05, .12)) - fract(t * .5) * .3) * 30., 2.))) + nu * la_ * (.25 + 2.2 * mu.z));
  float l = labios(r, a + .0002, 1., arr); m.em = mix(m.em, B * (.10 + .8 * mu.y), l * .8); m.ru = mix(m.ru, .05, l);
}`;
// ---------- 9 · CHORLITO y 10 · TOCHO: dos personajes nuestros de dibujo animado ----------
GL[9] = `
void pintaCara(vec3 r, vec3 n, float pa, vec4 e, float px, float t, vec4 mu, inout Mate m){
  float a = max(px, .00015), arr, ax = abs(r.x); vec2 u = vue(r); m.to = 1.; m.ru = .55; m.pi = .3;
  if (pa > 15.5) { if (pa < 16.5) { m.c = vec3(.75, .78, .85); m.me = .6; m.ru = .3; } else if (pa < 17.5) { m.c = vec3(.05, .02, .10); } else if (pa < 20.5) { m.c = vec3(1., .36, .05); m.ru = .28; m.em = vec3(1., .3, .02) * .5 * mu.w; } else if (pa < 26.5) { m.c = vec3(.98, .97, .90); m.ru = .2; } else m.c = vec3(1., .30, .05); return; }
  if (pa > 5.5) { m.c = pa < 6.5 ? vec3(.98, .97, .92) : pa < 7.5 ? vec3(.95, .30, .42) : pa < 8.5 ? vec3(1., .36, .46) : vec3(.18, .02, .10); return; }
  if (pa > 1.5) { float d, an; vec3 q = ojoDe(r, d, an); m.ru = .10; m.c = vec3(.99); float ir = de(d - .0056, a); m.c = mix(m.c, mix(vec3(.02, .72, .50), vec3(.55, 1., .62), smoothstep(.0055, .001, d)), ir); m.c = mix(m.c, vec3(.02, .01, .05), max(de(d - .0034, a), li(d - .0055, .0004, a))); m.c = mix(m.c, vec3(1.), max(de(length(q.xy - vec2(-.0019, .0020)) - .0014, a), de(length(q.xy - vec2(.0016, -.0016)) - .0007, a))); return; }
  m.c = vec3(.56, .34, .92); m.c = mix(m.c, vec3(.80, .62, 1.), smoothstep(.055, .0, length((r - vec3(0., .012, .10)) * vec3(.8, 1.2, .5))) * .8); // morro claro
  // lunares en la coronilla y mofletes
  vec2 g = vec2(u.x, r.y) / .017 + vec2(.3, .1); vec2 i = floor(g), f = fract(g) - .5 - .28 * (vec2(ch2(i), ch2(i + 7.)) - .5); float lu = (length(f) - (.16 + .16 * ch2(i + 3.))) * .017; m.c = mix(m.c, vec3(.30, .12, .66), de(lu, a) * smoothstep(.125, .140, r.y + .2 * max(0., .05 - r.z)));
  float mo = length((vec2(ax, r.y) - vec2(.050, .046)) * vec2(1., 1.2)); m.c = mix(m.c, vec3(1., .30, .52), smoothstep(.0135, .0105, mo) * step(.02, r.z) * .85);
  float na = length((r - vec3(0., .0535, .1235)) * vec3(1., 1.05, .8)); float nar = de(na - .0205, a * 2.); m.c = mix(m.c, vec3(1., .33, .05), nar); m.ru = mix(m.ru, .22, nar);
  float la = labios(r, a + .0002, .9, arr); m.c = mix(m.c, vec3(.42, .20, .74), la * .7); if (pa > .5) m.c = vec3(.36, .06, .34);
}`;
GL[10] = `
void pintaCara(vec3 r, vec3 n, float pa, vec4 e, float px, float t, vec4 mu, inout Mate m){
  float a = max(px, .00015), arr, ax = abs(r.x); vec2 u = vue(r); m.to = 1.; m.ru = .6; m.pi = .3;
  if (pa > 15.5) { if (pa < 23.5 && pa > 22.5) { float s = e.w; m.c = mix(vec3(.02, .20, .34), vec3(.05, .62, .72), .5 + .5 * sin(e.z * 90. + s * 3.)); m.ru = .7; } else if (pa < 26.5) { m.c = vec3(1., .96, .82); m.ru = .2; } else m.c = vec3(1., .75, .15); return; }
  if (pa > 5.5) { m.c = pa < 6.5 ? vec3(1., .96, .82) : pa < 7.5 ? vec3(.78, .12, .20) : pa < 8.5 ? vec3(.95, .35, .42) : vec3(.16, .01, .04); return; }
  if (pa > 1.5) { float d, an; vec3 q = ojoDe(r, d, an); m.ru = .10; m.c = vec3(1., .97, .80); float ir = de(d - .0052, a); m.c = mix(m.c, vec3(.45, .16, .02), ir); m.c = mix(m.c, vec3(.03, .01, .02), max(de(d - .0032, a), li(d - .0051, .0004, a))); m.c = mix(m.c, vec3(1.), de(length(q.xy - vec2(-.0016, .0018)) - .0012, a)); return; }
  m.c = vec3(.96, .33, .17); m.c = mix(m.c, vec3(1., .62, .36), smoothstep(.055, .012, length((r - vec3(0., .000, .10)) * vec3(.62, 1., .5))) * .85);
  vec2 g = vec2(u.x, r.y) / .0165 + vec2(.1, .6); vec2 i = floor(g), f = fract(g) - .5 - .3 * (vec2(ch2(i), ch2(i + 7.)) - .5); float lu = (length(f) - (.10 + .20 * ch2(i + 3.))) * .0165; m.c = mix(m.c, vec3(.70, .13, .10), de(lu, a) * smoothstep(.056, .068, ax + .3 * max(0., .05 - r.z)));
  float ba = step(.60, ch2(floor(vec2(u.x, r.y) / .0017))) * smoothstep(.022, .008, r.y) * smoothstep(-.034, -.022, r.y) * step(.01, r.z); m.c = mix(m.c, vec3(.55, .22, .20), ba * .55);
  float na = length((r - vec3(0., .0530, .1220)) * vec3(.75, 1.05, .8)); m.c = mix(m.c, vec3(.90, .12, .16), smoothstep(.0215, .0150, na)); m.ru = mix(m.ru, .3, smoothstep(.0215, .0150, na));
  float la = labios(r, a + .0002, 1.05, arr); m.c = mix(m.c, vec3(.80, .20, .14), la * .75); if (pa > .5) m.c = vec3(.45, .03, .06);
}`;
// GLSL de la cara k: `Mate` y `pintaCara(r, n, parte, e, px, t, mu, m)`. r = sitio en reposo respecto a la articulación de la cabeza (m); n = normal en los ejes de la cabeza; e = luz ambiente, parte, pelo o número
// de pieza, por dónde va; px = metros que ocupa un píxel; mu = graves, medios, agudos y golpe
export const LUZ_GL = `
// relieve de una altura h (m) sin tangentes: con las derivadas de la pantalla
vec3 relieve(vec3 n, vec3 p, float h){ vec3 dx = dFdx(p), dy = dFdy(p), r1 = cross(dy, n), r2 = cross(n, dx); float d = dot(dx, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); float l = length(g), m = abs(d) * 1.4; if (l > m) g *= m / l; return normalize(abs(d) * n - g); }
// la luz sobre una Mate. El que la usa define antes \`vec3 entorno(vec3 r)\`: lo que se refleja. s = sombra propia, hu = luz ambiente que llega
vec3 ilumina(Mate m, vec3 n, vec3 v, vec3 Lk, vec3 Lr, vec3 K, vec3 Rr, float s, float hu){
  float nv = max(dot(n, v), .001), nl = dot(n, Lk), nr = dot(n, Lr), f5 = pow(1. - nv, 5.);
  if (m.to > .5) { // dibujo animado: tres tonos limpios, un brillo con borde y la línea de tinta
    float l = nl * mix(.25, 1., s), w = fwidth(l) + .012, a = smoothstep(-.06 - w, -.06 + w, l), b = smoothstep(.52 - w, .52 + w, l); vec3 som = m.c * m.c * vec3(.34, .22, .50) + m.c * vec3(.10, .08, .17); vec3 c = mix(som, m.c, a) + m.c * .16 * b; c *= mix(.45, 1., smoothstep(.05, .45, hu)) * (K * .72 + .30); float h = dot(n, normalize(Lk + v)), wh = fwidth(h) + .001; c += (K * .5 + .5) * smoothstep(mix(.997, .955, m.ru) - wh, mix(.997, .955, m.ru) + wh, h) * s * (1. - smoothstep(.3, .75, m.ru) * .75); c += m.c * Rr * smoothstep(.55, .62, (1. - nv) + .35 * nr) * step(.05, nr) * 1.3; float k = smoothstep(.30, .16, nv); return c * mix(1., .05, k) + m.em; }
  vec3 F0 = mix(vec3(.045), m.c, m.me), F = F0 + (max(vec3(1. - m.ru), F0) - F0) * f5, w = m.pi * vec3(.34, .16, .11), dl = clamp((vec3(nl) + w) / (1. + w), 0., 1.) * mix(m.pi * vec3(.14, .045, .03), vec3(1.), s);
  vec3 c = m.c * (1. - m.me) * (K * 1.12 * dl + Rr * 1.05 * pow(max(nr * .92 + .08, 0.), 1.25) * mix(.4, 1., hu) + (vec3(.040, .047, .062) + K * .042 + Rr * .038) * hu * hu * (.66 + .34 * n.y));
  float a = max(m.ru * m.ru, .0035), a2 = a * a; vec3 h1 = normalize(Lk + v), h2 = normalize(Lr + v); float n1 = max(dot(n, h1), 0.), n2 = max(dot(n, h2), 0.), d1 = n1 * n1 * (a2 - 1.) + 1., d2 = n2 * n2 * (a2 - 1.) + 1., g = 1. / (4. * mix(max(nv, .1), 1., a));
  c += F * (K * min(a2 / (3.1416 * d1 * d1), 60.) * max(nl, 0.) * s + Rr * min(a2 / (3.1416 * d2 * d2), 60.) * max(nr, 0.) * .8 * hu) * g * .9;
  vec3 e = entorno(reflect(-v, n)), eb = (K * (.10 + .20 * max(nl, 0.)) + Rr * (.06 + .16 * max(nr, 0.)) + vec3(.03, .032, .04)); c += F * mix(e, eb, smoothstep(.12, .62, m.ru)) * mix(.2, 1., hu) * mix(.6, 1., s);
  return c + Rr * pow(1. - nv, 3.) * .42 * max(nr + .35, 0.) * hu * (1. - m.me * .5) + m.em; }
`;
export const carasGL = k => MATE_GL + COMUN + (GL[k] || 'void pintaCara(vec3 r, vec3 n, float pa, vec4 e, float px, float t, vec4 mu, inout Mate m){}');
