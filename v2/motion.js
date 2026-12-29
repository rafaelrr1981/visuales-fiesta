// MOTION DETECT · el cuerpo, las manos y los dedos como mandos. Un solo motor para toda la app: lo usan los presets de la familia Motion Detect
// y, con la pestaña encendida, cualquier otro preset (rutas señal → mando y gestos → acción).
//   Manos  · MediaPipe Hand Landmarker: 21 puntos por mano. Si la persona está lejos, se amplía la zona de sus muñecas y se busca ahí.
//   Cuerpo · tres motores a elegir (MOTORES): MediaPipe Pose, RTMO (familia RTMPose) y MoveNet MultiPose; los dos últimos en motion-worker.js.
// Las señales salen suavizadas (One Euro), de 0 a 1, y con su «presencia»: si se pierde una mano, su efecto se apaga solo, sin saltos.
import { Detector, Euro } from './skel.js';
import { DetectorHilo } from './mp-hilo.js';
import { Quien, TONOS } from './quien.js';
import { ocioso } from './memoria.js';

export const MOTORES = [
  { id: 'mp', l: 'MediaPipe', d: 'Google · 33 puntos, silueta y manos. El más completo para el móvil y para 1-4 personas.' },
  { id: 'rtmo', l: 'RTMO', d: 'OpenMMLab (RTMPose) · hasta 12 personas a la vez y el que mejor aguanta gente que se cruza. Pide un ordenador con WebGPU; descarga unos 70 MB la primera vez.' },
  { id: 'movenet', l: 'MoveNet', d: 'Google · hasta 6 personas, ligero y rápido con movimientos bruscos de baile. Descarga unos 11 MB la primera vez.' },
];
// señales que pueden mover un mando. g: grupo; c: de qué depende su presencia (mano A, mano B, dos manos, cuerpo)
export const SENALES = [
  { k: 'mx', l: 'Mano ↔', g: 'Mano', c: 'A' }, { k: 'my', l: 'Mano ↕', g: 'Mano', c: 'A' }, { k: 'mab', l: 'Abrir la mano', g: 'Mano', c: 'A' }, { k: 'mpi', l: 'Pinza (pulgar-índice)', g: 'Mano', c: 'A' },
  { k: 'mgi', l: 'Girar la muñeca', g: 'Mano', c: 'A' }, { k: 'mce', l: 'Acercar la mano', g: 'Mano', c: 'A' }, { k: 'mve', l: 'Rapidez de la mano', g: 'Mano', c: 'A' }, { k: 'mde', l: 'Dedos levantados', g: 'Mano', c: 'A' },
  { k: 'nx', l: 'Otra mano ↔', g: 'Otra mano', c: 'B' }, { k: 'ny', l: 'Otra mano ↕', g: 'Otra mano', c: 'B' }, { k: 'nab', l: 'Abrir la otra mano', g: 'Otra mano', c: 'B' },
  { k: 'sep', l: 'Separar las manos', g: 'Dos manos', c: 'D' }, { k: 'ang', l: 'Volante (inclinar las dos)', g: 'Dos manos', c: 'D' },
  { k: 'cx', l: 'Moverte ↔', g: 'Cuerpo', c: 'C' }, { k: 'cta', l: 'Acercarte', g: 'Cuerpo', c: 'C' }, { k: 'cbr', l: 'Abrir los brazos', g: 'Cuerpo', c: 'C' }, { k: 'cal', l: 'Levantar los brazos', g: 'Cuerpo', c: 'C' },
  { k: 'cin', l: 'Inclinar el cuerpo', g: 'Cuerpo', c: 'C' }, { k: 'cag', l: 'Agacharte', g: 'Cuerpo', c: 'C' }, { k: 'mov', l: 'Cantidad de movimiento', g: 'Cuerpo', c: 'M' }, { k: 'cnp', l: 'Número de personas', g: 'Cuerpo', c: 'M' },
];
export const GESTOS = [
  { k: 'puno', l: 'Cerrar el puño' }, { k: 'palma', l: 'Abrir la mano de golpe' }, { k: 'victoria', l: 'V con dos dedos' }, { k: 'cuernos', l: 'Cuernos' }, { k: 'pulgar', l: 'Pulgar arriba' }, { k: 'indice', l: 'Índice arriba' },
  { k: 'brazos', l: 'Los dos brazos arriba' }, { k: 'palmada', l: 'Palmada' }, { k: 'salto', l: 'Salto' },
];
export const ACCIONES = [
  { k: '', l: 'Nada' }, { k: 'golpe', l: 'Golpe (como un bombo)' }, { k: 'tono', l: 'Cambiar de color' }, { k: 'sig', l: 'Preset siguiente' }, { k: 'ant', l: 'Preset anterior' }, { k: 'dope', l: 'Dope! sí / no' }, { k: 'negro', l: 'Apagar / encender' },
];
export const GESTOS_DEF = { cuernos: 'golpe', brazos: 'golpe', victoria: 'tono', pulgar: 'sig' };
const PAUSA = { golpe: 0.35, tono: 0.8, sig: 1.6, ant: 1.6, dope: 1.6, negro: 1.2 }, MANTIENE = { sig: 0.7, ant: 0.7, dope: 0.7, negro: 0.7, tono: 0.3 };   // s que hay que mantener el gesto, para que no salte sin querer
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sua = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const COCO = [0, 2, 5, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];   // de los 33 puntos de MediaPipe a los 17 de COCO

// ---------- lectura de una mano: cuánto se estira cada dedo, si está abierta, qué gesto hace ----------
const v3 = (p, q) => [q.x - p.x, q.y - p.y, (q.z || 0) - (p.z || 0)], ln = v => Math.hypot(v[0], v[1], v[2]) || 1e-6, dt3 = (a, b) => (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (ln(a) * ln(b));
export function leeMano(L, asp = 1) { // asp: ancho/alto de la imagen, para medir en unidades iguales
  const P = L.map(p => ({ x: p.x * asp, y: p.y, z: (p.z || 0) * asp })), palma = (ln(v3(P[0], P[5])) + ln(v3(P[0], P[17])) + ln(v3(P[5], P[17])) * 1.4) / 3;
  const dedo = (a, b, c, d) => { const rec = (dt3(v3(P[a], P[b]), v3(P[b], P[c])) + dt3(v3(P[b], P[c]), v3(P[c], P[d]))) / 2, lejos = ln(v3(P[0], P[d])) / ln(v3(P[0], P[b])); return lim(sua(0.25, 0.85, rec) * 0.5 + sua(0.95, 1.45, lejos) * 0.5); };
  const e = [0, dedo(5, 6, 7, 8), dedo(9, 10, 11, 12), dedo(13, 14, 15, 16), dedo(17, 18, 19, 20)];
  e[0] = lim(sua(0.55, 1.05, ln(v3(P[4], P[5])) / palma) * 0.6 + sua(0.4, 0.9, dt3(v3(P[2], P[3]), v3(P[3], P[4]))) * 0.4);
  const ab = (e[1] + e[2] + e[3] + e[4]) / 4, pin = ln(v3(P[4], P[8])) / palma, gi = Math.atan2(P[17].y - P[5].y, P[17].x - P[5].x), cx = (P[0].x + P[5].x + P[17].x) / 3 / asp, cy = (P[0].y + P[5].y + P[17].y) / 3;
  let g = ''; const [t, i, m, a, q] = e;
  if (ab < 0.3) g = 'puno'; if (ab > 0.8) g = 'palma'; if (i > 0.7 && m > 0.7 && a < 0.4 && q < 0.45) g = 'victoria'; if (i > 0.7 && q > 0.65 && m < 0.4 && a < 0.4) g = 'cuernos'; if (i > 0.7 && m < 0.4 && a < 0.4 && q < 0.4) g = 'indice';
  if (ab < 0.32 && t >= 0.75 && P[4].y < Math.min(P[6].y, P[10].y, P[0].y) - palma * 0.15) g = 'pulgar';
  return { x: cx, y: cy, ab, e, pin, gi, palma, g, dedos: e.filter(v => v > 0.6).length }; }

export class Motion {
  constructor() { ocioso('detector alternativo', { hay: () => !!this.wk, uso: () => this.lt, suelta: () => { this.wk.terminate(); this.wk = null; } }); this.det = typeof Worker === 'function' && typeof createImageBitmap === 'function' ? new DetectorHilo() : new Detector(); this.quien = new Quien(); this.motor = 'mp'; this.wk = null; this.cuerpos = []; this.manos = []; this.mask = null; this.maskN = 0; this.S = {}; this.pres = { A: 0, B: 0, D: 0, C: 0, M: 0 }; for (const s of SENALES) this.S[s.k] = 0;
    this.eu = { A: null, B: null, C: null }; this.H = { A: null, B: null }; this.ev = []; this.gh = {}; this.gt = {}; this.fr = 0; this.tb = 0; this.th = 0; this.ms = { body: 0, hand: 0 }; this.fps = 0; this.mov = 0; this.cv = document.createElement('canvas'); this.tile = document.createElement('canvas'); this.lt = 0; this.hist = []; }
  // ---------- motores ----------
  usa(id) { if (id === this.motor) return; this.motor = id; this.cuerpos = []; if (this.wk) { this.wk.terminate(); this.wk = null; } }
  arranca() { if (this.wk || this.motor === 'mp') return; const w = this.wk = new Worker('motion-worker.js'); w.st = 'loading'; w.prog = 0; w.busy = false;
    w.onmessage = e => { const m = e.data; if (m.t === 'prog') w.prog = m.v; else if (m.t === 'ready') { w.st = 'ready'; w.be = m.be; } else if (m.t === 'error') { w.st = 'error'; w.err = m.e; } else if (m.t === 'fail') { w.fallos = (w.fallos || 0) + 1; w.err = m.e; if (w.fallos > 5) w.st = 'error'; }
      else if (m.t === 'res') { w.busy = false; if (this.wk !== w) return; this.ms.body = m.ms; this.ponCuerpos(m.P.map(p => p.k)); } };
    w.onerror = e => { w.st = 'error'; w.err = e.message || 'no arranca'; }; w.postMessage({ t: 'init', motor: this.motor, pc: !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) }); }
  estado() { const d = this.det, w = this.wk, n = this.cuerpos.length, nh = this.manos.length, vis = (n ? n + (n === 1 ? ' persona' : ' personas') : 'nadie a la vista') + (nh ? ' · ' + nh + (nh === 1 ? ' mano' : ' manos') : '');
    if (!this.has) return 'Sin cámara: enciéndela para que te vea.';
    if (d.state === 'error') return 'No arranca el detector (reintentando): ' + (d.err && d.err.message || d.err || ''); if (d.state !== 'ready') return 'Cargando el detector… ' + Math.round((d.prog || 0) * 100) + ' %';
    if (this.motor !== 'mp') { const l = MOTORES.find(m => m.id === this.motor).l; if (!w || w.st === 'loading') return 'Cargando ' + l + '… ' + Math.round((w ? w.prog : 0) * 100) + ' % · mientras, sigue MediaPipe'; if (w.st === 'error') return l + ' no arranca aquí (' + w.err + '): sigue MediaPipe'; return vis + ' · ' + l + ' en ' + w.be + ', ' + Math.round(this.ms.body) + ' ms'; }
    return vis + ' · ' + (d.dlg === 'CPU' ? 'procesador' : 'tarjeta gráfica') + ', ' + Math.round(this.ms.body + this.ms.hand) + ' ms'; }
  // ---------- un fotograma ----------
  // o: { manos, cuerpo, silueta, maxP, mirror, motor, suave }
  paso(src, o, t) { const now = performance.now(), dt = Math.min(0.1, Math.max(0.001, (now - (this.lt || now)) / 1000)); this.lt = now; this.o = o; this.dt = dt;
    const vw = src ? src.videoWidth || src.naturalWidth || src.width || 0 : 0, vh = src ? src.videoHeight || src.naturalHeight || src.height || 0 : 0; this.has = vw > 0 && vh > 0 && !(src.readyState < 2);
    if (this.has) { this.vw = vw; this.vh = vh; this.usa(o.motor || 'mp'); this.arranca(); this.mira(src, o, now); }
    // a los 0,5 s sin ver algo, se da por perdido (más si el detector va lento: entre dos miradas no puede desaparecer nadie)
    const v = this.ms.body + this.ms.hand; this.olvido = Math.max(500, v * 3); if (now - this.tb > this.olvido && this.cuerpos.length) { this.cuerpos = []; } if (now - this.th > Math.max(400, v * 3) && this.manos.length) this.manos = [];
    this.senales(dt, o, now); return this; }
  mira(src, o, now) { const D = this.det, np = Math.max(1, Math.round(o.maxP || 2)), sil = !!o.silueta;
    if (D.hilo) { D.vigila(now); if (D.state === 'mal') { console.warn('Motion Detect: el detector aparte no va; uso el de siempre', D.err); this.det = new Detector(); return; } }
    if (D.state === 'off') { D.init(np, sil, D.force || null); return; } if (D.state === 'error') { if ((D.tries || 0) < 5 && now - D.errAt > 4000) D.init(np, sil); return; } if (D.state !== 'ready') return;
    D.setMax(np); D.setMasks(sil); if (!D.puede()) return;   // aún está con el anterior (o descansando): el dibujo sigue
    const vid = typeof src.currentTime === 'number', vt = vid ? src.currentTime : now; if (vid && vt === this.vt && now - this.tm < 300) return; if (!vid && now - (this.tm || 0) < 60) return; this.vt = vt; if (this.tm) this.fps += (1000 / Math.max(1, now - this.tm) - this.fps) * 0.1; this.tm = now; this.fr++;
    const wk = this.wk && this.wk.st === 'ready' ? this.wk : null;
    if (wk && !wk.busy) { wk.busy = true; const k = Math.min(1, 640 / Math.max(this.vw, this.vh)); createImageBitmap(src, { resizeWidth: Math.round(this.vw * k), resizeHeight: Math.round(this.vh * k), resizeQuality: 'low' }).then(b => wk.postMessage({ t: 'frame', bmp: b }, [b])).catch(() => { wk.busy = false; }); }
    // MediaPipe hace el cuerpo si es el motor elegido (o mientras el otro carga) y siempre que haga falta la silueta; cuerpo y manos se turnan
    const cuerpo = o.cuerpo !== false && (!wk || sil), manos = o.manos !== false && D.hands, toca = cuerpo && (!manos || (sil ? this.fr % 3 !== 2 : this.fr % 2 === 0));
    if (toca) { const k = Math.min(1, 480 / Math.max(this.vw, this.vh)), c = this.cv, w = Math.max(4, Math.round(this.vw * k / 4) * 4), h = Math.max(4, Math.round(this.vh * k / 4) * 4); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } c.getContext('2d').drawImage(src, 0, 0, w, h);   // múltiplos de 4: con un ancho impar, la silueta revienta MediaPipe en el procesador («1 == ChannelSize()»)
      D.cuerpo(c, r => { if (!wk) this.ponCuerpos(r.P.map(L => { const a = new Float32Array(51); COCO.forEach((j, i) => { a[i * 3] = L[j].x; a[i * 3 + 1] = L[j].y; a[i * 3 + 2] = L[j].visibility ?? 1; }); return a; }), r.ap);
        if (r.segs) { this.junta(r.segs); for (const m of r.segs) try { m.close(); } catch {} } else if (r.mask) { this.mask = r.mask.d; this.mw = r.mask.w; this.mh = r.mask.h; this.maskN++; } else if (this.mask && sil) { this.mask.fill(0); this.maskN++; } if (!wk) this.ms.body = r.ms; }); }
    else if (manos) this.miraManos(src, o, now); }
  // la silueta de todos, junta, en 0..255
  junta(ms) { if (!ms.length) { if (this.mask) { this.mask.fill(0); this.maskN++; } return; } const W = ms[0].width, H = ms[0].height; if (!this.mask || this.mw !== W || this.mh !== H) { this.mask = new Uint8Array(W * H); this.mw = W; this.mh = H; }
    const M = this.mask; ms.forEach((m, j) => { const f = m.getAsFloat32Array(); if (!j) for (let i = 0; i < M.length; i++) M[i] = f[i] * 255; else for (let i = 0; i < M.length; i++) { const v = f[i] * 255; if (v > M[i]) M[i] = v; } }); this.maskN++; }
  // cada persona conserva su número y su color (quien.js), aunque se cruce con otra o se tape un momento
  ponCuerpos(K, ap) { const now = performance.now(), old = this.cuerpos; if (K.length) this.tb = now; else { if (now - this.tb > (this.olvido || 500)) this.cuerpos = []; return; }
    const cen = k => { let x = 0, y = 0, n = 0; for (const i of [5, 6, 11, 12]) if (k[i * 3 + 2] > 0.15) { x += k[i * 3]; y += k[i * 3 + 1]; n++; } return n ? [x / n, y / n] : [k[0], k[1]]; }, alto = k => Math.abs((k[34] + k[37]) / 2 - (k[16] + k[19]) / 2) || 0.2, R = this.quien.asigna(K.map((k, i) => ({ c: cen(k), alto: alto(k), ap: ap?.[i] || null })), now);
    const out = K.map((k, i) => { const f = R[i], b = old.find(o => o.id === f.id) || null, dt = b ? Math.max(0.01, (now - b.at) / 1000) : 0.03, o = { id: f.id, col: f.col, eu: b ? b.eu : new Euro(51, 1.6, 0.9), at: now, c: f.c, k: null, ant: b ? b.k : null, dt };
      o.k = Float32Array.from(o.eu.f(k, dt, this.o ? this.o.suave ?? 0.45 : 0.45)); for (let i = 2; i < 51; i += 3) o.k[i] = k[i]; o.alto = alto(k); return o; }); this.cuN = (this.cuN || 0) + 1;
    this.cuerpos = out;
    // cuánto se mueve la gente: la velocidad de sus puntos, medida en alturas de torso
    let m = 0, n = 0; for (const o of out) if (o.ant) for (const i of [0, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]) if (o.k[i * 3 + 2] > 0.3) { m += Math.hypot(o.k[i * 3] - o.ant[i * 3], o.k[i * 3 + 1] - o.ant[i * 3 + 1]) / o.dt / Math.max(0.12, o.alto); n++; } this.mvR = n ? m / n : 0; }
  // manos: con alguien a la vista, se recorta y amplía la zona de cada muñeca (hasta 4 trozos en una sola imagen); si no, la imagen entera
  miraManos(src, o, now) { const D = this.det, T = 320, zonas = [], asp = this.vw / this.vh;
    for (const b of this.cuerpos.slice(0, 2)) for (const [w, e, lado] of [[9, 7, 'I'], [10, 8, 'D']]) { const k = b.k; if (k[w * 3 + 2] < 0.35) continue; const wx = k[w * 3], wy = k[w * 3 + 1], ex = k[e * 3], ey = k[e * 3 + 1], ant = Math.hypot((wx - ex) * asp, wy - ey), r = Math.max(0.09, Math.max(ant, b.alto * 0.5) * 0.95), x = wx + (wx - ex) * 0.35, y = wy + (wy - ey) * 0.35; if (x < -0.05 || x > 1.05 || y < -0.05 || y > 1.05) continue; zonas.push({ x, y, r, lado, id: b.id }); }
    const lejos = zonas.length && zonas.some(z => z.r < 0.3) && this.fr % 6 !== 5;
    if (lejos) { const n = zonas.length, cols = n > 1 ? 2 : 1, rows = Math.ceil(n / cols), c = this.tile, W = T * cols, H = T * rows; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
      zonas.forEach((z, i) => { const s = z.r * 2 * this.vh, X = (i % cols) * T, Y = Math.floor(i / cols) * T; x.drawImage(src, z.x * this.vw - s / 2, z.y * this.vh - s / 2, s, s, X, Y, T, T); });
      D.verManos(c, (r, ms) => { const L = []; this.ms.hand = ms; (r.landmarks || []).forEach((l, i) => { const ux = l[9].x * cols, uy = l[9].y * rows, ci = Math.min(cols - 1, Math.floor(ux)), ri = Math.min(rows - 1, Math.floor(uy)), z = zonas[ri * cols + ci]; if (!z) return; const rx = z.r / asp;
        L.push({ l: l.map(p => ({ x: z.x - rx + (p.x * cols - ci) * 2 * rx, y: z.y - z.r + (p.y * rows - ri) * 2 * z.r, z: p.z * cols * 2 * rx })), lado: z.lado, k: z.id + z.lado, dw: Math.hypot((l[0].x * cols - ci) - 0.5, (l[0].y * rows - ri) - 0.5) }); }); this.ponManos(L, o, asp); }); }
    else { let c = src; if (D.hilo) { const k = Math.min(1, 640 / Math.max(this.vw, this.vh)), w = Math.round(this.vw * k), h = Math.round(this.vh * k); c = this.cvm ||= document.createElement('canvas'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } c.getContext('2d').drawImage(src, 0, 0, w, h); }
      D.verManos(c, (r, ms) => { this.ms.hand = ms; this.ponManos((r.landmarks || []).map((l, i) => { const h = r.handedness && r.handedness[i] && r.handedness[i][0]; return { l, lado: h ? (h.categoryName === 'Left' ? 'D' : 'I') : 'D' }; }), o, asp); }); }   // MediaPipe nombra la mano como si la imagen fuera un espejo
  }
  ponManos(L, o, asp) { const now = performance.now();
    // la misma mano vista dos veces (dos zonas que se tocan) cuenta una
    const U = []; L.sort((a, b) => (a.dw || 0) - (b.dw || 0)); for (const h of L) { const pal = Math.hypot((h.l[0].x - h.l[9].x) * asp, h.l[0].y - h.l[9].y); if (!U.some(u => (h.k && u.k === h.k) || Math.hypot((u.l[9].x - h.l[9].x) * asp, u.l[9].y - h.l[9].y) < Math.max(0.03, pal * 0.8))) U.push(h); }
    if (U.length) { this.th = now; const old = this.manos; this.manos = U.map(h => { const m = leeMano(h.l, asp); let b = null, bd = 0.18; for (const q of old) { const d = Math.hypot(q.m.x - m.x, q.m.y - m.y) + (q.lado === h.lado ? 0 : 0.05); if (d < bd && !q.uso) { bd = d; b = q; } } if (b) b.uso = true; const dt = b ? Math.max(0.01, (now - b.at) / 1000) : 0.04, eu = b ? b.eu : new Euro(8, 1.8, 1.1);
        const f = eu.f([m.x, m.y, m.ab, m.pin, m.palma, m.gi, 0, 0], dt, o.suave ?? 0.45), s = { x: f[0], y: f[1], ab: f[2], pin: f[3], palma: f[4], gi: f[5], g: m.g, dedos: m.dedos, e: m.e };
        const vx = b ? (s.x - b.s.x) * asp / dt : 0, vy = b ? (s.y - b.s.y) / dt : 0; return { id: b ? b.id : (this.hid = (this.hid || 0) + 1), l: h.l, lado: h.lado, m, s, eu, at: now, v: [vx, vy], g: m.g, gn: b && b.g === m.g ? b.gn + 1 : 1, gs: b ? b.gs : '', ab0: b ? b.s.ab : m.ab, desde: b && b.g === m.g ? b.desde : now }; });
      for (const h of this.manos) { if (h.gn === 2 && h.g && h.g !== h.gs) { const era = h.gs; h.gs = h.g; this.ev.push({ g: h.g, h, era }); } else if (h.gn === 3 && !h.g) h.gs = ''; } } }
  // la mano que manda: la que más se usa (alta, abierta, en movimiento). Para quitarle el sitio, la otra tiene que ganarle medio segundo
  principal(now) { const N = this.manos; if (!N.length) return null; const v = h => (1 - h.s.y) + h.s.ab * 0.35 + Math.min(1, Math.hypot(...h.v)) * 0.5 + (h.lado === 'D' ? 0.08 : 0), act = N.find(h => h.id === this.pid), mejor = N.reduce((a, b) => v(b) > v(a) ? b : a);
    if (!act) { this.pid = mejor.id; return mejor; } if (mejor !== act && v(mejor) > v(act) + 0.25) { if (!this.pt) this.pt = now; if (now - this.pt > 500) { this.pid = mejor.id; this.pt = 0; return mejor; } } else this.pt = 0; return act; }
  // ---------- de lo visto a las señales ----------
  senales(dt, o, now) { const S = this.S, mir = o.mirror, X = x => mir ? 1 - x : x, A = this.principal(now), B = this.manos.find(h => h !== A) || null, C = this.cuerpos.length ? this.cuerpos.reduce((a, b) => b.alto > a.alto * 1.15 ? b : a) : null, pr = this.pres;
    const va = (k, on) => { pr[k] += ((on ? 1 : 0) - pr[k]) * Math.min(1, dt * (on ? 8 : 2.2)); }; va('A', !!A); va('B', !!B); va('D', !!(A && B)); va('C', !!C); va('M', !!C);
    const pon = (k, v, r = 14) => { S[k] += (lim(v) - S[k]) * Math.min(1, dt * r); };
    if (A) { const s = A.s; pon('mx', sua(0.08, 0.92, X(s.x))); pon('my', sua(0.1, 0.9, 1 - s.y)); pon('mab', s.ab); pon('mpi', (s.pin - 0.15) / 1.25); pon('mgi', 0.5 + Math.atan2(Math.sin(s.gi), Math.cos(s.gi)) / Math.PI * (mir ? -1 : 1) * 0.5); pon('mce', (s.palma - 0.05) / 0.25); pon('mve', Math.hypot(...A.v) / 2.2, 9); pon('mde', s.dedos / 5); } else pon('mve', 0, 5);
    if (B) { const s = B.s; pon('nx', sua(0.08, 0.92, X(s.x))); pon('ny', sua(0.1, 0.9, 1 - s.y)); pon('nab', s.ab); }
    if (A && B) { const asp = this.vw / this.vh, [p, q] = X(A.s.x) < X(B.s.x) ? [A, B] : [B, A]; pon('sep', (Math.hypot((A.s.x - B.s.x) * asp, A.s.y - B.s.y) - 0.12) / 0.75); pon('ang', 0.5 - Math.atan2(q.s.y - p.s.y, Math.abs(X(q.s.x) - X(p.s.x)) * asp) / Math.PI); }
    if (C) { const k = C.k, asp = this.vw / this.vh, p = i => [k[i * 3], k[i * 3 + 1], k[i * 3 + 2]], h = Math.max(0.06, C.alto), hom = [(p(5)[0] + p(6)[0]) / 2, (p(5)[1] + p(6)[1]) / 2], cad = [(p(11)[0] + p(12)[0]) / 2, (p(11)[1] + p(12)[1]) / 2], ve = i => p(i)[2] > 0.3;
      pon('cx', sua(0.05, 0.95, X(C.c[0])), 8); pon('cta', (h - 0.1) / 0.4, 6); const wi = ve(9) ? p(9) : p(7), wd = ve(10) ? p(10) : p(8); pon('cbr', (Math.abs(wi[0] - wd[0]) * asp / h - 0.6) / 2.4, 10); const alza = i => lim((hom[1] + h * 0.7 - i[1]) / (h * 1.7)); pon('cal', (alza(wi) + alza(wd)) / 2, 10);
      pon('cin', 0.5 + (X(hom[0]) - X(cad[0])) * asp / h * 0.9, 8); const y = hom[1]; this.ref = this.ref == null ? y : this.ref + (y - this.ref) * Math.min(1, dt * (y < this.ref ? 1.2 : 0.06)); pon('cag', (y - this.ref) / (h * 0.8), 8);
      // gestos de cuerpo: brazos arriba, palmada y salto
      const arr = ve(9) && ve(10) && ve(0) && p(9)[1] < p(0)[1] - h * 0.12 && p(10)[1] < p(0)[1] - h * 0.12; if (arr) { if (!this.arr) { this.arr = now; } if (now - this.arr > 140 && !this.arrE) { this.arrE = true; this.ev.push({ g: 'brazos' }); } } else { this.arr = 0; this.arrE = false; }
      if (ve(9) && ve(10)) { const d = Math.hypot((p(9)[0] - p(10)[0]) * asp, p(9)[1] - p(10)[1]) / h; if (d > 0.75) this.sepT = now; if (d < 0.32 && this.sepT && now - this.sepT < 420) { this.ev.push({ g: 'palmada' }); this.sepT = 0; } }
      if (ve(11) && ve(12)) { this.hist.push([now, cad[1], h]); while (this.hist.length && now - this.hist[0][0] > 330) this.hist.shift(); const d = (Math.max(...this.hist.map(q => q[1])) - cad[1]) / h; if (d > 0.28 && now - (this.saltoT || 0) > 700 && Math.abs(this.hist[0][2] / h - 1) < 0.2) { this.saltoT = now; this.ev.push({ g: 'salto' }); } } }
    this.mov += ((C ? lim((this.mvR || 0) / 3.2) : 0) - this.mov) * Math.min(1, dt * (this.mvR / 3.2 > this.mov ? 12 : 2.4)); S.mov = this.mov; pon('cnp', this.cuerpos.length / 5, 3); }
  // gestos nuevos desde la última vez que se preguntó (para los presets) — los consume quien los pide
  eventos() { const e = this.ev; this.ev = []; return e; }
  // gesto sostenido por alguna mano, y cuánto lleva (s)
  sostiene(g) { const now = performance.now(); let m = 0; for (const h of this.manos) if (h.gs === g && h.g === g) m = Math.max(m, (now - h.desde) / 1000); if (g === 'brazos' && this.arrE) m = (now - this.arr) / 1000; return m; }
}

// ---------- rutas: cada una lleva un mando a donde dice su señal ----------
// { s: señal, k: mando, a: −1..1 }. Con a = 1, la señal recorre todo el mando; con menos, se queda más cerca de su valor; en negativo, al revés.
export function aplicaRutas(P, rutas, M, info) { for (const r of rutas || []) { const q = info(r.k), c = SENALES.find(s => s.k === r.s); if (!q || !c || !r.a) continue; const w = M.pres[c.c] * Math.abs(r.a); if (w < 0.004) continue; const v = r.a > 0 ? M.S[r.s] : 1 - M.S[r.s], b = typeof P[r.k] === 'number' ? P[r.k] : q.d ?? q.min;
  let to = q.min + v * (q.max - q.min); if (q.wrap || /hue$/i.test(r.k)) to = b + (v - 0.5) * (q.max - q.min); let y = b + (to - b) * w; if (q.wrap || /hue$/i.test(r.k)) { const sp = q.max - q.min; y = ((y - q.min) % sp + sp) % sp + q.min; } if (q.step >= 1) y = Math.round(y); P[r.k] = Math.min(q.max, Math.max(q.min, y)); } }

// ---------- gestos → acciones, con mantener y descanso para que no se disparen solos ----------
export class Acciones { constructor() { this.t = {}; this.hecho = {}; }
  paso(M, mapa, evs, hacer) { const now = performance.now() / 1000; for (const g of GESTOS) { const a = mapa[g.k]; if (!a) continue; const man = MANTIENE[a] || 0, libre = now - (this.t[a] || -9) > (PAUSA[a] || 0.5);
    if (['palmada', 'salto'].includes(g.k) || !man) { if (libre && evs.some(e => e.g === g.k)) { this.t[a] = now; hacer(a, g.k); } continue; }
    const s = M.sostiene(g.k); if (s < 0.05) this.hecho[g.k] = false; else if (s >= man && !this.hecho[g.k] && libre) { this.hecho[g.k] = true; this.t[a] = now; hacer(a, g.k); } } } }

// ---------- vista previa: la cámara con lo que ve el detector ----------
const HUESOS = [[5, 6], [5, 7], [7, 9], [6, 8], [8, 10], [5, 11], [6, 12], [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [0, 5], [0, 6]], DEDOS = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]];
export function pintaVista(cv, src, M, mir) { const W = cv.width, H = cv.height, x = cv.getContext('2d'), a = M.vw && M.vh ? M.vw / M.vh : 16 / 9; x.fillStyle = '#04070c'; x.fillRect(0, 0, W, H); const s = Math.min(W / a, H), dw = s * a, dh = s, ox = (W - dw) / 2, oy = (H - dh) / 2; x.save(); if (mir) { x.translate(W, 0); x.scale(-1, 1); }
  if (src && M.has) { x.globalAlpha = 0.55; try { x.drawImage(src, ox, oy, dw, dh); } catch {} x.globalAlpha = 1; } const P = (u, v) => [ox + u * dw, oy + v * dh]; x.lineCap = 'round';
  M.cuerpos.forEach(b => { x.strokeStyle = 'rgb(' + TONOS[b.col % TONOS.length].map(v => Math.round(v * 255)).join() + ')'; x.lineWidth = 2; for (const [p, q] of HUESOS) if (b.k[p * 3 + 2] > 0.3 && b.k[q * 3 + 2] > 0.3) { x.beginPath(); x.moveTo(...P(b.k[p * 3], b.k[p * 3 + 1])); x.lineTo(...P(b.k[q * 3], b.k[q * 3 + 1])); x.stroke(); } });
  for (const h of M.manos) { x.strokeStyle = '#fff'; x.lineWidth = 1.5; for (const d of DEDOS) { x.beginPath(); d.forEach((j, i) => i ? x.lineTo(...P(h.l[j].x, h.l[j].y)) : x.moveTo(...P(h.l[j].x, h.l[j].y))); x.stroke(); } x.fillStyle = '#ffd23f'; for (const j of [4, 8, 12, 16, 20]) { const p = P(h.l[j].x, h.l[j].y); x.fillRect(p[0] - 2, p[1] - 2, 4, 4); } }
  x.restore(); x.font = '11px ui-monospace, monospace'; x.fillStyle = '#ffd23f'; x.textBaseline = 'top'; const G = Object.fromEntries(GESTOS.map(g => [g.k, g.l])); M.manos.forEach((h, i) => { if (h.gs) x.fillText(G[h.gs] || '', 6, 5 + i * 14); }); if (M.arrE) x.fillText(G.brazos, 6, H - 16); }
