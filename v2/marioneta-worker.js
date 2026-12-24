// CUERPO 3D · la detección en segundo plano: MediaPipe (Google, Apache 2.0) mira cada fotograma aquí, en otro hilo, y el dibujo no espera por
// ella. Recibe una imagen (ImageBitmap) y devuelve el cuerpo (33 puntos en metros y en la imagen), las manos (21 puntos) y la cara (478 puntos y 52
// gestos). Las mismas redes y archivos que skel.js (lib/mpt/, y si no están, sus sitios oficiales).
const MPT = new URL('./lib/mpt/', import.meta.url).href, CDN = 'https://storage.googleapis.com/mediapipe-models/';
const OFI = { 'pose_landmarker_full.task': CDN + 'pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task', 'pose_landmarker_lite.task': CDN + 'pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task',
  'hand_landmarker.task': CDN + 'hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task', 'face_landmarker.task': CDN + 'face_landmarker/face_landmarker/float16/latest/face_landmarker.task' };
// el cargador de MediaPipe es un guion clásico: en un Worker de módulo se ejecuta así para que su ModuleFactory quede global
self.import = async u => { (0, eval)(await (await fetch(u)).text()); };
let V = null, fs = null, T = {}, dlg = 'GPU', modelo = '', ultimo = 0;
const bytes = async n => { for (const u of [MPT + n, OFI[n]]) { try { const r = await fetch(u); if (r.ok) return new Uint8Array(await r.arrayBuffer()); } catch {} } throw new Error('no llega ' + n); };
async function crea(Cls, n, o) { const b = await bytes(n); for (const d of dlg === 'GPU' ? ['GPU', 'CPU'] : ['CPU']) { try { const x = await Cls.createFromOptions(fs, { baseOptions: { modelAssetBuffer: b, delegate: d }, runningMode: 'VIDEO', ...o }); dlg = d; return x; } catch (e) { if (d === 'CPU') throw e; } } }
async function arranca(m) {
  if (!V) { V = await import(MPT + 'vision_bundle.mjs'); const w = await bytes('wasm/vision_wasm_internal.wasm'); fs = { wasmLoaderPath: MPT + 'wasm/vision_wasm_internal.js', wasmBinaryPath: URL.createObjectURL(new Blob([w], { type: 'application/wasm' })) }; }
  const quiere = m.modelo || 'pose_landmarker_full.task';
  if (!T.pose || modelo !== quiere) { try { T.pose?.close(); } catch {} T.pose = null; try { T.pose = await crea(V.PoseLandmarker, quiere, { numPoses: 1, minPoseDetectionConfidence: 0.45, minPosePresenceConfidence: 0.45, minTrackingConfidence: 0.45 }); modelo = quiere; }
    catch (e) { if (quiere === 'pose_landmarker_lite.task') throw e; T.pose = await crea(V.PoseLandmarker, 'pose_landmarker_lite.task', { numPoses: 1, minPoseDetectionConfidence: 0.45, minPosePresenceConfidence: 0.45, minTrackingConfidence: 0.45 }); modelo = 'pose_landmarker_lite.task'; } }
  if (m.manos && !T.manos) T.manos = await crea(V.HandLandmarker, 'hand_landmarker.task', { numHands: 2, minHandDetectionConfidence: 0.45, minHandPresenceConfidence: 0.45, minTrackingConfidence: 0.45 }).catch(() => null);
  if (m.cara && !T.cara) T.cara = await crea(V.FaceLandmarker, 'face_landmarker.task', { numFaces: 1, outputFaceBlendshapes: true, minFaceDetectionConfidence: 0.45, minFacePresenceConfidence: 0.45, minTrackingConfidence: 0.45 }).catch(() => null);
  postMessage({ tipo: 'listo', dlg, modelo });
}
const pts = L => L ? L.map(p => ({ x: p.x, y: p.y, z: p.z, visibility: p.visibility ?? 1 })) : null;
onmessage = async e => { const m = e.data;
  try {
    if (m.tipo === 'arranca') { await arranca(m); return; }
    if (m.tipo === 'mira') { const bm = m.bm, ts = Math.max(ultimo + 1, Math.floor(m.ts)); ultimo = ts; const t0 = performance.now(), out = { tipo: 'visto', n: m.n };
      if (T.pose) { const r = T.pose.detectForVideo(bm, ts); out.wl = pts(r.worldLandmarks?.[0]); out.il = pts(r.landmarks?.[0]); }
      if (m.manos && T.manos) { const r = T.manos.detectForVideo(bm, ts); out.hR = { landmarks: (r.landmarks || []).map(pts), worldLandmarks: (r.worldLandmarks || []).map(pts) }; }
      if (m.cara && T.cara) { const r = T.cara.detectForVideo(bm, ts), L = r.faceLandmarks?.[0]; if (L) { out.cara = L.map(p => ({ x: p.x, y: p.y, z: p.z })); const bs = r.faceBlendshapes?.[0]; if (bs) { const g = {}; for (const c of bs.categories) g[c.categoryName] = c.score; out.gestos = g; } } }
      bm.close(); out.ms = performance.now() - t0; postMessage(out); return; }
    if (m.tipo === 'cierra') { for (const k in T) try { T[k]?.close(); } catch {} T = {}; close(); }
  } catch (x) { try { m.bm?.close(); } catch {} postMessage({ tipo: 'error', msg: String(x && x.message || x) }); } };
