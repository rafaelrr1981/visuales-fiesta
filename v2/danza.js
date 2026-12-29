// VISUALES 2 · DANZA: los bailes de Gente bailando (bailarines grabados de AIST++, Google, CC BY 4.0) puestos en el cuerpo de Google (Cuerpo 3D), sin cámara ni detector.
// El baile se calcula con el esqueleto de siempre (Baila, en gente.js) y sale como los 33 puntos que da la cámara: la marioneta (marioneta.js) no nota la diferencia.
// Todo va en golpes: Compas da el pulso y se elige la coreografía cuyo tempo quede más cerca del de la canción.
import { cargaGente, datosGente, cogeGente, dejaGente, Baila, Gente } from './gente.js';
import { Compas } from './trazo.js';
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gira = (q, i, v) => { const a = q[i], b = q[i + 1], c = q[i + 2], w = q[i + 3], [x, y, z] = v, tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); return [x + w * tx + b * tz - c * ty, y + w * ty + c * tx - a * tz, z + w * tz + a * ty - b * tx]; };
// punto de la cámara ← hueso del bailarín: hombros, codos, muñecas, caderas, rodillas y tobillos
const PUNTO = [[11, 7], [13, 8], [15, 9], [12, 11], [14, 12], [16, 13], [23, 14], [25, 15], [27, 16], [24, 18], [26, 19], [28, 20]];
export class Danza {
  constructor(sem = 11) { cogeGente(); this.r = azar(sem); this.co = new Compas(); this.E = .55; this.g = 0; this.W = Array.from({ length: 33 }, () => [0, 0, 0]); cargaGente().then(() => { this.ya = true; }).catch(e => console.warn('Danza', e)); }
  // modo: 0 coreografías largas · 1 bucles de fiesta. K = [izquierda, arriba, frente] del cuerpo. Devuelve los puntos en metros, o null mientras carga
  paso(t, lv, K, op = {}) { const D = datosGente(); if (!this.ya || !D) return null; const co = this.co, dt = lim(t - (this.lt ?? t), 0, .1); this.lt = t; co.paso(t, lv, op.vel ?? 1); const g = co.fase / 4;
    const e = co.musica ? lim(co.b[0] * .55 + co.b[1] * .4 + co.b[2] * .35) : .55; this.eM = Math.max((this.eM ?? .6) * Math.exp(-dt / 40), e, .35); const en = co.musica ? lim(e / this.eM) : .55; this.E += (en - this.E) * (1 - Math.exp(-dt * (en > this.E ? 1.6 : .5)));
    if (!this.b) { const q = Math.max(0, D.gente.findIndex(p => p.n === 'Vega')); this.b = new Baila({ x: 0, z: 0, yaw: 0, esc: 1, quien: q, lod: 0, papel: 'solo' }, this.r); this.b.ret = 0; }
    const b = this.b, modo = op.modo | 0; if (!b.c || g >= b.fin || g < b.g0 - 1 || modo !== this.modo) { this.modo = modo; this.elige(D, b, g, modo); }
    b.mueve(g, this.E, dt, co.per, 0, 1); const P = b.P, G = b.G, H = D.gente[b.quien].H, W = this.W, pon = (i, x, y, z) => { x *= .1; y *= .1; z *= .1; const w = W[i]; for (let k = 0; k < 3; k++) w[k] = K[0][k] * x + K[1][k] * y + K[2][k] * z; };
    const o = [P[0], P[1], P[2]], de = h => [P[h * 3] - o[0], P[h * 3 + 1] - o[1], P[h * 3 + 2] - o[2]], mas = (h, v) => { const a = de(h), c = gira(G, h * 4, v); return [a[0] + c[0], a[1] + c[1], a[2] + c[2]]; };
    for (const [i, h] of PUNTO) pon(i, ...de(h));
    // cabeza: orejas y nariz; pies: talón y punta; manos: el canto y el índice (el eje por el que se cierran los dedos)
    pon(0, ...mas(5, [0, .55, 1.15])); pon(7, ...mas(5, [.75, .75, .05])); pon(8, ...mas(5, [-.75, .75, .05]));
    for (const [tl, tp, h] of [[29, 31, 16], [30, 32, 20]]) { const f = [H[(h + 1) * 3] - H[h * 3], 0, H[(h + 1) * 3 + 2] - H[h * 3 + 2]], l = Math.hypot(f[0], f[2]) || 1, a = mas(h, [-f[0] / l * .45, 0, -f[2] / l * .45]), c = mas(h, [f[0] / l * 1.4, 0, f[2] / l * 1.4]); pon(tl, ...a); pon(tp, ...c); }
    [[17, 19, 9, 23, 22], [18, 20, 13, 26, 25]].forEach(([me, ind, m, d, pu], k) => { const ej = D.gente[b.quien].eje[k], r = [H[d * 3] - H[m * 3], H[d * 3 + 1] - H[m * 3 + 1], H[d * 3 + 2] - H[m * 3 + 2]], th = [H[pu * 3] - H[m * 3], H[pu * 3 + 1] - H[m * 3 + 1], H[pu * 3 + 2] - H[m * 3 + 2]], s = ej[0] * th[0] + ej[1] * th[1] + ej[2] * th[2] > 0 ? .35 : -.35;
      pon(ind, ...mas(m, [r[0] + ej[0] * s, r[1] + ej[1] * s, r[2] + ej[2] * s])); pon(me, ...mas(m, [r[0] - ej[0] * s, r[1] - ej[1] * s, r[2] - ej[2] * s])); });
    // cuánto se levanta del suelo (los saltos) y por dónde anda
    const bajo = Math.min(P[17 * 3 + 1], P[21 * 3 + 1], P[16 * 3 + 1] - .75, P[20 * 3 + 1] - .75); this.piso = this.piso === undefined ? bajo : Math.min(this.piso + dt * .12, bajo); this.salto = lim((bajo - this.piso) * .1 - .03, 0, .5); this.x = P[0] * .1; this.z = P[2] * .1; return W; }
  elige(D, b, g, modo) { if (modo === 1) { b.papel = ''; Gente.prototype.elige.call(this, b, this.E, g); return; }
    const bpm = 60 / this.co.per, V = D.bailes.filter(c => !c.l).map(c => { let m = 1; while (bpm / c.bpm * m > 1.42) m /= 2; while (bpm / c.bpm * m < .66) m *= 2; return [c, m, Math.exp(-((Math.log2(bpm / c.bpm * m) / .4) ** 2)) * (this.vistos?.includes(c.n) ? .05 : 1)]; });
    let s = 0; for (const v of V) s += v[2]; let k = this.r() * s, e = V[0]; for (const v of V) { k -= v[2]; if (k <= 0) { e = v; break; } } (this.vistos ||= []).push(e[0].n); if (this.vistos.length > 5) this.vistos.shift(); b.pon(e[0], Math.floor(g), this.r() < .5 ? 1 : 0, 0); b.mu = e[1]; b.fin = Math.floor(g) + Math.max(8, Math.floor(e[0].g / e[1]) - 1); }
  cierra() { dejaGente(); this.b = null; }
}
