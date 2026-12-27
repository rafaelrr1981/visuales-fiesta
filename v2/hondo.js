// LA RED DE PROFUNDIDAD, SOLO MIENTRAS ALGUIEN LA MIRA (lo pidió el usuario, 27-dic-2026).
// Antes se cargaba al abrir la app y trabajaba con cada fotograma de la cámara en todos los presets, la mirasen o no: medido, unos 5 megapíxeles de cuentas de más por imagen.
// Ahora nadie tiene que apuntarse en ninguna lista: Renderer nota quién pide la distancia (al leer R.grid, R.prox, R.pi o R.dTex mientras dibuja) y solo entonces la red se baja, se
// monta y trabaja. Al dejar de mirarla se para en el acto y a los pocos segundos se borra de la gráfica y de la memoria.
import { ocioso } from './memoria.js';
import { DepthNet, compile, makeTarget, FULLSCREEN_VS, FS_INPUT } from './depth.js';
let pesos = null; const vivas = new Set();
// el modelo y sus pesos (3,6 MB en base64): los descodifica el navegador fuera del hilo del dibujo
const trae = () => pesos ||= (async () => { const de = f => fetch(new URL(f, import.meta.url)).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r; }); const [m, t] = await Promise.all([de('./model.json').then(r => r.json()), de('./weights.js').then(r => r.text())]);
  const a = t.indexOf('"') + 1, b = await (await fetch('data:application/octet-stream;base64,' + t.slice(a, t.indexOf('"', a)))).arrayBuffer(); return { m, w: new Uint16Array(b) }; })().catch(e => { pesos = null; throw e; });
export class Hondura {
  constructor(gl) { this.gl = gl; this.n = null; this.espera = null; this.uso = 0; this.g = null; this.deRed = false; }
  get lista() { return !!this.n; }
  // la pide: devuelve si ya se puede usar. Tras un fallo (sin conexión la primera vez) vuelve a probar a los 5 s
  pide() { this.uso = performance.now(); if (this.n) return true; if (!this.espera && !(performance.now() < this.otra)) this.espera = trae().then(({ m, w }) => { this.espera = null; if (this.gl.isContextLost() || performance.now() - this.uso > 5000) return; this.n = new DepthNet(this.gl, m, w); vivas.add(this); }).catch(e => { this.espera = null; this.otra = performance.now() + 5000; console.warn('Red de profundidad', e); }); return false; }
  async lista2() { for (let i = 0; i < 300 && !this.pide(); i++) await new Promise(r => setTimeout(r, 100)); return this.n; }
  // la imagen a 224×224: es la guía de color y no necesita la red (basta para las fuentes que ya saben su distancia)
  prep(src, crop, mirror) { const gl = this.gl; if (!this.g) this.g = { p: compile(gl, FULLSCREEN_VS, FS_INPUT), t: makeTarget(gl, 224, 224) }; const { p, t } = this.g; gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, 224, 224); gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform1i(p.u.src, 0); gl.uniform4fv(p.u.crop, crop); gl.uniform1f(p.u.mirror, mirror); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.deRed = false; }
  run(...a) { this.uso = performance.now(); this.deRed = true; return this.n.run(...a); }
  read() { return this.n.read(); }
  get out() { return this.n.out; }
  get tex() { return { input: this.deRed && this.n ? this.n.tex.input : this.g.t }; }
  static olvida() { for (const h of vivas) { h.n = h.g = null; h.deRed = false; } vivas.clear(); }   // la gráfica se ha perdido: lo que había ya no existe y no se puede borrar
  cierra() { const n = this.n, gl = this.gl; this.n = null; this.deRed = false; vivas.delete(this); if (n && !gl.isContextLost()) { for (const k in n.tex) { gl.deleteTexture(n.tex[k].t); gl.deleteFramebuffer(n.tex[k].fb); } gl.deleteTexture(n.wt); for (const k of ['pInput', 'pConv', 'pUp', 'pAdd']) gl.deleteProgram(n[k].p); } if (!vivas.size) pesos = null; }
}
ocioso('red de profundidad', { hay: () => vivas.size > 0, uso: () => Math.max(...[...vivas].map(h => h.uso)), suelta: () => { for (const h of [...vivas]) h.cierra(); } });
