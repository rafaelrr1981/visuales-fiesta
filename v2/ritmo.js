// RITMO: que la app vaya siempre fluida, y que se sepa cuándo no. Dos piezas (lo pidió el usuario, 27-dic-2026: «un sistema permanente para comprobar el rendimiento»):
//  · Ritmo: el gobernador. Antes bajaba y subía la resolución cada 2 s sin memoria: cada cambio rehace las imágenes de todos los motores (un tirón) y volvía a empezar al cambiar de preset.
//    Ahora baja pronto, sube despacio, no repite una subida que ya falló, se da cuenta si bajar la resolución no sirve (entonces el atasco es otro y se lo dice al motor: __justo) y
//    recuerda el peldaño de cada preset para empezar por él la próxima vez.
//    Si bajar la nitidez no da más fotogramas, no la baja: en el S23, los presets con cámara estaban todos en el último peldaño sin ganar nada (informe del 30-dic-2026). Prueba: tools/rendimiento/ritmo.mjs.
//  · Registro: apunta de cada preset, en el móvil de verdad, a cuántos fotogramas va, los tirones, el peldaño y cuánto espera a la gráfica. Sale en ☰ → App → Rendimiento.
export const ESCALERA = [1, 0.88, 0.77, 0.68, 0.6, 0.53, 0.46];
const red = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
export class Ritmo {
  // o: { lee(k, d), pon(k, v) }: dónde se guarda. De cada preset: n = peldaño, j = alivio (__justo), s = peldaño desde el que bajar más ya no sirvió
  constructor(o) { this.o = o; this.M = o.lee('ritmo', {}) || {}; this.n = 0; this.justo = 0; this.nom = ''; this.suelo = ESCALERA.length - 1; this.nuevo(0); }
  nuevo(t) { this.t0 = t; this.c = 0; this.mal = 0; this.sF = 0; this.nF = 0; this.bien = 0; this.prueba = 0; this.antes = null; this.inutil = 0; this.util = this.n; this.atasco = 0; this.paz = 40; }
  get q() { return ESCALERA[this.n]; }
  // lo apuntado antes del 30-dic-2026 (sin v) es de cuando todo costaba más y se bajaba sin mirar si servía: se empieza más arriba
  preset(nom, t) { if (nom === this.nom) return; this.nom = nom; const m = this.M[nom], U = ESCALERA.length - 1; this.n = m ? Math.min(m.n, m.v ? U : 2) : 0; this.justo = m?.v ? m.j : 0; this.suelo = m?.v ? m.s ?? U : U; this.espera = 20; this.nuevo(t); this.calma = t + 1500; }   // el primer segundo y medio (arranque) no cuenta
  guarda() { const m = this.M[this.nom], v = { n: this.n, j: this.justo, s: this.suelo, v: 2 }; if (m && m.v && m.n === v.n && m.j === v.j && m.s === v.s) return; if (v.n || v.j) this.M[this.nom] = v; else delete this.M[this.nom]; const K = Object.keys(this.M); if (K.length > 300) delete this.M[K[0]]; this.o.pon('ritmo', this.M); }
  // un fotograma. t: hora (ms); dt: lo que ha tardado (ms); meta: fotogramas por segundo que se quieren. Devuelve true si ha cambiado algo
  paso(t, dt, meta) { if (t < this.calma || dt > 400) { this.t0 = t; this.c = 0; return false; } this.c++; const T = t - this.t0; if (T < 1000) return false;
    const fps = this.c * 1000 / T, k = fps / meta, U = ESCALERA.length - 1; this.fps = fps; this.t0 = t; this.c = 0; const n0 = this.n, j0 = this.justo;
    if (k < 0.9) { this.bien = 0; this.mal++; this.sF += fps; this.nF++; if (this.mal >= 2 || k < 0.6) { const F = this.sF / this.nF; this.mal = 0;
        if (this.prueba) { this.espera = Math.min(600, this.espera * 3); this.prueba = 0; if (this.proba === 'j') this.justo++; else this.n = Math.min(U, this.n + 1); this.antes = null; }   // la subida no aguantó: se vuelve y se tarda más en repetirla
        else { // ¿sirvió de algo bajar la última vez? Si dos veces no, el atasco no son los píxeles: se vuelve a la última nitidez que sí sirvió, no se baja más de ahí y se alivia al motor
          if (this.antes) { if (F < this.antes * 1.06) this.inutil++; else { this.inutil = 0; this.util = this.n; } }
          if (this.inutil >= 2) { this.n = this.suelo = this.util; this.inutil = 0; this.antes = null; if (this.justo < 2) this.justo++; }
          else if (this.n < this.suelo) { this.antes = F; this.n = Math.min(this.suelo, this.n + (k < 0.6 ? 2 : 1)); }
          else if (this.justo < 2) { this.justo++; this.antes = null; }
          else if (++this.atasco > this.paz) { this.atasco = 0; this.paz = Math.min(600, this.paz * 3); this.suelo = U; this.util = this.n; this.antes = null; } } } }   // nada sirve: se queda quieto, y de tarde en tarde se vuelve a mirar (el aparato se ha podido calentar)
    else { this.mal = this.sF = this.nF = 0; if (this.prueba && ++this.prueba > 6) this.prueba = 0; if (k > 0.96) this.bien++;
      if (this.bien >= this.espera && (this.n || this.justo)) { this.bien = 0; this.proba = this.justo && this.n < 3 ? 'j' : 'n'; if (this.proba === 'j') this.justo--; else this.n--; this.util = Math.min(this.util, this.n); this.prueba = 1; this.antes = null; } }
    if (this.n !== n0 || this.justo !== j0) { this.calma = t + 700; this.mal = this.sF = this.nF = 0; this.guarda(); return true; } return false; }
}
// ---------- lo que pasa de verdad en el aparato
const DIAS = 21 * 864e5;
export class Registro {
  constructor(o) { this.o = o; this.D = o.lee('rend', {}) || {}; const n = Date.now(); for (const k in this.D) if (n - this.D[k].d > DIAS) delete this.D[k]; this.v = null; this.gl = null; }
  // un fotograma de ese preset: dt ms desde el anterior, js ms de procesador, W×H y peldaño
  paso(nom, dt, js, W, H, n, j, meta) { if (dt > 1500) return; if (this.nom !== nom || !this.v) { this.cierra(); this.nom = nom; this.v = { f: 0, t: 0, js: 0, ti: 0, pe: 0, g: 0, gn: 0 }; this.sal = 40; } const v = this.v; if (this.sal-- > 0) return;   // los primeros son la carga del preset
    v.f++; v.t += dt; v.js += js; if (dt > 1000 / meta * 1.6) v.ti++; if (dt > v.pe) v.pe = dt; v.W = W; v.H = H; v.n = n; v.j = j; v.meta = meta; if (v.t > 20000) { this.cierra(); this.v = { f: 0, t: 0, js: 0, ti: 0, pe: 0, g: 0, gn: 0 }; } }
  // lo que tarda la gráfica: una marca cada tanto y se mira, sin esperar, cuándo la ha pasado (los contadores de verdad no existen en Chrome de Android)
  marca(gl, t) { if (this.s) { const e = gl.getSyncParameter(this.s, gl.SYNC_STATUS); if (e === gl.SIGNALED) { if (this.v) { this.v.g += t - this.ts; this.v.gn++; } gl.deleteSync(this.s); this.s = null; } else if (t - this.ts > 3000) { gl.deleteSync(this.s); this.s = null; } } else if (t - (this.ts || 0) > 700) { this.s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); this.ts = t; } }
  cierra() { const v = this.v; if (!v || v.t < 3000 || !this.nom) return; const a = this.D[this.nom], p = a && a.v === this.ver ? Math.min(a.s, 120) : 0, s = v.t / 1000, m = (x, y) => p ? (x * p + y * s) / (p + s) : y;
    this.D[this.nom] = { v: this.ver, d: Date.now(), s: red((a && a.v === this.ver ? a.s : 0) + s, 0), fps: red(m(a?.fps, v.f / s)), js: red(m(a?.js, v.js / v.f)), ti: red(m(a?.ti, v.ti / v.f * 100)), pe: Math.round(Math.max(p ? a.pe * 0.9 : 0, v.pe)), g: v.gn ? red(m(a?.g || v.g / v.gn, v.g / v.gn)) : a?.g || 0, W: v.W, H: v.H, n: v.n, j: v.j, m: v.meta };
    const K = Object.keys(this.D); if (K.length > 260) { K.sort((x, y) => this.D[x].d - this.D[y].d); for (const k of K.slice(0, K.length - 240)) delete this.D[k]; } this.o.pon('rend', this.D); this.v = null; }
  // de peor a mejor: los que no llegan y los que dan tirones
  peores() { return Object.entries(this.D).map(([k, q]) => ({ k, ...q, nota: q.fps / q.m - q.ti / 100 - q.n * 0.03 - q.j * 0.05 })).sort((a, b) => a.nota - b.nota); }
  informe(extra) { this.cierra(); const L = this.peores(); return ['LEA-FAR Visuals · rendimiento · ' + this.ver + ' · ' + new Date().toISOString().slice(0, 16), extra, 'preset | fotogramas/s (meta) | tirones % | peor ms | procesador ms | gráfica ms | tamaño | peldaño | alivio | segundos', ...L.map(q => [q.k, q.fps + ' (' + q.m + ')', q.ti, q.pe, q.js, q.g, q.W + '×' + q.H, q.n, q.j, q.s + (q.v === this.ver ? '' : ' · ' + q.v)].join(' | '))].join('\n'); }
}
