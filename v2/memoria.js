// LA MEMORIA DE LA GRÁFICA. Cada motor crea sus texturas y sus búferes al usarse por primera vez y antes no los soltaba nunca: tras pasear por los presets
// nuevos, 463 MB ocupados (la versión del 18-dic, 158). En un móvil eso ahoga a todo lo demás. Aquí se apunta qué crea cada motor mientras dibuja y, si lleva
// un rato sin usarse, se borra todo y se olvida el motor: al volver a su preset se crea de nuevo, como la primera vez.
// Solo entran motores que se bastan solos (nadie les guarda cosas desde fuera): vista → nombre dentro de Renderer. Uno nuevo = una línea, si cumple eso.
export const SUELTOS = { reci: 'reci', cord: 'cord', trazo: 'trz', anem: 'ane', iag: 'iag', mate: 'mate', escu: 'escu', pix2: 'px2', nuev: 'nuv', apar: 'apar', foto: 'f3d', part3: 'part3', cuer: 'cuer', strata: 'strata', spectro: 'spectro', rings: 'rings', head: 'head', face: 'face', flor: 'flower', v3d: 'v3d', p3d: 'p3d' };
// los que tardan en volver a arrancar esperan más
const ESPERA = { p3d: 90000 };
const TIPOS = ['Texture', 'Buffer', 'Framebuffer', 'Renderbuffer', 'VertexArray', 'TransformFeedback', 'Program'], CADUCA = 40000, todos = new Set();
let ahora = null;   // la lista del motor que está dibujando
export function vigila(gl) { if (gl.__vigila) return; gl.__vigila = true; for (const t of TIPOS) { const c = gl['create' + t].bind(gl), d = gl['delete' + t].bind(gl); gl['create' + t] = () => { const o = c(); if (ahora && o) { ahora.set(o, t); o.__de = ahora; } return o; }; gl['delete' + t] = o => { if (o?.__de) { o.__de.delete(o); o.__de = null; } d(o); }; } }
export class Memoria { constructor(R) { this.R = R; vigila(R.gl); this.L = new Map(); todos.add(new WeakRef(this)); }
  // dibuja con el motor de esa vista, apuntando lo que crea
  con(vista, f) { const k = SUELTOS[vista]; if (!k) return f(); let q = this.L.get(k); if (!q) this.L.set(k, q = { t: 0, o: new Map() }); q.t = performance.now(); const antes = ahora; ahora = q.o; try { return f(); } finally { ahora = antes; } }
  // lo que se crea aquí dentro es de todos, no del motor que lo pide: no se borra con él
  sin(f) { const antes = ahora; ahora = null; try { return f(); } finally { ahora = antes; } }
  suelta(k) { const q = this.L.get(k), R = this.R, gl = R.gl; if (!q) return; this.L.delete(k); const m = R[k]; R[k] = null;
    // recuerda() = lo poco que hay que devolverle al motor cuando vuelva (lo recoge Renderer.nace)
    try { (R.dejo ||= {})[k] = m?.recuerda?.() || {}; R.alSoltar?.(k, m); m?.cierra?.(); } catch (e) { console.warn('Memoria', k, e); } if (gl.isContextLost()) return; gl.bindVertexArray(null); for (const [o, t] of [...q.o]) gl['delete' + t](o); q.o.clear(); }
  limpia(ms = CADUCA) { const n = performance.now(); for (const [k, q] of [...this.L]) if (this.R[k]?.ocupado) q.t = n; else if (n - q.t > (ms === CADUCA ? ESPERA[k] || ms : ms)) this.suelta(k); } }
export const limpiaTodo = ms => { for (const w of [...todos]) { const m = w.deref(); if (m) m.limpia(ms); else todos.delete(w); } };
setInterval(() => { if (!document.hidden) try { limpiaTodo(); } catch (e) { console.warn('Memoria', e); } }, 5000);
