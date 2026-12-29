// DOBLE · TU CARA DE VERDAD (mando dlFoto; lo pidió el usuario, 29-dic-2026, al ver tu piel en «Dentro»): un mapa vivo de tu piel, uno por persona, que leen todas las materias, la multitud y los actos.
// La cabeza se abre como un mapa (el de dentro.js: ángulo × altura, en centímetros) y cada punto toma el color que ve la cámara en el instante exacto de esa cabeza. Lo que se ve de frente se renueva en cada imagen;
// lo que se ve de lado o no se ve conserva lo último que se vio bien, así que al girar la cabeza se va completando. A la foto se le quita la luz del sitio: la pone el preset, y por eso la música la mueve.
import { ATL } from './dentro.js';
const S = 1024;
export const MAPA_GL = ATL.replace(/\bZ0\b/g, 'Zmapa');   // en los actos, Z0 ya es una sombra
// para leerlo: r = el punto en reposo. Devuelve el color (en luz de verdad) y cuánto se sabe de él. PI va ya multiplicado por su alfa
export const PIEL_GL = `uniform sampler2D PI; uniform float rostro;
vec4 piel_(vec3 r){ vec2 A = enA(r); vec4 z = texture(PI, uvA(A)); vec3 c = z.rgb / max(z.a, .004); return vec4(c * c, rostro * smoothstep(.08, .55, z.a) * step(abs(A.x), 19.) * step(abs(A.y - 4.), 19.)); }
`;
// VERT: el mismo vértice de doble.js, para que caiga en el mismo sitio de la imagen
export const pielVS = (comun, vert) => comun + vert + ATL + 'void main(){ pone(); gl_Position = vec4(uvA(enA(vR)) * 2. - 1., 1. - length(vec2(vR.x, vR.z - Z0)) * 8., 1.); }';
export const pielFS = comun => comun + `in vec3 vS, vN, vR, vC; in vec4 vE; in float vCu; uniform sampler2D V; uniform vec2 foc, vt, qc; uniform float mir, ladoM, nueva; out vec4 o; ${ATL}
void main(){ vec2 A = enA(vR); if (abs(uvA(A).x * ladoM - gl_FragCoord.x) > 3.) discard; float d = -vC.z; vec2 kf = foc / d, q = vec2(.5 + foc.x * vC.x / d, .5 - foc.y * vC.y / d); float lz = log2(kf.x * vt.x), bo = smoothstep(0., .05, min(min(q.x, 1. - q.x), min(q.y, 1. - q.y))), fa = dot(normalize(vN * vec3(mir, 1., 1.)), normalize(-vC)), w = bo * smoothstep(.24, .58, fa); w = max(w, nueva * bo * smoothstep(.02, .3, fa) * .5);
  // la luz del sitio: la media de unos siete centímetros alrededor, sin dejar que el fondo engañe en los bordes
  vec3 L = vec3(.3, .59, .11), c = textureLod(V, q, max(lz + log2(.00045), 0.)).rgb, m = textureLod(V, q, lz + log2(.07)).rgb, g = textureLod(V, qc, lz + log2(.10)).rgb; c *= c; float lg = max(dot(g * g, L), .004), lm = clamp(dot(m * m, L), lg * .45, lg * 1.9); vec3 a = c * .30 / mix(lm, lg, .30); a /= max(1., max(a.r, max(a.g, a.b)) / .92); o = vec4(sqrt(a) * w, w); }`;
export class Piel {
  constructor(gl, compila) { this.gl = gl; this.compila = compila; this.M = new Map(); }
  mapa(id) { let m = this.M.get(id); if (m) return m; const gl = this.gl; if (this.M.size > 1) this.suelta([...this.M].sort((a, b) => a[1].uso - b[1].uso)[0][0]); const t = gl.createTexture(), fb = gl.createFramebuffer(), d = gl.createRenderbuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 8, gl.RGBA8, S, S); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, S, S); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); m = { t, fb, d, ts: -1, uso: 0, n: 0 }; this.M.set(id, m); return m; }
  // dib(p, U): pone la cabeza en el programa y la dibuja. Solo cuando hay imagen nueva
  pinta(id, im, ts, U, dib) { const gl = this.gl, m = this.mapa(id); m.uso = performance.now(); if (m.ts === ts) return m; m.ts = ts; const p = this.p ||= this.compila(); gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, m.fb); gl.viewport(0, 0, S, S); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, im.t); gl.uniform1i(p.u.V, 0); U(p, 'vt', [im.w, im.h]); U(p, 'ladoM', S); U(p, 'nueva', m.n < 3 ? 1 : 0); dib(p); m.n++; gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.t); gl.generateMipmap(gl.TEXTURE_2D); return m; }
  de(id) { return this.M.get(id)?.n ? this.M.get(id).t : null; }
  suelta(id) { const m = this.M.get(id), gl = this.gl; if (!m) return; gl.deleteTexture(m.t); gl.deleteFramebuffer(m.fb); gl.deleteRenderbuffer(m.d); this.M.delete(id); }
  cierra() { for (const id of [...this.M.keys()]) this.suelta(id); }
}
