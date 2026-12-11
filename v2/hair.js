// VISUALES 2 · PELO 3D PARA LA CABEZA DE LA FOTO
// La plantilla de cabeza es calva (el pelo solo va pintado en el cráneo). Para melenas se añade una superficie de pelo de
// verdad alrededor de la cabeza: un casquete que sigue el cráneo con su volumen y, desde la parte más ancha de cada lado,
// una cortina que cae con la gravedad y se apoya en el cuello, la espalda y los hombros (mapa cilíndrico del cuerpo).
// Lleva mechones (el radio y el ángulo ondulan), puntas irregulares, raya en medio y una textura de hebras con brillo en
// el color del pelo de la foto. Se une a la malla de la cabeza, así que todos los acabados y presets de efectos la ven.
// «Auto» lee en la foto hasta dónde baja el pelo por los lados de la cara y del cuello.
export const HAIR_SEX = [['auto', 'Auto'], ['h', 'Hombre'], ['m', 'Mujer']];
export const HAIR_STYLES = [['largo', 'Largo liso'], ['ondas', 'Ondulado'], ['media', 'Media melena'], ['flequillo', 'Con flequillo'], ['corto', 'Corto']];
export const HAIR_DEF = { sex: 'auto', style: 'largo', len: null, vol: 1 };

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

// qué se va a poner: hombre (pelo pintado, como siempre) o mujer (pelo 3D) con su largo
export function hairChoice(cfg, info) {
  const c = { ...HAIR_DEF, ...(cfg || {}) };
  const autoM = !!(info && info.has && info.len > -0.12);
  const sex = c.sex === 'auto' ? (autoM ? 'm' : 'h') : c.sex;
  const len = c.len != null ? c.len : info && info.has && info.len > 0.05 ? Math.max(0.15, Math.min(1.3, info.len + 0.08)) : 0.85;
  const style = c.sex === 'auto' && c.style === 'largo' && info && info.has && info.len < 0.2 ? 'media' : c.style;
  return { sex, len, style, vol: c.vol ?? 1, auto: c.sex === 'auto', info };
}

// ---------------------------------------------------------------- textura de hebras
function strip(S, SH, col) {
  const c = document.createElement('canvas'); c.width = S; c.height = SH; const x = c.getContext('2d'), img = x.createImageData(S, SH), d = img.data;
  const base = col.map(v => Math.max(14, v));
  const bx = new Float32Array(S), vh = new Float32Array(S);
  for (let i = 0; i < S; i++) { bx[i] = 0.66 + 0.34 * vn1(i * 0.37) + 0.14 * (h1(i * 1.31) - 0.5) + 0.12 * (vn1(i * 0.045 + 7) - 0.5); vh[i] = 0.2 + 0.035 * Math.sin(i * 0.021) + 0.03 * (vn1(i * 0.09) - 0.5); }
  for (let y = 0; y < SH; y++) { const v = y / (SH - 1), root = 0.6 + 0.4 * sm(0, 0.14, v), tip = 1 + 0.1 * sm(0.78, 1, v);
    for (let i = 0; i < S; i++) { const g = bx[i] * root * tip * (0.93 + 0.07 * vn1(i * 0.37 + v * 9)), hl = Math.exp(-(((v - vh[i]) / 0.032) ** 2)) * 0.55 + Math.exp(-(((v - vh[i] - 0.3) / 0.05) ** 2)) * 0.18, o = (y * S + i) * 4;
      for (let k = 0; k < 3; k++) d[o + k] = Math.min(255, base[k] * g + hl * (base[k] * 0.9 + 34)); d[o + 3] = 255; } }
  x.putImageData(img, 0, 0); return c;
}

// ---------------------------------------------------------------- geometría
// mapa cilíndrico: radio máximo de la malla por altura y por ángulo alrededor del eje vertical del cráneo
function cylMap(P, idx, zC, y0, y1, NY, NA) {
  const R = new Float32Array(NY * NA).fill(-1);
  const put = (x, y, z) => { z -= zC; const j = Math.floor((y - y0) / (y1 - y0) * NY); if (j < 0 || j >= NY) return;
    const i = ((Math.floor((Math.atan2(x, z) / (2 * Math.PI) + 0.5) * NA) % NA) + NA) % NA, r = Math.hypot(x, z); if (r > R[j * NA + i]) R[j * NA + i] = r; };
  // se muestrean los triángulos (no solo los vértices): sin huecos entre filas de vértices que hagan ondas en el pelo
  for (let t = 0; t < idx.length; t += 3) { const A = idx[t] * 3, B = idx[t + 1] * 3, C = idx[t + 2] * 3;
    const e = Math.max(Math.hypot(P[A] - P[B], P[A + 1] - P[B + 1], P[A + 2] - P[B + 2]), Math.hypot(P[A] - P[C], P[A + 1] - P[C + 1], P[A + 2] - P[C + 2])), n = Math.min(6, Math.max(1, Math.ceil(e / ((y1 - y0) / NY))));
    for (let p = 0; p <= n; p++) for (let q = 0; q <= n - p; q++) { const u = p / n, v = q / n, w = 1 - u - v; put(P[A] * w + P[B] * u + P[C] * v, P[A + 1] * w + P[B + 1] * u + P[C + 1] * v, P[A + 2] * w + P[B + 2] * u + P[C + 2] * v); } }
  for (let j = 0; j < NY; j++) { const row = R.subarray(j * NA, j * NA + NA), f = []; for (let i = 0; i < NA; i++) if (row[i] >= 0) f.push(i); if (!f.length) continue;
    for (let i = 0; i < NA; i++) { if (row[i] >= 0) continue; let a = -1, b = -1; for (let s = 1; s < NA; s++) { if (a < 0 && row[(i - s + NA) % NA] >= 0) a = s; if (b < 0 && row[(i + s) % NA] >= 0) b = s; if (a > 0 && b > 0) break; }
      row[i] = (row[(i - a + NA) % NA] * b + row[(i + b) % NA] * a) / (a + b); } }
  for (let j = 0; j < NY; j++) if (R[j * NA] < 0) { let k = 1; while (k < NY && !(j - k >= 0 && R[(j - k) * NA] >= 0) && !(j + k < NY && R[(j + k) * NA] >= 0)) k++; const s = j - k >= 0 && R[(j - k) * NA] >= 0 ? j - k : j + k; if (s >= 0 && s < NY) R.copyWithin(j * NA, s * NA, s * NA + NA); else R.fill(0.3, j * NA, j * NA + NA); }
  for (let it = 0; it < 2; it++) { const t = Float32Array.from(R); for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) R[j * NA + i] = (t[j * NA + (i + NA - 1) % NA] + 2 * t[j * NA + i] + t[j * NA + (i + 1) % NA]) / 4; }
  // por arriba y por abajo se queda con el mayor (entre filas la interpolación no se mete dentro del cráneo)
  for (let it = 0; it < 2; it++) { const t = Float32Array.from(R); for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) R[j * NA + i] = Math.max(t[Math.max(0, j - 1) * NA + i], t[j * NA + i], t[Math.min(NY - 1, j + 1) * NA + i], t[j * NA + (i + 1) % NA], t[j * NA + (i + NA - 1) % NA]); }
  for (let it = 0; it < 5; it++) { const t = Float32Array.from(R); for (let j = 1; j < NY - 1; j++) for (let i = 0; i < NA; i++) R[j * NA + i] = (t[(j - 1) * NA + i] + 2 * t[j * NA + i] + t[(j + 1) * NA + i]) / 4; }   // sin escalones
  return (y, a) => { const fy = Math.max(0, Math.min(NY - 1.001, (y - y0) / (y1 - y0) * NY - 0.5)), j = Math.floor(fy), ty = fy - j, fa = ((a / (2 * Math.PI) + 0.5) * NA - 0.5 + NA) % NA, i = Math.floor(fa), ta = fa - i, i2 = (i + 1) % NA;
    const r0 = R[j * NA + i] * (1 - ta) + R[j * NA + i2] * ta, r1 = R[(j + 1) * NA + i] * (1 - ta) + R[(j + 1) * NA + i2] * ta; return r0 * (1 - ty) + r1 * ty; };
}
export function buildHair(m, face, hc) {
  const P = m.pos, idx = m.idx, st = hc.style, vol = Math.max(0.3, hc.vol), L = Math.max(0.1, hc.len);
  const yTop = m.yTop, yBot = m.yBot, yChin = face[152][1], yHair0 = face[10][1], yEye = (face[33][1] + face[263][1]) / 2, yEar = face[234][1], yBrow = face[105][1];
  // centro del cráneo (z) a la altura de la frente
  let z0 = 1e9, z1 = -1e9; const yb = yEye + 0.25; for (const v of idx) { if (Math.abs(P[v * 3 + 1] - yb) > 0.04) continue; z0 = Math.min(z0, P[v * 3 + 2]); z1 = Math.max(z1, P[v * 3 + 2]); }
  const zC = z1 > z0 ? (z0 + z1) / 2 : -0.4;
  const rAt = cylMap(P, idx, zC, yBot, yTop + 0.02, 200, 160);
  const NA = 224, NR = 96, T0 = (st === 'corto' ? 0.022 : 0.034) * vol;
  const nv = (NA + 1) * (NR + 1), pos = new Float32Array(nv * 3), uvH = new Float32Array(nv * 2), g = new Float32Array(nv * 3);
  for (let i = 0; i <= NA; i++) {
    const a = -Math.PI + 2 * Math.PI * i / NA, aa = Math.abs(a), ci = i % NA;
    // parte más ancha de este lado: de ahí cuelga la melena
    let yW = yEye, rW = 0; for (let s = 0; s <= 40; s++) { const y = mix(yEar - 0.02, yTop - 0.06, s / 40), r = rAt(y, a); if (r > rW) { rW = r; yW = y; } }
    // nacimiento del pelo: frente alta en el centro, sienes más abajo
    const yHL = mix(yHair0 - 0.015, yEye + 0.04, sm(0.3, 1.05, aa));
    const front = st === 'flequillo' && aa < 0.95 ? mix(yBrow + 0.035, yHL, sm(0.6, 0.95, aa)) : yHL;
    let yLong;
    if (st === 'corto') yLong = mix(yEar - 0.06, yChin + 0.16, sm(1.7, 2.7, aa));
    else if (st === 'media') yLong = yChin - 0.03 - 0.05 * sm(2.4, 1.3, aa) - 0.1 * Math.max(0, L - 0.4) * 0.5;
    else yLong = yChin - L;
    const wLong = sm(0.98, 1.24, aa);
    // se apoya en el cuerpo: donde los hombros o la espalda empujan demasiado hacia fuera, el mechón acaba
    const thr = mix(0.13, 0.34, sm(1.9, 2.7, aa)); let yStop = yBot + 0.04;
    for (let y = yW; y > yBot; y -= 0.02) { const rh = rW + T0 + 0.05 * vol * Math.pow(Math.max(0, yW - y), 1.3); if (rAt(y, a) > rh + thr) { yStop = y + 0.03; break; } }
    const jag = (h1(ci * 7.31) * 0.09 + vn1(ci * 0.13) * 0.08) * (st === 'media' ? 0.35 : 1);
    let yEnd = mix(front, Math.max(yLong - jag, yStop), wLong);
    yEnd = Math.min(yEnd, yTop - 0.05); yEnd = Math.max(yEnd, yBot + 0.03);
    for (let k = 0; k <= NR; k++) {
      const t = k / NR, y0 = yTop + T0 * 0.7, y = y0 - (y0 - yEnd) * t, below = Math.max(0, yW - y), hang = sm(0, 0.5, below);
      let T = T0 * mix(sm(yEnd - 0.01, yEnd + 0.09, y) * 0.75 + 0.25, 1, wLong);
      let r;
      if (y >= yW) r = rAt(y, a) + T * (1 + 0.35 * vol * sm(yTop, yW, y));
      else { const rh = rW + T * 1.35 + 0.05 * vol * Math.pow(below, 1.3) * (st === 'media' ? 0.4 : 1) * mix(1, 0.4, sm(1.9, 2.6, aa)) - 0.05 * sm(yEnd + 0.35, yEnd, y) * sm(1.5, 2.4, aa); r = Math.max(rh, rAt(y, a) + T * 0.7); }
      if (st === 'media') r -= 0.07 * sm(yEnd + 0.14, yEnd, y) * wLong;   // puntas hacia dentro
      // raya en medio arriba y mechones (más marcados cuanto más cuelgan)
      r -= 0.014 * Math.exp(-((a / 0.07) ** 2)) * sm(yHL, yTop - 0.1, y) * (st === 'flequillo' ? 0 : 1);
      const cl = (vn1(ci * 0.19) - 0.5) * 2, fine = (h1(ci * 3.7 + 1) - 0.5) * 2;
      r += (0.006 + 0.03 * hang) * vol * cl + 0.004 * fine * hang;
      let ao = 0.035 * (vn1(ci * 0.21 + y * 2.5) - 0.5) * hang;
      if (st === 'ondas') { const w = sm(yW - 0.08, yW - 0.45, y); r += 0.03 * vol * Math.sin(y * 15 + ci * 0.33) * w; ao += 0.045 * Math.sin(y * 11 + ci * 0.17) * w; }
      r = Math.max(0, r); const x = r * Math.sin(a + ao), z = zC + r * Math.cos(a + ao), o = i * (NR + 1) + k;
      pos[o * 3] = x; pos[o * 3 + 1] = y; pos[o * 3 + 2] = z;
      uvH[o * 2] = i / NA; uvH[o * 2 + 1] = t;
      g[o * 3] = i / NA; g[o * 3 + 1] = (yTop - y) / Math.max(1e-3, yTop - yBot); g[o * 3 + 2] = 1;
    }
  }
  const ix = []; for (let i = 0; i < NA; i++) for (let k = 0; k < NR; k++) { const a = i * (NR + 1) + k, b = (i + 1) * (NR + 1) + k; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const nrm = new Float32Array(nv * 3);
  for (let t = 0; t < ix.length; t += 3) { const A = ix[t] * 3, B = ix[t + 1] * 3, C = ix[t + 2] * 3, ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2], vx = pos[C] - pos[A], vy = pos[C + 1] - pos[A + 1], vz = pos[C + 2] - pos[A + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const q of [A, B, C]) { nrm[q] += nx; nrm[q + 1] += ny; nrm[q + 2] += nz; } }
  // costura de atrás: mismas normales a los dos lados
  for (let k = 0; k <= NR; k++) { const a = k * 3, b = (NA * (NR + 1) + k) * 3; for (let c = 0; c < 3; c++) { const s = nrm[a + c] + nrm[b + c]; nrm[a + c] = s; nrm[b + c] = s; } }
  let out = 0; for (let k = 0; k < nv; k++) { const l = Math.hypot(nrm[k * 3], nrm[k * 3 + 1], nrm[k * 3 + 2]) || 1; nrm[k * 3] /= l; nrm[k * 3 + 1] /= l; nrm[k * 3 + 2] /= l; out += nrm[k * 3] * pos[k * 3] + nrm[k * 3 + 2] * (pos[k * 3 + 2] - zC); }
  if (out < 0) for (let k = 0; k < nrm.length; k++) nrm[k] = -nrm[k];
  return { pos, nrm, uvH, g, idx: ix, top: yTop + T0 * 0.7 };
}

// cabeza + pelo: una sola malla y una sola textura (la de la cabeza con una franja de hebras debajo)
export function withHair(base, hc) {
  const m = base.mesh, tex = base.tex, face = base.face;
  if (!face || hc.sex !== 'm') return { mesh: m, tex };
  const H = buildHair(m, face, hc), S = tex.width, H0 = tex.height, SH = Math.max(128, Math.round(S / 4)), k = H0 / (H0 + SH);
  const col = (base.info && base.info.color) || [62, 44, 33];
  const c = document.createElement('canvas'); c.width = S; c.height = H0 + SH; const x = c.getContext('2d'); x.drawImage(tex, 0, 0); x.drawImage(strip(S, SH, col), 0, H0);
  const n0 = m.pos.length / 3, n1 = H.pos.length / 3, cat = (a, b, n) => { const r = new Float32Array(a.length + b.length); r.set(a); r.set(b, a.length); return r; };
  const uvF = new Float32Array((n0 + n1) * 2); for (let i = 0; i < n0; i++) { uvF[i * 2] = m.uvF[i * 2]; uvF[i * 2 + 1] = m.uvF[i * 2 + 1] * k; }
  for (let i = 0; i < n1; i++) { uvF[(n0 + i) * 2] = H.uvH[i * 2]; uvF[(n0 + i) * 2 + 1] = (H0 + (0.01 + 0.98 * H.uvH[i * 2 + 1]) * SH) / (H0 + SH); }
  const idx = new Uint32Array(m.idx.length + H.idx.length); idx.set(m.idx); for (let t = 0; t < H.idx.length; t++) idx[m.idx.length + t] = H.idx[t] + n0;
  const col4 = m.col ? cat(m.col, new Float32Array(n1 * 4).fill(1)) : undefined;
  const mesh = { ...m, pos: cat(m.pos, H.pos), nrm: cat(m.nrm, H.nrm), uvF, uvS: cat(m.uvS, new Float32Array(n1 * 2)), g: cat(m.g, H.g), idx, col: col4, yTop: Math.max(m.yTop, H.top), hair: true };
  if (!col4) delete mesh.col;
  return { mesh, tex: c };
}
