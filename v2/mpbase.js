// MEDIAPIPE DENTRO DE UN HILO: de dónde salen sus redes y cómo arrancan (tarjeta gráfica y, si no puede, procesador). Lo usan marioneta-worker.js y doble-worker.js.
export const MPT = new URL('./lib/mpt/', import.meta.url).href, CDN = 'https://storage.googleapis.com/mediapipe-models/';
const OFI = { 'selfie_multiclass_256x256.tflite': CDN + 'image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite', 'pose_landmarker_full.task': CDN + 'pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task', 'pose_landmarker_lite.task': CDN + 'pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task',
  'hand_landmarker.task': CDN + 'hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task', 'face_landmarker.task': CDN + 'face_landmarker/face_landmarker/float16/latest/face_landmarker.task' };
// el cargador de MediaPipe es un guion clásico: en un Worker de módulo se ejecuta así para que su ModuleFactory quede global
self.import = async u => { (0, eval)(await (await fetch(u)).text()); };
// V = la librería; dlg = dónde trabaja ahora ('GPU' o 'CPU')
export const mp = { V: null, fs: null, dlg: 'GPU' };
export const bytes = async n => { for (const u of [MPT + n, OFI[n]]) { try { const r = await fetch(u); if (r.ok) return new Uint8Array(await r.arrayBuffer()); } catch {} } throw new Error('no llega ' + n); };
export async function crea(Cls, n, o) { const b = await bytes(n); for (const d of mp.dlg === 'GPU' ? ['GPU', 'CPU'] : ['CPU']) { try { const x = await Cls.createFromOptions(mp.fs, { baseOptions: { modelAssetBuffer: b, delegate: d }, runningMode: 'VIDEO', ...o }); mp.dlg = d; return x; } catch (e) { if (d === 'CPU') throw e; } } }
export async function base() { if (mp.V) return; mp.V = await import(MPT + 'vision_bundle.mjs'); const w = await bytes('wasm/vision_wasm_internal.wasm'); mp.fs = { wasmLoaderPath: MPT + 'wasm/vision_wasm_internal.js', wasmBinaryPath: URL.createObjectURL(new Blob([w], { type: 'application/wasm' })) }; }
