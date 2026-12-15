// VISUALES 2 · VECTOR 3D · MODELOS PROPIOS: casa, bloque y pato, hechos por código (sin archivos).
// Cada modelo devuelve { pos, nrm, uv, idx, flat }: flat = caras planas con aristas vivas.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
class Poly { constructor() { this.p = []; this.n = []; this.i = []; }
  tri(a, b, c) { const n = unit(cross(sub(b, a), sub(c, a))), k = this.p.length / 3; this.p.push(...a, ...b, ...c); for (let q = 0; q < 3; q++) this.n.push(...n); this.i.push(k, k + 1, k + 2); }
  quad(a, b, c, d) { const n = unit(cross(sub(b, a), sub(d, a))), k = this.p.length / 3; this.p.push(...a, ...b, ...c, ...d); for (let q = 0; q < 4; q++) this.n.push(...n); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  // prisma de 8 esquinas: abajo a,b,c,d (en sentido antihorario visto desde arriba) y arriba las mismas
  hexa(b, t) { this.quad(b[3], b[2], b[1], b[0]); this.quad(t[0], t[1], t[2], t[3]); for (let k = 0; k < 4; k++) { const q = (k + 1) % 4; this.quad(b[k], b[q], t[q], t[k]); } }
  box(x0, y0, z0, x1, y1, z1) { const f = y => [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]]; this.hexa(f(y0), f(y1)); }
  // pared con huecos: o = esquina, u = derecha, v = arriba (unitarios), W×H, huecos [x, y, ancho, alto, fondo, barrotes]
  wall(o, u, v, W, H, holes = []) { const n = cross(u, v), at = (x, y, d = 0) => add(add(add(o, u, x), v, y), n, -d), xs = [...new Set([0, W, ...holes.flatMap(h => [h[0], h[0] + h[2]])])].sort((a, b) => a - b), ys = [...new Set([0, H, ...holes.flatMap(h => [h[1], h[1] + h[3]])])].sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) { const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2; if (holes.some(h => cx > h[0] && cx < h[0] + h[2] && cy > h[1] && cy < h[1] + h[3])) continue; this.quad(at(xs[i], ys[j]), at(xs[i + 1], ys[j]), at(xs[i + 1], ys[j + 1]), at(xs[i], ys[j + 1])); }
    for (const [x, y, w, h, d = 0.08, bars = 0] of holes) { const X = x + w, Y = y + h; this.quad(at(x, y, d), at(X, y, d), at(X, Y, d), at(x, Y, d));   // fondo y los cuatro cantos
      this.quad(at(x, y), at(x, y, d), at(x, Y, d), at(x, Y)); this.quad(at(X, y, d), at(X, y), at(X, Y), at(X, Y, d)); this.quad(at(x, y), at(X, y), at(X, y, d), at(x, y, d)); this.quad(at(x, Y, d), at(X, Y, d), at(X, Y), at(x, Y));
      for (let b = 1; b <= bars; b++) { const bx = x + w * b / (bars + 1), r = 0.012; this.quad(at(bx - r, y, d * 0.4), at(bx + r, y, d * 0.4), at(bx + r, Y, d * 0.4), at(bx - r, Y, d * 0.4)); } } }
  done(flat = true) { return { pos: new Float32Array(this.p), nrm: new Float32Array(this.n), uv: new Float32Array(this.p.length / 3 * 2), idx: new Uint32Array(this.i), flat }; } }

function casa() { const m = new Poly(), X = 0.82, Z = 1.12, h = 0.98, r = 0.86, ov = 0.2, th = 0.075;   // medio ancho (hastial), medio largo, alto del muro, alto del tejado
  const P = (x, y, z) => [x, y, z];
  // hastiales: al frente (+x en la vista) con puerta y tres ventanas; detrás liso
  m.wall(P(-X, 0, Z), [1, 0, 0], [0, 1, 0], 2 * X, h, [[0.18, 0.0, 0.36, 0.72, 0.1], [0.86, 0.22, 0.5, 0.46, 0.1, 2]]); m.wall(P(X, 0, -Z), [-1, 0, 0], [0, 1, 0], 2 * X, h, [[0.5, 0.25, 0.6, 0.45, 0.08, 2]]);
  for (const s of [1, -1]) { const z = Z * s, a = P(-X * s, h, z), b = P(X * s, h, z), c = P(0, h + r, z); m.tri(a, b, c); }
  // tres huecos en lo alto del hastial, en relieve
  for (let k = -1; k <= 1; k++) m.box(k * 0.24 - 0.08, h + 0.1, Z - 0.005, k * 0.24 + 0.08, h + 0.36 - Math.abs(k) * 0.04, Z + 0.03);
  const win = [[0.28, 0.2, 0.3, 0.62, 0.1], [0.97, 0.2, 0.3, 0.62, 0.1], [1.66, 0.2, 0.3, 0.62, 0.1]];
  m.wall(P(X, 0, Z), [0, 0, -1], [0, 1, 0], 2 * Z, h, win); m.wall(P(-X, 0, -Z), [0, 0, 1], [0, 1, 0], 2 * Z, h, win);
  // tejado: dos faldones gruesos con alero
  const k = r / X, ex = X + ov, ey = h - ov * k, ez = Z + ov, nx = r / Math.hypot(r, X) * th, ny = X / Math.hypot(r, X) * th;
  for (const s of [1, -1]) { const lo = [P(s * ex, ey, ez), P(s * ex, ey, -ez), P(0, h + r, -ez), P(0, h + r, ez)], up = lo.map((p, i) => i < 2 ? P(p[0] + s * nx, p[1] + ny, p[2]) : P(0, h + r + th * Math.hypot(r, X) / X, p[2])); if (s > 0) m.hexa(lo, up); else m.hexa([lo[3], lo[2], lo[1], lo[0]], [up[3], up[2], up[1], up[0]]); }
  m.box(0.2, h + 0.36, -0.52, 0.44, h + r + 0.4, -0.24); m.box(0.17, h + r + 0.4, -0.55, 0.47, h + r + 0.47, -0.21);   // chimenea
  m.box(-X - 0.1, -0.1, -Z - 0.1, X + 0.1, 0, Z + 0.1); m.box(-0.75, -0.1, Z + 0.1, -0.15, -0.04, Z + 0.34);   // zócalo y escalón
  return m.done(); }
function bloque() { const m = new Poly(), X = 0.86, Z = 0.86, H = 1.9; const P = (x, y, z) => [x, y, z];
  const bal = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) bal.push([0.14 + i * 0.8, 0.34 + j * 0.38, 0.62, 0.26, 0.28, 3]);
  m.wall(P(-X, 0, Z), [1, 0, 0], [0, 1, 0], 2 * X, H, [[0.56, 0, 0.6, 0.26, 0.35], ...bal]); const w2 = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) w2.push([0.17 + i * 0.52, 0.36 + j * 0.38, 0.34, 0.2, 0.06]);
  m.wall(P(X, 0, Z), [0, 0, -1], [0, 1, 0], 2 * Z, H, w2); m.wall(P(X, 0, -Z), [-1, 0, 0], [0, 1, 0], 2 * X, H, bal); m.wall(P(-X, 0, -Z), [0, 0, 1], [0, 1, 0], 2 * Z, H, w2);
  for (let j = 0; j < 4; j++) for (const s of [1, -1]) { const y = 0.32 + j * 0.38; m.box(-X + 0.08, y - 0.035, s > 0 ? Z : -Z - 0.2, X - 0.08, y, s > 0 ? Z + 0.2 : -Z); m.box(-X + 0.08, y, s > 0 ? Z + 0.18 : -Z - 0.2, X - 0.08, y + 0.09, s > 0 ? Z + 0.2 : -Z - 0.18); }
  m.box(-X - 0.05, H, -Z - 0.05, X + 0.05, H + 0.09, Z + 0.05); m.box(-0.4, H + 0.09, -0.5, 0.15, H + 0.34, 0.05); m.box(-X - 0.14, -0.08, -Z - 0.14, X + 0.14, 0, Z + 0.4);
  return m.done(); }

// superficie de un volumen definido por distancia (redes de superficie ingenuas): para el pato, de formas blandas
function sdfMesh(f, lo, hi, n) { const s = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / n, N = lo.map((v, c) => Math.ceil((hi[c] - v) / s) + 1), [A, B, C] = N, V = new Float32Array(A * B * C), at = (i, j, k) => i + A * (j + B * k);
  for (let k = 0; k < C; k++) for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) V[at(i, j, k)] = f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s);
  const id = new Int32Array(A * B * C).fill(-1), pos = [], idx = [];
  for (let k = 0; k < C - 1; k++) for (let j = 0; j < B - 1; j++) for (let i = 0; i < A - 1; i++) { let n2 = 0, x = 0, y = 0, z = 0; const c = []; for (let q = 0; q < 8; q++) c.push(V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]);
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) { if (q & b) continue; const a = c[q], e = c[q | b]; if ((a < 0) === (e < 0)) continue; const t = a / (a - e); x += (q & 1) + (b === 1 ? t : 0); y += (q >> 1 & 1) + (b === 2 ? t : 0); z += (q >> 2) + (b === 4 ? t : 0); n2++; }
    if (!n2) continue; id[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / n2) * s, lo[1] + (j + y / n2) * s, lo[2] + (k + z / n2) * s); }
  const q4 = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (fl) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < C - 1; k++) for (let j = 1; j < B - 1; j++) for (let i = 1; i < A - 1; i++) { const v = V[at(i, j, k)] < 0;
    if (v !== V[at(i + 1, j, k)] < 0) q4(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], v);
    if (v !== V[at(i, j + 1, k)] < 0) q4(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], v);
    if (v !== V[at(i, j, k + 1)] < 0) q4(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], v); }
  const nrm = new Float32Array(pos.length), e = s * 0.5; for (let q = 0; q < pos.length; q += 3) { const [x, y, z] = [pos[q], pos[q + 1], pos[q + 2]], g = unit([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]); nrm.set(g, q); }
  return { pos: new Float32Array(pos), nrm, uv: new Float32Array(pos.length / 3 * 2), idx: new Uint32Array(idx), flat: false }; }
const smin = (a, b, k) => { const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (b - a) / k)); return b + (a - b) * h - k * h * (1 - h); };
const ell = (x, y, z, a, b, c) => { const k = Math.hypot(x / a, y / b, z / c), g = Math.hypot(x / (a * a), y / (b * b), z / (c * c)); return g < 1e-6 ? -Math.min(a, b, c) : k * (k - 1) / g; };
function pato() { return sdfMesh((x, y, z) => { // mira hacia +z
    let d = ell(x, y - 0.62, z + 0.05, 0.8, 0.62, 1.0); d = smin(d, ell(x, y - 0.98 - (-z - 0.6) * 0.35, z + 0.85, 0.34, 0.2, 0.42), 0.28); d = Math.max(d, -(y - 0.06)); d = smin(d, ell(x, y - 1.42, z - 0.42, 0.5, 0.5, 0.5), 0.2);
    for (const s of [1, -1]) d = smin(d, ell(x - s * 0.7, y - 0.74, z + 0.12, 0.16, 0.32, 0.52), 0.1);
    const bx = x, bz = z - 0.95; let up = ell(bx, y - 1.385 - Math.max(0, bz) * 0.16, bz, 0.29, 0.07, 0.26), dn = ell(bx, y - 1.27, bz + 0.03, 0.25, 0.055, 0.22); d = smin(d, up, 0.05); return smin(d, dn, 0.04); }, [-1.05, -0.05, -1.5], [1.05, 2.05, 1.35], 74); }
export const MODELS = { casa, bloque, pato };
export const MODEL_LIST = [['casa', 'Casa'], ['bloque', 'Bloque'], ['pato', 'Pato']];
