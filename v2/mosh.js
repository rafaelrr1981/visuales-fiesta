// VISUALES 2 · FLUJO LÍQUIDO y MOSH EN 3D: dos filtros de la familia datamosh para cualquier preset (no son presets).
// Van entre el efecto (outT) y el posprocesado: reciben la imagen ya dibujada, sea del motor que sea, y devuelven otra.
//  · Flujo líquido (lq*): la imagen anterior no se borra, la empuja el movimiento (el que baila es el pincel). La nueva no
//    entra con transparencia (los colores acabarían en barro) sino entera: por frentes que recorren la imagen y a pinceladas en el gesto. Se remuestrea con Catmull-Rom para que cientos de pasadas no la emborronen.
//  · Mosh en 3D (mh*): la imagen se parte en puntos con profundidad, el movimiento los arranca de su sitio (en
//    láminas, los vecinos juntos; solo unos pocos vuelan sueltos) y vuelven solos.
// El movimiento sale de un flujo óptico piramidal (Lucas-Kanade, 4 escalas, 2 vueltas por escala): coge los gestos rápidos que el de
// una sola escala (sim.js) pierde. Se mide en la cámara, en el propio efecto o en los dos.
// Todo en coordenadas de pantalla, con la fila 0 abajo. El reloj es el t que llega (lo mueve Dope!); la música entra por P.lv.
import { compile, FULLSCREEN_VS } from './depth.js';

const H0 = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
float lu(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
float h1(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
`;
// claridad del efecto (ya reducida por los mipmaps) y de la cámara (encuadrada como en pantalla); la raíz da peso a lo oscuro
const FS_LE = H0 + `uniform sampler2D S; uniform vec2 sz; uniform float lod; out vec4 o; void main(){ o = vec4(sqrt(max(lu(textureLod(S, gl_FragCoord.xy / sz, lod).rgb), 0.0)), 0, 0, 1); }`;
const FS_LC = H0 + `uniform sampler2D V; uniform vec2 sz; uniform vec4 fit; uniform float mirror; out vec4 o;
void main(){ vec2 e = 0.5 / sz, u = gl_FragCoord.xy / sz; float s = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 q = (u + vec2(i, j) * e * 0.66 - fit.xy) / fit.zw; q.y = 1.0 - q.y; if (mirror > 0.5) q.x = 1.0 - q.x; s += lu(texture(V, clamp(q, 0.0, 1.0)).rgb); }
  o = vec4(sqrt(s / 9.0), 0, 0, 1); }`;
const FS_LK = H0 + `uniform sampler2D C, A, F; uniform vec2 sz; uniform float lod, first; out vec4 o;
void main(){ vec2 p = gl_FragCoord.xy / sz, e = 1.0 / sz, f = first > 0.5 ? vec2(0) : texture(F, p).xy;
  for (int k = 0; k < 2; k++) { float a = 0.0, b = 0.0, c = 0.0, d = 0.0, g = 0.0;
    for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 q = p + vec2(i, j) * e; float w = exp(-float(i * i + j * j) * 0.22),
      ix = (textureLod(C, q + vec2(e.x, 0), lod).r - textureLod(C, q - vec2(e.x, 0), lod).r) * 0.5, iy = (textureLod(C, q + vec2(0, e.y), lod).r - textureLod(C, q - vec2(0, e.y), lod).r) * 0.5,
      it = textureLod(C, q, lod).r - textureLod(A, q - f, lod).r; a += w * ix * ix; b += w * ix * iy; c += w * iy * iy; d += w * ix * it; g += w * iy * it; }
    a += 0.0016; c += 0.0016; f -= clamp(vec2(c * d - b * g, a * g - b * d) / (a * c - b * b), -2.0, 2.0) * e; }
  o = vec4(clamp(f, -0.12, 0.12), 0, 1); }`;
// alisa sin cruzar bordes y quita el temblor de lo quieto
const FS_SM = H0 + `uniform sampler2D F, C; uniform vec2 sz; out vec4 o;
void main(){ vec2 p = gl_FragCoord.xy / sz, s = vec2(0); float w = 0.0, l = textureLod(C, p, 0.0).r;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 q = p + vec2(i, j) / sz * 1.5; float k = exp(-float(i * i + j * j) * 0.16 - abs(textureLod(C, q, 0.0).r - l) * 5.0); s += texture(F, q).xy * k; w += k; }
  s /= w; o = vec4(s * smoothstep(0.12, 0.45, length(s * sz)), 0, 1); }`;
// luz media de la imagen, con inercia: dice si es una imagen llena (cámara) o luz sobre negro (líneas, partículas)
const FS_MED = H0 + `uniform sampler2D S, M; uniform float k; out vec4 o; void main(){ float l = lu(textureLod(S, vec2(0.5), 14.0).rgb); o = vec4(mix(texelFetch(M, ivec2(0), 0).r, l, k), 0, 0, 1); }`;
const MOV = `uniform sampler2D FE, FC, M; uniform float ke, kc;
vec2 mov(vec2 u){ vec2 f = texture(FE, u).xy * ke + texture(FC, u).xy * kc; float l = length(f); return l > 0.07 ? f * 0.07 / l : f; }
float escasa(){ return 1.0 - smoothstep(0.09, 0.28, texelFetch(M, ivec2(0), 0).r); }
`;
const FS_LIQ = H0 + MOV + `uniform sampler2D S, A; uniform vec2 res; uniform float gain, a0, aEsc, aMov, kick, sw, t, key, f60, fr, anc, sem; out vec4 o;
vec3 cr(vec2 u){ vec2 x = u * res, c = floor(x - 0.5) + 0.5, f = x - c, f2 = f * f, f3 = f2 * f, w0 = -0.5 * f + f2 - 0.5 * f3, w1 = 1.0 - 2.5 * f2 + 1.5 * f3, w2 = 0.5 * f + 2.0 * f2 - 1.5 * f3, w3 = -0.5 * f2 + 0.5 * f3, w = w1 + w2, d = w2 / w;
  vec3 m = texture(A, (c + d) / res).rgb, r = (texture(A, vec2(c.x + d.x, c.y - 1.0) / res).rgb * w0.y + texture(A, vec2(c.x + d.x, c.y + 2.0) / res).rgb * w3.y) * w.x + (texture(A, vec2(c.x - 1.0, c.y + d.y) / res).rgb * w0.x + texture(A, vec2(c.x + 2.0, c.y + d.y) / res).rgb * w3.x) * w.y + m * w.x * w.y;
  float k = w.x * w.y + w.x * (w0.y + w3.y) + w.y * (w0.x + w3.x); vec2 e = 1.0 / res; vec3 p = texture(A, u + e).rgb, q = texture(A, u - e).rgb; return clamp(r / k, min(m, min(p, q)) - 0.03, max(m, max(p, q)) + 0.03); }
void main(){ vec2 u = gl_FragCoord.xy / res; vec3 n = textureLod(S, u, 0.0).rgb; if (key > 0.5) { o = vec4(n, 1); return; }
  float mn = min(res.x, res.y), esc = escasa(); vec2 f = mov(u); float g = length(f * res) * 720.0 / mn;
  vec2 q = u * res / mn * 4.5 + t * 0.13; float e = 0.06; vec2 cu = vec2(vn(q + vec2(0, e)) - vn(q - vec2(0, e)), vn(q - vec2(e, 0)) - vn(q + vec2(e, 0))) / (2.0 * e);
  vec2 v = f * gain + cu * (0.2 + smoothstep(0.0, 6.0, g) + kick * 2.6) * sw * f60 * mn / 720.0 / res;
  vec3 p = max(cr(clamp(u - v, 0.001, 0.999)), 0.0);
  // luz sobre negro: lo nuevo, si es más luminoso, gana entero; lo arrastrado se apaga antes para que el negro siga siendo negro
  float ln = max(n.r, max(n.g, n.b)), lp = max(p.r, max(p.g, p.b)), gm = smoothstep(1.2, 7.0, g);
  // frente de renovación: cada sitio se renueva entero una vez por vuelta, cuando le toca a su nivel del ruido
  float fi = fract(vn(u * res / mn * 4.0 + 3.7) * 1.6 + vn(u * res / mn * 11.0) * 0.4 + fr), a = (1.0 - smoothstep(anc * 0.5, anc, fi)) * a0;
  // pinceladas: discos sueltos de imagen nueva donde hay gesto; el arrastre los estira en trazos
  vec2 cp = u * res / (mn / 84.0), ci = floor(cp); float r1 = h2(ci + sem), r2 = h2(ci + sem + 17.3), r3 = h2(ci + sem + 41.9); a = max(a, step(r1, aMov * gm) * (1.0 - smoothstep(0.3, 0.5, length(cp - ci - 0.5 - (vec2(r2, r3) - 0.5) * 0.4)))); a = max(a, aMov * gm * 0.12);
  a = max(a, esc * aEsc);
  a = max(a, esc * smoothstep(-0.02, 0.08, ln - lp * 0.97) * step(0.02, ln));
  a = max(a, smoothstep(0.16, 0.42, ln - sqrt(max(lu(textureLod(S, u, 4.0).rgb), 0.0)) * 0.75) * 0.85);   // las luces pequeñas no se pierden nunca
  o = vec4(mix(p, n, clamp(a, 0.0, 1.0)), 1); }`;
// relieve de pintura: la propia claridad hace de altura y una luz rasante la modela
const FS_PIN = H0 + MOV + `uniform sampler2D S; uniform vec2 res; uniform float rel; out vec4 o;
void main(){ vec2 p = gl_FragCoord.xy / res, e = max(1.0, min(res.x, res.y) / 450.0) / res; vec3 c = texture(S, p).rgb; float r = rel * (1.0 - 0.75 * escasa());
  if (r > 0.003) { float x = lu(texture(S, p + vec2(e.x, 0)).rgb) - lu(texture(S, p - vec2(e.x, 0)).rgb), y = lu(texture(S, p + vec2(0, e.y)).rgb) - lu(texture(S, p - vec2(0, e.y)).rgb);
    vec3 n = normalize(vec3(-x * 3.4 * r, -y * 3.4 * r, 1)); float d = dot(n, normalize(vec3(-0.5, 0.6, 0.8))) / 0.7155, s = pow(max(0.0, dot(n, normalize(vec3(-0.28, 0.34, 1.0)))), 60.0);
    c = c * mix(1.0, d, 0.8) + (s - 0.35) * 0.12 * r * smoothstep(0.01, 0.12, abs(x) + abs(y)); }
  o = vec4(clamp(c, 0.0, 1.0), 1); }`;
const FS_COP = H0 + `uniform sampler2D S; uniform vec2 res; uniform float k; out vec4 o; void main(){ o = vec4(textureLod(S, gl_FragCoord.xy / res, 0.0).rgb * k, 1); }`;
// desplazamiento de cada punto (x, y, z en alturas de media pantalla): lo arranca el movimiento, lo lanza el golpe y vuelve solo
const FS_DES = H0 + MOV + `uniform sampler2D A, S; uniform vec2 sz; uniform float asp, brk, kick, vuelve, f60, t; out vec4 o;
void main(){ vec2 u = gl_FragCoord.xy / sz, f = mov(u); vec3 d = texture(A, clamp(u - f * 0.6, 0.0, 1.0)).xyz; vec2 id = floor(gl_FragCoord.xy); float r = h2(id + 0.5), g = length(f * vec2(asp, 1.0)) * 720.0, l = lu(textureLod(S, u, 4.0).rgb) + escasa() * 0.4;
  // láminas: los vecinos van juntos (ruido suave); suelto = los pocos que vuelan por su cuenta
  vec2 q = u * vec2(asp, 1.0); float suelto = smoothstep(0.93, 1.0, r), lam = smoothstep(0.35, 0.8, vn(q * 5.0 + t * 0.21)), an = 6.2832 * (vn(q * 2.3 - t * 0.17) * 1.5 + suelto * h1(r * 91.7 + floor(t * 0.5)));
  vec3 v = vec3(f * 2.0 * vec2(asp, 1.0), smoothstep(1.5, 9.0, g) * 0.012 * f60) * (0.12 + 0.75 * lam + 1.6 * suelto) * brk;
  v += vec3(cos(an) * 0.6, sin(an) * 0.6, 1.0) * kick * f60 * 0.022 * (0.08 + 0.9 * lam * lam + 1.5 * suelto) * smoothstep(0.05, 0.6, l);
  o = vec4(clamp(d * vuelve + v, -2.0, 2.0), 1); }`;
const VS_PTS = H0 + `uniform sampler2D S, D, G, M; uniform ivec2 gr; uniform vec2 res; uniform vec4 fit; uniform float hasG, lod, rel, ya, pi, psz, amt; flat out vec3 vc; flat out float big;
void main(){ ivec2 g = ivec2(gl_VertexID % gr.x, gl_VertexID / gr.x); float asp = res.x / res.y, jx = h2(vec2(g) + 0.37), jy = h2(vec2(g) + 7.91); vec2 u = (vec2(g) + 0.5 + (vec2(jx, jy) - 0.5) * 0.4 * amt) / vec2(gr);
  vec3 c = textureLod(S, u, lod).rgb; float esc = 1.0 - smoothstep(0.09, 0.28, texelFetch(M, ivec2(0), 0).r); vc = c; big = 0.0;
  if (max(c.r, max(c.g, c.b)) < 0.012) { gl_Position = vec4(3, 3, 3, 1); gl_PointSize = 1.0; return; }
  float z = sqrt(lu(textureLod(S, u, lod + 2.5).rgb)); if (hasG > 0.5) { vec2 q = (u - fit.xy) / fit.zw; q.y = 1.0 - q.y; z = texture(G, clamp(q, 0.0, 1.0)).r * 0.88 + z * 0.12; }
  vec3 d = texelFetch(D, g, 0).xyz * amt, p = vec3((u - 0.5) * 2.0 * vec2(asp, 1.0), (z - 0.45) * rel) + d;
  float ca = cos(ya), sa = sin(ya), cb = cos(pi), sb = sin(pi); p = vec3(ca * p.x + sa * p.z, p.y, -sa * p.x + ca * p.z); p = vec3(p.x, cb * p.y - sb * p.z, sb * p.y + cb * p.z);
  float w = max(3.1 - p.z, 0.2); gl_Position = vec4(p.x * 3.1 / asp, p.y * 3.1, ((w - 0.2) / 6.0 * 2.0 - 1.0) * w, w); gl_PointSize = clamp(psz * 3.1 / w, 1.0, 40.0); big = gl_PointSize;
  // volumen: lo de delante, más claro; los puntos en vuelo se encienden un poco
  vc = c * mix(1.0, mix(0.5 + 0.75 * smoothstep(0.08, 0.75, z), 0.85 + 0.35 * z, esc), amt) * (1.0 + min(length(d), 0.8) * 0.5); }`;
const FS_PTS = H0 + `flat in vec3 vc; flat in float big; out vec4 o; void main(){ if (big > 3.0) { vec2 d = gl_PointCoord - 0.5; if (dot(d, d) > 0.25) discard; } o = vec4(vc, 1); }`;

const CERCA = 0.004;   // por debajo, el filtro está apagado
export const moshOn = P => (P.lq || 0) > CERCA || (P.mh || 0) > CERCA;
// vistas en las que la cámara se ve plana y en su sitio: ahí el relieve puede salir de su mapa de profundidad
const PLANAS = new Set(['camera', 'depth', 'sculpt', 'kinect', 'dash', 'liquid', 'dots', 'code', 'fluid', 'particles', 'ar-scan', 'ar-rain']);
const LV = [3, 2, 1, 0], lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export class Mosh {
  constructor(gl, R) { this.gl = gl; this.R = R; this.p = {}; this.va = gl.createVertexArray(); this.t = null; this.e = 0; this.k = 0; this.b = 0; this.off = 0; this.dtc = 1 / 30; }
  prog(n, fs, vs = FULLSCREEN_VS) { return this.p[n] ||= compile(this.gl, vs, fs); }
  tex(w, h, f, lin = true, mips = 1) { const gl = this.gl, t = gl.createTexture(), L = lin ? gl.LINEAR : gl.NEAREST; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mips, f, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips > 1 ? gl.LINEAR_MIPMAP_LINEAR : L); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, L); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, fb, w, h }; }
  libre(...L) { for (const x of L.flat()) if (x) { this.gl.deleteTexture(x.t); this.gl.deleteFramebuffer(x.fb); if (x.rb) this.gl.deleteRenderbuffer(x.rb); } }
  mips(t) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.generateMipmap(gl.TEXTURE_2D); }
  // dibuja un programa en un destino: los uniformes van por nombre (textura, número o vector)
  pasa(P, dst, o) { const gl = this.gl, u = P.u; gl.useProgram(P.p); let n = 0;
    for (const k in o) { const l = u[k], v = o[k]; if (!l) continue; if (v && v.t) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, v.t); gl.uniform1i(l, n++); } else if (typeof v === 'number') gl.uniform1f(l, v); else if (v.length === 2) gl.uniform2fv(l, v); else if (v.length === 3) gl.uniform3fv(l, v); else gl.uniform4fv(l, v); }
    if (dst) { gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, dst.w, dst.h); gl.drawArrays(gl.TRIANGLES, 0, 3); } }
  // sin usar: a los 4 s se devuelve la memoria
  apaga(t) { if (this.t == null) return; if (!this.off) this.off = performance.now(); else if (performance.now() - this.off > 4000) this.suelta(); }
  suelta() { this.libre(this.liq, this.sal, this.vol, this.des, this.med, ...[this.E, this.C].filter(Boolean).map(f => [...f.lum, ...f.py, f.flow])); this.liq = this.sal = this.vol = this.des = this.med = this.E = this.C = null; this.t = null; this.off = 0; }
  flujo(k) { if (this[k]) return this[k]; const gl = this.gl, f = gl.RGBA16F; return this[k] = { lum: [this.tex(this.fw, this.fh, f, true, 4), this.tex(this.fw, this.fh, f, true, 4)], py: LV.map(l => this.tex(Math.max(1, this.fw >> l), Math.max(1, this.fh >> l), f)), flow: this.tex(this.fw, this.fh, f), n: 0 }; }
  // solo el movimiento de la cámara (lo usa la familia Motion Detect)
  flujoCam(C, P, W, H) { const R = this.R; this.mide(C, this.prog('lc', FS_LC), { V: { t: R._vidOwner === 'cam' ? R.vidRaw || R.video : R.video }, fit: R.coverFit(W, H), mirror: P.mirror ? 1 : 0 }); }
  mide(F, prog, o) { const sz = [this.fw, this.fh]; F.lum.reverse(); this.pasa(prog, F.lum[0], { ...o, sz }); this.mips(F.lum[0]); if (!F.n++) { this.pasa(prog, F.lum[1], { ...o, sz }); this.mips(F.lum[1]); }
    const K = this.prog('lk', FS_LK); LV.forEach((l, i) => this.pasa(K, F.py[i], { C: F.lum[0], A: F.lum[1], F: F.py[i ? i - 1 : 1], sz: [F.py[i].w, F.py[i].h], lod: l, first: i ? 0 : 1 }));
    this.pasa(this.prog('sm', FS_SM), F.flow, { F: F.py[3], C: F.lum[0], sz }); }
  // prep: música, flujo y mediana una vez por fotograma; stage: cada filtro sobre la imagen que le llegue, en el orden que pida la capa
  prep(P, W, H, t, src, solo) {
    const gl = this.gl, R = this.R, lq = lim(P.lq || 0), mh = lim(P.mh || 0), lv = P.lv || [0, 0, 0, 0], now = performance.now(), vuelve = this.off > 0; this.off = 0;
    const dt = this.t == null ? 1 / 60 : lim(t - this.t, 0.002, 0.1), real = this.now ? lim((now - this.now) / 1000, 0.002, 0.1) : dt, f60 = dt * 60; this.t = t; this.now = now;
    // música: entra deprisa y cae despacio
    { const g = lv[0] || 0, k = lv[3] || 0; this.e += (g - this.e) * Math.min(1, dt * (g > this.e ? 18 : 2.6)); this.k += (k - this.k) * Math.min(1, dt * (k > this.k ? 30 : 5)); }
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.colorMask(true, true, true, true); gl.bindVertexArray(this.va);
    // tamaño del análisis de movimiento: 192 en el lado largo
    const a = W / H, fw = a >= 1 ? 192 : Math.max(48, Math.round(192 * a / 8) * 8), fh = a >= 1 ? Math.max(48, Math.round(192 / a / 8) * 8) : 192;
    if (this.fw !== fw || this.fh !== fh) { for (const k of ['E', 'C']) if (this[k]) { this.libre(this[k].lum, this[k].py, this[k].flow); this[k] = null; } this.fw = fw; this.fh = fh; }
    this.mips(src);
    if (!this.med) this.med = [this.tex(1, 1, gl.RGBA16F, false), this.tex(1, 1, gl.RGBA16F, false)]; const nuevo = !this.liq && !this.vol || vuelve;
    this.med.reverse(); this.pasa(this.prog('med', FS_MED), this.med[0], { S: src, M: this.med[1], k: nuevo ? 1 : 1 - Math.exp(-dt * 1.6) }); const M = this.med[0];
    // quién empuja: en los efectos que no enseñan la cámara manda quien baila; en los demás, lo que se ve
    const E = this.flujo('E'), C = this.flujo('C'), cam = R._vidOwner === 'cam', vid = { t: cam ? R.vidRaw : R.video };
    this.mide(E, this.prog('le', FS_LE), { S: src, lod: Math.max(0, Math.log2(Math.max(W, H) / 192)) });
    if (!cam && R._vidOwner || R.vidN !== this.vn) { if (this.vt) this.dtc += (lim((now - this.vt) / 1000, 0.008, 0.2) - this.dtc) * 0.2; this.vt = now; this.vn = R.vidN; this.mide(C, this.prog('lc', FS_LC), { V: vid, fit: R.coverFit(W, H), mirror: P.mirror ? 1 : 0 }); }
    const viva = this.vt && !R.vidFijo && now - this.vt < 350 ? Math.min(1, real / this.dtc) : 0, q = Math.round(P.lqSrc || 0), ke = q === 1 ? (viva ? 0 : 1) : q === 2 || !viva ? 1 : solo ? 0.4 : 0.75, kc = q === 2 ? 0 : viva * (q === 1 || solo ? 1 : 0.35), mv = { FE: E.flow, FC: C.flow, M, ke, kc };
    this._s = { P, W, H, t, src, solo, lq, mh, dt, f60, a, M, mv, vuelve };
  }
  stage(k, inp) {
    const gl = this.gl, R = this.R, { P, W, H, t, src, solo, lq, mh, dt, f60, a, M, mv, vuelve } = this._s; let out = inp;
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.colorMask(true, true, true, true); gl.bindVertexArray(this.va);
    if (k === 'lq') {
    if (lq > CERCA) {
      // el estado va en coma flotante y al tamaño de la pantalla; si este cambia (calidad automática) se estira en vez de empezar de cero
      if (!this.liq || this.liq[0].w !== W || this.liq[0].h !== H) { const old = this.liq; this.liq = [this.tex(W, H, gl.RGBA16F), this.tex(W, H, gl.RGBA16F)]; this.pasa(this.prog('cop', FS_COP), this.liq[0], { S: old && !vuelve ? old[0] : inp, res: [W, H], k: 1 }); if (old) this.libre(old); }
      else if (vuelve) this.pasa(this.prog('cop', FS_COP), this.liq[0], { S: inp, res: [W, H], k: 1 });
      if (!this.sal || this.sal.w !== W || this.sal.h !== H) { this.libre(this.sal); this.sal = R.mipTarget(W, H); }
      const ag = lim(P.lqHold ?? 0.6), kk = this.k * (P.lqKick ?? 0.6), m = Math.pow(lq, 0.35), quieto = Math.exp(Math.log(2.5) + (Math.log(0.04) - Math.log(2.5)) * ag), ritmo = Math.exp(Math.log(45) * (1 - m) + Math.log(quieto) * m) * (1 - 0.8 * Math.min(1, kk));
      this.liq.reverse(); this.pasa(this.prog('liq', FS_LIQ), this.liq[0], { S: inp, A: this.liq[1], ...mv, res: [W, H], gain: lq * (P.lqForce ?? 1.2) * (1 + 0.35 * this.e + 0.9 * kk), a0: ritmo > 12 ? 1 - Math.exp(-dt * ritmo * 3) : 1 - Math.exp(-dt * 30), fr: this.fr = ((this.fr || 0) + dt * ritmo) % 1, anc: Math.max(0.1, Math.min(9, ritmo * 0.22)), sem: Math.floor(Math.random() * 997), aEsc: 1 - Math.exp(-dt * (1.1 + 2.4 * (1 - ag))), aMov: 1 - Math.exp(-dt * (0.5 + 5 * (1 - ag))), kick: kk, sw: (P.lqSwirl ?? 0.35) * 3 * lq, t, key: 0, f60 });
      this.pasa(this.prog('pin', FS_PIN), this.sal, { S: this.liq[0], ...mv, res: [W, H], rel: (P.lqPaint ?? 0.45) * 1.6 * Math.min(1, lq * 2) }); out = this.sal; }
    } else if (k === 'mh') {
    if (mh > CERCA) {
      const N = Math.min(50000 * Math.pow(8, lim(P.mhDens ?? 0.6)), W * H / 2.5), gx = Math.round(Math.sqrt(N * a)), gy = Math.round(gx / a), esp = W / gx;
      if (!this.des || this.des[0].w !== gx || this.des[0].h !== gy) { this.libre(this.des); this.des = [this.tex(gx, gy, gl.RGBA16F), this.tex(gx, gy, gl.RGBA16F)]; }
      if (!this.vol || this.vol.w !== W || this.vol.h !== H) { this.libre(this.vol); const v = this.vol = R.mipTarget(W, H); v.rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, v.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, v.fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, v.rb); }
      if (inp !== src) this.mips(inp); const kk = this.k * (P.mhKick ?? 0.5);
      this.des.reverse(); this.pasa(this.prog('des', FS_DES), this.des[0], { A: this.des[1], S: inp, ...mv, sz: [gx, gy], asp: a, brk: (P.mhBreak ?? 1) * (0.5 + 0.8 * mh) * (1 + 0.5 * this.e), kick: kk, vuelve: Math.exp(-dt * 4.3), f60, t });
      const ms = Math.round(P.mhSrc || 0), hasG = ms !== 1 && R.grid && !solo && (ms === 2 || PLANAS.has(P.view || 'cloud')) ? 1 : 0, K = this.prog('pts', FS_PTS, VS_PTS), am = Math.min(1, mh * 1.4), gi = (P.mhOrbit ?? 14) * Math.PI / 180 * am;
      const base = 1 - lim((mh - 0.02) / 0.28); gl.bindFramebuffer(gl.FRAMEBUFFER, this.vol.fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (base > 0.004) this.pasa(this.prog('cop', FS_COP), this.vol, { S: inp, res: [W, H], k: base });
      this.pasa(K, null, { S: inp, D: this.des[0], G: hasG ? R.grid : this.des[0], M, res: [W, H], fit: R.coverFit(W, H), hasG, lod: Math.max(0, Math.log2(esp) - 0.4), rel: (P.mhDepth ?? 1) * 1.15 * am * (1 + 0.12 * this.e), ya: gi * Math.sin(t * 0.26), pi: gi * 0.36 * Math.sin(t * 0.19 + 1.1), psz: esp * 1.62 * (P.mhSize ?? 1), amt: am }); gl.uniform2i(K.u.gr, gx, gy);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.vol.fb); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.drawArrays(gl.POINTS, 0, gx * gy); gl.disable(gl.DEPTH_TEST); out = this.vol; }
    }
    gl.bindVertexArray(R.vao); gl.activeTexture(gl.TEXTURE0); return out;
  }
  run(P, W, H, t, src, solo, ord) {
    this.prep(P, W, H, t, src, solo); let cur = src;
    for (const k of ord || ['lq', 'mh']) if (k === 'lq' || k === 'mh') cur = this.stage(k, cur);
    return cur;
  }
}
