// VISUALES 2 · CABEZA 3D DESDE UNA PLANTILLA REAL
// En vez de inventar el cráneo a partir de la silueta, se parte del escaneo de una cabeza de verdad (orejas, nuca, cuello y
// hombros: «Lee Perry-Smith» de Infinite-Realities, CC BY 3.0) y se deforma para que encaje con los 468 puntos de la cara de
// la foto: primero proporciones (ancho, profundidad, volumen del pelo según la silueta) y luego una deformación suave
// (funciones de base radial) que lleva cada rasgo de la plantilla al de la foto. La textura se hornea en las coordenadas de
// la plantilla: la foto de frente donde se ve, y en los lados, nuca y orejas la piel de la plantilla teñida con el tono de
// la foto (y el color del pelo arriba y detrás).
const BASE = 'lib/head/';
let tmplP = null;
export function loadTemplate() {
  return tmplP ||= (async () => {
    const [buf, img] = await Promise.all([fetch(BASE + 'head_template.bin').then(r => { if (!r.ok) throw new Error('No se pudo cargar la plantilla de cabeza'); return r.arrayBuffer(); }),
      fetch(BASE + 'skin.jpg').then(r => r.blob()).then(b => createImageBitmap(b))]);
    const h = new Uint32Array(buf, 0, 4), nv = h[0], ni = h[1], nl = h[2]; let o = 16;
    const f = n => { const a = new Float32Array(buf, o, n); o += n * 4; return a; };
    const pos = f(nv * 3), nrm = f(nv * 3), uv = f(nv * 2), lm = f(nl * 3), idx = new Uint16Array(buf, o, ni);
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    return { nv, pos, nrm, uv, lm, idx, skin: x.getImageData(0, 0, c.width, c.height), sw: c.width, sh: c.height };
  })().catch(e => { tmplP = null; throw e; });
}
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// puntos de control para la deformación: contorno de la cara y rasgos (ojos, cejas, nariz, boca), más uno de cada tres del resto
const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const FEAT = [33, 133, 159, 145, 362, 263, 386, 374, 70, 105, 107, 336, 334, 300, 1, 4, 5, 195, 6, 168, 98, 327, 2, 61, 291, 0, 17, 13, 14, 78, 308, 199, 175, 9, 151];
function controls() { const s = new Set([...OVAL, ...FEAT]); for (let i = 0; i < 468; i += 4) s.add(i); return [...s]; }
// sistema lineal denso (eliminación gaussiana con pivote), varias columnas a la vez
function solve(A, B, n, m) {
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r * n + c]) > Math.abs(A[p * n + c])) p = r;
    if (p !== c) { for (let k = 0; k < n; k++) { const t = A[c * n + k]; A[c * n + k] = A[p * n + k]; A[p * n + k] = t; } for (let k = 0; k < m; k++) { const t = B[c * m + k]; B[c * m + k] = B[p * m + k]; B[p * m + k] = t; } }
    const d = A[c * n + c] || 1e-12; for (let r = c + 1; r < n; r++) { const f = A[r * n + c] / d; if (!f) continue; for (let k = c; k < n; k++) A[r * n + k] -= f * A[c * n + k]; for (let k = 0; k < m; k++) B[r * m + k] -= f * B[c * m + k]; } }
  for (let c = n - 1; c >= 0; c--) { for (let k = 0; k < m; k++) { let s = B[c * m + k]; for (let r = c + 1; r < n; r++) s -= A[c * n + r] * B[r * m + k]; B[c * m + k] = s / (A[c * n + c] || 1e-12); } }
  return B;
}
function normals(pos, idx) { const n = new Float32Array(pos.length);
  for (let t = 0; t < idx.length; t += 3) { const A = idx[t] * 3, B = idx[t + 1] * 3, C = idx[t + 2] * 3;
    const ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2], vx = pos[C] - pos[A], vy = pos[C + 1] - pos[A + 1], vz = pos[C + 2] - pos[A + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const q of [A, B, C]) { n[q] += nx; n[q + 1] += ny; n[q + 2] += nz; } }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n; }

// face: 468 puntos de la foto en coordenadas de cara (x derecha, y arriba, z hacia la cámara; 1 = de la frente a la barbilla)
// F: análisis de la foto de frente (uv, silueta); S: perfil (opcional); cv: la foto de frente (lienzo)
export async function fitHead(face, F, S, cv, opt = {}, status = () => {}) {
  const T = await loadTemplate(); status('Ajustando una cabeza real a tu cara…');
  const L = i => [T.lm[i * 3], T.lm[i * 3 + 1], T.lm[i * 3 + 2]];
  // misma normalización que la cara de la foto: origen en el entrecejo (168), ojos a nivel, alto de la cara = 1
  const e1 = L(33), e2 = L(263), a = Math.atan2(e2[1] - e1[1], e2[0] - e1[0]), ca = Math.cos(a), sa = Math.sin(a), O = L(168), Ht = Math.hypot(L(10)[0] - L(152)[0], L(10)[1] - L(152)[1]), zN = L(1)[2];
  const norm = (x, y, z) => { const dx = x - O[0], dy = y - O[1]; return [(dx * ca + dy * sa) / Ht, (-dx * sa + dy * ca) / Ht, (z - zN) / Ht]; };
  const nv = T.nv, P = new Float32Array(nv * 3), TL = [];
  for (let k = 0; k < nv; k++) P.set(norm(T.pos[k * 3], T.pos[k * 3 + 1], T.pos[k * 3 + 2]), k * 3);
  for (let i = 0; i < 468; i++) TL.push(norm(...L(i)));
  // 1) proporciones: ancho de la cara y profundidad (la profundidad de una sola foto es poco fiable: se le hace medio caso)
  const wU = Math.abs(face[454][0] - face[234][0]), wT = Math.abs(TL[454][0] - TL[234][0]), sx = Math.max(0.82, Math.min(1.22, wU / wT));
  const dU = face[1][2] - (face[234][2] + face[454][2]) / 2, dT = TL[1][2] - (TL[234][2] + TL[454][2]) / 2;
  let sz = Math.max(0.88, Math.min(1.15, 1 + (dU / dT - 1) * 0.4));
  // con perfil: largo de la cabeza (frente → nuca) a la altura de las cejas medido en la silueta
  if (S) { const Y = face[9][1], r = S.top + (Y - S.yTop) / S.s, lenU = Math.abs(S.fc(r) - S.bc(r)) * S.sAbs; let z0 = 1e9, z1 = -1e9;
    for (let k = 0; k < nv; k++) if (Math.abs(P[k * 3 + 1] - Y) < 0.03) { z0 = Math.min(z0, P[k * 3 + 2]); z1 = Math.max(z1, P[k * 3 + 2]); }
    if (z1 > z0 && lenU > 0.3) sz = Math.max(0.8, Math.min(1.3, lenU / (z1 - z0))); }
  for (let k = 0; k < nv; k++) { P[k * 3] *= sx; P[k * 3 + 2] *= sz; }
  for (const p of TL) { p[0] *= sx; p[2] *= sz; }
  // 2) volumen del pelo: por encima de las cejas, el cráneo se ensancha (y sube) hasta la silueta de la foto
  const yBrow = face[9][1], yHair = face[10][1];
  if (F && F.inside) {
    const maskHW = Y => { if (!(F.inside(0, Y) > 0.5 || F.inside(0.06, Y) > 0.5 || F.inside(-0.06, Y) > 0.5)) return 0; let r = 0, l = 0; while (r < 1.6 && F.inside(r + 0.01, Y) > 0.5) r += 0.01; while (l > -1.6 && F.inside(l - 0.01, Y) > 0.5) l -= 0.01; return (r - l) / 2; };
    let tTop = -1e9; for (let k = 0; k < nv; k++) tTop = Math.max(tTop, P[k * 3 + 1]);
    let mTop = yHair; while (mTop < yHair + 1 && (F.inside(0, mTop + 0.01) > 0.5 || F.inside(0.08, mTop + 0.01) > 0.5 || F.inside(-0.08, mTop + 0.01) > 0.5)) mTop += 0.01;
    const ky = Math.max(1, Math.min(1.16, (mTop + 0.02 - yBrow) / Math.max(0.1, tTop - yBrow)));
    const NB = 40, fac = new Float32Array(NB);
    for (let b = 0; b < NB; b++) { const Y = yBrow + (tTop - yBrow) * (b + 0.5) / NB; let tw = 0; for (let k = 0; k < nv; k++) if (Math.abs(P[k * 3 + 1] - Y) < (tTop - yBrow) / NB) tw = Math.max(tw, Math.abs(P[k * 3]));
      const mw = maskHW(yBrow + (Y - yBrow) * ky); fac[b] = tw > 0.05 && mw > 0 ? Math.max(1, Math.min(1.12, mw / tw)) : 1; }
    { const m = [...fac].sort((a, b) => a - b)[NB >> 1]; for (let b = 0; b < NB; b++) fac[b] = m + (fac[b] - m) * 0.35; }   // un mismo crecimiento para todo el cráneo: el pelo suelto de la foto no debe abombar una franja
    for (let it = 0; it < 24; it++) { const t = Float32Array.from(fac); for (let b = 1; b < NB - 1; b++) fac[b] = (t[b - 1] + 2 * t[b] + t[b + 1]) / 4; }
    let zc = 0, zn = 0; for (let k = 0; k < nv; k++) if (Math.abs(P[k * 3 + 1] - yBrow) < 0.05) { zc += P[k * 3 + 2]; zn++; } zc = zn ? zc / zn : -0.5;
    for (let k = 0; k < nv; k++) { const y = P[k * 3 + 1], y0 = yBrow - 0.35 * sm(0.05, -0.35, P[k * 3 + 2] - zc); if (y <= y0) continue; const w = sm(y0, y0 + 0.6, y), b = Math.min(NB - 1, Math.max(0, Math.floor((y - yBrow) / (tTop - yBrow) * NB)));
      const f = 1 + (fac[b] - 1) * w, z = P[k * 3 + 2], back = sm(0.0, -0.25, z - zc + 0.15);   // la frente se queda; el pelo crece hacia los lados, arriba y atrás
      P[k * 3] *= f; P[k * 3 + 2] = zc + (z - zc) * (1 + (f - 1) * back); if (y > yBrow) P[k * 3 + 1] = yBrow + (y - yBrow) * (1 + (ky - 1) * sm(yBrow, yBrow + 0.3, y)); } }
  // 3) deformación suave: cada rasgo de la plantilla va al de la foto (la z de la foto vale la mitad)
  const C = controls(), n = C.length, sg = 0.2, K = new Float64Array(n * n), B = new Float64Array(n * 3);
  const phi = d2 => Math.exp(-d2 / (sg * sg));
  for (let i = 0; i < n; i++) { const p = TL[C[i]]; for (let j = 0; j < n; j++) { const q = TL[C[j]]; K[i * n + j] = phi((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2); } K[i * n + i] += 0.02;
    const f = face[C[i]]; B[i * 3] = f[0] - p[0]; B[i * 3 + 1] = f[1] - p[1]; B[i * 3 + 2] = (f[2] - p[2]) * 0.5; }
  const Wt = solve(K, B, n, 3);
  for (let k = 0; k < nv; k++) { const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2]; let dx = 0, dy = 0, dz = 0;
    for (let i = 0; i < n; i++) { const c = TL[C[i]], d2 = (x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2; if (d2 > 0.36) continue; const w = phi(d2); dx += w * Wt[i * 3]; dy += w * Wt[i * 3 + 1]; dz += w * Wt[i * 3 + 2]; }
    P[k * 3] = x + dx; P[k * 3 + 1] = y + dy; P[k * 3 + 2] = z + dz; }
  // 4) se recorta por debajo de los hombros (busto) y se recalculan las normales
  const yChin = face[152][1], yCut = yChin - (opt.neck ?? 0.95), keep = [];
  for (let t = 0; t < T.idx.length; t += 3) { const a = T.idx[t], b = T.idx[t + 1], c = T.idx[t + 2]; if (Math.max(P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1]) > yCut) keep.push(a, b, c); }
  const idx = new Uint32Array(keep), nrm = normals(P, idx);
  let yTop = -1e9, yBot = 1e9, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const v of idx) { const y = P[v * 3 + 1]; yTop = Math.max(yTop, y); yBot = Math.min(yBot, y); x0 = Math.min(x0, P[v * 3]); x1 = Math.max(x1, P[v * 3]); z0 = Math.min(z0, P[v * 3 + 2]); z1 = Math.max(z1, P[v * 3 + 2]); }
  // 5) textura horneada en las coordenadas de la plantilla
  status('Pintando la piel y el pelo…');
  const tex = bake(T, P, nrm, idx, face, F, cv);
  const g = new Float32Array(nv * 3); for (let k = 0; k < nv; k++) g.set([Math.atan2(P[k * 3], P[k * 3 + 2]) / 6.2832 + 0.5, (yTop - P[k * 3 + 1]) / (yTop - yBot), 1], k * 3);
  const avg = (i, j) => [(face[i][0] + face[j][0]) / 2, (face[i][1] + face[j][1]) / 2, (face[i][2] + face[j][2]) / 2];
  let zm = 0, zk = 0; for (let k = 0; k < nv; k++) if (Math.abs(P[k * 3 + 1] - yBrow) < 0.05) { zm += P[k * 3 + 2]; zk++; }
  return { mesh: { pos: P, nrm, uvF: new Float32Array(T.uv), uvS: new Float32Array(nv * 2), g, idx, yTop, yBot, yChin, eyes: [avg(33, 133), avg(362, 263)],
      pivot: [0, (yTop + yChin) / 2, zk ? zm / zk * 0.5 : -0.4], gAsp: Math.PI * Math.max(x1 - x0, z1 - z0) / Math.max(1e-6, yTop - yBot) * 0.8, template: true }, tex };
}
// color medio de la foto alrededor de unos puntos de la cara
function photoMean(px, W, H, F, face, ids, r = 0.03) { let s = [0, 0, 0], n = 0;
  for (const i of ids) for (let dy = -r; dy <= r; dy += r / 2) for (let dx = -r; dx <= r; dx += r / 2) { const [u, v] = F.uv(face[i][0] + dx, face[i][1] + dy), x = Math.round(u * (W - 1)), y = Math.round(v * (H - 1));
    if (x < 0 || y < 0 || x >= W || y >= H) continue; const o = (y * W + x) * 4; s[0] += px[o]; s[1] += px[o + 1]; s[2] += px[o + 2]; n++; }
  return n ? s.map(v => v / n) : [190, 150, 130]; }
const med = a => a.length ? a.sort((p, q) => p - q)[a.length >> 1] : 170;
function bake(T, P, N, idx, face, F, cv) {
  const S = T.sw, img = new ImageData(S, S), out = img.data, skin = T.skin.data, nv = T.nv;
  const W = cv.width, H = cv.height, ph = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
  // tono de piel: mejillas y frente de la foto frente a las mismas zonas de la plantilla
  const sP = photoMean(ph, W, H, F, face, [50, 280, 205, 425, 151]);
  const tc = [[], [], []]; for (let k = 0; k < nv; k++) { const y = P[k * 3 + 1], x = P[k * 3], z = P[k * 3 + 2]; if (y < face[1][1] - 0.05 || y > face[9][1] || Math.abs(x) < 0.12 || Math.abs(x) > 0.3 || z < -0.25) continue;
    const u = T.uv[k * 2], v = T.uv[k * 2 + 1], o = (Math.min(S - 1, Math.floor(v * S)) * S + Math.min(S - 1, Math.floor(u * S))) * 4; for (let c = 0; c < 3; c++) tc[c].push(skin[o + c]); }
  const sT = tc.map(med);
  const tint = sP.map((v, i) => { const k = Math.max(0.3, Math.min(2.2, v / Math.max(1, sT[i]))); return 1 + (k - 1) * 0.9; });
  // color del pelo: justo por encima de la frente (si la foto no lo tiene, el de la piel)
  // color del pelo: entre la frente y lo alto de la silueta, los píxeles que no son piel (si casi todo es piel: calvo o rapado)
  let hair = sP.map(v => v * 0.8), bald = true; { const hs = [[], [], []]; let tot = 0;
    for (let dy = 0.03; dy <= 0.4; dy += 0.025) for (let dx = -0.3; dx <= 0.3; dx += 0.04) { const X = dx, Y = face[10][1] + dy; if (F.inside && F.inside(X, Y) < 0.6) continue; const [u, v] = F.uv(X, Y), x = Math.round(u * (W - 1)), y = Math.round(v * (H - 1));
      if (x < 0 || y < 0 || x >= W || y >= H) continue; const o = (y * W + x) * 4; tot++; if (Math.hypot(ph[o] - sP[0], ph[o + 1] - sP[1], ph[o + 2] - sP[2]) < 45) continue; { const lu = (ph[o] + ph[o + 1] + ph[o + 2]) / Math.max(1, sP[0] + sP[1] + sP[2]); if (lu > 0.6 && Math.hypot(ph[o] / lu - sP[0], ph[o + 1] / lu - sP[1], ph[o + 2] / lu - sP[2]) < 40) continue; }   /* la frente en sombra o con brillo no es pelo */ for (let c = 0; c < 3; c++) hs[c].push(ph[o + c]); }
    if (hs[0].length >= 6 && hs[0].length >= tot * 0.25) { hair = hs.map(med); bald = false; } }
  let cloth = null; { const cs = [[], [], []]; for (let dy = 0.45; dy <= 0.75; dy += 0.05) for (let dx = -0.35; dx <= 0.35; dx += 0.07) { const X = dx, Y = face[152][1] - dy; if (F.inside && F.inside(X, Y) < 0.6) continue;
      const [u, v] = F.uv(X, Y), x = Math.round(u * (W - 1)), y = Math.round(v * (H - 1)); if (x < 0 || y < 0 || x >= W || y >= H) continue; const o = (y * W + x) * 4; for (let c = 0; c < 3; c++) cs[c].push(ph[o + c]); }
    if (cs[0].length > 6) cloth = cs.map(med); }
  // profundidad vista de frente (para no pintar con la foto lo que queda tapado, p. ej. detrás de las orejas)
  const ZR = 256; let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9; for (const v of idx) { bx0 = Math.min(bx0, P[v * 3]); bx1 = Math.max(bx1, P[v * 3]); by0 = Math.min(by0, P[v * 3 + 1]); by1 = Math.max(by1, P[v * 3 + 1]); }
  const zb = new Float32Array(ZR * ZR).fill(-1e9), gx = x => (x - bx0) / (bx1 - bx0) * (ZR - 1), gy = y => (by1 - y) / (by1 - by0) * (ZR - 1);
  for (let t = 0; t < idx.length; t += 3) { const A = idx[t] * 3, Bq = idx[t + 1] * 3, Cq = idx[t + 2] * 3, ax = gx(P[A]), ay = gy(P[A + 1]), bx = gx(P[Bq]), by = gy(P[Bq + 1]), cx = gx(P[Cq]), cy = gy(P[Cq + 1]);
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(den) < 1e-9) continue;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(ZR - 1, Math.ceil(Math.max(ay, by, cy))); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(ZR - 1, Math.ceil(Math.max(ax, bx, cx))); x++) {
      const l1 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / den, l2 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / den, l3 = 1 - l1 - l2; if (l1 < -0.01 || l2 < -0.01 || l3 < -0.01) continue;
      const z = l1 * P[A + 2] + l2 * P[Bq + 2] + l3 * P[Cq + 2], i = y * ZR + x; if (z > zb[i]) zb[i] = z; } }
  const zAt = (x, y) => { const xi = Math.round(gx(x)), yi = Math.round(gy(y)); return xi < 0 || yi < 0 || xi >= ZR || yi >= ZR ? -1e9 : zb[yi * ZR + xi]; };
  const yHair = face[10][1] - 0.03, yNape = face[13][1] - 0.06, zEar = (face[234][2] + face[454][2]) / 2 - 0.05, zTemp = (face[54][2] + face[284][2]) / 2 + 0.02, yPat = (face[33][1] + face[263][1]) / 2 - 0.02, yNeck = face[152][1] - 0.3;
  const hash = (x, y) => { const s2 = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s2 - Math.floor(s2); };
  const vn = a => { const i = Math.floor(a), f = a - i, w = f * f * (3 - 2 * f); return hash(i, 3) * (1 - w) + hash(i + 1, 3) * w; };
  let oy = 0, oz = zEar, om = -1; for (const v of idx) { const y = P[v * 3 + 1], x = Math.abs(P[v * 3]); if (y < yPat + 0.1 && y > yPat - 0.4 && x > om && P[v * 3 + 2] < zEar + 0.15) { om = x; oy = y; oz = P[v * 3 + 2]; } } oy -= 0.05; oz += 0.03;   // centro de la oreja: lo que más sobresale a los lados
  const done = new Uint8Array(S * S), uv = T.uv;
  for (let t = 0; t < idx.length; t += 3) {
    const ia = idx[t], ib = idx[t + 1], ic = idx[t + 2], ax = uv[ia * 2] * S, ay = uv[ia * 2 + 1] * S, bx = uv[ib * 2] * S, by = uv[ib * 2 + 1] * S, cx = uv[ic * 2] * S, cy = uv[ic * 2 + 1] * S;
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(den) < 1e-9) continue;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(S - 1, Math.ceil(Math.max(ay, by, cy))); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(S - 1, Math.ceil(Math.max(ax, bx, cx))); x++) {
      const px = x + 0.5, py = y + 0.5, l1 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den, l2 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den, l3 = 1 - l1 - l2;
      if (l1 < -0.02 || l2 < -0.02 || l3 < -0.02) continue;
      const X = l1 * P[ia * 3] + l2 * P[ib * 3] + l3 * P[ic * 3], Y = l1 * P[ia * 3 + 1] + l2 * P[ib * 3 + 1] + l3 * P[ic * 3 + 1], Z = l1 * P[ia * 3 + 2] + l2 * P[ib * 3 + 2] + l3 * P[ic * 3 + 2];
      let nz = l1 * N[ia * 3 + 2] + l2 * N[ib * 3 + 2] + l3 * N[ic * 3 + 2];
      const o = (y * S + x) * 4;
      let pelo = 0;   // piel de la plantilla teñida + pelo arriba y en la nuca
      // (de la piel de la plantilla solo queda un resto de textura: su barba y sus manchas no son de la persona de la foto)
      const pk = 0.2; let r = (sT[0] + (skin[o] - sT[0]) * pk) * tint[0], gg = (sT[1] + (skin[o + 1] - sT[1]) * pk) * tint[1], b = (sT[2] + (skin[o + 2] - sT[2]) * pk) * tint[2];
      if (!bald) { // nacimiento del pelo: de la frente baja por la sien hasta la patilla, rodea la oreja y cae hacia la nuca; el borde, irregular
        const aS = sm(zTemp, zEar + 0.03, Z), bN = sm(zEar - 0.1, zEar - 0.34, Z), yL = yHair + (yPat - yHair) * Math.pow(aS, 1.4) * (1 - bN) + (yNape + 0.03 - yHair) * bN, nb = 0.05 * (hash(x >> 2, y >> 2) - 0.5) + 0.025 * Math.sin(X * 23 + Z * 17); let hw = sm(yL - 0.07, yL + 0.06, Y + nb); hw *= sm(0.8, 1.15, Math.hypot((Y - oy) / 0.175, (Z - oz) / 0.105));   // las orejas, sin pelo

        if (hw > 0) { pelo = hw; const an = Math.atan2(X, Z - zEar) * 26 + Y * 5, st = 0.62 + 0.2 * hash(x >> 1, y) * hash(x, y >> 2) + 0.1 * hash(x >> 3, y >> 3) + 0.17 * vn(an * 2.1 + 1.3 * vn(Y * 7 + 40)) + 0.13 * vn(an * 5.3 + 1.7 * vn(Y * 11 + an * 0.3 + 80) + 9);   // mechones peinados hacia atrás
           r += (hair[0] * st - r) * hw; gg += (hair[1] * st - gg) * hw; b += (hair[2] * st - b) * hw; } }
      // ropa en los hombros (el color del pecho de la foto, con la luz de la plantilla)
      if (cloth) { const cw = sm(yNeck, yNeck - 0.12, Y); if (cw > 0) { const lum = 0.7 + 0.6 * (skin[o] + skin[o + 1] + skin[o + 2]) / 765; r += (cloth[0] * lum - r) * cw; gg += (cloth[1] * lum - gg) * cw; b += (cloth[2] * lum - b) * cw; } }
      // foto de frente donde se ve
      const vis = Z >= zAt(X, Y) - 0.025 ? 1 : 0, inM = F.inside ? sm(0.35, 0.65, F.inside(X, Y)) : 1, under = sm(face[152][1] - 0.05, face[152][1] - 0.25, Y), wp = sm(0.3 + 0.35 * under, 0.68 + 0.25 * under, nz) * vis * inM;
      if (wp > 0.002) { const [u, v] = F.uv(X, Y), fx = u * (W - 1), fy = v * (H - 1);
        if (fx >= 0 && fy >= 0 && fx < W - 1 && fy < H - 1) { const x0 = Math.floor(fx), y0 = Math.floor(fy), ax2 = fx - x0, ay2 = fy - y0, q = (y0 * W + x0) * 4;
          const s = c => (ph[q + c] * (1 - ax2) + ph[q + 4 + c] * ax2) * (1 - ay2) + (ph[q + W * 4 + c] * (1 - ax2) + ph[q + W * 4 + 4 + c] * ax2) * ay2;
          // el borde de la foto se funde (si la foto corta la cabeza no queda una raya) y, por debajo de la mandíbula, solo entra lo que tiene color de piel
          const m = Math.min(fx, W - 1 - fx, fy, H - 1 - fy) / Math.max(W, H), c0 = s(0), c1 = s(1), c2 = s(2), lu = (c0 + c1 + c2) / Math.max(1, sP[0] + sP[1] + sP[2]), dc = Math.hypot(c0 / Math.max(lu, 0.05) - sP[0], c1 / Math.max(lu, 0.05) - sP[1], c2 / Math.max(lu, 0.05) - sP[2]);
          const ck = sm(face[152][1] + 0.02, face[152][1] - 0.08, Y) * sm(yNeck - 0.2, yNeck, Y), okp = sm(0.45, 0.75, lu) * sm(80, 45, dc), w2 = wp * sm(0, 0.07, m) * (1 - ck * (1 - okp));
          r += (c0 - r) * w2; gg += (c1 - gg) * w2; b += (c2 - b) * w2; } }
      out[o] = Math.min(255, r); out[o + 1] = Math.min(255, gg); out[o + 2] = Math.min(255, b); out[o + 3] = 255 - Math.round(95 * pelo); done[y * S + x] = 1;   // alfa: dónde hay pelo (no brilla como la piel)
    }
  }
  // rellena los huecos entre islas de la textura (evita costuras oscuras al filtrar)
  for (let it = 0; it < 6; it++) { const add = [];
    for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { const i = y * S + x; if (done[i]) continue; let r = 0, g2 = 0, b = 0, n = 0;
      for (const j of [i - 1, i + 1, i - S, i + S]) if (done[j]) { r += out[j * 4]; g2 += out[j * 4 + 1]; b += out[j * 4 + 2]; n++; } if (n) add.push(i, r / n, g2 / n, b / n); }
    for (let k = 0; k < add.length; k += 4) { const o = add[k] * 4; out[o] = add[k + 1]; out[o + 1] = add[k + 2]; out[o + 2] = add[k + 3]; out[o + 3] = 255; done[add[k]] = 1; } }
  const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d').putImageData(img, 0, 0); return c;
}

// cabeza genérica (sin foto): la plantilla tal cual, normalizada como las demás, con su propia piel
export async function genericHead() {
  const T = await loadTemplate(); const L = i => [T.lm[i * 3], T.lm[i * 3 + 1], T.lm[i * 3 + 2]];
  const e1 = L(33), e2 = L(263), a = Math.atan2(e2[1] - e1[1], e2[0] - e1[0]), ca = Math.cos(a), sa = Math.sin(a), O = L(168), Ht = Math.hypot(L(10)[0] - L(152)[0], L(10)[1] - L(152)[1]), zN = L(1)[2];
  const norm = (x, y, z) => { const dx = x - O[0], dy = y - O[1]; return [(dx * ca + dy * sa) / Ht, (-dx * sa + dy * ca) / Ht, (z - zN) / Ht]; };
  const nv = T.nv, P = new Float32Array(nv * 3); for (let k = 0; k < nv; k++) P.set(norm(T.pos[k * 3], T.pos[k * 3 + 1], T.pos[k * 3 + 2]), k * 3);
  const face = []; for (let i = 0; i < 468; i++) face.push(norm(...L(i)));
  const yChin = face[152][1], yCut = yChin - 0.95, keep = [];
  for (let t = 0; t < T.idx.length; t += 3) { const a2 = T.idx[t], b = T.idx[t + 1], c = T.idx[t + 2]; if (Math.max(P[a2 * 3 + 1], P[b * 3 + 1], P[c * 3 + 1]) > yCut) keep.push(a2, b, c); }
  const idx = new Uint32Array(keep), nrm = normals(P, idx); let yTop = -1e9, yBot = 1e9; for (const v of idx) { yTop = Math.max(yTop, P[v * 3 + 1]); yBot = Math.min(yBot, P[v * 3 + 1]); }
  const g = new Float32Array(nv * 3); for (let k = 0; k < nv; k++) g.set([Math.atan2(P[k * 3], P[k * 3 + 2]) / 6.2832 + 0.5, (yTop - P[k * 3 + 1]) / (yTop - yBot), 1], k * 3);
  const c = document.createElement('canvas'); c.width = T.sw; c.height = T.sh; c.getContext('2d').putImageData(T.skin, 0, 0);
  const avg = (i, j) => [(face[i][0] + face[j][0]) / 2, (face[i][1] + face[j][1]) / 2, (face[i][2] + face[j][2]) / 2];
  return { mesh: { pos: P, nrm, uvF: new Float32Array(T.uv), uvS: new Float32Array(nv * 2), g, idx, yTop, yBot, yChin, eyes: [avg(33, 133), avg(362, 263)], pivot: [0, (yTop + yChin) / 2, -0.4], gAsp: 2.2, template: true }, tex: c, face };
}
