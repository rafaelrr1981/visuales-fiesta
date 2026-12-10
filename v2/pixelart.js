// VISUALES 2 · PIXELADOR: convierte una foto en pixel art de verdad (no un simple mosaico).
// Basado en Sprite Fusion Pixel Snapper de Hugo Duprez (licencia MIT, https://github.com/Hugo-Dz/spritefusion-pixel-snapper):
// de allí vienen la paleta por k-means, los perfiles de bordes, la rejilla «elástica» que se ajusta a los bordes reales
// y el voto por celda (cada píxel se queda con el color que más se repite, no con la media). Para fotos se añade:
// alisado en manchas planas (Kuwahara), color en OKLab con más saturación, limpieza de píxeles sueltos, tramado en los
// degradados, contornos (por color y por profundidad) y paletas de referencia. Funciones puras: valen en un Worker.

// ---------- color ----------
const lin = c => (c /= 255) <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
const LIN = new Float32Array(256); for (let i = 0; i < 256; i++) LIN[i] = lin(i);
const gam = c => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
export function toOK(r, g, b, out, o = 0) {
  const R = LIN[r], G = LIN[g], B = LIN[b];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  out[o] = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s; out[o + 1] = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s; out[o + 2] = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
}
export function fromOK(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  const c = v => Math.max(0, Math.min(255, Math.round(gam(Math.max(0, Math.min(1, v))))));
  return [c(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), c(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), c(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)];
}
const CW = 1.6;   // peso del color frente a la luz al comparar (así no se pierden los verdes o los azules)
const d2 = (P, i, Q, j) => { const x = P[i] - Q[j], y = (P[i + 1] - Q[j + 1]) * CW, z = (P[i + 2] - Q[j + 2]) * CW; return x * x + y * y + z * z; };

// ---------- alisado en manchas planas: filtro de Kuwahara con tablas acumuladas (coste fijo por píxel) ----------
export function kuwahara(src, w, h, r = 2) {
  const W1 = w + 1, n = W1 * (h + 1), S = [new Float64Array(n), new Float64Array(n), new Float64Array(n), new Float64Array(n)];
  for (let y = 0; y < h; y++) { let a = 0, b = 0, c = 0, q = 0; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, R = src[i], G = src[i + 1], B = src[i + 2], l = 0.299 * R + 0.587 * G + 0.114 * B;
    a += R; b += G; c += B; q += l * l; const j = (y + 1) * W1 + x + 1, k = y * W1 + x + 1; S[0][j] = S[0][k] + a; S[1][j] = S[1][k] + b; S[2][j] = S[2][k] + c; S[3][j] = S[3][k] + q; } }
  const out = new Uint8ClampedArray(src.length), sum = (T, x0, y0, x1, y1) => T[y1 * W1 + x1] - T[y0 * W1 + x1] - T[y1 * W1 + x0] + T[y0 * W1 + x0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let best = Infinity, bi = 0, bx0 = 0, by0 = 0, bx1 = 0, by1 = 0;
    for (let qd = 0; qd < 4; qd++) { const x0 = Math.max(0, qd & 1 ? x : x - r), x1 = Math.min(w, (qd & 1 ? x + r : x) + 1), y0 = Math.max(0, qd & 2 ? y : y - r), y1 = Math.min(h, (qd & 2 ? y + r : y) + 1), N = (x1 - x0) * (y1 - y0);
      const mR = sum(S[0], x0, y0, x1, y1) / N, mG = sum(S[1], x0, y0, x1, y1) / N, mB = sum(S[2], x0, y0, x1, y1) / N, ml = 0.299 * mR + 0.587 * mG + 0.114 * mB, v = sum(S[3], x0, y0, x1, y1) / N - ml * ml;
      if (v < best) { best = v; bi = qd; bx0 = x0; by0 = y0; bx1 = x1; by1 = y1; } }
    const N = (bx1 - bx0) * (by1 - by0), o = (y * w + x) * 4; out[o] = sum(S[0], bx0, by0, bx1, by1) / N; out[o + 1] = sum(S[1], bx0, by0, bx1, by1) / N; out[o + 2] = sum(S[2], bx0, by0, bx1, by1) / N; out[o + 3] = src[o + 3];
  }
  return out;
}

// ---------- paleta: k-means++ en OKLab (como Pixel Snapper, pero en un espacio de color que se parece a cómo vemos) ----------
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function kmeans(lab, n, k, seed = 42, iters = 12) {
  const R = rng(seed), m = Math.min(n, 24000), idx = new Int32Array(m); for (let i = 0; i < m; i++) idx[i] = Math.floor(R() * n);
  const C = new Float32Array(k * 3), dist = new Float32Array(m).fill(Infinity); let i0 = idx[0] * 3; C[0] = lab[i0]; C[1] = lab[i0 + 1]; C[2] = lab[i0 + 2];
  for (let c = 1; c < k; c++) { let tot = 0; for (let i = 0; i < m; i++) { const d = d2(lab, idx[i] * 3, C, (c - 1) * 3); if (d < dist[i]) dist[i] = d; tot += dist[i]; }
    let r = R() * tot, p = 0; for (; p < m - 1; p++) { r -= dist[p]; if (r <= 0) break; } const j = idx[p] * 3; C[c * 3] = lab[j]; C[c * 3 + 1] = lab[j + 1]; C[c * 3 + 2] = lab[j + 2]; }
  const sums = new Float64Array(k * 3), cnt = new Int32Array(k);
  for (let it = 0; it < iters; it++) { sums.fill(0); cnt.fill(0);
    for (let i = 0; i < m; i++) { const j = idx[i] * 3; let b = 0, bd = Infinity; for (let c = 0; c < k; c++) { const d = d2(lab, j, C, c * 3); if (d < bd) { bd = d; b = c; } } sums[b * 3] += lab[j]; sums[b * 3 + 1] += lab[j + 1]; sums[b * 3 + 2] += lab[j + 2]; cnt[b]++; }
    let mv = 0; for (let c = 0; c < k; c++) if (cnt[c]) for (let q = 0; q < 3; q++) { const v = sums[c * 3 + q] / cnt[c]; mv = Math.max(mv, Math.abs(v - C[c * 3 + q])); C[c * 3 + q] = v; }
    if (mv < 1e-4) break; }
  return C;
}
export function nearest(lab, j, C, k) { let b = 0, bd = Infinity; for (let c = 0; c < k; c++) { const d = d2(lab, j, C, c * 3); if (d < bd) { bd = d; b = c; } } return b; }

// ---------- rejilla elástica (Pixel Snapper): perfiles de bordes y caminante que pega cada corte al borde más fuerte ----------
export function profiles(Lc, w, h) {
  const px = new Float64Array(w), py = new Float64Array(h);
  for (let y = 0; y < h; y++) for (let x = 1; x < w - 1; x++) px[x] += Math.abs(Lc[y * w + x + 1] - Lc[y * w + x - 1]);
  for (let x = 0; x < w; x++) for (let y = 1; y < h - 1; y++) py[y] += Math.abs(Lc[(y + 1) * w + x] - Lc[(y - 1) * w + x]);
  return [px, py];
}
export function walk(profile, step, limit, ratio = 0.35, minWin = 2, strength = 0.5) {
  const cuts = [0], win = Math.max(step * ratio, minWin); let mean = 0; for (const v of profile) mean += v; mean /= profile.length; let pos = 0;
  while (pos < limit) { const target = pos + step; if (target >= limit - step * 0.5) { cuts.push(limit); break; }
    const s = Math.max(Math.floor(target - win), Math.floor(pos + 1)), e = Math.min(Math.ceil(target + win), limit - 1); let bv = -1, bi = s;
    for (let i = s; i <= e; i++) if (profile[i] > bv) { bv = profile[i]; bi = i; }
    if (bv > mean * strength && bi > pos) { cuts.push(bi); pos = bi; } else { const t = Math.round(target); cuts.push(t); pos = t; } }
  return [...new Set(cuts)].sort((a, b) => a - b);
}
// tamaño de píxel de una imagen que ya es pixel art (para leer las referencias): mediana de la distancia entre picos de bordes
export function pixelSize(profile, thr = 0.2, minGap = 4) {
  let mx = 0; for (const v of profile) mx = Math.max(mx, v); if (!mx) return 0; const t = mx * thr, pk = [];
  for (let i = 1; i < profile.length - 1; i++) if (profile[i] > t && profile[i] > profile[i - 1] && profile[i] >= profile[i + 1]) { if (!pk.length || i - pk[pk.length - 1] >= minGap) pk.push(i); }
  if (pk.length < 3) return 0; const df = []; for (let i = 1; i < pk.length; i++) df.push(pk[i] - pk[i - 1]); df.sort((a, b) => a - b); return df[df.length >> 1];
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
// ---------- todo junto ----------
// rgba: ImageData.data de la foto ya reducida (unas 4 veces el ancho final). Devuelve el pixel art y su paleta.
export function pixelate(rgba, w, h, o = {}) {
  const cols = o.cols || 192, k = o.palette ? o.palette.length / 3 : (o.k || 24), sat = o.sat ?? 1.25, con = o.contrast ?? 1.06;
  const sm = o.smooth === false ? rgba : kuwahara(rgba, w, h, o.radius || 3);
  const n = w * h, lab = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { toOK(sm[i * 4], sm[i * 4 + 1], sm[i * 4 + 2], lab, i * 3); lab[i * 3] = Math.max(0, Math.min(1, (lab[i * 3] - 0.5) * con + 0.5 + (o.bright || 0))); lab[i * 3 + 1] *= sat; lab[i * 3 + 2] *= sat; }
  // transferencia de color hacia la referencia (media y desviación en OKLab) antes de usar su paleta
  if (o.stats) { const m = [0, 0, 0], v = [0, 0, 0]; for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) m[q] += lab[i * 3 + q]; for (let q = 0; q < 3; q++) m[q] /= n;
    for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) { const d = lab[i * 3 + q] - m[q]; v[q] += d * d; } const sd = v.map(x => Math.sqrt(x / n) || 1e-3), f = o.statsMix ?? 0.7;
    for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) { const x = lab[i * 3 + q], y = (x - m[q]) / sd[q] * o.stats.sd[q] + o.stats.mean[q]; lab[i * 3 + q] = x + (y - x) * f; } }
  const C = o.palette ? Float32Array.from(o.palette) : kmeans(lab, n, k, o.seed || 42);
  const lbl = new Uint8Array(n), Lc = new Float32Array(n);
  for (let i = 0; i < n; i++) { const c = nearest(lab, i * 3, C, k); lbl[i] = c; Lc[i] = C[c * 3] + Math.hypot(C[c * 3 + 1], C[c * 3 + 2]) * 0.5; }
  // rejilla elástica pegada a los bordes
  const step = w / cols, [px, py] = profiles(Lc, w, h), cx = walk(px, step, w), cy = walk(py, step, h), gw = cx.length - 1, gh = cy.length - 1;
  // voto por celda (+ color medio de la celda para el tramado)
  const art = new Uint8Array(gw * gh), mean = new Float32Array(gw * gh * 3), share = new Float32Array(gw * gh), cnt = new Int32Array(k), D = o.depth, dep = D ? new Float32Array(gw * gh) : null;
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) { cnt.fill(0); let N = 0, a = 0, b = 0, c = 0, z = 0;
    for (let y = cy[gy]; y < cy[gy + 1]; y++) for (let x = cx[gx]; x < cx[gx + 1]; x++) { const i = y * w + x; cnt[lbl[i]]++; N++; a += lab[i * 3]; b += lab[i * 3 + 1]; c += lab[i * 3 + 2]; if (D) z += D[i]; }
    if (D) dep[gy * gw + gx] = z / Math.max(1, N);
    let bc = 0; for (let q = 1; q < k; q++) if (cnt[q] > cnt[bc]) bc = q; const g = gy * gw + gx; art[g] = bc; share[g] = cnt[bc] / Math.max(1, N); mean[g * 3] = a / N; mean[g * 3 + 1] = b / N; mean[g * 3 + 2] = c / N; }
  // píxeles sueltos fuera (salvo detalles con contraste fuerte)
  const a2 = art.slice(), cnt9 = new Int32Array(k);
  for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) { cnt9.fill(0); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) cnt9[art[(y + dy) * gw + x + dx]]++;
    const me = art[y * gw + x]; if (cnt9[me] > 1) continue; let bc = 0; for (let q = 1; q < k; q++) if (cnt9[q] > cnt9[bc]) bc = q; if (cnt9[bc] >= 5) a2[y * gw + x] = bc; }
  art.set(a2);
  // tramado en los degradados suaves (cielos, paredes): alterna los dos colores más cercanos con un patrón ordenado
  if (o.dither > 0) for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) { const g = y * gw + x; if (share[g] < 0.5) continue; const j = g * 3;
    let vL = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = ((y + dy) * gw + x + dx) * 3, e = mean[q] - mean[j]; vL += e * e + (mean[q + 1] - mean[j + 1]) ** 2 + (mean[q + 2] - mean[j + 2]) ** 2; }
    if (vL > 0.0009) continue;   // solo en zonas lisas (degradados), nunca en texturas
    let c1 = 0, c2 = 0, d1 = Infinity, dd = Infinity; for (let c = 0; c < k; c++) { const d = d2(mean, j, C, c * 3); if (d < d1) { dd = d1; c2 = c1; d1 = d; c1 = c; } else if (d < dd) { dd = d; c2 = c; } }
    const t = Math.sqrt(d1) / (Math.sqrt(d1) + Math.sqrt(dd)); if (t > 0.3 && Math.abs(C[c1 * 3] - C[c2 * 3]) < 0.09) art[g] = BAYER[(y & 3) * 4 + (x & 3)] < (t - 0.25) * 2 * o.dither ? c2 : c1; }
  // contornos: el lado oscuro de un borde fuerte (y el lado cercano de un corte de profundidad) pasa a un tono más oscuro de la paleta
  if (o.outline > 0) { const dark = new Uint8Array(k), tmp = new Float32Array(3); for (let c = 0; c < k; c++) { tmp[0] = C[c * 3] * 0.62; tmp[1] = C[c * 3 + 1] * 1.15; tmp[2] = C[c * 3 + 2] * 1.15; dark[c] = nearest(tmp, 0, C, k); }
    const out = art.slice(), thr = 0.12 + 0.14 * (1 - Math.min(1, o.outline));
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const g = y * gw + x, L = C[art[g] * 3]; let edge = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= gw || Y >= gh) continue; const q = Y * gw + X;
        if (C[art[q] * 3] - L > thr) edge = true; if (dep && dep[g] - dep[q] > 0.07 * (1.2 - Math.min(1, o.outline))) edge = true; }
      if (edge) out[g] = dark[art[g]]; }
    art.set(out); }
  // salida
  const pal = new Uint8Array(k * 3); for (let c = 0; c < k; c++) pal.set(fromOK(C[c * 3], C[c * 3 + 1], C[c * 3 + 2]), c * 3);
  const img = new Uint8ClampedArray(gw * gh * 4); for (let g = 0; g < gw * gh; g++) { const c = art[g]; img[g * 4] = pal[c * 3]; img[g * 4 + 1] = pal[c * 3 + 1]; img[g * 4 + 2] = pal[c * 3 + 2]; img[g * 4 + 3] = 255; }
  return { w: gw, h: gh, img, idx: art, pal, lab: C, cuts: [cx, cy], dep };
}

// ---------- estilo a partir de imágenes de referencia («entrenar»): paleta, estadística de color y tamaño de píxel ----------
export function styleFrom(images, k = 28) {
  let tot = 0; for (const im of images) tot += im.w * im.h; const step = Math.max(1, Math.floor(tot / 120000)), lab = []; const t = new Float32Array(3), sizes = [];
  for (const im of images) { for (let i = 0; i < im.w * im.h; i += step) { toOK(im.data[i * 4], im.data[i * 4 + 1], im.data[i * 4 + 2], t); lab.push(t[0], t[1], t[2]); }
    const Lc = new Float32Array(im.w * im.h); for (let i = 0; i < Lc.length; i++) Lc[i] = 0.299 * im.data[i * 4] + 0.587 * im.data[i * 4 + 1] + 0.114 * im.data[i * 4 + 2];
    const [px, py] = profiles(Lc, im.w, im.h), s = (pixelSize(px) + pixelSize(py)) / 2; if (s >= 1.5) sizes.push(im.h / s); }
  const L = Float32Array.from(lab), n = L.length / 3, mean = [0, 0, 0], v = [0, 0, 0];
  for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) mean[q] += L[i * 3 + q]; for (let q = 0; q < 3; q++) mean[q] /= n;
  for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) { const d = L[i * 3 + q] - mean[q]; v[q] += d * d; }
  sizes.sort((a, b) => a - b);
  return { palette: Array.from(kmeans(L, n, k, 7, 16)), stats: { mean, sd: v.map(x => Math.sqrt(x / n)) }, rows: sizes.length ? Math.round(sizes[sizes.length >> 1]) : 0 };
}
// paletas fijas (en sRGB) → OKLab
export function paletteOK(hexes) { const o = [], t = new Float32Array(3); for (const h of hexes) { const v = parseInt(h.replace('#', ''), 16); toOK(v >> 16 & 255, v >> 8 & 255, v & 255, t); o.push(t[0], t[1], t[2]); } return o; }
