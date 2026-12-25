// DMX · leer los colores: qué hay dentro de cada recuadro, LED a LED, en la imagen que se está viendo o en una fuente propia de las luces.
// Todo pasa en la gráfica y vuelve sin parar el dibujo (llega uno o dos fotogramas después).
import { compile, FULLSCREEN_VS } from './depth.js';
import { MAXF, MAXL, lin, hexLin, pant } from './dmx.js';

const FILA = 512, FS = `#version 300 es
precision highp float; uniform sampler2D T; uniform vec2 q[4]; uniform float n, alto, fila; uniform vec2 tam; out vec4 o;
void main() { float i = floor(gl_FragCoord.x); if (i >= n) { o = vec4(0.); return; }
  float a = n < 2. ? 10. : 6., b = 10.; vec3 s = vec3(0.);
  // largo de un LED y separación entre muestras a lo ancho, en píxeles: el tamaño de imagen que se lee nunca pasa de medio LED, para que uno no manche al de al lado
  float led = max(length((q[1] - q[0]) * tam), length((q[2] - q[3]) * tam)) / n, lt = max(length((q[3] - q[0]) * tam), length((q[2] - q[1]) * tam)) / b, lod = max(log2(max(max(led / a, min(lt, led * .5)), 1.)), 0.);
  for (float y = 0.; y < 10.; y++) { for (float x = 0.; x < 10.; x++) { if (x >= a) break;
    float u = (i + (x + .5) / a) / n, v = (y + .5) / b; vec2 p = mix(mix(q[0], q[1], u), mix(q[3], q[2], u), v);
    if (p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1.) continue; if (alto > .5) p.y = 1. - p.y; s += textureLod(T, p, lod).rgb; } }
  o = vec4(pow(s / (a * b), vec3(1. / 2.2)), 1.); }`;
// La imagen se pasa a luz de verdad ANTES de encogerla: si se promedia tal cual, una línea fina y brillante sobre negro pierde la mitad de su luz (medido en Trazos y Filamentos).
const FS_LIN = `#version 300 es
precision highp float; uniform sampler2D T; uniform int r; out vec4 o;
void main() { ivec2 q = ivec2(gl_FragCoord.xy) * r, m = textureSize(T, 0) - 1; vec3 s = vec3(0.); for (int y = 0; y < r; y++) for (int x = 0; x < r; x++) s += pow(texelFetch(T, min(q + ivec2(x, y), m), 0).rgb, vec3(2.2)); o = vec4(s / float(r * r), 1.); }`;

// ---------- fuentes propias de las luces: no se proyectan, solo las leen los recuadros ----------
const FW = 144, FH = 81;
class Fuego { constructor() { this.f = new Float32Array(FW * FH); this.g = new Float32Array(FW * FH); this.t = 0; this.a = 0; for (let i = 0; i < 160; i++) this.sube(0.5); }
  sube(e) { const f = this.f, g = this.g; this.t += 0.025; const t = this.t;
    for (let x = 0; x < FW; x++) { const c = Math.sin(x * 0.13 + t * 3.1) + Math.sin(x * 0.29 - t * 4.3) + Math.sin(x * 0.061 + t * 1.7), b = Math.max(0, 0.5 + 0.28 * c + (Math.random() - 0.5) * 0.7) * (0.72 + 0.6 * e); f[(FH - 1) * FW + x] = b; f[(FH - 2) * FW + x] = b; }
    for (let y = 0; y < FH - 1; y++) { const w = Math.sin(y * 0.11 + t * 5) * 0.55 + Math.sin(y * 0.047 - t * 2.3) * 0.6; for (let x = 0; x < FW; x++) { const X = x + w * (1 - y / FH), x0 = Math.floor(X), h = X - x0, i = (y + 1) * FW, j = Math.min(FH - 1, y + 2) * FW, a = (x0 - 1 + FW) % FW, b = (x0 + FW) % FW, c = (x0 + 1) % FW, d = (x0 + 2) % FW;
      const v = 0.2 * f[i + a] + (0.36 * (1 - h) + 0.2 * h) * f[i + b] + (0.36 * h + 0.2 * (1 - h)) * f[i + c] + 0.02 * f[i + d] + 0.22 * f[j + b]; g[y * FW + x] = Math.max(0, v - 0.0085 - 0.0165 * Math.random()); } }
    for (let x = 0; x < FW; x++) g[(FH - 1) * FW + x] = f[(FH - 1) * FW + x]; this.f = g; this.g = f; }
  pinta(D, dt, S) { this.a += Math.min(dt, 0.1); let n = 0; while (this.a > 0.0167 && n++ < 6) { this.a -= 0.0167; this.sube(S ? Math.min(1, 0.35 + S.low * 0.8 + (S.kick || 0) * 0.3) : 0.6); } const f = this.f;
    for (let i = 0; i < FW * FH; i++) { const v = f[i] < 0 ? 0 : f[i], j = i * 4; D[j] = Math.min(255, 330 * v ** 1.15); D[j + 1] = Math.min(255, 255 * Math.max(0, v - 0.24) ** 1.2 * 1.55); D[j + 2] = Math.min(255, 255 * Math.max(0, v - 0.74) * 2.1); D[j + 3] = 255; } } }
class Lineas { constructor() { this.x = 0; }
  pinta(D, dt, S, pal, bpm) { this.x += dt * (bpm || 120) / 120 * 0.55; const P = (pal && pal.length ? pal : ['#ff2e6a', '#ffb627', '#35d6ff', '#7f77dd']).slice(0, 8).map(h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16))), n = P.length;
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const u = (x + y * 0.45) / FW * 4 - this.x * 2, k = Math.floor(u), h = Math.abs(u - k - 0.5) * 2, v = Math.max(0, 1 - h * 2.4), w = v * v * (3 - 2 * v), c = P[((k % n) + n) % n], j = (y * FW + x) * 4; D[j] = c[0] * w; D[j + 1] = c[1] * w; D[j + 2] = c[2] * w; D[j + 3] = 255; } } }

export class Lector {
  constructor(gl) { this.gl = gl; this.pb = []; this.F = {}; this.vid = null; this.err = 0; }
  tex(w, h, mip, f) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, f || gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
  // textura t (w × h) → su copia en luz lineal, r veces más pequeña y con todos sus tamaños; Q guarda la copia
  lineal(Q, t, w, h, r) { const gl = this.gl, a = Math.max(1, Math.floor(w / r)), b = Math.max(1, Math.floor(h / r)); if (!Q.l || Q.lw !== a || Q.lh !== b) { if (Q.l) gl.deleteTexture(Q.l); Q.l = this.tex(a, b, true, this.f16); Q.lw = a; Q.lh = b; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fc); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, Q.l, 0); gl.viewport(0, 0, a, b); gl.useProgram(this.pl.p); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(this.pl.u.T, 0); gl.uniform1i(this.pl.u.r, r); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, Q.l); gl.generateMipmap(gl.TEXTURE_2D); return Q; }
  monta() { const gl = this.gl; this.f16 = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float') ? gl.RGBA16F : gl.SRGB8_ALPHA8; this.pl = compile(gl, FULLSCREEN_VS, FS_LIN); this.I = {}; this.p = compile(gl, FULLSCREEN_VS, FS); this.sal = this.tex(FILA, MAXF); this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.sal, 0); this.fc = gl.createFramebuffer();
    for (let i = 0; i < 3; i++) { const b = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.bufferData(gl.PIXEL_PACK_BUFFER, FILA * MAXF * 4, gl.STREAM_READ); this.pb.push({ b, s: null }); } gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); this.d = new Uint8Array(FILA * MAXF * 4); }
  // la fuente propia k, puesta al día; devuelve { c: lienzo, t: textura }
  fuente(k, dt, now, S, pal, bpm) { const gl = this.gl; let F = this.F[k];
    if (k === 'vid') { const v = this.vid; if (!v || v.readyState < 2 || !v.videoWidth) return null; if (!F) { F = this.F[k] = { c: document.createElement('canvas'), n: 0 }; F.x = F.c.getContext('2d', { alpha: false }); } const e = Math.min(1, 480 / Math.max(v.videoWidth, v.videoHeight)), w = Math.max(2, Math.round(v.videoWidth * e)), h = Math.max(2, Math.round(v.videoHeight * e)); if (F.n === now) return F;
      F.n = now; if (F.c.width !== w || F.c.height !== h) { F.c.width = w; F.c.height = h; if (F.t) gl.deleteTexture(F.t); F.t = null; } if (!F.t) F.t = this.tex(w, h); F.w = w; F.h = h; F.x.drawImage(v, 0, 0, w, h); gl.bindTexture(gl.TEXTURE_2D, F.t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, F.c); return F; }
    if (!F) { F = this.F[k] = { c: document.createElement('canvas'), m: k === 'fuego' ? new Fuego() : new Lineas(), w: FW, h: FH, n: 0 }; F.c.width = FW; F.c.height = FH; F.x = F.c.getContext('2d'); F.i = F.x.createImageData(FW, FH); F.t = this.tex(FW, FH); }
    if (F.n === now) return F; F.n = now; F.m.pinta(F.i.data, dt, S, pal, bpm); F.x.putImageData(F.i, 0, 0); gl.bindTexture(gl.TEXTURE_2D, F.t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, FW, FH, gl.RGBA, gl.UNSIGNED_BYTE, F.i.data); return F; }
  // después de dibujar y antes de devolver el fotograma: la imagen final sigue en el lienzo
  paso(cfg, luces, W, H, dt, now, S, pal, bpm) {
    const gl = this.gl, L = cfg.focos; this.recoge(luces); const R = L.filter(f => f.tipo === 'rec'); if (!R.length || this.err > 3) return; if (this.p && this.pb[(this.k || 0) % 3].s) return;
    const act = gl.getParameter(gl.ACTIVE_TEXTURE); gl.activeTexture(gl.TEXTURE0);
    try { if (!this.p) this.monta(); const P = this.pb[(this.k || 0) % 3]; gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.colorMask(true, true, true, true);
      if (R.some(f => f.fu === 'img')) { if (this.cw !== W || this.ch !== H) { if (this.ct) gl.deleteTexture(this.ct); this.ct = this.tex(W, H); this.cw = W; this.ch = H; } gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fc); gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.ct, 0); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); this.lineal(this.I, this.ct, W, H, 2); }
      const u = this.p.u, ids = []; L.forEach((f, i) => { ids[i] = null; if (f.tipo !== 'rec') return; let t = this.I.l, w = this.I.lw, h = this.I.lh, a = 1; if (f.fu !== 'img') { const Q = this.fuente(f.fu, dt, now, S, pal, bpm); if (!Q) { ids[i] = { id: f.id, n: 0 }; return; } if (Q.ln !== now) { Q.ln = now; this.lineal(Q, Q.t, Q.w, Q.h, 1); } t = Q.l; w = Q.w; h = Q.h; a = 0; }
        const n = f.sal === 'tira' ? Math.min(MAXL, f.leds) : 1; gl.useProgram(this.p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, i, FILA, 1); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u.T, 0); gl.uniform2fv(u.q, f.q.flat()); gl.uniform1f(u.n, n); gl.uniform1f(u.alto, a); gl.uniform2f(u.tam, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); ids[i] = { id: f.id, n }; });
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fb); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, P.b); gl.readPixels(0, 0, FILA, MAXF, gl.RGBA, gl.UNSIGNED_BYTE, 0); P.s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); P.ids = ids; P.n = this.k = (this.k || 0) + 1; gl.flush(); }
    catch (e) { this.err++; console.warn('DMX', e); }
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.activeTexture(act); }
  recoge(luces) { const gl = this.gl, B = this.pb.filter(b => b.s).sort((a, b) => a.n - b.n); for (const P of B) { const r = gl.clientWaitSync(P.s, 0, 0); if (r === gl.TIMEOUT_EXPIRED) break; const Q = P.s; P.s = null; if (r === gl.WAIT_FAILED) { gl.deleteSync(Q); continue; } gl.bindBuffer(gl.PIXEL_PACK_BUFFER, P.b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, this.d); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteSync(Q);
      P.ids.forEach((q, i) => { if (!q) return; const m = luces.M.get(q.id); if (!m) return; for (let k = 0; k < q.n; k++) { const j = (i * FILA + k) * 4; m.e[k * 3] = TAB[this.d[j]]; m.e[k * 3 + 1] = TAB[this.d[j + 1]]; m.e[k * 3 + 2] = TAB[this.d[j + 2]]; } }); } }
  // si el navegador pierde la gráfica, se vuelve a montar todo
  olvida() { this.p = this.pl = this.ct = null; this.I = {}; this.cw = this.ch = 0; this.pb = []; for (const k in this.F) { this.F[k].t = null; } this.F = {}; this.err = 0; }
}
const TAB = Float32Array.from({ length: 256 }, (_, i) => lin(i / 255));
export { hexLin, pant };
