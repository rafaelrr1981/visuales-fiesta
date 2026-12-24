// versión: la misma que «leafar-materia-vN» de sw.js (guia.mjs comprueba que coincidan)
export const VER = '14';
// MATERIA · datos comunes a la app y al puente con Visuales 2: escenas de ejemplo, colores y ajustes de las escenas del usuario
// k: ancho que tiene que caber de pie (en medias alturas) · gira: cuánto pasea la cámara · viaje: paseo hacia delante
export const ESCENAS = [
  { id: 'iglesia', n: 'Iglesia', k: 0.92, gira: 0.5, vuelta: 0, viaje: 0, nie: 0.05, expo: 1, cotas: 24, largo: 1.1, sube: 0, suelo: [0.45, 0.5] },
  { id: 'bosque', n: 'Bosque', k: 0.4, gira: 0.16, vuelta: 0, viaje: 0.62, nie: 0.16, expo: 0.82, cotas: 24, largo: 1.2, sube: 0 },
  { id: 'anfora', n: 'Ánfora', k: 0.62, gira: 0, vuelta: 0.16, viaje: 0, nie: 0.05, expo: 0.82, cotas: 34, largo: 0.9, sube: 0.05, suelo: [1.02, 0.5] } ];
export const COLORES = [
  { n: 'Natural', mez: 0, tS: [0, 0, 0], tL: [1, 1, 1], tinA: [1, 0.42, 0.06], tinB: [0.55, 0.68, 0.66], foA: [0.003, 0.006, 0.01], foB: [0.02, 0.036, 0.05], mu: ['#6b4a2f', '#c9b48a', '#7f8f3a', '#e0a03c', '#12242c'] },
  { n: 'Brasa', mez: 1, tS: [0.16, 0.006, 0.012], tL: [1, 0.55, 0.16], tinA: [1, 0.25, 0.03], tinB: [0.9, 0.42, 0.2], foA: [0.004, 0.002, 0.003], foB: [0.034, 0.010, 0.011], mu: ['#1c0708', '#5e0f14', '#b5341c', '#ec7a2a', '#ffd08a'] },
  { n: 'Luna', mez: 1, tS: [0.012, 0.03, 0.12], tL: [0.55, 0.82, 1], tinA: [0.55, 0.8, 1], tinB: [0.3, 0.52, 0.9], foA: [0.002, 0.004, 0.012], foB: [0.010, 0.02, 0.05], mu: ['#050b1e', '#16305f', '#4a78b8', '#a6cdf0', '#f3faff'] },
  { n: 'Líquen', mez: 1, tS: [0.008, 0.05, 0.035], tL: [0.72, 0.95, 0.35], tinA: [0.95, 0.85, 0.2], tinB: [0.35, 0.75, 0.45], foA: [0.002, 0.006, 0.005], foB: [0.010, 0.03, 0.024], mu: ['#04130f', '#0e4034', '#3d7a3e', '#a7c94a', '#f0f0a0'] },
  { n: 'Coral', mez: 1, tS: [0.07, 0.012, 0.15], tL: [1, 0.55, 0.52], tinA: [1, 0.3, 0.42], tinB: [0.62, 0.35, 0.85], foA: [0.005, 0.002, 0.010], foB: [0.028, 0.012, 0.042], mu: ['#12061f', '#45195e', '#a23a78', '#ef7f77', '#ffd6bd'] },
  { n: 'Plata', mez: 1, tS: [0.018, 0.02, 0.022], tL: [0.92, 0.92, 0.88], tinA: [1, 1, 0.96], tinB: [0.62, 0.64, 0.64], foA: [0.002, 0.002, 0.002], foB: [0.018, 0.019, 0.02], mu: ['#0b0c0d', '#3a3d3f', '#808483', '#c5c7c2', '#ffffff'] } ];
// las escenas del usuario comparten estos ajustes: ANDA, un paseo; VIVA, fotos, vídeos y la cámara
export const ANDA = { vol: 0.85, k: 0.8, gira: 0.09, vuelta: 0, viaje: 0, nie: 0.03, expo: 0.87, halo: 0.7, cotas: 22, largo: 0.9, sube: 0 };
export const VIVA = { vivo: true, k: 1, gira: 0.17, vuelta: 0, viaje: 0, nie: 0.02, expo: 0.84, halo: 0.55, cotas: 18, largo: 0.85, sube: 0 };
// un archivo 3D traído de otra app
export const OBJETO = { vol: 0.7, k: 0.9, gira: 0.35, vuelta: 0.05, viaje: 0, nie: 0.03, expo: 0.9, halo: 0.8, cotas: 26, largo: 1, sube: 0 };
