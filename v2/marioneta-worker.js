// EL DETECTOR EN OTRO HILO (Cuerpo 3D y Motion Detect): MediaPipe (Google, Apache 2.0) mira cada fotograma aquí, en otro hilo, y el dibujo no espera por
// ella. Recibe una imagen (ImageBitmap) y devuelve el cuerpo (33 puntos en metros y en la imagen), las manos (21 puntos) y la cara (478 puntos y 52
// gestos). Las mismas redes y archivos que skel.js (lib/mpt/, y si no están, sus sitios oficiales).
const MPT = new URL('./lib/mpt/', import.meta.url).href, CDN = 'https://storage.googleapis.com/mediapipe-models/';
const OFI = { 'selfie_multiclass_256x256.tflite': CDN + 'image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite', 'pose_landmarker_full.task': CDN + 'pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task', 'pose_landmarker_lite.task': CDN + 'pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task',
  'hand_landmarker.task': CDN + 'hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task', 'face_landmarker.task': CDN + 'face_landmarker/face_landmarker/float16/latest/face_landmarker.task' };
// el cargador de MediaPipe es un guion clásico: en un Worker de módulo se ejecuta así para que su ModuleFactory quede global
self.import = async u => { (0, eval)(await (await fetch(u)).text()); };
let V = null, fs = null, T = {}, dlg = 'GPU', modelo = '', ultimo = 0, nP = 1, nM = 2, nC = 1, sil = false;
const va = v => postMessage({ tipo: 'va', v });
const bytes = async n => { for (const u of [MPT + n, OFI[n]]) { try { const r = await fetch(u); if (r.ok) return new Uint8Array(await r.arrayBuffer()); } catch {} } throw new Error('no llega ' + n); };
async function crea(Cls, n, o) { const b = await bytes(n); for (const d of dlg === 'GPU' ? ['GPU', 'CPU'] : ['CPU']) { try { const x = await Cls.createFromOptions(fs, { baseOptions: { modelAssetBuffer: b, delegate: d }, runningMode: 'VIDEO', ...o }); dlg = d; return x; } catch (e) { if (d === 'CPU') throw e; } } }
async function base() { if (V) return; V = await import(MPT + 'vision_bundle.mjs'); const w = await bytes('wasm/vision_wasm_internal.wasm'); fs = { wasmLoaderPath: MPT + 'wasm/vision_wasm_internal.js', wasmBinaryPath: URL.createObjectURL(new Blob([w], { type: 'application/wasm' })) }; }
// solo la máscara de gente (personas.js): por partes si llega su modelo; si no, la silueta entera con el detector de cuerpos
async function arrancaSeg(m) { if (m.dlg) dlg = m.dlg; await base(); let multi = true; try { T.seg = await crea(V.ImageSegmenter, 'selfie_multiclass_256x256.tflite', { outputCategoryMask: true, outputConfidenceMasks: false }); } catch { multi = false; T.pose = await crea(V.PoseLandmarker, 'pose_landmarker_lite.task', { numPoses: 6, minPoseDetectionConfidence: 0.4, minPosePresenceConfidence: 0.4, outputSegmentationMasks: true }); } postMessage({ tipo: 'listo', dlg, multi }); }
async function arranca(m) { const sinCuerpo = !!m.sinCuerpo, np = m.np || 1, nm = m.nm || 2, si = !!m.sil; if (m.dlg) dlg = m.dlg; va(0.05);
  await base();
  va(0.45); const quiere = m.modelo || 'pose_landmarker_full.task'; if (T.pose && modelo === quiere && (np !== nP || si !== sil)) T.pose.setOptions({ numPoses: np, outputSegmentationMasks: si }); nP = np; sil = si; const op = { numPoses: np, outputSegmentationMasks: si, minPoseDetectionConfidence: 0.45, minPosePresenceConfidence: 0.45, minTrackingConfidence: 0.45 };
  if (!sinCuerpo && (!T.pose || modelo !== quiere)) { try { T.pose?.close(); } catch {} T.pose = null; try { T.pose = await crea(V.PoseLandmarker, quiere, op); modelo = quiere; }
    catch (e) { if (quiere === 'pose_landmarker_lite.task') throw e; T.pose = await crea(V.PoseLandmarker, 'pose_landmarker_lite.task', op); modelo = 'pose_landmarker_lite.task'; } }
  va(0.75); if (T.manos && nm !== nM) T.manos.setOptions({ numHands: nm }); nM = nm;
  if (m.manos && !T.manos) T.manos = await crea(V.HandLandmarker, 'hand_landmarker.task', { numHands: nm, minHandDetectionConfidence: 0.45, minHandPresenceConfidence: 0.45, minTrackingConfidence: 0.45 }).catch(() => null);
  const nc = Math.max(1, +m.cara || 1); if (m.cara && T.cara && nc !== nC) T.cara.setOptions({ numFaces: nc }); if (m.cara) nC = nc;
  if (m.cara && !T.cara) T.cara = await crea(V.FaceLandmarker, 'face_landmarker.task', { numFaces: nc, outputFaceBlendshapes: true, minFaceDetectionConfidence: 0.45, minFacePresenceConfidence: 0.45, minTrackingConfidence: 0.45 }).catch(() => null);
  postMessage({ tipo: 'listo', dlg, modelo, manos: !!T.manos, cara: !!T.cara });
}
// las siluetas de todos en una sola, de 0 a 255
function junta(ms) { let M = null, w = 0, h = 0; for (const m of ms) { const f = m.getAsFloat32Array(); if (!M) { w = m.width; h = m.height; M = new Uint8Array(w * h); } for (let i = 0; i < M.length; i++) { const v = f[i] * 255; if (v > M[i]) M[i] = v; } } return M && { d: M, w, h }; }
// la silueta de una persona, en pequeño (192 de ancho, 0-255)
function encoge(m) { const f = m.getAsFloat32Array(), W = m.width, H = m.height, w = 192, h = Math.max(2, Math.round(192 * H / W)), d = new Uint8Array(w * h); for (let y = 0; y < h; y++) { const s = Math.min(H - 1, Math.floor((y + 0.5) * H / h)) * W; for (let x = 0; x < w; x++) { const v = f[s + Math.min(W - 1, Math.floor((x + 0.5) * W / w))]; d[y * w + x] = v > 0 ? Math.min(255, v * 255) : 0; } } return { d, w, h }; }
// cómo va vestido cada uno: color medio del torso y de las piernas (0-1; −1 = no se ve). Sirve para no confundir a dos que se cruzan (quien.js)
let rc = null, rx = null; function ropa(bm, P) { if (P.length < 1) return null; const w = 96, h = Math.max(8, Math.round(96 * bm.height / bm.width)); if (!rc || rc.height !== h) { rc = new OffscreenCanvas(w, h); rx = rc.getContext('2d', { willReadFrequently: true }); } rx.drawImage(bm, 0, 0, w, h); const D = rx.getImageData(0, 0, w, h).data;
  const zona = (L, a, b, c, d) => { if ([a, b, c, d].some(i => (L[i].visibility ?? 1) < 0.4)) return [-1, -1, -1]; let r = 0, g = 0, z = 0, n = 0; for (let v = 0.12; v < 0.95; v += 0.2) for (let u = 0.2; u < 0.85; u += 0.15) { const e = i => [L[i].x, L[i].y], [A, B, C, Q] = [e(a), e(b), e(c), e(d)], x = Math.floor(((A[0] * (1 - u) + B[0] * u) * (1 - v) + (C[0] * (1 - u) + Q[0] * u) * v) * w), y = Math.floor(((A[1] * (1 - u) + B[1] * u) * (1 - v) + (C[1] * (1 - u) + Q[1] * u) * v) * h); if (x < 0 || y < 0 || x >= w || y >= h) continue; const i = (y * w + x) * 4; r += D[i]; g += D[i + 1]; z += D[i + 2]; n++; } return n ? [r / n / 255, g / n / 255, z / n / 255] : [-1, -1, -1]; };
  return P.map(L => [...zona(L, 11, 12, 23, 24), ...zona(L, 23, 24, 25, 26)]); }
const pts = L => L ? L.map(p => ({ x: p.x, y: p.y, z: p.z, visibility: p.visibility ?? 1 })) : null;
onmessage = async e => { const m = e.data;
  try {
    if (m.tipo === 'arranca') { await (m.seg ? arrancaSeg(m) : arranca(m)); return; }
    if (m.tipo === 'mira') { const bm = m.bm, ts = Math.max(ultimo + 1, Math.floor(m.ts)); ultimo = ts; const t0 = performance.now(), out = { tipo: 'visto', n: m.n };
      // Motion Detect pide una cosa cada vez: los cuerpos (con su silueta) o las manos
      if (m.que === 'seg') { if (T.seg) { const r = T.seg.segmentForVideo(bm, ts), k = r.categoryMask; if (k) out.seg = { a: k.getAsUint8Array().slice(), w: k.width, h: k.height }; r.close?.(); } else { const r = T.pose.detectForVideo(bm, ts), s = r.segmentationMasks || [], j = junta(s); for (const x of s) try { x.close(); } catch {} out.seg = j ? { a: j.d.map(v => v > 128 ? 1 : 0), w: j.w, h: j.h } : { a: new Uint8Array(bm.width * bm.height), w: bm.width, h: bm.height }; }
        bm.close(); out.ms = performance.now() - t0; postMessage(out, out.seg ? [out.seg.a.buffer] : []); return; }
      if (m.que) { if (m.que === 'cuerpo' && T.pose) { const r = T.pose.detectForVideo(bm, ts); out.P = (r.landmarks || []).map(pts); try { out.ap = ropa(bm, out.P); } catch {} const s = r.segmentationMasks || []; if (m.cada) out.cada = s.map(encoge); else out.mask = junta(s); for (const x of s) try { x.close(); } catch {} } else if (m.que === 'manos' && T.manos) { const r = T.manos.detectForVideo(bm, ts); out.H = { landmarks: (r.landmarks || []).map(pts), handedness: (r.handedness || []).map(h => h.map(c => ({ categoryName: c.categoryName }))) }; } else if (m.que === 'cara' && T.cara) { const r = T.cara.detectForVideo(bm, ts); out.F = { faceLandmarks: (r.faceLandmarks || []).map(L => L.map(p => ({ x: p.x, y: p.y, z: p.z }))), faceBlendshapes: (r.faceBlendshapes || []).map(b => ({ categories: b.categories.map(c => ({ categoryName: c.categoryName, score: c.score })) })) }; }
        bm.close(); out.ms = performance.now() - t0; postMessage(out, out.mask ? [out.mask.d.buffer] : out.cada ? out.cada.map(c => c.d.buffer) : []); return; }
      if (T.pose) { const r = T.pose.detectForVideo(bm, ts); out.wl = pts(r.worldLandmarks?.[0]); out.il = pts(r.landmarks?.[0]); }
      if (m.manos && T.manos) { const r = T.manos.detectForVideo(bm, ts); out.hR = { landmarks: (r.landmarks || []).map(pts), worldLandmarks: (r.worldLandmarks || []).map(pts) }; }
      if (m.cara && T.cara) { const r = T.cara.detectForVideo(bm, ts), L = r.faceLandmarks?.[0]; if (L) { out.cara = L.map(p => ({ x: p.x, y: p.y, z: p.z })); const bs = r.faceBlendshapes?.[0]; if (bs) { const g = {}; for (const c of bs.categories) g[c.categoryName] = c.score; out.gestos = g; } } }
      bm.close(); out.ms = performance.now() - t0; postMessage(out); return; }
    if (m.tipo === 'cierra') { for (const k in T) try { T[k]?.close(); } catch {} T = {}; close(); }
  } catch (x) { try { m.bm?.close(); } catch {} postMessage({ tipo: 'error', msg: String(x && x.message || x) }); } };
