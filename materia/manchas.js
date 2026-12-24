// MATERIA · MANCHAS: dibuja el acabado de foto (gauss.js). Cada mancha es una nubecilla ovalada, medio transparente, y todas juntas dan la imagen del vídeo.
// Usan el mismo estado que los granos (posición y cuánto está suelta, calculados en motor.js): al soltarse, la mancha se encoge hasta ser un grano y vuela.
// Se dibujan de atrás hacia delante; el orden lo calcula orden-worker.js cuando la cámara gira.
import { ordena } from './orden-worker.js';
const CURVA = `
// de la imagen a la luz y al revés: lo contrario del acabado de motor.js (FS_FIN), para que la foto salga con sus colores
vec3 aLuz(vec3 c){ vec3 y = min(pow(max(c, vec3(0.)), vec3(2.2)), vec3(.955)), a = 2.43 * y - 2.51, b = .59 * y - .03, d = .14 * y; return max(vec3(0.), (-b - sqrt(max(b * b - 4. * a * d, vec3(0.)))) / (2. * a)); }
vec3 aFoto(vec3 x){ x = max(x, vec3(0.)); return pow(clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.), vec3(1. / 2.2)); }`;
const VS_M = CAB => CAB + CURVA + `
uniform sampler2D P, V, H, C, S, Q; uniform highp usampler2D O; uniform mat4 M; uniform vec3 X, Y, Z, ojo, tinA, tS, tL, nieC; uniform vec2 res; uniform float mez, fu, tam, nie, brillo, fot, grano, vida, t; uniform int an, fila; flat out vec4 col; out vec2 uv;
void main(){ int k = gl_InstanceID; int id = int(texelFetch(O, ivec2(k % 1024, k / 1024), 0).r); ivec2 q = ivec2(id % an, id / an), qe = q + ivec2(0, fila); vec4 p = texelFetch(P, qe, 0), v = texelFetch(V, qe, 0), c = texelFetch(C, q, 0); float s = smoothstep(.04, .45, p.w), a = fract(texelFetch(H, qe, 0).w * 733.7); gl_Position = vec4(9., 9., 9., 1.); col = vec4(0.); uv = vec2(0.);
  vec3 d = p.xyz - ojo, w = vec3(dot(d, X), dot(d, Y), -dot(d, Z)); if (w.z < .02) return; float f = fu * res.y * .5;
  // al soltarse: de óvalo a grano redondo y macizo
  vec3 e = texelFetch(S, q, 0).xyz; vec4 g = texelFetch(Q, q, 0); g /= max(length(g), 1e-6); float ph = vida > 0. ? smoothstep(1., .72, fract(t * vida * (.7 + .6 * a) + a * 7.)) : 1.; e = mix(e * tam, vec3(grano * (.35 + 1.1 * a * a) * ph), s); c.a = mix(c.a, 1., s);
  mat3 R = mat3(1. - 2. * (g.y * g.y + g.z * g.z), 2. * (g.x * g.y + g.w * g.z), 2. * (g.x * g.z - g.w * g.y), 2. * (g.x * g.y - g.w * g.z), 1. - 2. * (g.x * g.x + g.z * g.z), 2. * (g.y * g.z + g.w * g.x), 2. * (g.x * g.z + g.w * g.y), 2. * (g.y * g.z - g.w * g.x), 1. - 2. * (g.x * g.x + g.y * g.y));
  vec3 A = R[0] * e.x, B = R[1] * e.y, D = R[2] * e.z; vec2 l = w.xy / w.z; float i = f / w.z; // cada eje, visto por la cámara
  vec3 dA = vec3(dot(A, X), dot(A, Y), -dot(A, Z)), dB = vec3(dot(B, X), dot(B, Y), -dot(B, Z)), dD = vec3(dot(D, X), dot(D, Y), -dot(D, Z)); vec2 a2 = (dA.xy - l * dA.z) * i, b2 = (dB.xy - l * dB.z) * i, d2 = (dD.xy - l * dD.z) * i;
  float xx = a2.x * a2.x + b2.x * b2.x + d2.x * d2.x + .3, yy = a2.y * a2.y + b2.y * b2.y + d2.y * d2.y + .3, xy = a2.x * a2.y + b2.x * b2.y + d2.x * d2.y; float me = .5 * (xx + yy), ra = length(vec2(.5 * (xx - yy), xy)), l1 = me + ra, l2 = max(me - ra, .08); vec2 u1 = abs(xy) < 1e-5 * l1 ? (xx >= yy ? vec2(1., 0.) : vec2(0., 1.)) : normalize(vec2(xy, l1 - xx)), u2 = vec2(-u1.y, u1.x);
  float r = sqrt(2. * log(max(c.a * 255., 1.02))); r = min(r, 3.2); vec2 es = vec2(float((gl_VertexID & 1) * 2 - 1), float((gl_VertexID & 2) - 1)); vec2 px = es.x * r * min(sqrt(l1), res.y * .35) * u1 + es.y * r * min(sqrt(l2), res.y * .35) * u2;
  vec4 o = M * vec4(p.xyz, 1.); if (abs(o.x) > o.w * 1.6 || abs(o.y) > o.w * 1.6) return; gl_Position = vec4(o.xy + px * 2. / res * o.w, o.zw); uv = es * r;
  vec3 k3 = c.rgb; float nb = 1. - exp(-max(0., o.w - .6) * nie); if (mez > .001 || v.w > .02 || nb > .01) { vec3 x = aLuz(k3); float lu = dot(x, vec3(.3, .55, .15)); x = mix(x, mix(tS, tL, smoothstep(.0, .85, sqrt(lu))) * (.25 + 1.1 * sqrt(lu)), mez); x += (tinA * .7 + x * 2.1) * v.w * v.w * brillo; k3 = aFoto(mix(x, nieC, nb)); } col = vec4(k3, c.a * fot); }`;
const FS_M = `#version 300 es
precision highp float; flat in vec4 col; in vec2 uv; out vec4 o; void main(){ float a = exp(-.5 * dot(uv, uv)) * col.a; if (a < .0039) discard; o = vec4(col.rgb * a, a); }`;
const FS_P = `#version 300 es
precision highp float; uniform sampler2D T; uniform vec2 res; out vec4 o;` + CURVA + `
void main(){ vec4 c = textureLod(T, gl_FragCoord.xy / res, 0.); if (c.a < .003) discard; o = vec4(aLuz(c.rgb), c.a); }`;
export class Manchas {
  constructor(m, CAB, PV) { this.m = m; this.pm = m.compila(VS_M(CAB), FS_M, 'man'); this.pp = m.compila(PV, FS_P, 'pos'); this.n = 0; }
  // gs: lo que da leeM(); es: unidades de la escena; fila: en qué fila del estado empiezan
  pon(gs, es, fila) { this.quita(); const m = this.m, gl = m.gl, an = m.an, n = this.tot = gs.n, al = Math.ceil(n / an), N = an * al, S = new Float32Array(N * 4), Q = new Float32Array(N * 4), C = new Uint8Array(N * 4); this.fila = fila; this.al = al;
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) S[i * 4 + k] = Math.exp(gs.esc[i * 3 + k] / 2000) / es; for (let k = 0; k < 4; k++) { Q[i * 4 + k] = gs.giro[i * 4 + k] / 32767; C[i * 4 + k] = gs.col[i * 4 + k]; } } const sube = (f, t, d) => { const x = m.tex(an, al, f); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, an, al, gl.RGBA, t, d); return x; }; this.S = sube(gl.RGBA16F, gl.FLOAT, S); this.Q = sube(gl.RGBA16F, gl.FLOAT, Q); this.C = sube(gl.RGBA8, gl.UNSIGNED_BYTE, C);
    this.O = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.O); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R32UI, 1024, Math.ceil(n / 1024)); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); this.n = 0; this.dir = null; this.pide = false; const w = this.w = new Worker(new URL('./orden-worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data: d }) => { if (w !== this.w) return; this.pide = false; if (!this.salta) this.sube(d.o, d.n); this.salta = false; this.lib = d.o; }; this.pos = gs.pos.subarray(0, n * 3); w.postMessage({ pos: this.pos.slice() }); }
  sube(o, n) { const gl = this.m.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.O); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, Math.ceil(n / 1024), gl.RED_INTEGER, gl.UNSIGNED_INT, o); this.n = n; }
  quita() { const gl = this.m.gl; for (const k of ['S', 'Q', 'C', 'O']) if (this[k]) { gl.deleteTexture(this[k]); this[k] = null; } this.w?.terminate(); this.w = this.pos = this.lib = this.ky = this.oy = null; this.n = this.tot = 0; }
  // vuelve a ordenar si la cámara ha girado o se ha movido lo bastante
  // ya: calculando un clip o una imagen, sin esperar al otro hilo
  ordena(c, n, ya) { if (!this.w) return; const Z = c.Z, d = this.dir; if (ya) { if (d && d.ya && d.n === n && Z.every((v, k) => v === d.Z[k])) return; this.salta = this.pide; this.sube(this.oy = ordena(this.pos, this.ky ||= new Uint16Array(this.pos.length / 3), n, Z, this.oy), n); this.dir = { Z: [...Z], n, ya }; return; } if (this.pide) return; if (d && d.n === n && Z[0] * d.Z[0] + Z[1] * d.Z[1] + Z[2] * d.Z[2] > 0.99995) return; this.dir = { Z: [...Z], n }; this.pide = true; this.w.postMessage({ Z: [...Z], n, o: this.lib }, this.lib ? [this.lib.buffer] : []); this.lib = null; }
  destino(W, H) { const g = this.L; if (g && g.W === W && g.H === H) return g; const m = this.m, gl = m.gl; if (g) { gl.deleteTexture(g.t); gl.deleteFramebuffer(g.f); } const t = m.tex(W, H, gl.RGBA8, gl.LINEAR), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return this.L = { t, f, W, H }; }
  // u: los números comunes; sal: donde se está juntando la imagen. Deja el estado sin mezcla ni profundidad
  pinta(u, W, H, sal, n) { const m = this.m, gl = m.gl; n = Math.min(this.tot, n || this.tot); this.ordena(u.cam, n, u.ya); if (!this.n) return; const g = this.destino(W, H), c = u.cam; gl.bindFramebuffer(gl.FRAMEBUFFER, g.f); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    m.uni(this.pm, { ...u, C: this.C, S: this.S, Q: this.Q, O: this.O, M: c.M, X: c.X, Y: c.Y, Z: c.Z, ojo: c.ojo, fu: c.fu, res: [W, H], an: m.an, fila: this.fila }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sal); m.uni(this.pp, { T: g.t, res: [W, H] }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); }
}
