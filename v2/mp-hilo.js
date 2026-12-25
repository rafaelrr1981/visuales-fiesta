// EL DETECTOR DE CUERPOS Y MANOS EN OTRO HILO, con la misma cara que «Detector» (skel.js): state, prog, dlg, init(), restart(), setMax(), setMasks().
// El trabajo lo hace marioneta-worker.js. El dibujo y los dedos nunca esperan: se manda un fotograma, la app sigue y la respuesta llega cuando está.
// Antes la red se ejecutaba en el hilo del dibujo: en un S23 con el procesador, 322 ms por fotograma, y la app se quedaba bloqueada (25-dic-2026).
const KEY = 'vf2.mpHilo', DIAS = 7 * 864e5;
const lee = () => { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); return d && d.dlg === 'CPU' && Date.now() - d.t < DIAS ? 'CPU' : null; } catch { return null; } }, pon = v => { try { v ? localStorage.setItem(KEY, JSON.stringify({ dlg: v, t: Date.now() })) : localStorage.removeItem(KEY); } catch {} };
export class DetectorHilo {
  constructor() { this.hilo = true; this.state = 'off'; this.prog = 0; this.dlg = ''; this.np = 0; this.masks = false; this.hands = false; this.err = null; this.ocupado = false; this.cb = null; this.n = 0; this.fallos = 0; this.force = null; }
  init(np, masks) { if (this.w || this.state === 'mal') return; this.np = np; this.masks = masks; this.state = 'loading'; this.prog = 0; const dlg = this.force || lee() || (navigator.webdriver ? 'CPU' : 'GPU'); this.pide = dlg; this.t0 = performance.now();
    // si la tarjeta gráfica se cae al arrancar el detector, app.js lo apunta y la próxima vez se usa el procesador
    if (dlg === 'GPU') globalThis.__mpGpuAt = performance.now();
    try { const w = this.w = new Worker(new URL('./marioneta-worker.js', import.meta.url), { type: 'module' }); w.onmessage = e => { if (this.w === w) this.oye(e.data); }; w.onerror = e => { if (this.w === w) this.cae(e.message || 'no arranca'); }; this.manda(dlg); } catch (e) { this.cae(e.message); } }
  manda(dlg) { this.w.postMessage({ tipo: 'arranca', modelo: 'pose_landmarker_lite.task', manos: true, np: this.np, nm: Math.min(8, this.np * 2), sil: this.masks, dlg }); }
  oye(d) { if (d.tipo === 'va') { this.prog = d.v; return; } if (d.tipo === 'listo') { this.state = 'ready'; this.prog = 1; this.dlg = d.dlg; this.hands = d.manos; this.ocupado = false; if (this.pide === 'GPU' && d.dlg === 'CPU') pon('CPU'); return; }
    if (d.tipo === 'error') { console.warn('Detector aparte:', d.msg); this.ocupado = false; if (this.state !== 'ready' || ++this.fallos > 5) this.cae(d.msg); return; }
    if (d.tipo !== 'visto') return; this.ocupado = false; this.fallos = 0; this.libre = performance.now() + Math.min(150, (d.ms || 0) * (self.__justo || 0)); const f = this.cb; this.cb = null; if (!f || d.n !== this.n) return; if (d.P) f({ P: d.P, ap: d.ap, mask: d.mask, ms: d.ms }); else if (d.H) f(d.H, d.ms); }
  // con la tarjeta gráfica no pudo: otra vez con el procesador. Si tampoco, «mal», y Motion vuelve al detector de siempre
  cae(m) { try { this.w?.terminate(); } catch {} this.w = null; this.ocupado = false; this.cb = null; this.err = new Error(m); this.fallos = 0; if (this.pide === 'GPU') { pon('CPU'); this.force = 'CPU'; this.state = 'off'; } else this.state = 'mal'; }
  // si no contesta (la gráfica de algún móvil no termina nunca de arrancar), se corta y se cambia de modo
  vigila(now) { if (this.state === 'loading' && now - this.t0 > (this.pide === 'GPU' ? 30000 : 60000)) this.cae('tarda demasiado en arrancar'); else if (this.ocupado && now - this.tO > 4000) { this.ocupado = false; if (++this.fallos > 2) this.cae('no contesta'); } }
  // si el aparato va justo, el detector descansa entre mirada y mirada: comparte la gráfica con el dibujo y, sin freno, se la come
  puede() { return !this.ocupado && performance.now() >= (this.libre || 0); }
  mira(que, c, cb) { if (this.state !== 'ready' || this.ocupado) return; const n = ++this.n; this.ocupado = true; this.tO = performance.now(); this.cb = cb; createImageBitmap(c).then(bm => { if (this.w) this.w.postMessage({ tipo: 'mira', que, bm, ts: performance.now(), n }, [bm]); else bm.close(); }).catch(() => { this.ocupado = false; }); }
  cuerpo(c, cb) { this.mira('cuerpo', c, cb); } verManos(c, cb) { this.mira('manos', c, cb); }
  setMax(n) { if (this.state !== 'ready' || n === this.np) return; this.np = n; this.manda(); } setMasks(on) { if (this.state !== 'ready' || on === this.masks) return; this.masks = on; this.manda(); }
  restart(dlg = null) { try { this.w?.terminate(); } catch {} this.w = null; this.ocupado = false; this.cb = null; this.state = 'off'; this.force = dlg; pon(dlg === 'CPU' ? 'CPU' : null); }
}
