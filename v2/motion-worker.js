// Motores de cuerpo en segundo plano (la imagen no espera por ellos). Cada uno recibe un fotograma y devuelve, por persona, los 17 puntos
// COCO: nariz, ojos, orejas, hombros, codos, muñecas, caderas, rodillas y tobillos, en fracción de la imagen y con su confianza.
//   movenet · MoveNet MultiPose Lightning (Google, Apache 2.0), hasta 6 personas, con TensorFlow.js
//   rtmo    · RTMO (OpenMMLab, familia RTMPose, Apache 2.0), toda la gente de una vez, con ONNX Runtime Web (WebGPU y, si no, procesador)
// pesos de RTMO: los publica Hugging Face (Xenova, copia en ONNX del modelo oficial). Se bajan la primera vez y se quedan guardados en el aparato
const HF = 'https://huggingface.co/', RTMO = { movil: HF + 'Xenova/RTMO-t/resolve/main/onnx/model.onnx', pc: HF + 'Xenova/RTMO-s/resolve/main/onnx/model.onnx' }, GUARDA = 'visuales2-modelos';
const L = 'lib/pose/'; let motor = null, gen = 0, cv = null, cx = null;
const lienzo = (w, h) => { if (!cv || cv.width !== w || cv.height !== h) { cv = new OffscreenCanvas(w, h); cx = cv.getContext('2d', { willReadFrequently: true }); } return cx; };
// descarga con progreso
async function baja(url, a, b) { const r = await fetch(url); if (!r.ok) throw new Error('no se pudo descargar ' + url.split('/').pop() + ' (' + r.status + ')');
  const n = +r.headers.get('content-length') || 0, rd = r.body.getReader(), ps = []; let g = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; ps.push(value); g += value.length; if (n) postMessage({ t: 'prog', v: a + (b - a) * Math.min(1, g / n) }); }
  const o = new Uint8Array(g); let i = 0; for (const p of ps) { o.set(p, i); i += p.length; } return o; }
async function modelo(url, a, b) { let c = null; try { c = await caches.open(GUARDA); const m = await c.match(url); if (m) { const d = new Uint8Array(await m.arrayBuffer()); if (d.length > 1e5) { postMessage({ t: 'prog', v: b }); return d; } } } catch {}
  const d = await baja(url, a, b); try { if (c) await c.put(url, new Response(d, { headers: { 'content-type': 'application/octet-stream' } })); } catch {} return d; }
// encaja el fotograma en w×h sin deformarlo (centrado) y devuelve cómo deshacerlo
function encaja(bmp, w, h, fondo) { const c = lienzo(w, h), s = Math.min(w / bmp.width, h / bmp.height), dw = bmp.width * s, dh = bmp.height * s, x = (w - dw) / 2, y = (h - dh) / 2; c.fillStyle = fondo; c.fillRect(0, 0, w, h); c.drawImage(bmp, x, y, dw, dh);
  return { d: c.getImageData(0, 0, w, h).data, fx: px => (px - x) / dw, fy: py => (py - y) / dh }; }

const MOTORES = {
  async movenet() { importScripts(L + 'tf.es2017.min.js'); let be = 'webgl'; try { if (!await tf.setBackend('webgl')) throw 0; } catch { await tf.setBackend('cpu'); be = 'procesador'; } await tf.ready();
    const spec = JSON.parse(new TextDecoder().decode(await baja(L + 'movenet-multipose.json', 0, 0.05))), w = await baja(L + 'movenet-multipose.bin', 0.05, 1);
    const m = await tf.loadGraphModel(tf.io.fromMemory({ modelTopology: spec.modelTopology, weightSpecs: spec.weightsManifest[0].weights, weightData: w.buffer, signature: spec.signature, format: spec.format, generatedBy: spec.generatedBy, convertedBy: spec.convertedBy })), N = 256;
    return { be, async run(bmp) { const e = encaja(bmp, N, N, '#000'), rgb = new Int32Array(N * N * 3); for (let i = 0, j = 0; i < e.d.length; i += 4) { rgb[j++] = e.d[i]; rgb[j++] = e.d[i + 1]; rgb[j++] = e.d[i + 2]; }
      const inp = tf.tensor(rgb, [1, N, N, 3], 'int32'), out = m.execute(inp), a = await out.data(); inp.dispose(); out.dispose();
      const P = []; for (let p = 0; p < 6; p++) { const o = p * 56; if (a[o + 55] < 0.22) continue; const k = new Float32Array(51); for (let i = 0; i < 17; i++) { k[i * 3] = e.fx(a[o + i * 3 + 1] * N); k[i * 3 + 1] = e.fy(a[o + i * 3] * N); k[i * 3 + 2] = a[o + i * 3 + 2]; } P.push({ s: a[o + 55], k }); }
      return P; } }; },
  async rtmo(o) { importScripts(L + 'ort.webgpu.min.js'); ort.env.wasm.wasmPaths = new URL(L, self.location.href).href; ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1; ort.env.logLevel = 'error';
    const buf = await modelo(o.pc ? RTMO.pc : RTMO.movil, 0, 0.95); let s = null, be = 'WebGPU'; const gpu = !!(self.navigator && navigator.gpu);
    try { if (!gpu) throw new Error('sin WebGPU'); s = await ort.InferenceSession.create(buf, { executionProviders: ['webgpu'] }); } catch (e) { be = 'procesador'; s = await ort.InferenceSession.create(buf, { executionProviders: ['wasm'] }); }
    const IN = s.inputNames[0], sh = (s.inputMetadata && s.inputMetadata[0] && s.inputMetadata[0].shape || []).filter(v => typeof v === 'number' && v > 3), N = sh.length ? sh[sh.length - 1] : o.pc ? 640 : 416;
    return { be, N, async run(bmp) { const e = encaja(bmp, N, N, 'rgb(114,114,114)'), n = N * N, x = new Float32Array(n * 3); for (let i = 0, j = 0; j < n; i += 4, j++) { x[j] = e.d[i + 2]; x[j + n] = e.d[i + 1]; x[j + 2 * n] = e.d[i]; }   // BGR, 0-255, como en OpenMMLab
      const r = await s.run({ [IN]: new ort.Tensor('float32', x, [1, 3, N, N]) }), D = r.dets || r[s.outputNames[0]], K = r.keypoints || r[s.outputNames[1]], d = await D.getData(), kp = await K.getData(), M = D.dims[1], P = [];
      for (let p = 0; p < M && P.length < 24; p++) { if (d[p * 5 + 4] < 0.35) continue; const k = new Float32Array(51); for (let i = 0; i < 17; i++) { const o = (p * 17 + i) * 3; k[i * 3] = e.fx(kp[o]); k[i * 3 + 1] = e.fy(kp[o + 1]); k[i * 3 + 2] = kp[o + 2]; } P.push({ s: d[p * 5 + 4], k }); }
      return P.sort((a, b) => b.s - a.s).slice(0, 12); } }; },
};
onmessage = async ev => { const m = ev.data;
  if (m.t === 'init') { const g = ++gen; motor = null; try { const M = await MOTORES[m.motor](m); if (g !== gen) return; motor = M; postMessage({ t: 'ready', motor: m.motor, be: M.be, N: M.N || 256 }); } catch (e) { postMessage({ t: 'error', e: String(e && e.message || e) }); } return; }
  if (m.t === 'frame') { const t0 = performance.now(); let P = []; try { if (motor) P = await motor.run(m.bmp); } catch (e) { postMessage({ t: 'fail', e: String(e && e.message || e) }); } m.bmp.close(); postMessage({ t: 'res', P, ms: performance.now() - t0, id: m.id }); } };
