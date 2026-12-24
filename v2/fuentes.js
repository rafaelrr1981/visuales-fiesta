// VISUALES 2 · FUENTES CON SU PROPIA PROFUNDIDAD: escenas que sirven de entrada a cualquier efecto, como la cámara o un vídeo, pero que ya saben a qué distancia está cada punto (el resto la adivina una red).
//  · gente: personas en 3D que bailan al compás (gente.js, opciones en gente-ui.js).
//  · palpito: el vídeo procesado por Pálpito. La imagen sale del MP4 y la profundidad, de su archivo pequeño (hondo): un mapa de 256 px por fotograma, así que nunca se desacompasan.
// Una fuente nueva = una clase con pinta(t, P, W, H) → { t: textura de la imagen (fila 0 abajo), w, h, d: textura con la distancia (224×224, fila 0 arriba) o null, el: vídeo o null } y su línea en CLASES.
import { compile, FULLSCREEN_VS } from './depth.js';
import { Palpito } from './palpito.js';
import { Gente } from './gente.js';
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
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

const CLASES = { palpito: DePalpito, gente: Gente };
export const esFuente = k => !!CLASES[k];
export class Fuentes { constructor(gl) { this.gl = gl; this.f = {}; this.hecho = {}; }
  static color(k) { DePalpito.color = k; }
  // pone la escena k como entrada del motor R. Si varias capas la usan, se dibuja una sola vez por fotograma. false = todavía no hay imagen
  pon(R, k, t, P, W, H) { const C = CLASES[k]; if (!C) return false; const f = this.f[k] ||= new C(this.gl); f.uso = performance.now(); if (!this.hecho[k] || this.hecho[k].t0 !== t) { let e = null; try { e = f.pinta(t, P, W, H); } catch (x) { if (!f.mal) { f.mal = 1; console.warn('Fuente ' + k, x); } } this.gl.bindVertexArray(null); this.hecho[k] = { t0: t, e }; } const e = this.hecho[k].e; if (!e) return false; R.uploadTex(e.t, e.w, e.h); R.depthOverride = e.d || null; this.el = e.el; return true; }
  // lo que no se usa desde hace un rato se suelta (los vídeos gastan)
  barre() { const n = performance.now(); for (const k in this.f) if (n - this.f[k].uso > 4000) { this.f[k].cierra?.(); delete this.f[k]; delete this.hecho[k]; } }
  cierra() { for (const k in this.f) this.f[k].cierra?.(); this.f = {}; this.hecho = {}; } }
