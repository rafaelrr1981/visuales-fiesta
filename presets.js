// Parámetros, objetivos de modulación por audio y presets de fábrica.
export const PARAMS = [
  { g: 'Vista 3D', k: 'sep', l: 'Separación de profundidad', min: 0, max: 2.5, step: 0.01 },
  { g: 'Vista 3D', k: 'zoom', l: 'Zoom', min: 0.5, max: 3, step: 0.01 },
  { g: 'Vista 3D', k: 'rotate', l: 'Giro', min: -90, max: 90, step: 1, u: '°' },
  { g: 'Vista 3D', k: 'tilt', l: 'Inclinación', min: -60, max: 60, step: 1, u: '°' },
  { g: 'Vista 3D', k: 'orbitAmp', l: 'Órbita automática', min: 0, max: 45, step: 1, u: '°' },
  { g: 'Vista 3D', k: 'orbitSpeed', l: 'Velocidad de órbita', min: 0, max: 2, step: 0.01 },
  { g: 'Vista 3D', k: 'fov', l: 'Ángulo de cámara (FOV)', min: 20, max: 100, step: 1, u: '°' },
  { g: 'Malla y sonido', k: 'wave', l: 'Ondulación de la malla', min: 0, max: 1, step: 0.01 },
  { g: 'Malla y sonido', k: 'waveFreq', l: 'Frecuencia de la onda', min: 0.5, max: 12, step: 0.1 },
  { g: 'Malla y sonido', k: 'jitter', l: 'Vibración', min: 0, max: 1, step: 0.01 },
  { g: 'Puntos y color', k: 'density', l: 'Densidad de puntos', min: 0, max: 1.5, step: 0.05 },
  { g: 'Puntos y color', k: 'size', l: 'Tamaño de punto', min: 0.5, max: 8, step: 0.1 },
  { g: 'Puntos y color', k: 'realMix', l: 'Paleta ↔ color real', min: 0, max: 1, step: 0.01 },
  { g: 'Puntos y color', k: 'detail', l: 'Textura de la imagen', min: 0, max: 1, step: 0.01 },
  { g: 'Puntos y color', k: 'bright', l: 'Brillo de puntos', min: 0.2, max: 4, step: 0.01 },
  { g: 'Puntos y color', k: 'exposure', l: 'Exposición', min: 0.3, max: 4, step: 0.01 },
  { g: 'Puntos y color', k: 'fog', l: 'Oscurecer el fondo', min: 0, max: 1, step: 0.01 },
  { g: 'Puntos y color', k: 'sparkle', l: 'Chispas', min: 0, max: 0.2, step: 0.005 },
  { g: 'Color', k: 'contrast', l: 'Contraste', min: 0.3, max: 2.5, step: 0.01 },
  { g: 'Color', k: 'saturation', l: 'Saturación', min: 0, max: 2.5, step: 0.01 },
  { g: 'Color', k: 'hue', l: 'Tono', min: -180, max: 180, step: 1, u: '°' },
  { g: 'Color', k: 'temp', l: 'Temperatura (frío ↔ cálido)', min: -1, max: 1, step: 0.01 },
  { g: 'Color', k: 'gammaOut', l: 'Gamma', min: 0.4, max: 2.5, step: 0.01 },
  { g: 'Posprocesado', k: 'bgReal', l: 'Imagen real de fondo', min: 0, max: 1, step: 0.01 },
  { g: 'Posprocesado', k: 'bloom', l: 'Resplandor (bloom)', min: 0, max: 2, step: 0.01 },
  { g: 'Posprocesado', k: 'chroma', l: 'Aberración cromática', min: 0, max: 1, step: 0.01 },
  { g: 'Posprocesado', k: 'vignette', l: 'Viñeta', min: 0, max: 1, step: 0.01 },
  { g: 'Posprocesado', k: 'grain', l: 'Grano', min: 0, max: 1, step: 0.01 },
  { g: 'Posprocesado', k: 'kaleido', l: 'Caleidoscopio (segmentos)', min: 0, max: 12, step: 1 },
  { g: 'Posprocesado', k: 'strobe', l: 'Destello con el golpe', min: 0, max: 1, step: 0.01 },
  { g: 'Posprocesado', k: 'invert', l: 'Invertir', min: 0, max: 1, step: 0.01 },
  { g: 'Fluido y partículas', k: 'flowForce', l: 'Fuerza del movimiento', min: 0, max: 3, step: 0.01 },
  { g: 'Fluido y partículas', k: 'vorticity', l: 'Remolinos del fluido', min: 0, max: 1, step: 0.01 },
  { g: 'Fluido y partículas', k: 'persist', l: 'Persistencia del humo', min: 0, max: 1, step: 0.01 },
  { g: 'Fluido y partículas', k: 'life', l: 'Vida de las partículas', min: 0.5, max: 10, step: 0.1, u: ' s' },
  { g: 'Fluido y partículas', k: 'follow', l: 'Arrastre del fluido', min: 0, max: 2, step: 0.01 },
  { g: 'Fluido y partículas', k: 'gravity', l: 'Gravedad (− sube, + cae)', min: -2, max: 2, step: 0.01 },
  { g: 'Movimiento', k: 'trail', l: 'Estela de movimiento', min: 0, max: 0.97, step: 0.01 },
  { g: 'Movimiento', k: 'expl', l: 'Explosión', min: 0, max: 1.5, step: 0.01 },
  { g: 'Movimiento', k: 'swirl', l: 'Remolino', min: -1, max: 1, step: 0.01 },
  { g: 'Movimiento', k: 'edge', l: 'Estelas en los bordes', min: 0, max: 1, step: 0.01 },
  { g: 'Rejilla y líneas', k: 'cell', l: 'Tamaño de celda', min: 3, max: 40, step: 1, u: ' px' },
  { g: 'Rejilla y líneas', k: 'scan', l: 'Líneas de fondo', min: 0, max: 1, step: 0.01 },
  { g: 'Rejilla y líneas', k: 'edgeGlow', l: 'Brillo de contornos', min: 0, max: 3, step: 0.01 },
  { g: 'Profundidad', k: 'cut', l: 'Recorte del fondo', min: 0, max: 0.9, step: 0.01 },
  { g: 'Profundidad', k: 'gamma', l: 'Contraste de profundidad', min: 0.4, max: 2.5, step: 0.01 },
  { g: 'Profundidad', k: 'near', l: 'Rango cercano', min: 0, max: 0.5, step: 0.01 },
  { g: 'Profundidad', k: 'far', l: 'Rango lejano', min: 0, max: 0.9, step: 0.01 },
  { g: 'Profundidad', k: 'smooth', l: 'Suavizado temporal', min: 0, max: 1, step: 0.01 },
  { g: 'Profundidad', k: 'sharp', l: 'Nitidez de siluetas', min: 0, max: 1, step: 0.01 },
  { g: 'Master', k: 'master', l: 'Intensidad general (fundido a negro)', min: 0, max: 1, step: 0.01 },
];

// cuánto mueve cada objetivo una modulación al 100 %
export const TARGETS = [
  { k: 'sep', l: 'Separación', r: 1.5 }, { k: 'zoom', l: 'Zoom', r: 0.8 }, { k: 'rotate', l: 'Giro', r: 40 },
  { k: 'tilt', l: 'Inclinación', r: 25 }, { k: 'size', l: 'Tamaño de punto', r: 4 }, { k: 'expl', l: 'Explosión', r: 1.2 },
  { k: 'bright', l: 'Brillo', r: 2.5 }, { k: 'trail', l: 'Estela', r: 0.5 }, { k: 'swirl', l: 'Remolino', r: 1 },
  { k: 'sparkle', l: 'Chispas', r: 0.15 }, { k: 'cut', l: 'Recorte del fondo', r: 0.5 },
  { k: 'wave', l: 'Ondulación de la malla', r: 0.8 }, { k: 'jitter', l: 'Vibración', r: 0.8 }, { k: 'fov', l: 'Ángulo de cámara', r: 30 },
  { k: 'hue', l: 'Tono', r: 90 }, { k: 'saturation', l: 'Saturación', r: 1 }, { k: 'contrast', l: 'Contraste', r: 0.8 },
  { k: 'bloom', l: 'Resplandor', r: 1.5 }, { k: 'chroma', l: 'Aberración cromática', r: 1 }, { k: 'strobe', l: 'Destello', r: 1 },
  { k: 'vignette', l: 'Viñeta', r: 0.6 }, { k: 'bgReal', l: 'Imagen real de fondo', r: 0.8 }, { k: 'master', l: 'Intensidad general', r: 0.5 },
  { k: 'flowForce', l: 'Fuerza del movimiento', r: 1.5 }, { k: 'vorticity', l: 'Remolinos del fluido', r: 0.6 }, { k: 'gravity', l: 'Gravedad', r: 1.5 },
  { k: 'cell', l: 'Tamaño de celda', r: 12 }, { k: 'scan', l: 'Líneas de fondo', r: 0.8 }, { k: 'edgeGlow', l: 'Brillo de contornos', r: 2 },
];
export const SOURCES = [['', '—'], ['low', 'Graves'], ['mid', 'Medios'], ['high', 'Agudos'], ['kick', 'Golpe']];

export const PALETTES = {
  Hielo: ['#020611', '#0b3d91', '#18c6c9', '#b9ffcf'],
  Magenta: ['#08001a', '#3a0ca3', '#b5179e', '#ff4d8d'],
  Ámbar: ['#050100', '#5c0a0a', '#d2481a', '#ffc46b'],
  Profundidad: ['#ff0a54', '#d9127d', '#7a1fe0', '#3a1cff'],
  Térmico: ['#000004', '#6a00a8', '#e16462', '#fcffa4'],
  Blanco: ['#000000', '#3a3a3a', '#b8b8b8', '#ffffff'],
  Escultura: ['#4a0008', '#8fd3ff', '#a9bccb', '#f6fbff'],
  Kinect: ['#000000', '#0b1f8f', '#3a78ff', '#ffffff'],
  Neón: ['#1a0010', '#5b0a3c', '#d81b72', '#ffd6f0'],
  Cobalto: ['#02030a', '#0a2a6e', '#2f6bff', '#e8f0ff'],
  Aurora: ['#01140f', '#06544a', '#19c9a0', '#e9ffb0'],
  Violeta: ['#05001a', '#3b1bd6', '#b04dff', '#ffb0f5'],
  Código: ['#000000', '#0a3a5a', '#1fae7a', '#9dffcf'],
};
export const VIEWS = [['cloud', 'Nube 3D'], ['voxel', 'Vóxeles'], ['lines', 'Líneas'], ['sculpt', 'Escultura'], ['kinect', 'Kinect'], ['dash', 'Mosaico'],
  ['liquid', 'Líquido'], ['dots', 'Puntos'], ['code', 'Código'], ['fluid', 'Humo fluido'], ['particles', 'Partículas vivas'],
  ['ar-scan', 'AR · Escaneo'], ['ar-rain', 'AR · Lluvia'], ['depth', 'Mapa de profundidad'], ['camera', 'Cámara']];

const BASE = {
  view: 'cloud', model: 'detail', palette: PALETTES.Hielo, mirror: false,
  sep: 0.85, zoom: 0.82, rotate: -24, tilt: 6, orbitAmp: 10, orbitSpeed: 0.25,
  density: 1, size: 1.6, realMix: 0.05, detail: 0.7, bright: 1, exposure: 1.4, fog: 0.4, sparkle: 0.02,
  trail: 0.35, expl: 0, swirl: 0, edge: 0.6, cut: 0.06, gamma: 1, near: 0, far: 0, smooth: 0.55, sharp: 0.6,
  cell: 10, scan: 0, edgeGlow: 0,
  fov: 40, wave: 0, waveFreq: 3, jitter: 0, contrast: 1, saturation: 1, hue: 0, temp: 0, gammaOut: 1,
  bloom: 0.3, chroma: 0, vignette: 0.3, grain: 0, kaleido: 0, strobe: 0, invert: 0, master: 1, blend: 'add', bgReal: 0,
  flowForce: 1, vorticity: 0.4, persist: 0.7, life: 3, follow: 0.8, gravity: 0,
};
export const DEFAULTS = BASE;

export const FACTORY = [
  { name: 'Nube · Hielo', ...BASE,
    mods: [{ t: 'sep', s: 'low', a: 0.45 }, { t: 'expl', s: 'kick', a: 0.3 }, { t: 'bright', s: 'high', a: 0.4 }, { t: 'rotate', s: 'mid', a: 0.12 }, { t: 'wave', s: 'mid', a: 0.35 }] },
  { name: 'Nube · Magenta', ...BASE, palette: PALETTES.Magenta, rotate: 20, tilt: -8, orbitAmp: 14, orbitSpeed: 0.18, trail: 0.55, sep: 1.3, sparkle: 0.04, exposure: 1.6,
    mods: [{ t: 'sep', s: 'low', a: 0.6 }, { t: 'expl', s: 'kick', a: 0.45 }, { t: 'sparkle', s: 'high', a: 0.5 }, { t: 'swirl', s: 'mid', a: 0.15 }, { t: 'wave', s: 'low', a: 0.4 }, { t: 'bloom', s: 'kick', a: 0.4 }] },
  { name: 'Nube · Color real', ...BASE, palette: PALETTES.Ámbar, realMix: 1, detail: 0, sep: 0.7, rotate: 0, tilt: 3, orbitAmp: 5, orbitSpeed: 0.2, trail: 0.15,
    sparkle: 0, fog: 0.55, exposure: 1.25, size: 1.4, density: 1.2, cut: 0.12,
    mods: [{ t: 'sep', s: 'low', a: 0.35 }, { t: 'expl', s: 'kick', a: 0.2 }, { t: 'bright', s: 'high', a: 0.3 }] },
  { name: 'Mapa de profundidad', ...BASE, view: 'depth', palette: PALETTES.Profundidad, mods: [] },
  // vídeo 2
  { name: 'Escultura', ...BASE, view: 'sculpt', palette: PALETTES.Escultura, sep: 0.6, detail: 0.5, cut: 0.25, exposure: 1.1, sparkle: 0,
    mods: [{ t: 'sep', s: 'low', a: 0.3 }, { t: 'bright', s: 'kick', a: 0.15 }] },
  // vídeo 3
  { name: 'Kinect', ...BASE, view: 'kinect', palette: PALETTES.Kinect, cut: 0.2, sep: 0.5, detail: 0.2, sparkle: 0, exposure: 1.2,
    mods: [{ t: 'cut', s: 'low', a: -0.15 }] },
  { name: 'Kinect · Explosión', ...BASE, view: 'kinect', palette: PALETTES.Kinect, cut: 0.2, sep: 0.5, detail: 0.2, expl: 1.2, sparkle: 0.01, exposure: 1.3,
    mods: [{ t: 'cut', s: 'low', a: -0.1 }, { t: 'sparkle', s: 'high', a: 0.2 }] },
  // imágenes de referencia
  { name: 'Vóxeles magenta', ...BASE, view: 'voxel', palette: PALETTES.Neón, realMix: 0.3, density: 0.7, sep: 1.2, rotate: 28, tilt: 6, orbitAmp: 8, cut: 0.12,
    scan: 0.6, cell: 9, trail: 0.15, bright: 1.3, exposure: 1.4, expl: 0.5,
    mods: [{ t: 'sep', s: 'low', a: 0.4 }, { t: 'scan', s: 'high', a: 0.4 }] },
  { name: 'Mosaico de barras', ...BASE, view: 'dash', palette: PALETTES.Cobalto, realMix: 0.65, cell: 9, sep: 0.6, expl: 0.8, cut: 0, sparkle: 0, exposure: 1.2,
    mods: [{ t: 'sep', s: 'mid', a: 0.4 }, { t: 'cell', s: 'low', a: 0.15 }] },
  { name: 'Rostro líquido', ...BASE, view: 'liquid', palette: PALETTES.Aurora, cell: 10, cut: 0.35, swirl: 0.2, sparkle: 0, exposure: 1.1,
    mods: [{ t: 'swirl', s: 'mid', a: 0.4 }, { t: 'bright', s: 'kick', a: 0.15 }] },
  { name: 'Neón escaneado', ...BASE, view: 'lines', palette: PALETTES.Violeta, realMix: 0, detail: 0.8, sep: 0.35, rotate: 0, tilt: 0, orbitAmp: 3, cut: 0.2,
    edgeGlow: 1.6, density: 1, trail: 0.3, exposure: 1.6, bright: 1.4, sparkle: 0,
    mods: [{ t: 'edgeGlow', s: 'high', a: 0.5 }, { t: 'sep', s: 'low', a: 0.3 }, { t: 'expl', s: 'kick', a: 0.6 }] },
  { name: 'Rutt-Etra', ...BASE, view: 'lines', palette: PALETTES.Blanco, realMix: 0, detail: 1.2, sep: 0.6, rotate: -15, tilt: 10, orbitAmp: 6, cut: 0.15,
    scan: 0.5, edgeGlow: 0.4, density: 0.8, trail: 0.2, exposure: 1.5, sparkle: 0,
    mods: [{ t: 'sep', s: 'low', a: 0.5 }, { t: 'rotate', s: 'mid', a: 0.1 }, { t: 'wave', s: 'mid', a: 0.4 }] },
  { name: 'Código vivo', ...BASE, view: 'code', palette: PALETTES.Código, cell: 14, cut: 0.3, swirl: 0.2, sparkle: 0, exposure: 1.3,
    mods: [{ t: 'bright', s: 'low', a: 0.3 }, { t: 'swirl', s: 'high', a: 0.5 }] },
  // fluido y partículas con física (trípode)
  { name: 'Humo de movimiento', ...BASE, view: 'fluid', palette: PALETTES.Violeta, realMix: 0.45, flowForce: 1.3, vorticity: 0.55, persist: 0.75, expl: 0.6,
    bloom: 0.7, vignette: 0.35, exposure: 1.3, cut: 0.1,
    mods: [{ t: 'flowForce', s: 'low', a: 0.4 }, { t: 'hue', s: 'mid', a: 0.15 }] },
  { name: 'Fluido de color real', ...BASE, view: 'fluid', palette: PALETTES.Ámbar, realMix: 1, flowForce: 1, vorticity: 0.35, persist: 0.88, bloom: 0.5, exposure: 1.2, cut: 0.05,
    mods: [{ t: 'flowForce', s: 'low', a: 0.3 }, { t: 'bgReal', s: 'kick', a: 0.25 }] },
  { name: 'Partículas vivas', ...BASE, view: 'particles', palette: PALETTES.Magenta, density: 1, size: 1.7, life: 3, follow: 1, swirl: 0.3, trail: 0.6, expl: 0.8,
    realMix: 0.3, sparkle: 0.03, bloom: 0.8, cut: 0.15, flowForce: 1.2,
    mods: [{ t: 'flowForce', s: 'low', a: 0.5 }, { t: 'sparkle', s: 'high', a: 0.4 }] },
  { name: 'Polvo de estrellas', ...BASE, view: 'particles', palette: PALETTES.Hielo, density: 1.2, size: 1.2, life: 6, follow: 0.6, swirl: 0.6, gravity: -0.7, trail: 0.82,
    expl: 0.5, realMix: 0, bloom: 1, cut: 0.15, flowForce: 0.8,
    mods: [{ t: 'gravity', s: 'low', a: -0.4 }, { t: 'bloom', s: 'kick', a: 0.5 }] },
  // modo AR con el móvil en mano (ARCore)
  { name: 'AR · Escaneo de la sala', ...BASE, view: 'ar-scan', palette: PALETTES.Hielo, density: 1, size: 2, wave: 0.4, waveFreq: 2,
    mods: [{ t: 'wave', s: 'low', a: 0.6 }, { t: 'bright', s: 'kick', a: 0.4 }] },
  { name: 'AR · Lluvia que choca', ...BASE, view: 'ar-rain', palette: PALETTES.Cobalto, density: 1, expl: 1, gravity: 0,
    mods: [{ t: 'gravity', s: 'low', a: 0.3 }] },
  { name: 'Matriz de puntos', ...BASE, view: 'dots', palette: PALETTES.Blanco, cell: 9, cut: 0.2, sparkle: 0, exposure: 1.2,
    mods: [{ t: 'bright', s: 'low', a: 0.25 }] },
];

export function applyMods(base, mods, src) {
  const P = { ...base };
  for (const m of mods || []) {
    const T = TARGETS.find(t => t.k === m.t); if (!T || !m.s) continue;
    P[m.t] = (P[m.t] ?? 0) + (src[m.s] || 0) * m.a * T.r;
  }
  P.trail = Math.min(0.97, Math.max(0, P.trail)); P.expl = Math.max(0, P.expl); P.size = Math.max(0.3, P.size);
  P.bgReal = Math.min(1, Math.max(0, P.bgReal)); P.master = Math.min(1, Math.max(0, P.master)); P.saturation = Math.max(0, P.saturation); P.contrast = Math.max(0.1, P.contrast);
  P.wave = Math.max(0, P.wave); P.jitter = Math.max(0, P.jitter); P.bloom = Math.max(0, P.bloom); P.strobe = Math.max(0, P.strobe); P.chroma = Math.max(0, P.chroma);
  P.cut = Math.min(0.95, Math.max(0, P.cut)); P.sparkle = Math.min(0.5, Math.max(0, P.sparkle)); P.zoom = Math.max(0.2, P.zoom);
  return P;
}
