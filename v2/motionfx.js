// MOTION DETECT · los dos presets de la familia (calcados en su comportamiento de dos vídeos de referencia, con código y luz propios).
//   AURA   · la silueta suelta partículas: con cada golpe, todo el contorno se enciende y sale una onda de trazos que se va plegando; al
//            moverse, el propio gesto arranca y arrastra partículas (flujo óptico de la cámara). Partículas en transform feedback.
//   ESFERA · cada mano lleva una luz que la sigue y se estira con la velocidad. El puño la encoge y la carga; al abrirlo, estalla en una
//            cáscara de trazos que crece, se deforma y se deshace. Cada estallido es una función del tiempo (sin simular): barato y exacto.
import { compile, FULLSCREEN_VS } from './depth.js';
import { Mosh } from './mosh.js';
import { Pulso } from './luces.js';

const H = `#version 300 es
precision highp float; precision highp int;
`, HASH = `
uint pcg(uint v){ uint s = v * 747796405u + 2891336453u, w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
float az(uint a, uint b){ return float(pcg(a * 1973u + pcg(b * 9277u + 26699u)) >> 8u) / 16777216.0; }
`, CURL = `
vec2 rot2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453) * 2.0 - 1.0; }
float vn2(vec2 p){ vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(dot(rot2(i), f), dot(rot2(i + vec2(1, 0)), f - vec2(1, 0)), u.x), mix(dot(rot2(i + vec2(0, 1)), f - vec2(0, 1)), dot(rot2(i + vec2(1, 1)), f - vec2(1, 1)), u.x), u.y); }
vec2 curl2(vec2 p){ const float e = 0.03; return vec2(vn2(p + vec2(0, e)) - vn2(p - vec2(0, e)), vn2(p - vec2(e, 0)) - vn2(p + vec2(e, 0))) / (2.0 * e); }
`;
export const SUA = `// lectura suave de un nivel reducido (B-spline con 4 lecturas): el halo sale redondo, sin cuadros
vec3 hs(sampler2D T, vec2 u, float l){ vec2 r = vec2(textureSize(T, int(l + 0.5))), x = u * r - 0.5, i = floor(x), f = x - i, g = 1.0 - f, w0 = g * g * g / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3, a = w0 + w1, b = w2 + w3, p = (i - 0.5 + w1 / a) / r, q = (i + 1.5 + w3 / b) / r; float L = floor(l + 0.5);
  return (textureLod(T, p, L).rgb * a.x + textureLod(T, vec2(q.x, p.y), L).rgb * b.x) * a.y + (textureLod(T, vec2(p.x, q.y), L).rgb * a.x + textureLod(T, q, L).rgb * b.x) * b.y; }
vec3 halos(sampler2D T, vec2 u){ return hs(T, u, 1.0) * 0.3 + hs(T, u, 2.0) * 0.26 + hs(T, u, 3.0) * 0.2 + hs(T, u, 4.0) * 0.15 + hs(T, u, 5.0) * 0.1 + hs(T, u, 6.0) * 0.07; }
`;
export const MD_COLORES = ['Oro', 'Coral', 'Hielo', 'Blanco', 'Violeta', 'Verde'];
// núcleo, cuerpo y cola de cada color (luz lineal)
const PAL = [[[1, .95, .72], [1, .68, .2], [.5, .2, .03]], [[1, .86, .78], [1, .3, .2], [.42, .05, .08]], [[.9, 1, 1], [.12, .78, 1], [.03, .16, .85]], [[1, 1, 1], [.75, .82, .95], [.2, .25, .4]], [[1, .92, 1], [.72, .3, 1], [.2, .05, .7]], [[.94, 1, .9], [.3, 1, .42], [.02, .36, .2]]];
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// ---------- AURA: simulación ----------
const VS_SIM = H + `
layout(location=0) in vec4 a0; layout(location=1) in vec4 a1;   // pos.xy, vel.xy · edad, vida, semilla, brillo
uniform sampler2D C, F; uniform float nC, dt, t, asp, onda, vel, mov, goteo, remo, viento, vida, freno, escala; uniform uint fr; out vec4 o0; out vec4 o1;
${HASH}${CURL}
void main(){ vec2 p = a0.xy, v = a0.zw; float ed = a1.x + dt, vi = a1.y; uint id = uint(gl_VertexID); o1 = vec4(ed, vi, a1.zw);
  if (ed >= vi) { // muerta: ¿nace en el contorno?
    o0 = vec4(-9.0, -9.0, 0.0, 0.0); o1 = vec4(1.0, 0.0, a1.zw); if (nC < 1.0) return;
    float r0 = az(id, fr), r1 = az(id, fr + 7919u), r2 = az(id, fr + 104729u), r3 = az(id, fr + 1299709u), r4 = az(id, fr + 15485863u);
    int k = int(r0 * nC); vec4 c = texelFetch(C, ivec2(k % 1024, k / 1024), 0); vec2 n = c.zw, f = texture(F, vec2(c.x / asp, c.y)).xy * vec2(asp, 1.0); float m = length(f) * 30.0;   // alturas de imagen por segundo
    float suelta = goteo * 0.006 + mov * smoothstep(0.06, 0.9, m) * 0.35, quien = r1 < onda ? 1.0 : 0.0; if (quien < 0.5 && r1 > onda + suelta * dt * 60.0 * (1.0 - onda)) return;
    float disp = (r2 - 0.5), q = r3 * r3 * r3; vec2 tg = vec2(-n.y, n.x);
    p = c.xy + n * (0.002 + 0.006 * r4) + tg * (r4 - 0.5) * 0.004;
    v = quien > 0.5 ? n * vel * (0.95 + 0.2 * disp + 0.16 * q) + tg * disp * 0.05 * vel : n * vel * (0.06 + 0.3 * q) + tg * disp * 0.14 * vel; v += f * 30.0 * (quien > 0.5 ? 0.12 : 0.55 + 0.5 * r4);
    o0 = vec4(p, v); o1 = vec4(0.0, vida * (quien > 0.5 ? 0.75 + 0.75 * r2 : 0.35 + 0.8 * r2 * r2), r3, quien > 0.5 ? 0.55 + 0.45 * r4 : 0.25 + 0.55 * r4 * r4); return; }
  // viva: remolinos que crecen con la edad (pliegan la onda), empuje del gesto, viento y freno
  vec2 q = p * escala; vec2 c = curl2(q + vec2(0.0, t * 0.11)) + 0.45 * curl2(q * 2.3 + vec2(t * 0.17, 3.7));
  vec2 f = textureLod(F, vec2(p.x / asp, p.y), 0.0).xy * vec2(asp, 1.0) * 30.0; float g = smoothstep(0.0, 0.7, ed);
  vec2 obj = c * remo * 0.3 * g + vec2(viento, 0.0) * 0.25; v += (obj - v) * (1.0 - exp(-dt * freno)) ;  v += f * mov * dt * 3.4;
  p += v * dt; o0 = vec4(p, v); }`;
const FS_NADA = H + `out vec4 o; void main(){ o = vec4(0); }`;
// trazos: un rectángulo por partícula, tumbado hacia donde va
const VS_TR = H + `
layout(location=0) in vec4 a0; layout(location=1) in vec4 a1; uniform float asp, largo, grosor, px, bri; uniform vec3 c0, c1, c2; out vec2 q; out vec3 col;
void main(){ float ed = a1.x, vi = a1.y; if (ed >= vi) { gl_Position = vec4(9, 9, 9, 1); q = vec2(0); col = vec3(0); return; }
  float u = ed / vi, s = a1.z, sp = length(a0.zw), qq = s * s * s; vec2 d = sp > 1e-4 ? a0.zw / sp : vec2(1, 0), n = vec2(-d.y, d.x);
  float w = max(grosor * (0.55 + 1.5 * qq), px * 0.75), l = w + min(sp * largo * (0.6 + 0.8 * s), 0.09); vec2 e = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0; q = e;
  vec2 p = a0.xy + d * (e.x * (l + w) * 0.5 - l * 0.35) + n * e.y * w; gl_Position = vec4(p.x / asp * 2.0 - 1.0, p.y * 2.0 - 1.0, 0, 1);
  float b = a1.w * smoothstep(0.0, 0.04, u) * pow(1.0 - u, 1.35) * (0.35 + 2.4 * qq * s) * mix(1.0, 1.9, exp(-ed * 7.0)); float al = min(1.0, grosor * (0.55 + 1.5 * qq) / w);
  col = mix(mix(c2, c1, smoothstep(0.02, 0.34, b)), c0, smoothstep(0.55, 1.7, b)) * b * al * bri; }`;
const FS_TR = H + `in vec2 q; in vec3 col; out vec4 o; void main(){ float a = exp(-q.y * q.y * 3.4) * (1.0 - smoothstep(0.35, 1.0, abs(q.x))); o = vec4(col * a, 1.0); }`;
// silueta suavizada en pantalla: r = persona, g = persona desenfocada
const FS_MASK = H + `uniform sampler2D M; uniform vec2 res, tx; uniform vec4 fit; uniform float mirror; out vec4 o;
void main(){ vec2 p = (gl_FragCoord.xy / res - fit.xy) / fit.zw; p.y = 1.0 - p.y; if (mirror > 0.5) p.x = 1.0 - p.x; float s = 0.0, w = 0.0; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { float k = exp(-float(i * i + j * j) * 0.35); s += texture(M, p + vec2(i, j) * tx).r * k; w += k; }
  float b = step(0.0, p.x) * step(p.x, 1.0) * step(0.0, p.y) * step(p.y, 1.0); o = vec4(s / w * b, 0, 0, 1); }`;
const FS_AURA = H + SUA + `uniform sampler2D V, L, M; uniform vec2 res; uniform vec4 fit; uniform float mirror, cam, ocl, linea, halo, resp, hay, t; uniform vec3 c0, c1, c2; out vec4 o;
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec2 u = gl_FragCoord.xy / res; vec3 c = vec3(0); vec2 q = (u - fit.xy) / fit.zw; q.y = 1.0 - q.y; if (mirror > 0.5) q.x = 1.0 - q.x; if (cam > 0.001) { vec3 v = texture(V, clamp(q, 0.0, 1.0)).rgb; c = v * v * cam; }
  float m = texture(M, u).r, per = smoothstep(0.42, 0.62, m) * smoothstep(0.0, 0.25, hay);
  vec3 l = textureLod(L, u, 0.0).rgb + halo * halos(L, u); c += l * (1.0 - per * ocl);
  // contorno: línea nítida medida en píxeles y un halo por fuera
  if (linea + resp > 0.002 && hay > 0.0) { vec2 g = vec2(dFdx(m), dFdy(m)); float d = (m - 0.5) / max(length(g), 1e-4), k = res.y / 1080.0, li = exp(-d * d / (5.5 * k * k)), fu = hs(M, u, 3.0).r, fu2 = hs(M, u, 5.0).r;
    c += mix(c1, c0, 0.55) * li * (linea * 2.4 + resp) + (c1 * fu * 1.1 + c2 * fu2 * 1.4) * (1.0 - per) * (linea * 0.8 + resp * 0.35); }
  // la luz que pasa de 1 conserva su color y va al blanco poco a poco
  float mx = max(c.r, max(c.g, c.b)); vec3 y = c / (1.0 + mx * 0.55); y += vec3(1) * smoothstep(1.2, 5.0, mx) * 0.35; o = vec4(sqrt(max(y, 0.0)) + (h2(gl_FragCoord.xy + fract(t) * 61.0) - 0.5) / 255.0, 1); }`;

// ---------- ESFERA ----------
const VS_ES = H + `
uniform float asp, ed, vida, rad, defo, tam, largo, px, bri, fuerza, seed, car, asp2; uniform vec2 org, dv, mano; uniform vec3 c0, c1, c2; uniform float agu; out vec2 q; out vec3 col;
${HASH}
vec4 az4(uint a, uint b){ uvec4 v = uvec4(a, b, a ^ 0x9E3779B9u, b + 77u) * 1664525u + 1013904223u; v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z; v ^= v >> 16u; v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z; return vec4(v) / 4294967296.0; }
vec3 cn(vec3 p){ return vec3(sin(p.y * 1.7 + 1.3) * cos(p.z * 1.1) + 0.5 * sin(p.z * 3.1 + p.x * 1.3), sin(p.z * 1.5 + 2.1) * cos(p.x * 1.3) + 0.5 * sin(p.x * 2.9 + p.y * 1.1), sin(p.x * 1.9 + 0.7) * cos(p.y * 1.2) + 0.5 * sin(p.y * 3.3 + p.z * 1.7)); }
vec3 donde(vec3 d, float r1, float e){ float R = rad * (1.0 - exp(-e * 2.7 * fuerza)) * (0.94 + 0.09 * r1) + e * 0.035 * rad; vec3 p = d * R; float a = defo * e * e / (0.35 + e); vec3 s = vec3(seed, seed * 1.7, -seed); p += cn(d * 1.15 + s + e * 0.25) * a * 0.34 * rad; p += cn(d * 3.4 - s + e * 0.4) * a * a * 0.10 * rad; p += cn(d * 13.0 + s) * a * a * 0.022 * rad; return p; }
void main(){ uint id = uint(gl_InstanceID), sd = uint(seed * 977.0); vec4 rr = az4(id, sd); float r0 = rr.x, r1 = rr.y, r2 = rr.z, r3 = rr.w; float vi = vida * (0.55 + 0.6 * r2), u = ed / vi; if (u >= 1.0) { gl_Position = vec4(9, 9, 9, 1); q = vec2(0); col = vec3(0); return; }
  float z = r0 * 2.0 - 1.0, a = r3 * 6.2831853, s = sqrt(1.0 - z * z); vec3 d = vec3(s * cos(a), s * sin(a), z); float e1 = ed, e0 = max(0.0, ed - (0.03 + largo * 0.09)); vec3 p1 = donde(d, r1, e1), p0 = donde(d, r1, e0);
  float k1 = 1.9 / (1.9 - p1.z), k0 = 1.9 / (1.9 - p0.z); vec2 A = org + dv * ed / (1.0 + ed * 1.2) + p1.xy * k1, B = org + dv * e0 / (1.0 + e0 * 1.2) + p0.xy * k0;
  vec2 hm = mano - A; float at = car * exp(-dot(hm, hm) * 5.0) * 0.8; A += hm * at; B += (mano - B) * at * 0.9;   // el puño aspira lo que tenga cerca
  vec2 v = A - B; float l = length(v); vec2 dd = l > 1e-5 ? v / l : vec2(1, 0), n = vec2(-dd.y, dd.x); float q3 = r1 * r2 * fract(r3 * 57.0 + r0 * 31.0), w = max(tam * (0.6 + 2.2 * q3) * k1, px * 0.75); vec2 e = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0; q = e;
  vec2 P = B + v * 0.5 + dd * e.x * (l * 0.5 + w) + n * e.y * w; gl_Position = vec4(P.x / asp * 2.0 - 1.0, P.y * 2.0 - 1.0, 0, 1);
  float ch = 0.75 + 0.25 * sin(r2 * 90.0 + ed * (9.0 + 14.0 * r1)) * (1.0 + agu), b = (0.35 + 1.6 * q3 * 3.0 + 0.4 * r1) * pow(1.0 - u, 1.1) * ch * (1.0 + 2.6 * exp(-ed * 5.0)) * bri * mix(0.75, 1.25, smoothstep(0.8, 1.25, k1));
  col = mix(mix(c2, c1, smoothstep(0.02, 0.25, b)), c0, smoothstep(1.1, 3.6, b) * 0.8) * b * min(1.0, tam * (0.6 + 2.2 * q3) * k1 / w); }`;
const FS_ESF = H + SUA + `uniform sampler2D V, L; uniform vec2 res; uniform vec4 fit, G[4]; uniform vec4 K[4]; uniform float mirror, cam, halo, asp, t, foco; uniform vec3 c0, c1, c2; out vec4 o;
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ vec2 u = gl_FragCoord.xy / res, p = vec2(u.x * asp, u.y); vec3 c = vec3(0); vec2 q = (u - fit.xy) / fit.zw; q.y = 1.0 - q.y; if (mirror > 0.5) q.x = 1.0 - q.x; if (cam > 0.001) { vec3 v = texture(V, clamp(q, 0.0, 1.0)).rgb; c = v * v * cam; }
  vec3 ha = halos(L, u); float hl = max(ha.r, max(ha.g, ha.b)); c += textureLod(L, u, 0.0).rgb + halo * mix(ha, mix(c2, c1, smoothstep(0.02, 0.7, hl)) * hl * 1.25, 0.8);
  // la luz de cada mano: G = centro y velocidad; K = radio, intensidad, carga, —
  for (int i = 0; i < 4; i++) { if (K[i].y < 0.002) continue; vec2 d = p - G[i].xy, v = G[i].zw; float sp = length(v); vec2 e = sp > 1e-4 ? v / sp : vec2(1, 0); float st = 1.0 + min(sp * 1.1, 1.5); d = vec2(dot(d, e) / st, dot(d, vec2(-e.y, e.x)) * (1.0 + min(sp * 0.25, 0.4))) / K[i].x; float r = dot(d, d), g = K[i].z;
    vec3 l = c2 * exp(-r * 0.62) * 0.5 + c1 * exp(-r * 2.1) * (1.15 + g) + mix(c1, c0, 0.75) * exp(-r * (8.0 + 9.0 * g)) * (2.2 + 3.0 * g); c += l * K[i].y * foco; }
  float mx = max(c.r, max(c.g, c.b)); vec3 y = c / (1.0 + mx * 0.55); y += vec3(1) * smoothstep(1.2, 5.0, mx) * 0.35; o = vec4(sqrt(max(y, 0.0)) + (h2(gl_FragCoord.xy + fract(t) * 61.0) - 0.5) * 2.0 / 255.0, 1); }`;

function prog(gl, vs, fs, out) { if (!out) return compile(gl, vs, fs); const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.transformFeedbackVaryings(p, out, gl.INTERLEAVED_ATTRIBS); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link: ' + gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; }
const hsv = (c, h) => { if (!h) return c; const a = h * Math.PI / 180, s = Math.sin(a), k = Math.cos(a), m = (c[0] + c[1] + c[2]) / 3 * (1 - k), r = s / 1.7320508; return [c[0] * k + m + (c[2] - c[1]) * r, c[1] * k + m + (c[0] - c[2]) * r, c[2] * k + m + (c[1] - c[0]) * r].map(v => Math.max(0, v)); };

class Base { constructor(gl, R) { this.gl = gl; this.R = R; this.mo = new Mosh(gl, R); this.pu = new Pulso(); this.va = gl.createVertexArray(); }
  luz(W, H) { const o = this.lz; if (o && o.w === W && o.h === H) return o; if (o) this.mo.libre(o); gl_ext(this.gl); return this.lz = this.mo.tex(W, H, this.gl.RGBA16F, true, Math.floor(Math.log2(Math.max(W, H))) + 1); }
  col(P, k) { const L = PAL[Math.round(P[k] || 0) % PAL.length]; return { c0: L[0], c1: L[1], c2: L[2] }; }
  // el tamaño de un píxel en alturas de imagen, y ajuste de la cámara a la pantalla
  cam(P, W, H) { const R = this.R; return { V: { t: R.video }, fit: R.coverFit(W, H), mirror: P.mirror ? 1 : 0 }; }
  fin(P, p, o, out, W, H) { const gl = this.gl; gl.disable(gl.BLEND); gl.bindVertexArray(this.va); this.mo.pasa(p, null, o); gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null); gl.viewport(0, 0, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); } }
const gl_ext = gl => { gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear'); };
const quita = gl => { gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.colorMask(true, true, true, true); };

// contorno de la silueta: hasta 4096 puntos con su normal hacia fuera (en coordenadas de pantalla: x en 0..asp, y hacia arriba)
export function contorno(M, w, h, out, map) { let n = 0; const P = [], max = out.length >> 2; for (let y = 2; y < h - 2; y++) { const r = y * w; for (let x = 2; x < w - 2; x++) { const a = M[r + x]; if (a < 128) continue; if (M[r + x - 1] >= 128 && M[r + x + 1] >= 128 && M[r + x - w] >= 128 && M[r + x + w] >= 128) continue;
    let gx = 0, gy = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const v = M[r + j * w + x + i]; gx += v * i; gy += v * j; } const l = Math.hypot(gx, gy); if (l < 60) continue; P.push(x + 0.5, y + 0.5, -gx / l, -gy / l); } }
  const N = P.length >> 2, st = Math.max(1, N / max); for (let k = 0; k < N && n < max; k += st) { const i = (k | 0) * 4, q = map(P[i] / w, P[i + 1] / h, P[i + 2], P[i + 3]); out.set(q, n++ * 4); } return n; }

export class Aura extends Base {
  constructor(gl, R) { super(gl, R); this.ps = prog(gl, VS_SIM, FS_NADA, ['o0', 'o1']); this.pt = compile(gl, VS_TR, FS_TR); this.pm = compile(gl, FULLSCREEN_VS, FS_MASK); this.pa = compile(gl, FULLSCREEN_VS, FS_AURA); this.tf = gl.createTransformFeedback(); this.n = 0; this.fr = 1; this.cont = new Float32Array(4096 * 4); this.nC = 0; this.mN = -1; this.flash = 0; this.onda = 0; this.lt = null; this.ult = 0; this.vis = 0; }
  arma(n) { const gl = this.gl; if (n === this.n) return; for (const b of this.b || []) { gl.deleteBuffer(b.b); gl.deleteVertexArray(b.s); gl.deleteVertexArray(b.d); } this.n = n; const d = new Float32Array(n * 8); for (let i = 0; i < n; i++) { d[i * 8] = -9; d[i * 8 + 4] = 1; d[i * 8 + 6] = Math.random(); d[i * 8 + 7] = 0.5; }
    this.b = [0, 1].map(() => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_COPY); const mk = div => { const v = gl.createVertexArray(); gl.bindVertexArray(v); for (const l of [0, 1]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, l * 16); gl.vertexAttribDivisor(l, div); } gl.bindVertexArray(null); return v; }; return { b, s: mk(0), d: mk(1) }; }); gl.bindBuffer(gl.ARRAY_BUFFER, null); }
  // sin nadie delante: una figura de pie que se mece, para que el preset se vea (y para la miniatura)
  figura(t) { const w = 160, h = 160, M = this.fig ||= new Uint8Array(w * h), e = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1, cap = (x, y, ax, ay, bx, by, r) => { const px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay, k = lim((px * dx + py * dy) / (dx * dx + dy * dy)); return Math.hypot(px - dx * k, py - dy * k) < r; }; const s = Math.sin(t * 0.7) * 4, b = Math.sin(t * 0.9) * 14, c = Math.sin(t * 0.55 + 1) * 12;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) M[y * w + x] = e(x, y, 80 + s, 42, 10, 13) || cap(x, y, 80 + s * .9, 58, 80 + s * .5, 112, 17) || cap(x, y, 66 + s, 66, 47 + s, 88 + b * .4, 6.5) || cap(x, y, 47 + s, 88 + b * .4, 40 + s, 70 + b, 5.5) || cap(x, y, 94 + s, 66, 113 + s, 90 - c * .3, 6.5) || cap(x, y, 113 + s, 90 - c * .3, 120 + s, 112 - c, 5.5) || cap(x, y, 74 + s * .5, 112, 70, 170, 9) || cap(x, y, 88 + s * .5, 112, 92, 170, 9) ? 255 : 0; return { M, w, h }; }
  draw(P, W, H, t, out) { const gl = this.gl, R = this.R, mo = this.mo, M = P.motion, dt = this.lt == null ? 1 / 60 : lim(t - this.lt, 0.001, 0.05); this.lt = t; const asp = W / H, now = performance.now(); gl_ext(gl); quita(gl); this.arma(Math.round((P.auN ?? 60) * 1000) || 1000);
    // música: el golpe suelta la onda y enciende el contorno; sin música, una onda cada tanto
    this.pu.paso(t, P.lv || [0, 0, 0, 0], 1, 1); const cada = P.auCada ?? 2.4, lv = P.lv || [0, 0, 0, 0]; let golpe = this.pu.r <= dt * 1.01; if (golpe && t - this.ult < 0.32) golpe = false; if (P.mdGolpe) golpe = true; if (!golpe && cada > 0.05 && t - this.ult > Math.max(cada, 0.5) && this.pu.r > cada) golpe = true;
    if (golpe) { this.ult = t; this.onda = 0.085; this.flash = P.auOnda ?? 1; } this.flash *= Math.exp(-dt * 5.2); const on = this.onda > 0 ? lim((P.auOnda ?? 1) * 0.16) * dt / 0.035 : 0; this.onda -= dt;
    // silueta: la del detector o la figura de muestra
    const real = !!(M && M.has && M.mask && M.cuerpos.length); this.vis += ((real || !(M && M.has) ? 1 : 0) - this.vis) * Math.min(1, dt * 4); let S = null; if (real) { if (M.maskN !== this.mN) { this.mN = M.maskN; S = { M: M.mask, w: M.mw, h: M.mh }; } } else if (!(M && M.has)) { if (!this.tf0 || now - this.tf0 > 40) { this.tf0 = now; S = this.figura(t); } } else if (this.nC) { this.nC = 0; }
    const fit = real || (M && M.has) ? R.coverFit(W, H) : (() => { const f = 1 / asp; return [(1 - f) / 2, 0, f, 1]; })(), mir = real && P.mirror; this.fit = fit;
    if (S) { this.nC = contorno(S.M, S.w, S.h, this.cont, (x, y, nx, ny) => { let u = fit[0] + (mir ? 1 - x : x) * fit[2], v = fit[1] + (1 - y) * fit[3], ax = (mir ? -nx : nx) * fit[2] * asp / S.w, ay = -ny * fit[3] / S.h; const l = Math.hypot(ax, ay) || 1; return [u * asp, v, ax / l, ay / l]; });
      if (!this.tc) this.tc = mo.tex(1024, 4, gl.RGBA32F, false); gl.bindTexture(gl.TEXTURE_2D, this.tc.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, 4, gl.RGBA, gl.FLOAT, this.cont);
      if (!this.tm || this.tm.w !== S.w || this.tm.h !== S.h) { if (this.tm) gl.deleteTexture(this.tm.t); const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, S.w, S.h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); this.tm = { t: x, w: S.w, h: S.h }; }
      gl.bindTexture(gl.TEXTURE_2D, this.tm.t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, S.w, S.h, gl.RED, gl.UNSIGNED_BYTE, S.M); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); this.ms = true; }
    gl.disable(gl.BLEND); gl.bindVertexArray(this.va);
    const mw = Math.round(Math.min(W, 960 * asp)), mh = Math.round(mw / asp); if (!this.mk || this.mk.w !== mw || this.mk.h !== mh) { if (this.mk) mo.libre(this.mk); this.mk = mo.tex(mw, mh, gl.RGBA16F, true, 7); this.ms = true; } if (this.ms && this.tm) { this.ms = false; mo.pasa(this.pm, this.mk, { M: this.tm, res: [mw, mh], tx: [1.2 / this.tm.w, 1.2 / this.tm.h], fit, mirror: mir ? 1 : 0 }); mo.mips(this.mk); }
    // flujo óptico de la cámara (el gesto), a 160 en el lado largo
    const fw = asp >= 1 ? 160 : Math.max(48, Math.round(160 * asp / 8) * 8), fh = asp >= 1 ? Math.max(48, Math.round(160 / asp / 8) * 8) : 160; if (mo.fw !== fw || mo.fh !== fh) { if (mo.C) { mo.libre(mo.C.lum, mo.C.py, mo.C.flow); mo.C = null; } mo.fw = fw; mo.fh = fh; } const C = mo.flujo('C');
    if (M && M.has && R.vidN !== this.vn && !R.vidFijo) { this.vn = R.vidN; mo.flujoCam(C, P, W, H); this.ff = now; } const viva = this.ff && now - this.ff < 200;
    if (!this.cero) this.cero = mo.tex(1, 1, gl.RGBA16F, false);
    // simular
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);   // el destino del flujo óptico no puede seguir enlazado mientras se lee
    const s = this.ps, u = s.u, A = this.b[0], B = this.b[1]; gl.useProgram(s.p); const tex = (k, i, x) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u[k], i); }; tex('C', 0, (this.tc || this.cero).t); tex('F', 1, viva ? C.flow.t : this.cero.t);
    const f1 = o => { for (const k in o) gl.uniform1f(u[k], o[k]); }; f1({ nC: this.nC * (this.vis > 0.05 ? 1 : 0), dt, t, asp, onda: on, vel: (P.auVel ?? 1) * 0.86, mov: P.auMov ?? 1, goteo: (P.auGoteo ?? 0.35) * (1 + lv[1] * 1.6), remo: P.auRemo ?? 1, viento: P.auViento ?? 0, vida: P.auVida ?? 2.6, freno: 2.1, escala: P.auEsc ?? 1.9 }); gl.uniform1ui(u.fr, (this.fr++ * 7) >>> 0);
    gl.bindVertexArray(A.s); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, this.tf); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, B.b); gl.enable(gl.RASTERIZER_DISCARD); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, this.n); gl.endTransformFeedback(); gl.disable(gl.RASTERIZER_DISCARD); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); this.b.reverse();
    // pintar los trazos, sumados
    const L = this.luz(W, H), c = this.col(P, 'auColor'), q = this.pt.u; gl.bindFramebuffer(gl.FRAMEBUFFER, L.fb); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(this.pt.p);
    gl.uniform1f(q.asp, asp); gl.uniform1f(q.largo, 0.055 * (P.auLargo ?? 1)); gl.uniform1f(q.grosor, 0.00125 * (P.auTam ?? 1)); gl.uniform1f(q.px, 1 / H); gl.uniform1f(q.bri, 0.8 * lim(Math.sqrt(asp / 1.6), 0.5, 1) * (P.auBri ?? 1) * (1 + 0.35 * this.pu.e)); gl.uniform3fv(q.c0, c.c0); gl.uniform3fv(q.c1, c.c1); gl.uniform3fv(q.c2, c.c2);
    gl.bindVertexArray(this.b[0].d); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n); mo.mips(L);
    this.fin(P, this.pa, { ...this.cam(P, W, H), L, M: this.mk, res: [W, H], cam: M && M.has ? P.auCam ?? 0.35 : 0, ocl: P.auOcl ?? 1, linea: this.flash * (P.auLinea ?? 1) * this.vis, resp: 0.05 * (P.auLinea ?? 1) * (1 + lv[0]) * this.vis, halo: P.auHalo ?? 0.6, hay: this.vis, t, ...c }, out, W, H); }
}

export class Esfera extends Base {
  constructor(gl, R) { super(gl, R); this.pe = compile(gl, VS_ES, FS_TR); this.pf = compile(gl, FULLSCREEN_VS, FS_ESF); this.B = []; this.L = []; this.lt = null; this.auto = 0; }
  estalla(x, y, vx, vy, f, t) { this.B.push({ x, y, vx, vy, f, t0: t, seed: Math.random() * 40 + 1 }); if (this.B.length > 7) this.B.shift(); }
  draw(P, W, H, t, out) { const gl = this.gl, R = this.R, M = P.motion, dt = this.lt == null ? 1 / 60 : lim(t - this.lt, 0.001, 0.05); this.lt = t; const asp = W / H, lv = P.lv || [0, 0, 0, 0]; gl_ext(gl); quita(gl); this.pu.paso(t, lv, 1, 1); const golpe = this.pu.r <= dt * 1.01 || P.mdGolpe, fit = R.coverFit(W, H), vis = M && M.has ? M.manos : [];
    // luces: una por mano a la vista (hasta 4); sin cámara o sin manos, una que pasea sola
    for (const l of this.L) l.on = false;
    for (const h of vis.slice(0, 4)) { let l = this.L.find(q => q.id === h.id); const X = P.mirror ? 1 - h.s.x : h.s.x, x = (fit[0] + X * fit[2]) * asp, y = fit[1] + (1 - h.s.y) * fit[3]; if (!l) { // una mano que se pierde un instante y vuelve recupera su luz
          l = this.L.find(q => !q.on && q.id !== 'sola' && !vis.some(v => v.id === q.id) && Math.hypot(q.x - x, q.y - y) < 0.3); if (l) l.id = h.id; else { l = { id: h.id, x, y, vx: 0, vy: 0, i: 0, c: 0, ab: h.s.ab, puno: false }; this.L.push(l); } } l.on = true; l.tx = x; l.ty = y; l.ab = h.s.ab; l.g = h.gs; }
    const hay = this.L.some(l => l.on), sola = !hay && (P.esSola ?? 1) > 0.5 && !(M && M.has && t - (this.visto ?? -9) < 2.5); if (hay) this.visto = t; let s = this.L.find(l => l.id === 'sola'); if (sola) { if (!s) { s = { id: 'sola', x: asp / 2, y: 0.5, vx: 0, vy: 0, i: 0, c: 0, ab: 1 }; this.L.push(s); } s.on = true; const a = t * 0.42; s.tx = asp * (0.5 + 0.28 * Math.sin(a) + 0.08 * Math.sin(a * 2.3)); s.ty = 0.52 + 0.2 * Math.sin(a * 1.37 + 1);
      this.auto += dt; const c = 3.6; s.ab = this.auto > c - 0.75 && this.auto < c ? 0 : 1; if (this.auto >= c) this.auto = 0; }
    this.L = this.L.filter(l => l.on || l.i > 0.01);
    for (const l of this.L) { l.i += ((l.on ? 1 : 0) - l.i) * Math.min(1, dt * (l.on ? 7 : 3)); if (l.on) { // muelle: sigue con un punto de retraso, y de ahí sale el estirado
        const k = 90, d = 15, ax = (l.tx - l.x) * k - l.vx * d, ay = (l.ty - l.y) * k - l.vy * d; l.vx += ax * dt; l.vy += ay * dt; l.x += l.vx * dt; l.y += l.vy * dt; }
      const cerr = l.ab < (l.puno ? 0.5 : 0.3), modo = Math.round(P.esCuando ?? 0); l.c += ((cerr ? 1 : 0) - l.c) * Math.min(1, dt * (cerr ? 3.2 : 9)); if (cerr && !l.puno) { l.puno = true; l.tp = t; if (modo === 1) this.estalla(l.x, l.y, l.vx * 0.45, l.vy * 0.45, 1, t); }
      if (!cerr && l.puno) { l.puno = false; if (modo === 0 && t - l.tp > 0.09) this.estalla(l.x, l.y, l.vx * 0.45, l.vy * 0.45, 0.8 + 0.35 * lim((t - l.tp) / 0.8), t); }
      if (P.mdGolpe || (golpe && (P.esBombo ?? 0) > 0.5 && !l.puno)) this.estalla(l.x, l.y, l.vx * 0.45, l.vy * 0.45, 0.9, t); }
    const vida = P.esVida ?? 2.6; this.B = this.B.filter(b => t - b.t0 < vida * 1.2 && t >= b.t0);
    const L = this.luz(W, H), c = this.col(P, 'esColor'), n = Math.round((P.esN ?? 9) * 1000), q = this.pe.u; gl.bindFramebuffer(gl.FRAMEBUFFER, L.fb); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE);
    if (this.B.length) { gl.useProgram(this.pe.p); gl.bindVertexArray(this.va); const f = (k, v) => gl.uniform1f(q[k], v); f('asp', asp); f('vida', vida); f('rad', 0.3 * (P.esRad ?? 1)); f('defo', P.esDefo ?? 1); f('tam', 0.0017 * (P.esTam ?? 1)); f('largo', P.esLargo ?? 1); f('px', 1 / H); f('bri', 0.95 * (P.esBri ?? 1) * (1 + 0.4 * this.pu.e)); f('agu', (lv[2] || 0) * 1.5); gl.uniform3fv(q.c0, c.c0); gl.uniform3fv(q.c1, c.c1); gl.uniform3fv(q.c2, c.c2);
      for (const b of this.B) { const e = (t - b.t0) * (P.esVel ?? 1), l = this.L.reduce((a, z) => !a || Math.hypot(z.x - b.x, z.y - b.y) < Math.hypot(a.x - b.x, a.y - b.y) ? z : a, null); f('ed', e); f('fuerza', b.f); f('seed', b.seed); f('car', l ? l.c * 0.9 : 0); gl.uniform2f(q.mano, l ? l.x : 0, l ? l.y : 0); gl.uniform2f(q.org, b.x, b.y); gl.uniform2f(q.dv, b.vx, b.vy); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); } }
    this.mo.mips(L);
    const G = new Float32Array(16), K = new Float32Array(16); this.L.slice(0, 4).forEach((l, i) => { G.set([l.x, l.y, l.vx, l.vy], i * 4); K.set([0.17 * (P.esFoco ?? 1) * (1 - 0.38 * l.c) * (1 + 0.1 * this.pu.e), l.i * (0.75 + 0.35 * Math.exp(-this.pu.r * 4) + 0.25 * l.c), l.c, 0], i * 4); });
    gl.useProgram(this.pf.p); gl.uniform4fv(this.pf.u.G, G); gl.uniform4fv(this.pf.u.K, K);
    this.fin(P, this.pf, { ...this.cam(P, W, H), L, res: [W, H], cam: M && M.has ? P.esCam ?? 0.25 : 0, halo: P.esHalo ?? 0.6, asp, t, foco: P.esLuz ?? 1, ...c }, out, W, H); }
}
