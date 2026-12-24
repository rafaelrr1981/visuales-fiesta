// MATERIA · RITMO: cuánto aguanta este aparato. El gobernador (la calidad en marcha) y la medición.
// Un fotograma cuesta F · res² + k · granos. Medido en un S23 Ultra a tope (23-dic-2026), a 1080p: F ≈ 8 ms y k ≈ 1,3 ms cada 100 mil granos. Bajar la
// resolución un 18 % libra lo mismo que quitar 200 mil granos y casi no se nota: por eso la escalera baja antes la resolución que los granos.
export const ESCALERA = [[1, 1], [0.9, 1], [0.82, 1], [0.82, 0.8], [0.75, 0.66], [0.75, 0.5], [0.67, 0.4], [0.6, 0.3]], POCOS = 140000;
const LENTO = 21, VENTANA = 1500;   // ms: a partir de ahí, a un fotograma de 60 por segundo se le ha pasado su sitio
export class Ritmo {
  // nivel: el último que fue bien en este aparato
  constructor(nivel = 0, avisa = () => {}) { this.nivel = Math.max(0, Math.min(ESCALERA.length - 1, nivel | 0)); this.avisa = avisa; this.tot = 0; this.n = 0; this.res = ESCALERA[this.nivel][0]; this.techo = -1; this.castigo = 30000; this.lento = LENTO; this.reloj = 0; this.subio = -1e9; this.olvida(); }
  olvida() { this.t = this.c = this.malos = 0; this.bien = 0; }
  de(k) { const [r, f] = ESCALERA[k]; return [r, Math.max(Math.min(this.tot, POCOS), Math.round(this.tot * f))]; }
  // lento: a partir de cuántos ms un fotograma llega tarde (21 para 60 por segundo; en un paseo, 38: importan más las formas)
  // granos que pide el usuario: se conserva el nivel y se reparte de nuevo
  pide(tot) { this.tot = tot; [this.res, this.n] = this.de(this.nivel); this.olvida(); }
  pon(k) { this.nivel = Math.max(0, Math.min(ESCALERA.length - 1, k)); [this.res, this.n] = this.de(this.nivel); this.olvida(); }
  // cada fotograma, con lo que ha tardado (ms). Cuenta los que llegan tarde, no la media: 54 por segundo de media se ven a tirones
  cuadro(ms) {
    this.reloj += ms; this.t += ms; this.c++; if (ms > this.lento) this.malos++; if (this.t < VENTANA || this.c < 12) return; const q = this.malos / this.c, ult = ESCALERA.length - 1; this.fps = this.c / this.t * 1000; this.lentos = q; this.t = this.c = this.malos = 0;
    if (q > 0.2) { this.bien = 0; if (this.nivel >= ult) return; if (this.reloj - this.subio < 9000) { this.techo = this.nivel; this.hasta = this.reloj + this.castigo; this.castigo = Math.min(600000, this.castigo * 2); } const [r, n] = this.de(this.nivel = Math.min(ult, this.nivel + (q > 0.7 ? 2 : 1))); this.res = Math.min(this.res, r); this.n = Math.min(this.n, n); this.avisa(this.nivel); }
    else if (q < 0.04) { this.bien += VENTANA; if (this.bien === VENTANA * 6) this.avisa(this.nivel); if (this.bien < VENTANA * 6 || !this.nivel) return; if (this.nivel - 1 <= this.techo && this.reloj < this.hasta) return; this.subio = this.reloj; this.pon(this.nivel - 1); }
    else this.bien = 0;
  }
}
// ---- medición ----
// Dos trampas que falseaban la primera: el móvil baja la velocidad de la gráfica si la ve ociosa (y se empezaba por lo ligero), y se esperaba a la
// gráfica en cada fotograma. Ahora se calienta antes, se va de más a menos, los fotogramas van en tandas y manda la recta que mejor encaja con todos.
// o: dibuja(granos, res), espera() (bloquea hasta que acabe la gráfica), tope (granos), para(), dice(granos, 0-1)
const cede = () => new Promise(r => setTimeout(r, 0)), pinta = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))), mediana = a => a.sort((x, y) => x - y)[a.length >> 1];
export async function mideAparato(o) {
  const tanda = async (n, res, ms, minimo = 3) => { const L = [], t0 = performance.now(); let N = 4; while (performance.now() - t0 < ms || L.length < minimo) { const a = performance.now(); for (let i = 0; i < N; i++) o.dibuja(n, res); o.espera(); const d = performance.now() - a; L.push(d / N); N = Math.max(1, Math.min(8, Math.round(70 / (d / N)))); if (performance.now() - t0 > 6000 || o.para()) break; await cede(); } return mediana(L); };
  const NIV = [2.5e6, 1.8e6, 1.2e6, 800e3, 500e3, 300e3, 150e3].filter(n => n <= o.tope); o.dice(0, 0); await pinta(); const pre = await tanda(500e3, 1, 1800); if (o.para()) return null;
  const van = NIV.filter(n => n <= 5e5 || pre * (0.4 + 0.6 * n / 5e5) < 90), R = []; for (let i = 0; i < van.length; i++) { o.dice(van[i], (i + 1) / (van.length + 3)); await pinta(); await tanda(van[i], 1, 250, 2); R.push([van[i], await tanda(van[i], 1, 700)]); if (o.para()) return null; }
  o.dice(500e3, 0.95); await pinta(); await tanda(500e3, 1, 200, 2); const a = await tanda(500e3, 1, 600), b = await tanda(500e3, 0.75, 700); if (o.para()) return null; R.sort((x, y) => x[0] - y[0]); return { R, ...recta(R), pix: Math.max(0, (a - b) / (1 - 0.75 * 0.75)) };
}
// recta que aguanta puntos sueltos malos: mediana de las pendientes (Theil-Sen) y mediana de lo que sobra
export function recta(R) { const P = []; for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) P.push((R[j][1] - R[i][1]) / (R[j][0] - R[i][0])); const k = Math.max(1e-7, P.length ? mediana(P) : 1e-5); return { k, F: Math.max(0, mediana(R.map(([n, t]) => t - k * n))) }; }
// granos que caben en ms, a una resolución
export const caben = (m, ms, res = 1) => Math.max(0, (ms - m.F + Math.min(m.F, m.pix) * (1 - res * res)) / m.k);
// primer peldaño que cabe en 60 por segundo con esos granos
export const peldano = (m, tot, ms = 14) => { const k = ESCALERA.findIndex(([r, f]) => caben(m, ms, r) >= Math.max(Math.min(tot, POCOS), tot * f)); return k < 0 ? ESCALERA.length - 1 : k; };
