// Parámetros, objetivos de modulación por audio y presets de fábrica.
export const PARAMS = [
  { g: 'Vista 3D', k: 'sep', l: 'Separación de profundidad', min: 0, max: 2.5, step: 0.01 },
  { g: 'Vista 3D', k: 'zoom', l: 'Zoom', min: 0.5, max: 3, step: 0.01 },
  { g: 'Vista 3D', k: 'rotate', l: 'Giro', min: -90, max: 90, step: 1, u: '°' },
  { g: 'Vista 3D', k: 'tilt', l: 'Inclinación', min: -60, max: 60, step: 1, u: '°' },
  { g: 'Vista 3D', k: 'orbitAmp', l: 'Órbita automática', min: 0, max: 45, step: 1, u: '°' },
  { g: 'Vista 3D', k: 'orbitSpeed', l: 'Velocidad de órbita', min: 0, max: 2, step: 0.01 },
  { g: 'Puntos y color', k: 'density', l: 'Densidad de puntos', min: 0, max: 1.5, step: 0.05 },
  { g: 'Puntos y color', k: 'size', l: 'Tamaño de punto', min: 0.5, max: 8, step: 0.1 },
  { g: 'Puntos y color', k: 'realMix', l: 'Paleta ↔ color real', min: 0, max: 1, step: 0.01 },
  { g: 'Puntos y color', k: 'detail', l: 'Textura de la imagen', min: 0, max: 1, step: 0.01 },
  { g: 'Puntos y color', k: 'bright', l: 'Brillo de puntos', min: 0.2, max: 4, step: 0.01 },
  { g: 'Puntos y color', k: 'exposure', l: 'Exposición', min: 0.3, max: 4, step: 0.01 },
  { g: 'Puntos y color', k: 'fog', l: 'Oscurecer el fondo', min: 0, max: 1, step: 0.01 },
  { g: 'Puntos y color', k: 'sparkle', l: 'Chispas', min: 0, max: 0.2, step: 0.005 },
  { g: 'Movimiento', k: 'trail', l: 'Estela de movimiento', min: 0, max: 0.97, step: 0.01 },
  { g: 'Movimiento', k: 'expl', l: 'Explosión', min: 0, max: 1.5, step: 0.01 },
  { g: 'Movimiento', k: 'swirl', l: 'Remolino', min: -1, max: 1, step: 0.01 },
  { g: 'Movimiento', k: 'edge', l: 'Estelas en los bordes', min: 0, max: 1, step: 0.01 },
  { g: 'Profundidad', k: 'cut', l: 'Recorte del fondo', min: 0, max: 0.9, step: 0.01 },
  { g: 'Profundidad', k: 'gamma', l: 'Contraste de profundidad', min: 0.4, max: 2.5, step: 0.01 },
  { g: 'Profundidad', k: 'near', l: 'Rango cercano', min: 0, max: 0.5, step: 0.01 },
  { g: 'Profundidad', k: 'far', l: 'Rango lejano', min: 0, max: 0.9, step: 0.01 },
  { g: 'Profundidad', k: 'smooth', l: 'Suavizado temporal', min: 0, max: 1, step: 0.01 },
  { g: 'Profundidad', k: 'sharp', l: 'Nitidez de siluetas', min: 0, max: 1, step: 0.01 },
];

// cuánto mueve cada objetivo una modulación al 100 %
export const TARGETS = [
  { k: 'sep', l: 'Separación', r: 1.5 }, { k: 'zoom', l: 'Zoom', r: 0.8 }, { k: 'rotate', l: 'Giro', r: 40 },
  { k: 'tilt', l: 'Inclinación', r: 25 }, { k: 'size', l: 'Tamaño de punto', r: 4 }, { k: 'expl', l: 'Explosión', r: 1.2 },
  { k: 'bright', l: 'Brillo', r: 2.5 }, { k: 'trail', l: 'Estela', r: 0.5 }, { k: 'swirl', l: 'Remolino', r: 1 },
  { k: 'sparkle', l: 'Chispas', r: 0.15 }, { k: 'cut', l: 'Recorte del fondo', r: 0.5 },
];
export const SOURCES = [['', '—'], ['low', 'Graves'], ['mid', 'Medios'], ['high', 'Agudos'], ['kick', 'Golpe']];

export const PALETTES = {
  Hielo: ['#020611', '#0b3d91', '#18c6c9', '#b9ffcf'],
  Magenta: ['#08001a', '#3a0ca3', '#b5179e', '#ff4d8d'],
  Ámbar: ['#050100', '#5c0a0a', '#d2481a', '#ffc46b'],
  Profundidad: ['#ff0a54', '#d9127d', '#7a1fe0', '#3a1cff'],
  Térmico: ['#000004', '#6a00a8', '#e16462', '#fcffa4'],
  Blanco: ['#000000', '#3a3a3a', '#b8b8b8', '#ffffff'],
};

const BASE = {
  view: 'cloud', model: 'detail', palette: PALETTES.Hielo, mirror: false,
  sep: 0.85, zoom: 0.82, rotate: -24, tilt: 6, orbitAmp: 10, orbitSpeed: 0.25,
  density: 1, size: 1.6, realMix: 0.05, detail: 0.7, bright: 1, exposure: 1.4, fog: 0.4, sparkle: 0.02,
  trail: 0.35, expl: 0, swirl: 0, edge: 0.6, cut: 0.06, gamma: 1, near: 0, far: 0, smooth: 0.55, sharp: 0.6,
};

export const FACTORY = [
  { name: 'Nube · Hielo', ...BASE,
    mods: [{ t: 'sep', s: 'low', a: 0.45 }, { t: 'expl', s: 'kick', a: 0.3 }, { t: 'bright', s: 'high', a: 0.4 }, { t: 'rotate', s: 'mid', a: 0.12 }] },
  { name: 'Nube · Magenta', ...BASE, palette: PALETTES.Magenta, rotate: 20, tilt: -8, orbitAmp: 14, orbitSpeed: 0.18, trail: 0.55, sep: 1.3, sparkle: 0.04, exposure: 1.6,
    mods: [{ t: 'sep', s: 'low', a: 0.6 }, { t: 'expl', s: 'kick', a: 0.45 }, { t: 'sparkle', s: 'high', a: 0.5 }, { t: 'swirl', s: 'mid', a: 0.15 }] },
  { name: 'Nube · Color real', ...BASE, palette: PALETTES.Ámbar, realMix: 1, detail: 0, sep: 0.7, rotate: 0, tilt: 3, orbitAmp: 5, orbitSpeed: 0.2, trail: 0.15,
    sparkle: 0, fog: 0.55, exposure: 1.25, size: 1.4, density: 1.2, cut: 0.12,
    mods: [{ t: 'sep', s: 'low', a: 0.35 }, { t: 'expl', s: 'kick', a: 0.2 }, { t: 'bright', s: 'high', a: 0.3 }] },
  { name: 'Mapa de profundidad', ...BASE, view: 'depth', palette: PALETTES.Profundidad, mods: [] },
];

export function applyMods(base, mods, src) {
  const P = { ...base };
  for (const m of mods || []) {
    const T = TARGETS.find(t => t.k === m.t); if (!T || !m.s) continue;
    P[m.t] = (P[m.t] ?? 0) + (src[m.s] || 0) * m.a * T.r;
  }
  P.trail = Math.min(0.97, Math.max(0, P.trail)); P.expl = Math.max(0, P.expl); P.size = Math.max(0.3, P.size);
  P.cut = Math.min(0.95, Math.max(0, P.cut)); P.sparkle = Math.min(0.5, Math.max(0, P.sparkle)); P.zoom = Math.max(0.2, P.zoom);
  return P;
}
