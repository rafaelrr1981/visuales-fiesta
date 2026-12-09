// CREATE: el escenario es una foto tuya (una habitación, la casa, el local de la fiesta, un paisaje) convertida en pixel
// art con uno de cinco estilos, y se le pueden pegar piezas sacadas de otras fotos (la cabina de los DJ, un techo, una
// pared, una mesa…) que se recortan y se pintan con la misma paleta para que se fundan con la escena.
// Cómo se convierte una foto en pixel art (en el lienzo del mundo, 1 píxel = 1 píxel de la rejilla):
//  1) recorte a pantalla completa y reducción por promedio;
//  2) filtro de Kuwahara (alisa las zonas sin romper los bordes: manchas planas, como pintadas a mano);
//  3) ajuste de color del estilo (saturación, contraste, brillo);
//  4) paleta: k-medias sobre la foto (y, según el estilo, encajada en la paleta de la NES, en 4 o 5 bits por canal, o
//     sustituida por una rampa de color); tramado ordenado con la fuerza de cada estilo;
//  5) contorno: los bordes fuertes se oscurecen (negro en 8 bits, el color oscurecido en arcade y Neo Geo) y, en
//     synthwave, los bordes se guardan aparte como líneas de neón que laten con la música;
//  6) luces: lo más brillante de la foto (lámparas, ventanas, pantallas) va en otra capa que brilla con los graves.
import { PixBuf, rgb, unpack, pack, shade, bayer } from './pixel.js';
import { WORLDS } from './worldgen.js';

export const CR_STYLES = [['8bit', '8 bits'], ['vapor', 'Vaporwave'], ['arcade', 'Arcade'], ['synth', 'Synthwave'], ['neogeo', 'Neo Geo']];
export const CR_SLOTS = [['techo', 'Techo'], ['pared', 'Pared'], ['suelo', 'Suelo / mesa']];
const NES = ['#7c7c7c', '#0000fc', '#0000bc', '#4428bc', '#940084', '#a80020', '#a81000', '#881400', '#503000', '#007800', '#006800', '#005800', '#004058', '#000000',
  '#bcbcbc', '#0078f8', '#0058f8', '#6844fc', '#d800cc', '#e40058', '#f83800', '#e45c10', '#ac7c00', '#00b800', '#00a800', '#00a844', '#008888',
  '#f8f8f8', '#3cbcfc', '#6888fc', '#9878f8', '#f878f8', '#f85898', '#f87858', '#fca044', '#f8b800', '#b8f818', '#58d854', '#58f898', '#00e8d8', '#787878',
  '#fcfcfc', '#a4e4fc', '#b8b8f8', '#d8b8f8', '#f8b8f8', '#f8a4c0', '#f0d0b0', '#fce0a8', '#f8d878', '#d8f878', '#b8f8b8', '#b8f8d8', '#00fcfc', '#f8d8f8'].map(h => unpack(rgb(h)));
const hexs = a => a.map(h => unpack(rgb(h)));
// rampas (oscuro → claro) para los estilos que repintan la foto con sus colores
const VAPOR_P = hexs(['#14062e', '#2e0c5c', '#5a1688', '#9a2aa8', '#d84cb8', '#ff7ac8', '#ffb0dc', '#ffe0f2']);
const VAPOR_C = hexs(['#0a0a3a', '#142a72', '#1f56a8', '#2a8ccc', '#46c4e4', '#7ee8f4', '#c0f8fc', '#f4ffff']);
const SYNTH_R = hexs(['#06021a', '#120632', '#220a4e', '#3a0f6a', '#621880', '#9a1f88', '#d8306e', '#ff5a52', '#ff9a3c', '#ffd27a']);
// estilo: ajuste de color, filtro, paleta, tramado y contorno
const ST = {
  '8bit': { kw: 2, sat: 1.4, con: 1.22, bri: 1.0, k: 12, snap: 'nes', dith: 0.16, edge: 0.3, out: 'black' },
  vapor: { kw: 2, sat: 1.1, con: 1.12, bri: 1.08, ramp: 'vapor', dith: 0.2, edge: 0.42, out: 'shade' },
  arcade: { kw: 2, sat: 1.45, con: 1.25, bri: 1.04, k: 22, snap: 4, dith: 0.05, edge: 0.34, out: 'shade' },
  synth: { kw: 2, sat: 1.0, con: 1.3, bri: 0.8, ramp: 'synth', dith: 0.14, edge: 0.22, out: 'none', neon: 1 },
  neogeo: { kw: 1, sat: 1.3, con: 1.12, bri: 1.02, k: 36, snap: 5, dith: 0.08, edge: 0.4, out: 'shade', sharp: 0.6 },
};
const lumOf = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
// distancia de color con más peso en el verde (como el ojo)
const dist = (a, r, g, b) => { const dr = a[0] - r, dg = a[1] - g, db = a[2] - b, rm = (a[0] + r) / 2; return (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db; };

// foto → píxeles (r, g, b en 0..255, a en 0..1) a w×h; cover: rellena recortando, contain: entera (piezas)
function pixels(img, w, h, mode = 'cover') {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  if (mode === 'cover') { const k = Math.max(w / img.width, h / img.height), cw = w / k, ch = h / k; x.drawImage(img, (img.width - cw) / 2, (img.height - ch) * 0.55, cw, ch, 0, 0, w, h); }
  else x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, n = w * h, R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n), A = new Float32Array(n);
  for (let i = 0; i < n; i++) { A[i] = d[i * 4 + 3] / 255; R[i] = d[i * 4]; G[i] = d[i * 4 + 1]; B[i] = d[i * 4 + 2]; }
  return { w, h, R, G, B, A };
}
// Kuwahara con tablas de sumas: de los 4 cuadrantes de (r+1)×(r+1) alrededor de cada píxel, el de menos varianza manda
function kuwahara(P, r) {
  if (!r) return P; const { w, h, R, G, B } = P, W1 = w + 1, n = W1 * (h + 1);
  const S = [new Float64Array(n), new Float64Array(n), new Float64Array(n), new Float64Array(n), new Float64Array(n)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, l = lumOf(R[i], G[i], B[i]), v = [R[i], G[i], B[i], l, l * l], o = (y + 1) * W1 + x + 1;
    for (let k = 0; k < 5; k++) S[k][o] = v[k] + S[k][o - 1] + S[k][o - W1] - S[k][o - W1 - 1]; }
  const sum = (k, x0, y0, x1, y1) => S[k][(y1 + 1) * W1 + x1 + 1] - S[k][y0 * W1 + x1 + 1] - S[k][(y1 + 1) * W1 + x0] + S[k][y0 * W1 + x0];
  const o = { w, h, R: new Float32Array(w * h), G: new Float32Array(w * h), B: new Float32Array(w * h), A: P.A };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let best = 1e18, br = 0, bg = 0, bb = 0;
    for (const [qx, qy] of [[-r, -r], [0, -r], [-r, 0], [0, 0]]) { const x0 = Math.max(0, x + qx), y0 = Math.max(0, y + qy), x1 = Math.min(w - 1, x + qx + r), y1 = Math.min(h - 1, y + qy + r), m = (x1 - x0 + 1) * (y1 - y0 + 1);
      const L = sum(3, x0, y0, x1, y1) / m, v = sum(4, x0, y0, x1, y1) / m - L * L; if (v < best) { best = v; br = sum(0, x0, y0, x1, y1) / m; bg = sum(1, x0, y0, x1, y1) / m; bb = sum(2, x0, y0, x1, y1) / m; } }
    const i = y * w + x; o.R[i] = br; o.G[i] = bg; o.B[i] = bb; }
  return o;
}
function grade(P, s) {
  const { R, G, B } = P; for (let i = 0; i < R.length; i++) { let r = R[i] * s.bri, g = G[i] * s.bri, b = B[i] * s.bri; const l = lumOf(r, g, b);
    r = l + (r - l) * s.sat; g = l + (g - l) * s.sat; b = l + (b - l) * s.sat; r = (r - 128) * s.con + 128; g = (g - 128) * s.con + 128; b = (b - 128) * s.con + 128;
    R[i] = Math.max(0, Math.min(255, r)); G[i] = Math.max(0, Math.min(255, g)); B[i] = Math.max(0, Math.min(255, b)); } }
function sharpen(P, amt) { const { w, h, R, G, B } = P; for (const C of [R, G, B]) { const c = Float32Array.from(C);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, m = (c[i - 1] + c[i + 1] + c[i - w] + c[i + w]) / 4; C[i] = Math.max(0, Math.min(255, c[i] + (c[i] - m) * amt)); } } }
// borde (Sobel de la luminancia), 0..1
function edges(P) { const { w, h, R, G, B } = P, L = new Float32Array(w * h), E = new Float32Array(w * h); for (let i = 0; i < L.length; i++) L[i] = lumOf(R[i], G[i], B[i]) / 255;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, a = L[i - w - 1], b = L[i - w], c = L[i - w + 1], d = L[i - 1], f = L[i + 1], g = L[i + w - 1], hh = L[i + w], k = L[i + w + 1];
    const gx = c + 2 * f + k - a - 2 * d - g, gy = g + 2 * hh + k - a - 2 * b - c; E[i] = Math.min(1, Math.hypot(gx, gy) / 2); } return E; }
// k-medias sobre una muestra (determinista)
function kmeans(P, k, mask) {
  const { R, G, B, A } = P, n = R.length, idx = []; let s = 12345; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let t = 0; t < 6000; t++) { const i = (rnd() * n) | 0; if (!A || A[i] > 0.5) idx.push(i); } if (!idx.length) return [[0, 0, 0]];
  const C = [[R[idx[0]], G[idx[0]], B[idx[0]]]];
  while (C.length < k) { let far = 0, fi = idx[0]; for (let t = 0; t < idx.length; t += 3) { const i = idx[t]; let m = 1e18; for (const c of C) m = Math.min(m, dist(c, R[i], G[i], B[i])); if (m > far) { far = m; fi = i; } } if (far < 30) break; C.push([R[fi], G[fi], B[fi]]); }
  for (let it = 0; it < 8; it++) { const acc = C.map(() => [0, 0, 0, 0]);
    for (const i of idx) { let b = 0, bd = 1e18; C.forEach((c, j) => { const d = dist(c, R[i], G[i], B[i]); if (d < bd) { bd = d; b = j; } }); const a = acc[b]; a[0] += R[i]; a[1] += G[i]; a[2] += B[i]; a[3]++; }
    acc.forEach((a, j) => { if (a[3]) C[j] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]; }); }
  return C;
}
const snapBits = (c, bits) => { const m = (1 << bits) - 1; return c.map(v => Math.round(Math.round(v / 255 * m) * 255 / m)); };
function nearest(pal, r, g, b) { let best = 0, bd = 1e18; for (let j = 0; j < pal.length; j++) { const d = dist(pal[j], r, g, b); if (d < bd) { bd = d; best = j; } } return best; }
// paleta del estilo para unos píxeles (las piezas usan la de la escena: así se funden con ella)
function paletteFor(P, s) {
  if (s.ramp) return null;
  let C = kmeans(P, s.k);
  if (s.snap === 'nes') { const u = new Map(); for (const c of C) { const j = nearest(NES, c[0], c[1], c[2]); u.set(j, NES[j]); } u.set(13, NES[13]); C = [...u.values()]; }
  else if (s.snap) { const u = new Map(); for (const c of C) { const q = snapBits(c, s.snap); u.set(q.join(','), q); } C = [...u.values()]; }
  return C;
}
// píxeles → PixBuf con el estilo; devuelve también la capa de neón (synthwave) y la de luces
function render(P, s, pal, opt = {}) {
  const { w, h, R, G, B, A } = P, pb = new PixBuf(w, h), E = edges(P), neon = s.neon ? new PixBuf(w, h) : null, lights = new PixBuf(w, h), amp = s.dith * 255;
  const ramp = s.ramp === 'synth' ? SYNTH_R : null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (A && A[i] < 0.5) continue;
    const e = (bayer(x, y) - 0.5) * amp; let r = R[i] + e, g = G[i] + e, b = B[i] + e, c;
    if (s.ramp === 'vapor') { const l = Math.max(0, Math.min(0.999, lumOf(r, g, b) / 255)), mx = Math.max(R[i], G[i], B[i]), mn = Math.min(R[i], G[i], B[i]), sat = mx > 0 ? (mx - mn) / mx : 0;
      // tonos fríos (azules, verdes) a la rampa cian y cálidos a la rosa; los grises, mezclados por altura (cielo cian)
      const cool = B[i] + G[i] * 0.4 > R[i] * 1.25 ? 1 : 0, useC = sat > 0.12 ? cool : (y / h < 0.45 ? 1 : 0), Rm = useC ? VAPOR_C : VAPOR_P; c = Rm[Math.floor(l * Rm.length)]; }
    else if (ramp) { const l = Math.max(0, Math.min(0.999, lumOf(r, g, b) / 255)); c = ramp[Math.floor(Math.pow(l, 0.9) * ramp.length)]; }
    else c = pal[nearest(pal, r, g, b)];
    let C = pack(c[0], c[1], c[2]);
    const ed = E[i] > s.edge;
    if (ed && s.out === 'black') C = pack(0, 0, 0); else if (ed && s.out === 'shade') C = shade(C, 0.5);
    pb.d[i] = C;
    if (neon && E[i] > s.edge) neon.d[i] = rgb(y < h * (opt.horizon || 0.55) ? '#ff2bd6' : '#3ff0ff');
    // luces: lo más brillante de la foto original
    if (opt.lights !== false && lumOf(R[i], G[i], B[i]) > (opt.lt || 232)) lights.d[i] = shade(pack(Math.min(255, c[0] * 1.2 + 30), Math.min(255, c[1] * 1.2 + 30), Math.min(255, c[2] * 1.2 + 30)), 1);
  }
  return { pb, neon, lights };
}
function process(img, w, h, style, mode, pal0) {
  const s = ST[style] || ST['8bit']; let P = pixels(img, w, h, mode); P = kuwahara(P, s.kw); grade(P, s); if (s.sharp) sharpen(P, s.sharp);
  const pal = pal0 || paletteFor(P, s); return { ...render(P, s, pal, { lights: mode === 'cover' }), pal };
}
// halo tramado alrededor de las luces (para que brillen más allá del píxel)
function glowOf(L) { const o = new PixBuf(L.w, L.h), r = 3; let n = 0;
  for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const c = L.d[y * L.w + x]; if (!(c >>> 24)) continue; n++;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d > 0 && d <= r && bayer(x + i, y + j) < (1 - d / (r + 0.5)) * 0.55) o.px(x + i, y + j, c); } }
  for (let i = 0; i < L.d.length; i++) if (L.d[i] >>> 24) o.d[i] = L.d[i]; return n ? o : null; }

// escena por defecto (sin foto): una sala de fiesta dibujada con degradados, para que el estilo tenga algo que convertir
let demo = null;
function demoScene() {
  if (demo) return demo; const c = document.createElement('canvas'), W = 960, H = 540; c.width = W; c.height = H; const x = c.getContext('2d');
  let g = x.createLinearGradient(0, 0, 0, H * 0.7); g.addColorStop(0, '#2a2140'); g.addColorStop(1, '#4a3a5e'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // ventanal con la ciudad
  x.fillStyle = '#0d1430'; x.fillRect(W * 0.08, H * 0.12, W * 0.42, H * 0.42); g = x.createLinearGradient(0, H * 0.12, 0, H * 0.54); g.addColorStop(0, '#1b2a6a'); g.addColorStop(1, '#e0608a'); x.fillStyle = g; x.fillRect(W * 0.09, H * 0.13, W * 0.4, H * 0.4);
  for (let k = 0; k < 22; k++) { const bx = W * 0.09 + k * W * 0.019, bh = H * (0.08 + ((k * 37) % 11) / 40); x.fillStyle = '#121630'; x.fillRect(bx, H * 0.53 - bh, W * 0.017, bh); x.fillStyle = '#ffd98a'; for (let j = 0; j < bh / 14; j++) if ((k + j) % 3) x.fillRect(bx + 4, H * 0.53 - bh + 6 + j * 14, 4, 5); }
  x.fillStyle = '#d8d0e8'; for (const p of [0.08, 0.29, 0.5]) x.fillRect(W * p, H * 0.12, W * 0.01, H * 0.43); x.fillRect(W * 0.08, H * 0.32, W * 0.43, H * 0.012);
  // estantería con luces y altavoces
  x.fillStyle = '#3a2418'; x.fillRect(W * 0.6, H * 0.18, W * 0.3, H * 0.4); x.fillStyle = '#5a3a24'; for (let j = 0; j < 4; j++) x.fillRect(W * 0.6, H * (0.2 + j * 0.1), W * 0.3, H * 0.015);
  const cs = ['#ff4f7a', '#4fd8ff', '#ffd24f', '#7aff6a']; for (let k = 0; k < 12; k++) { x.fillStyle = cs[k % 4]; x.fillRect(W * (0.62 + (k % 6) * 0.045), H * (0.23 + Math.floor(k / 6) * 0.1), W * 0.02, H * 0.05); }
  x.fillStyle = '#16121e'; x.fillRect(W * 0.53, H * 0.36, W * 0.05, H * 0.24); x.fillRect(W * 0.91, H * 0.36, W * 0.05, H * 0.24); x.fillStyle = '#3a3448'; for (const sx of [0.555, 0.935]) { x.beginPath(); x.arc(W * sx, H * 0.45, W * 0.016, 0, 7); x.fill(); x.beginPath(); x.arc(W * sx, H * 0.54, W * 0.02, 0, 7); x.fill(); }
  // suelo de madera en perspectiva
  g = x.createLinearGradient(0, H * 0.6, 0, H); g.addColorStop(0, '#5e3a22'); g.addColorStop(1, '#a06a3a'); x.fillStyle = g; x.fillRect(0, H * 0.6, W, H * 0.4);
  x.strokeStyle = 'rgba(40,20,10,0.6)'; x.lineWidth = 2; for (let k = -10; k <= 10; k++) { x.beginPath(); x.moveTo(W / 2 + k * W * 0.04, H * 0.6); x.lineTo(W / 2 + k * W * 0.16, H); x.stroke(); }
  x.fillStyle = '#2a1a12'; x.fillRect(0, H * 0.595, W, H * 0.012);
  // lámparas del techo
  for (const lx of [0.2, 0.5, 0.8]) { x.fillStyle = '#222'; x.fillRect(W * lx - 1, 0, 2, H * 0.06); g = x.createRadialGradient(W * lx, H * 0.08, 2, W * lx, H * 0.08, W * 0.07); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.25, 'rgba(255,220,140,0.8)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(W * lx - W * 0.08, 0, W * 0.16, H * 0.22); }
  // alfombra y sofá
  x.fillStyle = '#7a2a4a'; x.beginPath(); x.ellipse(W * 0.5, H * 0.8, W * 0.26, H * 0.09, 0, 0, 7); x.fill(); x.fillStyle = '#9a3a5e'; x.beginPath(); x.ellipse(W * 0.5, H * 0.8, W * 0.2, H * 0.06, 0, 0, 7); x.fill();
  x.fillStyle = '#2f5a6a'; x.fillRect(W * 0.08, H * 0.5, W * 0.3, H * 0.14); x.fillStyle = '#3f7a8a'; x.fillRect(W * 0.08, H * 0.47, W * 0.3, H * 0.06); x.fillStyle = '#244652'; x.fillRect(W * 0.06, H * 0.48, W * 0.03, H * 0.16); x.fillRect(W * 0.37, H * 0.48, W * 0.03, H * 0.16);
  return (demo = c);
}

// caché de escenas convertidas (cambiar de personajes o de rejilla no vuelve a convertir lo mismo)
const cache = new Map();
export function stylizeScene(img, id, w, h, style) {
  const key = id + ':' + w + 'x' + h + ':' + style; let r = cache.get(key); if (r) return r;
  r = process(img, w, h, style, 'cover'); r.glow = glowOf(r.lights); r.cvs = { pb: r.pb.canvas(), neon: r.neon && r.neon.canvas(), glow: r.glow && r.glow.canvas() };
  if (cache.size > 6) cache.delete(cache.keys().next().value); cache.set(key, r); return r;
}
// pieza recortada (con transparencia) → sprite con la paleta de la escena y un contorno oscuro
export function stylizePart(sprite, w, h, style, pal) {
  const r = process(sprite, w, h, style, 'contain', pal), pb = new PixBuf(w + 2, h + 2); pb.blit(r.pb, 1, 1);
  pb.outline(ST[style]?.out === 'black' ? rgb('#000000') : rgb('#0c0814')); return pb;
}

// ---------- el mundo ----------
WORLDS.create = { kind: 'scene', create: 1, land: hexs(['#000000', '#ffffff']).map(c => pack(c[0], c[1], c[2])), tint: [1, 1, 1],
  build(aW, aH, seed, u = 1, ctx = {}) {
    const P = ctx.P || {}, scene = (ctx.items || []).find(i => i.type === 'scene'), img = scene ? scene.image : demoScene(), style = P.wPix || '8bit';
    const r = stylizeScene(img, scene ? scene.id : 'demo', aW, aH, style);
    const top = Math.round(aH * Math.max(0.35, Math.min(0.94, P.wFloor ?? 0.72))), bottom = Math.round(aH * 0.985);
    const sky = new PixBuf(aW, aH); sky.d.set(r.pb.d); const mid = new PixBuf(aW, aH);
    // suelo caminable: rejilla de 4×3 píxeles de diseño entre la línea del suelo y el borde de abajo
    const cw = 4 * u, ch = 3 * u, gw = Math.floor(aW / cw), gh = Math.max(2, Math.floor((bottom - top) / ch));
    const nav = { kind: 'scene', gw, gh, walk: new Uint8Array(gw * gh).fill(1), cw, ch, top, toS: (x, y, z = 0) => [x * cw, top + y * ch - z], unit: 6 };
    return { nav, sky, mid, props: [], horizon: top, ambient: 'create', crStyle: style, crPal: r.pal, cr: r,
      paint(W, phase, lv) {
        if (phase !== 'base') return; r.ke = Math.max(W.groove?.edge ? 1 : 0, (r.ke || 0) * 0.9);
        const x = W.ctx, m = Math.min(1, (lv[0] || 0) * 1.4 + r.ke * 0.6), gw = W.P?.wGlow ?? 1;
        x.save(); x.globalCompositeOperation = 'lighter';
        if (r.cvs.glow && gw > 0) { x.globalAlpha = Math.min(1, gw * (0.15 + 0.85 * m)); x.drawImage(r.cvs.glow, 0, 0); }
        if (r.cvs.neon) { x.globalAlpha = Math.min(1, 0.35 + 0.65 * m * gw); x.drawImage(r.cvs.neon, 0, 0); }
        x.restore(); x.globalAlpha = 1;
      } };
  },
};
