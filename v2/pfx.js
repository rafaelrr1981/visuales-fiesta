// VISUALES 2 · PIXEL FX: los 244 efectos de pixel art de pixelfx (patch-gg, MIT) para cualquier visual.
// Uso: const h = PFX.play('explosions/firework-burst', { x: 160, y: 60, palette: [...] }, 'world');
// Cada capa ('world', 'screen', o la que quiera un efecto, como 'dio' en Lugares) es una rejilla de píxeles; los
// efectos se calculan en segundo plano (pfxworker.js) y aquí se suben a una textura y se dibujan encima.
import { compile, FULLSCREEN_VS } from './depth.js';

const FS = `#version 300 es
precision highp float;
uniform sampler2D T; uniform vec2 res; uniform vec4 box; uniform float alpha; out vec4 o;
void main(){ vec2 p = gl_FragCoord.xy / res; vec2 q = (p - box.xy) / box.zw; if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) discard;
  vec4 c = texture(T, vec2(q.x, 1.0 - q.y)); c.a *= alpha; if (c.a <= 0.0) discard; o = vec4(c.rgb * c.a, c.a); }`;
// catálogo en castellano de los efectos que usa la app (los demás se piden por su nombre: categoría/efecto)
export const CLIMA = [['', 'Nada'], ['weather/rain', 'Lluvia'], ['weather/snow', 'Nieve'], ['weather/fog', 'Niebla'], ['weather/cherry-blossoms', 'Pétalos'], ['weather/falling-leaves', 'Hojas'],
  ['weather/fireflies', 'Luciérnagas'], ['weather/shooting-stars', 'Estrellas fugaces'], ['weather/aurora', 'Aurora'], ['weather/god-rays', 'Rayos de luz'], ['weather/storm', 'Tormenta'], ['weather/blizzard', 'Ventisca']];
export const RAFAGAS = {
  fuegos: ['explosions/firework-burst', 'explosions/firework-burst', 'explosions/firework-rocket'],
  explosiones: ['explosions/big-explosion', 'explosions/small-explosion', 'explosions/plasma-explosion', 'explosions/cartoon-pow', 'explosions/implosion'],
  rayos: ['lightning/lightning-strike', 'lightning/thunderclap', 'lightning/chain-lightning', 'lightning/zap-hit'],
  magia: ['arcane/mana-burst', 'arcane/portal', 'arcane/rune-circle', 'arcane/star-fall', 'holy/feather-burst', 'arcane/blink-in'],
  fiesta: ['ui/confetti', 'explosions/firework-burst', 'pickups/collect-burst', 'ui/combo-counter', 'pickups/power-star'],
  monedas: ['ui/coin-collect', 'pickups/coin-spin', 'pickups/gem-spin', 'pickups/heart-pickup', 'pickups/xp-orb'],
};
export const TRANSICIONES = [['transitions/iris', 'Iris'], ['transitions/star-iris', 'Estrella'], ['transitions/diamond-wipe', 'Diamantes'], ['transitions/pixel-dissolve', 'Bloques'],
  ['transitions/shatter-wipe', 'Cristal'], ['transitions/slash-wipe', 'Tajo'], ['transitions/crt-off', 'Tele'], ['transitions/blinds', 'Persianas'], ['transitions/burn-away', 'Fuego'], ['transitions/glitch-wipe', 'Glitch']];
// paleta de un efecto a partir de colores (de oscuro a claro)
export const ramp = cols => cols.map(c => typeof c === 'string' ? c : '#' + c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join(''));

export class PixelFX {
  constructor(gl) { this.gl = gl; this.n = 0; this.live = new Map(); this.L = new Map(); this.pending = false; this.alive = new Set(); this.last = performance.now(); this.errs = 0; }
  worker() { if (!this.w) { this.w = new Worker(new URL('./pfxworker.js', import.meta.url), { type: 'module' }); this.w.onmessage = e => this.msg(e.data); this.w.onerror = e => { console.warn('Pixel FX', e.message); this.pending = false; }; } return this.w; }
  // tamaño de una capa (en píxeles de pixel art); se llama cada fotograma desde quien la usa
  size(layer, w, h) { const L = this.L.get(layer) || { w: 0, h: 0, tex: null, n: 0, buf: null, used: 0 }; L.w = Math.max(8, Math.round(w)); L.h = Math.max(8, Math.round(h)); L.used = performance.now(); this.L.set(layer, L); return L; }
  play(id, o = {}, layer = 'world', extra = {}) { if (!id) return 0; const h = ++this.n; this.live.set(h, { id, layer }); this.alive.add(h); if (!this.L.has(layer)) this.size(layer, 320, 180);
    this.worker().postMessage({ t: 'play', h, id, o, layer, life: extra.life || 0, z: extra.z || 0, mv: extra.mv || null, rel: !!extra.rel }); return h; }
  // un efecto de pantalla completa (clima, 320×180) repetido en mosaico hasta cubrir la capa
  tile(id, layer, w, h, o = {}, extra = {}) { const hs = [], nx = Math.ceil(w / 320), ny = Math.ceil(h / 180);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) hs.push(this.play(id, { ...o, x: i * 320, y: j * 180, seed: (o.seed || 1) + i * 7 + j * 13 }, layer, { ...extra, rel: true })); return hs; }
  stop(h) { if (h && this.w) this.w.postMessage({ t: 'stop', h }); }
  kill(h) { if (h && this.w) { this.w.postMessage({ t: 'kill', h }); this.live.delete(h); this.alive.delete(h); } }
  clear(layer, soft = false) { if (this.w) this.w.postMessage({ t: 'clear', layer, soft }); if (!soft) for (const [h, v] of this.live) if (!layer || v.layer === layer) { this.live.delete(h); this.alive.delete(h); } }
  isAlive(h) { return this.alive.has(h); }
  count(layer) { let n = 0; for (const v of this.live.values()) if (!layer || v.layer === layer) n++; return n; }
  // una vez por fotograma: pide el siguiente (si no hay uno en camino)
  tick() { const now = performance.now(), dt = (now - this.last) / 1000; if (this.pending || !this.w) return; this.last = now;
    for (const [k, L] of this.L) if (now - L.used > 1500 && this.count(k)) this.clear(k);   // capas que ya no se dibujan (otro preset): fuera sus efectos
    if (!this.live.size && ![...this.L.values()].some(L => L.n)) return;
    const sizes = {}, bufs = {}, tr = []; for (const [k, L] of this.L) { if (now - L.used > 3000 && !this.count(k)) continue; sizes[k] = [L.w, L.h]; if (L.buf && L.buf.byteLength === L.w * L.h * 4) { bufs[k] = L.buf; tr.push(L.buf); L.buf = null; } }
    this.pending = true; this.w.postMessage({ t: 'tick', dt, sizes, bufs }, tr); }
  msg(m) {
    if (m.t === 'frame') { const gl = this.gl; this.pending = false;
      for (const [k, f] of Object.entries(m.layers)) { const L = this.L.get(k); if (!L) continue; L.n = f.n;
        if (!L.tex) { L.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, L.tex); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
        gl.bindTexture(gl.TEXTURE_2D, L.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        if (L.tw === f.w && L.th === f.h) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, f.w, f.h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(f.buf));
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, f.w, f.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(f.buf));
        L.tw = f.w; L.th = f.h; L.buf = f.buf; }
      for (const h of m.done) { this.live.delete(h); this.alive.delete(h); } }
    else if (m.t === 'done') for (const h of m.hs) { this.live.delete(h); this.alive.delete(h); }
    else if (m.t === 'err') { if (this.errs++ < 5) console.warn('Pixel FX:', m.msg); }
  }
  // dibuja una capa encima de un framebuffer: box = [x, y, w, h] en fracciones de la pantalla (por defecto toda)
  drawOver(layer, fb, W, H, box = [0, 0, 1, 1], alpha = 1) {
    const L = this.L.get(layer); if (!L || !L.tex || !L.n) return false; const gl = this.gl; if (!this.prog) this.prog = compile(gl, FULLSCREEN_VS, FS); const u = this.prog.u;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, W, H); gl.useProgram(this.prog.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, L.tex); gl.uniform1i(u.T, 0);
    gl.uniform2f(u.res, W, H); gl.uniform4f(u.box, ...box); gl.uniform1f(u.alpha, alpha); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); return true;
  }
  // gráficos recuperados: las texturas y el programa viejos ya no valen (los efectos siguen vivos en segundo plano)
  resetGL() { this.prog = null; for (const L of this.L.values()) { L.tex = null; L.tw = L.th = 0; } }
  tex(layer) { const L = this.L.get(layer); return L && L.n ? L.tex : null; }
}
