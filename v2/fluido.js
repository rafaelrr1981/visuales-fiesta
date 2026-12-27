// FLUIDO: simulador de fluidos de Navier-Stokes en la gráfica. Los pasos (arrastre, remolinos, divergencia, presión y resta del gradiente) son los de
// «WebGL Fluid Simulation» de Pavel Dobryakov (MIT, third_party/webgl-fluid-simulation-LICENSE-MIT.txt), pasados a WebGL2 y a unidades de pantalla.
// Lo añadido aquí: en vez de llevar tinta, el fluido lleva un DESPLAZAMIENTO (cuánto se ha ido cada punto de su sitio) que vuelve poco a poco a cero, como
// una lámina de agua que recupera el nivel. Con eso, cualquier dibujo hecho de líneas o de piezas se ondula y se arremolina sin dejar de ser vectorial.
// Unidades: x de 0 a asp, y de 0 a 1 (hacia abajo); velocidades en altos de pantalla por segundo.
import { compile, FULLSCREEN_VS } from './depth.js';
import { tex } from './nuevos.js';
const CAB = `#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D U, S; uniform vec2 res; uniform float asp, dt; out vec4 o;
#define C ivec2(gl_FragCoord.xy)
vec4 T(sampler2D s, ivec2 d){ return texelFetch(s, clamp(C + d, ivec2(0), ivec2(res) - 1), 0); }
`;
// arrastre: cada celda mira de dónde viene. S = lo que se lleva; el desplazamiento suma además lo recorrido
const ADV = CAB + `uniform float pierde, mapa, tope; void main(){ vec2 uv = gl_FragCoord.xy / res, v = texture(U, uv).xy; vec4 q = texture(S, uv - v * dt / vec2(asp, 1.)); if (mapa > .5) { q.xy += v * dt; q.xy *= 1. / (1. + dt * 5. * dot(q.xy, q.xy) / (tope * tope)); q = mix(q, .25 * (texture(S, uv + vec2(1.5, 0.) / res) + texture(S, uv - vec2(1.5, 0.) / res) + texture(S, uv + vec2(0., 1.5) / res) + texture(S, uv - vec2(0., 1.5) / res)), .06); } o = vec4(q.xyz / (1. + pierde * dt), 1.); }`;
// fuerzas: hasta 10 empujones (sitio, radio; dirección, fuerza hacia fuera), corriente de hasta 8 bandas y rizado fino
const FUE = CAB + `uniform vec4 em[20], bd[8]; uniform float nE, nB, riz, t;
float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){ vec2 uv = gl_FragCoord.xy / res, p = uv * vec2(asp, 1.); vec2 v = T(U, ivec2(0)).xy; for (int i = 0; i < int(nE); i++) { vec4 a = em[i * 2], b = em[i * 2 + 1]; vec2 d = p - a.xy; float g = exp(-dot(d, d) / (a.z * a.z)); v += (b.xy + d / a.z * b.z + vec2(-d.y, d.x) / a.z * b.w) * g; }
  for (int i = 0; i < int(nB); i++) { float d = (p.y - bd[i].x) / bd[i].y; v.x += (bd[i].z - v.x * .6) * exp(-d * d) * dt * bd[i].w; }
  if (riz > .001) { vec2 q = p * 13. + vec2(t * .9, -t * .7); float e = .06; v += vec2(n(q + vec2(0, e)) - n(q - vec2(0, e)), n(q - vec2(e, 0)) - n(q + vec2(e, 0))) / e * riz * dt; }
  o = vec4(clamp(v, -3., 3.), 0., 1.); }`;
const ROT = CAB + `void main(){ o = vec4(.5 * (T(U, ivec2(1, 0)).y - T(U, ivec2(-1, 0)).y - T(U, ivec2(0, 1)).x + T(U, ivec2(0, -1)).x), 0., 0., 1.); }`;
const REM = CAB + `uniform float remol; void main(){ float l = T(S, ivec2(-1, 0)).x, r = T(S, ivec2(1, 0)).x, a = T(S, ivec2(0, 1)).x, b = T(S, ivec2(0, -1)).x; vec2 f = .5 * vec2(abs(a) - abs(b), abs(r) - abs(l)); f /= length(f) + 1e-4; f *= remol * T(S, ivec2(0)).x; f.y *= -1.; o = vec4(clamp(T(U, ivec2(0)).xy + f * dt, -3., 3.), 0., 1.); }`;
const DIV = CAB + `void main(){ vec2 c = T(U, ivec2(0)).xy; ivec2 q = C, m = ivec2(res) - 1; float l = q.x == 0 ? -c.x : T(U, ivec2(-1, 0)).x, r = q.x == m.x ? -c.x : T(U, ivec2(1, 0)).x, b = q.y == 0 ? -c.y : T(U, ivec2(0, -1)).y, a = q.y == m.y ? -c.y : T(U, ivec2(0, 1)).y; o = vec4(.5 * (r - l + a - b), 0., 0., 1.); }`;
const PRE = CAB + `void main(){ o = vec4((T(U, ivec2(-1, 0)).x + T(U, ivec2(1, 0)).x + T(U, ivec2(0, 1)).x + T(U, ivec2(0, -1)).x - T(S, ivec2(0)).x) * .25, 0., 0., 1.); }`;
const GRA = CAB + `void main(){ o = vec4(T(U, ivec2(0)).xy - vec2(T(S, ivec2(1, 0)).x - T(S, ivec2(-1, 0)).x, T(S, ivec2(0, 1)).x - T(S, ivec2(0, -1)).x) * .5, 0., 1.); }`;
export class Fluido {
  constructor(gl) { this.gl = gl; this.L = {}; for (const [k, f] of Object.entries({ adv: ADV, fue: FUE, rot: ROT, rem: REM, div: DIV, pre: PRE, gra: GRA })) this[k] = compile(gl, FULLSCREEN_VS, f); this.em = []; this.t = 0; }
  // un empujón: sitio, radio, dirección (vx, vy), hacia fuera (abre) y giro
  empuja(x, y, r, vx = 0, vy = 0, abre = 0, giro = 0) { if (this.em.length < 10) this.em.push([x, y, r, 0, vx, vy, abre, giro]); }
  // o = { asp, lado (celdas del lado corto), remol, vuelve (1/s), visc (1/s), bandas: [[y, medio alto, velocidad, fuerza]…], riza, vueltas, tope (lo más que se aparta un punto, en altos) }
  paso(dt, o) { const gl = this.gl, L = this.L, a = o.asp, l = o.lado || 96, w = a >= 1 ? Math.round(l * Math.min(a, 2.4)) : l, h = a >= 1 ? l : Math.round(l / Math.max(a, 0.42)); dt = Math.min(dt, 0.034); this.t += dt; if (L.v0 && (L.v0.w !== w || L.v0.h !== h)) this.i = 0;
    for (const k of ['v0', 'v1', 'd0', 'd1']) tex(gl, L, k, w, h, 'RGBA16F'); for (const k of ['p0', 'p1', 'q', 'r']) tex(gl, L, k, w, h, 'R16F'); this.i ||= 0; this.j ||= 0;
    const pinta = (p, dst, U, S, x) => { const u = p.u; gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, U.t); if (u.U) gl.uniform1i(u.U, 0); if (S && u.S) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, S.t); gl.uniform1i(u.S, 1); } if (u.res) gl.uniform2f(u.res, w, h); if (u.asp) gl.uniform1f(u.asp, a); if (u.dt) gl.uniform1f(u.dt, dt); for (const k in x) if (u[k] != null) typeof x[k] === 'number' ? gl.uniform1f(u[k], x[k]) : gl.uniform4fv(u[k], x[k]); gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const V = () => L['v' + this.i], otra = () => L['v' + (1 - this.i)], gira = () => { this.i = 1 - this.i; }; gl.disable(gl.BLEND);
    pinta(this.adv, otra(), V(), V(), { pierde: o.visc ?? 0.5, mapa: 0, tope: 1 }); gira();
    const E = this.em, B = o.bandas || []; pinta(this.fue, otra(), V(), null, { em: E.length ? E.flat() : [0, 0, 1, 0, 0, 0, 0, 0], nE: E.length, bd: B.length ? B.flat() : [0, 1, 0, 0], nB: B.length, riz: o.riza || 0, t: this.t % 1000 }); gira(); this.em = [];
    if (o.remol > 0.01) { pinta(this.rot, L.r, V()); pinta(this.rem, otra(), V(), L.r, { remol: o.remol }); gira(); }
    pinta(this.div, L.q, V()); for (let k = 0; k < (o.vueltas || 12); k++) { pinta(this.pre, L['p' + (1 - this.j)], L['p' + this.j], L.q); this.j = 1 - this.j; } pinta(this.gra, otra(), V(), L['p' + this.j]); gira();
    const d = L['d' + (this.k ||= 0)], e = L['d' + (1 - this.k)]; pinta(this.adv, e, V(), d, { pierde: o.vuelve ?? 0.4, mapa: 1, tope: o.tope ?? 0.07 }); this.k = 1 - this.k; return e; }
  get mapa() { return this.L['d' + (this.k || 0)]; } get vel() { return this.L['v' + (this.i || 0)]; }
}
// lectura suave del desplazamiento (B-spline cúbica con cuatro lecturas): sin ella se ven las celdas en las líneas
export const LEE_SUAVE = `vec2 lleva(sampler2D D, vec2 uv){ vec2 n = vec2(textureSize(D, 0)), x = uv * n - .5, f = fract(x); x -= f; vec2 f2 = f * f, f3 = f2 * f, w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6., w3 = f3 / 6., w2 = 1. - w0 - w1 - w3, g0 = w0 + w1, g1 = w2 + w3, a = (x - .5 + w1 / g0) / n, b = (x + 1.5 + w3 / g1) / n; return mix(mix(texture(D, b).xy, texture(D, vec2(a.x, b.y)).xy, g0.x), mix(texture(D, vec2(b.x, a.y)).xy, texture(D, a).xy, g0.x), g0.y); }
`;
