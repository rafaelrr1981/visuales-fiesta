// Gestos táctiles sobre la imagen.
// Cada gesto se bloquea en un solo eje en cuanto se reconoce, así un movimiento no toca dos parámetros a la vez.
//   v1  un dedo arriba/abajo (negro)  h1  un dedo izquierda/derecha
//   p2  pellizco con dos dedos      p3  pellizco con tres dedos
//   v2  dos dedos arriba/abajo      h2  dos dedos a los lados
//   r3  girar tres dedos (siempre el tono)
//   r2  girar dos dedos: la velocidad del efecto principal de cada preset

import { fxGestures } from './facefx.js';

// Qué mueve cada gesto en cada familia. inv: invierte el sentido; mul: el pellizco multiplica (zoom, distancia).
const ORBIT = { v1: { k: 'tilt' }, h1: { k: 'rotate' }, p2: { k: 'zoom', mul: 1 }, p3: { k: 'expl' }, v2: { k: 'trail' }, h2: { k: 'sep' } };
const FLAT = { v1: { k: 'contrast' }, h1: { k: 'temp' }, p2: { k: 'kaleido' }, p3: { k: 'chroma' }, v2: { k: 'bloom' }, h2: { k: 'saturation' } };
const FLUID = { v1: { k: 'flowForce' }, h1: { k: 'gravity', inv: 1 }, p2: { k: 'vorticity' }, p3: { k: 'expl' }, v2: { k: 'persist' }, h2: { k: 'swirl' } };
const FAM = {
  'Mesa': { v1: { k: 'fb' }, h1: { k: 'fbRot' }, p2: { k: 'fbZoom' }, p3: { k: 'warp' }, v2: { k: 'tbar' }, h2: { k: 'fbHue' } },
  'Mesa 2': { v1: { k: 'w1amt' }, h1: { k: 'w1rot' }, p2: { k: 'w1zoom' }, p3: { k: 'm2mos' }, v2: { k: 'm2t' }, h2: { k: 'w1hue' } },
  'Vectors': { v1: { k: 'vAmp' }, h1: { k: 'vRot' }, p2: { k: 'vScale', inv: 1 }, p3: { k: 'vCount' }, v2: { k: 'vSpeed' }, h2: { k: 'vBright' } },
  'Cuerpo': { v1: { k: 'bLift' }, h1: { k: 'bYaw' }, p2: { k: 'bDepth' }, p3: { k: 'bFlock' }, v2: { k: 'bDelay' }, h2: { k: 'bSize' } },
  'Flor 3D': { v1: { k: 'fPitch' }, h1: { k: 'fYaw' }, p2: { k: 'fZoom', mul: 1 }, p3: { k: 'fTwist' }, v2: { k: 'fMorph' }, h2: { k: 'fRays' } },
  'Estratos': { v1: { k: 'sPitch' }, h1: { k: 'sYaw' }, p2: { k: 'sFov', mul: 1, inv: 1 }, p3: { k: 'sAmp' }, v2: { k: 'sLEl' }, h2: { k: 'sLAz' } },
  'Flujo de color': { v1: { k: 'cfAmp' }, h1: { k: 'cfAngle' }, p2: { k: 'cfBands', inv: 1 }, p3: { k: 'cfFreq' }, v2: { k: 'cfFlow' }, h2: { k: 'cfSwirl' } },
  'Mosaico LED': { v1: { k: 'mzBright' }, h1: { k: 'mzFlow' }, p2: { k: 'mzUnits', inv: 1 }, p3: { k: 'mzWarp' }, v2: { k: 'mzRate' }, h2: { k: 'mzSpark' } },
  'Rostro 3D': { v1: { k: 'faPitch' }, h1: { k: 'faYaw' }, p2: { k: 'faDistC', mul: 1, inv: 1 }, p3: { k: 'faAmp' }, v2: { k: 'faLines' }, h2: { k: 'faGlow' } },
  'Crecer': { v1: { k: 'grGrav' }, h1: { k: 'grAngle' }, p2: { k: 'grZoom', mul: 1 }, p3: { k: 'grBranch' }, v2: { k: 'grSpeed' }, h2: { k: 'grCurl' } },
  'Cara 3D': { v1: { k: 'hdTilt' }, h1: { k: 'hdYaw' }, p2: { k: 'hdZoom', mul: 1 }, p3: { k: 'hdPuff' }, v2: { k: 'hdSpin' }, h2: { k: 'hdLAz' } },
  'Mundos': { v1: { k: 'black', inv: 1 }, h1: { k: 'wLight' }, p2: { k: 'wGrid', mul: 1 }, p3: { k: 'wCharScale' }, v2: { k: 'wSpeed' }, h2: { k: 'wAmb' } },
  'Create': { v1: { k: 'black', inv: 1 }, h1: { k: 'wLight' }, p2: { k: 'wGrid', mul: 1 }, p3: { k: 'wCharScale' }, v2: { k: 'wSpeed' }, h2: { k: 'wGlow' } },
  'Espectro': { h1: { k: 'sxExtrude' }, p2: { k: 'sxHeight', mul: 1 }, p3: { k: 'sxStripes' }, v2: { k: 'sxRise' }, h2: { k: 'sxGlow' } },
  // un dedo, libre en las dos direcciones: el mezclador de 4 esquinas sobre la propia imagen; 2 y 3 dedos, según el preset (syGest)
  'Sintetizador': { xy1: { act: 'mix' }, p2: { k: 'syZoom', mul: 1 }, p3: { k: 'syLines', mul: 1 }, v2: { k: 'black', inv: 1 }, h2: { k: 'syMoDf' } },
  // un dedo, libre: atrae (o repele) las partículas en 3D; pellizco = distancia de la cámara
  'Esqueletos': { p2: { k: 'skThick', mul: 1 }, p3: { k: 'skNode' }, v2: { k: 'skGlow' }, h2: { k: 'skTrail' } },
  'Partículas 3D': { xy1: { act: 'p3' }, p2: { k: 'p3Dist', mul: 1, inv: 1 }, p3: { k: 'p3Size' }, v2: { k: 'p3Turb' }, h2: { k: 'p3Yaw' } },
  'Partículas3': { v1: { k: 'q3Pitch' }, h1: { k: 'q3Yaw' }, p2: { k: 'q3Dist', mul: 1, inv: 1 }, p3: { k: 'q3Size', mul: 1 }, v2: { k: 'q3Pitch' }, h2: { k: 'q3Form' } },
  'Manos': { h1: { k: 'mnHue' }, p2: { k: 'mnCube', mul: 1 }, p3: { k: 'mnThick', mul: 1 }, v2: { k: 'mnRel' }, h2: { k: 'mnLines' } },
  'Filamentos': { h1: { k: 'flHue' }, p2: { k: 'flZoom', mul: 1 }, p3: { k: 'flLine', mul: 1 }, v2: { k: 'flSwirl' }, h2: { k: 'flSpin' } },
  'Vector 3D': { v1: { k: 'v3Elev' }, h1: { k: 'v3Yaw' }, p2: { k: 'v3Zoom', mul: 1 }, p3: { k: 'v3Expl' }, v2: { k: 'v3Elev' }, h2: { k: 'v3Yaw' } },
  'Circuito': { v1: { k: 'crLo', inv: 1 }, h1: { k: 'crDiag' }, p2: { k: 'crCells', mul: 1, inv: 1 }, p3: { k: 'crGlow' }, v2: { k: 'crTrail' }, h2: { k: 'crBoil' } },
  'Long Movie': { v1: { k: 'lmMosh' }, h1: { act: 'scrub' }, p2: { k: 'lmBlock' }, p3: { k: 'lmPaint' }, v2: { k: 'lmKey' }, h2: { k: 'lmGrade' } },
};
const TECHO = { v1: { k: 'ttPitch' }, h1: { k: 'ttYaw' }, p2: { k: 'ttZoom', mul: 1 }, p3: { k: 'ttSize', mul: 1 }, v2: { k: 'ttHalo' }, h2: { k: 'ttHue' } };
const PHYS = {
  memb: { v1: { k: 'meSwirl' }, h1: { k: 'meAniso' }, p2: { k: 'meScale', mul: 1 }, p3: { k: 'meRiver' }, v2: { k: 'meSpeed' }, h2: { k: 'meGlow' } },
  pits: { v1: { k: 'piLEl' }, h1: { k: 'piLAz' }, p2: { k: 'piScale', mul: 1 }, p3: { k: 'piDepth' }, v2: { k: 'piSpeed' }, h2: { k: 'piShadow' } },
  coral: { v1: { k: 'coTilt' }, h1: { k: 'coTwist' }, p2: { k: 'coRing' }, p3: { k: 'coPetals' }, v2: { k: 'coSpeed' }, h2: { k: 'coMorph' } },
  springs: { v1: { k: 'spTilt' }, h1: { k: 'spRot' }, p2: { k: 'spZoom', mul: 1 }, p3: { k: 'spLen' }, v2: { k: 'spWander' }, h2: { k: 'spGather' } },
  fur: { v1: { k: 'fuTilt' }, h1: { k: 'fuSwirl' }, p2: { k: 'fuGap' }, p3: { k: 'fuCharge' }, v2: { k: 'fuTurb' }, h2: { k: 'fuFlow' } },
  cloth: { v1: { k: 'clAmp' }, h1: { k: 'clWarp' }, p2: { k: 'clScale', mul: 1, inv: 1 }, p3: { k: 'clCrease' }, v2: { k: 'clSpeed' }, h2: { k: 'clLight' } },
};
const FLAT_VIEWS = ['camera', 'depth', 'skel'];
// velocidad principal de cada familia (girar dos dedos)
const SPEED = { 'Nube 3D': 'orbitSpeed', 'Mesa': 'foldSpeed', 'Mesa 2': 'm2oSync', 'Vectors': 'vSpeed', 'Cuerpo': 'bDrift', 'Flor 3D': 'fNSpeed', 'Estratos': 'sEvo', 'Long Movie': 'lmSpeed',
  'Cara 3D': 'hdSpin', 'Crecer': 'grSpeed', 'Rostro 3D': 'faSpeed', 'Mosaico LED': 'mzFlow', 'Flujo de color': 'cfFlow', 'Circuito': 'crBoil', 'Create': 'wSpeed', 'Mundos': 'wSpeed', 'Espectro': 'sxRise', 'Sintetizador': 'sySpeed', 'Partículas 3D': 'p3Speed', 'Vector 3D': 'v3Spin', 'Filamentos': 'flFlow', 'Manos': 'mnSpin', 'Partículas3': 'q3Speed' };
const PHYS_SPEED = { memb: 'meSpeed', pits: 'piSpeed', coral: 'coSpeed', springs: 'spWander', fur: 'fuSpeed', cloth: 'clSpeed' };

// fam: familia del preset; P: el preset; video: 'montage' | 'file' | null según lo que se está reproduciendo
export function gestureSpec(fam, P, video) {
  const flat = FLAT_VIEWS.includes(P.view) || (P.view || '').startsWith('ar-');
  let m = P.view === 'techo' ? TECHO : fam === 'Física' ? PHYS[P.phMode || 'memb'] || PHYS.memb : fam === 'Cara 3D' && P.hdFx ? fxGestures(P.hdFx) || FAM[fam] : FAM[fam];
  if (!m) m = P.view === 'fluid' ? FLUID : flat ? FLAT : ORBIT;
  const spk = fam === 'Física' ? PHYS_SPEED[P.phMode || 'memb'] : SPEED[fam] || (P.view === 'fluid' || !flat ? 'orbitSpeed' : null);
  m = { ...(spk ? { r2: { k: spk } } : {}), ...m, r3: { k: 'hue', wrap: 1 }, t2: 'reset' }; if (!m.h2) m.h2 = { k: 'saturation' };
  if (fam === 'Sintetizador' && P.syGest) for (const [s, k] of Object.entries(P.syGest)) m[s] = { k, ...(s === 'p3' && /syLines|syZoom|syFbZoom/.test(k) ? { mul: 1 } : {}) };
  if (m.xy1) { delete m.v1; delete m.h1; }
  else if (fam !== 'Circuito') m.v1 = { k: 'black', inv: 1 };   // un dedo arriba/abajo: cantidad de negro en todos los efectos (Circuito usa su propio «Negro»)
  // efectos que tratan el vídeo (Mesa, Mesa 2, cámara plana, Long Movie): un dedo a los lados rebobina y avanza,
  // y el toque con dos dedos pausa; los generativos conservan sus parámetros aunque la entrada sea un vídeo
  const onVideo = fam === 'Long Movie' ? video === 'montage' : !!video && (fam === 'Mesa' || fam === 'Mesa 2' || flat);
  if (fam === 'Long Movie' && !onVideo) m.h1 = { k: 'lmSpeed' };
  if (onVideo) { m.h1 = { act: 'scrub' }; m.t2 = 'play'; }
  return m;
}
export const GESTURE_NAMES = { r2: 'Girar 2 dedos', xy1: '1 dedo (arrastrar)', v1: '1 dedo ↕', h1: '1 dedo ↔', p2: 'Pellizco 2 dedos', p3: 'Pellizco 3 dedos', v2: '2 dedos ↕', r3: 'Girar 3 dedos', h2: '2 dedos ↔', t2: 'Toque con 2 dedos', t1: 'Toque', hold: 'Mantener pulsado' };

// Reconocedor: emite on({ type, g, d }) con
//   start/move/end  g = v1|h1|p2|p3|v2|h2|r3, d = desplazamiento (fracción de pantalla), escala o ángulo acumulado
//   tap             n = dedos del toque          hold  un dedo quieto 0,55 s
export class Gestures {
  constructor(el, on) {
    this.el = el; this.on = on; this.pts = new Map(); this.g = null; this.wait = false; this.enabled = true; this.free1 = () => false; this.freeHold = () => false;
    this.t0 = 0; this.maxN = 0; this.travel = 0; this.held = false; this.holdT = 0;
    el.addEventListener('pointerdown', e => this.down(e));
    el.addEventListener('pointermove', e => this.move(e));
    el.addEventListener('pointerup', e => this.up(e));
    el.addEventListener('pointercancel', e => this.up(e, true));
    el.addEventListener('wheel', e => { if (!this.enabled) return; e.preventDefault(); this.on({ type: 'wheel', s: Math.exp(-e.deltaY * 0.0015) }); }, { passive: false });
  }
  size() { const r = this.el.getBoundingClientRect(); return [Math.max(1, r.width), Math.max(1, r.height)]; }
  stats() {
    const a = [...this.pts.values()], n = a.length; let cx = 0, cy = 0;
    for (const p of a) { cx += p.x; cy += p.y; } cx /= n; cy /= n;
    let d = 0; for (const p of a) d += Math.hypot(p.x - cx, p.y - cy); d /= n;
    return { n, cx, cy, d: Math.max(d, 1) };
  }
  rebase() {
    const s = this.stats(); this.b = s; this.rot = 0;
    for (const p of this.pts.values()) { p.x0 = p.x; p.y0 = p.y; p.a = Math.atan2(p.y - s.cy, p.x - s.cx); }
  }
  finish(cancel) { if (this.g) { this.on({ type: 'end', g: this.g, d: this.d, cancel }); this.g = null; } }
  down(e) {
    if (!this.enabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    try { this.el.setPointerCapture(e.pointerId); } catch {}
    if (!this.pts.size) { this.t0 = performance.now(); this.maxN = 0; this.travel = 0; this.wait = false; this.held = false; }
    this.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.maxN = Math.max(this.maxN, this.pts.size);
    if (this.g && this.pts.size > 1) this.finish();   // añadir un dedo cambia de gesto sin saltos
    this.rebase();
    clearTimeout(this.holdT);
    if (this.pts.size === 1) this.holdT = setTimeout(() => { if (this.pts.size === 1 && !this.g && this.travel < 10) { this.held = true; this.on({ type: 'hold' }); } }, 550);
  }
  move(e) {
    const p = this.pts.get(e.pointerId); if (!p) return;
    const ox = p.x, oy = p.y; p.x = e.clientX; p.y = e.clientY; this.travel += Math.hypot(p.x - ox, p.y - oy);
    if (this.wait) return;
    const s = this.stats(), b = this.b, [W, H] = this.size();
    if (s.n !== b.n) return;
    // giro acumulado de los tres dedos alrededor de su centro (sin saltos al pasar por ±180°)
    if (s.n >= 2) { let da = 0; for (const q of this.pts.values()) { const a = Math.atan2(q.y - s.cy, q.x - s.cx); let x = a - q.a; x = Math.atan2(Math.sin(x), Math.cos(x)); da += x; q.a = a; } this.rot += da / s.n; }
    const dx = s.cx - b.cx, dy = s.cy - b.cy, sc = s.d / b.d;
    if (!this.g) {
      let g = null;
      if (s.n === 1 && Math.hypot(dx, dy) > 9) g = this.free1() || (this.held && this.freeHold()) ? 'xy1' : Math.abs(dy) > Math.abs(dx) ? 'v1' : 'h1';
      else if (s.n === 2) { if (Math.abs(this.rot) > 0.28 && Math.abs(Math.log(sc)) < 0.14) g = 'r2'; else if (Math.abs(Math.log(sc)) > 0.09) g = 'p2'; else if (Math.hypot(dx, dy) > 20) g = Math.abs(dy) > Math.abs(dx) ? 'v2' : 'h2'; }
      else if (s.n === 3) { if (Math.abs(this.rot) > 0.2) g = 'r3'; else if (Math.abs(Math.log(sc)) > 0.11) g = 'p3'; }
      if (!g) return;
      clearTimeout(this.holdT); this.g = g; this.rebase(); this.d = g[0] === 'p' ? 1 : 0;
      this.on({ type: 'start', g }); return;
    }
    const g = this.g;
    this.d = g === 'xy1' ? [dx / W, dy / H] : g === 'v1' || g === 'v2' ? -dy / H : g === 'h1' || g === 'h2' ? dx / W : g === 'r3' || g === 'r2' ? this.rot : sc;
    this.on({ type: 'move', g, d: this.d });
  }
  up(e, cancel) {
    if (!this.pts.has(e.pointerId)) return;
    this.pts.delete(e.pointerId); clearTimeout(this.holdT);
    const wasG = !!this.g || this.wait;
    if (this.g) this.finish(cancel);
    if (this.pts.size) { this.rebase(); if (wasG) this.wait = true; return; }   // tras un gesto de varios dedos, espera a soltar todos
    if (this.held) { this.on({ type: 'holdend' }); return; }
    if (!wasG && !cancel && this.travel < 14 * this.maxN && performance.now() - this.t0 < (this.maxN > 1 ? 450 : 320)) this.on({ type: 'tap', n: this.maxN, x: e.clientX, y: e.clientY });
  }
}
