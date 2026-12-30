// MEDIAPIPE DENTRO DE UN HILO: de dónde salen sus redes y cómo arrancan (tarjeta gráfica y, si no puede, procesador). Lo usan marioneta-worker.js y doble-worker.js.
export const MPT = new URL('./lib/mpt/', import.meta.url).href, CDN = 'https://storage.googleapis.com/mediapipe-models/';
const OFI = { 'selfie_multiclass_256x256.tflite': CDN + 'image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite', 'pose_landmarker_full.task': CDN + 'pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task', 'pose_landmarker_lite.task': CDN + 'pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task',
  'hand_landmarker.task': CDN + 'hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task', 'face_landmarker.task': CDN + 'face_landmarker/face_landmarker/float16/latest/face_landmarker.task' };
// el cargador de MediaPipe es un guion clásico: en un Worker de módulo se ejecuta así para que su ModuleFactory quede global
self.import = async u => { (0, eval)(await (await fetch(u)).text()); };
// V = la librería; dlg = dónde trabaja ahora ('GPU' o 'CPU')
export const mp = { V: null, fs: null, dlg: 'GPU' };
// trae un archivo de la app y, si no está, de su sitio oficial
const trae = async n => { for (const u of [MPT + n, OFI[n]]) { if (u) try { const r = await fetch(u); if (r.ok) return r; } catch {} } throw new Error('no llega ' + n); };
export const bytes = async n => new Uint8Array(await (await trae(n)).arrayBuffer());
// MEMORIA (30-dic-2026, medido: notas/memoria.md). El modelo entra como archivo (modelAssetPath) y no como bloque (modelAssetBuffer): con el bloque, la librería lo copia varias veces dentro del motor y esa memoria ya no vuelve (cuerpo 55 MB contra 32; manos 69 contra 38)
export async function crea(Cls, n, o) { const u = URL.createObjectURL(await (await trae(n)).blob()); try { for (const d of mp.dlg === 'GPU' ? ['GPU', 'CPU'] : ['CPU']) { try { const x = await Cls.createFromOptions(mp.fs, { baseOptions: { modelAssetPath: u, delegate: d }, runningMode: 'VIDEO', ...o }); mp.dlg = d; return x; } catch (e) { if (d === 'CPU') throw e; } } } finally { URL.revokeObjectURL(u); } }
// El motor (15 MB) se compila una vez y lo comparten todas las redes de este hilo; la librería lo compilaba de nuevo para cada una (tres redes: unos 50 MB menos y arrancan un 20 % antes). A ella se le da una dirección de mentira, con un motor vacío, y al ir a compilarla recibe el nuestro
export async function base() { if (mp.V) return; const V = await import(MPT + 'vision_bundle.mjs'), n = 'wasm/vision_wasm_internal.wasm'; let M; try { M = await WebAssembly.compileStreaming(trae(n)); } catch { M = await WebAssembly.compile(await bytes(n)); }
  const u = URL.createObjectURL(new Blob([new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0])], { type: 'application/wasm' })), suyo = WebAssembly.instantiateStreaming; WebAssembly.instantiateStreaming = async (r, i) => { r = await r; return r.url === u ? { module: M, instance: await WebAssembly.instantiate(M, i) } : suyo.call(WebAssembly, r, i); };
  mp.fs = { wasmLoaderPath: MPT + 'wasm/vision_wasm_internal.js', wasmBinaryPath: u }; mp.V = V; }
