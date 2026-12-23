// MATERIA · PASEO con poca luz: de los colores del vídeo al gris con el que se sigue la cámara y se mide la profundidad.
// Aclara lo oscuro (con decimales, antes de redondear, para no perder los pocos niveles que hay), sin saltos entre imágenes; mide el ruido y, si lo
// hay, lo suaviza. Con luz normal no toca nada.
export class Luz {
  constructor(W, H) { this.W = W; this.H = H; this.n = 0; this.g = 1; this.b = 0; this.ruido = 0; this.media = 0; this.t = new Float32Array(W * H); }
  // s: píxeles (de «paso» en «paso» bytes); o: gris de salida
  entra(s, o, paso = 4) {
    const { W, H, t } = this, n = W * H, h = new Uint32Array(256); let c = 0, m = 0; for (let k = 0; k < n; k += 7, c++) { const a = k * paso, v = (s[a] * 77 + s[a + 1] * 150 + s[a + 2] * 29) >> 8; h[v]++; m += v; } this.media = m / c;
    let q = 0, p2 = 0, p98 = 255; for (let i = 0; i < 256; i++) { if (q <= c * 0.02) p2 = i; if (q < c * 0.98) p98 = i; q += h[i]; } const G = Math.min(7, Math.max(1, 215 / Math.max(12, p98 - p2 * 0.7))), B = G > 1.05 ? p2 * 0.7 : 0, k = this.n++ ? 0.06 : 1; this.g += (G - this.g) * k; this.b += (B - this.b) * k;
    const e = this.g / 256, f = this.b * this.g; for (let k = 0, a = 0; k < n; k++, a += paso) t[k] = (s[a] * 77 + s[a + 1] * 150 + s[a + 2] * 29) * e - f;
    // ruido: valor típico de un laplaciano cruzado (Immerkaer), que casi no ve los bordes
    const L = new Uint32Array(1024); c = 0; for (let y = 2; y < H - 2; y += 3) for (let x = 2; x < W - 2; x += 3) { const i = y * W + x, l = Math.abs(t[i - W - 1] - 2 * t[i - W] + t[i - W + 1] - 2 * t[i - 1] + 4 * t[i] - 2 * t[i + 1] + t[i + W - 1] - 2 * t[i + W] + t[i + W + 1]) * 4; L[Math.min(1023, l | 0)]++; c++; } let u = 0, d = 0; while (d < 1023 && u + L[d] < c * 0.4) u += L[d++]; const r = (d + (c * 0.4 - u) / Math.max(1, L[d])) / 4 / 0.524 / 6; this.ruido += (r - this.ruido) * (this.n > 1 ? 0.1 : 1);
    for (let v = this.ruido > 3 ? 2 : this.ruido > 1.4 ? 1 : 0; v > 0; v--) alisa(t, W, H); for (let k = 0; k < n; k++) o[k] = t[k] < 0 ? 0 : t[k] > 254.5 ? 255 : t[k] + 0.5; }
  // lo que queda de ruido después de suavizar (para el que mide la profundidad)
  get resto() { return this.ruido * (this.ruido > 3 ? 0.3 : this.ruido > 1.4 ? 0.4 : 0.75); }
}
// 1-2-1 en las dos direcciones, en su sitio
let F = new Float32Array(0); export function alisa(t, W, H) { if (F.length < W * 2) F = new Float32Array(W * 2); for (let y = 0; y < H; y++) { const o = y * W; let a = t[o]; for (let x = 0; x < W; x++) { const v = t[o + x], b = x < W - 1 ? t[o + x + 1] : v; t[o + x] = (a + 2 * v + b) / 4; a = v; } } for (let x = 0; x < W; x++) F[x] = t[x]; for (let y = 0; y < H; y++) { const o = y * W, b = y < H - 1 ? o + W : o; for (let x = 0; x < W; x++) { const v = t[o + x], u = t[b + x]; t[o + x] = (F[x] + 2 * v + u) / 4; F[x] = v; } } }
// aclara una imagen de color con la misma ganancia, sin quemar lo claro, y le quita el grano si hay ruido
export function aclara(d, w, h, g, ruido, paso = 3) { if (g < 1.05) return; const T = new Uint8Array(256); for (let i = 0; i < 256; i++) { const v = i * g; T[i] = v < 170 ? v : 170 + 85 * (1 - Math.exp(-(v - 170) / 85)); } if (ruido > 1.4) { const t = new Float32Array(w * h); for (let c = 0; c < 3; c++) { for (let k = 0; k < w * h; k++) t[k] = d[k * paso + c]; for (let v = ruido > 3 ? 3 : 1; v > 0; v--) alisa(t, w, h); for (let k = 0; k < w * h; k++) d[k * paso + c] = t[k] + 0.5; } } for (let k = 0; k < w * h; k++) for (let c = 0; c < 3; c++) d[k * paso + c] = T[d[k * paso + c]]; }
