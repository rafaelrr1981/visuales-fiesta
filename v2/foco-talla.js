// VISUALES 2 · FOCO, LA REGLA DE MEDIR: a cuántos metros está una persona por el tamaño de su cuerpo. Una red de distancia acierta el orden (quién está más cerca) pero su metro se estira de una
// imagen a otra; el cuerpo de una persona, no: MediaPipe da sus 33 puntos en metros y en la imagen, y solo hay una distancia a la que encajan. Sin pantalla: se mide con node (tools/foco/).
// il: puntos en la imagen (0-1) · wl: los mismos en metros · W, H: tamaño de la imagen · fx: distancia focal / lado largo → { z: metros hasta el tronco, x, y: dónde está (0-1), n: puntos } o null
const TRONCO = [11, 12, 23, 24];
export function talla(il, wl, W, H, fx) { if (!il || !wl) return null; const F = fx * Math.max(W, H); let n = 0, sa = 0, sb = 0, sab = 0, w = 0, pa = 0, pb = 0, r = 0, ra = 0, rb = 0;
  for (let i = 11; i < 33; i++) { const p = il[i], q = wl[i], v = p?.visibility ?? 1; if (!q || v < 0.6 || p.x < 0.01 || p.x > 0.99 || p.y < 0.01 || p.y > 0.99) continue; const k = v * (i < 13 || i === 23 || i === 24 ? 2 : i > 16 && i < 23 || i > 28 ? 0.4 : 1), a = (p.x - 0.5) * W / F, b = (p.y - 0.5) * H / F, c = a * q.z - q.x, d = b * q.z - q.y;
    // mínimos cuadrados: tx − a·tz = c ; ty − b·tz = d
    n++; w += k; sa += k * a; sb += k * b; sab += k * (a * a + b * b); pa += k * c; pb += k * d; ra += k * a * c + k * b * d; }
  if (n < 6 || !TRONCO.slice(0, 2).every(i => (il[i].visibility ?? 1) > 0.5)) return null; const M = sab - (sa * sa + sb * sb) / w; if (M < 1e-5) return null; const tz = -(ra - (sa * pa + sb * pb) / w) / M; if (!(tz > 0.3 && tz < 15)) return null;
  const T = TRONCO.filter(i => (il[i].visibility ?? 1) > 0.5); let z = 0, x = 0, y = 0; for (const i of T) { z += wl[i].z; x += il[i].x; y += il[i].y; } return { z: tz + z / T.length, x: x / T.length, y: y / T.length, n }; }
