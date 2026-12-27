// Modo «Detalle»: Depth Anything V2 Small (Apache-2.0) con ONNX Runtime Web (WebGPU, o WASM si no hay WebGPU).
// Se ejecuta en un Worker: la imagen se reduce en la GPU con createImageBitmap y la IA no bloquea el dibujo.
// El modelo se descarga una sola vez de Hugging Face y queda guardado en la caché del navegador.
const HF = 'https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/';
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
const qs = new URLSearchParams(location.search);

import { ocioso } from './memoria.js';
export class DetailDepth {
  constructor() { this.uso = 0; ocioso('red de detalle', { hay: () => !!this.w && !this.busy, uso: () => this.uso, suelta: () => this.cierra() }); this.state = 'off'; this.busy = false; this.ep = ''; this.msg = ''; this.long = +(qs.get('dsize') || 280); this.fixed = +(qs.get('dfixed') || 0); this.seq = 0; this.wait = new Map(); }
  load(onProgress) { this.uso = performance.now();
    if (this.loading) return this.loading;
    this.state = 'loading';
    this.loading = new Promise((resolve, reject) => {
      try { this.w = new Worker(new URL('./detail-worker.js', import.meta.url), { type: 'module' }); }
      catch (e) { this.state = 'error'; this.msg = 'sin Worker'; reject(e); return; }
      this.w.onmessage = e => {
        const m = e.data;
        if (m.type === 'progress') { this.uso = performance.now(); onProgress?.(m.f, m.b); }
        else if (m.type === 'ready') { this.state = 'ready'; this.ep = m.ep; resolve(); }
        else if (m.type === 'error') { this.state = 'error'; this.msg = m.msg; reject(new Error(m.msg)); }
        else if (m.type === 'out') { const cb = this.wait.get(m.id); this.wait.delete(m.id); cb?.(m); }
      };
      this.w.onerror = e => { this.state = 'error'; this.msg = e.message || 'error del Worker'; reject(new Error(this.msg)); };
      this.w.postMessage({ type: 'load', ort: qs.get('ort') || ORT, hf: HF, model: qs.get('dmodel') || '', norm: qs.get('dnorm') !== '0' });
    });
    return this.loading;
  }
  cierra() { try { this.w?.terminate(); } catch {} this.w = null; this.loading = null; this.state = 'off'; for (const f of this.wait.values()) f({ error: 'cerrada' }); this.wait.clear(); }
  // Devuelve {data, w, h} con disparidad (mayor = más cerca)
  async infer(el, vw, vh, mirror) { this.uso = performance.now();
    const a = vw / vh; let w, h;
    if (this.fixed) { w = h = this.fixed; }
    else if (a >= 1) { w = Math.round(this.long / 14) * 14; h = Math.max(14, Math.round(this.long / a / 14) * 14); }
    else { h = Math.round(this.long / 14) * 14; w = Math.max(14, Math.round(this.long * a / 14) * 14); }
    const bmp = await createImageBitmap(el, { resizeWidth: w, resizeHeight: h, resizeQuality: 'low' });
    const id = ++this.seq;
    const r = await new Promise(res => { this.wait.set(id, res); this.w.postMessage({ type: 'infer', id, bmp, mirror: !!mirror }, [bmp]); });
    if (r.error) throw new Error(r.error);
    return { data: r.data, w: r.w, h: r.h };
  }
}
