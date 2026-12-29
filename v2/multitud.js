// VISUALES 2 · DOBLE · LA MULTITUD: seis maneras de multiplicar la cabeza (lo pidió el usuario, 29-dic-2026: «que no siempre aparezca solo la cabeza»). La dibuja doble.js; aquí se decide dónde va cada una y con qué detalle.
// Todas son la misma malla que ya está en la gráfica, repetida (instancias): una cabeza más cuesta 48 números, no otra cabeza. Cada una tiene su sitio, tamaño, giro, materia, color y retraso (tu gesto le llega más tarde).
// Escenas: 1 se divide · 2 de lado a lado · 3 espejo infinito · 4 túnel · 5 corro · 6 muro · 7 la música elige. Una escena nueva = una función en FORMA (sitio de la cabeza i en este instante) y su nombre en presets.js.
// Todo se mide en metros delante de la cámara. D = a qué distancia una cabeza ocupa media pantalla; hx, hy = media pantalla a esa distancia.
import { lim, mez } from './trazo.js';

const TAU = 6.283185307, h = (i, s) => { const x = Math.sin(i * 12.9898 + s * 78.233 + 1.7) * 43758.5453; return x - Math.floor(x); }, fr = x => x - Math.floor(x), sua = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const ALTO = 0.34, PIV = 0.03, TOPE = 60, OLAS = 5;   // alto de la cabeza con su busto (m), por dónde gira, cuántas como mucho y cuántos retrasos distintos
const COMP = [[0, 1, 4], [1, 2, 0], [2, 1, 4], [3, 2, 1], [4, 0, 2], [5, 1, 2]];   // con qué otras dos materias combina cada una

// o: x, y, z (z hacia el fondo, positiva), s tamaño, ya, pi, ro giro, id quién es (cambia al dar la vuelta), w en qué momento le llega la ola (0-1), l luz, v si está (0-1)
const FORMA = {
  0(i, n, Z, o) { o.x = Z.C[0]; o.y = Z.C[1]; o.z = Z.C[2]; o.s = 0.3; o.v = 0; },
  // 1 · de una salen dos, de dos cuatro… El nivel lo pone la energía. Cada cabeza nace en la que la parte
  1(i, n, Z, o) { const S = Z.div(i); o.x = S.x; o.y = S.y; o.z = S.z; o.v = S.v; o.w = i ? (Math.log2(i) | 0) / 5 : 0; o.ya = Math.sin(Z.u * 0.7 + i * 1.3) * 0.22 + lim(S.vx * 0.5, -0.8, 0.8); o.ro = -lim(S.vx * 0.3, -0.4, 0.4); o.ex = 1 + lim(Math.abs(S.vx) * 0.5, 0, 0.5); o.ey = 1 + lim(Math.abs(S.vy) * 0.5, 0, 0.5); },
  // 2 · carriles a varias distancias, cada uno en un sentido. Van mirando a donde van y, al cruzar por delante, se giran a mirarte. De vez en cuando pasa una enorme por abajo
  2(i, n, Z, o) { const { D, hx, hy, u } = Z;
    if (n > 7 && i === n - 1) { const q = u * 0.045 + 0.3, f = fr(q), c = Math.floor(q), dir = c & 1 ? 1 : -1, z = D * 0.6, X = hx * 0.6 + 0.26; o.x = dir * (f * 2 - 1) * X * 1.8; o.z = z; o.y = -hy * 0.6 * 0.95; o.ya = dir * 1.1 * sua(0.1, 0.8, Math.abs(f * 2 - 1)); o.id = 900 + c; o.w = 0; return; }
    const car = Z.a > 1.15 ? 3 : 5, l = i % car, k = Math.floor(i / car), m = Math.max(1, Math.floor((n - (n > 7 ? 2 : 1) - l) / car) + 1), d = D * (1.18 + 0.36 * ((l * 2 + 1) % car)), X = hx * d / D + 0.2, dir = l & 1 ? 1 : -1, q = k / m + h(l, 1) + (k % 2 ? 0.18 / m : 0) + u * 0.075 * (0.7 + 0.6 * h(l, 3)) / X, p = fr(q), a = Math.abs(p * 2 - 1);
    o.x = dir * (p * 2 - 1) * X; o.z = d; o.y = ((l + 0.5) / car * 2 - 1) * hy * d / D * 0.8 - 0.02 + 0.018 * Math.sin(u * 2.1 + i * 1.7) + 0.02 * Z.g * (i & 1 ? 1 : -1); o.ya = dir * 1.25 * sua(0.12, 0.8, a); o.ro = -dir * 0.06 * Math.sin(u * 2.1 + i); o.id = i + 61 * Math.floor(q); o.w = p; o.l = 1 / (1 + 0.45 * (d / D - 1.18)); },
  // 3 · espejos enfrentados: marcos de cabezas iguales, uno dentro de otro hasta el fondo; las de arriba, del revés, como reflejadas en el techo. Se avanza sin fin y el pasillo se retuerce
  3(i, n, Z, o) { const { D, hx, hy, u } = Z, m = 6, an = Z.a > 1, c = i % m, r = Math.floor(i / m), nf = Math.ceil(n / m), ad = u * 0.40, f = r + 1 - fr(ad), fi = r + Math.floor(ad), z = D * (0.40 + 0.50 * f), X = Math.max(hx * 0.93, 0.21), Y = Math.max(hy * (Z.a > 1 ? 0.95 : 0.82), 0.33), lado = c < (an ? 2 : 4), sg = c & 1 ? 1 : -1, k = Math.sin(u * 0.17), gi = (z - D) * 0.34 * Math.sin(u * 0.23 + 0.6), x0 = lado ? sg * X : an ? sg * X * 0.42 : 0, y0 = lado ? an ? 0 : (c < 2 ? 0.40 : -0.40) * Y : (an ? c < 4 : c === 4) ? Y : -Y, cg = Math.cos(gi), se = Math.sin(gi);
    o.x = cg * x0 - se * y0 + (z - D) * 0.20 * k; o.y = se * x0 + cg * y0 - 0.02 + (z - D) * 0.09 * Math.sin(u * 0.131 + 1); o.z = z; o.ya = lado ? -sg * 0.42 : 0; o.ro = gi + (!lado && y0 > 0 ? Math.PI : 0); o.id = fi; o.w = lim(f / nf); o.l = Math.exp(-Math.max(0, z - D) * 0.40); o.v = sua(0, 1, nf - f + 0.02) * sua(0.42, 0.60, z / D); o.igual = 1; },
  // 4 · vienen del fondo en espiral y te pasan por los lados, mirándote. El golpe acelera
  4(i, n, Z, o) { const { D, hx, hy, u } = Z, q = i / n + u * 0.085, p = fr(q), c = Math.floor(q), id = i + c * n, zf = 5.4, zn = D * 0.34, z = zf - p * (zf - zn), an = i * TAU * 2 / 5 + i * 0.21 + u * 0.16, X = Math.max(hx * 0.98, 0.24), Y = Math.max(hy * 0.86, 0.26);
    o.x = X * Math.cos(an); o.y = Y * Math.sin(an) - 0.02; o.z = z; const m = Math.hypot(o.x, o.y, z); o.ya = -Math.atan2(o.x, z) * 0.9; o.pi = Math.asin(o.y / m) * 0.9; o.ro = -Math.cos(an) * 0.32 + 0.5 * Math.sin(u * 0.4 + id); o.id = id; o.w = 1 - p; o.l = lim(0.12 + 1.15 * p * p + 0.25 * p); o.v = sua(0, 0.08, p); },
  // 5 · anillos que giran a tu alrededor, cada uno en un sentido. Por delante pasan bajos y pequeños, para no taparte
  5(i, n, Z, o) { const { D, hx, hy, u } = Z, pie = Z.a < 0.85, na = n < 9 ? 1 : pie ? 3 : n < 22 ? 2 : 3, a = i % na, k = Math.floor(i / na), m = Math.floor((n - 1 - a) / na) + 1, dir = a & 1 ? -1 : 1, th = k / m * TAU + dir * (u * (0.30 + 0.06 * a)) + a * 0.7, X = Math.min(hx * (pie ? 1.05 : 0.98 - 0.1 * a), 1.3) , c = Math.cos(th), zr = Math.min(D * 0.42, X * 1.1), y0 = pie ? [-0.02, hy * 0.62, -hy * 0.70][a] : 0, ti = pie ? [0.42, 0.10, 0.10][a] : [0.72, 1.05, 0.40][a];
    o.x = Math.sin(th) * X; o.z = D * 1.22 - c * zr; o.y = y0 - c * hy * ti * 0.8 + 0.03; o.ya = Math.atan2(Math.sin(th), c); o.s = pie && a ? 1 : 1 - 0.40 * sua(0.1, 1, c); o.id = i; o.w = a / na * 0.4 + 0.6 * (1 - c) / 2; o.l = 0.62 + 0.38 * (c + 1) / 2; },
  // 6 · una pared entera, a tresbolillo. El golpe la empuja como una onda; unas se dan la vuelta y otras se encienden
  6(i, n, Z, o) { const { D, hx, hy } = Z, cw = 0.275, ch = 0.335; if (Z.mn !== n || Z.ma !== Z.a) { let me = 9; for (let f = 1; f < 9; f++) { const c = Math.floor(n / f); if (!c) break; const q = Math.abs(Math.log(c * cw / hx / (f * ch / hy))); if (q < me) { me = q; Z.nf = f; Z.nc = c; } } Z.mn = n; Z.ma = Z.a; }   // cuántas columnas y filas llenan mejor esta pantalla
    const { nc, nf } = Z, d = Math.max(Z.yo ? D * 1.2 : 0, Math.max(nc * cw * D / (2 * hx), nf * ch * D / (2 * hy)) * 0.94), W2 = hx * d / D, H2 = hy * d / D, c = i % nc, f = Math.floor(i / nc);
    const x = (c - (nc - 1) / 2 + (f & 1 ? 0.25 : -0.25)) * 2 * W2 / nc * 1.02, y = (f - (nf - 1) / 2) * 2 * H2 / nf - 0.02, r = Math.hypot(x / W2, y / H2) / 1.42; o.x = x; o.y = y; o.w = lim(r); o.z = d - 0.22 * Z.ola(o.w) + 0.03 * Math.sin(Z.u * 0.8 + i * 2.4); o.pi = 0.35 * Z.ola(o.w) * Math.sign(y || 1); o.ya = 0.30 * Math.sin(Z.u * 0.35 + (c + f) * 0.55); o.id = i; o.l = 0.78; o.v = f < nf ? 1 : 0; },
};

export class Multitud {
  constructor() { this.e = 0; this.e0 = 0; this.mz = 1; this.E = 0.3; this.u = [0, 0, 0, 0, 0, 0, 0]; this.v = 0; this.niv = 0; this.pel = 60; this.f = { t: 0, n: 0, bien: 0, techo: 0, espera: 6 }; this.nv = 0; this.S = Array.from({ length: TOPE }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, v: 0, n: 0 })); this.L = 0; this.tl = 0; this.kb = 0; this.tb = -9; this.au = 1; this.ck = 0; this.o = {}; this.o2 = {}; this.I = []; this.buf = new Float32Array(TOPE * 16); this.K = { ola: w => this.ola(w), div: i => this.S[i] }; }
  // ¿se está viendo alguna escena?
  get hay() { return this.e > 0 || this.mz < 1; }
  // cuánto pesa la escena (0 = la cabeza sola)
  get peso() { return this.e ? (this.e0 ? 1 : this.mz) : 1 - this.mz; }

  // un fotograma. C: el compás; P: mandos; m: { ten, drop, est }
  paso(P, dt, C, m, t) { const [bg, bm, ba] = C.b, pide = Math.round(P.dlEsc || 0); this.t = t; this.g = C.g; this.b = C.b; const E = lim(0.5 * bg + 0.45 * bm + 0.5 * ba + (m.est === 'estallido' ? 0.4 : m.est === 'pleno' ? 0.15 : 0) - 0.35 * m.ten + 0.5 * m.drop); this.E += (E - this.E) * (1 - Math.exp(-dt / (E > this.E ? 0.9 : 2.2)));
    this.on = m.on; if (C.fuerte && C.kn % 2 === 0) { this.kb = C.kn; this.tb = t; }
    // la música elige: cambia cada ocho compases o cuando estalla; tranquila, escenas anchas; con energía, las que se mueven
    let q = pide; if (pide === 7) { const cam = !this.au || C.fuerte && C.kn - this.ck >= 32 || t - (this.ta ?? t) > 20 || m.drop > 0.95 && t - (this.ta ?? -9) > 4; if (cam || this.uP !== 7) { const L = (this.E < 0.33 ? [0, 3, 2, 5] : this.E < 0.6 ? [2, 5, 3, 1] : [4, 6, 1, 5]).filter(k => k !== this.au); this.au = L[Math.random() * L.length | 0]; this.ck = C.kn; this.ta = t; } q = this.au; } this.uP = pide;
    if (q !== this.e) { if (this.mz < 0.5) this.e0 = this.e0; else this.e0 = this.e; this.e = q; this.mz = 0; if (q === 1) { this.nace = true; this.L = 0; this.tl = t; } }
    this.mz = Math.min(1, this.mz + dt / 1.15); if (this.mz >= 1) this.e0 = this.e;
    // cada escena tiene su reloj: anda sola y la música lo empuja
    const ve = (P.dlEscV ?? 1) * dt * (0.45 + 1.5 * this.E + 1.6 * C.g * (P.dlGolpe ?? 1) + 2.5 * m.drop) * (1 - 0.75 * m.ten); for (const k of [this.e, this.e0]) if (k) { this.u[k] += ve; if (this.e === this.e0) break; }
    this.n = Math.round(lim(P.dlMul ?? 24, 2, TOPE) * [1, 1, 1, 0.8, 0.6][this.niv]); this.yo = (P.dlYo ?? 1) > 0.5;
    if (this.e === 1 || this.e0 === 1) { const max = Math.floor(Math.log2(this.n)); let q = Math.round(this.E * 1.25 * max); if (m.ten > 0.45) q = Math.round((1 - m.ten) * 2); if (m.drop > 0.7) q = max; q = lim(q, C.musica ? 1 : 0, max); if (m.drop > 0.9 && t - this.tl > 1.5) { this.L = max; this.tl = t; } else if ((C.fuerte || t - this.tl > 1.5) && q !== this.L && t - this.tl > 0.7) { this.L += Math.sign(q - this.L); this.tl = t; } this.L = Math.min(this.L, max); } }
  // la ola de luz que sale con el golpe y cruza la multitud (w = a qué altura del recorrido está cada una)
  ola(w) { const d = (this.on * 1.25 - w) / 0.13; return Math.exp(-d * d) * Math.exp(-this.on * 1.1); }

  // la pantalla: pr = [zoom x, zoom y]; C = dónde está la cabeza de verdad [x, y, distancia] (en espejo); negro = sin cámara detrás
  mide(pr, C, negro, dt) { const D1 = Math.max(ALTO * pr[1] / 0.92, 0.30 * pr[0] / 1.24), D = negro ? D1 : Math.max(D1, C[2]), Z = this.K; Z.D = D; Z.hx = D / pr[0]; Z.hy = D / pr[1]; Z.a = pr[1] / pr[0]; Z.g = this.g; Z.yo = this.yo; Z.pr = pr;
    // sin cámara detrás, la tuya va al centro de la escena; te sigues moviendo, pero menos. Con cámara se queda pegada a tu cara y las demás van alrededor
    const k = D / C[2]; Z.C = negro ? [C[0] * k * 0.3, -0.02 + (C[1] * k + 0.02) * 0.3, D] : C; if (this.e === 1 || this.e0 === 1) this.divide(dt, negro, C); if (!negro) return null; const S = this.S[0], de = e => e === 0 ? C : e === 1 && S.n ? [S.x, S.y, S.z] : Z.C, a = de(this.e0), b = de(this.e), q = sua(0, 1, this.mz); return a.map((x, i) => mez(x, b[i], q)); }
  // se divide: la pantalla se parte por el lado más largo, una y otra vez; cada mitad se la queda una hija. Los muelles hacen el resto
  divide(dt, negro, C) { const Z = this.K, L = this.L; let w = 2 * Z.hx / Z.D, a = 2 * Z.hy / Z.D; const X = [], ejes = []; for (let k = 0; k < L; k++) { const x = w / 0.27 >= a / ALTO; ejes.push(x); X.push(x ? w / 4 : a / 4); if (x) w /= 2; else a /= 2; } const d = Math.max(Z.D * 0.98, 0.265 / (w * 0.98), ALTO / (a * 0.98));
    const sitio = i => { let x = 0, y = 0; for (let k = 0; k < L; k++) { const s = i >> k & 1 ? 1 : -1; if (ejes[k]) x += s * X[k]; else y -= s * X[k]; } return [x * d, y * d - 0.026, d]; };
    if (!negro && L === 0) { const S = this.S[0]; S.x = C[0]; S.y = C[1]; S.z = C[2]; }
    for (let i = 0; i < TOPE; i++) { const S = this.S[i], den = i < 1 << L, T = sitio(i & (1 << L) - 1); if (!S.n || this.nace) { const p = i ? this.S[i & (1 << Math.floor(Math.log2(i))) - 1] : null; S.x = p ? p.x : Z.C[0]; S.y = p ? p.y : Z.C[1]; S.z = p ? p.z : Z.C[2]; S.vx = S.vy = S.vz = 0; S.n = 1; }
      if (!den && S.v <= 0.001) { const p = this.S[i & (1 << Math.floor(Math.log2(i))) - 1]; S.x = p.x; S.y = p.y; S.z = p.z + 0.01; S.vx = p.vx; S.vy = p.vy; S.vz = 0; S.v = 0; continue; }
      for (let q = 0; q < 2; q++) { const e = dt / 2; S.vx += ((T[0] - S.x) * 60 - S.vx * 9.5) * e; S.vy += ((T[1] - S.y) * 60 - S.vy * 9.5) * e; S.vz += ((T[2] - S.z) * 60 - S.vz * 11) * e; S.x += S.vx * e; S.y += S.vy * e; S.z += S.vz * e; }
      const lejos = Math.hypot(S.x - T[0], S.y - T[1]); S.v = den ? Math.min(1, S.v + dt * 7) : lejos < 0.03 ? 0 : 1; } this.nace = false; }

  // el detalle justo: si van llegando tarde, las cabezas pierden triángulos (y, al final, algunas se van) antes de que la app baje la resolución (ritmo.js tarda más en decidirlo)
  detalle(sg, meta) { if (this.fijo != null) { this.niv = this.fijo; return; } const f = this.f; if (sg > 0.4 || !this.hay) { f.t = f.n = 0; return; } f.t += sg; f.n++; if (f.t < 0.5) return; const k = f.n / f.t / meta; f.t = f.n = 0;
    if (k < 0.86) { f.bien = 0; if (this.niv < 4) { this.niv++; if (f.sube) { f.espera = Math.min(120, f.espera * 3); f.sube = false; } } } else { f.bien += 0.5; if (f.bien > 3) f.sube = false; if (f.bien >= f.espera && this.niv > 0) { this.niv--; f.bien = 0; f.sube = true; } } }

  // la lista de cabezas de este fotograma, ya agrupada por lo que comparten: materia, malla, retraso y persona
  lista(P, H, np, mat, dt) { const Z = this.K, n0 = this.e0 === this.e ? 0 : 1, I = this.I; I.length = 0; const va0 = P.dlVar ?? 0.5, ta = P.dlTams ?? 0.4, ti = P.dlTiem ?? 0.25, t = this.t, co = COMP[mat] || COMP[0], uno = (e, i, o) => { o.x = o.y = 0; o.z = 1; o.s = 1; o.ya = o.pi = o.ro = 0; o.id = i; o.w = 0; o.l = 1; o.v = 1; o.ex = o.ey = 1; o.igual = 0; Z.u = this.u[e]; FORMA[e](i, this.n, Z, o); return o; };
    const tv = (t - this.tb) / 0.8, gira = tv < 1 ? tv * tv * (3 - 2 * tv) : 0;
    for (let i = this.yo && (this.e === 1 || this.e0 === 1) ? 1 : 0; i < this.n; i++) { const o = uno(this.e, i, this.o); let k = 1; if (n0) { k = sua(0, 1, this.mz * 1.5 - 0.5 * h(i, 21)); const a = uno(this.e0, i, this.o2); if (k < 1) { const da = Math.atan2(Math.sin(o.ya - a.ya), Math.cos(o.ya - a.ya)); o.x = mez(a.x, o.x, k); o.y = mez(a.y, o.y, k); o.z = mez(a.z, o.z, k); o.s = mez(a.s, o.s, k); o.ya = a.ya + da * k; o.pi = mez(a.pi, o.pi, k); o.ro = mez(a.ro, o.ro, k); o.v = mez(a.v, o.v, k); o.l = mez(a.l, o.l, k); o.w = mez(a.w, o.w, k); if (k < 0.5) o.id = a.id; } }
      if (this.e === 1 && i === 0 && this.yo) continue; const q = o.id, ig = o.igual, va = ig ? 0 : va0; let s = o.s * (1 + (ig ? 0 : ta) * (h(q, 11) - 0.42) * (this.e === 1 || this.e === 6 ? 0.7 : 1.15)) * sua(0, 1, o.v); if (s < 0.02) continue; let { x, y, z } = o, ya = o.ya, pi = o.pi, ro = o.ro;
      // unas dan una vuelta entera con el bombo; más cuanta más energía
      if (gira && h(q * 7 + this.kb, 15) < 0.10 + 0.3 * this.E) ya += TAU * gira * (h(q, 16) < 0.5 ? -1 : 1);
      // y otras tiemblan
      if (h(q, 14) < ti) { const a = (0.12 + 0.9 * this.b[2] + 0.9 * this.g) * s, r = (f, c) => Math.sin(t * f + q * c) * Math.sin(t * f * 0.63 + q * 1.9); x += 0.014 * a * r(83, 3.1); y += 0.014 * a * r(97, 5.3); ro += 0.11 * a * r(71, 2.3); ya += 0.13 * a * r(89, 4.7); }
      const px = ALTO * s * Z.pr[1] * H / 2 / z; if (z < 0.1 || Math.abs(x) * Z.pr[0] / z > 1 + 0.2 * s * Z.pr[0] / z || Math.abs(y) * Z.pr[1] / z > 1 + 0.2 * s * Z.pr[1] / z) continue; const c = px / Math.pow(1.7, this.niv), lod = c > 560 ? 0 : c > 230 ? 1 : c > 105 ? 2 : 3;
      const raro = h(q, 17), m = raro < 1 - va * 0.62 ? mat : co[raro < 1 - va * 0.28 ? 1 : 2], pal = ig ? (va0 > 0.05 ? Math.abs(q) & 1 : 0) : h(q, 18) < 1 - va * 0.7 ? 0 : 1 + (h(q, 19) * 3 | 0), ol = Math.min(OLAS - 1, o.w * OLAS | 0) * (this.niv > 2 ? 0 : 1), ba = this.b[h(q, 20) * 3 | 0], cy = Math.cos(ya / 2), sy = Math.sin(ya / 2), cp = Math.cos(pi / 2), sp = Math.sin(pi / 2), cr = Math.cos(ro / 2), sr = Math.sin(ro / 2);
      const e = I[I.length] = { k: m * 1000 + lod * 100 + ol * 10 + (Math.abs(ig ? i : q) % np), m, lod, ol, pe: Math.abs(ig ? i : q) % np, z, d: null }; e.d = [x, y, -z, s, cy * sp * cr + sy * cp * sr, sy * cp * cr - cy * sp * sr, cy * cp * sr - sy * sp * cr, cy * cp * cr + sy * sp * sr, o.ex * (1 + va * (h(q, 12) - 0.5) * 0.42), o.ey * (1 + va * (h(q, 13) - 0.45) * 0.42), 0, 0, pal, lim(o.l * (0.62 + 0.62 * ba), 0, 1.25), this.ola(o.w), Math.pow(2, -Math.max(0, Math.ceil(Math.log2(260 / Math.max(20, px)))))]; }
    I.sort((a, b) => a.k - b.k || a.z - b.z); I.forEach((e, i) => this.buf.set(e.d, i * 16)); this.nv = I.length; return I; }
}
