// VISUALES 2 · CIRCUITO, UN SOLO HILO y LÁMINAS (estilos 4, 5 y 6 de Cuerpo 3D, cuerpofx.js). Notas y medidas: notas/automata.md
//  4 Circuito: calco en vectorial del vídeo 1000538503. Cuerpo de laca negra con costuras de neón y laberintos en las articulaciones, dos tentáculos en aro, tres aros planos y racimos de bolas.
//  5 Un solo hilo (hilo.js) y 6 Láminas (laminas.js): dos piezas nuestras con la misma esencia. Se cargan al elegirlas.
// Aquí no hay ninguna imagen: cada línea es una distancia calculada en la gráfica, así que se ve igual de fina a cualquier tamaño.
import { compile } from './depth.js';
import { lim } from './cuerpo.js';
export const H = `#version 300 es
precision highp float; precision highp int;
`;
// tramos del cuerpo en reposo: de qué junta a cuál, cuánto se alarga y su grueso (m). Sirven para saber en qué parte cae cada punto de la piel
const TR0 = [['head', null, .15, .100], ['neck', 'head', 1, .055], ['spine_3', 'neck', 1, .150], ['spine_1', 'spine_3', 1, .130], ['hips', null, .05, .150]];
const TRL = [['arm', 'elbow', 1, .050], ['elbow', 'hand', 1, .038], ['hand', 'hand_middle_1', 2.0, .040], ['leg', 'knee', 1, .080], ['knee', 'foot', 1, .050], ['foot', 'toe_base', 1.3, .075]];
export const NT = 17;
// bolas: junta (o punto medio de dos), adelante (m) y radio
const BO = [['spine_1', 'hips', .015, .128], ['spine_2', 'spine_3', .02, .122], ['neck', null, .02, .062]], BOL = [['arm', null, 0, .070], ['elbow', null, 0, .047], ['hand', null, 0, .034], ['knee', null, .012, .064], ['foot', null, 0, .050]];
export const NBO = 13;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nor = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
// los tramos y las bolas de este cuerpo, en reposo (cambian con la identidad)
export function tramos(C) { const M = C.M, J = n => { const j = M.ix[n]; return [C.J[j * 3], C.J[j * 3 + 1], C.J[j * 3 + 2]]; }, A = new Float32Array(NT * 4), B = new Float32Array(NT * 4), X = new Float32Array(NT * 3), jun = []; let i = 0;
  const pon = (a, b, r, k, ja, jb) => { A.set([...a, r], i * 4); B.set([...b, k], i * 4); const z = nor(sub(b, a)), f = Math.abs(z[0] * M.frente[0] + z[1] * M.frente[1] + z[2] * M.frente[2]) > .8 ? M.arriba : M.frente; X.set(nor(sub(f, z.map(v => v * (z[0] * f[0] + z[1] * f[1] + z[2] * f[2])))), i * 3); jun.push([ja, jb]); i++; };
  const cab = (a, n, l) => n === 'head' ? [a[0] + M.frente[0] * .015, a[1] + l, a[2] + M.frente[2] * .015] : [a[0], a[1] + l, a[2]];
  for (const [a, b, l, r] of TR0) { const p = J(a); if (a === 'hips') pon([p[0], p[1] - .06, p[2]], [p[0], p[1] + l, p[2]], r, 4, a, a); else if (!b) pon(p, cab(p, a, l), r, 0, a, a); else pon(p, J(b), r, i, a, b); }
  for (const s of ['left_', 'right_']) TRL.forEach(([a, b, l, r], k) => { const p = J(s + a), q = J(s + b); pon(p, p.map((v, j) => v + (q[j] - v) * l), r, 5 + k, s + a, s + b); });
  const O = new Float32Array(NBO * 4), oj = []; let o = 0; const bo = (a, b, d, r) => { const p = J(a), q = b ? J(b) : p; O.set([(p[0] + q[0]) / 2 + M.frente[0] * d, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 + M.frente[2] * d, r], o++ * 4); oj.push(a); };
  for (const b of BO) bo(...b); for (const s of ['left_', 'right_']) for (const [a, , d, r] of BOL) bo(s + a, null, d, r);
  // cada bola, a la medida de este cuerpo: que asome siempre por la piel (en un torso grueso, las de fábrica se quedaban dentro)
  const V = C.P, n = M.nv, F = M.frente; for (let b = 0; b < NBO; b++) { const x = O[b * 4], y = O[b * 4 + 1], z = O[b * 4 + 2], r0 = O[b * 4 + 3]; let mx = 0, s = 0, k = 0; const t = b < 3 ? null : TRL.findIndex(q => jun[5 + TRL.indexOf(q)] && 'left_' + q[0] === oj[b] || 'right_' + q[0] === oj[b]), j = t === null ? 0 : 5 + Math.max(0, t) + (b > 7 ? 6 : 0), e = t === null ? null : nor([B[j * 4] - A[j * 4], B[j * 4 + 1] - A[j * 4 + 1], B[j * 4 + 2] - A[j * 4 + 2]]);
    for (let v = 0; v < n; v++) { if (M.mat[v] > 1) continue; const p = V[v * 3] - x, q = V[v * 3 + 1] - y, w = V[v * 3 + 2] - z; if (!e) { const l = Math.abs(p * M.izq[0] + w * M.izq[2]); if (b < 2) { if (Math.abs(q) < .03 && l < .24) mx = Math.max(mx, l); } else if (Math.abs(q) < .035 && l < .045) mx = Math.max(mx, p * F[0] + w * F[2]); } else { const d = Math.hypot(p, q, w); if (d < r0 * 2.1 && Math.abs(p * e[0] + q * e[1] + w * e[2]) < .014) { s += d; k++; } } }
    if (!e) { if (mx > .02) O[b * 4 + 3] = b < 2 ? Math.min(.125, mx * (b ? .60 : .66)) : Math.max(r0, Math.sqrt(mx * mx + .0016)); } else if (k > 3) O[b * 4 + 3] = Math.max(r0 * .85, Math.min(r0 * 1.6, 1.16 * s / k)); }
  return { A, B, X, O, jun, oj }; }

// en qué tramo cae cada vértice (255 = ojos y dientes), a qué altura de él y a qué distancia del eje. Sin objetos: son 37.000 vértices por 17 tramos
export function porTramo(C, { A, B }) { const M = C.M, n = M.nv, V = C.P, S = new Uint8Array(n), T = new Float32Array(n), W = new Float32Array(n), D = new Float32Array(NT * 4); for (let i = 0; i < NT; i++) { let l = 0; for (let k = 0; k < 3; k++) { D[i * 4 + k] = B[i * 4 + k] - A[i * 4 + k]; l += D[i * 4 + k] ** 2; } D[i * 4 + 3] = l; }
  for (let v = 0; v < n; v++) { const x = V[v * 3], y = V[v * 3 + 1], z = V[v * 3 + 2]; let bm = 1e9; for (let i = 0, j = 0; i < NT; i++, j += 4) { const px = x - A[j], py = y - A[j + 1], pz = z - A[j + 2], dx = D[j], dy = D[j + 1], dz = D[j + 2], h = (px * dx + py * dy + pz * dz) / D[j + 3], k = h < 0 ? 0 : h > 1 ? 1 : h, qx = px - dx * k, qy = py - dy * k, qz = pz - dz * k, w = qx * qx + qy * qy + qz * qz, r = A[j + 3], m = w / (r * r); if (m < bm) { bm = m; S[v] = i; T[v] = h; W[v] = w; } } W[v] = Math.sqrt(W[v]); if (M.mat[v] > 1) S[v] = 255; } return { S, T, W, D }; }

// ---- lo común en la gráfica: piel de 88 juntas, colores, líneas y laberintos
export const PIEL = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in uvec4 aI; layout(location=3) in vec4 aW; layout(location=4) in float aM; layout(location=5) in float aC;
void piel_(highp sampler2D B, int fila, vec3 P, vec3 N, uvec4 I, vec4 W, out vec3 o, out vec3 n){ vec4 p = vec4(P, 1.0); o = vec3(0.0); n = vec3(0.0); for (int k = 0; k < 4; k++) { float w = W[k]; if (w <= 0.0) continue; int i = int(I[k]) + fila; vec4 r0 = texelFetch(B, ivec2(0, i), 0), r1 = texelFetch(B, ivec2(1, i), 0), r2 = texelFetch(B, ivec2(2, i), 0); o += w * vec3(dot(r0, p), dot(r1, p), dot(r2, p)); n += w * vec3(dot(r0.xyz, N), dot(r1.xyz, N), dot(r2.xyz, N)); } }
`;
export const COMUN = `uniform float t, tono, sat; uniform vec3 cA, cR; uniform float esp;
float h1(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
vec4 h4(float p){ vec4 q = fract(vec4(p) * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
float h31(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
// color de una línea: el arcoíris del vídeo (con sus verdes agua y sus malvas) o la mezcla de los dos colores de la paleta
vec3 neon(float h){ vec3 c = clamp(abs(fract(h + tono + vec3(0., .6667, .3333)) * 6. - 3.) - 1., 0., 1.); c = c * c * (3. - 2. * c); c = mix(vec3(dot(c, vec3(.3, .55, .15))), c, sat); c = mix(c, vec3(1.), .17) * vec3(.80, .74, .92); float k = .5 + .5 * sin((h + tono) * 6.2832); return esp > .5 ? c * vec3(1., .92, 1.12) : mix(cA, cR, k); }
float raya(float d, float a){ float f = fwidth(d) + 1e-6; return (1. - smoothstep(a - f * .7, a + f * .7, d)); }
// laberinto: cada casilla pone una figura (marcos, puntas de flecha, hexágonos, barras, escuadras) y lo que se dibuja son las curvas a igual distancia de todas ellas. De ahí salen los marcos unos dentro de otros
// y los empalmes a inglete del vídeo. q.x en casillas, q.y de -1 a 1; da (línea, relleno)
vec2 lab(vec2 q, float sem, float nc, float paso){ float i0 = floor(q.x), d = 1e3, id = 0.; for (int k = -1; k <= 1; k++) { float i = i0 + float(k); vec4 h = h4(mod(i, nc) + sem * 57.3 + .5); vec2 p = vec2(q.x - i - .5 - (h.x - .5) * .4, q.y * .62); float ty = floor(h.z * 7.), s = h.w < .5 ? -1. : 1., e;
    if (ty < 1.) e = max(abs(p.x) - .10 - .12 * h.w, abs(p.y) - .10);
    else if (ty < 2.) e = abs(p.x * s + abs(p.y) * .75) - .03;
    else if (ty < 3.) e = max(abs(p.y), abs(p.x) * .86 + abs(p.y) * .5) - .10;
    else if (ty < 4.) { p.y = abs(p.y) - .30; e = max(abs(p.x) - .30, abs(p.y) - .02); }
    else if (ty < 5.) e = abs(p.x) - .05;
    else if (ty < 6.) { p.y *= s; e = min(max(abs(p.x) - .30, abs(p.y - .22) - .01), max(abs(p.x - .16 * s) - .01, abs(p.y + .06) - .28)); }
    else { p.y *= s; e = max(p.x * .9 + p.y * .45, max(-p.x * .9 + p.y * .45, -p.y)) - .10; }
    if (e < d) { d = e; id = h.y; } }
  float x = d / paso, f = fwidth(d) / paso, l = abs(fract(x) - .5) * 2., w = smoothstep(.72 - f, .72 + f, l); w = mix(w, .26, smoothstep(.55, 1.1, f)); float re = step(d, paso * 1.0) * step(.80, id); return vec2(w * (1. - re), re); }
`;
// las luces del plató reflejadas en la laca: dos focos blancos pequeños, un ventanal azul arriba y uno rojo abajo. y = altura del punto
export const LUCES = `uniform vec3 lA, lB; uniform float fuerza;
float caja_(vec3 r, vec3 l, vec2 m, float b){ float z = dot(r, l); if (z < .02) return 0.; vec3 x = normalize(cross(vec3(0., 1., 0.), l)), y = cross(l, x); vec2 u = vec2(dot(r, x), dot(r, y)) / z; vec2 d = smoothstep(m + b, m - b, abs(u)); return d.x * d.y; }
vec3 plato(vec3 r, float y, float ru){ vec3 c = vec3(0.); float b = .02 + ru; c += vec3(1., .98, .95) * 5.0 * caja_(r, normalize(vec3(.38, .42, .82)), vec2(.075, .10), .012 + ru * .4); c += vec3(.75, .85, 1.) * 3.2 * caja_(r, normalize(vec3(-.62, .30, .72)), vec2(.05, .16), .012 + ru * .4);
  c += lA * 2.0 * caja_(r, normalize(vec3(-.80, .45, .40)), vec2(.55, .40), .10 + b) * smoothstep(.55, 1.15, y); c += lA * 1.1 * caja_(r, normalize(vec3(.95, .25, .10)), vec2(.30, .8), .10 + b) * smoothstep(.45, 1.1, y);
  c += lB * 2.9 * caja_(r, normalize(vec3(.72, -.10, .68)), vec2(.38, .50), .08 + b) * (1. - smoothstep(.70, 1.20, y)); c += lB * 2.1 * caja_(r, normalize(vec3(-.85, .05, .50)), vec2(.25, .60), .08 + b) * (1. - smoothstep(.70, 1.15, y)); return c * fuerza; }
`;
const VS_C = H + PIEL + `uniform highp sampler2D B; uniform mat4 VP; out vec3 vP, vN, vR; out float vC; flat out float vM; void main(){ piel_(B, 0, aP, aN, aI, aW, vP, vN); vR = aP; vC = aC; vM = aM; gl_Position = VP * vec4(vP, 1.0); }`;
const FS_C = H + COMUN + LUCES + `in vec3 vP, vN, vR; in float vC; flat in float vM; out vec4 o;
uniform vec3 eye, fr, iz; uniform vec4 sA[${NT}], sB[${NT}], bo[${NBO}], ond[4]; uniform vec3 sX[${NT}]; uniform float lin, golpe, agudo, fino;
float olas(float c){ float s = 0.; for (int i = 0; i < 4; i++) { float x = (c - ond[i].x) / ond[i].z; s += ond[i].y * exp(-x * x); } return s; }
// costuras: bordes de casillas irregulares estiradas a lo largo del miembro. Salen curvas largas que se juntan de tres en tres, como las del vídeo
vec2 costura(vec2 x, float n, float sem){ vec2 c = floor(x), f = x - c; vec2 mg, mr; float md = 8.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j), k = c + g; vec4 h = h4(mod(k.x, n) + k.y * 17. + sem * 91.7); vec2 r = g + .5 + (h.xy - .5) * .72 - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
  float e = 8.; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(i, j), k = c + g; vec4 h = h4(mod(k.x, n) + k.y * 17. + sem * 91.7); vec2 r = g + .5 + (h.xy - .5) * .72 - f; if (dot(mr - r, mr - r) > 1e-4) e = min(e, dot(.5 * (mr + r), normalize(r - mr))); } vec2 k = c + mg; return vec2(e, h1(mod(k.x, n) * 3.7 + k.y * 11. + sem)); }
void main(){ if (vM > 1.5) { if (vM < 2.5) discard; }   // la córnea no se ve
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 v = normalize(eye - vP), r = vR; float nv = max(dot(n, v), 0.); bool ojo = vM > 1.5;
  // en qué tramo cae y cuánto falta para el siguiente
  float m1 = 1e9, m2 = 1e9, tt = 0., rho = .05; int s1 = 0; vec3 q1 = vec3(0.); for (int i = 0; i < ${NT}; i++) { vec3 a = sA[i].xyz, d = sB[i].xyz - a; float k = clamp(dot(r - a, d) / dot(d, d), 0., 1.); vec3 q = r - a - d * k; float l = length(q), m = l / sA[i].w; if (m < m1) { m2 = m1; m1 = m; s1 = i; tt = dot(r - a, d) / dot(d, d); q1 = q; rho = l; } else if (m < m2) m2 = m; }
  float bd = 1e9; int bi = 0; for (int i = 0; i < ${NBO}; i++) { vec3 q = r - bo[i].xyz; if (i < 2) q -= fr * dot(q, fr); float d = length(q) / bo[i].w; if (d < bd) { bd = d; bi = i; } }
  bool cab = s1 == 0; float h0 = float(s1), li = 0., re = 0., id = 0., hue; float an = max(.8, fino);   // grueso de la línea, en píxeles
  if (cab) { vec3 c = sA[0].xyz + vec3(0., .085, 0.), d = normalize(r - c); vec2 e = vec2(dot(d, iz), dot(d, fr)); float a1 = -2., a2 = -2.; vec3 b1 = vec3(0.); for (int i = 0; i < 15; i++) { float u = float(i), y, ph; if (i == 0) { y = -.10; ph = 0.; } else if (i < 6) { y = .62; ph = (u - 1.) * 1.2566 + .62; } else if (i < 11) { y = -.02 + .28 * sin(u * 2.); ph = 1.45 + (u - 6.) * .80; } else if (i == 11) { y = 1.; ph = 0.; } else { y = -.72; ph = (u - 12.) * 2.09; }
      float w = sqrt(max(0., 1. - y * y)); vec3 s = iz * sin(ph) * w + fr * cos(ph) * w + vec3(0., y, 0.); float k = dot(s, d) + (i == 0 ? .14 : 0.); if (k > a1) { a2 = a1; a1 = k; id = u / 15.; } else if (k > a2) a2 = k; }
    float d2 = a1 - a2; li = raya(d2 / fwidth(d2), an); if (d.y < -.55) li *= .4; hue = .28 + id * .25 + d.x * .15; }
  else { vec3 z = normalize(sB[s1].xyz - sA[s1].xyz), x = sX[s1], y = cross(z, x); float ph = atan(dot(q1, y), dot(q1, x)) / 6.28319; int kd = int(sB[s1].w + .5); vec2 nn = kd == 2 ? vec2(7., 2.) : kd == 3 ? vec2(6., 1.5) : kd == 4 ? vec2(6., .42) : kd == 8 ? vec2(4., 1.7) : kd == 9 ? vec2(4., 1.5) : kd == 7 ? vec2(4., 3.4) : kd == 10 ? vec2(5., 2.6) : vec2(3., 1.5);
    vec2 c = costura(vec2((ph + .06 * sin(tt * 6.)) * nn.x, tt * nn.y), nn.x, h0); id = c.y; float f = fwidth(c.x); li = f < .4 ? raya(c.x / max(f, 1e-5), an) : 0.; float b = (m2 - m1), fb = fwidth(b); if (fb < .5) li = max(li, raya(b / max(fb, 1e-5), an) * .8); hue = .60 + .07 * sin(h0 * 2.4) + tt * .16 + id * .22 + (r.y < .85 ? .30 : 0.); }
  float bola = 0.; vec3 n0 = n; if (bd < 1. && !cab) { bola = 1.; vec3 d = normalize(r - bo[bi].xyz), a = abs(d); vec2 u = a.z > max(a.x, a.y) ? d.xy / a.z : a.x > a.y ? d.zy / a.x : d.xz / a.y; if (bi < 2) { vec3 q = r - bo[bi].xyz; u = vec2(dot(q, iz), q.y) / bo[bi].w; d = normalize(iz * u.x + vec3(0., u.y, 0.) + sign(dot(n0, fr) + 1e-4) * fr * sqrt(max(.02, 1. - dot(u, u)))); } float k = max(abs(u.x), abs(u.y)), g = bi < 2 ? 5.5 : 3.6, x = k * g, f = fwidth(x), l = abs(fract(x) - .5) * 2.; li = mix(smoothstep(.42 - f, .42 + f, 1. - l), .35, smoothstep(.5, 1., f)) * step(.0, bd); n = d; nv = max(dot(normalize(vN * .25 + d), v), 0.); float ar = (1. - bd) / fwidth(bd); li = max(li, 1. - smoothstep(1., 2.2, ar)); hue = .70 + .10 * sin(float(bi) * 1.9) + .06 * k; }
  // laca: cada chapa mira un poco hacia otro lado, así el reflejo se rompe en trozos
  vec3 ce = floor(r * vec3(34., 17., 34.) + vec3(0., h0 * .37, 0.)), cg = floor(r * vec3(15., 9., 15.)); float hc = h31(ce), hg = h31(cg + 3.); vec3 tl = ((vec3(hc, h31(ce + 7.), h31(ce + 13.)) - .5) * .55 + (vec3(hg, h31(cg + 5.), h31(cg + 11.)) - .5) * .45) * (bola < .5 && !cab ? 1. : .06); if (bola > .5) { vec3 nb = n; n = normalize(n0 + .55 * (n0 * 0. + normalize(cross(cross(n0, nb), n0) + n0 * .6) - n0)); } vec3 nn = normalize(n + tl + (id - .5) * .14 * (cab ? 0. : 1.) * vec3(.6, .4, .3)); vec3 rf = reflect(-v, nn); vec3 rl = vec3(dot(rf, iz), rf.y, dot(rf, fr));
  float fres = .16 + .84 * pow(1. - nv, 4.); vec3 c = plato(rl, vP.y, .02) * fres * (ojo ? 1.5 : 1.) * (bola > .5 ? .7 : cab ? .8 : .45 + 1.1 * hc); c += (lA * smoothstep(.5, 1.2, vP.y) + lB * (1. - smoothstep(.6, 1.2, vP.y))) * .016 * fuerza;
  float w = olas(vC), viva = .62 + .38 * sin(t * .7 + hue * 9. + h0), lz = lin * (.30 + .42 * viva + 1.5 * w + .30 * golpe); vec3 k = neon(hue + (r.y - 1.) * .16 + .05 * sin(t * .21));
  float bor = mix(.35, 1., smoothstep(0., .35, nv)); c += k * li * lz * bor * (ojo ? 0. : 1.) * (bola > .5 ? .82 : 1.); c += mix(k, vec3(1.), .6) * re * lz * 2.2; c += k * w * .10 * pow(1. - nv, 1.5); o = vec4(c, 1.); }`;
// ---- tentáculos: un tubo cerrado en aro que ondula, vértices sin búfer (una tira por rodaja)
const NTU = 200, LTU = 16;
const VS_T = H + `uniform mat4 VP; uniform vec4 tu; uniform vec4 on; uniform float t, gir, gordo; uniform vec3 cen; out vec3 vP, vN; out vec2 vU; const float N = ${NTU}., L = ${LTU}.;
vec3 eje(float a){ float b = a + gir, h = tu.y + on.x * sin(2. * b + t * on.z + tu.w) + on.y * sin(3. * a - t * on.w * 1.3 + tu.w * 2.); float R = tu.x * (1. + .07 * sin(2. * a + t * .5 + tu.w) + .04 * sin(3. * b - t * .31)); return cen + vec3(sin(b) * R, h, cos(b) * R); }
void main(){ float u = float(gl_InstanceID) + float(gl_VertexID & 1), k = float(gl_VertexID >> 1) / L, a = u / N * 6.2831853, p = k * 6.2831853; vec3 c = eje(a), z = normalize(eje(a + .01) - eje(a - .01)), x = normalize(cross(vec3(0., 1., 0.), z)), y = cross(z, x); vec3 n = x * cos(p) + y * sin(p); float g = tu.z * gordo * (1. + .10 * sin(a * 9. + tu.w) * sin(a * 4.)); vP = c + n * g; vN = n; vU = vec2(u / N, k); gl_Position = VP * vec4(vP, 1.); }`;
const FS_T = H + COMUN + LUCES + `in vec3 vP, vN; in vec2 vU; out vec4 o; uniform vec3 eye, fr, iz; uniform float lin, sem, golpe; uniform vec4 cu[3];
void main(){ vec3 n = normalize(vN), v = normalize(eye - vP); if (dot(n, v) < 0.) discard; float nv = dot(n, v); const float NC = 30.; vec2 q = vec2(vU.x * NC, abs(fract(vU.y + .25) * 2. - 1.) * 2. - 1.); vec2 l = lab(q, sem, NC, .118); float a = vU.x * 6.2831853;
  float ve = .5 + .5 * sin(a * 3. + sem * 4. + t * .35) * .6 + .5 * sin(a * 5. - t * .27 + sem) * .5; ve = mix(.16, 1., smoothstep(.30, .85, ve));   // trozos que se apagan y se encienden
  float cue = 0.; for (int i = 0; i < 3; i++) { float d = abs(fract(vU.x - cu[i].x + .5) - .5) / cu[i].y; cue += cu[i].z * exp(-d * d); }   // luces que recorren el tubo
  vec3 k = neon(vU.x * 2. + sem * .37 + vP.y * .10 + .08 * sin(t * .11)); float lz = lin * (ve * (.62 + .28 * golpe) + cue * 1.7), bor = mix(.30, 1., smoothstep(0., .45, nv));
  vec3 rf = reflect(-v, n), rl = vec3(dot(rf, iz), rf.y, dot(rf, fr)); vec3 c = plato(rl, vP.y, .06) * (.03 + .35 * pow(1. - nv, 4.)) * .6; c += k * l.x * lz * bor + mix(k, vec3(1.), .12) * l.y * lz * .62 * (.45 + .55 * nv); o = vec4(c, 1.); }`;
// ---- aros planos: una cinta de fichas (flechas, barras, píldoras, dobles líneas)
const NAR = 144;
const VS_A = H + `uniform mat4 VP; uniform vec3 cen; uniform vec4 ar; out vec2 vU; out vec3 vP; void main(){ float u = float(gl_InstanceID + (gl_VertexID & 1)) / ${NAR}., k = float(gl_VertexID >> 1), a = u * 6.2831853 + ar.w; vP = cen + vec3(sin(a) * ar.x, ar.y + (k - .5) * ar.z, cos(a) * ar.x); vU = vec2(u, k * 2. - 1.); gl_Position = VP * vec4(vP, 1.); }`;
const FS_A = H + COMUN + `in vec2 vU; in vec3 vP; out vec4 o; uniform float lin, sem, golpe, largo; uniform vec4 cu[3];
void main(){ const float N = 19.; float u = vU.x + .010 * sin(vU.x * 31.4159 + sem) + .006 * sin(vU.x * 81.6814 + sem * 2.); float x = u * N, i = mod(floor(x), N), f = fract(x); vec4 h = h4(i + sem * 71.3); float L = largo / N, s = (f - .5) * L, y = vU.y, ty = floor(h.x * 7.), m = 0., px = fwidth(vU.x * largo), py = fwidth(y); float dir = h.y < .5 ? -1. : 1.;
  if (abs(s) < L * .46) { if (ty < 2.) { float p = 1.05, k = s / p, g = (fract(k) - .5) * p * dir; if (abs(s) < L * .40) { float d = abs(length(vec2(g + .55, y * .85)) - .80); m = 1. - smoothstep(.055, .055 + px * 1.2, d); m *= step(g, .5); } }
    else if (ty < 3.) { float p = .78, g = abs(fract(s / p) - .5) * p; m = 1. - smoothstep(.085, .085 + px, g); m *= step(abs(y), .82) * step(abs(s), L * .34); }
    else if (ty < 4.) { float d = length(vec2(max(abs(s) - L * .40, 0.), y * .8)); m = (1. - smoothstep(.62, .62 + py + .02, d)) * (.35 + .65 * (.5 + dir * s / L)); }
    else if (ty < 6.) { float a = max(.10, py * .9); m = 1. - smoothstep(a, a + py, abs(abs(y) - .55)); m *= y * dir > 0. ? 1. : step(abs(s), L * .22); }
    else { if (h.z < .5) { float d = abs(length(vec2(s / (L * .30), y * .9)) - .82), g = fwidth(d); m = 1. - smoothstep(.05, .05 + g, d); } } m *= step(.12, h.w) * (.35 + .65 * h.z); }
  float cue = 0.; for (int k = 0; k < 3; k++) { float d = abs(fract(vU.x - cu[k].x + .5) - .5) / cu[k].y; cue += cu[k].z * exp(-d * d); }
  if (m < .02) discard; vec3 k = neon(vU.x * 1. + sem * .31 + .1); o = vec4(k * m * lin * (.80 + .45 * golpe + 1.6 * cue), m); }`;
// ---- bolas: esferas de verdad en un cuadrado, con el brillo de cuatro focos cuadrados
const VS_B = H + `layout(location=0) in vec4 a; layout(location=1) in vec4 b; uniform mat4 VP; uniform vec3 rx, ry; out vec2 q; out vec4 k; void main(){ q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; k = b; gl_Position = VP * vec4(a.xyz + (rx * q.x + ry * q.y) * a.w, 1.); }`;
const FS_B = H + `in vec2 q; in vec4 k; out vec4 o; uniform float lin; void main(){ float r = dot(q, q), f = fwidth(r); if (r > 1.) discard; vec3 n = vec3(q, sqrt(1. - r)), rf = vec3(2. * n.z * n.xy, 2. * n.z * n.z - 1.); vec3 c = k.rgb * (.20 + .62 * n.z + .25 * max(0., dot(n, vec3(-.5, .6, .6)))); float s = 0.; vec2 u = rf.xy / max(rf.z, .05);
  for (int i = 0; i < 4; i++) { vec2 p = vec2(i & 1, i >> 1) * .80 - vec2(.40, .28); vec2 d = abs(u - p); s += step(max(d.x, d.y), .17) * step(.05, rf.z); } c = c * lin + vec3(1.) * min(s, 1.) * 1.5 * k.a; o = vec4(c * min(1., k.a * 2.), 1.); }`;

const PAL_E = 5, NB = 260;
export class Automata {
  constructor(gl) { this.gl = gl; this.p = {}; this.va0 = gl.createVertexArray(); this.bolas = []; this.cu = [[.1, .05, 0, .11], [.45, .05, 0, -.08], [.8, .05, 0, .15]]; this.gir = 0; this.gA = [0, 0, 0]; this.pj = {}; this.gol = 0; }
  pr(k, v, f) { return this.p[k] ||= compile(this.gl, v, f); }
  comun(p, q) { const gl = this.gl, u = p.u, P = q.P; gl.useProgram(p.p); const f = (n, v) => { if (u[n] !== undefined) gl.uniform1f(u[n], v); }, v3 = (n, v) => { if (u[n] !== undefined) gl.uniform3fv(u[n], v); };
    f('t', q.t); f('tono', q.tono); f('sat', q.esp ? .92 : 1); f('esp', q.esp ? 1 : 0); v3('cA', q.pal.a); v3('cR', q.pal.r); v3('lA', q.esp ? [.10, .18, 1.0] : q.pal.r); v3('lB', q.esp ? [1.0, .035, .03] : q.pal.a); f('fuerza', (P.cuBrillo ?? 1) * (.85 + .5 * q.gol)); v3('eye', q.eye); v3('fr', q.M.frente); v3('iz', q.M.izq); f('golpe', q.gol); f('agudo', q.lv[2] || 0); if (u.VP !== undefined) gl.uniformMatrix4fv(u.VP, false, q.VP); if (u.cu !== undefined) gl.uniform4fv(u.cu, this.cuF); return u; }
  // la cámara de cada pieza. Circuito: la del vídeo (4,77 m, ojo a 1,57 m, 32,4° de alto), casi quieta
  otra(est) { const k = est === 5 ? 'hilo' : 'laminas'; if (this[k]) return this[k]; if (!this.pide) this.pide = (est === 5 ? import('./hilo.js') : import('./laminas.js')).then(m => { this[k] = new m.default(this.gl, this); this.pide = null; }).catch(e => { console.warn('Cuerpo 3D, ' + k, e); setTimeout(() => { this.pide = null; }, 4000); }); return null; }
  antes(est, q) { q.tinta = h => { h += q.tono; if (!q.esp) { const k = .5 + .5 * Math.sin(h * 6.2832); return q.pal.a.map((v, i) => v * k + q.pal.r[i] * (1 - k)); } return [0, .6667, .3333].map(o => { let c = lim(Math.abs(((h + o) % 1 + 1) % 1 * 6 - 3) - 1); return c * c * (3 - 2 * c) * .55 + .24; }); };
    const ti = q.P.cuTiro || 0; q.tiro = this.tiro !== undefined && ti !== this.tiro; this.tiro = ti; const g = q.tiro || q.pu.r <= q.dt * 1.01 ? 1 : 0; q.g = g; this.gol = Math.max(g, this.gol * Math.exp(-q.dt * 6)); q.gol = this.gol * (q.P.cuLuz ?? 1); if (this.verT !== q.C.ver || !this.tr) { this.tr = tramos(q.C); this.verT = q.C.ver; } q.tr = this.tr; if (est > 4) this.otra(est)?.antes?.(q); }
  camara(est, q) { const t = q.t; if (est === 5) return { fov: .60, d: 4.45, y: .93, pit: .19 + .06 * Math.sin(t * .09), yaw: Math.sin(t * .11) * .55 }; if (est === 6) return { fov: .56, d: 4.6, y: .98, pit: .34 + .14 * Math.sin(t * .10), yaw: Math.sin(t * .083) * .7 }; return { fov: .5655, d: 4.80, y: .995, pit: .1201, yaw: Math.sin(t * .13) * .10 }; }
  pinta(est, q) { if (est === 4) this.circuito(q); else this.otra(est)?.pinta(q); }
  // q = { P, t, dt, lv, W, H, C, M, mar, pu, ond, pal, esp, tono, VP, eye, cen, tB, va, dib, T }
  circuito(q) { const gl = this.gl, { P, t, dt, lv, C, M } = q; const g = q.g;
    // relojes: el tubo da una vuelta cada 17 s, como en el vídeo; los graves lo empujan y cada golpe manda una luz por él
    const vel = P.cuLuzV ?? 1, em = 1 + 1.1 * q.pu.e * (P.cuLuz ?? 1); this.gir += dt * .37 * vel * em * (P.cuGira ?? 1); this.gA[0] -= dt * .16 * vel * em; this.gA[1] += dt * .21 * vel * em; this.gA[2] -= dt * .19 * vel * em; if (q.tiro) for (const c of this.cu) c[2] = 1.6; if (g) { this.ic = ((this.ic || 0) + 1) % 3; const c = this.cu[this.ic]; c[2] = 1; c[0] = Math.random(); }
    this.cuF ||= new Float32Array(12); this.cu.forEach((c, i) => { c[0] = (c[0] + dt * c[3] * vel * (1 + em)) % 1; c[2] *= Math.exp(-dt * 1.1); this.cuF.set([c[0], .022, c[2] * (P.cuLuz ?? 1), 0], i * 4); });
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    // el cuerpo
    let p = this.pr('c', VS_C, FS_C), u = this.comun(p, q); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, q.tB); gl.uniform1i(u.B, 0); gl.uniform4fv(u.sA, this.tr.A); gl.uniform4fv(u.sB, this.tr.B); gl.uniform3fv(u.sX, this.tr.X); gl.uniform4fv(u.bo, this.tr.O); gl.uniform4fv(u.ond, q.ond); gl.uniform1f(u.lin, P.cuLinea ?? 1); gl.uniform1f(u.fino, .95 * q.h0 / 1280 * (P.cuGrueso ?? 1)); q.dib();
    const cen = [this.cx = (this.cx || 0) + (q.cad[0] - (this.cx || 0)) * Math.min(1, dt * 1.2), 0, this.cz = (this.cz || 0) + (q.cad[2] - (this.cz || 0)) * Math.min(1, dt * 1.2)];
    gl.bindVertexArray(this.va0);
    // tentáculos y aros
    const nT = Math.round(P.cuTub ?? 2), am = (P.cuOnda ?? 1) * (1 + .7 * q.pu.e);
    if (nT) { p = this.pr('t', VS_T, FS_T); u = this.comun(p, q); gl.uniform3fv(u.cen, cen); gl.uniform1f(u.lin, P.cuLinea ?? 1); gl.uniform1f(u.gordo, 1 + .10 * q.gol); [[[.95, 1.47, .050, 0], [.070, .025, .55, .42], 1, 1], [[.98, .56, .050, 2.1], [.13, .045, .47, .38], 2.7, 1], [[1.05, 1.02, .042, 4.0], [.20, .05, .40, .5], 5.2, -1]].slice(0, nT).forEach(([a, o, s, d]) => { gl.uniform4fv(u.tu, a); gl.uniform4f(u.on, o[0] * am, o[1] * am, o[2], o[3]); gl.uniform1f(u.sem, s); gl.uniform1f(u.gir, this.gir * d); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (LTU + 1) * 2, NTU); }); }
    const nA = Math.round(P.cuAros ?? 3); if (nA) { p = this.pr('a', VS_A, FS_A); u = this.comun(p, q); gl.uniform3fv(u.cen, cen); gl.uniform1f(u.lin, P.cuLinea ?? 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); [[1.98, 1], [.03, 5], [1.0, 3], [1.5, 8], [.5, 11]].slice(0, nA).forEach(([y, s], i) => { gl.uniform4f(u.ar, .945, y, .034, this.gA[i % 3] + i); gl.uniform1f(u.sem, s); gl.uniform1f(u.largo, 5.94 / .017); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, NAR); }); gl.disable(gl.BLEND); gl.depthMask(true); }
    this.racimos(q, dt); gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST); }
  // bolas: salen en racimos de lo que se mueve deprisa (manos, pies, codos, rodillas, cabeza) y se quedan flotando
  racimos(q, dt) { const gl = this.gl, { P, C, M, t, lv } = q, S = ['left_hand', 'right_hand', 'left_toe_base', 'right_toe_base', 'left_elbow', 'right_elbow', 'left_knee', 'right_knee', 'head', 'left_foot', 'right_foot'], cu = (P.cuBolas ?? 1) * (.7 + 1.1 * (lv[2] || 0) + .8 * q.gol), B = this.bolas;
    S.forEach((n, i) => { const p = C.junta(M.ix[n]), a = this.pj[n]; if (a) { const v = [0, 1, 2].map(k => (p[k] - a.p[k]) / Math.max(dt, .008)); a.v = a.v.map((x, k) => x + (v[k] - x) * .4); const s = Math.hypot(...a.v); a.ac += dt * Math.min(s, 4) * 5.5 * cu; a.ac = Math.min(a.ac, 2.5); while (a.ac > 1 && B.length < NB - 9) { a.ac -= 1 + Math.random(); const k = 3 + Math.floor(Math.random() * 6), h = [.48, .92, .60, .86, .40, .97, .62, .66, .47, .83, .58][i] + .04 * Math.sin(t * .4), c = q.tinta(h), w = [0, 1, 2].map(() => (Math.random() - .5) * .30), o = [0, 1, 2].map(j => p[j] + (Math.random() - .5) * .05);
          for (let j = 0; j < k; j++) { const r = .007 + .010 * Math.random() ** 2; B.push({ p: o.map(x => x + (Math.random() - .5) * .055), v: a.v.map((x, j) => x * .10 + w[j]), r, c, a: 0, l: 1.1 + Math.random() * 1.3 }); } } a.p = p; } else this.pj[n] = { p, v: [0, 0, 0], ac: Math.random() }; });
    if (q.tiro) for (const n of S) { const p = C.junta(M.ix[n]), c = q.tinta(Math.random()); for (let j = 0; j < 12 && B.length < NB; j++) { const u = Math.random() * 6.28, w = 1.2 + Math.random() * 1.6; B.push({ p: p.slice(), v: [Math.cos(u) * w, (Math.random() - .2) * 2, Math.sin(u) * w], r: .007 + .010 * Math.random() ** 2, c, a: 0, l: 1.4 + Math.random() }); } }
    const F = this.bF ||= new Float32Array(NB * 8), fr = Math.exp(-dt * 1.4); let k = 0; for (let i = B.length - 1; i >= 0; i--) { const b = B[i]; b.a += dt; if (b.a > b.l) { B[i] = B[B.length - 1]; B.pop(); continue; } } for (const b of B) { for (let j = 0; j < 3; j++) { b.v[j] = b.v[j] * fr + (j === 1 ? -.05 * dt : 0) + Math.sin(t * 2.1 + b.r * 9e3 + j * 2) * .05 * dt; b.p[j] += b.v[j] * dt; } const x = b.a / b.l, e = Math.min(1, b.a * 9) * (1 - Math.max(0, (x - .7) / .3)); F.set([...b.p, b.r * e, ...b.c, e], k++ * 8); }
    if (!k) return; if (!this.vB) { this.vB = gl.createVertexArray(); this.bB = gl.createBuffer(); gl.bindVertexArray(this.vB); gl.bindBuffer(gl.ARRAY_BUFFER, this.bB); gl.bufferData(gl.ARRAY_BUFFER, F.byteLength, gl.DYNAMIC_DRAW); for (const l of [0, 1]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, l * 16); gl.vertexAttribDivisor(l, 1); } }
    gl.bindVertexArray(this.vB); gl.bindBuffer(gl.ARRAY_BUFFER, this.bB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, F, 0, k * 8); const p = this.pr('b', VS_B, FS_B), u = p.u; gl.useProgram(p.p); gl.uniformMatrix4fv(u.VP, false, q.VP); gl.uniform3fv(u.rx, q.rx); gl.uniform3fv(u.ry, q.ry); gl.uniform1f(u.lin, (P.cuLinea ?? 1) * (.9 + .4 * q.gol)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, k); }
}
