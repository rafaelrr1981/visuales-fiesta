// versión: la misma que «leafar-materia-vN» de sw.js (guia.mjs comprueba que coincidan)
export const VER = '23';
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
// el suelo y las peanas, más oscuros que lo que importa
export function apaga(e, s) { if (!s) return e; const y = (s[0] - e.lo[1]) / (e.hi[1] - e.lo[1]) * 65535, c = e.col = new Uint8Array(e.col); for (let i = 0; i < e.n; i++) if (e.q[i * 3 + 1] < y) for (let k = 0; k < 3; k++) c[i * 3 + k] *= s[1]; return e; }
// Fondo en un paseo: se quedan los granos más cercanos al centro de lo que se miraba
export const cerca = (e, fon = 1) => { if (!e.ruta || fon >= 0.995) return e; if (!e.dis) { const c = [0, 1, 2].map(k => e.ruta.reduce((s, r) => s + r[3 + k], 0) / e.ruta.length), es = [0, 1, 2].map(k => (e.hi[k] - e.lo[k]) / 65535), d = e.dis = new Float32Array(e.n); for (let i = 0; i < e.n; i++) d[i] = Math.hypot(...[0, 1, 2].map(k => e.lo[k] + e.q[i * 3 + k] * es[k] - c[k])); e.disO = d.slice().sort(); } const t = e.disO[Math.floor((0.04 + 0.96 * fon) * (e.n - 1))], I = []; for (let i = 0; i < e.n; i++) if (e.dis[i] <= t) I.push(i); const n = I.length, o = { ...e, base: e, n, q: new Uint16Array(n * 3), col: new Uint8Array(n * 3), nor: new Int8Array(n * 2), gr: e.gr && new Uint8Array(n) }; I.forEach((i, j) => { for (let k = 0; k < 3; k++) { o.q[j * 3 + k] = e.q[i * 3 + k]; o.col[j * 3 + k] = e.col[i * 3 + k]; } o.nor[j * 2] = e.nor[i * 2]; o.nor[j * 2 + 1] = e.nor[i * 2 + 1]; if (e.gr) o.gr[j] = e.gr[i]; }); return o; };
// un paseo lleva hasta el doble de granos: sin granos de sobra las hojas y las ramas se hacen manchas
export const quiere = (e, n) => e.ruta ? Math.max(n, Math.min(e.n, n * 2)) : n;
// el nombre que le toca a una escena nueva y su miniatura
export const nombra = (t, mias) => { let i = 1; for (const s of mias) if (s.tipo === t) i = Math.max(i, 1 + (+s.n.split(' ')[1] || 0)); return ({ foto: 'Foto ', video: 'Vídeo ', paseo: 'Paseo ', archivo: 'Archivo ' })[t] + i; };
export const recorte = c => { const m = Object.assign(document.createElement('canvas'), { width: 480, height: 360 }), w = Math.min(c.width, c.height * 4 / 3), h = w * 0.75; m.getContext('2d').drawImage(c, (c.width - w) / 2, (c.height - h) / 2, w, h, 0, 0, 480, 360); return m.toDataURL('image/webp', 0.8); };
