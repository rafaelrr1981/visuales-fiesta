// Fotos → piezas de los mundos. Personaje: si hay una cara, se recorta (con el pelo) para ponerla sobre el cuerpo
// estándar y se toman los colores de piel, pelo y ropa; si no hay cara, se entiende que es un perro y se recorta
// entero. Objeto: se recorta del fondo. Paisaje: la foto tal cual (cada mundo la pasa a su paleta).
// El recorte usa U²-Netp (Apache-2.0, 4,6 MB) con ONNX Runtime Web en WebAssembly: funciona sin conexión.
let ortP = null, sessP = null, faceFn = null;
export function setFaceDetector(fn) { faceFn = fn; }
const base = () => new URL('./', location.href).href;
async function session() {
  return sessP ||= (async () => {
    ortP ||= import('./third_party/ort/ort.wasm.min.mjs'); const ort = await ortP;
    ort.env.wasm.wasmPaths = base() + 'third_party/ort/'; ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false;
    return ort.InferenceSession.create(base() + 'third_party/u2netp/u2netp.onnx', { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  })();
}
export function canvasOf(src, max = 1024) {
  const w = src.naturalWidth || src.videoWidth || src.width, h = src.naturalHeight || src.videoHeight || src.height, k = Math.min(1, max / Math.max(w, h));
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k)); cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height); return cv;
}
export async function fileCanvas(file, max = 1024) { const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); const cv = canvasOf(bmp, max); bmp.close && bmp.close(); return cv; }
// mapa de «lo que destaca» (0..1) a 320×320
async function saliency(cv) {
  const s = await session(), ort = await ortP, S = 320, c = document.createElement('canvas'); c.width = S; c.height = S; const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(cv, 0, 0, S, S); const d = x.getImageData(0, 0, S, S).data, inp = new Float32Array(3 * S * S), m = [0.485, 0.456, 0.406], sd = [0.229, 0.224, 0.225];
  let mx = 1; for (let i = 0; i < d.length; i++) if ((i & 3) !== 3 && d[i] > mx) mx = d[i];
  for (let i = 0; i < S * S; i++) for (let k = 0; k < 3; k++) inp[k * S * S + i] = (d[i * 4 + k] / mx - m[k]) / sd[k];
  const out = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', inp, [1, 3, S, S]) }), o = out[s.outputNames[0]].data;
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < o.length; i++) { if (o[i] < lo) lo = o[i]; if (o[i] > hi) hi = o[i]; }
  const r = new Float32Array(S * S); for (let i = 0; i < S * S; i++) r[i] = (o[i] - lo) / (hi - lo + 1e-6); return r;
}
// plan B sin red neuronal: el fondo es lo que se parece a los bordes de la foto
function borderMask(cv) {
  const S = 160, c = document.createElement('canvas'); c.width = S; c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(cv, 0, 0, S, S);
  const d = x.getImageData(0, 0, S, S).data, edge = []; for (let i = 0; i < S; i++) for (const [a, b] of [[i, 0], [i, S - 1], [0, i], [S - 1, i]]) { const o = (b * S + a) * 4; edge.push([d[o], d[o + 1], d[o + 2]]); }
  const r = new Float32Array(320 * 320); for (let j = 0; j < 320; j++) for (let i = 0; i < 320; i++) { const o = ((j >> 1) * S + (i >> 1)) * 4; let best = 1e9;
    for (let k = 0; k < edge.length; k += 3) { const e = edge[k], dd = (d[o] - e[0]) ** 2 + (d[o + 1] - e[1]) ** 2 + (d[o + 2] - e[2]) ** 2; if (dd < best) best = dd; }
    r[j * 320 + i] = Math.min(1, Math.sqrt(best) / 90); } return r;
}
// recorta según la máscara (con un borde suave) y ajusta el lienzo a lo que queda
function cutout(cv, mask, box) {
  const [bx, by, bw, bh] = box || [0, 0, cv.width, cv.height], W = Math.max(1, Math.round(bw)), H = Math.max(1, Math.round(bh));
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(cv, bx, by, bw, bh, 0, 0, W, H);
  const img = x.getImageData(0, 0, W, H), d = img.data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = Math.min(319, Math.floor((bx + i * bw / W) / cv.width * 320)), v = Math.min(319, Math.floor((by + j * bh / H) / cv.height * 320));
    const m = mask[v * 320 + u], a = Math.max(0, Math.min(1, (m - 0.3) / 0.3)); d[(j * W + i) * 4 + 3] = Math.round(a * 255); if (a > 0.5) { x0 = Math.min(x0, i); y0 = Math.min(y0, j); x1 = Math.max(x1, i); y1 = Math.max(y1, j); } }
  x.putImageData(img, 0, 0); if (x1 < 0) { c.ox = 0; c.oy = 0; return c; }
  const out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1; out.getContext('2d').drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height); out.ox = x0; out.oy = y0; return out;
}
function avgColor(cv, x0, y0, w, h, mask) {
  const x = cv.getContext('2d', { willReadFrequently: true }), X = Math.max(0, Math.round(x0)), Y = Math.max(0, Math.round(y0)), Wd = Math.max(1, Math.min(cv.width - X, Math.round(w))), Hd = Math.max(1, Math.min(cv.height - Y, Math.round(h)));
  if (Wd < 1 || Hd < 1 || X >= cv.width || Y >= cv.height) return null; const d = x.getImageData(X, Y, Wd, Hd).data; let r = 0, g = 0, b = 0, n = 0;
  for (let j = 0; j < Hd; j++) for (let i = 0; i < Wd; i++) { if (mask) { const u = Math.min(319, Math.floor((X + i) / cv.width * 320)), v = Math.min(319, Math.floor((Y + j) / cv.height * 320)); if (mask[v * 320 + u] < 0.5) continue; }
    const o = (j * Wd + i) * 4; r += d[o]; g += d[o + 1]; b += d[o + 2]; n++; }
  if (n < 4) return null; const h2 = v => Math.round(v / n).toString(16).padStart(2, '0'); return '#' + h2(r) + h2(g) + h2(b);
}
// perro: se queda con la mancha más grande del recorte (fuera bicis, sillas o manos sueltas) y se ajusta el lienzo
function keepMain(cv) {
  const W = cv.width, H = cv.height; if (W < 4 || H < 4) return cv; const x = cv.getContext('2d', { willReadFrequently: true }), img = x.getImageData(0, 0, W, H), d = img.data;
  const lab = new Int32Array(W * H).fill(-1), sizes = []; let best = -1, bs = 0;
  for (let p = 0; p < W * H; p++) { if (lab[p] >= 0 || d[p * 4 + 3] < 128) continue; const id = sizes.length; let n = 0; const st = [p]; lab[p] = id;
    while (st.length) { const q = st.pop(); n++; const qx = q % W, qy = (q / W) | 0;
      for (const [nx, ny] of [[qx + 1, qy], [qx - 1, qy], [qx, qy + 1], [qx, qy - 1]]) { if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const r = ny * W + nx; if (lab[r] < 0 && d[r * 4 + 3] >= 128) { lab[r] = id; st.push(r); } } }
    sizes.push(n); if (n > bs) { bs = n; best = id; } }
  if (best < 0 || sizes.length < 2) return cv;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let p = 0; p < W * H; p++) { const keep = lab[p] === best || (lab[p] >= 0 && sizes[lab[p]] > bs * 0.35); if (!keep) d[p * 4 + 3] = 0; else if (d[p * 4 + 3] >= 128) { const px = p % W, py = (p / W) | 0; x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); } }
  x.putImageData(img, 0, 0); if (x1 < 0) return cv;
  const out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1; out.getContext('2d').drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height); return out;
}
export const subjectMask = cv => mask(cv);   // recorte del sujeto a 320×320 (lo usa Vector 3D)
async function mask(cv) { try { return await saliency(cv); } catch (e) { console.warn('U²-Net no disponible, recorte por color de fondo', e); return borderMask(cv); } }
// ---------- personaje (cara sobre cuerpo estándar) o perro completo ----------
export async function makeCharacter(cv, prefer) {
  const src = canvasOf(cv, 640);   // la foto (pequeña) para poder rehacerlo como persona o como perro
  let det = null; if (prefer !== 'dog' && faceFn) try { det = await faceFn(cv); } catch {}
  if (det && prefer !== 'dog') {
    const b = det.boundingBox, W = cv.width, H = cv.height, fw = b.width * W, fh = b.height * H, cx = b.xCenter * W, cy = b.yCenter * H;
    const s = Math.max(fw * 1.75, fh * 1.9), box = [cx - s / 2, cy - s * 0.58, s, s], lm = det.landmarks || [], mo = lm[3] ? [lm[3].x * W, lm[3].y * H] : [cx, cy + fh * 0.25];
    const crop = document.createElement('canvas'); crop.width = 512; crop.height = 512; crop.getContext('2d').drawImage(cv, box[0], box[1], box[2], box[3], 0, 0, 512, 512);
    const m = await mask(crop), head = cutout(crop, m), sq = document.createElement('canvas'), z = Math.max(head.width, head.height); sq.width = sq.height = 256;   // cara en alta: a 1080 líneas la cabeza ocupa ~110 px
    sq.getContext('2d').drawImage(head, (z - head.width) / 2 * 256 / z, (z - head.height) * 256 / z, head.width * 256 / z, head.height * 256 / z);
    // centro de la boca dentro de la cabeza (0-1): para los gestos de la cara al bailar
    const kc = 512 / s, cl = v => Math.max(0.05, Math.min(0.95, v)), mouth = [cl(((z - head.width) / 2 + (mo[0] - box[0]) * kc - (head.ox || 0)) / z), cl(((z - head.height) + (mo[1] - box[1]) * kc - (head.oy || 0)) / z)];
    const full = await mask(cv);
    const skin = avgColor(cv, cx - fw * 0.18, cy - fh * 0.05, fw * 0.36, fh * 0.3) || '#e0a77e', hair = avgColor(cv, cx - fw * 0.3, cy - fh * 0.95, fw * 0.6, fh * 0.25, full) || '#3a2a1a';
    const shirt = avgColor(cv, cx - fw * 0.6, cy + fh * 0.95, fw * 1.2, fh * 0.7, full) || ['#d0453a', '#3a7bd5', '#3fae6a', '#8e5ad6', '#f2b33d'][(Math.random() * 5) | 0];
    const pants = avgColor(cv, cx - fw * 0.5, cy + fh * 2.6, fw, fh * 0.8, full) || '#2b3a67';
    return { type: 'char', sub: 'person', head: sq, colors: { skin, hair, shirt, pants }, thumb: sq, mouth, src };
  }
  const m = await mask(cv), sprite = cutout(cv, m);
  const sp = keepMain(sprite); return { type: 'char', sub: 'dog', sprite: sp, thumb: sp, src };
}
// personajes guardados antes de que se midiera la boca: se busca la cara en la propia cabeza recortada
export async function findMouth(it) {
  let det = null; if (faceFn && it.head) try { det = await faceFn(it.head); } catch {}
  const lm = det && det.landmarks; if (lm && lm[3]) return [Math.max(0.05, Math.min(0.95, lm[3].x)), Math.max(0.05, Math.min(0.95, lm[3].y))];
  if (det) { const b = det.boundingBox; return [b.xCenter, Math.min(0.95, b.yCenter + b.height * 0.25)]; } return [0.5, 0.74];
}
export async function makeObject(cv) { const m = await mask(cv), sprite = cutout(cv, m); return { type: 'obj', cat: 'sorpresa', sprite, thumb: sprite }; }
export function makeLandscape(cv) { return { type: 'land', image: canvasOf(cv, 2048), thumb: cv }; }
// ---------- guardado (IndexedDB «leafar-mundos») ----------
let dbP = null;
const db = () => dbP ||= new Promise((res, rej) => { const q = indexedDB.open('leafar2-mundos', 1); q.onupgradeneeded = () => q.result.createObjectStore('items', { keyPath: 'id' }); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
const toBlob = cv => new Promise(r => cv.toBlob(r, 'image/png'));
async function toCanvas(blob) { const b = await createImageBitmap(blob); const cv = document.createElement('canvas'); cv.width = b.width; cv.height = b.height; cv.getContext('2d').drawImage(b, 0, 0); b.close && b.close(); return cv; }
const CV_KEYS = ['head', 'sprite', 'image', 'thumb', 'src'];
export async function saveItem(it) { const rec = { ...it }; for (const k of CV_KEYS) if (rec[k]) rec[k] = await toBlob(rec[k]); const d = await db(); await new Promise((res, rej) => { const t = d.transaction('items', 'readwrite'); t.objectStore('items').put(rec); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
export async function deleteItem(id) { const d = await db(); await new Promise(res => { const t = d.transaction('items', 'readwrite'); t.objectStore('items').delete(id); t.oncomplete = res; t.onerror = res; }); }
export async function loadItems() {
  try { const d = await db(); const all = await new Promise((res, rej) => { const q = d.transaction('items').objectStore('items').getAll(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
    for (const it of all) for (const k of CV_KEYS) if (it[k]) it[k] = await toCanvas(it[k]); return all.sort((a, b) => a.created - b.created); } catch { return []; }
}
