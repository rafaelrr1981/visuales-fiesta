// Visuales 2 · máscara de personas: recorta a la gente de la imagen de una capa, entera o por partes (pelo, piel o ropa).
// Modelo: MediaPipe ImageSegmenter con selfie_multiclass_256x256 (0 fondo, 1 pelo, 2 piel del cuerpo, 3 piel de la cara, 4 ropa,
// 5 otros). Si ese modelo no llega (sin red la primera vez), la silueta entera sale de las máscaras del detector de cuerpos
// (pose_landmarker_lite, que la app ya trae): entonces no hay partes, solo la persona entera.
import { tarea } from './mptareas.js';
import { ocioso } from './memoria.js';
const MPT = 'lib/mpt/', abs = p => new URL(p, location.href).href;
const MPT_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/';
const SEG = 'selfie_multiclass_256x256.tflite', SEG_CDN = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/' + SEG;
const POSE = 'pose_landmarker_lite.task', POSE_CDN = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/' + POSE;
export const PARTES = { all: [1, 2, 3, 4, 5], hair: [1], skin: [2, 3], clothes: [4] };
export const PARTE_NOM = { all: 'Todo', hair: 'Pelo', skin: 'Piel', clothes: 'Ropa' };
async function bytesOf(urls) { for (const u of urls) { try { const r = await fetch(u); if (r.ok) return new Uint8Array(await r.arrayBuffer()); } catch {} } return null; }
const tmo = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('la tarjeta gráfica no responde')), ms))]);

// hilo: la red trabaja en marioneta-worker.js y el dibujo no espera por ella (mira()); sin él, o si no arranca, aquí mismo (run())
export class Personas {
  // talla: además del recorte puede pedir los cuerpos en metros (foco.js); entonces la suelta quien la creó, con cierra()
  constructor(hilo = false, talla = false) { this.uso = 0; this.talla = talla; if (hilo && !talla) ocioso('recorte de personas', { hay: () => this.state === 'ready' && !!this.w, uso: () => this.uso, suelta: () => { this.w.terminate(); this.w = null; this.ocupado = false; this.cb = null; this.state = 'off'; } }); this.hilo = hilo && typeof Worker === 'function'; this.ocupado = false; this.coste = 0; this.state = 'off'; this.err = ''; this.cv = document.createElement('canvas'); this.ts = 0; this.multi = false; }
  async start() {
    if (this.state === 'loading' || this.state === 'ready') return; this.uso = performance.now(); this.state = 'loading'; this.err = '';
    if (this.hilo) { try { await this.arrancaHilo(); return; } catch (e) { console.warn('Personas: sin hilo aparte', e); try { this.w?.terminate(); } catch {} this.w = null; this.hilo = false; } }
    try {
      let V = null, base = MPT_CDN;
      try { V = await import(abs(MPT + 'vision_bundle.mjs')); base = abs(MPT); } catch { V = await import(MPT_CDN + 'vision_bundle.mjs'); }
      const wasm = await bytesOf([abs(MPT + 'wasm/vision_wasm_internal.wasm'), MPT_CDN + 'wasm/vision_wasm_internal.wasm']);
      if (!wasm) throw new Error('no se pudo descargar MediaPipe: sin conexión');
      const fs = { wasmLoaderPath: base + 'wasm/vision_wasm_internal.js', wasmBinaryPath: URL.createObjectURL(new Blob([wasm], { type: 'application/wasm' })) };
      // la tarjeta gráfica con tiempo límite (en algunos móviles nunca arranca); si no, el procesador
      const mk = async f => { const g = d => tarea(() => f(d)); if (navigator.webdriver) return g('CPU'); try { return await tmo(g('GPU'), 15000); } catch (e) { console.warn('Personas: uso el procesador', e); return g('CPU'); } };
      const deBlob = b => URL.createObjectURL(new Blob([b])), seg = await bytesOf([abs(MPT + SEG), SEG_CDN]);   // el modelo, como archivo y no como bloque: ocupa la mitad (mpbase.js)
      if (seg) { const u = deBlob(seg); this.S = await mk(d => V.ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath: u, delegate: d }, runningMode: 'VIDEO', outputCategoryMask: true, outputConfidenceMasks: false })); URL.revokeObjectURL(u); this.multi = true; }
      else { const pose = await bytesOf([abs(MPT + POSE), POSE_CDN]); if (!pose) throw new Error('no se pudo descargar el modelo de personas: sin conexión');
        const u = deBlob(pose); this.S = await mk(d => V.PoseLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: u, delegate: d }, runningMode: 'VIDEO', numPoses: 6, minPoseDetectionConfidence: 0.4, minPosePresenceConfidence: 0.4, outputSegmentationMasks: true })); URL.revokeObjectURL(u); this.multi = false; }
      this.state = 'ready';
    } catch (e) { this.state = 'error'; this.err = e.message || String(e); console.warn('Personas', e); }
  }
  arrancaHilo() { return new Promise((si, no) => { let dlg = navigator.webdriver ? 'CPU' : null; try { const d = JSON.parse(localStorage.getItem('vf2.mpHilo') || 'null'); if (d?.dlg === 'CPU') dlg = 'CPU'; } catch {}
    const w = this.w = new Worker(new URL('./marioneta-worker.js', import.meta.url), { type: 'module' }), t = setTimeout(() => no(new Error('tarda demasiado')), 45000); if (!dlg) globalThis.__mpGpuAt = performance.now();
    w.onerror = e => { clearTimeout(t); no(new Error(e.message || 'no arranca')); }; w.onmessage = ({ data: d }) => { if (d.tipo === 'va') return; if (d.tipo === 'listo') { clearTimeout(t); this.multi = d.multi; this.state = 'ready'; si(); return; } if (d.tipo === 'error') { this.ocupado = false; if (this.state !== 'ready') { clearTimeout(t); no(new Error(d.msg)); } return; }
      // solo la última respuesta deja pedir otra: si no, tras un arranque lento iba siempre una por detrás
      if (d.tipo === 'visto') { const f = this.cb; if (d.n === this.n) { this.ocupado = false; this.cb = null; this.libre = performance.now() + Math.min(150, (d.ms || 0) * (self.__justo || 0)); } this.coste = this.coste * 0.8 + d.ms * 0.2; if (f && d.seg) f(d.seg, d.tallas); } }; w.postMessage({ tipo: 'arranca', seg: true, dlg }); }); }
  cierra() { this.w?.terminate(); this.w = null; this.ocupado = false; this.cb = null; this.state = 'off'; try { this.S?.close(); } catch {} this.S = null; }
  // pide la máscara de el y sigue; r llega a cb cuando está. Una cada vez
  mira(el, cb, mas = '') { this.uso = performance.now(); if (this.state !== 'ready') return; if (!this.hilo) { let r = null; const t0 = performance.now(); if (t0 < (this.libre || 0)) return; try { r = this.run(el); } catch (e) { console.warn('Personas', e); } const d = performance.now() - t0; this.libre = d > 45 ? performance.now() + d * 2 : 0; if (r) cb(r); return; }
    if (this.ocupado && performance.now() - this.tO < 4000 || performance.now() < (this.libre || 0)) return; const c = this.lienzo(el, mas ? 512 : 256); if (!c) return; this.ocupado = true; this.tO = performance.now(); this.cb = cb; const n = this.n = (this.n || 0) + 1; createImageBitmap(c).then(bm => this.w.postMessage({ tipo: 'mira', que: 'seg', mas, bm, ts: performance.now(), n }, [bm])).catch(() => { this.ocupado = false; }); }
  // 256 bastan para el recorte; para medir cuerpos (tallas), 512
  lienzo(el, lado = 256) { const w0 = el.videoWidth || el.naturalWidth || el.width, h0 = el.videoHeight || el.naturalHeight || el.height; if (!w0 || !h0) return null;
    const k = lado / Math.max(w0, h0), w = Math.max(8, Math.round(w0 * k / 4) * 4), h = Math.max(8, Math.round(h0 * k / 4) * 4), c = this.cv; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } c.getContext('2d').drawImage(el, 0, 0, w, h); return c; }
  // categoría de cada píxel (Uint8Array w×h) de la imagen el, a 256 px en el lado largo; en el modo de reserva, 1 = persona
  run(el) {
    if (this.state !== 'ready') return null;
    const c = this.lienzo(el); if (!c) return null; const w = c.width, h = c.height;
    this.ts = Math.max(this.ts + 1, Math.round(performance.now()));
    if (this.multi) { const r = this.S.segmentForVideo(c, this.ts), m = r.categoryMask; const out = m ? { a: m.getAsUint8Array().slice(), w: m.width, h: m.height } : null; r.close?.(); return out; }
    const r = this.S.detectForVideo(c, this.ts), ms = r.segmentationMasks || [], out = new Uint8Array(w * h);
    for (const m of ms) { const f = m.getAsFloat32Array(); for (let i = 0; i < f.length && i < out.length; i++) if (f[i] > 0.5) out[i] = 1; m.close?.(); }
    r.close?.(); return { a: out, w, h };
  }
}
