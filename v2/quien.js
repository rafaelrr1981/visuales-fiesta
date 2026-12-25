// QUIÉN ES QUIÉN · cada persona conserva su número y su color aunque se cruce con otra, se tape o salga un momento del plano.
//   Quien.asigna()  empareja a los que se ven ahora con los de antes: dónde debería estar cada uno (posición y velocidad) y cómo va vestido (color del torso y de las piernas).
//   campo()         a qué persona pertenece cada zona de la pantalla: una imagen pequeña de colores que tiñe cualquier efecto (render.js, composite).
export const TONOS = [[0, .94, 1], [1, .16, .55], [1, .72, .1], [.25, 1, .4], [.58, .36, 1], [1, .3, .16]];   // cian, magenta, ámbar, verde, violeta, rojo
const OLVIDA = 6000, lim = (v, a, b) => Math.min(b, Math.max(a, v));
const parecido = (a, b) => { if (!a || !b) return 0.25; let s = 0, n = 0; for (let i = 0; i < a.length; i++) if (a[i] >= 0 && b[i] >= 0) { s += Math.abs(a[i] - b[i]); n++; } return n ? Math.min(1, s / n * 4) : 0.25; };
export class Quien {
  constructor() { this.F = []; this.nid = 0; }
  // P: [{ c: [x, y] centro en la imagen (0-1), alto: torso (0-1), ap: ropa o null }] → para cada uno, su ficha { id, col, … }
  asigna(P, now) { const F = this.F = this.F.filter(f => now - f.t < OLVIDA), nP = P.length, nF = F.length, C = P.map(p => F.map(f => { const dt = (now - f.t) / 1000, k = lim(dt, 0, 0.5), px = f.c[0] + f.v[0] * k, py = f.c[1] + f.v[1] * k, esc = lim(f.alto, 0.08, 0.5) * 1.1 + dt * 0.22, d = Math.hypot(px - p.c[0], py - p.c[1]) / esc, da = parecido(p.ap, f.ap);
      return d > (dt > 0.4 ? 3 : 1.9) ? 1e3 : d + da * 1.7 + Math.min(0.5, dt * 0.12); }));
    // el reparto con menos coste entre todos (a la vez, no uno detrás de otro: así dos que se cruzan no se quitan el sitio)
    let mejor = null, cm = 1e9; const usa = new Array(nF).fill(false), r = new Array(nP).fill(-1), NUEVO = 2.6; const va = (i, c) => { if (c >= cm) return; if (i === nP) { cm = c; mejor = r.slice(); return; } const o = C[i].map((v, j) => j).filter(j => !usa[j] && C[i][j] < NUEVO).sort((a, b) => C[i][a] - C[i][b]).slice(0, 4); for (const j of o) { usa[j] = true; r[i] = j; va(i + 1, c + C[i][j]); usa[j] = false; } r[i] = -1; va(i + 1, c + NUEVO); }; va(0, 0);
    return P.map((p, i) => { const j = mejor ? mejor[i] : -1; let f = F[j]; if (!f) { const us = new Set(this.F.map(q => q.col)); let col = 0; while (us.has(col)) col++; f = { id: ++this.nid, col, c: p.c, v: [0, 0], alto: p.alto, ap: p.ap || null, t: now, n: 0 }; this.F.push(f); return f; }
      const dt = Math.max(0.01, (now - f.t) / 1000), k = dt > 0.4 ? 0 : 0.45; f.v = [0, 1].map(q => lim(f.v[q] * (1 - k) + (p.c[q] - f.c[q]) / dt * k, -1.5, 1.5) * (dt > 0.4 ? 0.3 : 1)); f.c = p.c; f.alto = f.alto * 0.8 + p.alto * 0.2;
      // la ropa se aprende despacio, y nada si hay alguien encima (sus colores se mezclarían)
      const solo = P.every((q, m) => m === i || Math.hypot(q.c[0] - p.c[0], q.c[1] - p.c[1]) > 0.75 * (p.alto + q.alto)); if (p.ap && (solo || !f.ap)) f.ap = f.ap ? f.ap.map((v, q) => p.ap[q] < 0 ? v : v < 0 ? p.ap[q] : v + (p.ap[q] - v) * 0.12) : p.ap; f.t = now; f.n++; return f; }); }
}
// huesos (puntos COCO) que cuentan para la distancia
const H = [[5, 6], [5, 11], [6, 12], [11, 12], [5, 7], [7, 9], [6, 8], [8, 10], [11, 13], [13, 15], [12, 14], [14, 16], [0, 5], [0, 6]];
// G: [{ p: 17 puntos [x, y, confianza] en la pantalla (0-1, y hacia abajo), rgb }] → o: RGBA de W × H. Cerca de alguien manda su color; entre dos, se funden
export function campo(G, asp, W, H_, o) { const S = G.map(g => { const s = []; for (const [a, b] of H) { const p = g.p[a], q = g.p[b]; if (p[2] > 0.25 && q[2] > 0.25) s.push([p[0] * asp, p[1], q[0] * asp, q[1]]); } if (!s.length) for (const p of g.p) if (p[2] > 0.1) { s.push([p[0] * asp, p[1], p[0] * asp, p[1]]); break; } return s; });
  const zm = Math.min(...G.map(g => g.z || 1e9)), R = G.map(g => g.r || 0), Z = G.map(g => g.z ? Math.pow(zm / g.z, 6) : 1);   // con distancia conocida: cuerpos con grosor y manda el de delante
  for (let y = 0, i = 0; y < H_; y++) for (let x = 0; x < W; x++, i += 4) { const X = (x + 0.5) / W * asp, Y = (y + 0.5) / H_; let r = 0, g = 0, b = 0, w = 0; for (let k = 0; k < G.length; k++) { let m = 1e9; for (const s of S[k]) { const dx = s[2] - s[0], dy = s[3] - s[1], t = lim(((X - s[0]) * dx + (Y - s[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), ex = X - s[0] - dx * t, ey = Y - s[1] - dy * t, d = ex * ex + ey * ey; if (d < m) m = d; }
      if (m > 1e8) continue; if (R[k]) { const d = Math.max(0, Math.sqrt(m) - R[k]); m = d * d; } const q = 1 / (m + 4e-4), p = q * q * q * Z[k], c = G[k].rgb; r += c[0] * p; g += c[1] * p; b += c[2] * p; w += p; } if (w > 0) { o[i] = 255 * r / w; o[i + 1] = 255 * g / w; o[i + 2] = 255 * b / w; } else o[i] = o[i + 1] = o[i + 2] = 0; o[i + 3] = 255; } return o; }
