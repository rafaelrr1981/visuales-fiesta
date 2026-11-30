// Modo «Detalle»: Depth Anything V2 Small (Apache-2.0) con ONNX Runtime Web (WebGPU, o WASM si no hay WebGPU).
// El modelo se descarga una sola vez de Hugging Face y queda guardado en la caché del navegador.
const HF = 'https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/';
const qs = new URLSearchParams(location.search);

async function fetchCached(url, onProgress) {
  let cache = null;
  try { cache = await caches.open('visuales-modelos-v1'); const hit = await cache.match(url); if (hit) return new Uint8Array(await hit.arrayBuffer()); } catch {}
  const res = await fetch(url, { mode: 'cors' });
  if (!res.ok) throw new Error('descarga ' + res.status);
  const total = +res.headers.get('content-length') || 0; const reader = res.body.getReader(); const parts = []; let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; onProgress?.(total ? got / total : 0, got); }
  const buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
  try { await cache?.put(url, new Response(buf.slice(), { headers: { 'content-type': 'application/octet-stream' } })); } catch {}
  return buf;
}

function f32ToF16(f) {
  const out = new Uint16Array(f.length), fv = new Float32Array(1), iv = new Uint32Array(fv.buffer);
  for (let i = 0; i < f.length; i++) {
    fv[0] = f[i]; const x = iv[0]; const s = (x >> 16) & 0x8000; let e = ((x >> 23) & 0xff) - 112; let m = x & 0x7fffff;
    if (e <= 0) out[i] = s; else if (e >= 31) out[i] = s | 0x7c00; else out[i] = s | (e << 10) | (m >> 13);
  }
  return out;
}
function f16ToF32(h) {
  const out = new Float32Array(h.length);
  for (let i = 0; i < h.length; i++) { const x = h[i], s = x & 0x8000 ? -1 : 1, e = (x >> 10) & 31, m = x & 1023;
    out[i] = e === 0 ? s * m * 5.960464477539063e-8 : e === 31 ? s * Infinity : s * (1 + m / 1024) * Math.pow(2, e - 15); }
  return out;
}

export class DetailDepth {
  constructor() { this.state = 'off'; this.busy = false; this.sess = null; this.ep = ''; this.msg = ''; this.long = +(qs.get('dsize') || 364); }
  async load(onProgress) {
    if (this.state === 'ready' || this.state === 'loading') return this.loading;
    this.state = 'loading';
    this.loading = (async () => {
      try {
        const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
        const ort = await import(qs.get('ort') ? qs.get('ort') + 'ort.webgpu.bundle.min.mjs' : ORT + 'ort.webgpu.bundle.min.mjs');
        ort.env.wasm.wasmPaths = qs.get('ort') || ORT;
        ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1;
        let gpu = false, f16 = false;
        try { const ad = await navigator.gpu?.requestAdapter(); gpu = !!ad; f16 = !!ad?.features.has('shader-f16'); } catch {}
        const file = qs.get('dmodel') || HF + (gpu && f16 ? 'model_fp16.onnx' : 'model_quantized.onnx');
        const buf = await fetchCached(file, onProgress);
        const tries = gpu ? [['webgpu'], ['wasm']] : [['wasm']];
        let err;
        for (const eps of tries) {
          try { this.sess = await ort.InferenceSession.create(buf, { executionProviders: eps, graphOptimizationLevel: 'all' }); this.ep = eps[0]; break; }
          catch (e) { err = e; }
        }
        if (!this.sess) throw err;
        this.ort = ort; this.inName = this.sess.inputNames[0]; this.outName = this.sess.outputNames[0];
        this.norm = qs.get('dnorm') !== '0'; this.fixed = +(qs.get('dfixed') || 0);
        this.state = 'ready';
      } catch (e) { this.state = 'error'; this.msg = String(e?.message || e); throw e; }
    })();
    return this.loading;
  }
  // Ejecuta la red sobre un elemento de vídeo/imagen. Devuelve {data, w, h} con disparidad (mayor = más cerca).
  async infer(el, vw, vh, mirror) {
    const a = vw / vh; let w, h;
    if (this.fixed) { w = h = this.fixed; }
    else if (a >= 1) { w = Math.round(this.long / 14) * 14; h = Math.max(14, Math.round(this.long / a / 14) * 14); }
    else { h = Math.round(this.long / 14) * 14; w = Math.max(14, Math.round(this.long * a / 14) * 14); }
    if (!this.cv || this.cv.width !== w || this.cv.height !== h) { this.cv = new OffscreenCanvas(w, h); this.cx = this.cv.getContext('2d', { willReadFrequently: true }); }
    const cx = this.cx; cx.setTransform(mirror ? -1 : 1, 0, 0, 1, mirror ? w : 0, 0); cx.drawImage(el, 0, 0, w, h);
    const px = cx.getImageData(0, 0, w, h).data, n = w * h, x = new Float32Array(3 * n);
    const mean = this.norm ? [0.485, 0.456, 0.406] : [0, 0, 0], std = this.norm ? [0.229, 0.224, 0.225] : [1, 1, 1];
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = (px[i * 4 + c] / 255 - mean[c]) / std[c];
    let out;
    try { out = await this.sess.run({ [this.inName]: new this.ort.Tensor('float32', x, [1, 3, h, w]) }); }
    catch (e) { out = await this.sess.run({ [this.inName]: new this.ort.Tensor('float16', f32ToF16(x), [1, 3, h, w]) }); }
    const t = out[this.outName]; let d = t.data;
    if (d instanceof Uint16Array) d = f16ToF32(d); else if (!(d instanceof Float32Array)) d = Float32Array.from(d);
    const dims = t.dims; const oh = dims[dims.length - 2], ow = dims[dims.length - 1];
    return { data: d, w: ow, h: oh };
  }
}
