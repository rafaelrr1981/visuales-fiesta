// Worker del modo «Detalle»: Depth Anything V2 Small con ONNX Runtime Web fuera del hilo principal,
// para que la IA no frene la imagen ni la interfaz.
let ort = null, sess = null, inName = '', outName = '', norm = true, cv = null, cx = null;

async function fetchCached(url) {
  let cache = null;
  try { cache = await caches.open('visuales-modelos-v1'); const hit = await cache.match(url); if (hit) return new Uint8Array(await hit.arrayBuffer()); } catch {}
  const res = await fetch(url, { mode: 'cors' }); if (!res.ok) throw new Error('descarga ' + res.status);
  const total = +res.headers.get('content-length') || 0; const reader = res.body.getReader(); const parts = []; let got = 0, lastP = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length;
    const now = Date.now(); if (now - lastP > 250) { lastP = now; postMessage({ type: 'progress', f: total ? got / total : 0, b: got }); } }
  const buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
  try { await cache?.put(url, new Response(buf.slice(), { headers: { 'content-type': 'application/octet-stream' } })); } catch {}
  return buf;
}
function f32ToF16(f) {
  const out = new Uint16Array(f.length), fv = new Float32Array(1), iv = new Uint32Array(fv.buffer);
  for (let i = 0; i < f.length; i++) { fv[0] = f[i]; const x = iv[0]; const s = (x >> 16) & 0x8000; const e = ((x >> 23) & 0xff) - 112; const m = x & 0x7fffff;
    out[i] = e <= 0 ? s : e >= 31 ? s | 0x7c00 : s | (e << 10) | (m >> 13); }
  return out;
}
function f16ToF32(h) {
  const out = new Float32Array(h.length);
  for (let i = 0; i < h.length; i++) { const x = h[i], s = x & 0x8000 ? -1 : 1, e = (x >> 10) & 31, m = x & 1023;
    out[i] = e === 0 ? s * m * 5.960464477539063e-8 : e === 31 ? s * Infinity : s * (1 + m / 1024) * Math.pow(2, e - 15); }
  return out;
}

onmessage = async e => {
  const m = e.data;
  if (m.type === 'load') {
    try {
      ort = await import(m.ort + 'ort.webgpu.bundle.min.mjs');
      ort.env.wasm.wasmPaths = m.ort; ort.env.wasm.numThreads = 1;
      let gpu = false, f16 = false;
      try { const ad = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }); gpu = !!ad; f16 = !!ad?.features.has('shader-f16'); } catch {}
      const file = m.model || m.hf + (gpu && f16 ? 'model_fp16.onnx' : 'model_quantized.onnx');
      const buf = await fetchCached(file);
      let err = null;
      for (const eps of gpu ? [['webgpu'], ['wasm']] : [['wasm']]) {
        try { sess = await ort.InferenceSession.create(buf, { executionProviders: eps, graphOptimizationLevel: 'all' }); postMessage({ type: 'ready', ep: eps[0] }); break; }
        catch (x) { err = x; }
      }
      if (!sess) throw err;
      inName = sess.inputNames[0]; outName = sess.outputNames[0]; norm = m.norm !== false;
    } catch (x) { postMessage({ type: 'error', msg: String(x?.message || x) }); }
    return;
  }
  if (m.type === 'infer') {
    try {
      const bmp = m.bmp, w = bmp.width, h = bmp.height;
      if (!cv || cv.width !== w || cv.height !== h) { cv = new OffscreenCanvas(w, h); cx = cv.getContext('2d', { willReadFrequently: true }); }
      cx.setTransform(m.mirror ? -1 : 1, 0, 0, 1, m.mirror ? w : 0, 0); cx.drawImage(bmp, 0, 0); bmp.close();
      const px = cx.getImageData(0, 0, w, h).data, n = w * h, x = new Float32Array(3 * n);
      const mean = norm ? [0.485, 0.456, 0.406] : [0, 0, 0], std = norm ? [0.229, 0.224, 0.225] : [1, 1, 1];
      for (let i = 0; i < n; i++) { const j = i * 4;
        x[i] = (px[j] / 255 - mean[0]) / std[0]; x[n + i] = (px[j + 1] / 255 - mean[1]) / std[1]; x[2 * n + i] = (px[j + 2] / 255 - mean[2]) / std[2]; }
      let out;
      try { out = await sess.run({ [inName]: new ort.Tensor('float32', x, [1, 3, h, w]) }); }
      catch { out = await sess.run({ [inName]: new ort.Tensor('float16', f32ToF16(x), [1, 3, h, w]) }); }
      const t = out[outName]; let d = t.data;
      if (d instanceof Uint16Array) d = f16ToF32(d); else if (!(d instanceof Float32Array)) d = Float32Array.from(d); else d = d.slice();
      const dims = t.dims;
      postMessage({ type: 'out', id: m.id, data: d, w: dims[dims.length - 1], h: dims[dims.length - 2] }, [d.buffer]);
    } catch (x) { postMessage({ type: 'out', id: m.id, error: String(x?.message || x) }); }
  }
};
