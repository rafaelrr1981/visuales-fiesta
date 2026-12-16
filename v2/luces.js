// VISUALES 2 · LUCES VIAJERAS: la receta de Techotree para cualquier efecto de líneas. La estructura se queda quieta y lo que se
// mueve es la luz: cuentas que recorren los caminos, cada una con su velocidad (0,5-1,7 veces la media), su tamaño y su brillo.
//  · cuentas(): reparte cuentas por un camino de longitud L. Es una función del tiempo, sin estado: nunca salta ni se repite igual.
//  · Luces: las dibuja (núcleo claro, halo del color del camino, cola hacia atrás y estrella fina en las grandes), sumando luz.
//  · VIAJA: lo mismo en GLSL, para las líneas que se calculan en la GPU.
import { compile } from './depth.js';
export const azar = n => { const x = Math.sin(n * 12.9898 + 4.137) * 43758.5453; return x - Math.floor(x); };
const normal = n => (azar(n) + azar(n + 0.37) + azar(n + 0.71) - 1.5) * 1.15;   // aprox. N(0, 0,6)
// llama a fn(s, tam, luz, vel) por cada cuenta visible; s = distancia recorrida. ph = fase acumulada (distancia media recorrida)
export function cuentas(id, ph, L, n, fn) {
  for (let j = 0; j < n; j++) { const k = id * 17.31 + j * 3.77, v = Math.min(1.7, Math.max(0.5, Math.exp(normal(k) * 0.62))), hueco = L * (0.15 + 0.9 * azar(k + 5.1)), s = (azar(k + 1.3) * (L + hueco) + ph * v) % (L + hueco);
    if (s < L) { const g = azar(k + 2.9), e = Math.min(1, s / (L * 0.06 + 1e-6), (L - s) / (L * 0.06 + 1e-6)); fn(s, 0.6 + 1.2 * g * g * g + 0.35 * g, (0.45 + 0.75 * azar(k + 7.7)) * e, v); } }
}
export const VIAJA = `
float hViaja(float n){ return fract(sin(n * 12.9898 + 4.137) * 43758.5453); }
// luz de las cuentas que pasan por el punto s (0..1) de la línea id; ph = fase, n = cuentas por línea, w = tamaño (fracción de la línea)
float viaja(float id, float s, float ph, float n, float w){ float b = 0.0; for (float j = 0.0; j < 6.0; j += 1.0) { if (j >= n) break; float k = id * 17.31 + j * 3.77, v = 0.5 + 1.2 * hViaja(k) * hViaja(k + 0.5) + 0.35 * hViaja(k + 0.9), g = hViaja(k + 2.9), L = 1.15 + 0.9 * hViaja(k + 5.1), d = mod(hViaja(k + 1.3) * L + ph * v, L) - s; float z = w * (0.6 + 1.5 * g * g); b += (0.45 + 0.75 * hViaja(k + 7.7)) * (d < 0.0 ? exp(d * d / (-z * z)) : exp(-d / (z * 5.0)) * 0.55 + 0.45 * exp(-d * d / (z * z))); } return b; }
`;
// frente de luz que cruza la imagen despacio, doblándose con lo que encuentra; bar = cantidad, fase, segundos desde el bombo, fuerza de su onda.
// La imagen se queda algo más oscura y el frente la devuelve a su luz: en lo oscuro (líneas, puntos) sube más que en lo claro, que así no se quema
export const BARRE_GL = `
vec3 barre(vec3 c, vec2 uv, vec2 res, vec4 bar){ if (bar.x <= 0.0) return c; vec2 q = (uv - 0.5) * res / min(res.x, res.y); float an = floor(bar.y) * 2.4 + 0.6, l0 = clamp(dot(c, vec3(0.299, 0.587, 0.114)), 0.0, 1.0), D = 0.5 * length(res) / min(res.x, res.y) + 0.25;
  float x = (fract(bar.y) * 2.0 - 1.0) * D * 1.35 + 0.35 * D - dot(q, vec2(cos(an), sin(an))) - 0.07 * sin(q.y * 5.0 + q.x * 3.0 + an) - 0.14 * (l0 - 0.4);
  float f = x < 0.0 ? exp(x * 22.0) : exp(-x * 3.4), g = (length(q) + 0.1 * (l0 - 0.4) - bar.z * 1.5) / 0.1;
  return c * (1.0 - 0.5 * bar.x + bar.x * (0.62 + 1.0 * (1.0 - l0) * (1.0 - l0)) * (f + 0.8 * bar.w * exp(-g * g))); }
`;
const VS = `#version 300 es
precision highp float; layout(location=0) in vec4 a; layout(location=1) in vec4 c; layout(location=2) in vec2 d; uniform vec2 res; uniform float halo; out vec2 u; flat out vec2 rr; flat out vec4 col; flat out float big;
void main(){ float r = max(a.z, 0.7), A = c.a * min(1.0, a.z / 0.7) * min(1.0, a.z / 0.7), tl = a.w; col = vec4(c.rgb, A); big = r; float R = r * (3.0 + 6.0 * halo); vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0; u = vec2(q.x > 0.0 ? R : -(R + tl), q.y * R); rr = vec2(r, tl); vec2 dir = length(d) > 0.0 ? normalize(d) : vec2(1.0, 0.0); vec2 p = a.xy + dir * u.x + vec2(-dir.y, dir.x) * u.y; gl_Position = vec4(p / res * 2.0 - 1.0, 0.0, 1.0); u = mat2(dir.x, dir.y, -dir.y, dir.x) * u; rr.y = tl; vDir = dir; }`.replace('flat out float big;', 'flat out float big; flat out vec2 vDir;');
const FS = `#version 300 es
precision highp float; in vec2 u; flat in vec2 rr; flat in vec4 col; flat in float big; flat in vec2 vDir; uniform float halo, estrella; out vec4 o;
void main(){ float x = dot(u, vDir), y = dot(u, vec2(-vDir.y, vDir.x)), r = rr.x, l = length(u), cola = rr.y > 0.5 && x < 0.0 ? exp(-y * y / (r * r * 0.5)) * exp(x / max(rr.y * 0.35, 1.0)) * 0.55 : 0.0;
  float n = 1.0 - smoothstep(r - 0.9, r + 0.9, l), h = exp(-l / (r * 1.5)) * 0.5 * halo; vec2 e = abs(vec2(u.x + u.y, u.x - u.y)) * 0.7071; float s = min(e.x, e.y) / 0.9; float st = exp(-s * s) * exp(-l / (r * 2.6)) * estrella * smoothstep(1.6, 4.0, big);
  vec3 c = mix(col.rgb, vec3(1.0), 0.62) * n * 1.25 + col.rgb * (max(h - 0.012, 0.0) + cola + st); o = vec4(c * col.a, 1.0); }`;
export class Luces {
  constructor(gl) { this.gl = gl; this.p = compile(gl, VS, FS); this.d = new Float32Array(10 * 2048); this.n = 0; this.cap = 0; this.va = gl.createVertexArray(); this.b = gl.createBuffer(); gl.bindVertexArray(this.va); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); [[0, 4, 0], [1, 4, 16], [2, 2, 32]].forEach(([l, c, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c, gl.FLOAT, false, 40, o); gl.vertexAttribDivisor(l, 1); }); gl.bindVertexArray(null); }
  limpia() { this.n = 0; }
  // x, y, radio y cola en píxeles (origen abajo a la izquierda); c = [r, g, b]; dx, dy = hacia dónde va
  pon(x, y, r, c, a, dx = 0, dy = 0, cola = 0) { if ((this.n + 1) * 10 > this.d.length) { const d = new Float32Array(this.d.length * 2); d.set(this.d); this.d = d; } const o = this.n++ * 10, d = this.d; d[o] = x; d[o + 1] = y; d[o + 2] = r; d[o + 3] = cola; d[o + 4] = c[0]; d[o + 5] = c[1]; d[o + 6] = c[2]; d[o + 7] = a; d[o + 8] = dx; d[o + 9] = dy; }
  // suma las luces a lo que haya enlazado ahora mismo
  pinta(W, H, halo = 1, estrella = 1) { if (!this.n) return; const gl = this.gl, u = this.p.u; gl.useProgram(this.p.p); gl.uniform2f(u.res, W, H); gl.uniform1f(u.halo, halo); gl.uniform1f(u.estrella, estrella); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); const L = this.n * 10; if (L > this.cap) { this.cap = L * 2; gl.bufferData(gl.ARRAY_BUFFER, this.cap * 4, gl.DYNAMIC_DRAW); } gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.d.subarray(0, L));
    gl.bindVertexArray(this.va); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n); gl.bindVertexArray(null); }
}
// fase que avanza con el tiempo y que los graves empujan (ataque rápido, caída lenta): la música da velocidad, no posición
export class Pulso { constructor() { this.ph = 0; this.e = 0; this.k = 0; this.r = 9; this.kb = 0; this.t = null; }
  paso(t, lv = [0, 0, 0, 0], vel = 1, graves = 1) { const dt = this.t == null ? 0 : Math.min(0.1, Math.max(0, t - this.t)); this.t = t; const b = lv[0] || 0; this.e += (b - this.e) * Math.min(1, dt * (b > this.e ? 18 : 2.6)); this.ph += dt * vel * (1 + 1.3 * graves * this.e); const hit = (lv[3] || 0) > 0.5; if (hit && !(this.kb > 0.5) && this.r > 0.45) this.r = 0; this.kb = lv[3] || 0; this.r += dt; return dt; }
  // frente de luz del bombo: 0..1 según la distancia d (0 = origen, 1 = final) desde el último golpe
  ola(d, vel = 1.1, ancho = 0.16) { const x = (d - this.r * vel) / ancho; return Math.exp(-x * x) * Math.exp(-this.r * 1.3); } }
