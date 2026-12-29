// VISUALES 2 · FUENTES CON SU PROPIA PROFUNDIDAD: escenas que sirven de entrada a cualquier efecto, como la cámara o un vídeo, pero que ya saben a qué distancia está cada punto (el resto la adivina una red).
//  · gente: personas en 3D que bailan al compás (gente.js, opciones en gente-ui.js).
//  · cuerpo: Cuerpo 3D (cuerpofx.js), el cuerpo GNM movido por la persona de su propia cámara; la distancia sale del propio cuerpo. Opciones en cuerpo-ui.js.
//  · idolo: la película o la figura 3D puesta en Ídolo; la distancia sale de la propia figura (en la película, de su archivo pequeño, 15 mapas por segundo).
//  · palpito: el vídeo procesado por Pálpito. La imagen sale del MP4 y la profundidad, de su archivo pequeño (hondo): un mapa de 256 px por fotograma, así que nunca se desacompasan.
// Una fuente nueva = una clase con pinta(t, P, W, H) → { t: textura de la imagen (fila 0 abajo), w, h, d: textura con la distancia (224×224, fila 0 arriba) o null, el: vídeo o null } y su línea en CLASES.
import { Palpito } from './palpito.js';
import { Gente } from './gente.js';
import { CuerpoFX } from './cuerpofx.js';
import { CU_PARAMS, IO_PARAMS } from './presets.js';
import { compile, FULLSCREEN_VS } from './depth.js';
import { tex } from './nuevos.js';
import { aLienzo, sueltaLienzo } from './lienzo.js';
import { Idolo } from './idolo.js';
import { hondoDe } from './idolo-cine.js';
// de cercanía (1 = lo más cerca) a distancia en metros, que es lo que esperan los efectos
const FS_LEJOS = `#version 300 es
precision highp float; uniform sampler2D T; uniform vec2 res; out vec4 o; void main(){ o = vec4(1. / (texture(T, gl_FragCoord.xy / res).r * .9 + .1), 0., 0., 1.); }`;

class DePalpito { constructor(gl) { this.gl = gl; this.p = new Palpito(gl, null); this.id = null; this.h = null; }
  // la profundidad de la película puesta. Las hechas antes del 24-dic-2026 no la tienen: ahí la calcula la red de siempre
  async trae(id) { this.h = null; try { const f = Palpito.hondo ? await Palpito.hondo(id) : null; if (!f || this.id !== id) return; const b = new Uint8Array(await new Response(f.b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); if (this.id === id && b.length >= f.w * f.h * f.n) this.h = { ...f, b }; } catch (e) { console.warn('Pálpito, profundidad', e); } }
  pinta(t, P) { const gl = this.gl, p = this.p, id = Palpito.ultima || 'fiesta', col = DePalpito.color; if (this.id !== id) { this.id = id; this.trae(id); } p.elige(id); p.limpio(); const c = p.ci, w = c?.w ? Math.min(1280, c.w) & ~1 : 1280, h = c?.w ? Math.round(w * c.h / c.w) & ~1 : 720, I = p.tex('img', w, h, gl.RGBA8); if (!p.cine({ ppCol: col }, { ...I })) return null;
    const v = p.ci.v[p.ci.i], H = this.h; let d = null; if (H) { const k = Math.min(H.n - 1, Math.max(0, Math.floor(v.currentTime * 30 + .3))); if (!this.t8) { this.t8 = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.t8); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); }
      const D = p.tex('dis', 224, 224, gl.RGBA16F); if (this.k !== k || this.kh !== H) { this.k = k; this.kh = H; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.t8); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, H.w, H.h, 0, gl.RED, gl.UNSIGNED_BYTE, H.b.subarray(k * H.w * H.h, (k + 1) * H.w * H.h)); p.pasa(p.p('lejos', FS_LEJOS), D, { T: this.t8 }); } d = D.t; }
    return { t: I.t, w, h, d, el: v }; }
  cierra() { this.p.ci?.cierra(); this.p.otra?.cierra(); this.p.ci = this.p.otra = null; } }
DePalpito.color = 0;

// CUERPO 3D como fuente: abre su propia cámara para copiar a la persona (si no hay, respira y se balancea con la música) y entrega la imagen y la distancia
const CU_DEF = Object.fromEntries(CU_PARAMS.map(q => [q.k, q.d]));
class DeCuerpo { constructor(gl) { this.gl = gl; this.fx = new CuerpoFX(gl, null); }
  static op = { camara: 0 };
  cam() { const O = DeCuerpo.op, quiere = O.camara === 1 ? 'environment' : O.camara === 2 ? '' : 'user';
    if (this.facing !== undefined && this.facing !== quiere) this.suelta();
    if (!quiere || this.st || this.pide || (this.err && performance.now() - this.err < 8000) || !navigator.mediaDevices?.getUserMedia) return;
    this.pide = navigator.mediaDevices.getUserMedia({ video: { facingMode: quiere, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false }).then(st => { this.st = st; const v = this.v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.srcObject = st; v.play().catch(() => {}); this.facing = quiere; })
      .catch(e => { this.err = performance.now(); this.facing = quiere; console.warn('Cuerpo 3D, cámara', e); }).finally(() => { this.pide = null; }); }
  suelta() { this.st?.getTracks().forEach(k => k.stop()); this.st = null; if (this.v) { this.v.srcObject = null; this.v = null; } this.facing = undefined; }
  dest(k, w, h, f, prof) { const gl = this.gl; let x = this[k]; if (x && x.w === w && x.h === h) return x; if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.fb); if (x.rb) gl.deleteRenderbuffer(x.rb); }
    x = { w, h, t: gl.createTexture(), fb: gl.createFramebuffer() }; gl.bindTexture(gl.TEXTURE_2D, x.t); gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gl.bindFramebuffer(gl.FRAMEBUFFER, x.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x.t, 0); if (prof) { x.rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, x.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, x.rb); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); return this[k] = x; }
  pinta(t, P, W, H) { const gl = this.gl; this.cam(); const as = Math.max(0.4, Math.min(2.5, W / Math.max(1, H))), h = Math.min(720, Math.max(240, Math.round(H))) & ~1, w = Math.round(h * as) & ~1, I = this.dest('I', w, h, gl.RGBA8);
    const v = this.v, Q = { ...CU_DEF, ...DeCuerpo.op, lv: P.lv, srcEl: v && v.readyState >= 2 ? v : null, mirror: this.facing === 'user', gYaw: 0, gPit: 0, view: 'cuer' };
    this.fx.draw(Q, w, h, t, I); if (!this.fx.listo) return null; const D = this.dest('D', 224, 224, gl.RGBA16F, true); return { t: I.t, w, h, d: this.fx.distancia(D) ? D.t : null, el: performance.now() - (Gente.pide || -1e4) < 1500 ? aLienzo(gl, this.c2 ||= {}, I.fb, w, h, t) : null }; }
  get estado() { return this.fx.estado || this.fx.info || ''; }
  cierra() { this.suelta(); sueltaLienzo(this.gl, this.c2); this.c2 = null; this.fx.cierra(); } }
// ÍDOLO como fuente: lo mismo que se ve en su preset, con su distancia
const IO_DEF = Object.fromEntries(IO_PARAMS.map(q => [q.k, q.d])), FS_FIGURA = `#version 300 es
precision highp float; uniform sampler2D T; uniform vec2 res; out vec4 o; void main(){ vec2 u = gl_FragCoord.xy / res; float z = texture(T, vec2(u.x, 1. - u.y)).r; o = vec4(z > 0. ? .6 + z * .7 : 9., 0., 0., 1.); }`;
class DeIdolo { constructor(gl) { this.gl = gl; this.E = new Idolo(gl, null); this.L = {}; this.h = null; }
  static op = {};
  pinta(t, P, W, H) { const gl = this.gl, E = this.E, as = Math.max(0.4, Math.min(2.5, W / Math.max(1, H))), h = Math.min(1080, Math.max(240, Math.round(H))) & ~1, w = Math.round(h * as) & ~1, I = tex(gl, this.L, 'I', w, h, 'RGBA8'), D = tex(gl, this.L, 'D', 224, 224, 'RGBA16F'), f = Idolo.que({}), Q = { ...IO_DEF, ...DeIdolo.op, lv: P.lv, ioId: '' }; E.draw(Q, w, h, t, I); const peli = f?.tipo === 'peli';
    if (peli) { if (!E.ci || E.puesta !== f.id) return null; if (this.hid !== f.id) { this.hid = f.id; this.h = null; hondoDe(f).then(x => { if (this.hid === f.id) this.h = x; }, () => {}); } const v = E.ci.v[E.ci.i], H2 = this.h; if (v.readyState < 2) return null; if (!H2) return { t: I.t, w, h, d: null, el: null }; const k = Math.min(H2.n - 1, Math.floor(v.currentTime * H2.fps + 0.3)); if (this.k !== k) { this.k = k; const m = this.t8 ||= gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, H2.w, H2.h, 0, gl.RED, gl.UNSIGNED_BYTE, H2.b.subarray(k * H2.w * H2.h, (k + 1) * H2.w * H2.h)); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); } this.pasa(this.pl ||= compile(gl, FULLSCREEN_VS, FS_LEJOS), D, this.t8); }
    else { if (!E.mal || !E.L.dis) return null; this.pasa(this.pf ||= compile(gl, FULLSCREEN_VS, FS_FIGURA), D, E.L.dis.t); } return { t: I.t, w, h, d: D.t, el: null }; }
  pasa(p, D, t) { const gl = this.gl; gl.bindVertexArray(this.E.vacio); this.E.u(p, { T: { t }, res: [224, 224] }); gl.bindFramebuffer(gl.FRAMEBUFFER, D.fb); gl.viewport(0, 0, 224, 224); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  cierra() { const gl = this.gl; this.E.dispose(); for (const k in this.L) { gl.deleteTexture(this.L[k].t); gl.deleteFramebuffer(this.L[k].fb); } if (this.t8) gl.deleteTexture(this.t8); } }
export { DeCuerpo, DeIdolo };
const CLASES = { palpito: DePalpito, gente: Gente, cuerpo: DeCuerpo, idolo: DeIdolo };
export const esFuente = k => !!CLASES[k];
export class Fuentes { constructor(gl) { this.gl = gl; this.f = {}; this.hecho = {}; }
  static color(k) { DePalpito.color = k; }
  // pone la escena k como entrada del motor R. Si varias capas la usan, se dibuja una sola vez por fotograma. false = todavía no hay imagen
  pon(R, k, t, P, W, H) { const C = CLASES[k]; if (!C) return false; const f = this.f[k] ||= new C(this.gl); f.uso = performance.now(); if (!this.hecho[k] || this.hecho[k].t0 !== t) { let e = null; try { e = f.pinta(t, P, W, H); } catch (x) { if (!f.mal) { f.mal = 1; console.warn('Fuente ' + k, x); } } this.gl.bindVertexArray(null); this.hecho[k] = { t0: t, e }; } const e = this.hecho[k].e; if (!e) return false; R.uploadTex(e.t, e.w, e.h); R.depthOverride = e.d || null; this.el = e.el; return true; }
  // lo que no se usa desde hace un rato se suelta (los vídeos gastan)
  barre() { const n = performance.now(); for (const k in this.f) if (n - this.f[k].uso > 4000) { this.f[k].cierra?.(); delete this.f[k]; delete this.hecho[k]; } }
  cierra() { for (const k in this.f) this.f[k].cierra?.(); this.f = {}; this.hecho = {}; } }
