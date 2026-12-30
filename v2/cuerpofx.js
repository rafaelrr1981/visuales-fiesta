// VISUALES 2 · CUERPO 3D (vista «cuer»): el cuerpo GNM de Google (cuerpo.js) movido por la persona de la cámara (marioneta.js).
// Idea (ARTE.md): el cuerpo lo mueve la persona; la música mueve la luz. Con cada golpe sale del centro del cuerpo un frente de luz
// que recorre la piel por el esqueleto hasta las puntas de los dedos, los pies y la cabeza; la luz principal pasea despacio.
// Estilos: Arcilla (gris brillante, como el vídeo de cacheflowe), Malla (las líneas de los cuadriláteros del modelo), Rayos (cristal
// con el esqueleto dentro) y Puntos. «Ecos» = copias con posturas de hace un momento. Suelo con sombra o espejo.
// La piel se calcula en la gráfica: 88 juntas en una textura (3 texeles cada una) y los 4 pesos más fuertes de cada vértice.
import { compile, FULLSCREEN_VS } from './depth.js';
import { cargaCuerpo, tocaCuerpo, Cuerpo, lim } from './cuerpo.js';
import { Marioneta } from './marioneta.js';
import { Pulso } from './luces.js';
import { SUA } from './motionfx.js';
import { CaraCuerpo } from './cuerpo-cara.js';
import { Danza } from './danza.js';
const H = `#version 300 es
precision highp float; precision highp int;
`;
// colores: base de la piel, acento (luz de la música), contraluz, fondo
export const CU_PAL = [
  { n: 'Arcilla', b: [0.62, 0.62, 0.64], a: [1.0, 0.86, 0.62], r: [0.55, 0.65, 0.85], f: [0.012, 0.013, 0.016] },
  { n: 'Neón', b: [0.10, 0.09, 0.14], a: [1.0, 0.18, 0.85], r: [0.1, 0.9, 1.0], f: [0.008, 0.004, 0.02] },
  { n: 'Oro', b: [0.75, 0.52, 0.22], a: [1.0, 0.78, 0.35], r: [1.0, 0.55, 0.2], f: [0.02, 0.012, 0.006] },
  { n: 'Hielo', b: [0.55, 0.66, 0.78], a: [0.55, 0.85, 1.0], r: [0.75, 0.9, 1.0], f: [0.004, 0.01, 0.022] },
  { n: 'Brasa', b: [0.16, 0.08, 0.06], a: [1.0, 0.36, 0.08], r: [1.0, 0.15, 0.05], f: [0.016, 0.004, 0.002] },
  { n: 'Arcoíris', b: [0.05, 0.05, 0.06], a: [1.0, 0.16, 0.10], r: [0.16, 0.40, 1.0], f: [0, 0, 0], esp: 1 },
];
export const CU_MUES = CU_PAL.map(p => [p.f, p.b, p.a, p.r].map(c => '#' + c.map(v => Math.round(lim(Math.pow(v * (c === p.f ? 6 : 1), 1 / 2.2)) * 255).toString(16).padStart(2, '0')).join('')));

const VS = H + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in uvec4 aI; layout(location=3) in vec4 aW; layout(location=4) in float aM; layout(location=5) in float aC; layout(location=6) in float aL;
uniform highp sampler2D B; uniform int fila; uniform mat4 VP; uniform float plano, tamP, alto; uniform vec3 Lp;
out vec3 vP, vN; out float vM, vC, vL;
void main(){ vec4 p = vec4(aP, 1.0); vec3 o = vec3(0.0), n = vec3(0.0);
  for (int k = 0; k < 4; k++) { float w = aW[k]; if (w <= 0.0) continue; int i = int(aI[k]) * 1 + fila; vec4 r0 = texelFetch(B, ivec2(0, i), 0), r1 = texelFetch(B, ivec2(1, i), 0), r2 = texelFetch(B, ivec2(2, i), 0);
    o += w * vec3(dot(r0, p), dot(r1, p), dot(r2, p)); n += w * vec3(dot(r0.xyz, aN), dot(r1.xyz, aN), dot(r2.xyz, aN)); }
  if (plano > 0.5 && plano < 1.5) { o -= Lp * (o.y / Lp.y); o.y = 0.002; }   // sombra en el suelo
  if (plano > 1.5) { o.y = -o.y; n.y = -n.y; }                               // reflejo
  vP = o; vN = n; vM = aM; vC = aC; vL = aL; gl_Position = VP * vec4(o, 1.0); gl_PointSize = tamP * alto / max(gl_Position.w, 0.2); }`;
const FS = H + `in vec3 vP, vN; in float vM, vC, vL; out vec4 o;
uniform int est; uniform vec3 eye, Lk, Lr, cB, cA, cR, cF; uniform vec4 ond[4]; uniform float luz, amb, t, alfa, lado, sombra, onda;
float olas(float c){ float s = 0.0; for (int i = 0; i < 4; i++) { float x = (c - ond[i].x) / ond[i].z; s += ond[i].y * exp(-x * x); } return s; }
void main(){ if (sombra > 0.5) { o = vec4(0.0, 0.0, 0.0, alfa); return; }
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 v = normalize(eye - vP); float nv = max(dot(n, v), 0.0), fr = pow(1.0 - nv, 3.0), m = floor(vM + 0.5);
  float w = olas(vC) * onda, alt = clamp(vP.y / 1.8, 0.0, 1.0);
  if (est == 0) { if (m == 2.0) discard;
    float di = dot(n, Lk), d1 = max(di, 0.0), wr = max(di * 0.6 + 0.4, 0.0), hem = 0.5 + 0.5 * n.y; vec3 h = normalize(Lk + v); float sp = pow(max(dot(n, h), 0.0), 70.0) * (0.55 + 0.4 * d1), sp2 = pow(max(dot(n, h), 0.0), 12.0) * 0.12;
    vec3 base = cB * (m == 3.0 ? vec3(1.35) : m == 4.0 ? vec3(1.1, 0.7, 0.7) : m == 1.0 ? vec3(1.25) : vec3(1.0));
    vec3 c = base * (amb * (0.18 + 0.22 * hem) + luz * (0.85 * d1 * d1 + 0.25 * wr)) + vec3(sp + sp2) * luz + cR * fr * (0.35 + 0.5 * max(dot(n, Lr), 0.0)) * luz;
    c *= 0.55 + 0.45 * smoothstep(-0.05, 0.35, vP.y);   // los pies, un poco en penumbra
    c += cA * w * (0.9 + 1.6 * fr); o = vec4(c, alfa); return; }
  if (est == 2) { vec3 c = cA * (0.035 + 1.25 * pow(1.0 - nv, 2.2)) * luz + cR * 0.06 * fr + mix(cA, vec3(1.0), 0.5) * w * (0.35 + 1.4 * fr); if (m == 2.0) c *= 0.3; o = vec4(c * alfa, 1.0); return; }
  if (est == 3) { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; float di = max(dot(n, Lk), 0.0), k = exp(-r * 3.0);
    vec3 c = (cA * (0.25 + 0.75 * di) + cR * fr * 0.6) * luz * 0.55 + mix(cA, vec3(1.0), 0.4) * w * 1.6; o = vec4(c * k * alfa * clamp(vL / 0.016, 0.2, 1.0), 1.0); return; }
  if (est == 10) { vec3 c = (cA * (0.55 + 0.6 * fr) + cR * 0.25 * max(dot(n, Lr), 0.0)) * luz * (0.65 + 0.35 * nv) + mix(cA, vec3(1.0), 0.6) * w * 2.2; o = vec4(c * alfa * clamp(vL / 0.018, 0.12, 1.0), 1.0); return; }
  if (est == 12) { o = vec4(length(vP - eye), 0.0, 0.0, 1.0); return; }   // distancia en metros (fuente con profundidad)
  if (est == 11) { o = vec4(cB * 0.035 * (0.4 + 0.6 * max(dot(n, Lk), 0.0)) + cF, 1.0); return; }    // relleno oscuro que tapa las líneas de detrás
  o = vec4(1.0, 0.0, 1.0, 1.0); }`;
// suelo: charco de luz bajo el cuerpo, rejilla muy tenue y las manchas de contacto de los pies
const VS_SUELO = H + `uniform mat4 VP; uniform vec3 cen; uniform float r; out vec3 vP; void main(){ vec2 c = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0; vP = vec3(cen.x + c.x * r, 0.0, cen.z + c.y * r); gl_Position = VP * vec4(vP, 1.0); }`;
const FS_SUELO = H + `in vec3 vP; out vec4 o; uniform vec3 cen, cF, cA, cB, pieI, pieD, Lk; uniform float luz, refl, rej, puls;
void main(){ vec2 d = vP.xz - cen.xz; float r2 = dot(d, d), pool = exp(-r2 * 0.9), lejos = exp(-r2 * 0.08);
  vec2 g = abs(fract(vP.xz * 2.0) - 0.5); float ln = (1.0 - smoothstep(0.0, 0.025, min(g.x, g.y))) * rej * lejos;
  float pi = exp(-dot(vP.xz - pieI.xz, vP.xz - pieI.xz) * 160.0) + exp(-dot(vP.xz - pieD.xz, vP.xz - pieD.xz) * 160.0);
  vec3 c = cF * 1.6 + cB * 0.06 * pool * luz + cA * (0.04 * pool + 0.08 * ln) * (0.6 + puls) ; c *= 1.0 - 0.6 * pi;
  o = vec4(c, mix(1.0, 0.82, refl)); }`;
// huesos (dentro del cristal en «Rayos»)
const VS_HUESO = H + `layout(location=0) in vec3 aP; uniform mat4 VP; void main(){ gl_Position = VP * vec4(aP, 1.0); }`;
const FS_HUESO = H + `out vec4 o; uniform vec3 c; void main(){ o = vec4(c, 1.0); }`;
const FS_FIN = H + SUA + `uniform sampler2D L; uniform vec2 res; uniform float halo, vin, t, exp0, grano; out vec4 o;
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec2 u = gl_FragCoord.xy / res; vec3 c = textureLod(L, u, 0.0).rgb; if (halo > 0.001) c += halos(L, u) * halo * 0.42; c *= exp0;
  vec2 q = (u - 0.5) * vec2(res.x / res.y, 1.0); c *= 1.0 - vin * 0.55 * smoothstep(0.2, 1.4, dot(q, q) * 2.0);
  float mx = max(c.r, max(c.g, c.b)); if (mx > 1.0) c = mix(c / mx, vec3(1.0), smoothstep(1.0, 3.5, mx) * 0.5);
  o = vec4(c + (h2(gl_FragCoord.xy + fract(t) * 91.0) - 0.5) * 0.02 * grano, 1.0); }`;

const m4 = {
  per: (f, a, n, F) => { const t = 1 / Math.tan(f / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (F + n) / (n - F), -1, 0, 0, 2 * F * n / (n - F), 0]; },
  mira: (e, c, u) => { let z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]]; let l = Math.hypot(...z); z = z.map(v => v / l); let x = [u[1] * z[2] - u[2] * z[1], u[2] * z[0] - u[0] * z[2], u[0] * z[1] - u[1] * z[0]]; l = Math.hypot(...x); x = x.map(v => v / l); const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1]; },
  mul: (a, b) => { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; } };
const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = r => () => Math.sqrt(-2 * Math.log(Math.max(1e-9, r()))) * Math.cos(2 * Math.PI * r());
const ECOS = 5;

export class CuerpoFX {
  constructor(gl, R) { this.gl = gl; this.R = R; gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
    const c = (v, f) => compile(gl, v, f); this.p = { cu: c(VS, FS), suelo: c(VS_SUELO, FS_SUELO), hueso: c(VS_HUESO, FS_HUESO), fin: c(FULLSCREEN_VS, FS_FIN) };
    this.va0 = gl.createVertexArray(); this.pu = new Pulso(); this.mar = new Marioneta(); this.ondas = []; this.lt = null; this.cam = { y: 0.95, alto: 1.95, d: 3 }; this.hist = []; this.estado = 'Cargando el cuerpo…';
    this.pidio = false; }
  carga() { this.errT = null; cargaCuerpo().then(M => this.monta(M)).catch(e => { this.estado = 'No se pudo cargar el cuerpo: ' + e.message; this.err = e; this.errT = performance.now(); console.warn('Cuerpo 3D', e); }); }
  monta(M) { const gl = this.gl, C = this.C = new Cuerpo(M); this.M = M; this.mar.prepara(C);
    // camino de la luz: distancia por el esqueleto desde la cadera (para que el golpe salga del centro y llegue a las puntas)
    const D = new Float32Array(M.nj), J = j => [M.jp[j * 3], M.jp[j * 3 + 1], M.jp[j * 3 + 2]]; for (let j = 1; j < M.nj; j++) { const a = J(j), b = J(M.par[j]); D[j] = D[M.par[j]] + Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
    // dirección de cada hueso sacada de las juntas (en el modelo de Google los ejes del lado izquierdo van al revés, por simetría)
    const eje = Array.from({ length: M.nj }, (_, j) => { const h = M.hijos[j].find(k => /middle_1$/.test(M.juntas[k])) ?? M.hijos[j].find(k => !/eye/.test(M.juntas[k])), a = J(j), b = h !== undefined ? J(h) : J(M.par[j]), d = h !== undefined ? [b[0] - a[0], b[1] - a[1], b[2] - a[2]] : [a[0] - b[0], a[1] - b[1], a[2] - b[2]], l = Math.hypot(...d) || 1; return d.map(x => x / l); });
    const cam = new Float32Array(M.nv); for (let i = 0; i < M.nv; i++) { let s = 0; for (let k = 0; k < 4; k++) { const w = M.ww[i * 4 + k] / 255; if (!w) continue; const c = M.ci[M.wi[i * 4 + k]], ax = eje[c], p = J(c); s += w * (D[c] + Math.max(0, (M.v[i * 3] - p[0]) * ax[0] + (M.v[i * 3 + 1] - p[1]) * ax[1] + (M.v[i * 3 + 2] - p[2]) * ax[2])); } cam[i] = s; }
    this.cam01 = () => cam;
    this.camMax = cam.reduce((a, b) => Math.max(a, b), 0.5);
    // largo medio de las aristas de cada vértice (en la cara y las manos la malla es mucho más fina: las líneas y los puntos se atenúan)
    const lar = new Float32Array(M.nv), cu = new Float32Array(M.nv); for (let e = 0; e < M.ari.length; e += 2) { const a = M.ari[e], b = M.ari[e + 1], l = Math.hypot(M.v[a * 3] - M.v[b * 3], M.v[a * 3 + 1] - M.v[b * 3 + 1], M.v[a * 3 + 2] - M.v[b * 3 + 2]); lar[a] += l; lar[b] += l; cu[a]++; cu[b]++; } for (let i = 0; i < M.nv; i++) lar[i] = cu[i] ? lar[i] / cu[i] : 0.01;
    const va = this.va = gl.createVertexArray(); gl.bindVertexArray(va); const buf = (loc, data, n, tipo, norm, ent, uso = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, uso); gl.enableVertexAttribArray(loc); if (ent) gl.vertexAttribIPointer(loc, n, tipo, 0, 0); else gl.vertexAttribPointer(loc, n, tipo, norm, 0, 0); return b; };
    this.bP = buf(0, C.P, 3, gl.FLOAT, false, false, gl.DYNAMIC_DRAW); this.bN = buf(1, C.N, 3, gl.FLOAT, false, false, gl.DYNAMIC_DRAW); buf(2, M.wi, 4, gl.UNSIGNED_BYTE, false, true); buf(3, M.ww, 4, gl.UNSIGNED_BYTE, true, false);
    buf(4, Float32Array.from(M.mat), 1, gl.FLOAT, false, false); buf(5, cam, 1, gl.FLOAT, false, false); buf(6, lar, 1, gl.FLOAT, false, false);
    this.bT = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bT); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.tri, gl.STATIC_DRAW);
    // aristas (estilo Malla) con su propio juego de índices sobre los mismos vértices
    this.vaL = gl.createVertexArray(); gl.bindVertexArray(this.vaL); for (const [loc, b, n, tp, nm, ent] of [[0, this.bP, 3, gl.FLOAT, false], [1, this.bN, 3, gl.FLOAT, false]]) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, tp, nm, 0, 0); }
    this.copiaAtributos(va, this.vaL);   // pesos, material y camino: los mismos búferes
    this.bL = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bL); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.ari, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.bH = gl.createBuffer(); this.vaH = gl.createVertexArray(); gl.bindVertexArray(this.vaH); gl.bindBuffer(gl.ARRAY_BUFFER, this.bH); gl.bufferData(gl.ARRAY_BUFFER, M.nj * 2 * 12, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    this.tB = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tB); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 3, M.nd * ECOS); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    this.verP = -1; this.verI = -1; this.estado = ''; this.listo = true; }
  // detalle de la malla: 0 = entera; 1 y 2 = vértices cercanos de la misma junta y material juntados en uno (celdas de 1,2 y 2,5 cm)
  lod(n) { const gl = this.gl, M = this.M, TR = this.triC || M.tri; if (!n) return null; if (this.lods?.[n]) return this.lods[n]; this.lods ||= [];
    const c = n === 1 ? 0.012 : 0.025, rep_ = new Int32Array(M.nv), celdas = new Map();
    for (let i = 0; i < M.nv; i++) { const k = Math.floor(M.v[i * 3] / c) + ',' + Math.floor(M.v[i * 3 + 1] / c) + ',' + Math.floor(M.v[i * 3 + 2] / c) + ',' + M.wi[i * 4] + ',' + M.mat[i]; let r = celdas.get(k); if (r === undefined) { r = i; celdas.set(k, i); } rep_[i] = r; }
    const T = [], vis = new Set(); for (let t = 0; t < TR.length / 3; t++) { const a = rep_[TR[t * 3]], b = rep_[TR[t * 3 + 1]], d = rep_[TR[t * 3 + 2]]; if (a === b || b === d || a === d) continue; const k = a < b ? (b < d ? a + ',' + b + ',' + d : a < d ? a + ',' + d + ',' + b : d + ',' + a + ',' + b) : (a < d ? b + ',' + a + ',' + d : b < d ? b + ',' + d + ',' + a : d + ',' + b + ',' + a); if (vis.has(k)) continue; vis.add(k); T.push(a, b, d); }
    const E = new Set(), L = []; for (let e = 0; e < M.ari.length; e += 2) { const a = rep_[M.ari[e]], b = rep_[M.ari[e + 1]]; if (a === b) continue; const k = a < b ? a * 65536 + b : b * 65536 + a; if (E.has(k)) continue; E.add(k); L.push(a, b); }
    const V = [...new Set(rep_)], mk = (d, tipo = Uint16Array) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new tipo(d), gl.STATIC_DRAW); return b; };
    gl.bindVertexArray(null); const o = { t: mk(T), nt: T.length, l: mk(L), nl: L.length, p: mk(V), np: V.length }; this.lods[n] = o; return o; }
  ponTri() { const gl = this.gl, M = this.M, fC = this.filC, fF = this.filF; let T = M.tri; for (const o of [this.ptsC, this.ariC]) if (o) gl.deleteBuffer(o.b); this.ptsC = this.ariC = null; for (const o of this.lods || []) if (o) for (const b of [o.t, o.l, o.p]) gl.deleteBuffer(b); this.lods = null;
    gl.bindVertexArray(null); const mk = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, Uint16Array.from(d), gl.STATIC_DRAW); return { b, n: d.length }; };
    if (fC || fF) { const o = [], V = new Uint8Array(M.nv); for (let t = 0; t < M.nt; t++) { if ((fC && fC(t)) || (fF && fF(t))) continue; const a = M.tri[t * 3], b = M.tri[t * 3 + 1], c = M.tri[t * 3 + 2]; o.push(a, b, c); V[a] = V[b] = V[c] = 1; } T = Uint16Array.from(o);
      const Pv = []; for (let i = 0; i < M.nv; i++) if (V[i]) Pv.push(i); const A = []; for (let e = 0; e < M.ari.length; e += 2) if (V[M.ari[e]] && V[M.ari[e + 1]]) A.push(M.ari[e], M.ari[e + 1]); this.ptsC = mk(Pv); this.ariC = mk(A); }
    this.triC = fC || fF ? T : null; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bT); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, T, gl.STATIC_DRAW); }
  copiaAtributos(de, a) { const gl = this.gl; gl.bindVertexArray(de); const L = []; for (let l = 2; l <= 6; l++) L.push([l, gl.getVertexAttrib(l, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING), gl.getVertexAttrib(l, gl.VERTEX_ATTRIB_ARRAY_SIZE), gl.getVertexAttrib(l, gl.VERTEX_ATTRIB_ARRAY_TYPE), gl.getVertexAttrib(l, gl.VERTEX_ATTRIB_ARRAY_NORMALIZED), gl.getVertexAttrib(l, gl.VERTEX_ATTRIB_ARRAY_INTEGER)]);
    gl.bindVertexArray(a); for (const [l, b, n, tp, nm, ent] of L) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); if (ent) gl.vertexAttribIPointer(l, n, tp, 0, 0); else gl.vertexAttribPointer(l, n, tp, nm, 0, 0); } }
  // destinos: escena con varias muestras por píxel (bordes limpios) y una copia con niveles para el halo
  dest(W, Hh, smpQ = 4) { const gl = this.gl; if (this.T && this.T.w === W && this.T.h === Hh && this.T.q === smpQ) return this.T; if (this.T) { const o = this.T; gl.deleteFramebuffer(o.fm); gl.deleteFramebuffer(o.fr); gl.deleteRenderbuffer(o.rc); gl.deleteRenderbuffer(o.rd); gl.deleteTexture(o.t); }
    const T = { w: W, h: Hh, q: smpQ }, smp = Math.min(smpQ, gl.getParameter(gl.MAX_SAMPLES) || 1); let fmt = gl.RGBA16F;
    for (let intento = 0; intento < 2; intento++) { T.fm = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, T.fm); T.rc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, T.rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, smp, fmt, W, Hh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, T.rc);
      T.rd = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, T.rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, smp, gl.DEPTH24_STENCIL8, W, Hh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, T.rd);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) break; gl.deleteFramebuffer(T.fm); gl.deleteRenderbuffer(T.rc); gl.deleteRenderbuffer(T.rd); fmt = gl.RGBA8; }
    const n = Math.floor(Math.log2(Math.max(W, Hh))) + 1; T.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T.t); gl.texStorage2D(gl.TEXTURE_2D, n, fmt === gl.RGBA8 ? gl.RGBA8 : gl.RGBA16F, W, Hh);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    T.fr = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, T.fr); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return this.T = T; }
  // k: qué cabeza lleva. Con un personaje, la cara del cuerpo es la de la plantilla: lo suyo va encima
  identidad(P) { const sem = Math.round(P.cuSem ?? 1), rar = P.cuRaro ?? 0.8, k = sem + ':' + rar.toFixed(2); if (k === this.verI) return; this.verI = k; const M = this.M, g = gauss(azar(sem * 7919 + 13)), z = M.C.ids.map(() => lim(g(), -2.5, 2.5) * rar); if (sem === 0) z.fill(0); if (this.C.extra) M.C.ids.forEach((n, i) => { if (/^face/.test(n)) z[i] = 0; }); this.C.identidad(z); }
  // Huesos (huesos.js) no usa el cuerpo de Google: ni lo carga
  draw(P, W, Hh, t, out) { if (Math.round(P.cuEstilo || 0) === 7) { this.est = 7; if (this.hu) { this.hu.draw(P, W, Hh, t, out, this); this.info = this.hu.estado; this.estado = ''; return; } this.huP ||= import('./huesos.js').then(m => { this.hu = new m.default(this.gl, this.R); }).catch(e => { this.huP = null; console.warn('Huesos', e); }); const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null); gl.viewport(0, 0, W, Hh); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return; }
    if (this.hu) { this.hu.cierra(); this.hu = this.huP = null; } if (!this.pidio) { this.pidio = true; this.carga(); } tocaCuerpo(); const gl = this.gl, dt = this.lt == null ? 1 / 60 : lim(t - this.lt, 0.001, 0.1); this.lt = t; const lv = P.lv || [0, 0, 0, 0];
    gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null); gl.viewport(0, 0, W, Hh);
    if (!this.listo) { if (this.errT && performance.now() - this.errT > 8000) this.carga(); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return; }   // si no llegó, se reintenta
    const C = this.C, M = this.M, pal = CU_PAL[Math.round(P.cuPal || 0) % CU_PAL.length], est = Math.round(P.cuEstilo || 0), vel = P.cuLuzV ?? 1; this.est = est;
    this.pu.paso(t, lv, vel, 1); const fk = est < 4 ? Math.round(P.cuForma || 0) : 0; if (fk && !this.fo && !this.foP) this.foP = import('./cuerpos.js').then(m => { if (this.M) this.fo = new m.Formas(this); }).catch(e => { console.warn('Cuerpo 3D, cuerpos', e); });
    let cab_ = est < 4 ? Math.round(P.cuCab || 0) : 0; if (fk && !cab_ && this.fo) cab_ = this.fo.cabeza(fk); if (cab_ && !this.cc) this.cc = new CaraCuerpo(this); const cc = this.cc, kc_ = cc ? cc.quiere(cab_) : 0; this.identidad(P); const fo = this.fo; if (fo) fo.pon(fk, cab_); const fkOn = fo && fo.k ? fo.k : 0;
    if ((P.cuTiro || 0) !== this.tiroV) { if (this.tiroV !== undefined) this.tiroT = t; this.tiroV = P.cuTiro || 0; }
    // la marioneta
    const quien = Math.round(P.cuQuien || 0), src = quien === 1 ? null : P.srcEl, hayImg = src && (src.videoWidth || src.naturalWidth || src.width) > 0 && !(src.readyState < 2);
    const t0 = performance.now(); let bai = null; if (quien === 1 || quien === 2 && this.mar.hay < 0.5) { const D = this.dan ||= new Danza(); this.danT = t; const w = D.paso(t, lv, [M.izq, M.arriba, M.frente], { modo: Math.round(P.cuBaile || 0) }); if (w) bai = { W: w, salto: D.salto, x: D.x, z: D.z }; } else if (this.dan && t - this.danT > 20) { this.dan.cierra(); this.dan = null; }
    this.mar.paso(P, t, dt, hayImg ? src : null, { baile: bai, espejo: !!P.mirror, suave: P.cuSuave ?? 0.5, sigue: P.cuSigue ?? 0, lengua: (P.cuLengua ?? 1) > 0.5, fase: this.pu.ph, energia: this.pu.e, t,
      // en primer plano no se ven ni las manos ni las piernas: sin su detector y con el cuerpo ligero, menos memoria y menos espera
      manos: Math.round(P.cuManos || 0) === 0 && Math.round(P.cuEnc || 0) !== 3, cara: Math.round(P.cuCara || 0) === 0, modelo: Math.round(P.cuModelo || 0) || Math.round(P.cuEnc || 0) === 3 ? 'pose_landmarker_lite.task' : 'pose_landmarker_full.task', ritmo: P.cuRitmo ?? 30, hilo: Math.round(P.cuHilo || 0) === 0, piel: cab_ === 1 });
    // la cara, a 30 por segundo como mucho: la cámara no da más, y rehacer sus normales en cada fotograma costaba unos 3 ms en el móvil
    const gw = this.mar.gw; if (gw && t0 - (this.gT || 0) > 28) { this.gT = t0; const k = P.cuGestos ?? 1; if (k !== 1) { const w = this.gwk ||= new Float32Array(gw.length); for (let i = 0; i < gw.length; i++) w[i] = gw[i] * k; C.gestos(w); } else C.gestos(gw); }
    if (C.verP !== this.verP) { const full = C.ver !== this.verV; gl.bindBuffer(gl.ARRAY_BUFFER, this.bP); if (full) gl.bufferSubData(gl.ARRAY_BUFFER, 0, C.P); else gl.bufferSubData(gl.ARRAY_BUFFER, C.gMin * 12, C.P, C.gMin * 3, (C.gMax - C.gMin + 1) * 3);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bN); if (full) gl.bufferSubData(gl.ARRAY_BUFFER, 0, C.N); else gl.bufferSubData(gl.ARRAY_BUFFER, C.gMin * 12, C.N, C.gMin * 3, (C.gMax - C.gMin + 1) * 3); this.verP = C.verP; this.verV = C.ver; }
    if (kc_) cc.mueve(); C.posa(this.mar.q, this.mar.tr); this.msJS = (this.msJS || 0) * 0.9 + (performance.now() - t0) * 0.1;
    if (kc_ === 1) cc.mira(hayImg ? src : null);   // tu cara: la imagen mandada al detector, en su sitio de la cabeza
    // ecos: posturas de hace un momento
    const nE = Math.round(lim(P.cuEcos ?? 0, 0, ECOS - 1)), eT = P.cuEcoT ?? 0.18; this.hist.push({ t, S: C.S.slice() }); while (this.hist.length > 2 && t - this.hist[1].t > eT * (ECOS - 1) + 0.1) this.hist.shift(); if (this.hist.length > 240) this.hist.shift();
    gl.bindTexture(gl.TEXTURE_2D, this.tB); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 3, M.nd, gl.RGBA, gl.FLOAT, C.S);
    for (let e = 1; e <= nE; e++) { const tt = t - eT * e; let h = this.hist[0]; for (const x of this.hist) if (x.t <= tt) h = x; gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, M.nd * e, 3, M.nd, gl.RGBA, gl.FLOAT, h.S); }
    // los cuerpos de piezas van atados a las juntas de control (cuerpos.js): sus matrices, también las de los ecos
    if (fkOn) { const SJ = fo.mats(C); this.hist[this.hist.length - 1].J = SJ; fo.sube(0, SJ); for (let e = 1; e <= nE; e++) { const tt = t - eT * e; let h = this.hist[0]; for (const x of this.hist) if (x.t <= tt) h = x; fo.sube(e, h.J || SJ); } }
    // golpes → frentes de luz por el cuerpo
    if (this.pu.r <= dt * 1.01 || (this.pu.r > 3 && t - (this.ultO || -9) > 2.2 / Math.max(0.3, vel))) { this.ultO = t; this.ondas.unshift({ t0: t, f: (0.6 + 0.8 * (lv[0] || 0.4)) }); this.ondas.length = Math.min(this.ondas.length, 4); }
    const ond = new Float32Array(16), vO = 1.7 * vel; this.ondas.forEach((o, i) => { const a = t - o.t0; ond[i * 4] = a * vO - 0.05; ond[i * 4 + 1] = o.f * Math.exp(-a * 1.1) * (P.cuLuz ?? 1); ond[i * 4 + 2] = 0.07 + a * 0.05; });
    for (let i = this.ondas.length; i < 4; i++) { ond[i * 4] = -9; ond[i * 4 + 2] = 1; }
    if (est >= 4) return this.propio(est, { P, t, dt, lv, W, H: Hh, C, M, pu: this.pu, ond, mar: this.mar }, out);
    // cámara: encuadra el cuerpo entero o de medio cuerpo; respira y gira despacio
    const cab = C.junta(M.ix.head), cad = C.junta(0), enc = Math.round(P.cuEnc ?? 0), cerca = enc === 3, medio = cerca || enc === 2 || (enc === 0 && this.mar.hay > 0.5 && Math.min(this.mar.vis[25], this.mar.vis[27]) < 0.5);
    const pies = Math.min(C.junta(M.ix.left_toe_base)[1], C.junta(M.ix.right_toe_base)[1], 0), alza = kc_ > 1 ? [0, 0, 0, 0.03, 0, 0, 0, 0.09, 0, 0.12, 0.05][kc_ - 1] || 0 : 0, cy = cerca ? cab[1] + 0.055 + alza * 0.5 : medio ? (cad[1] + cab[1]) * 0.5 + (kc_ ? 0.20 : 0.12) + alza * 0.4 : (cab[1] + 0.18 + alza + pies) * 0.5, al = cerca ? 0.52 + alza : medio ? (cab[1] - cad[1]) + (kc_ ? 0.52 : 0.75) + alza : cab[1] + 0.32 + alza - pies;
    const kc = 1 - Math.exp(-dt * 2.2); this.cam.y += (cy - this.cam.y) * kc; this.cam.alto += (al - this.cam.alto) * kc; const asp = W / Hh, fov = 0.62, dist = (this.cam.alto * 0.56) / Math.tan(fov / 2) / Math.min(1, asp * 1.45) * (1 + 0.03 * Math.sin(t * 0.21)) / (P.gZoom || 1);
    const mv = P.cuCam ?? 1, yaw = ((P.gYaw || 0) * Math.PI / 180) + Math.sin(t * 0.047) * 0.32 * mv, pit = ((P.gPit || 0) * Math.PI / 180) + 0.06 + Math.sin(t * 0.031) * 0.05 * mv, fx = M.frente, iz = M.izq;
    const dir = [fx[0] * Math.cos(yaw) + iz[0] * Math.sin(yaw), 0, fx[2] * Math.cos(yaw) + iz[2] * Math.sin(yaw)], cen = cerca ? [cab[0] * 0.85, this.cam.y, cab[2] * 0.85] : [cad[0] * 0.6, this.cam.y, cad[2] * 0.6], eye = [cen[0] + dir[0] * dist * Math.cos(pit), cen[1] + dist * Math.sin(pit), cen[2] + dir[2] * dist * Math.cos(pit)];
    const VP = new Float32Array(m4.mul(m4.per(fov, asp, 0.05, 60), m4.mira(eye, cen, [0, 1, 0]))); this.ult = { VP, eye };
    // la luz principal pasea por delante (±40°) y un contraluz de color por detrás
    const az = Math.sin(t * 0.11) * 0.7 + 0.5 - (P.cuLuzA || 0) * Math.PI / 180, Lk = norm([dir[0] * Math.cos(az) - dir[2] * Math.sin(az) * 1, 0.9, dir[2] * Math.cos(az) + dir[0] * Math.sin(az)]), Lr = norm([-dir[0] + Lk[2] * 0.3, 0.5, -dir[2] - Lk[0] * 0.3]);
    const esc_ = [1, 0.75, 0.5][Math.round(P.cuRes || 0)] || 1, w0 = Math.max(64, Math.round(W * esc_)), h0 = Math.max(64, Math.round(Hh * esc_)), T = this.dest(w0, h0, [4, 2, 0][Math.round(P.cuAA || 0)] ?? 4); gl.bindFramebuffer(gl.FRAMEBUFFER, T.fm); gl.viewport(0, 0, w0, h0); const f = pal.f; gl.clearColor(f[0], f[1], f[2], 1); gl.clearDepth(1); gl.clearStencil(0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.STENCIL_TEST); gl.colorMask(true, true, true, true);
    const p = kc_ ? cc.prog(VS, FS) : this.p.cu, U = p.u; gl.useProgram(p.p); if (kc_) cc.uni(p, P, [lv[0] || 0, lv[1] || 0, lv[2] || 0, Math.exp(-this.pu.r * 5)]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tB); gl.uniform1i(U.B, 0); gl.uniformMatrix4fv(U.VP, false, VP);
    gl.uniform3fv(U.eye, eye); gl.uniform3fv(U.Lk, Lk); gl.uniform3fv(U.Lr, Lr); gl.uniform3fv(U.cB, pal.b); gl.uniform3fv(U.cA, pal.a); gl.uniform3fv(U.cR, pal.r); gl.uniform3fv(U.cF, pal.f); gl.uniform4fv(U.ond, ond);
    const lz = (P.cuBrillo ?? 1); gl.uniform1f(U.luz, lz * (1 + 0.35 * this.pu.e * (P.cuLuz ?? 1))); gl.uniform1f(U.amb, 1); gl.uniform1f(U.t, t); gl.uniform1f(U.onda, 1); gl.uniform1f(U.alto, h0); gl.uniform1f(U.tamP, (P.cuTamP ?? 1) * 0.009); gl.uniform3fv(U.Lp, norm([Lk[0], Lk[1] * 1.4, Lk[2]]));
    const pi = C.junta(M.ix.left_foot), pd = C.junta(M.ix.right_foot), suelo = Math.round(P.cuSuelo ?? 1);
    const eT_ = this.tiroT == null ? 9 : t - this.tiroT, SF = this.ultS = { VP, eye, Lk, Lr, Lp: norm([Lk[0], Lk[1] * 1.4, Lk[2]]), pal, ond, luz: lz * (1 + 0.35 * this.pu.e * (P.cuLuz ?? 1)), t, alto: h0, tamP: (P.cuTamP ?? 1) * 0.009, mus: [lv[0] || 0, lv[1] || 0, lv[2] || 0, Math.exp(-this.pu.r * 5)], tiro: eT_ < 2.4 ? Math.pow(Math.sin(Math.PI * Math.min(1, eT_ / 2.2)), 1.4) : 0 };
    const Lo = this.lod(Math.round(P.cuMalla || 0)); this.nTri = Lo ? Lo.nt / 3 : M.nt;
    const dibuja = (estilo, plano, fila, alfa, modo = gl.TRIANGLES) => { gl.useProgram(p.p); gl.uniform1i(U.est, estilo); gl.uniform1f(U.plano, plano); gl.uniform1i(U.fila, fila * M.nd); gl.uniform1f(U.alfa, alfa); gl.uniform1f(U.sombra, plano === 1 ? 1 : 0);
      if (modo === gl.LINES) { gl.bindVertexArray(this.vaL); if (Lo) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, Lo.l); gl.drawElements(gl.LINES, Lo.nl, gl.UNSIGNED_SHORT, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bL); } else if (this.ariC) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ariC.b); gl.drawElements(gl.LINES, this.ariC.n, gl.UNSIGNED_SHORT, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bL); } else gl.drawElements(gl.LINES, M.ari.length, gl.UNSIGNED_SHORT, 0); }
      else if (modo === gl.POINTS) { gl.bindVertexArray(this.va); if (Lo) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, Lo.p); gl.drawElements(gl.POINTS, Lo.np, gl.UNSIGNED_SHORT, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bT); } else if (this.ptsC) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ptsC.b); gl.drawElements(gl.POINTS, this.ptsC.n, gl.UNSIGNED_SHORT, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bT); } else gl.drawArrays(gl.POINTS, 0, M.nv); }
      else { gl.bindVertexArray(this.va); if (Lo) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, Lo.t); gl.drawElements(gl.TRIANGLES, Lo.nt, gl.UNSIGNED_SHORT, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bT); } else gl.drawElements(gl.TRIANGLES, (this.triC || M.tri).length, gl.UNSIGNED_SHORT, 0); }
      if (kc_ > 1) cc.dibuja(modo, Math.round(P.cuMalla || 0)); if (fkOn) { fo.dibuja(estilo, plano, fila, alfa, modo, SF); gl.useProgram(p.p); } };
    const cuerpo = (plano, fila, alfa) => { if (est === 0) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); if (alfa < 0.99) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); } dibuja(0, plano, fila, alfa); gl.disable(gl.BLEND); }
      else if (est === 1) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); if (fila === 0) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); dibuja(11, plano, fila, 1); gl.disable(gl.POLYGON_OFFSET_FILL); } gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); dibuja(10, plano, fila, alfa, gl.LINES); gl.depthMask(true); gl.disable(gl.BLEND); }
      else { gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); dibuja(est, plano, fila, alfa, est === 3 ? gl.POINTS : gl.TRIANGLES); gl.disable(gl.BLEND); } };
    // suelo (con reflejo si toca)
    if (suelo === 2) { gl.uniform1f(U.onda, 0.6); cuerpo(2, 0, 0.32); gl.uniform1f(U.onda, 1); gl.clear(gl.DEPTH_BUFFER_BIT); }
    if (suelo > 0) { const s = this.p.suelo, u = s.u; gl.useProgram(s.p); gl.bindVertexArray(this.va0); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform3fv(u.cen, [cad[0], 0, cad[2]]); gl.uniform1f(u.r, 9); gl.uniform3fv(u.cF, pal.f); gl.uniform3fv(u.cA, pal.a); gl.uniform3fv(u.cB, pal.b); gl.uniform3fv(u.pieI, pi); gl.uniform3fv(u.pieD, pd); gl.uniform1f(u.luz, lz); gl.uniform1f(u.refl, suelo === 2 ? 1 : 0); gl.uniform1f(u.rej, P.cuRej ?? 0.4); gl.uniform1f(u.puls, Math.exp(-this.pu.r * 3) * (P.cuLuz ?? 1));
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
      if (suelo === 1) { gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); dibuja(0, 1, 0, 0.42); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); } }
    // ecos (de los más viejos a los nuevos) y el cuerpo
    for (let e = nE; e >= 1; e--) cuerpo(0, e, 0.5 * Math.pow(0.62, e - 1) * (est === 0 ? 0.8 : 0.9));
    cuerpo(0, 0, 1);
    // en Rayos, el esqueleto dentro
    if (est === 2) { const L = new Float32Array(M.nj * 6); let n = 0; for (let j = 1; j < M.nj; j++) { if (/eye/.test(M.juntas[j])) continue; const a = C.junta(j), b = C.junta(M.par[j]); L.set(a, n * 6); L.set(b, n * 6 + 3); n++; }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bH); gl.bufferSubData(gl.ARRAY_BUFFER, 0, L, 0, n * 6); const h = this.p.hueso; gl.useProgram(h.p); gl.uniformMatrix4fv(h.u.VP, false, VP); gl.uniform3fv(h.u.c, pal.a.map(v => v * 0.9 * lz)); gl.bindVertexArray(this.vaH); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.LINES, 0, n * 2); gl.disable(gl.BLEND); }
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null);
    // resolver las muestras, niveles para el halo y acabado
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.fm); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.fr); gl.blitFramebuffer(0, 0, w0, h0, 0, 0, w0, h0, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    const halo = (P.cuHalo ?? 0.6) * (est === 0 ? 0.6 : 1.2); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.t); if (halo > 0.001) gl.generateMipmap(gl.TEXTURE_2D);
    const fin = this.p.fin; gl.useProgram(fin.p); gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null); gl.viewport(0, 0, W, Hh); gl.uniform1i(fin.u.L, 0); gl.uniform2f(fin.u.res, W, Hh); gl.uniform1f(fin.u.halo, halo); gl.uniform1f(fin.u.vin, 0.7); gl.uniform1f(fin.u.t, t); gl.uniform1f(fin.u.exp0, P.cuExp ?? 1); gl.uniform1f(fin.u.grano, 1);
    gl.bindVertexArray(this.va0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
    if (t - (this.infoT || 0) > 0.5) { this.infoT = t; const m = this.mar, d = m.hEst === 'listo' ? 'aparte' + (m.hDlg === 'CPU' ? ', procesador' : '') : m.hEst === 'carga' ? 'aparte, arrancando' : 'en la imagen';
      this.info = `detección ${Math.round(m.coste || 0)} ms (${d}) · procesador ${this.msJS.toFixed(1)} ms · ${Math.round(this.nTri / 1000)} mil triángulos · ${w0}×${h0}`; } }
  // dónde está el cuerpo, en el alfa de la imagen (contorno.js)
  silueta(out, W, H) { const gl = this.gl, M = this.M, u = this.ult; if (!this.listo || !u || this.est > 4) return false; const p = this.p.cu, U = p.u; gl.bindFramebuffer(gl.FRAMEBUFFER, out.fb); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.colorMask(false, false, false, true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tB); gl.uniform1i(U.B, 0); gl.uniformMatrix4fv(U.VP, false, u.VP); gl.uniform3fv(U.eye, u.eye); gl.uniform1i(U.est, 12); gl.uniform1f(U.plano, 0); gl.uniform1i(U.fila, 0); gl.uniform1f(U.sombra, 0); gl.bindVertexArray(this.va); gl.drawElements(gl.TRIANGLES, (this.triC || M.tri).length, gl.UNSIGNED_SHORT, 0); if (this.cc?.k > 1) this.cc.dibuja(gl.TRIANGLES, 1); if (this.fo?.k && this.ultS) this.fo.dibuja(12, 0, 0, 1, gl.TRIANGLES, this.ultS); gl.bindVertexArray(null); gl.colorMask(true, true, true, true); return true; }
  // la distancia de cada píxel en metros (fila 0 arriba, 224×224), para las fuentes: los efectos no necesitan la red de profundidad
  distancia(D) { const gl = this.gl, M = this.M, u = this.ult; if (!this.listo || !u) return false; const p = this.p.cu, U = p.u, F = new Float32Array(u.VP); for (const i of [1, 5, 9, 13]) F[i] = -F[i];
    gl.bindFramebuffer(gl.FRAMEBUFFER, D.fb); gl.viewport(0, 0, D.w, D.h); gl.clearColor(9, 0, 0, 1); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
    gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tB); gl.uniform1i(U.B, 0); gl.uniformMatrix4fv(U.VP, false, F); gl.uniform3fv(U.eye, u.eye); gl.uniform1i(U.est, 12); gl.uniform1f(U.plano, 0); gl.uniform1i(U.fila, 0); gl.uniform1f(U.sombra, 0);
    gl.bindVertexArray(this.va); gl.drawElements(gl.TRIANGLES, (this.triC || M.tri).length, gl.UNSIGNED_SHORT, 0); if (this.cc?.k > 1) this.cc.dibuja(gl.TRIANGLES, 1); if (this.fo?.k && this.ultS) this.fo.dibuja(12, 0, 0, 1, gl.TRIANGLES, { ...this.ultS, VP: F, eye: u.eye }); gl.bindVertexArray(null); gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return true; }
  cierra() { this.mar.cierra(); this.dan?.cierra(); this.dan = null; }
  // Circuito, Un solo hilo y Láminas (automata.js): comparten el cuerpo, la marioneta, el destino y el acabado; cada uno trae su cámara y su dibujo
  propio(est, q, out) { const gl = this.gl, { P, t, dt, C, M, W, H: Hh } = q; if (!this.auto) { if (!this.autoP) this.autoP = import('./automata.js').then(m => { this.auto = new m.Automata(gl); }).catch(e => { this.autoP = null; console.warn('Cuerpo 3D, motor propio', e); }); gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null); gl.viewport(0, 0, W, Hh); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return; }
    const A = this.auto, cad = C.junta(0), mv = P.cuCam ?? 1, K = A.camara(est, q), asp = W / Hh, fov = K.fov, dist = K.d * Math.max(1, 0.56 / asp) ** 0.55 / (P.gZoom || 1), yaw = (P.gYaw || 0) * Math.PI / 180 + K.yaw * mv, pit = lim((P.gPit || 0) * Math.PI / 180 + K.pit, -1.2, 1.4), fx = M.frente, iz = M.izq, kc = 1 - Math.exp(-dt * 1.6);
    const s = this.seg ||= [cad[0], cad[2]]; s[0] += (cad[0] - s[0]) * kc; s[1] += (cad[2] - s[1]) * kc; const dir = [fx[0] * Math.cos(yaw) + iz[0] * Math.sin(yaw), 0, fx[2] * Math.cos(yaw) + iz[2] * Math.sin(yaw)], cen = [s[0], K.y, s[1]], eye = [cen[0] + dir[0] * dist * Math.cos(pit), cen[1] + dist * Math.sin(pit), cen[2] + dir[2] * dist * Math.cos(pit)];
    const V = m4.mira(eye, cen, [0, 1, 0]), VP = new Float32Array(m4.mul(m4.per(fov, asp, 0.1, 40), V)); this.ult = { VP, eye };
    const e = [1, 0.75, 0.5][Math.round(P.cuRes || 0)] || 1, w0 = Math.max(64, Math.round(W * e)), h0 = Math.max(64, Math.round(Hh * e)), T = this.dest(w0, h0, [4, 2, 0][Math.round(P.cuAA || 0)] ?? 4), Lo = this.lod(Math.round(P.cuMalla || 0)), pal = CU_PAL[Math.round(P.cuPal || 0) % CU_PAL.length]; this.nTri = Lo ? Lo.nt / 3 : M.nt;
    Object.assign(q, { pal, esp: !!pal.esp, tono: P.cuTono || 0, VP, eye, cad, tB: this.tB, w0, h0, cx: this, rx: [V[0], V[4], V[8]], ry: [V[1], V[5], V[9]], dib: () => { gl.bindVertexArray(this.va); if (Lo) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, Lo.t); gl.drawElements(gl.TRIANGLES, Lo.nt, gl.UNSIGNED_SHORT, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.bT); } else gl.drawElements(gl.TRIANGLES, M.tri.length, gl.UNSIGNED_SHORT, 0); } });
    A.antes?.(est, q);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.fm); gl.viewport(0, 0, w0, h0); gl.colorMask(true, true, true, true); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.STENCIL_TEST); gl.clearColor(0, 0, 0, 1); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    A.pinta(est, q); this.acaba(P, T, W, Hh, t, out, w0, h0, (P.cuHalo ?? 0.6) * 1.2, 0.25); this.info = `procesador ${this.msJS.toFixed(1)} ms · ${Math.round(this.nTri / 1000)} mil triángulos · ${w0}×${h0}`; }
  acaba(P, T, W, Hh, t, out, w0, h0, halo, vin) { const gl = this.gl; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(null); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.fm); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.fr); gl.blitFramebuffer(0, 0, w0, h0, 0, 0, w0, h0, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.t); if (halo > 0.001) gl.generateMipmap(gl.TEXTURE_2D);
    const fin = this.p.fin; gl.useProgram(fin.p); gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null); gl.viewport(0, 0, W, Hh); gl.uniform1i(fin.u.L, 0); gl.uniform2f(fin.u.res, W, Hh); gl.uniform1f(fin.u.halo, halo); gl.uniform1f(fin.u.vin, vin); gl.uniform1f(fin.u.t, t); gl.uniform1f(fin.u.exp0, P.cuExp ?? 1); gl.uniform1f(fin.u.grano, vin < 0.5 ? 0.35 : 1);
    gl.bindVertexArray(this.va0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); } }
function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
