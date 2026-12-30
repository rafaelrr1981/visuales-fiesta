// LA MEMORIA DE LA GRÁFICA. Cada motor crea sus texturas y sus búferes al usarse por primera vez y antes no los soltaba nunca: tras pasear por los presets
// nuevos, 463 MB ocupados (la versión del 18-dic, 158). En un móvil eso ahoga a todo lo demás. Aquí se apunta qué crea cada motor mientras dibuja y, si lleva
// un rato sin usarse, se borra todo y se olvida el motor: al volver a su preset se crea de nuevo, como la primera vez.
// Solo entran motores que se bastan solos (nadie les guarda cosas desde fuera): vista → nombre dentro de Renderer. Uno nuevo = una línea, si cumple eso.
export const SUELTOS = { idol: 'idol', cabi: 'cabi', doble: 'doble', dobleacto: 'dobleActo', contorno: 'cnt', capadentro: 'capD', grow: 'grow', phys: 'phys', mosaic: 'mosaic', synth: 'synth', cflow: 'cflow', body: 'body', vec: 'vec', circ: 'circ', fil: 'fil', techo: 'techo', manos: 'manos', rx: 'rx', palp: 'palp', mc: 'mcfx', long: 'long', aura: '_aura', esfera: '_esfera', fluid: 'sim', particles: 'sim', analog: 'analog', mesa2: 'mesa2', mosh: 'mosh', reci: 'reci', cord: 'cord', trazo: 'trz', anem: 'ane', iag: 'iag', mate: 'mate', escu: 'escu', pix2: 'px2', nuev: 'nuv', apar: 'apar', foto: 'f3d', part3: 'part3', cuer: 'cuer', strata: 'strata', spectro: 'spectro', rings: 'rings', head: 'head', face: 'face', flor: 'flower', v3d: 'v3d', p3d: 'p3d' };
// los que tardan en volver a arrancar esperan más
const ESPERA = { p3d: 12000 };
const TIPOS = ['Texture', 'Buffer', 'Framebuffer', 'Renderbuffer', 'VertexArray', 'TransformFeedback', 'Program'], CADUCA = 6000, todos = new Set();
let ahora = null;   // la lista del motor que está dibujando
let gen = 0;   // cada vez que Android quita la gráfica, lo creado antes deja de existir: borrarlo da error y se salta
export function vigila(gl) { if (gl.__vigila) return; gl.__vigila = true; gl.canvas?.addEventListener?.('webglcontextrestored', () => gen++, true); for (const t of TIPOS) { const c = gl['create' + t].bind(gl), d = gl['delete' + t].bind(gl); gl['create' + t] = () => { const o = c(); if (o) { o.__g = gen; if (ahora) { ahora.set(o, t); o.__de = ahora; } } return o; }; gl['delete' + t] = o => { if (o?.__de) { o.__de.delete(o); o.__de = null; } if (o && o.__g !== undefined && o.__g !== gen) return; d(o); }; } }
export class Memoria { constructor(R) { this.R = R; vigila(R.gl); this.L = new Map(); todos.add(new WeakRef(this)); }
  // dibuja con el motor de esa vista, apuntando lo que crea
  con(vista, f) { const k = SUELTOS[vista]; if (!k) return f(); let q = this.L.get(k); if (!q) this.L.set(k, q = { t: 0, o: new Map() }); q.t = performance.now(); const antes = ahora; ahora = q.o; try { return f(); } finally { ahora = antes; } }
  // lo que se crea aquí dentro es de todos, no del motor que lo pide: no se borra con él
  sin(f) { const antes = ahora; ahora = null; try { return f(); } finally { ahora = antes; } }
  suelta(k) { const q = this.L.get(k), R = this.R, gl = R.gl; if (!q) return; this.L.delete(k); const m = R[k]; R[k] = null;
    // recuerda() = lo poco que hay que devolverle al motor cuando vuelva (lo recoge Renderer.nace)
    try { (R.dejo ||= {})[k] = m?.recuerda?.() || {}; R.alSoltar?.(k, m); if (m?.cierra?.length === 0) m.cierra(); } catch (e) { console.warn('Memoria', k, e); } if (gl.isContextLost()) return; gl.bindVertexArray(null); for (const [o, t] of [...q.o]) gl['delete' + t](o); q.o.clear(); }
  limpia(ms = CADUCA) { const n = performance.now(); this.R.ocio?.(n, ms); for (const [k, q] of [...this.L]) if (this.R[k]?.ocupado) q.t = n; else if (n - q.t > (ms === CADUCA ? ESPERA[k] || ms : ms)) this.suelta(k); } }
export const limpiaTodo = ms => { for (const w of [...todos]) { const m = w.deref(); if (m) m.limpia(ms); else todos.delete(w); } };
// LO DEMÁS QUE PESA Y NO ES UN MOTOR (redes, modelos, hilos): quien lo tiene se apunta con ocioso(). hay() = ocupa memoria ahora; uso() = hora del último uso; suelta() = lo borra y se
// volverá a cargar cuando alguien lo pida. Lo pidió el usuario (27-dic-2026): cara, cuerpo, redes… se cargan al abrir su preset y se borran al irse a otro que no los usa. Se para al momento
// (nadie lo llama) y se borra a los 6 s, no antes: pasando presets deprisa, o con Dope!, cada vuelta costaría la carga entera
const ociosos = new Map(); export const ocioso = (n, o) => ociosos.set(n, o);
export const sueltaOciosos = (ms = CADUCA) => { const n = performance.now(); for (const [k, o] of ociosos) try { if (o.hay() && n - o.uso() > ms) o.suelta(); } catch (e) { console.warn('Memoria', k, e); } };
export const enMemoria = () => [...ociosos].filter(([, o]) => o.hay()).map(([k]) => k);   // para las pruebas y el informe
if (typeof document !== 'undefined') setInterval(() => { if (!document.hidden) try { limpiaTodo(); sueltaOciosos(); } catch (e) { console.warn('Memoria', e); } }, 1500).unref?.();   // en un Worker no hay página ni motores que limpiar (detail.js también se usa allí, en los Paseos de Materia) · unref: en node (pruebas y publicación) este reloj no deja el guion colgado
