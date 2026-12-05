// Herramientas de pixel art para Mundos: búfer de píxeles con paletas, tramado ordenado (Bayer), ruido, figuras,
// fuente de 3×5, contornos, cuantización de color y los cuerpos estándar (chibi) con sus animaciones.

export const rgb = h => { const n = parseInt(h.slice(1), 16); return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16 & 255)) >>> 0; };
export const unpack = c => [c & 255, c >> 8 & 255, c >> 16 & 255];
export const pack = (r, g, b, a = 255) => ((a << 24) | (Math.max(0, Math.min(255, b | 0)) << 16) | (Math.max(0, Math.min(255, g | 0)) << 8) | Math.max(0, Math.min(255, r | 0))) >>> 0;
export const mix = (a, b, t) => { const A = unpack(a), B = unpack(b); return pack(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
export const shade = (c, k) => { const A = unpack(c); return pack(A[0] * k, A[1] * k, A[2] * k); };
export const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
// color de una rampa con tramado: t de 0 a 1 elige el escalón y el tramado reparte el resto
export const ramp = (R, t, x, y) => { const f = Math.max(0, Math.min(0.9999, t)) * (R.length - 1); const i = f | 0; return R[Math.min(R.length - 1, i + (f - i > bayer(x, y) ? 1 : 0))]; };
export function rngf(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash2 = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function vnoise(x, y, s = 0) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export const fbm = (x, y, s = 0) => vnoise(x, y, s) * 0.55 + vnoise(x * 2.1, y * 2.1, s + 7) * 0.3 + vnoise(x * 4.3, y * 4.3, s + 13) * 0.15;

export class PixBuf {
  constructor(w, h) { this.w = w; this.h = h; this.img = new ImageData(w, h); this.d = new Uint32Array(this.img.data.buffer); }
  clear(c = 0) { this.d.fill(c); return this; }
  px(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h && c) this.d[y * this.w + x] = c; }
  get(x, y) { x |= 0; y |= 0; return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  rect(x, y, w, h, c) { for (let j = Math.max(0, y | 0); j < Math.min(this.h, (y + h) | 0); j++) for (let i = Math.max(0, x | 0); i < Math.min(this.w, (x + w) | 0); i++) this.d[j * this.w + i] = typeof c === 'function' ? c(i, j) || this.d[j * this.w + i] : c; }
  line(x0, y0, x1, y1, c) { x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0; const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    for (;;) { this.px(x0, y0, typeof c === 'function' ? c(x0, y0) : c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } }
  ellipse(cx, cy, rx, ry, c) { for (let j = Math.ceil(-ry); j <= ry; j++) for (let i = Math.ceil(-rx); i <= rx; i++) if ((i * i) / (rx * rx + 0.01) + (j * j) / (ry * ry + 0.01) <= 1) this.px(cx + i, cy + j, typeof c === 'function' ? c(cx + i, cy + j, i / (rx || 1), j / (ry || 1)) : c); }
  // polígono relleno por barrido; c puede ser una función (x, y) → color para texturas y tramados
  poly(P, c) { let y0 = 1e9, y1 = -1e9; for (const p of P) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(this.h - 1, Math.ceil(y1)); y++) { const X = [], yc = y + 0.5;
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[1] <= yc) !== (b[1] <= yc)) X.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      X.sort((p, q) => p - q); for (let k = 0; k + 1 < X.length; k += 2) for (let x = Math.max(0, Math.round(X[k])); x < Math.min(this.w, Math.round(X[k + 1])); x++) this.px(x, y, typeof c === 'function' ? c(x, y) : c); } }
  blit(src, dx, dy, flip = false) { for (let j = 0; j < src.h; j++) for (let i = 0; i < src.w; i++) { const c = src.d[j * src.w + (flip ? src.w - 1 - i : i)]; if (c >>> 24 > 127) this.px(dx + i, dy + j, c); } }
  canvas() { const cv = document.createElement('canvas'); cv.width = this.w; cv.height = this.h; cv.getContext('2d').putImageData(this.img, 0, 0); return cv; }
  // contorno de 1 píxel alrededor de lo opaco (para que los sprites destaquen)
  outline(c) { const o = new Uint32Array(this.d); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { if (o[y * this.w + x] >>> 24) continue;
      const n = (xx, yy) => xx >= 0 && yy >= 0 && xx < this.w && yy < this.h && o[yy * this.w + xx] >>> 24; if (n(x - 1, y) || n(x + 1, y) || n(x, y - 1) || n(x, y + 1)) this.d[y * this.w + x] = c; } return this; }
}
export function pbFromCanvas(cv) { const p = new PixBuf(cv.width, cv.height); p.img.data.set(cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data); return p; }

// cuantización de color por corte en la mediana (para que las fotos parezcan pixel art)
export function quantize(pb, n = 12) {
  const px = []; for (let i = 0; i < pb.d.length; i++) if (pb.d[i] >>> 24 > 127) px.push(unpack(pb.d[i]));
  if (!px.length) return pb; let boxes = [px];
  while (boxes.length < n) { let bi = -1, br = -1, bc = 0;
    boxes.forEach((b, i) => { if (b.length < 2) return; for (let c = 0; c < 3; c++) { let lo = 255, hi = 0; for (const p of b) { lo = Math.min(lo, p[c]); hi = Math.max(hi, p[c]); } if (hi - lo > br) { br = hi - lo; bi = i; bc = c; } } });
    if (bi < 0 || br < 6) break; const b = boxes[bi].sort((p, q) => p[bc] - q[bc]); boxes.splice(bi, 1, b.slice(0, b.length >> 1), b.slice(b.length >> 1)); }
  const pal = boxes.map(b => { const s = [0, 0, 0]; for (const p of b) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; } return s.map(v => v / b.length); });
  for (let i = 0; i < pb.d.length; i++) { const c = pb.d[i]; if (c >>> 24 <= 127) { pb.d[i] = 0; continue; } const p = unpack(c); let best = 0, bd = 1e9;
    pal.forEach((q, k) => { const d = (p[0] - q[0]) ** 2 * 0.3 + (p[1] - q[1]) ** 2 * 0.59 + (p[2] - q[2]) ** 2 * 0.11; if (d < bd) { bd = d; best = k; } }); const q = pal[best]; pb.d[i] = pack(q[0], q[1], q[2]); }
  return pb;
}
// reduce un lienzo a w×h promediando (sin el emborronado del navegador), con alfa
export function downsample(cv, w, h) {
  const sw = cv.width, sh = cv.height, s = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, sw, sh).data, pb = new PixBuf(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const x0 = Math.floor(x * sw / w), x1 = Math.max(x0 + 1, Math.floor((x + 1) * sw / w)), y0 = Math.floor(y * sh / h), y1 = Math.max(y0 + 1, Math.floor((y + 1) * sh / h));
    let r = 0, g = 0, b = 0, a = 0, n = 0; for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const o = (j * sw + i) * 4, al = s[o + 3] / 255; r += s[o] * al; g += s[o + 1] * al; b += s[o + 2] * al; a += al; n++; }
    pb.d[y * w + x] = a / n > 0.5 ? pack(r / a, g / a, b / a) : 0; }
  return pb;
}
// pasa una imagen a una paleta con tramado ordenado (paisajes con el estilo de cada mundo)
export function toPalette(pb, pal, amt = 1) {
  const P = pal.map(unpack);
  for (let y = 0; y < pb.h; y++) for (let x = 0; x < pb.w; x++) { const i = y * pb.w + x, c = pb.d[i]; if (!(c >>> 24)) continue; const p = unpack(c), e = (bayer(x, y) - 0.5) * 48 * amt;
    let best = 0, bd = 1e9; for (let k = 0; k < P.length; k++) { const q = P[k], d = (p[0] + e - q[0]) ** 2 * 0.3 + (p[1] + e - q[1]) ** 2 * 0.59 + (p[2] + e - q[2]) ** 2 * 0.11; if (d < bd) { bd = d; best = k; } }
    pb.d[i] = pal[best]; }
  return pb;
}

// ---------- fuente de 3×5 (mayúsculas, números y signos; las tildes se dibujan sin acento) ----------
const F = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
  I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
  Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', 'Ñ': '111000110101101', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001',
  5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110', '!': '010010010000010', '¡': '010000010010010', '?': '110001010000010',
  '¿': '010000010100011', '.': '000000000000010', ',': '000000000010100', ':': '000010000010000', '-': '000000111000000', '+': '000010111010000', '/': '001001010100100', "'": '010010000000000',
  '♥': '000101111111010', '♪': '011010010110110', '*': '000101010101000', '%': '101001010100101', '…': '000000000000101', ' ': '000000000000000', '<': '001010100010001', '>': '100010001010100',
  '=': '000111000111000', '#': '101111101111101', '(': '010100100100010', ')': '010001001001010', '"': '101101000000000', '$': '011110010011110', 'x': '000101010101000',
  // signos para las texturas de arte ASCII de los mundos (barras, rayas, olas…)
  '\\': '100100010001001', '|': '010010010010010', '_': '000000000000111', '[': '110100100100110', ']': '011001001001011', '^': '010101000000000',
  '~': '000011110000000', ';': '000010000010100', 'v': '000000101101010', 'l': '110010010010111', '&': '010101010101011', 'o': '000000010101010', '`': '100010000000000',
};
const ACC = { 'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U', 'Ü': 'U' };
// mapa de 3×5 de un carácter (para tramas hechas de letras)
export const glyph = ch => F[ch] || F[ACC[ch]] || F['?'];
export function textW(s, k = 1) { return (s.length * 4 - 1) * k; }
export function text(pb, s, x, y, c, shadow, k = 1) { s = s.toUpperCase(); for (const ch of s) { const g = F[ACC[ch] || ch] || F['?'];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j * 3 + i] === '1') { if (shadow) pb.rect(x + (i + 1) * k, y + (j + 1) * k, k, k, shadow); pb.rect(x + i * k, y + j * k, k, k, c); } x += 4 * k; } }
// ampliación de pixel art (EPX / Scale2x y Scale3x): agranda los sprites sin emborronar y redondea las diagonales
export function scale2x(pb) { const w = pb.w, h = pb.h, o = new PixBuf(w * 2, h * 2), g = (x, y) => pb.d[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const P = g(x, y), A = g(x, y - 1), B = g(x + 1, y), C = g(x - 1, y), D = g(x, y + 1), W2 = w * 2, o0 = 2 * y * W2 + 2 * x;
    o.d[o0] = C === A && C !== D && A !== B ? A : P; o.d[o0 + 1] = A === B && A !== C && B !== D ? B : P; o.d[o0 + W2] = D === C && D !== B && C !== A ? C : P; o.d[o0 + W2 + 1] = B === D && B !== A && D !== C ? D : P; } return o; }
export function scale3x(pb) { const w = pb.w, h = pb.h, o = new PixBuf(w * 3, h * 3), g = (x, y) => pb.d[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const A = g(x - 1, y - 1), B = g(x, y - 1), C = g(x + 1, y - 1), D = g(x - 1, y), E = g(x, y), F2 = g(x + 1, y), G = g(x - 1, y + 1), H = g(x, y + 1), I = g(x + 1, y + 1);
    const r = [E, E, E, E, E, E, E, E, E];
    if (B !== H && D !== F2) { r[0] = D === B ? D : E; r[1] = (D === B && E !== C) || (B === F2 && E !== A) ? B : E; r[2] = B === F2 ? F2 : E; r[3] = (D === B && E !== G) || (D === H && E !== A) ? D : E;
      r[5] = (B === F2 && E !== I) || (H === F2 && E !== C) ? F2 : E; r[6] = D === H ? D : E; r[7] = (D === H && E !== I) || (H === F2 && E !== G) ? H : E; r[8] = H === F2 ? F2 : E; }
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) o.d[(3 * y + j) * w * 3 + 3 * x + i] = r[j * 3 + i]; } return o; }
// ampliación por vecino más próximo (para fotos ya pixeladas: cada píxel de diseño se vuelve un bloque k×k)
export function zoom(pb, k) { if (k <= 1) return pb; const n = new PixBuf(pb.w * k, pb.h * k); for (let y = 0; y < n.h; y++) for (let x = 0; x < n.w; x++) n.d[y * n.w + x] = pb.d[((y / k) | 0) * pb.w + ((x / k) | 0)]; return n; }
// foto → pixel art: reduce a una rejilla de w×h píxeles de diseño, limita la paleta y amplía g veces sin suavizar
export function pixelate(cv, w, h, g, n = 16) { const pb = downsample(cv, Math.max(1, Math.round(w / g)), Math.max(1, Math.round(h / g))); quantize(pb, n); return zoom(pb, g); }
// escala de diseño k (puede no ser entera): EPX hasta el entero superior y reajuste por vecino más próximo
export function scaleArt(pb, k) { if (k <= 1.0001) return pb; const ki = Math.ceil(k - 1e-6), o = upscale(pb, ki); if (Math.abs(ki - k) < 1e-6) return o;
  const w = Math.max(1, Math.round(pb.w * k)), h = Math.max(1, Math.round(pb.h * k)), n = new PixBuf(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) n.d[y * w + x] = o.d[Math.min(o.h - 1, ((y + 0.5) * o.h / h) | 0) * o.w + Math.min(o.w - 1, ((x + 0.5) * o.w / w) | 0)]; return n; }
export function upscale(pb, k) { k = Math.max(1, Math.round(k)); let o = pb;
  while (k > 1 && k % 2 === 0) { o = scale2x(o); k /= 2; } while (k > 1 && k % 3 === 0) { o = scale3x(o); k /= 3; }
  if (k > 1) { const n = new PixBuf(o.w * k, o.h * k); for (let y = 0; y < n.h; y++) for (let x = 0; x < n.w; x++) n.d[y * n.w + x] = o.d[((y / k) | 0) * o.w + ((x / k) | 0)]; o = n; } return o; }

// ---------- cuerpo estándar (chibi): piernas, tronco y brazos con animaciones; la cabeza es la cara de la foto ----------

// figura mínima tipo 8 bits (silueta plana como en «Glitch 8 bits»): piernas de 2, tronco de 5, brazos de 1 separados por
// un hueco, hombros de 9. Con la cara grande encima se reconoce a la persona gastando el mínimo de píxeles en el cuerpo
export function drawFigure(pb, x0, y0, c, anim, f) {
  const sit = anim === 'sit' || anim === 'sleep', ph = anim === 'walk' || anim === 'carry' ? [0, 1, 0, -1][f & 3] : anim === 'dance' ? (f & 2 ? 1 : -1) : 0;
  let ty;
  if (sit) { ty = y0 - 10; pb.rect(x0 - 2, y0 - 4, 7, 2, c); pb.rect(x0 + 3, y0 - 2, 2, 2, c); }
  else { const tuck = anim === 'jump' ? 2 : 0; ty = y0 - 13 + tuck + (anim === 'dance' && (f & 1) ? 1 : 0);
    pb.rect(x0 - 2 - ph, y0 - 6 + tuck + (ph > 0 ? 1 : 0), 2, 6 - tuck - (ph > 0 ? 1 : 0), c); pb.rect(x0 + 1 + ph, y0 - 6 + tuck + (ph < 0 ? 1 : 0), 2, 6 - tuck - (ph < 0 ? 1 : 0), c); }
  pb.rect(x0 - 2, ty + 5, 5, 2, c); pb.rect(x0 - 2, ty, 5, 6, c); pb.rect(x0 - 4, ty, 9, 2, c); pb.rect(x0, ty - 1, 1, 1, c);   // cadera, tronco, hombros, cuello
  const armDown = (ax, sw = 0) => { pb.rect(ax, ty + 2, 1, 3, c); pb.rect(ax + sw, ty + 5, 1, 2, c); };
  const armUp = ax => pb.rect(ax, ty - 4, 1, 5, c);
  if (anim === 'cheer') { armUp(x0 - 4); armUp(x0 + 4); }
  else if (anim === 'dance') { if (f & 2) { armUp(x0 - 4); armDown(x0 + 4); } else { armDown(x0 - 4); armUp(x0 + 4); } }
  else if (anim === 'wave' && (f & 1)) { armDown(x0 - 4); armUp(x0 + 4); }
  else if (anim === 'punch' && (f & 1)) { armDown(x0 - 4); pb.rect(x0 + 4, ty + 1, 4, 1, c); }
  else if (anim === 'carry') { pb.rect(x0 + 4, ty + 2, 3, 1, c); pb.rect(x0 - 4, ty + 2, 1, 2, c); }
  else if (anim === 'drink' && (f & 1)) { armDown(x0 - 4); pb.rect(x0 + 4, ty - 1, 1, 3, c); pb.rect(x0 + 2, ty - 2, 2, 1, c); }
  else { armDown(x0 - 4, anim === 'walk' ? -ph : 0); armDown(x0 + 4, anim === 'walk' ? ph : 0); }
  return ty - 3;   // la cabeza se apoya sobre el cuello
}
// cara de foto → retrato pixel reconocible con muy pocos píxeles: reducción por áreas, estiramiento de contraste y
// realce local de rasgos (ojos, cejas, boca y contorno del pelo son lo que más identifica a alguien a 12-20 px),
// y paleta corta
export function facePix(cv, n, ncol = 12) {
  const pb = downsample(cv, n, n), d = pb.d, N = n * n, L = new Float32Array(N), on = new Uint8Array(N);
  const vals = []; for (let i = 0; i < N; i++) if (d[i] >>> 24) { const A = unpack(d[i]); L[i] = A[0] * 0.299 + A[1] * 0.587 + A[2] * 0.114; on[i] = 1; vals.push(L[i]); }
  if (vals.length < 8) { quantize(pb, ncol); return pb; }
  vals.sort((a, b) => a - b); const lo = vals[Math.floor(vals.length * 0.03)], hi = vals[Math.floor(vals.length * 0.97)], sc = 235 / Math.max(40, hi - lo);
  const out = new Uint32Array(d);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; if (!on[i]) continue;
    let m = 0, k = 0; for (let j = -1; j <= 1; j++) for (let q = -1; q <= 1; q++) { const xx = x + q, yy = y + j; if (xx < 0 || yy < 0 || xx >= n || yy >= n) continue; const o = yy * n + xx; if (on[o]) { m += L[o]; k++; } }
    m /= k; const target = Math.max(0, Math.min(255, (L[i] - lo) * sc + 10 + (L[i] - m) * sc * 0.9)), ratio = Math.max(0.25, Math.min(2.6, target / Math.max(8, L[i]))), A = unpack(d[i]);
    out[i] = pack(A[0] * ratio, A[1] * ratio, A[2] * ratio); }
  d.set(out); quantize(pb, ncol); return pb;
}
export const ANIMS = { idle: 2, walk: 4, sit: 1, dance: 4, wave: 2, drink: 2, punch: 2, jump: 1, carry: 4, cheer: 2, sleep: 1 };
// dibuja un fotograma de cuerpo en pb con los pies en (x0, y0); col = { shirt, pants, skin, shoes }
export function drawBody(pb, x0, y0, col, anim, f) {
  const S = col.shirt, Sd = shade(col.shirt, 0.72), P = col.pants, Pd = shade(col.pants, 0.7), K = col.skin, Sh = col.shoes;
  const sit = anim === 'sit' || anim === 'sleep', bob = (anim === 'walk' || anim === 'carry') && (f & 1) ? -1 : anim === 'dance' ? -(f & 1) : 0;
  // piernas
  if (sit) { pb.rect(x0 - 3, y0 - 4, 6, 2, P); pb.rect(x0 - 3, y0 - 2, 2, 2, Pd); pb.rect(x0 + 1, y0 - 2, 2, 2, Pd); pb.rect(x0 - 3, y0, 2, 1, Sh); pb.rect(x0 + 1, y0, 2, 1, Sh); }
  else { let l = 0, r = 0, ly = 0, ry = 0;
    if (anim === 'walk' || anim === 'carry') { const ph = [0, 1, 0, -1][f & 3]; l = -ph; r = ph; ly = ph > 0 ? -1 : 0; ry = ph < 0 ? -1 : 0; }
    if (anim === 'dance') { l = f % 4 < 2 ? -1 : 0; r = f % 4 < 2 ? 0 : 1; ly = f % 4 < 2 ? -1 : 0; ry = f % 4 < 2 ? 0 : -1; }
    if (anim === 'jump') { ly = -1; ry = -1; l = -1; r = 1; }
    pb.rect(x0 - 3 + l, y0 - 5 + ly, 2, 4, P); pb.rect(x0 + 1 + r, y0 - 5 + ry, 2, 4, Pd);
    pb.rect(x0 - 3 + l, y0 - 1 + ly, 2, 1, Sh); pb.rect(x0 + 1 + r, y0 - 1 + ry, 2, 1, Sh); }
  // tronco
  const ty = y0 - (sit ? 10 : 12) + bob;
  pb.rect(x0 - 4, ty, 8, 7, S); pb.rect(x0 + 2, ty + 1, 2, 6, Sd); pb.rect(x0 - 4, ty + 6, 8, 1, Sd); pb.rect(x0 - 1, ty, 2, 1, K);
  // brazos (izquierdo = lado del espectador)
  const arm = (ax, ay, dx, dy, len) => { for (let k = 0; k < len; k++) { const c = k < len - 2 ? S : K; pb.rect(ax + dx * k, ay + dy * k, 2, 2, c); } };
  const up = anim === 'cheer' || (anim === 'wave' && (f & 1)) || anim === 'carry' || (anim === 'dance' && (f & 2));
  if (anim === 'punch' && (f & 1)) { arm(x0 - 6, ty + 1, 0, 1, 4); for (let k = 0; k < 5; k++) pb.rect(x0 + 4 + k, ty + 2, 1, 2, k > 2 ? K : S); }
  else if (anim === 'drink' && (f & 1)) { arm(x0 - 6, ty + 1, 0, 1, 4); pb.rect(x0 + 3, ty - 1, 2, 3, S); pb.rect(x0 + 1, ty - 2, 2, 2, K); }
  else if (up) { const a2 = anim === 'wave' ? 0 : 1; if (a2 || anim === 'carry') { pb.rect(x0 - 6, ty - 4, 2, 5, S); pb.rect(x0 - 6, ty - 5, 2, 1, K); } else arm(x0 - 6, ty + 1, 0, 1, 4);
    pb.rect(x0 + 4, ty - 4, 2, 5, S); pb.rect(x0 + 4, ty - 5, 2, 2, K); }
  else { const sw = anim === 'walk' ? [0, 1, 0, -1][f & 3] : 0; arm(x0 - 6, ty + 1 + Math.max(0, sw), 0, 1, 4); arm(x0 + 4, ty + 1 + Math.max(0, -sw), 0, 1, 4); }
  return ty;   // altura del cuello (donde va la cabeza)
}

// cara de relleno para los personajes de serie (pelo, piel, ojos)
export function makeFace(seed, size = 16) {
  const r = rngf(seed), pb = new PixBuf(size, size);
  const skins = ['#f2c7a5', '#e0a77e', '#c68a5e', '#8d5a3b', '#5c3a26', '#f6d6c0'], hairs = ['#2a1a12', '#5a3418', '#c89a4a', '#e6d28a', '#8a1f1f', '#1a1a2e', '#d6d6d6', '#ff5fa8', '#3fa0ff'];
  const K = rgb(skins[(r() * skins.length) | 0]), H = rgb(hairs[(r() * hairs.length) | 0]), E = rgb('#1a1220'), M = rgb('#8a3a3a'), style = (r() * 4) | 0, c = size / 2;
  pb.ellipse(c - 0.5, c + 0.5, size * 0.4, size * 0.44, K); pb.ellipse(c + size * 0.27, c + 1.5, size * 0.1, size * 0.3, shade(K, 0.9));   // sombra lisa: el tramado al 50 % se convierte en malla al ampliar
  if (style === 0) pb.ellipse(c - 0.5, c - 3, size * 0.44, size * 0.28, H);
  if (style === 1) { pb.ellipse(c - 0.5, c - 3, size * 0.46, size * 0.3, H); pb.rect(1, c - 2, 2, size * 0.55, H); pb.rect(size - 3, c - 2, 2, size * 0.55, H); }
  if (style === 2) { pb.ellipse(c - 0.5, c - 3.5, size * 0.42, size * 0.24, H); pb.ellipse(c - 0.5, 2, 2.5, 2, H); }
  if (style === 3) { pb.rect(2, c - 6, size - 4, 4, H); pb.rect(c, c - 3, size / 2 - 1, 1, shade(H, 0.7)); }
  pb.rect(c - 3, c + 1, 1, 2, E); pb.rect(c + 2, c + 1, 1, 2, E); pb.rect(c - 1, c + 4, 2, 1, M);
  if (r() < 0.5) { pb.px(c - 4, c + 3, rgb('#e88a8a')); pb.px(c + 3, c + 3, rgb('#e88a8a')); }
  return pb;
}
