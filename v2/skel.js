// VISUALES 2 · ESQUELETOS (Cara 3D)
// Detecta los cuerpos de una o varias personas y sus manos (21 puntos por mano, dedos incluidos) con MediaPipe Tasks Vision
// (Google, Apache 2.0: PoseLandmarker y HandLandmarker, en el teléfono, sin internet una vez descargado) y los dibuja como en
// una sesión de captura de movimiento.
// Arquitectura, para poder ir añadiendo cosas sin tocar el resto:
//   Detector  → puntos crudos de la imagen (cuerpos y manos)
//   Tracker   → personas con número fijo mientras siguen en escena, puntos suavizados (filtro One Euro) y manos asignadas
//   anchors() → puntos de anclaje de cada persona en pantalla (cabeza, ojos, hombros, caderas, manos, escala)
//   AVATARS   → cómo se dibuja el cuerpo (mocap, neón, huesos, marcadores, manga, robot…): registerAvatar(id, def)
//   ACCESSORIES → lo que se pone encima (corona, aureola, gorro, gafas, orejas, cuernos, alas…): registerAccessory(id, def)
//   look      → qué avatar y qué accesorios lleva cada persona (todos igual, uno distinto cada una o los que da el juego)
// Cada persona trae también sus puntos 3D en metros (world), pensados para mover personajes 3D con huesos más adelante.
import { tarea } from './mptareas.js';
import { DetectorHilo } from './mp-hilo.js';
import { Groove } from './dance.js';
import { DanceBattle } from './batalla.js';
import { drawCrown } from './fx2d.js';
export { drawCrown };

const MPT = 'lib/mpt/';
const abs = p => new URL(p, location.href).href;
// si los archivos de la app no llegan (red mala, caché estropeada), los mismos desde sus sitios oficiales
const MPT_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/';
const MODEL_CDN = { 'pose_landmarker_lite.task': 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task',
  'pose_landmarker_full.task': 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task',
  'hand_landmarker.task': 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task',
  'face_landmarker.task': 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task' };
// descarga entera con progreso (así el tiempo límite de la tarjeta gráfica no cuenta la descarga) y con sitio de reserva
async function getBytes(urls, onp) {
  let last = null;
  for (const u of urls) {
    try {
      const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status + ' en ' + u.split('/').pop());
      const n = +r.headers.get('content-length') || 0;
      if (!r.body || !r.body.getReader) { const b = new Uint8Array(await r.arrayBuffer()); onp(b.length, b.length); return b; }
      const rd = r.body.getReader(), parts = []; let got = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onp(got, Math.max(n, got)); }
      const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
    } catch (e) { last = e; console.warn('Esqueletos: no llega', u, e); }
  }
  throw last || new Error('sin conexión');
}
// BlazePose (33 puntos): 0 nariz, 2/5 ojos, 7/8 orejas, 9/10 boca, 11/12 hombros, 13/14 codos, 15/16 muñecas, 17–22 manos,
// 23/24 caderas, 25/26 rodillas, 27/28 tobillos, 29/30 talones, 31/32 puntas de los pies (impares = lado izquierdo de la persona)
export const POSE_BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 29], [29, 31], [27, 31], [28, 30], [30, 32], [28, 32]];
const POSE_HAND = [[15, 17], [15, 19], [15, 21], [17, 19], [16, 18], [16, 20], [16, 22], [18, 20]];
export const HAND_BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
const BODY_NODES = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32];
export const PLAYER_COLS = ['#ff3df0', '#00f0ff', '#ffe600', '#39ff14', '#ff7a00', '#9d6bff', '#ff2d55', '#00ffa3'];
export const SK_STYLES = ['Mocap', 'Neón', 'Huesos', 'Marcadores', 'Manga', 'Robot'];
export const SK_BGS = ['Cámara', 'Cámara oscura', 'Negro', 'Cómic'];
export const SK_ACCS = ['Nada', 'Corona', 'Aureola', 'Gorro de fiesta', 'Gafas pixel', 'Orejas de gato', 'Cuernos', 'Alas', 'Uno distinto a cada uno'];
// «movimiento chulo»: golpes y patadas rápidos, saltos, brazos arriba y la estrella encienden a quien los hace
export const SK_COOL = ['Fuego', 'Líquido', 'Electricidad', 'Aura de color', 'Al azar'];
const COOL_AURA = [2, 3, 1, 0];   // tipo de aura de la silueta (render.js): 0 halo, 1 eléctrica, 2 fuego, 3 líquido
// ráfaga de Pixel FX que sale donde ocurre el movimiento, según el estilo
const COOL_PFX = [
  { golpe: 'explosions/small-explosion', patada: 'explosions/small-explosion', salto: 'fire/flame-pillar', arriba: 'fire/fire-ring', estrella: 'explosions/firework-burst' },
  { golpe: 'water/splash', patada: 'water/splash', salto: 'water/geyser', arriba: 'water/fountain', estrella: 'water/wave-crash' },
  { golpe: 'lightning/zap-hit', patada: 'lightning/zap-hit', salto: 'lightning/thunderclap', arriba: 'lightning/lightning-strike', estrella: 'lightning/ball-lightning' },
  { golpe: 'impacts/hit-spark', patada: 'impacts/crit-hit', salto: 'impacts/heavy-landing', arriba: 'arcane/mana-burst', estrella: 'holy/sunburst' }];
const FIRE_STOPS = [[1, 0.97, 0.78], [1, 0.78, 0.25], [1, 0.38, 0.08], [0.72, 0.08, 0.03], [0.25, 0.02, 0.02]];
// llamas: 8 manchas de luz ya pintadas (de blanco a rojo oscuro), más rápidas que pintar degradados en cada partícula
let fireSpr = null;
const FIRE_SPR = () => fireSpr || (fireSpr = Array.from({ length: 8 }, (_, i) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), t = i / 7;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, fireCol(t * 0.85, 1)); r.addColorStop(0.45, fireCol(Math.min(1, t * 0.85 + 0.15), 0.55)); r.addColorStop(1, fireCol(1, 0)); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; }));
const fireCol = (t, a) => { const f = Math.min(0.999, Math.max(0, t)) * (FIRE_STOPS.length - 1), i = f | 0, u = f - i, A = FIRE_STOPS[i], B = FIRE_STOPS[i + 1];
  return `rgba(${(A[0] + (B[0] - A[0]) * u) * 255 | 0},${(A[1] + (B[1] - A[1]) * u) * 255 | 0},${(A[2] + (B[2] - A[2]) * u) * 255 | 0},${a.toFixed(3)})`; };

// ---------- detector ----------
// En algunos móviles la tarjeta gráfica falla con MediaPipe (se queda cargando, da errores o no encuentra a nadie): el
// detector lo nota y pasa solo al procesador, y lo recuerda para la próxima vez («vf2.mpDlg»).
const DLG_KEY = 'vf2.mpDlg', lsGet = k => { try { return localStorage.getItem(k); } catch { return null; } }, lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const tmo = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(what + ': tiempo agotado')), ms))]);
export class Detector {
  constructor() { this.state = 'off'; this.err = null; this.dlg = ''; this.ts = 0; this.np = 0; this.fails = 0; this.gen = 0; }
  // 1) descarga (con progreso) el programa de MediaPipe y los modelos, de la app o de sus sitios oficiales; 2) arranca con la
  // tarjeta gráfica (20 s como mucho, ya sin descargas) y si no, con el procesador. Si todo falla, lo vuelve a intentar solo.
  async init(maxP, masks = false, force = null) {
    this.state = 'loading'; this.prog = 0; const gen = ++this.gen;
    try {
      // en los reintentos impares, todo desde los sitios oficiales (por si lo que falla son los archivos de la app)
      const cdn = (this.tries || 0) % 2 === 1; let V = null, base = MPT_CDN;
      if (!cdn) { try { V = this.Vl || (this.Vl = await import(abs(MPT + 'vision_bundle.mjs'))); base = abs(MPT); } catch (e) { console.warn('Esqueletos: uso MediaPipe de su web', e); } }
      if (!V) { V = this.Vc || (this.Vc = await import(MPT_CDN + 'vision_bundle.mjs')); base = MPT_CDN; }
      this.V = V; this.base = base;
      const want = (this.onlyFace ? [['wasm/vision_wasm_internal.wasm', 15], ['face_landmarker.task', 4], ...(this.faceHands ? [['hand_landmarker.task', 8]] : [])] : [['wasm/vision_wasm_internal.wasm', 15], [this.poseModel || 'pose_landmarker_lite.task', 6], ['hand_landmarker.task', 8]].filter(w => !this.onlyHands || !w[0].startsWith('pose'))), tot = want.reduce((a, w) => a + w[1], 0), got = {};
      const bytes = this.bytes || (this.bytes = {});
      await Promise.all(want.map(async ([name, wt]) => { if (bytes[name]) { got[name] = wt; return; }
        const off = name.endsWith('.wasm') ? MPT_CDN + name : MODEL_CDN[name], urls = cdn ? [off, abs(MPT + name)] : [abs(MPT + name), off];
        bytes[name] = await getBytes(urls, (g, n) => { got[name] = wt * g / n; if (gen === this.gen) this.prog = Object.values(got).reduce((a, v) => a + v, 0) / tot; }); }));
      if (gen !== this.gen) return;
      this.prog = 1;
      if (!this.wasmUrl) this.wasmUrl = URL.createObjectURL(new Blob([bytes['wasm/vision_wasm_internal.wasm']], { type: 'application/wasm' }));
      const fs = this.fs = { wasmLoaderPath: base + 'wasm/vision_wasm_internal.js', wasmBinaryPath: this.wasmUrl };
      const mk = this.mk = (Cls, model, o, delegate) => tarea(async () => { const u = bytes[model] ? URL.createObjectURL(new Blob([bytes[model]])) : null; try { return await Cls.createFromOptions(fs, { baseOptions: { modelAssetPath: u || abs(MPT + model), delegate }, runningMode: 'VIDEO', ...o }); } finally { if (u) URL.revokeObjectURL(u); } });   // como archivo, no como bloque: ocupa la mitad (mpbase.js)
      const po = { numPoses: maxP, minPoseDetectionConfidence: 0.45, minPosePresenceConfidence: 0.45, minTrackingConfidence: 0.45, outputSegmentationMasks: masks };
      const ho = { numHands: Math.min(8, maxP * 2), minHandDetectionConfidence: 0.45, minHandPresenceConfidence: 0.45, minTrackingConfidence: 0.45 };
      let dlg = force || lsGet(DLG_KEY) || (navigator.webdriver ? 'CPU' : 'GPU');
      // la tarjeta gráfica, con tiempo límite (en algunos móviles nunca termina de arrancar); si no, el procesador
      const mkT = (Cls, m, o, d) => { const p = mk(Cls, m, o, d); return d === 'GPU' ? tmo(p, 20000, 'tarjeta gráfica').catch(e => { p.then(x => x.close()).catch(() => {}); throw e; }) : p; };
      if (dlg === 'GPU') globalThis.__mpGpuAt = performance.now();
      // solo cara (Rayos X): la cara es imprescindible (tarjeta gráfica y, si no, procesador); las manos, si arrancan
      if (this.onlyFace) { const fo = { numFaces: 1, outputFaceBlendshapes: true, minFaceDetectionConfidence: 0.45, minFacePresenceConfidence: 0.45, minTrackingConfidence: 0.45 };
        let face; try { face = await mkT(V.FaceLandmarker, 'face_landmarker.task', fo, dlg); } catch (e) { const other = dlg === 'CPU' ? 'GPU' : 'CPU'; console.warn('Caras: no arranca con', dlg, '→', other, e); face = await mkT(V.FaceLandmarker, 'face_landmarker.task', fo, other); dlg = other; lsSet(DLG_KEY, dlg); }
        if (gen !== this.gen) { face.close(); return; }
        let hands = null; if (this.faceHands) { try { hands = await mkT(V.HandLandmarker, 'hand_landmarker.task', ho, dlg); } catch (e) { console.warn('Caras: manos no disponibles', e); } }
        this.face = face; this.faceState = 'ready'; this.hands = hands; this.pose = null; this.dlg = dlg; this.np = maxP; this.fails = 0; this.readyAt = performance.now(); this.state = 'ready'; this.tries = 0; this.err = null; return; }
      // solo manos (preset «Manos»): sin el modelo de cuerpo, así va más rápido
      let pose = null; if (this.onlyHands) { try { const h = await mkT(V.HandLandmarker, 'hand_landmarker.task', ho, dlg); if (gen !== this.gen) { h.close(); return; } this.hands = h; } catch (e) { const other = dlg === 'CPU' ? 'GPU' : 'CPU'; this.hands = await mkT(V.HandLandmarker, 'hand_landmarker.task', ho, other); dlg = other; lsSet(DLG_KEY, dlg); } this.pose = null; this.dlg = dlg; this.np = maxP; this.fails = 0; this.readyAt = performance.now(); this.state = 'ready'; this.tries = 0; this.err = null; return; }
      const pm = this.poseModel || 'pose_landmarker_lite.task'; try { pose = await mkT(V.PoseLandmarker, pm, po, dlg); }
      catch (e) { const other = dlg === 'CPU' ? 'GPU' : 'CPU'; console.warn('Esqueletos: no arranca con', dlg, '→', other, e); this.firstErr = e; pose = await mkT(V.PoseLandmarker, pm, po, other); dlg = other; lsSet(DLG_KEY, dlg); }
      let hands = null; try { hands = await mkT(V.HandLandmarker, 'hand_landmarker.task', ho, dlg); } catch (e) { console.warn('Esqueletos: manos no disponibles', e); }
      if (gen !== this.gen) { try { pose.close(); hands && hands.close(); } catch {} return; }   // otro arranque más nuevo ganó
      this.pose = pose; this.hands = hands; this.dlg = dlg; this.np = maxP; this.masks = masks; this.fails = 0; this.readyAt = performance.now(); this.state = 'ready'; this.tries = 0; this.err = null;
    } catch (e) { if (gen === this.gen) { this.state = 'error'; this.err = e; this.errAt = performance.now(); this.tries = (this.tries || 0) + 1; console.warn('Esqueletos', e);
      this.bytes = null; if (this.wasmUrl) { URL.revokeObjectURL(this.wasmUrl); this.wasmUrl = null; } } }   // el siguiente intento descarga de nuevo
  }
  // vuelve a empezar de cero (botón «Reiniciar detector» o reintento automático); `dlg` fuerza tarjeta gráfica o procesador
  restart(dlg = null) { const old = [this.pose, this.hands, this.face]; this.pose = this.hands = this.face = null; this.faceState = null; for (const o of old) try { o && o.close(); } catch {}
    if (dlg) lsSet(DLG_KEY, dlg); this.state = 'off'; this.force = dlg; }
  // cambia de tarjeta gráfica a procesador (o al revés) sin parar la app
  switchTo(dlg) { if (this.state === 'loading') return; console.warn('Esqueletos: cambio a', dlg === 'CPU' ? 'procesador' : 'tarjeta gráfica');
    const old = [this.pose, this.hands, this.face]; this.pose = this.hands = this.face = null; this.faceState = null; for (const o of old) try { o && o.close(); } catch {}
    this.init(this.np || 2, !!this.masks, dlg); }
  ok() { this.fails = 0; }
  bad(e) { console.warn(e); if (++this.fails >= 3 && this.state === 'ready') { const to = this.dlg === 'GPU' ? 'CPU' : 'GPU'; if (to === 'CPU') lsSet(DLG_KEY, 'CPU'); this.fails = 0; if (to === 'CPU' || !this.retried) { this.retried = to === 'GPU'; this.switchTo(to); } } }
  setMax(n) { if (this.state !== 'ready' || n === this.np) return; this.np = n; try { this.pose.setOptions({ numPoses: n }); this.hands && this.hands.setOptions({ numHands: Math.min(8, n * 2) }); } catch (e) { console.warn(e); } }
  setMasks(on) { if (this.state !== 'ready' || on === this.masks) return; this.masks = on; try { this.pose.setOptions({ outputSegmentationMasks: on }); } catch (e) { console.warn(e); } }
  stamp() { const t = Math.max(this.ts + 1, Math.floor(performance.now())); this.ts = t; return t; }
  // en el hilo del dibujo, una red lenta (procesador) no puede quedarse con todo el tiempo: tras cada mirada larga, descansa el doble de lo que tardó
  puede() { return performance.now() >= (this.libre || 0); }
  mide(t0) { const n = performance.now(), d = n - t0; this.libre = d > 45 ? n + Math.min(1500, d * 2) : 0; }
  cuerpo(c, cb) { const t0 = performance.now(), r = this.detectPose(c); if (r) cb({ P: r.landmarks || [], ms: performance.now() - t0, segs: r.segmentationMasks }); }
  verManos(c, cb) { const t0 = performance.now(), r = this.detectHands(c); if (r) cb(r, performance.now() - t0); }
  detectPose(src) { if (!this.pose) return null; const t0 = performance.now(); try { const r = this.pose.detectForVideo(src, this.stamp()); this.mide(t0); this.ok(); return r; } catch (e) { this.bad(e); return null; } }
  // caras (solo para «Caras locas»): se carga la primera vez que hace falta, con los 52 gestos de la cara
  async initFace(n) { if (this.faceState) return; this.faceState = 'loading';
    try { const fn = 'face_landmarker.task'; if (this.bytes && !this.bytes[fn]) this.bytes[fn] = await getBytes([abs(MPT + fn), MODEL_CDN[fn]], () => {});
      this.face = await this.mk(this.V.FaceLandmarker, 'face_landmarker.task', { numFaces: Math.max(1, Math.min(6, n)), outputFaceBlendshapes: true, minFaceDetectionConfidence: 0.45, minFacePresenceConfidence: 0.45, minTrackingConfidence: 0.45 }, this.dlg); this.faceState = 'ready'; }
    catch (e) { console.warn('Esqueletos: caras no disponibles', e); this.faceState = 'error'; } }
  detectFace(src) { if (!this.face) return null; const t0 = performance.now(); try { const r = this.face.detectForVideo(src, this.stamp()); this.mide(t0); if (this.onlyFace) this.ok(); return r; } catch (e) { if (this.onlyFace) this.bad(e); else console.warn(e); return null; } }
  detectHands(src) { if (!this.hands) return null; const t0 = performance.now(); try { const r = this.hands.detectForVideo(src, this.stamp()); this.mide(t0); this.ok(); return r; } catch (e) { this.bad(e); return null; } }
}

// el detector en otro hilo (mp-hilo.js), para que el dibujo no se pare mientras mira; si el navegador no puede, el de siempre
export const aparte = op => typeof Worker === 'function' && typeof createImageBitmap === 'function' ? new DetectorHilo(op) : Object.assign(new Detector(), op.sinCuerpo ? op.cara ? { onlyFace: true, faceHands: op.manos !== false } : { onlyHands: true } : {});
export const deReserva = D => { if (!D.hilo) return D; D.vigila(performance.now()); if (D.state !== 'mal') return D; console.warn('Detector aparte: no va; uso el de siempre', D.err); return Object.assign(new Detector(), D.op.sinCuerpo ? D.op.cara ? { onlyFace: true, faceHands: true } : { onlyHands: true } : {}); };

// ---------- filtro One Euro (quita el temblor sin retrasar los movimientos rápidos) ----------
export class Euro {
  constructor(n, minCut = 1.2, beta = 0.6) { this.x = new Float32Array(n); this.dx = new Float32Array(n); this.ok = false; this.minCut = minCut; this.beta = beta; }
  f(src, dt, smooth = 0.5) {
    if (!this.ok) { this.x.set(src); this.dx.fill(0); this.ok = true; return this.x; }
    const dt2 = Math.max(1e-3, dt), al = c => { const r = 2 * Math.PI * c * dt2; return r / (r + 1); }, ad = al(1), mc = this.minCut * (1.6 - smooth * 1.4) + 0.05, b = this.beta * (1.4 - smooth);
    for (let i = 0; i < src.length; i++) { const d = (src[i] - this.x[i]) / dt2; this.dx[i] += ad * (d - this.dx[i]); this.x[i] += al(mc + b * Math.abs(this.dx[i])) * (src[i] - this.x[i]); }
    return this.x;
  }
}

// ---------- personas ----------
let nextId = 1;
export class Person {
  constructor() { this.id = nextId++; this.col = PLAYER_COLS[(this.id - 1) % PLAYER_COLS.length]; this.n = new Float32Array(66); this.vis = new Float32Array(33); this.eu = new Euro(66, 1.4, 0.7);
    this.c = new Float32Array(66); this.hands = { L: null, R: null }; this.world = null; this.lost = 0; this.age = 0; this.trail = { 15: [], 16: [], 27: [], 28: [] }; this.g = null; this.rank = 0; this.look = null; }
  get alive() { return this.lost === 0; }
}
const avgPts = (lm, ids, asp) => { let x = 0, y = 0, n = 0; for (const i of ids) { const p = lm[i]; if (!p || (p.visibility ?? 1) < 0.3) continue; x += p.x * asp; y += p.y; n++; } return n ? [x / n, y / n, n] : null; };
function bodyOf(lm, asp) {
  const c = avgPts(lm, [11, 12, 23, 24], asp) || avgPts(lm, [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26], asp) || [lm[0].x * asp, lm[0].y, 1];
  const d = (a, b) => Math.hypot((lm[a].x - lm[b].x) * asp, lm[a].y - lm[b].y), sh = d(11, 12), tr = Math.hypot((lm[11].x + lm[12].x - lm[23].x - lm[24].x) * asp / 2, (lm[11].y + lm[12].y - lm[23].y - lm[24].y) / 2);
  return { c, s: Math.max(0.04, tr, sh * 1.3) };
}
class Tracker {
  constructor() { this.people = []; this.free = []; }
  update(pr, hr, dt, asp, smooth) {
    const dets = pr ? (pr.landmarks || []).map((lm, i) => ({ lm, wl: pr.worldLandmarks && pr.worldLandmarks[i], ...bodyOf(lm, asp) })) : null;
    if (dets) {
      // emparejar detecciones con personas (las perdidas hace poco también, para que recuperen su número y sus puntos)
      const pairs = [];
      this.people.forEach((p, a) => dets.forEach((d, b) => { const k = Math.hypot(p.bc[0] - d.c[0], p.bc[1] - d.c[1]) / Math.max(p.bs, d.s); if (k < (p.lost ? 1.6 : 1.1)) pairs.push([k, a, b]); }));
      pairs.sort((x, y) => x[0] - y[0]); const usedP = new Set(), usedD = new Set();
      for (const p of this.people) p.mi = -1;
      for (const [, a, b] of pairs) { if (usedP.has(a) || usedD.has(b)) continue; usedP.add(a); usedD.add(b); this.feed(this.people[a], dets[b], dt, smooth); this.people[a].mi = b; }
      dets.forEach((d, b) => { if (!usedD.has(b)) { const p = new Person(); this.people.push(p); this.feed(p, d, dt, smooth); p.mi = b; } });
      this.people.forEach((p, a) => { if (!usedP.has(a)) p.lost += dt; });
      this.people = this.people.filter(p => p.lost < 2.5);
    } else this.people.forEach(p => { if (p.lost) p.lost += dt; });
    if (hr) this.feedHands(hr, dt, asp, smooth);
    for (const p of this.people) for (const s of ['L', 'R']) { const h = p.hands[s]; if (h && (h.age += dt) > 0.35) p.hands[s] = null; }
  }
  feed(p, d, dt, smooth) {
    const raw = new Float32Array(66); for (let i = 0; i < 33; i++) { const q = d.lm[i]; raw[i * 2] = q.x; raw[i * 2 + 1] = q.y; p.vis[i] = p.vis[i] * 0.4 + (q.visibility ?? 1) * 0.6; }
    if (p.lost > 0.4) p.eu.ok = false;   // vuelve tras un rato fuera: sin arrastrar el filtro
    p.n.set(p.eu.f(raw, dt, smooth)); p.bc = d.c; p.bs = d.s; p.world = d.wl || null; p.lost = 0; p.age += dt;
  }
  feedHands(hr, dt, asp, smooth) {
    const L = hr.landmarks || [], cand = [];
    L.forEach((h, j) => { for (const p of this.people) { if (p.lost) continue; for (const [s, w] of [['L', 15], ['R', 16]]) {
      const k = Math.hypot((h[0].x - p.n[w * 2]) * asp, h[0].y - p.n[w * 2 + 1]) / p.bs; if (k < 0.55) cand.push([k, j, p, s]); } } });
    cand.sort((a, b) => a[0] - b[0]); const usedH = new Set(), usedS = new Set();
    for (const [, j, p, s] of cand) { const key = p.id + s; if (usedH.has(j) || usedS.has(key)) continue; usedH.add(j); usedS.add(key);
      const raw = new Float32Array(42); L[j].forEach((q, i) => { raw[i * 2] = q.x; raw[i * 2 + 1] = q.y; });
      let h = p.hands[s]; if (!h) h = p.hands[s] = { eu: new Euro(42, 1.6, 0.8), n: new Float32Array(42), c: new Float32Array(42), age: 0 };
      h.n.set(h.eu.f(raw, dt, smooth)); h.age = 0; }
    // manos sin cuerpo (alguien muy cerca de la cámara): se dibujan sueltas
    this.free = L.filter((h, j) => !usedH.has(j)).map(h => { const n = new Float32Array(42); h.forEach((q, i) => { n[i * 2] = q.x; n[i * 2 + 1] = q.y; }); return { n, c: new Float32Array(42) }; });
  }
}

// p.ges = gestos de la cara (p.bs es el tamaño del cuerpo: antes se llamaban igual y, con alguien de cuerpo y cara, el juego se paraba)
// ---------- caras: gestos para las personas del cuerpo, o personas «solo cara» si alguien está muy cerca ----------
const FACE_MAP = [[0, 1], [1, 473], [2, 473], [3, 263], [4, 468], [5, 468], [6, 33], [7, 454], [8, 234], [9, 291], [10, 61]];
class FaceTracker {
  constructor() { this.people = []; }
  clear() { this.people = []; }
  update(fr, dt, asp, smooth, bodies) {
    const L = (fr && fr.faceLandmarks) || [], B = (fr && fr.faceBlendshapes) || [], used = new Set(), seen = new Set();
    const faces = L.map((lm, i) => { const bs = {}; for (const c of (B[i] && B[i].categories) || []) bs[c.categoryName] = c.score; const fw = Math.max(0.01, Math.hypot((lm[454].x - lm[234].x) * asp, lm[454].y - lm[234].y)); return { lm, bs, fw, nx: lm[1].x * asp, ny: lm[1].y }; });
    const blend = (p, bs) => { const a = Math.min(1, dt * 14); if (!p.ges) p.ges = { ...bs }; else for (const k in bs) p.ges[k] = (p.ges[k] || 0) + (bs[k] - (p.ges[k] || 0)) * a; p.bsAge = 0; };
    // 1) a quien ya tiene cuerpo detectado
    const cand = []; faces.forEach((f, j) => bodies.forEach(p => { if (p.lost) return; const d = Math.hypot(p.n[0] * asp - f.nx, p.n[1] - f.ny) / f.fw; if (d < 1.2) cand.push([d, j, p]); }));
    cand.sort((a, b) => a[0] - b[0]); for (const [, j, p] of cand) { if (used.has(j) || seen.has(p)) continue; used.add(j); seen.add(p); blend(p, faces[j].bs); }
    for (const p of bodies) if (!seen.has(p) && p.ges && (p.bsAge = (p.bsAge || 0) + dt) > 0.6) p.ges = null;
    // 2) caras sin cuerpo: una persona con un cuerpo de mentira bajo la barbilla (no se dibuja; solo sirve para el juego)
    const rest = faces.filter((f, j) => !used.has(j)), c2 = [], usedF = new Set(), usedP = new Set();
    rest.forEach((f, j) => this.people.forEach(p => { const d = Math.hypot(p.n[0] * asp - f.nx, p.n[1] - f.ny) / f.fw; if (d < 1.5) c2.push([d, j, p]); }));
    c2.sort((a, b) => a[0] - b[0]); for (const [, j, p] of c2) { if (usedF.has(j) || usedP.has(p)) continue; usedF.add(j); usedP.add(p); this.feed(p, rest[j], dt, smooth, asp); }
    rest.forEach((f, j) => { if (!usedF.has(j)) { const p = new Person(); p.faceOnly = true; this.people.push(p); usedP.add(p); this.feed(p, f, dt, smooth, asp); } });
    for (const p of this.people) if (!usedP.has(p)) p.lost += dt;
    this.people = this.people.filter(p => p.lost < 1);
  }
  feed(p, f, dt, smooth, asp) {
    const lm = f.lm, raw = new Float32Array(66), fh = Math.hypot((lm[10].x - lm[152].x) * asp, lm[10].y - lm[152].y), cx = lm[1].x, cy = lm[152].y, wx = f.fw / asp;
    for (const [i, j] of FACE_MAP) { raw[i * 2] = lm[j].x; raw[i * 2 + 1] = lm[j].y; }
    const put = (i, X, Y) => { raw[i * 2] = X; raw[i * 2 + 1] = Y; };
    put(11, cx + wx * 0.95, cy + fh * 0.45); put(12, cx - wx * 0.95, cy + fh * 0.45); put(23, cx + wx * 0.6, cy + fh * 1.9); put(24, cx - wx * 0.6, cy + fh * 1.9);
    for (const i of [13, 15, 17, 19, 21]) put(i, raw[22], raw[23]); for (const i of [14, 16, 18, 20, 22]) put(i, raw[24], raw[25]);
    for (const i of [25, 27, 29, 31]) put(i, raw[46], raw[47]); for (const i of [26, 28, 30, 32]) put(i, raw[48], raw[49]);
    p.vis.fill(0); for (let i = 0; i <= 10; i++) p.vis[i] = 1; p.vis[11] = p.vis[12] = p.vis[23] = p.vis[24] = 0.32;
    if (p.lost > 0.3) p.eu.ok = false; p.n.set(p.eu.f(raw, dt, smooth)); p.lost = 0; p.age += dt; p.bc = [cx * asp, lm[1].y]; p.bs0 = f.fw;
    const a = Math.min(1, dt * 14); if (!p.ges) p.ges = { ...f.bs }; else for (const k in f.bs) p.ges[k] = (p.ges[k] || 0) + (f.bs[k] - (p.ges[k] || 0)) * a;
  }
}

// ---------- anclajes en pantalla ----------
const mid = (c, a, b) => [(c[a * 2] + c[b * 2]) / 2, (c[a * 2 + 1] + c[b * 2 + 1]) / 2];
const dst = (c, a, b) => Math.hypot(c[a * 2] - c[b * 2], c[a * 2 + 1] - c[b * 2 + 1]);
export function anchors(p, k) {
  const c = p.c, v = p.vis, ok = i => v[i] > 0.35, sh = mid(c, 11, 12), hp = mid(c, 23, 24), sw = dst(c, 11, 12);
  const torso = Math.hypot(sh[0] - hp[0], sh[1] - hp[1]), scale = Math.max(torso, sw * 1.3, 24 * k);
  const eyes = [[c[4], c[5]], [c[10], c[11]]].sort((a, b) => a[0] - b[0]), ed = Math.hypot(eyes[1][0] - eyes[0][0], eyes[1][1] - eyes[0][1]);
  const ears = ok(7) && ok(8) ? dst(c, 7, 8) : 0;
  let hc = ok(7) && ok(8) ? mid(c, 7, 8) : [c[0], c[1]];
  const r = Math.max(ears * 0.62, ed * 1.6, sw * 0.24, 10 * k);
  let ang = Math.atan2(eyes[1][1] - eyes[0][1], eyes[1][0] - eyes[0][0]); ang = Math.max(-1, Math.min(1, ang));
  if (!(ok(7) && ok(8))) hc = [c[0], c[1] - r * 0.15];
  hc = [hc[0] + Math.sin(ang) * r * 0.12, hc[1] - Math.cos(ang) * r * 0.12];
  const top = [hc[0] + Math.sin(ang) * r * 1.02, hc[1] - Math.cos(ang) * r * 1.02];
  const eyeM = [(eyes[0][0] + eyes[1][0]) / 2, (eyes[0][1] + eyes[1][1]) / 2];
  // caja que encierra a la persona (para etiquetas, fotos del podio y efectos)
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < 33; i++) if (v[i] > 0.3) { x0 = Math.min(x0, c[i * 2]); x1 = Math.max(x1, c[i * 2]); y0 = Math.min(y0, c[i * 2 + 1]); y1 = Math.max(y1, c[i * 2 + 1]); }
  y0 = Math.min(y0, top[1]);
  return { head: { x: hc[0], y: hc[1], r, ang }, top: { x: top[0], y: top[1] }, eyes, eyeM, ed: Math.max(ed, r * 0.6), sh, hp, sw, torso, scale, box: [x0, y0, x1, y1], ok };
}

// ---------- utilidades de dibujo ----------
const hexRgb = h => { const n = parseInt((h || '#ffffff').slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgba = (h, a) => { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; };
const lighten = (h, f) => { const [r, g, b] = hexRgb(h); return `rgb(${Math.round(r + (255 - r) * f)},${Math.round(g + (255 - g) * f)},${Math.round(b + (255 - b) * f)})`; };
function line(x, c, a, b) { x.moveTo(c[a * 2], c[a * 2 + 1]); x.lineTo(c[b * 2], c[b * 2 + 1]); }
function bonesPath(x, p, bones, vth = 0.35) { x.beginPath(); for (const [a, b] of bones) if (p.vis[a] > vth && p.vis[b] > vth) line(x, p.c, a, b); }
function handPath(x, h) { x.beginPath(); for (const [a, b] of HAND_BONES) line(x, h.c, a, b); }
function circle(x, X, Y, r) { x.moveTo(X + r, Y); x.arc(X, Y, r, 0, Math.PI * 2); }
const handsOf = p => [p.hands.L, p.hands.R].filter(Boolean);
const bodyBones = (p, o) => o.hands && handsOf(p).length ? POSE_BONES : POSE_BONES.concat(POSE_HAND);

// ---------- avatares: cómo se dibuja cada cuerpo ----------
export const AVATARS = {};
export function registerAvatar(id, def) { AVATARS[id] = def; }
registerAvatar('mocap', { name: 'Mocap', draw(x, p, A, o) {
  const k = o.k, col = o.col; x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
  if (o.glow) { x.shadowColor = col; x.shadowBlur = 10 * k * o.glow; }
  x.strokeStyle = rgba(col, 0.95); x.lineWidth = 2.4 * k * o.th; bonesPath(x, p, bodyBones(p, o)); x.stroke();
  x.lineWidth = 1.2 * k * o.th; x.beginPath(); circle(x, A.head.x, A.head.y, A.head.r * 0.92); x.stroke();
  x.beginPath(); line(x, p.c, 11, 0); line(x, p.c, 12, 0); x.globalAlpha = 0.35; x.stroke(); x.globalAlpha = 1;
  for (const h of handsOf(p)) { x.lineWidth = 1.5 * k * o.th; handPath(x, h); x.stroke(); }
  x.shadowBlur = 0;
  // nodos: anillo de color con el centro blanco, como los marcadores de un estudio de captura
  const rn = 5 * k * o.node; if (rn > 0.2) { x.beginPath(); for (const i of BODY_NODES) if (p.vis[i] > 0.35) circle(x, p.c[i * 2], p.c[i * 2 + 1], rn); x.lineWidth = 1.6 * k; x.strokeStyle = col; x.stroke();
    x.beginPath(); for (const i of BODY_NODES) if (p.vis[i] > 0.35) circle(x, p.c[i * 2], p.c[i * 2 + 1], rn * 0.38); for (const h of handsOf(p)) for (let i = 0; i < 21; i++) circle(x, h.c[i * 2], h.c[i * 2 + 1], rn * 0.3); x.fillStyle = '#fff'; x.fill(); }
  // corchetes de la caja y etiqueta con la confianza
  if (o.labels) { const [x0, y0, x1, y1] = A.box, m = 10 * k, L = Math.min(22 * k, (x1 - x0) * 0.25); x.strokeStyle = rgba(col, 0.8); x.lineWidth = 1.5 * k; x.beginPath();
    for (const [X, Y, sx, sy] of [[x0 - m, y0 - m, 1, 1], [x1 + m, y0 - m, -1, 1], [x0 - m, y1 + m, 1, -1], [x1 + m, y1 + m, -1, -1]]) { x.moveTo(X + sx * L, Y); x.lineTo(X, Y); x.lineTo(X, Y + sy * L); } x.stroke();
    let cf = 0; for (const i of BODY_NODES) cf += p.vis[i]; x.font = `${Math.round(11 * k)}px "Press Start 2P", monospace`; x.fillStyle = col; x.textBaseline = 'bottom';
    x.fillText(`ID ${String(p.id).padStart(2, '0')} · ${Math.round(cf / BODY_NODES.length * 100)}%`, x0 - m, y0 - m - 4 * k); }
  x.restore(); } });
registerAvatar('neon', { name: 'Neón', draw(x, p, A, o) {
  const k = o.k, col = o.col; x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.globalCompositeOperation = 'lighter';
  const bones = bodyBones(p, o);
  x.shadowColor = col; x.shadowBlur = 22 * k * (0.3 + o.glow); x.strokeStyle = rgba(col, 0.75); x.lineWidth = 10 * k * o.th; bonesPath(x, p, bones); x.stroke();
  x.beginPath(); circle(x, A.head.x, A.head.y, A.head.r * 0.9); x.lineWidth = 7 * k * o.th; x.stroke();
  for (const h of handsOf(p)) { x.lineWidth = 4.5 * k * o.th; handPath(x, h); x.stroke(); }
  x.shadowBlur = 0; x.strokeStyle = lighten(col, 0.75); x.lineWidth = 2.6 * k * o.th; bonesPath(x, p, bones); x.stroke(); x.beginPath(); circle(x, A.head.x, A.head.y, A.head.r * 0.9); x.stroke();
  for (const h of handsOf(p)) { x.lineWidth = 1.4 * k * o.th; handPath(x, h); x.stroke(); }
  const rn = 4.5 * k * o.node; if (rn > 0.2) { x.fillStyle = '#fff'; x.beginPath(); for (const i of BODY_NODES) if (p.vis[i] > 0.35 && i) circle(x, p.c[i * 2], p.c[i * 2 + 1], rn); x.fill(); }
  x.restore(); } });
registerAvatar('huesos', { name: 'Huesos', draw(x, p, A, o) {
  const k = o.k, c = p.c, w = Math.max(3 * k, A.scale * 0.075) * o.th; x.save(); x.lineCap = 'round';
  const bone = (a, b, ww = w) => { if (p.vis[a] < 0.35 || p.vis[b] < 0.35) return; const ax = c[a * 2], ay = c[a * 2 + 1], bx = c[b * 2], by = c[b * 2 + 1], L = Math.hypot(bx - ax, by - ay); if (L < 2) return;
    const an = Math.atan2(by - ay, bx - ax); x.save(); x.translate(ax, ay); x.rotate(an); x.beginPath();
    x.moveTo(ww * 0.6, -ww * 0.32); x.lineTo(L - ww * 0.6, -ww * 0.32); x.lineTo(L - ww * 0.6, ww * 0.32); x.lineTo(ww * 0.6, ww * 0.32); x.closePath();
    for (const [X, s] of [[0, 1], [L, -1]]) { circle(x, X + s * ww * 0.15, -ww * 0.38, ww * 0.42); circle(x, X + s * ww * 0.15, ww * 0.38, ww * 0.42); }
    x.fill(); x.stroke(); x.restore(); };
  x.fillStyle = '#f4efe2'; x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = 1.2 * k;
  if (o.glow) { x.shadowColor = o.col; x.shadowBlur = 12 * k * o.glow; }
  for (const [a, b] of [[11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]]) bone(a, b);
  // columna, costillas y pelvis
  const sh = A.sh, hp = A.hp, n = 7; x.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n; circle(x, sh[0] + (hp[0] - sh[0]) * t, sh[1] + (hp[1] - sh[1]) * t, w * 0.34); } x.fill(); x.stroke();
  if (p.vis[11] > 0.35 && p.vis[12] > 0.35) { bone(11, 12, w * 0.8);
    const ax = sh[0], ay = sh[1], dx = (hp[0] - sh[0]), dy = (hp[1] - sh[1]); x.lineWidth = w * 0.32; x.strokeStyle = '#f4efe2';
    for (let i = 1; i <= 4; i++) { const t = i * 0.13, cx = ax + dx * t, cy = ay + dy * t, rw = A.sw * (0.52 - i * 0.04); x.beginPath(); x.ellipse(cx, cy + rw * 0.12, rw, rw * 0.35, Math.atan2(dy, dx) - Math.PI / 2, Math.PI * 0.05, Math.PI * 0.95); x.stroke(); }
    x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = 1.2 * k; }
  if (p.vis[23] > 0.35 && p.vis[24] > 0.35) { x.beginPath(); x.ellipse(hp[0], hp[1] - w * 0.2, dst(c, 23, 24) * 0.7, w * 1.1, Math.atan2(c[49] - c[47], c[48] - c[46]), 0, Math.PI * 2); x.fill(); x.stroke(); }
  for (const h of handsOf(p)) { x.save(); x.lineWidth = w * 0.42; x.strokeStyle = '#f4efe2'; handPath(x, h); x.stroke(); x.restore(); }
  x.shadowBlur = 0;
  // calavera
  const H = A.head, r = H.r; x.translate(H.x, H.y); x.rotate(H.ang); x.beginPath(); x.ellipse(0, -r * 0.08, r * 0.82, r * 0.92, 0, 0, Math.PI * 2); x.fill(); x.stroke();
  x.beginPath(); x.roundRect ? x.roundRect(-r * 0.42, r * 0.5, r * 0.84, r * 0.45, r * 0.12) : x.rect(-r * 0.42, r * 0.5, r * 0.84, r * 0.45); x.fill(); x.stroke();
  x.fillStyle = '#111'; x.beginPath(); x.ellipse(-r * 0.32, r * 0.05, r * 0.22, r * 0.26, 0.2, 0, Math.PI * 2); x.ellipse(r * 0.32, r * 0.05, r * 0.22, r * 0.26, -0.2, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.moveTo(0, r * 0.28); x.lineTo(-r * 0.09, r * 0.45); x.lineTo(r * 0.09, r * 0.45); x.closePath(); x.fill();
  x.strokeStyle = '#111'; x.lineWidth = Math.max(1, r * 0.05); x.beginPath(); for (let i = -2; i <= 2; i++) { x.moveTo(i * r * 0.15, r * 0.55); x.lineTo(i * r * 0.15, r * 0.92); } x.stroke();
  if (o.glow) { x.fillStyle = rgba(o.col, 0.9); x.beginPath(); circle(x, -r * 0.32, r * 0.08, r * 0.07); circle(x, r * 0.32, r * 0.08, r * 0.07); x.fill(); }
  x.restore(); } });
registerAvatar('marcadores', { name: 'Marcadores', draw(x, p, A, o) {
  const k = o.k; x.save(); x.strokeStyle = rgba(o.col, 0.28); x.lineWidth = 1 * k; bonesPath(x, p, bodyBones(p, o)); x.stroke();
  const r = 6.5 * k * Math.max(0.3, o.node), ball = (X, Y, rr) => { const g = x.createRadialGradient(X - rr * 0.35, Y - rr * 0.35, rr * 0.1, X, Y, rr); g.addColorStop(0, '#fff'); g.addColorStop(0.5, '#cfd6e0'); g.addColorStop(1, '#5a6270'); x.fillStyle = g; x.beginPath(); circle(x, X, Y, rr); x.fill(); };
  if (o.glow) { x.shadowColor = o.col; x.shadowBlur = 14 * k * o.glow; }
  for (const i of [0, 2, 5, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32]) if (p.vis[i] > 0.35) ball(p.c[i * 2], p.c[i * 2 + 1], r);
  for (const h of handsOf(p)) for (const i of [0, 4, 8, 12, 16, 20, 5, 9, 13, 17]) ball(h.c[i * 2], h.c[i * 2 + 1], r * 0.55);
  x.restore(); } });
registerAvatar('manga', { name: 'Manga', draw(x, p, A, o) {
  const k = o.k, bones = bodyBones(p, o); x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
  x.strokeStyle = '#000'; x.lineWidth = 15 * k * o.th; bonesPath(x, p, bones); x.stroke(); for (const h of handsOf(p)) { x.lineWidth = 7 * k * o.th; handPath(x, h); x.stroke(); }
  x.strokeStyle = o.col; x.lineWidth = 8 * k * o.th; bonesPath(x, p, bones); x.stroke(); for (const h of handsOf(p)) { x.lineWidth = 3 * k * o.th; handPath(x, h); x.stroke(); }
  x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 2.2 * k * o.th; bonesPath(x, p, bones); x.stroke();
  // cabeza chibi con cara de dibujo
  const H = A.head, r = H.r; x.translate(H.x, H.y); x.rotate(H.ang); x.lineWidth = 5 * k; x.strokeStyle = '#000'; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, 0, r * 1.05, r * 1.0, 0, 0, Math.PI * 2); x.fill(); x.stroke();
  x.fillStyle = '#000'; x.beginPath(); x.ellipse(-r * 0.35, r * 0.02, r * 0.13, r * 0.22, 0, 0, Math.PI * 2); x.ellipse(r * 0.35, r * 0.02, r * 0.13, r * 0.22, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); circle(x, -r * 0.31, -r * 0.07, r * 0.05); circle(x, r * 0.39, -r * 0.07, r * 0.05); x.fill();
  x.fillStyle = rgba(o.col, 0.6); x.beginPath(); x.ellipse(-r * 0.62, r * 0.32, r * 0.16, r * 0.08, 0, 0, Math.PI * 2); x.ellipse(r * 0.62, r * 0.32, r * 0.16, r * 0.08, 0, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.arc(0, r * 0.35, r * 0.2, 0.15 * Math.PI, 0.85 * Math.PI); x.lineWidth = 3.5 * k; x.stroke();
  x.restore(); } });
registerAvatar('robot', { name: 'Robot', draw(x, p, A, o) {
  const k = o.k, c = p.c, w = Math.max(6 * k, A.scale * 0.16) * o.th; x.save();
  const metal = (x0, y0, x1, y1) => { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#e8edf2'); g.addColorStop(0.5, '#8d98a5'); g.addColorStop(1, '#3d4550'); return g; };
  const seg = (a, b, ww) => { if (p.vis[a] < 0.35 || p.vis[b] < 0.35) return; const ax = c[a * 2], ay = c[a * 2 + 1], bx = c[b * 2], by = c[b * 2 + 1], L = Math.hypot(bx - ax, by - ay); x.save(); x.translate(ax, ay); x.rotate(Math.atan2(by - ay, bx - ax));
    x.fillStyle = metal(0, -ww / 2, 0, ww / 2); x.strokeStyle = '#111'; x.lineWidth = 1.5 * k; x.beginPath(); x.roundRect ? x.roundRect(0, -ww / 2, L, ww, ww * 0.3) : x.rect(0, -ww / 2, L, ww); x.fill(); x.stroke();
    x.fillStyle = o.col; x.fillRect(L * 0.3, -ww * 0.12, L * 0.4, ww * 0.24); x.restore(); };
  for (const [a, b, f] of [[11, 13, 0.8], [13, 15, 0.7], [12, 14, 0.8], [14, 16, 0.7], [23, 25, 1], [25, 27, 0.85], [24, 26, 1], [26, 28, 0.85]]) seg(a, b, w * f);
  if (p.vis[11] > 0.35 && p.vis[24] > 0.35) { const q = [[c[22], c[23]], [c[24], c[25]], [c[48], c[49]], [c[46], c[47]]]; x.beginPath(); x.moveTo(q[0][0], q[0][1]); for (const v of q.slice(1)) x.lineTo(v[0], v[1]); x.closePath();
    x.fillStyle = metal(A.sh[0] - A.sw, A.sh[1], A.sh[0] + A.sw, A.hp[1]); x.strokeStyle = '#111'; x.lineWidth = 2 * k; x.fill(); x.stroke();
    x.fillStyle = o.col; x.shadowColor = o.col; x.shadowBlur = 10 * k * o.glow; x.beginPath(); circle(x, (A.sh[0] * 2 + A.hp[0]) / 3, (A.sh[1] * 2 + A.hp[1]) / 3, A.sw * 0.12); x.fill(); x.shadowBlur = 0; }
  for (const h of handsOf(p)) { x.save(); x.lineWidth = w * 0.22; x.lineCap = 'round'; x.strokeStyle = '#9aa4b0'; handPath(x, h); x.stroke(); x.restore(); }
  const H = A.head, r = H.r; x.translate(H.x, H.y); x.rotate(H.ang); x.fillStyle = metal(-r, -r, r, r); x.strokeStyle = '#111'; x.lineWidth = 2 * k; x.beginPath(); x.roundRect ? x.roundRect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.6, r * 0.25) : x.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.6); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(0, -r * 0.85); x.lineTo(0, -r * 1.3); x.stroke(); x.fillStyle = o.col; x.beginPath(); circle(x, 0, -r * 1.36, r * 0.12); x.fill();
  x.fillStyle = '#111'; x.fillRect(-r * 0.6, -r * 0.3, r * 1.2, r * 0.42); x.shadowColor = o.col; x.shadowBlur = 12 * k * (0.4 + o.glow); x.fillStyle = o.col; x.fillRect(-r * 0.5, -r * 0.2, r * 0.32, r * 0.22); x.fillRect(r * 0.18, -r * 0.2, r * 0.32, r * 0.22);
  x.restore(); } });
const AV_IDS = ['mocap', 'neon', 'huesos', 'marcadores', 'manga', 'robot'];

// ---------- accesorios: van sobre la cabeza, los ojos o los hombros ----------
export const ACCESSORIES = {};
export function registerAccessory(id, def) { ACCESSORIES[id] = def; }
registerAccessory('corona', { name: 'Corona', draw(x, p, A, o) { drawCrown(x, A.top.x, A.top.y + A.head.r * 0.1, A.head.r, A.head.ang, 'oro', o.k, o.t); } });
registerAccessory('aureola', { name: 'Aureola', draw(x, p, A, o) { const r = A.head.r; x.save(); x.translate(A.top.x, A.top.y); x.rotate(A.head.ang); x.shadowColor = '#ffe66a'; x.shadowBlur = 18 * o.k;
  x.strokeStyle = '#fff6b0'; x.lineWidth = r * 0.14; x.beginPath(); x.ellipse(0, -r * 0.38 + Math.sin(o.t * 2.4) * r * 0.06, r * 0.85, r * 0.24, 0, 0, Math.PI * 2); x.stroke(); x.restore(); } });
registerAccessory('gorro', { name: 'Gorro de fiesta', draw(x, p, A, o) { const r = A.head.r; x.save(); x.translate(A.top.x, A.top.y + r * 0.12); x.rotate(A.head.ang + 0.18);
  x.beginPath(); x.moveTo(-r * 0.6, 0); x.lineTo(r * 0.6, 0); x.lineTo(r * 0.08, -r * 1.75); x.closePath(); x.save(); x.clip(); x.fillStyle = o.col; x.fillRect(-r, -r * 2, r * 2, r * 2);
  x.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = -4; i < 6; i++) { x.beginPath(); x.moveTo(-r + i * r * 0.45, 0); x.lineTo(-r + i * r * 0.45 + r * 0.18, 0); x.lineTo(-r + i * r * 0.45 + r * 0.9, -r * 2); x.lineTo(-r + i * r * 0.45 + r * 0.72, -r * 2); x.fill(); } x.restore();
  x.strokeStyle = '#000'; x.lineWidth = r * 0.05; x.beginPath(); x.moveTo(-r * 0.6, 0); x.lineTo(r * 0.6, 0); x.lineTo(r * 0.08, -r * 1.75); x.closePath(); x.stroke();
  x.fillStyle = '#fff'; x.beginPath(); circle(x, r * 0.08, -r * 1.78, r * 0.17); x.fill(); x.stroke(); x.restore(); } });
registerAccessory('gafas', { name: 'Gafas pixel', draw(x, p, A, o) { const e = A.ed, u = e / 6; x.save(); x.translate(A.eyeM[0], A.eyeM[1]); x.rotate(A.head.ang); x.fillStyle = '#000';
  const rows = ['XXXXXXXXXXXXXXXXXX', 'XWWXXXXX..XWWXXXXX', 'XWXXXXXX..XWXXXXXX', '.XXXXXX....XXXXXX.', '..XXXX......XXXX..'];
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch === '.') continue; x.fillStyle = ch === 'W' ? '#fff' : '#000'; x.fillRect((i - row.length / 2) * u, (j - 1.2) * u, u + 0.5, u + 0.5); } }); x.restore(); } });
registerAccessory('gato', { name: 'Orejas de gato', draw(x, p, A, o) { const r = A.head.r; x.save(); x.translate(A.top.x, A.top.y + r * 0.3); x.rotate(A.head.ang);
  for (const s of [-1, 1]) { x.save(); x.translate(s * r * 0.55, 0); x.rotate(s * 0.25); x.beginPath(); x.moveTo(-r * 0.32, 0); x.lineTo(0, -r * 0.75); x.lineTo(r * 0.32, 0); x.closePath(); x.fillStyle = '#1a1a1a'; x.fill(); x.lineWidth = r * 0.05; x.strokeStyle = '#000'; x.stroke();
    x.beginPath(); x.moveTo(-r * 0.17, -r * 0.05); x.lineTo(0, -r * 0.5); x.lineTo(r * 0.17, -r * 0.05); x.closePath(); x.fillStyle = '#ff8fc8'; x.fill(); x.restore(); } x.restore(); } });
registerAccessory('cuernos', { name: 'Cuernos', draw(x, p, A, o) { const r = A.head.r; x.save(); x.translate(A.top.x, A.top.y + r * 0.35); x.rotate(A.head.ang); x.shadowColor = '#ff2020'; x.shadowBlur = 12 * o.k;
  for (const s of [-1, 1]) { const g = x.createLinearGradient(0, 0, 0, -r); g.addColorStop(0, '#7a0000'); g.addColorStop(1, '#ff3b3b'); x.fillStyle = g; x.beginPath(); x.moveTo(s * r * 0.3, 0);
    x.quadraticCurveTo(s * r * 0.45, -r * 0.55, s * r * 0.85, -r * 0.85); x.quadraticCurveTo(s * r * 0.75, -r * 0.35, s * r * 0.68, 0); x.closePath(); x.fill(); } x.restore(); } });
registerAccessory('alas', { name: 'Alas', back: true, draw(x, p, A, o) { if (!(p.vis[11] > 0.35 && p.vis[12] > 0.35)) return; const s = A.sw, flap = Math.sin(o.t * 3 + p.id) * 0.12 + (o.kick || 0) * 0.15;
  x.save(); x.translate((A.sh[0] * 3 + A.hp[0]) / 4, (A.sh[1] * 3 + A.hp[1]) / 4); x.globalCompositeOperation = 'lighter'; x.shadowColor = o.col; x.shadowBlur = 16 * o.k;
  for (const sd of [-1, 1]) { x.save(); x.scale(sd, 1); x.rotate(-flap); for (let i = 0; i < 6; i++) { const a = -0.9 + i * 0.32, L = s * (1.9 - i * 0.18);
    x.beginPath(); x.ellipse(s * 0.25 + Math.cos(a) * L * 0.5, Math.sin(a) * L * 0.5, L * 0.5, s * 0.13, a, 0, Math.PI * 2); x.fillStyle = rgba(o.col, 0.22); x.fill(); x.strokeStyle = lighten(o.col, 0.6); x.lineWidth = 1.5 * o.k; x.stroke(); } x.restore(); }
  x.restore(); } });
const ACC_IDS = [null, 'corona', 'aureola', 'gorro', 'gafas', 'gato', 'cuernos', 'alas', 'mix'];
const MIX = ['gorro', 'gato', 'aureola', 'gafas', 'cuernos', 'alas'];

// ---------- el efecto completo ----------
export class SkelFX {
  constructor() { this.cv = document.createElement('canvas'); this.x = this.cv.getContext('2d'); this.small = document.createElement('canvas'); this.aura = null; this.mver = 0; this.det = aparte({ cada: true }); this.tr = new Tracker(); this.ft = new FaceTracker(); this.lastFace = 0; this.mot = null; this.groove = new Groove(); this.battle = new DanceBattle();
    this.parts = []; this.events = [];
    this.lastPose = 0; this.lastHand = 0; this.lastSrcT = -1; this.fps = 0; this.dtc = 0; this.tone = null; this.wasGame = false; }
  get people() { return this.tr.people; }
  errText() { const e = this.det.err, m = String((e && e.message) || e || 'error').replace(/\s+/g, ' ');   // el motivo, en cristiano
    if (/fetch|network|HTTP|conexi/i.test(m)) return 'no se pudo descargar: sin conexión o la red falla';
    if (/memory|Aborted|OOM|allocation/i.test(m)) return 'el móvil se quedó sin memoria: cierra otras apps';
    if (/WebGL|GPU|tarjeta|context/i.test(m)) return 'la tarjeta gráfica no responde: prueba «Usar el procesador»';
    return m.slice(0, 70); }
  status() { const d = this.det; return d.state === 'error' ? 'No arranca el detector (' + this.errText() + ')' + ((d.tries || 0) < 4 ? ' · reintentando…' : ' · toca «Reiniciar detector»') : d.state !== 'ready' ? 'Cargando el detector de cuerpos y manos… ' + Math.round((d.prog || 0) * 100) + ' % (la primera vez descarga unos 30 MB; luego funciona sin internet)' :
    `Detector: ${d.dlg === 'GPU' ? 'tarjeta gráfica' : 'procesador'} · ${this.tr.people.filter(p => !p.lost).length} personas · ${Math.round(this.fps)} detecciones/s`; }
  frame(P, W, H, t, dt, src) {
    const cv = this.cv, x = this.x, k = Math.min(W, H) / 720, maxP = Math.max(1, Math.min(6, Math.round(P.skMax ?? 4)));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const game = !!P.skGame, auraMode = Math.round(P.skAura ?? 1), coolOn = (P.skCool ?? 0.8) > 0.01, masksOn = auraMode >= 2 || (auraMode >= 1 && (game || coolOn));
    this.det = deReserva(this.det); const D = this.det;
    if (D.state === 'off') D.init(maxP, masksOn, D.force || null);
    else if (D.state === 'error' && (D.tries || 0) < 4 && performance.now() - D.errAt > 4000) D.init(maxP, masksOn);   // reintento automático
    else { D.setMax(maxP); D.setMasks(masksOn); }
    const sw = src ? (src.videoWidth || src.naturalWidth || src.width || 0) : 0, shh = src ? (src.videoHeight || src.naturalHeight || src.height || 0) : 0, has = sw > 0 && shh > 0 && !(src.readyState < 2);
    // detección (cuerpos hasta 30 veces por segundo; manos —o caras en «Caras locas»— en los fotogramas siguientes)
    const faceMode = game && !!this.battle.M.faces;
    if (faceMode && this.det.state === 'ready' && !this.det.faceState) this.det.initFace(maxP);
    if (!faceMode && this.ft.people.length) this.ft.clear();
    if (has && this.det.state === 'ready') {
      // vídeo o cámara: cada fotograma nuevo (hasta 30/s); foto fija: 4 veces por segundo basta
      const now = performance.now(), vid = typeof src.currentTime === 'number', vt = vid ? src.currentTime : now, fresh = vt !== this.lastSrcT || !vid || !src.currentTime;
      let pr = null, hr = null, fr = null, dd = dt; if (D.hilo) { const q = D.toma(); pr = q.pose || null; hr = q.manos || null; fr = q.cara || null; if (q.dt) dd = q.dt; if (q.t) this.vistoT = q.t; }
      // con el detector aparte se turnan el cuerpo y las manos (o las caras): si no, en un aparato lento el cuerpo no deja sitio y las manos no salen nunca
      const otra = D.hilo && this.tocaOtra && now - (faceMode ? this.lastFace : this.lastHand) > (vid ? 60 : 250) && (faceMode ? !!D.face : P.skHands !== false && D.hands);
      if (!this.det.puede()) { /* aún mira el anterior, o descansa: el dibujo sigue */ } else if (fresh && !otra && now - this.lastPose > (vid ? 30 : 250)) { this.tocaOtra = true;
        // con siluetas, el cuerpo se busca en una copia de 640 px: las máscaras salen de ese tamaño y leerlas cuesta poco
        let inp = src; if (this.det.masks) { const w = 640, h = Math.round(640 * shh / sw); if (this.small.width !== w || this.small.height !== h) { this.small.width = w; this.small.height = h; } this.small.getContext('2d').drawImage(src, 0, 0, w, h); inp = this.small; }
        pr = this.det.detectPose(inp) || pr; this.lastPose = now; this.lastSrcT = vt; this.dtc++; }
      else if (faceMode && this.det.face && now - this.lastFace > (vid ? 40 : 250)) { fr = this.det.detectFace(src) || fr; this.lastFace = now; this.tocaOtra = false; }
      else if (P.skHands !== false && now - this.lastHand > (vid ? 45 : 250)) { hr = this.det.detectHands(src) || hr; this.lastHand = now; this.tocaOtra = false; }
      if (pr || hr) this.tr.update(pr, hr, Math.max(dd, 1 / 120), sw / shh, P.skSmooth ?? 0.5);
      // la tarjeta gráfica que no encuentra nunca a nadie (pasa en algunos móviles): se prueba el procesador; si este sí
      // encuentra a alguien enseguida, se queda para siempre
      if (pr) { const got = !!(pr.landmarks && pr.landmarks.length); this.nobody = got ? 0 : (this.nobody || 0) + dd;
        if (got) { this.everSeen = true; if (this.cpuTrial && performance.now() - this.cpuTrial < (D.hilo ? 12000 : 4000)) { D.hilo ? D.queda() : lsSet(DLG_KEY, 'CPU'); this.cpuTrial = 0; } }
        else if (!this.everSeen && this.det.dlg === 'GPU' && !this.triedCPU && performance.now() - (this.det.readyAt || 0) > 9000 && this.nobody > 8) { this.triedCPU = true; this.cpuTrial = performance.now(); this.det.switchTo('CPU'); } }
      if (fr) this.ft.update(fr, Math.max(dd, 1 / 120), sw / shh, P.skSmooth ?? 0.5, this.tr.people);
      if (pr && pr.segmentationMasks) { try { this.packMasks(pr.segmentationMasks); } catch (e) { console.warn(e); } for (const m of pr.segmentationMasks) try { m.close?.(); } catch (e) {} }
      if ((this.fpsT = (this.fpsT || 0) + dt) > 1) { this.fps = this.dtc / this.fpsT; this.dtc = 0; this.fpsT = 0; }
    }
    // de la imagen a la pantalla (encuadre que llena, como la cámara) y espejo para la cámara frontal
    const s = has ? Math.max(W / sw, H / shh) : 1, ox = (W - sw * s) / 2, oy = (H - shh * s) / 2, mir = !!P.mirror;
    const toC = (n, c, m) => { for (let i = 0; i < m; i++) { const X = ox + n[i * 2] * sw * s; c[i * 2] = mir ? W - X : X; c[i * 2 + 1] = oy + n[i * 2 + 1] * shh * s; } };
    const ppl = this.tr.people.filter(p => !p.lost || p.lost < 0.25); if (faceMode) for (const p of this.ft.people) if (p.lost < 0.25) ppl.push(p);
    // con el detector aparte, el cuerpo llega unas 30 veces por segundo y un poco tarde: entre medias se sigue el movimiento que llevaba
    const va = (q, m) => { if (!D.hilo) return q.n; const e = q.eu, a = 1 - Math.exp(-dt * 30), re = Math.min(0.12, 0.033 + (now0 - (this.vistoT || now0)) / 1000) * 0.6; if (!q.v || q.v.length !== q.n.length) q.v = q.n.slice(); for (let i = 0; i < m * 2; i++) { const o = q.n[i] + (e?.ok ? e.dx[i] * re : 0), d = o - q.v[i]; q.v[i] = Math.abs(d) > 0.2 ? o : q.v[i] + d * a; } return q.v; }, now0 = performance.now();
    for (const p of ppl) { toC(va(p, 33), p.c, 33); for (const h of handsOf(p)) toC(va(h, 21), h.c, 21); }
    for (const h of this.tr.free) toC(h.n, h.c, 21);
    // movimiento de cada mitad de la pantalla (Tira y afloja): diferencia entre fotogramas en una copia diminuta
    if (game && has && this.battle.M.needsMotion) this.motion(src, mir); else this.mot = null;
    // juego
    const lv = P.lv || [0, 0, 0, 0]; this.groove.update(dt, lv, 1);
    if (game !== this.wasGame) { this.wasGame = game; if (game) this.battle.reset(); }
    const As = new Map(ppl.map(p => [p, anchors(p, k)]));
    if (game) this.battle.update(ppl, As, dt, this.groove, P, k);
    else for (const p of ppl) p.rank = 0;
    // movimientos chulos: quién acaba de hacer algo espectacular (se enciende su silueta y su esqueleto)
    this.coolMoves(ppl.filter(p => !p.faceOnly), P, dt, k, t);
    // auras: quién la lleva, de qué color y con cuánta fuerza (la pinta la tarjeta gráfica con la silueta de cada uno)
    this.auraFrame(ppl, P, game, auraMode, dt, has ? [ox, oy, sw * s, shh * s, mir ? 1 : 0] : null);
    // golpe de efecto: la imagen se congela un instante
    if (game && this.battle.hitStop(dt) && this.drawnOnce) return cv;
    this.drawnOnce = true;
    // fondo
    const sh = game ? this.battle.shakeXY(k) : [0, 0], pu = game ? this.battle.punchXf() : null;
    if (pu) x.setTransform(pu.s, 0, 0, pu.s, (1 - pu.s) * pu.x + sh[0], (1 - pu.s) * pu.y + sh[1]); else x.setTransform(1, 0, 0, 1, sh[0], sh[1]);
    const bg = Math.round(P.skBg ?? 1), dim = P.skDim ?? 0.55;
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.filter = 'none';
    if (bg === 2 || !has) { x.fillStyle = '#000'; x.fillRect(-20, -20, W + 40, H + 40); }
    if (has && bg !== 2) {
      x.save(); if (mir) { x.translate(W, 0); x.scale(-1, 1); } if (bg === 3) x.filter = 'grayscale(1) contrast(1.7) brightness(1.08)';
      x.drawImage(src, ox, oy, sw * s, shh * s); x.restore(); x.filter = 'none';
      if (bg === 1 && dim > 0) { x.fillStyle = `rgba(0,0,0,${dim})`; x.fillRect(-20, -20, W + 40, H + 40); }
      if (bg === 3) { x.globalCompositeOperation = 'multiply'; x.fillStyle = this.tonePat(k); x.fillRect(-20, -20, W + 40, H + 40); x.globalCompositeOperation = 'source-over'; }
    }
    // estelas de manos y pies
    const tl = (P.skTrail ?? 0.3) * 0.9; if (tl > 0.02) this.trails(x, ppl.filter(p => !p.faceOnly), t, tl, k);
    // cuerpos, manos y accesorios
    const style = AV_IDS[Math.round(P.skStyle ?? 0)] || 'mocap', accSel = ACC_IDS[Math.round(P.skAcc ?? 0)] || null, kick = lv[3] || 0;
    const o = { k, th: (P.skThick ?? 1) * (1 + kick * 0.35 * (P.skMusic ?? 1)), node: P.skNode ?? 1, glow: (P.skGlow ?? 1) * (1 + kick * 0.6 * (P.skMusic ?? 1)), hands: P.skHands !== false, labels: P.skLabels !== false, t, kick };
    const accOf = p => accSel === 'mix' ? MIX[(p.id - 1) % MIX.length] : accSel;
    for (const p of ppl) { const a = accOf(p), A = As.get(p); if (a && ACCESSORIES[a].back) ACCESSORIES[a].draw(x, p, A, { ...o, col: p.col }); }
    for (const p of ppl) { const A = As.get(p), oo = { ...o, col: p.col }; x.globalAlpha = p.lost ? 1 - p.lost / 0.25 : 1;
      if (!p.faceOnly) (AVATARS[p.look?.avatar] || AVATARS[style]).draw(x, p, A, oo); x.globalAlpha = 1;
      const a = accOf(p); if (a && !ACCESSORIES[a].back && !(game && p.rank)) ACCESSORIES[a].draw(x, p, A, oo); }
    this.drawCool(x, ppl.filter(p => !p.faceOnly), P, dt, k);
    if (o.hands) for (const h of this.tr.free) { x.save(); x.strokeStyle = '#fff'; x.lineWidth = 2 * k * o.th; x.lineCap = 'round'; handPath(x, h); x.stroke(); x.restore(); }
    if (game) this.battle.draw(x, ppl, As, W, H, k, t, P, cv);
    else if (has && this.det.state !== 'ready') this.banner(x, W, H, k, this.det.state === 'error' ? 'Detector sin arrancar: ' + this.errText() + ((this.det.tries || 0) < 4 ? ' · reintentando' : '') : 'Cargando detector de cuerpos · ' + Math.round((this.det.prog || 0) * 100) + ' %');
    else if (has && !ppl.length && (this.nobody || 0) > 2.5) this.banner(x, W, H, k, 'Buscando personas · que se vea el cuerpo');
    else if (!has && (this.noSrc = (this.noSrc || 0) + dt) > 1.5) this.banner(x, W, H, k, 'Sin imagen: elige una cámara o un vídeo');
    if (has) this.noSrc = 0;
    x.setTransform(1, 0, 0, 1, 0, 0);
    return cv;
  }
  // detecta los movimientos chulos con la velocidad de manos, pies y cadera (en cuerpos por segundo) en los últimos 0,12 s
  coolMoves(ppl, P, dt, k, t) {
    const amt = P.skCool ?? 0.8, sens = P.skCoolSens ?? 1, sty = Math.round(P.skCoolFx ?? 0); if (amt <= 0.01) { for (const p of ppl) p.cool = 0; return; }
    for (const p of ppl) {
      const c = p.c, v = p.vis, H = p.hist || (p.hist = []);
      p.cool = Math.max(0, (p.cool || 0) - dt * 0.85); if (p.lost) continue;
      const hip = [(c[46] + c[48]) / 2, (c[47] + c[49]) / 2], sho = [(c[22] + c[24]) / 2, (c[23] + c[25]) / 2], sz = Math.max(24 * k, Math.hypot(sho[0] - hip[0], sho[1] - hip[1]));
      H.push([t, c[30], c[31], c[32], c[33], c[54], c[55], c[56], c[57], hip[0], hip[1]]); while (H.length > 2 && t - H[1][0] > 0.12) H.shift();
      const o = H[0], span = t - o[0]; if (span < 0.06) continue;
      const hvx = (hip[0] - o[9]) / span, hvy = (hip[1] - o[10]) / span; let best = 0, bj = -1;
      [15, 16, 27, 28].forEach((j, i) => { if (v[j] < 0.5) return; const vx = (c[j * 2] - o[1 + i * 2]) / span - hvx, vy = (c[j * 2 + 1] - o[2 + i * 2]) / span - hvy, s = Math.hypot(vx, vy) / sz; if (s > best) { best = s; bj = j; } });
      const now = t, ready = now - (p.coolAt || -9) > 0.45, thr = 4.3 / sens;
      let ev = null;
      if (best > thr && ready) ev = { kind: bj >= 27 ? 'patada' : 'golpe', x: c[bj * 2], y: c[bj * 2 + 1], s: Math.min(1, 0.6 + (best - thr) / thr * 0.6), j: bj };
      else if (-hvy / sz > 2.3 / sens && ready && v[23] > 0.5 && v[24] > 0.5) ev = { kind: 'salto', x: (c[54] + c[56]) / 2, y: Math.max(c[55], c[57]), s: 0.9 };
      // brazos arriba (las dos muñecas por encima de la cabeza) y la estrella (brazos y piernas bien abiertos): al entrar en la pose
      const up = v[15] > 0.5 && v[16] > 0.5 && v[0] > 0.4 && c[31] < c[1] - sz * 0.15 && c[33] < c[1] - sz * 0.15;
      const star = v[15] > 0.5 && v[16] > 0.5 && v[27] > 0.4 && v[28] > 0.4 && Math.abs(c[30] - c[32]) > sz * 2.3 && Math.abs(c[54] - c[56]) > sz * 1.15;
      p.upT = up ? (p.upT || 0) + dt : 0; p.starT = star ? (p.starT || 0) + dt : 0;
      if (!ev && p.upT > 0.3 && !p.upDone) { p.upDone = true; ev = { kind: 'arriba', x: (c[30] + c[32]) / 2, y: Math.min(c[31], c[33]) - sz * 0.2, s: 1 }; } if (!up) p.upDone = false;
      if (!ev && p.starT > 0.25 && !p.starDone) { p.starDone = true; ev = { kind: 'estrella', x: sho[0], y: (sho[1] + hip[1]) / 2, s: 1 }; } if (!star) p.starDone = false;
      if (!ev) continue;
      p.coolAt = now; p.coolKind = sty < 4 ? sty : (Math.random() * 4) | 0; p.coolJ = ev.j ?? -1; p.cool = Math.max(p.cool, ev.s);
      p.coolCol = p.coolKind === 1 ? '#3fd8ff' : p.coolKind === 0 ? '#ff7a1a' : p.col;
      if (this.events.length < 12) this.events.push({ ...ev, fx: COOL_PFX[p.coolKind][ev.kind], col: p.coolCol, W: this.cv.width, H: this.cv.height });
    }
  }
  // partículas sobre el esqueleto de quien hizo el movimiento: llamas, gotas, chispas eléctricas o destellos de su color
  drawCool(x, ppl, P, dt, k) {
    const amt = P.skCool ?? 0.8, ps = this.parts, R = Math.random;
    if (amt > 0.01) for (const p of ppl) { const cl = p.cool || 0; if (cl < 0.04 || p.lost) continue; const c = p.c, kd = p.coolKind || 0;
      const n = Math.min(14, Math.round(cl * amt * (kd === 2 ? 3 : 9) * dt * 60));
      for (let i = 0; i < n && ps.length < 900; i++) {
        // un punto al azar sobre un hueso (más en el brazo o la pierna que hizo el movimiento)
        let b = POSE_BONES[(R() * POSE_BONES.length) | 0]; if (p.coolJ >= 0 && R() < 0.55) b = p.coolJ === 15 ? [13, 15] : p.coolJ === 16 ? [14, 16] : p.coolJ === 27 ? [25, 27] : [26, 28];
        if (p.vis[b[0]] < 0.4 || p.vis[b[1]] < 0.4) continue; const u = R(), X = c[b[0] * 2] + (c[b[1] * 2] - c[b[0] * 2]) * u, Y = c[b[0] * 2 + 1] + (c[b[1] * 2 + 1] - c[b[0] * 2 + 1]) * u;
        if (kd === 0) ps.push({ kd, x: X + (R() - 0.5) * 8 * k, y: Y, vx: (R() - 0.5) * 50 * k, vy: -(70 + 150 * R()) * k, a: 0, L: 0.45 + 0.45 * R(), s: (7 + 11 * R()) * k * (0.6 + 0.5 * cl) });
        else if (kd === 1) ps.push({ kd, x: X, y: Y, vx: (R() - 0.5) * 110 * k, vy: -(20 + 110 * R()) * k, a: 0, L: 0.7 + 0.6 * R(), s: (3 + 5 * R()) * k, col: p.coolCol, px: X, py: Y });
        else if (kd === 2) ps.push({ kd, x: X, y: Y, a: 0, L: 0.09 + 0.12 * R(), s: (25 + 45 * R()) * k, ang: R() * Math.PI * 2, col: p.col, seed: R() * 1e3 });
        else ps.push({ kd, x: X, y: Y, vx: (R() - 0.5) * 30 * k, vy: -(15 + 45 * R()) * k, a: 0, L: 0.7 + 0.7 * R(), s: (2 + 4 * R()) * k, col: p.col });
      } }
    if (!ps.length) return;
    x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    for (let i = ps.length - 1; i >= 0; i--) { const q = ps[i]; q.a += dt; const f = q.a / q.L; if (f >= 1) { ps[i] = ps[ps.length - 1]; ps.pop(); continue; }
      if (q.kd === 0) { q.vx *= 0.96; q.x += q.vx * dt + Math.sin(q.a * 9 + q.s) * 12 * k * dt; q.y += q.vy * dt; const r = q.s * (1 - f * 0.6);
        x.globalAlpha = 0.9 * (1 - f); x.drawImage(FIRE_SPR()[Math.min(7, (f * 8) | 0)], q.x - r, q.y - r, r * 2, r * 2); x.globalAlpha = 1; }
      else if (q.kd === 1) { q.px = q.x; q.py = q.y; q.vy += 520 * k * dt; q.x += q.vx * dt; q.y += q.vy * dt; const al = 1 - f * f;
        x.strokeStyle = rgba(q.col, 0.55 * al); x.lineWidth = q.s * 1.6; x.beginPath(); x.moveTo(q.px - q.vx * 0.03, q.py - q.vy * 0.03); x.lineTo(q.x, q.y); x.stroke();
        x.fillStyle = `rgba(235,250,255,${(0.75 * al).toFixed(3)})`; x.beginPath(); x.arc(q.x - q.s * 0.3, q.y - q.s * 0.3, q.s * 0.45, 0, 7); x.fill(); }
      else if (q.kd === 2) { const al = 1 - f; let px = q.x, py = q.y; x.strokeStyle = rgba(q.col, 0.9 * al); x.lineWidth = 2.2 * k; x.beginPath(); x.moveTo(px, py);
        for (let s = 1; s <= 5; s++) { const d = q.s * s / 5, j = (Math.sin(q.seed + s * 12.9) * 0.5) * q.s * 0.35; px = q.x + Math.cos(q.ang) * d - Math.sin(q.ang) * j; py = q.y + Math.sin(q.ang) * d + Math.cos(q.ang) * j; x.lineTo(px, py); }
        x.stroke(); x.strokeStyle = `rgba(255,255,255,${(0.85 * al).toFixed(3)})`; x.lineWidth = 0.9 * k; x.stroke(); }
      else { q.x += q.vx * dt; q.y += q.vy * dt; const al = Math.sin(f * Math.PI), r = q.s * (1 + Math.sin(q.a * 20) * 0.3); x.fillStyle = rgba(q.col, 0.9 * al);
        x.beginPath(); x.moveTo(q.x, q.y - r * 2.2); x.lineTo(q.x + r * 0.5, q.y); x.lineTo(q.x, q.y + r * 2.2); x.lineTo(q.x - r * 0.5, q.y); x.closePath(); x.moveTo(q.x - r * 2.2, q.y); x.lineTo(q.x, q.y - r * 0.5); x.lineTo(q.x + r * 2.2, q.y); x.lineTo(q.x, q.y + r * 0.5); x.closePath(); x.fill(); }
    }
    x.restore();
  }
  motion(src, mir) {
    const vt = typeof src.currentTime === 'number' ? src.currentTime : -1; if (vt >= 0 && vt === this.mvt) return; this.mvt = vt;
    const w = 80, h = 45; if (!this.mc) { this.mc = document.createElement('canvas'); this.mc.width = w; this.mc.height = h; this.mx = this.mc.getContext('2d', { willReadFrequently: true }); }
    this.mx.drawImage(src, 0, 0, w, h); const d = this.mx.getImageData(0, 0, w, h).data, cur = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) cur[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 151 + d[i * 4 + 2] * 28) >> 8;
    let L = 0, R = 0; if (this.mprev) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, v = Math.abs(cur[i] - this.mprev[i]); if (v < 8) continue; if (x < w / 2) L += v; else R += v; }
    this.mprev = cur; const n = w * h / 2; L /= n; R /= n; this.battle.motion = mir ? { L: R, R: L } : { L, R };
  }
  // siluetas de hasta 4 personas con aura, en los 4 canales de una textura pequeña (192 px de ancho)
  packMasks(masks) {
    const want = this.tr.people.filter(p => p.auraWant && p.mi >= 0 && masks[p.mi]).sort((a, b) => b.auraWant[1] - a.auraWant[1]).slice(0, 4);
    for (const p of this.tr.people) p.auraCh = -1;
    if (!want.length) { if (this.aura) this.aura.has = false; return; }
    const m0 = masks[want[0].mi], mw = 192, mh = m0.d ? m0.h : Math.max(2, Math.round(192 * m0.height / m0.width));
    if (!this.mdata || this.mdata.length !== mw * mh * 4) this.mdata = new Uint8Array(mw * mh * 4); else this.mdata.fill(0);
    want.forEach((p, ch) => { if (m0.d) { p.auraCh = ch; const d = masks[p.mi].d; for (let i = 0; i < d.length; i++) this.mdata[i * 4 + ch] = d[i]; return; } const m = masks[p.mi], f = m.getAsFloat32Array(), W0 = m.width, H0 = m.height; p.auraCh = ch;
      for (let y = 0; y < mh; y++) { const sy = Math.min(H0 - 1, Math.floor((y + 0.5) * H0 / mh)) * W0; for (let x = 0; x < mw; x++) { const v = f[sy + Math.min(W0 - 1, Math.floor((x + 0.5) * W0 / mw))]; this.mdata[(y * mw + x) * 4 + ch] = v > 0 ? Math.min(255, v * 255) : 0; } } });
    this.mw = mw; this.mh = mh; this.mver++; if (!this.aura) this.aura = {}; this.aura.has = true;
  }
  auraFrame(ppl, P, game, mode, dt, xf) {
    const cols = new Float32Array(12), ints = new Float32Array(4), kinds = new Float32Array(4); let any = false;
    for (const p of this.tr.people) {
      let a = mode === 0 ? null : game ? this.battle.auraOf(p, P) : mode >= 2 ? [p.col, 0.6, 0] : null;
      if (mode > 0 && (p.cool || 0) > 0.04) { const c = [p.coolCol || p.col, Math.min(1.5, p.cool * (P.skCool ?? 0.8) * 1.5), COOL_AURA[p.coolKind || 0]]; if (!a || c[1] >= a[1] * 0.8) a = c; }
      p.auraWant = a; p.auraF = Math.max(0, Math.min(1, (p.auraF || 0) + (a ? dt * 3 : -dt * 2.5)));
      if (a) p.auraLast = a; const L = a || p.auraLast;
      if (p.auraCh >= 0 && L && p.auraF > 0) { const n = parseInt(L[0].slice(1), 16), c = p.auraCh; cols[c * 3] = (n >> 16 & 255) / 255; cols[c * 3 + 1] = (n >> 8 & 255) / 255; cols[c * 3 + 2] = (n & 255) / 255;
        ints[c] = L[1] * p.auraF * (p.lost ? Math.max(0, 1 - p.lost * 4) : 1); kinds[c] = L[2] || 0; any = true; } }
    if (!this.aura) this.aura = {};
    Object.assign(this.aura, { on: any && !!this.aura.has && !!xf && !(game && this.battle.overlay), w: this.mw, h: this.mh, data: this.mdata, ver: this.mver, cols, ints, kinds, xf, k: Math.min(this.cv.width, this.cv.height) / 720 });
  }
  exportFame() { return this.battle.fame.exportPNG(); }
  clearFame() { return this.battle.fame.clear(); }
  trails(x, ppl, t, len, k) {
    x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'; x.lineJoin = 'round';
    for (const p of ppl) for (const j of [15, 16, 27, 28]) { const tr = p.trail[j]; if (p.vis[j] > 0.4) tr.push(p.c[j * 2], p.c[j * 2 + 1], t); while (tr.length && t - tr[2] > len) tr.splice(0, 3);
      if (tr.length < 6) continue; for (let i = 3; i < tr.length; i += 3) { const a = 1 - (t - tr[i + 2]) / len; x.strokeStyle = rgba(p.col, a * 0.8); x.lineWidth = (2 + 10 * a) * k; x.beginPath(); x.moveTo(tr[i - 3], tr[i - 2]); x.lineTo(tr[i], tr[i + 1]); x.stroke(); } }
    x.restore();
  }
  tonePat(k) { const n = Math.max(4, Math.round(7 * k)); if (this.tone && this.toneN === n) return this.tone; const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, n, n);
    g.fillStyle = '#bbb'; g.beginPath(); g.arc(n / 2, n / 2, n * 0.28, 0, Math.PI * 2); g.fill(); this.tone = this.x.createPattern(c, 'repeat'); this.toneN = n; return this.tone; }
  banner(x, W, H, k, txt) { x.save(); x.font = `${Math.round(14 * k)}px "Press Start 2P", monospace`; x.textAlign = 'center'; x.fillStyle = 'rgba(0,0,0,0.6)'; const w = x.measureText(txt).width + 30 * k; x.fillRect(W / 2 - w / 2, H - 60 * k, w, 34 * k); x.fillStyle = '#fff'; x.fillText(txt, W / 2, H - 37 * k); x.restore(); }
  startRound() { this.battle.start(); }
  resetGame() { this.battle.reset(); }
  dispose() { if (this.det.hilo) { this.det.cierra(); return; } try { this.det.pose && this.det.pose.close(); this.det.hands && this.det.hands.close(); } catch (e) {} }
}
