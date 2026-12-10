// VISUALES 2 · LUGARES: tus fotos (casas, salas, la pista…) convertidas en pixel art con relieve para el modo diorama.
// Todo en el móvil y sin coste: el pixelador (pixelart.js), la profundidad de la app (Depth Anything si está
// descargado; si no, la red rápida) y unas máscaras de cielo, agua y luces para darles vida al dibujarlas.
import { pixelate, styleFrom, paletteOK, toOK } from './pixelart.js';

// ---------- estilos ----------
// «Verano PS2»: paleta y color medio sacados de tu vídeo de referencia (cielo azul intenso, agua turquesa, madera)
const VERANO = ["#013de8","#071510","#152827","#176397","#188bbb","#224940","#22576a","#2b3633","#2fa8cb","#316ae4","#3e643c","#44473e","#508995","#56c7e7","#5b5d51","#5c8af7","#658e3e","#757563","#80a3f6","#8bb34d","#9bb8f4","#a19a85","#b4e566","#b7d0f9","#beb9b2","#cbe3f5","#e1d19f","#f0f5f6"];
export const STYLES = [
  { id: 'auto', name: 'Colores de cada foto' },
  { id: 'verano', name: 'Verano PS2', pal: VERANO, stats: { mean: [0.555, -0.033, -0.054], sd: [0.189, 0.031, 0.094] }, mix: 0.45, sat: 1.35 },
  { id: 'atardecer', name: 'Atardecer', pal: ['#120a1c', '#2c1238', '#5a1c4a', '#9a2c50', '#d8484a', '#f07c48', '#ffb15c', '#ffe08a', '#fff4d8', '#1c1430', '#3a2a5c', '#6a4a8a', '#a87ab8', '#2a1a14', '#5a3424', '#8c5a3a', '#c48a5a', '#16201c', '#2c4030', '#4e6a40'], stats: { mean: [0.55, 0.05, 0.06], sd: [0.2, 0.06, 0.07] }, mix: 0.5 },
  { id: 'noche', name: 'Noche de neón', pal: ['#05030c', '#0e0a24', '#1a1448', '#2a2a7a', '#3c4cc0', '#6a8cf0', '#c0d8ff', '#ff3df0', '#a01890', '#00f0ff', '#0090a8', '#39ff14', '#ffe600', '#ff7a00', '#ff2d55', '#ffffff', '#3a3448', '#6c6480'], stats: { mean: [0.38, 0.02, -0.06], sd: [0.2, 0.08, 0.1] }, mix: 0.55, sat: 1.3 },
  { id: 'gameboy', name: 'Game Boy', pal: ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'], mix: 0.2, sat: 0.6, dither: 0.9 },
  { id: 'propio', name: 'Mi estilo (de tus referencias)' },
];
export function styleOpts(id, custom) {
  const s = id === 'propio' ? custom : STYLES.find(x => x.id === id);
  if (!s || id === 'auto') return {};
  if (id === 'propio') return s && s.palette ? { palette: s.palette, stats: s.stats, statsMix: 0.6 } : {};
  return { palette: paletteOK(s.pal), stats: s.stats, statsMix: s.mix ?? 0.5, sat: s.sat ?? 1.25, dither: s.dither };
}
// «entrenar» con imágenes de referencia: paleta, color medio y tamaño de píxel
export async function learnStyle(files) {
  const imgs = [];
  for (const f of files) { const b = await createImageBitmap(f); const s = Math.min(1, 640 / Math.max(b.width, b.height)), w = Math.round(b.width * s), h = Math.round(b.height * s);
    const c = new OffscreenCanvas(w, h), x = c.getContext('2d'); x.imageSmoothingEnabled = s >= 1 ? false : true; x.drawImage(b, 0, 0, w, h); imgs.push({ w, h, data: x.getImageData(0, 0, w, h).data }); b.close?.(); }
  return styleFrom(imgs, 28);
}

// ---------- procesado de una foto ----------
// depthFn(canvas) → { data (disparidad: mayor = más cerca), w, h } o null
export async function makePlace(src, { cols = 192, style = {}, depthFn, outline = 0.75, dither = 0.6, name = '' } = {}) {
  const sw = src.videoWidth || src.naturalWidth || src.width, sh = src.videoHeight || src.naturalHeight || src.height; if (!sw || !sh) throw new Error('imagen vacía');
  const ww = Math.min(1024, cols * 4), wh = Math.max(8, Math.round(ww * sh / sw)), cv = document.createElement('canvas'); cv.width = ww; cv.height = wh;
  const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, ww, wh); const id = x.getImageData(0, 0, ww, wh);
  let dep = null; try { const d = depthFn ? await depthFn(cv) : null; if (d) dep = resampleNorm(d, ww, wh); } catch (e) { console.warn('profundidad', e); }
  if (!dep) { dep = new Float32Array(ww * wh); for (let y = 0; y < wh; y++) dep.fill(0.15 + 0.85 * (y / wh) ** 1.5, y * ww, (y + 1) * ww); }   // sin profundidad: suelo inclinado
  await new Promise(r => setTimeout(r, 0));
  const r = pixelate(id.data, ww, wh, { cols, outline, dither: style.dither ?? dither, depth: dep, ...style });
  const geo = masks(r);
  return { id: 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, t: Date.now(), w: r.w, h: r.h, img: new Uint8Array(r.img.buffer.slice(0)), geo, pal: r.pal, aspect: sw / sh };
}
// profundidad → tamaño de trabajo, normalizada 0 (fondo) … 1 (lo más cercano) con percentiles
function resampleNorm(d, W, H) {
  const out = new Float32Array(W * H), sx = d.w / W, sy = d.h / H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const fx = Math.min(d.w - 1.001, (x + 0.5) * sx - 0.5), fy = Math.min(d.h - 1.001, (y + 0.5) * sy - 0.5), x0 = Math.max(0, Math.floor(fx)), y0 = Math.max(0, Math.floor(fy)), ax = fx - x0, ay = fy - y0;
    const a = d.data[y0 * d.w + x0], b = d.data[y0 * d.w + x0 + 1], c = d.data[(y0 + 1) * d.w + x0], e = d.data[(y0 + 1) * d.w + x0 + 1]; out[y * W + x] = (a * (1 - ax) + b * ax) * (1 - ay) + (c * (1 - ax) + e * ax) * ay; }
  const s = Float32Array.from(out).sort(), lo = s[Math.floor(s.length * 0.02)], hi = s[Math.floor(s.length * 0.985)], k = 1 / Math.max(1e-6, hi - lo);
  for (let i = 0; i < out.length; i++) out[i] = Math.max(0, Math.min(1, (out[i] - lo) * k));
  return out;
}
// máscaras del pixel art: R profundidad, G cielo, B agua, A luces
function masks(r) {
  const { w, h, idx, lab: C, dep } = r, n = w * h, geo = new Uint8Array(n * 4), sky = new Uint8Array(n), water = new Uint8Array(n);
  const L = i => C[idx[i] * 3], A = i => C[idx[i] * 3 + 1], B = i => C[idx[i] * 3 + 2];
  // cielo: lejos, claro o azul, conectado con el borde de arriba
  const skyC = i => dep[i] < 0.1 && Math.floor(i / w) < h * 0.75 && ((B(i) < -0.035 && L(i) > 0.4) || (L(i) > 0.8 && Math.abs(A(i)) < 0.025 && B(i) < 0.012));
  const st = []; for (let x = 0; x < w; x++) if (skyC(x)) { sky[x] = 1; st.push(x); }
  while (st.length) { const i = st.pop(), x = i % w, y = (i / w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (!sky[j] && skyC(j)) { sky[j] = 1; st.push(j); } } }
  { let s = 0; for (let i = 0; i < n; i++) s += sky[i]; if (s < n * 0.03) sky.fill(0); }   // un trocito no es cielo
  // agua: azul o turquesa, bajo el horizonte, en manchas grandes
  const wc = i => !sky[i] && Math.floor(i / w) > h * 0.3 && B(i) < -0.035 && A(i) < 0.03 && Math.hypot(A(i), B(i)) > 0.05 && L(i) > 0.3;
  const seen = new Uint8Array(n), minA = Math.max(24, n * 0.006);
  for (let s0 = 0; s0 < n; s0++) { if (seen[s0] || !wc(s0)) continue; const comp = [s0], q = [s0]; seen[s0] = 1;
    while (q.length) { const i = q.pop(), x = i % w, y = (i / w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (!seen[j] && wc(j)) { seen[j] = 1; q.push(j); comp.push(j); } } }
    if (comp.length < minA) continue;
    // el agua es horizontal: hacia abajo está cada vez más cerca (la carrocería de un coche o una pared azul, no)
    let gv = 0, gh = 0, m = 0; for (const i of comp) { const x = i % w, y = (i / w) | 0; if (y + 1 < h && x + 1 < w) { gv += dep[i + w] - dep[i]; gh += Math.abs(dep[i + 1] - dep[i]); m++; } }
    gv /= Math.max(1, m); gh /= Math.max(1, m); if (gv > 0.0015 && gv > gh * 0.6) for (const i of comp) water[i] = 1; }
  for (let i = 0; i < n; i++) { geo[i * 4] = Math.round(dep[i] * 255); geo[i * 4 + 1] = sky[i] * 255; geo[i * 4 + 2] = water[i] * 255; geo[i * 4 + 3] = !sky[i] && L(i) > 0.86 ? 255 : 0; }
  return geo;
}

// ---------- almacén (IndexedDB) ----------
const DB = 'visuales2-lugares';
function db() { return new Promise((ok, ko) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('places', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }); }
async function tx(mode, f) { const d = await db(); return new Promise((ok, ko) => { const t = d.transaction('places', mode), s = t.objectStore('places'); let res; const q = f(s); if (q) q.onsuccess = () => { res = q.result; }; t.oncomplete = () => { d.close(); ok(res); }; t.onerror = () => { d.close(); ko(t.error); }; }); }
export const Places = {
  list: async () => ((await tx('readonly', s => s.getAll())) || []).sort((a, b) => (a.order ?? a.t) - (b.order ?? b.t)),
  put: p => tx('readwrite', s => s.put(p)),
  del: id => tx('readwrite', s => s.delete(id)),
  clear: () => tx('readwrite', s => s.clear()),
};
// miniatura (canvas) del pixel art
export function thumb(p, scale = 1) { const c = document.createElement('canvas'); c.width = p.w; c.height = p.h; const x = c.getContext('2d'); x.putImageData(new ImageData(new Uint8ClampedArray(p.img), p.w, p.h), 0, 0);
  if (scale === 1) return c; const d = document.createElement('canvas'); d.width = p.w * scale; d.height = p.h * scale; const y = d.getContext('2d'); y.imageSmoothingEnabled = false; y.drawImage(c, 0, 0, d.width, d.height); return d; }
export { toOK };
