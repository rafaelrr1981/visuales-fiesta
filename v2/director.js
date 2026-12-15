// VISUALES 2 · DIRECTOR: escucha la canción entera, no solo el golpe. Dos piezas sin dependencias entre sí:
//  · Oido: del espectro saca tempo, pulso y en qué parte del tema se está: calma (sin bombo ni bajo), subida (tensión que crece),
//    hueco (el silencio justo antes), estallido (vuelve el bajo de golpe) y pleno (el baile). Todo es relativo a lo que ha sonado en
//    el último minuto, así que no depende del volumen, del micrófono ni de la sala.
//  · Director: convierte eso en intención (luz, cantidad, velocidad, cámara) y decide cuándo toca cambiar de preset.
// Se prueba sin navegador con tools/director/prueba.mjs (canciones con la estructura anotada).
const HZ = 50, N = 600, lim = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, db = p => 10 * Math.log10(p + 1e-12);
// percentiles con memoria que se borra sola (histograma de 1 dB)
class Cuantil { constructor(lo, hi, vida) { this.lo = lo; this.n = hi - lo; this.h = new Float32Array(this.n); this.vida = vida; this.s = 0; }
  mete(v, dt) { const f = Math.pow(0.5, dt / this.vida), i = lim(Math.round(v - this.lo), 0, this.n - 1); for (let k = 0; k < this.n; k++) this.h[k] *= f; this.h[i] += dt; this.s = this.s * f + dt; }
  saca(p) { let c = 0; const m = this.s * p; for (let k = 0; k < this.n; k++) { c += this.h[k]; if (c >= m) return this.lo + k + 0.5 - (c - m) / Math.max(this.h[k], 1e-9); } return this.lo + this.n; }
  olvida(f = 0.02) { for (let k = 0; k < this.n; k++) this.h[k] *= f; this.s *= f; } }
class Anillo { constructor(n = N) { this.a = new Float32Array(n); this.n = n; this.i = 0; this.c = 0; }
  mete(v) { this.a[this.i] = v; this.i = (this.i + 1) % this.n; if (this.c < this.n) this.c++; }
  hace(k) { return this.a[(this.i - 1 - k + 2 * this.n) % this.n]; }   // valor de hace k pasos
  max(k) { let m = -1e9; for (let j = 0, e = Math.min(k, this.c); j < e; j++) m = Math.max(m, this.hace(j)); return m; }
  min4() { let m = 1e9; for (let j = 0; j < 4; j++) m = Math.min(m, this.hace(j)); return m; }
  media(k, d = 0) { let s = 0, n = 0; for (let j = d, e = Math.min(d + k, this.c); j < e; j++) { s += this.hace(j); n++; } return n ? s / n : 0; } }
export const ESTADOS = { escucha: 'ESCUCHANDO', silencio: 'SILENCIO', calma: 'CALMA', subida: 'SUBIDA', hueco: 'AHORA…', estallido: 'ESTALLIDO', pleno: 'PLENO' };

export class Oido {
  constructor() { this.reset(); }
  reset() {
    this.t = 0; this.acc = 0; this.estado = 'escucha'; this.desde = 0; this.u = 0; this.I = 0.5; this.fuerza = 0; this.S = 0; this.rango = null; this.Lb = null; this.hist = null;
    this.low = new Anillo(); this.loud = new Anillo(); this.hi = new Anillo(); this.fl = new Anillo(); this.fa = new Anillo(); this.lp = new Anillo();
    this.qLow = new Cuantil(-120, 10, 35); this.qLoud = new Cuantil(-120, 10, 35); this.qFl = new Cuantil(0, 40, 35); this.qFa = new Cuantil(0, 40, 35);
    this.bpm = 0; this.conf = 0; this.confL = 0; this.fase = 0; this.pulso = 0; this.cand = null; this.evT = 0; this.sinBajo = 0; this.conBajo = 0; this.nSub = 0; this.nNoSub = 0; this.reb = 0; this.med = null; this.marca = 0; this.ver = null; this.loudS = -60; this.golpes = []; this.mudo = 0;
  }
  // sp: espectro en dB (AnalyserNode sin suavizar), sr: muestras por segundo, dt: segundos desde la última llamada
  oye(sp, sr, dt) {
    if (!this.rango || this.rango.sr !== sr || this.rango.n !== sp.length) { const B = 24, f = k => 40 * Math.pow(12000 / 40, k / B), b = x => Math.max(1, Math.min(sp.length - 1, Math.round(x / (sr / 2) * sp.length))); this.rango = { sr, n: sp.length, b: Array.from({ length: B }, (_, k) => { const a = b(f(k)), c = Math.max(a + 1, b(f(k + 1))); return [a, c, f(k)]; }) }; this.hist = this.rango.b.map(() => new Float32Array(4).fill(-100)); this.Lb = new Float32Array(B).fill(-100); }
    let pl = 0, pm = 0, ph = 0; this.rango.b.forEach(([a, c, f], k) => { let s = 0; for (let i = a; i < c; i++) s += Math.pow(10, sp[i] / 10); if (!(s >= 0)) s = 0; this.Lb[k] = db(s); if (f < 150) pl += s; else if (f < 2500) pm += s; else ph += s; });
    this.v = [db(pl), db(pl * 0.25 + pm + ph * 2), db(ph)]; this.acc += Math.min(dt, 0.25); while (this.acc >= 1 / HZ) { this.acc -= 1 / HZ; this.paso(); }
    return this;
  }
  paso() {
    const d = 1 / HZ; this.t += d; const [low, loud, hi] = this.v;
    // golpes: cuánto sube cada banda respecto a hace 40-60 ms
    let fl = 0, nl = 0, fa = 0; const B = this.rango.b; for (let k = 0; k < B.length; k++) { const h = this.hist[k], x = this.Lb[k], r = lim(x - Math.max(h[1], h[2]), 0, 14); h[3] = h[2]; h[2] = h[1]; h[1] = h[0]; h[0] = x; const viva = x > loud - 40 ? 1 : 0; fa += r * viva; if (B[k][2] < 150) { fl += x > loud - 26 ? r : 0; nl++; } }
    fl /= nl; fa /= B.length; this.low.mete(low); this.loud.mete(loud); this.hi.mete(hi); this.fl.mete(fl); this.fa.mete(fa);
    const lp = this.low.max(35); this.lp.mete(lp); this.loudS += (loud - this.loudS) * d / 0.8; if (this.t < 0.5) this.loudS = loud;
    const suena = loud > -92; this.mudo = suena && loud > this.qLoud.saca(0.9) - 34 ? 0 : this.mudo + d;
    if (suena) { this.qLow.mete(lp, d); this.qLoud.mete(this.loudS, d); this.qFl.mete(this.fl.max(60), d); this.qFa.mete(this.fa.max(60), d); }
    const refLow = this.qLow.saca(0.9), refLoud = this.qLoud.saca(0.9), refFl = Math.max(3.5, this.qFl.saca(0.75));
    this.ref = { refLow, refLoud, refFl, lp };
    const pega = this.fl.max(60) > refFl * 0.42;                       // ¿hay golpes de grave en el último 1,2 s?
    const bajoOn = lp > refLow - 5.5 && (pega || lp > refLow - 3), bajoOff = lp < refLow - 8.5 || !pega && lp < refLow - 4;
    if (bajoOff) { this.sinBajo += d; this.conBajo = 0; } else if (bajoOn) { this.conBajo += d; if (this.conBajo > 0.25) this.sinBajo = 0; }
    // intensidad continua: presencia del bajo, volumen y actividad, lenta
    const iL = lim((this.loudS - (refLoud - 13)) / 13), iB = bajoOff ? 0 : lim((lp - (refLow - 10)) / 9), iA = lim(this.fa.media(75) / Math.max(0.6, this.qFa.saca(0.6) * 0.42)), I = 0.42 * iB + 0.38 * iL + 0.2 * iA; this.I += (I - this.I) * d / (I > this.I ? 0.7 : 1.8);
    if (this.t - this.evT > 0.4) { this.evT = this.t; this.tempo(); this.tension(); }
    if (this.bpm) { const f0 = this.fase; this.fase += d * this.bpm / 60; if (this.fase >= 1) { this.fase -= 1; this.pulso++; } }
    this.decide(d, { low, loud, fl, lp, refLow, refLoud, refFl, bajoOn, bajoOff });
  }
  // tempo por autocorrelación de los golpes; el pulso se engancha al bombo
  tempo() {
    const n = Math.min(this.fa.c, 450); if (n < 200) return; const o = new Float32Array(n); let m = 0; for (let i = 0; i < n; i++) { o[n - 1 - i] = Math.min(this.fa.hace(i), 6) + 0.9 * Math.min(this.fl.hace(i), 10); m += o[n - 1 - i]; } m /= n; let e = 0; for (let i = 0; i < n; i++) { o[i] -= m; e += o[i] * o[i]; } if (e < 1) { this.conf *= 0.9; return; }
    const ac = this.ac ||= new Float32Array(340), M = Math.min(330, n - 60); for (let l = 10; l < M; l++) { let s = 0; for (let i = l; i < n; i++) s += o[i] * o[i - l]; ac[l] = s / e * n / (n - l); } const A = x => { const i = x | 0; return i + 1 < M ? ac[i] + (ac[i + 1] - ac[i]) * (x - i) : 0; };
    const nota = b => { const T = 60 / b * HZ; let s = 0, w = 0; for (const [k, p] of [[1, 1], [2, 0.8], [4, 0.9], [8, 0.5]]) if (k * T < M - 1) { s += p * A(k * T); w += p; } const q = Math.log2(b / 122); return [s / w * Math.exp(-0.5 * q * q / 0.45), A(T)]; };
    let best = [0, 0, 0]; for (let b = 72; b < 178; b += 0.5) { const [s] = nota(b); if (s > best[0]) best = [s, b]; } let bb = best[1]; for (let b = bb - 0.6; b <= bb + 0.6; b += 0.1) { const [s] = nota(b); if (s > best[0]) { best = [s, b]; bb = b; } }
    if (!best[1]) { this.conf *= 0.9; return; } const [, a1] = nota(bb), act = this.bpm ? nota(this.bpm)[0] : 0;
    if (!this.bpm || Math.abs(bb / this.bpm - 1) < 0.035) { this.bpm = this.bpm ? this.bpm + (bb - this.bpm) * 0.3 : bb; this.cand = null; } else if (best[0] > act * 1.12) { if (this.cand && Math.abs(bb / this.cand[0] - 1) < 0.03) { if (++this.cand[1] >= 5) { this.bpm = bb; this.cand = null; } } else this.cand = [bb, 1]; }
    this.conf += (lim(a1 * 1.3) - this.conf) * 0.35;
    { const z = Math.min(this.fl.c, 400), L = Math.round(60 / this.bpm * HZ), me = this.fl.media(z); let a = 0, c = 0, g = 0; for (let i = 0; i < z; i++) { const p = this.fl.hace(i) - me; c += p * p; if (i + 4 * L + 1 < z) { a += p * Math.max(this.fl.hace(i + 4 * L - 1), this.fl.hace(i + 4 * L), this.fl.hace(i + 4 * L + 1)) - p * me; g += p * p; } } this.confL = g > 1 ? lim(a / g) : 0; }   // regularidad del bombo
    // fase: el peine que más golpes de grave recoge
    const T = 60 / this.bpm * HZ, fuerte = this.conBajo > 1, src = fuerte ? this.fl : this.fa; let bf = [-1, 0]; for (let p = 0; p < T; p++) { let s = 0; for (let k = 0; k < 8; k++) { const x = p + k * T; if (x < src.c - 2) s += (Math.min(9, src.hace(x | 0)) + 0.5 * Math.min(9, src.hace((x | 0) + 1))) * (1 - k * 0.07); } if (s > bf[0]) bf = [s, p]; }
    if (this.conf > 0.12) { let err = (bf[1] / T) % 1 - this.fase; err -= Math.round(err); this.fase += err * (this.enganche ? 0.3 : 1); this.enganche = true; if (this.fase < 0) { this.fase += 1; this.pulso--; } else if (this.fase >= 1) { this.fase -= 1; this.pulso++; } }
  }
  // tensión: agudos, volumen y redobles creciendo durante segundos
  tension() {
    const pen = (A, seg) => { const n = seg * 2; let sx = 0, sy = 0, sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { const x = -i * 0.5, y = A.media(25, i * 25); sx += x; sy += y; sxy += x * y; sxx += x * x; } return (n * sxy - sx * sy) / (n * sxx - sx * sx); };
    if (this.fa.c < 430) return; const ph = pen(this.hi, 8), pv = pen(this.loud, 8), r0 = this.fa.media(125), r1 = this.fa.media(175, 250), ra = r0 / Math.max(0.25, r1);
    const pq = pen(this.loud, 5), S = 0.8 * lim((ra - 1.25) / 0.35) + 0.38 * lim(ph) + 0.38 * lim(Math.max(pv, pq) / 0.9) - (pq < -1 && ra < 1.25 ? 0.4 : 0); this.S += (S - this.S) * 0.35;
  }
  pon(e) { if (e === this.estado) return; this.antes = this.estado; this.estado = e; this.desde = this.t; this.cambio = { de: this.antes, a: e, t: this.t }; }
  // prev: adónde volver si resulta que solo era un golpe suelto
  estalla(f, prev) { this.fuerza = lim(f); this.ver = prev ? { t: this.t, n: 1, u: this.t } : null; this.prev = prev; this.pon('estallido'); this.pulso = 0; this.fase = 0.04; this.hubo = 0; this.u = 0; this.sinBajo = 0; this.sal = 0; }
  decide(d, x) {
    const E = this.estado, T = this.t - this.desde, beat = this.bpm ? 60 / this.bpm : 0.5;
    if (this.mudo > 1.5) { this.pon('silencio'); this.u = 0; return; }
    if (E === 'silencio') { if (this.mudo === 0) { this.pon('escucha'); this.marca = this.t; } return; }
    if (E === 'escucha' && T <= 5 && !(this.low.max(4) > x.refLow + 6 && this.t > 3)) return;
    if (E === 'escucha') { if (T > 5) this.pon(this.sinBajo > 1.2 || this.qFl.saca(0.75) < 2.2 ? 'calma' : 'pleno'); return; }
    // entra un grave mucho más fuerte que todo lo anterior (la introducción ha terminado), se esté donde se esté
    if (x.fl > x.refFl * 0.42 && this.low.max(4) > x.refLow + 6 && this.t > 3 && this.t - (this.salto || -99) > 8 && E !== 'estallido') { this.salto = this.t; return this.estalla(0.7); }
    // ---- estallido: golpe de grave fuerte después de un rato sin él
    const falta = this.sinBajo, golpe = x.fl > x.refFl * 0.42 && this.low.max(4) > x.refLow - 5;
    if (E === 'calma' || E === 'subida' || E === 'hueco') {
      this.hubo = Math.max(this.hubo || 0, falta);
      if (golpe && this.hubo > 2.4 && T > 0.15) { const u = this.u; this.prev = { e: E === 'hueco' ? 'subida' : E, desde: this.desde }; this.fuerza = lim(0.45 + 0.3 * lim((this.hubo - 3) / 12) + 0.45 * u + (E === 'hueco' ? 0.15 : 0)); this.estalla(this.fuerza, this.prev); return; }
      if (this.conBajo > 0.9 && T > 1) return this.hubo > 2.4 ? this.estalla(0.45) : this.pon('pleno');   // el bajo ha vuelto sin golpe claro
    } else this.hubo = 0;
    if (E === 'estallido') {
      // ¿de verdad ha vuelto el ritmo? Si tras dos tiempos y medio no hay más golpes, era un golpe suelto
      const V = this.ver; if (V) { if (x.fl > x.refFl * 0.36 && this.t - V.u > 0.16) { V.n++; V.u = this.t; } if (this.t - V.t > Math.max(1.5, beat * 3.2)) { this.ver = null; if (V.n < 3 && !(x.lp > x.refLow - 4 && this.loud.media(40) > x.refLoud - 6)) { this.pon(this.prev.e); this.desde = this.prev.desde; this.falso = this.t; return; } } }
      if (!this.ver && falta > 2.2) return this.pon('calma'); if (T > Math.max(9, beat * 32)) this.pon('pleno'); return; }
    // canción nueva más floja: si bajo mínimos hay un bombo regular durante un rato, ese es el nuevo «normal»
    if (E === 'calma' || E === 'subida') { const p = this.fl.max(150); this.reb = this.confL > 0.3 && p > 4 && x.lp > this.loudS - 6 && this.S < 0.4 ? this.reb + d : Math.max(0, this.reb - 2 * d);
      if (this.reb > 5.5) { this.reb = 0; for (const Q of [this.qLow, this.qLoud, this.qFl, this.qFa]) Q.olvida(); for (let i = 0; i < 200; i++) { this.qLow.mete(this.lp.hace(i), d); this.qFl.mete(p, d); this.qLoud.mete(this.loud.hace(i), d); this.qFa.mete(this.fa.hace(i), d); } this.sinBajo = 0; return this.pon('pleno'); } } else this.reb = 0;
    // ---- sin bajo: calma, subida y hueco
    if (E === 'pleno') {
      if (falta > 1.3 && this.loudS < x.refLoud - 3 || falta > 3.2) { this.pon('calma'); this.u = 0; this.l0 = this.loudS; return; }
      // sube el volumen de golpe con el bajo ya puesto (un estribillo)
      const s = this.loud.media(20), a = this.loud.media(250, 60); this.sal = s - a > 4 && this.loudS > x.refLoud - 3 ? (this.sal || 0) + d : 0; if (this.sal > 0.45 && T > 8) { this.sal = 0; this.estalla(lim(0.35 + (s - a - 4) * 0.05)); } 
      return; }
    if (E === 'calma') {
      this.nSub = this.S > 0.5 ? this.nSub + d : Math.max(0, this.nSub - 2 * d); if (this.nSub > 1.4 && T > 3) { this.nSub = 0; this.u = 0; this.picoS = 0; this.l0 = this.loudS; this.pon('subida'); return; }
      return; }
    if (E === 'subida') {
      const lt = 1 - Math.exp(-T / 7), ll = lim((this.loudS - this.l0) / Math.max(3, x.refLoud - this.l0)); this.u = Math.max(this.u, lim(0.55 * lt + 0.45 * ll));
      this.nNoSub = this.S < 0.1 ? this.nNoSub + d : 0; if (this.nNoSub > 3.5 || T > 45) { this.nNoSub = 0; this.u = 0; return this.pon('calma'); }
      this.picoS = Math.max(this.picoS || 0, this.S); if (T > 3 && this.picoS > 0.65 && this.loud.max(5) < this.loudS - 11 && this.loudS > x.refLoud - 9) this.pon('hueco'); return; }
    if (E === 'hueco') { if (this.loud.min4() > this.loudS + 4 && T > 0.4) { const u = this.u; this.pon('subida'); this.u = u; } else if (T > 2.6) this.pon('calma'); }
  }
}

// Intención: lo que el director quiere de la imagen. 1 = el preset tal cual. Las subidas son rápidas y las bajadas lentas
const META = {   // [valor, segundos en llegar]
  escucha: () => ({ luz: [1, 1.5], dens: [1, 1.5], vel: [1, 1.5], zoom: [1, 2], negro: [0, 1.5], tunel: [0, 1] }),
  silencio: () => ({ luz: [0.6, 2], dens: [0.35, 2], vel: [0.4, 2], zoom: [1, 3], negro: [0.1, 2], tunel: [0, 1] }),
  // calma: se apaga un poco, queda lo esencial y la cámara entra muy despacio. Deja sitio para lo que viene
  calma: T => ({ luz: [0.8, 1.8], dens: [0.4, 2], vel: [0.55, 1.8], zoom: [1 + 0.1 * (1 - Math.exp(-T / 14)), 1.5], negro: [0.09, 2], tunel: [0, 1.5] }),
  // subida: todo se aprieta hacia el centro y se acelera con la tensión
  subida: (T, u) => ({ luz: [0.82 + 0.16 * u, 0.6], dens: [0.45 + 0.6 * u, 0.8], vel: [0.7 + 0.8 * u, 0.6], zoom: [1.07 + 0.25 * Math.pow(u, 1.6), 0.7], negro: [0.09 * (1 - u), 0.8], tunel: [0.6 * u, 0.6] }),
  // hueco: la canción se calla, la imagen también
  hueco: () => ({ luz: [0.2, 0.07], dens: [0.2, 0.3], vel: [0.12, 0.08], zoom: [1.36, 0.5], negro: [0.02, 0.3], tunel: [0.9, 0.2] }),
  // estallido: se abre de golpe y se va asentando. Es un solo destello de luz, nunca un parpadeo
  estallido: (T, u, f) => ({ luz: [1 + 0.5 * f * Math.exp(-T / 1.1), 0.05], dens: [1, 0.06], vel: [1 + 0.65 * f * Math.exp(-T / 5), 0.06], zoom: [1 + 0.02 * f * Math.exp(-T / 6), 0.14], negro: [0, 0.05], tunel: [0, 0.08] }),
  pleno: (T, u, f, I, p) => ({ luz: [0.92 + 0.1 * I, 1], dens: [0.75 + 0.25 * I, 1.2], vel: [0.85 + 0.2 * I, 1], zoom: [1 + 0.035 * (0.5 - 0.5 * Math.cos(p * Math.PI / 32)), 1], negro: [0, 1], tunel: [0, 1] }),
};
export class Director {
  constructor() { this.o = { luz: 1, dens: 1, vel: 1, zoom: 1, negro: 0, tunel: 0, giro: 0 }; this.ult = -99; this.pulso0 = 0; this.est = ''; this.mir = 0; this.vistos = []; this.fams = []; }
  paso(oi, dt, fuerza = 1, on = true) {
    const M = on ? META[oi.estado](oi.t - oi.desde, oi.u, oi.fuerza, oi.I, oi.pulso + oi.fase) : META.escucha(), o = this.o;
    for (const k in M) { const [v, s] = M[k], n = k === 'negro' || k === 'tunel' ? 0 : 1, q = n + (v - n) * (on ? fuerza : 0); o[k] += (q - o[k]) * (1 - Math.exp(-dt / Math.max(0.02, s * 0.45))); }
    o.luz = lim(o.luz, 0.02, 1.8); o.dens = lim(o.dens, 0.05, 1.2); o.vel = lim(o.vel, 0.05, 1.8); o.zoom = lim(o.zoom, 1, 1.6);
    this.mir += dt; o.giro = Math.sin(this.mir * 0.19) * Math.min(0.03, (o.zoom - 1) * 0.28);   // ladeo: solo lo que el zoom deja sin enseñar los bordes
    return o;
  }
  // ¿toca cambiar de preset? En el golpe de un estallido, al asentarse una calma o cada tantos compases al empezar una frase
  toca(oi, compases = 32) {
    const T = oi.t - oi.desde, hace = oi.t - this.ult, nuevo = this.est !== oi.estado; if (nuevo) { this.est = oi.estado; this.hecho = false; }
    const inicio = oi.pulso !== this.pul && oi.pulso % 16 === 0; this.pul = oi.pulso; let r = null;
    if (oi.estado === 'estallido' && nuevo && hace > 9) r = 'estallido';
    else if (oi.estado === 'calma' && !this.hecho && T > 3 && hace > 20) r = 'calma';
    else if (oi.estado === 'pleno' && hace > (oi.bpm ? compases * 240 / oi.bpm : compases * 2) && (inicio || oi.conf < 0.15)) r = 'frase';
    return r;
  }
  // falta poco para un cambio de frase: momento de preparar el siguiente
  cerca(oi, compases = 32) { return oi.estado === 'pleno' && oi.t - this.ult > (oi.bpm ? (compases - 4) * 240 / oi.bpm : compases * 2 - 8); }
  cambiado(oi, nombre, fam) { this.ult = oi.t; this.hecho = true; this.vistos.push(nombre); if (this.vistos.length > 14) this.vistos.shift(); this.fams.push(fam); if (this.fams.length > 3) this.fams.shift(); }
  // lista: [{ nombre, fam, vista, e (energía 0-1), fav }]. Al azar, pero con criterio: energía del momento, favoritos, sin repetir
  elige(lista, tipo, azar = Math.random, vista = null) {
    const meta = { calma: 0.18, estallido: 0.86, frase: 0.62 }[tipo] ?? 0.6, n = lista.length, rec = this.vistos.slice(-Math.min(14, Math.floor(n * 0.6)));
    const W = lista.map(p => { const d = (p.e - meta) / 0.2; return (Math.exp(-0.5 * d * d) + 0.02) * (p.fav ? 2.2 : 1) * (rec.includes(p.nombre) ? 0 : 1) * (this.fams.includes(p.fam) ? 0.3 : 1) * (p.vista === vista ? 0.5 : 1); }); let s = W.reduce((a, b) => a + b, 0); if (!(s > 0)) return null;
    s *= azar(); for (let i = 0; i < n; i++) { s -= W[i]; if (s <= 0) return lista[i]; } return lista[n - 1];
  }
}
