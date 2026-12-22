// VISUALES 2 · LECTURA DEL PELO EN UNA FOTO (color y hasta dónde baja). Lo usa cabeza.js cuando no hay recorte por partes;
// el pelo en 3D (hebras) se hace en cabeza.js, melena().
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const h1 = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const vn1 = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return h1(i) * (1 - u) + h1(i + 1) * u; };
const med = a => a.length ? a.slice().sort((p, q) => p - q)[a.length >> 1] : 0;

// ---------------------------------------------------------------- lectura de la foto
// color de piel (mejillas), del pelo (por encima de la frente, lo que no es piel) y de la ropa (pecho); después se baja
// por los dos lados, por fuera de la cara y del cuello, mientras siga habiendo pelo dentro de la silueta
export function analyzeHair(F, cv, face) {
  try {
    const W = cv.width, H = cv.height, px = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
    const at = (X, Y) => { const [u, v] = F.uv(X, Y), x = Math.round(u * (W - 1)), y = Math.round(v * (H - 1)); if (x < 0 || y < 0 || x >= W || y >= H) return null; const o = (y * W + x) * 4; return [px[o], px[o + 1], px[o + 2]]; };
    const inS = (X, Y) => (F.inside ? F.inside(X, Y) : 1) > 0.6;
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), lum = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
    const meanAt = pts => { const s = [[], [], []]; for (const [X, Y] of pts) { const c = at(X, Y); if (c) for (let k = 0; k < 3; k++) s[k].push(c[k]); } return s[0].length ? s.map(med) : null; };
    const skin = meanAt([50, 280, 205, 425, 151].flatMap(i => [[face[i][0], face[i][1]], [face[i][0] + 0.02, face[i][1]], [face[i][0], face[i][1] - 0.02]])) || [190, 150, 130];
    const yTopF = face[10][1], yChin = face[152][1], yEar = face[234][1], yEye = (face[33][1] + face[263][1]) / 2;
    // semiancho de la cara a cada altura (por encima de la barbilla) o del cuello (por debajo)
    const halfW = Y => { if (Y < yChin + 0.02) return 0.26; let m = 0; for (const p of face) if (Math.abs(p[1] - Y) < 0.04) m = Math.max(m, Math.abs(p[0])); return m || 0.4; };
    // muestras de pelo: encima de la frente y a los lados de las sienes; fuera la piel, la pintura (muy saturada) y la pared blanca
    const cand = c => c && dist(c, skin) > 45 && !(Math.min(...c) > 200) && !((Math.max(...c) - Math.min(...c)) / Math.max(1, Math.max(...c)) > 0.55 && lum(c) > 90);
    const smp = []; let totA = 0, hitA = 0;
    for (let dy = 0.07; dy <= 0.42; dy += 0.025) for (let dx = -0.32; dx <= 0.32; dx += 0.04) { const Y = yTopF + dy; if (!inS(dx, Y)) continue; const c = at(dx, Y); if (!c) continue; totA++; if (cand(c)) { hitA++; smp.push(c); } }
    for (let Y = yEye + 0.1; Y > yChin; Y -= 0.04) { const hw = halfW(Y); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const X = s * (hw + 0.05 + k * 0.05); if (!inS(X, Y)) continue; const c = at(X, Y); if (cand(c)) smp.push(c); } }
    if (smp.length < 8 || (totA > 6 && hitA < totA * 0.2 && smp.length < 20)) return { has: false, len: -1, color: null, skin };
    // el color del pelo: el grupo de luminosidad más numeroso (descarta trozos de fondo y reflejos)
    const L = smp.map(lum).sort((a, b) => a - b), lm = L[L.length >> 1], grp = smp.filter(c => Math.abs(lum(c) - lm) < Math.max(18, lm * 0.35));
    const hair = [0, 1, 2].map(k => med(grp.map(c => c[k])));
    const cpts = []; for (let dy = 0.5; dy <= 0.8; dy += 0.05) for (let dx = -0.3; dx <= 0.3; dx += 0.06) if (inS(dx, yChin - dy)) cpts.push([dx, yChin - dy]);
    const cloth = cpts.length > 5 ? meanAt(cpts) : null, amb = cloth && dist(cloth, hair) < 42;
    const isHair = c => c && dist(c, hair) < 62 && dist(c, skin) > 38;
    // se baja por los lados mientras haya pelo; si la foto se acaba con pelo todavía, se supone que sigue
    let low = null, miss = 0, cut = false;
    for (let Y = yEar; Y > yChin - 1.3; Y -= 0.03) {
      if (amb && Y < yChin - 0.38) break;   // pelo y ropa del mismo color: por debajo de los hombros no se distinguen
      let n = 0, hN = 0, out = 0; const hw = halfW(Y);
      for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const X = s * (hw + 0.04 + k * 0.045), c = at(X, Y); if (!c) { out++; continue; } if (!inS(X, Y)) continue; n++; if (isHair(c)) hN++; }
      if (out >= 10) { if (low != null && miss === 0) cut = true; break; }
      if (n >= 2 && hN / n > 0.3) { low = Y; miss = 0; } else if (++miss > 3) break;
    }
    let len = low == null ? -1 : yChin - low; if (cut) len = Math.max(len, 0) + 0.45;
    return { has: true, len, color: hair, skin, cloth, cut };
  } catch (e) { console.warn('Pelo: análisis', e); return { has: false, len: -1, color: null }; }
}
