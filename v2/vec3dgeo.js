// VISUALES 2 · VECTOR 3D · GEOMETRÍA (sin DOM ni WebGL: corre en un Worker y también en el hilo principal).
// Convierte cualquier malla en partículas vectoriales colocadas de forma exacta sobre su superficie:
//  · LÁMINAS: el modelo se corta con planos paralelos (o con un campo curvado) y cada corte se encadena en polilíneas,
//    que se rompen en las aristas y se reparten en tramos iguales por longitud de arco.
//  · TESELAS: filas a distancia constante medida SOBRE la superficie (avance de frente de ondas) y piezas al tresbolillo.
//  · PUNTOS: la misma rejilla, más apretada cerca de las púas, que se reparten sin tocarse (disco de Poisson).
// Cada partícula: p0, fila · p1, longitud de arco · uv0, uv1 · ancho, púa, azar, largo del tramo · n0, n1, transversal, color.
export const STRIDE = 80;
const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function h3(x, y, z) { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h3(i, j, k), h3(i + 1, j, k), u), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w) * 2 - 1; }

export function normalsOf(pos, idx) { const n = new Float32Array(pos.length);
  for (let t = 0; t < idx.length; t += 3) { const A = idx[t] * 3, B = idx[t + 1] * 3, C = idx[t + 2] * 3;
    const ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2], vx = pos[C] - pos[A], vy = pos[C + 1] - pos[A + 1], vz = pos[C + 2] - pos[A + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const q of [A, B, C]) { n[q] += nx; n[q + 1] += ny; n[q + 2] += nz; } }
  for (let i = 0; i < n.length; i += 3) { const l = len3(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n; }

// centra y escala: el modelo cabe en una esfera de radio 1,25 (fit: solo mira la altura y el ancho visibles)
export function normalize(m) {
  const p = m.pos; const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < p.length; i += 3) for (let c = 0; c < 3; c++) { const v = p[i + c]; if (v < mn[c]) mn[c] = v; if (v > mx[c]) mx[c] = v; }
  const c = mn.map((v, k) => (v + mx[k]) / 2); let r = 0; for (let i = 0; i < p.length; i += 3) r = Math.max(r, len3(p[i] - c[0], (p[i + 1] - c[1]), p[i + 2] - c[2]));
  const s = 1.25 / (r || 1), q = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) q[i + k] = (p[i + k] - c[k]) * s;
  return { ...m, pos: q, box: [mn.map((v, k) => (v - c[k]) * s), mx.map((v, k) => (v - c[k]) * s)] };
}
// suelda los vértices que están en el mismo sitio (para saber qué triángulos se tocan aunque la malla venga partida por UV)
function weld(pos, eps = 2e-4) { const n = pos.length / 3, id = new Uint32Array(n), map = new Map(), q = 1 / eps; let k = 0; const rep = [];
  for (let i = 0; i < n; i++) { const key = (Math.round(pos[i * 3] * q) + 20000) * 1600000000 + (Math.round(pos[i * 3 + 1] * q) + 20000) * 40000 + Math.round(pos[i * 3 + 2] * q) + 20000;
    let v = map.get(key); if (v === undefined) { v = k++; map.set(key, v); rep.push(i); } id[i] = v; }
  return { id, n: k, rep }; }
// subdivide (sin abrir grietas) hasta que ningún lado pase de L: malla fina para las púas y las distancias
function refine(m, L, maxTri) {
  let { pos, nrm, uv, idx, col } = m; pos = Array.from(pos); nrm = Array.from(nrm); uv = Array.from(uv); idx = Array.from(idx); col = col ? Array.from(col) : null;
  for (let it = 0; it < 7; it++) { const mid = new Map(), out = []; let any = false;
    const L2 = L * L, long = (a, b) => { const x = pos[a * 3] - pos[b * 3], y = pos[a * 3 + 1] - pos[b * 3 + 1], z = pos[a * 3 + 2] - pos[b * 3 + 2]; return x * x + y * y + z * z > L2; };
    // la decisión depende solo de las posiciones, así las dos caras de una arista partida por UV se cortan igual
    const cut = (a, b) => { const k = a < b ? a * 16777216 + b : b * 16777216 + a; let v = mid.get(k); if (v !== undefined) return v; v = pos.length / 3; mid.set(k, v);
      for (let c = 0; c < 3; c++) pos.push((pos[a * 3 + c] + pos[b * 3 + c]) / 2); const n = [0, 1, 2].map(c => nrm[a * 3 + c] + nrm[b * 3 + c]), l = len3(...n) || 1; nrm.push(n[0] / l, n[1] / l, n[2] / l);
      uv.push((uv[a * 2] + uv[b * 2]) / 2, (uv[a * 2 + 1] + uv[b * 2 + 1]) / 2); if (col) for (let c = 0; c < 4; c++) col.push((col[a * 4 + c] + col[b * 4 + c]) / 2); return v; };
    for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2], e0 = long(a, b), e1 = long(b, c), e2 = long(c, a), n = e0 + e1 + e2;
      if (!n) { out.push(a, b, c); continue; } any = true;
      if (n === 3) { const x = cut(a, b), y = cut(b, c), z = cut(c, a); out.push(a, x, z, x, b, y, z, y, c, x, y, z); }
      else if (n === 1) { if (e0) { const x = cut(a, b); out.push(a, x, c, x, b, c); } else if (e1) { const x = cut(b, c); out.push(a, b, x, a, x, c); } else { const x = cut(c, a); out.push(a, b, x, x, b, c); } }
      else { if (!e0) { const y = cut(b, c), z = cut(c, a); out.push(a, b, y, a, y, z, z, y, c); } else if (!e1) { const x = cut(a, b), z = cut(c, a); out.push(b, c, z, b, z, x, x, z, a); } else { const x = cut(a, b), y = cut(b, c); out.push(c, a, x, c, x, y, y, x, b); } } }
    idx = out; if (!any || idx.length / 3 > maxTri) break; }
  return { ...m, pos: new Float32Array(pos), nrm: new Float32Array(nrm), uv: new Float32Array(uv), idx: new Uint32Array(idx), col: col ? new Float32Array(col) : null };
}
// distancia medida sobre la superficie desde unos puntos de partida (avance rápido de frente, Kimmel y Sethian)
function geodesic(pos, W, idx, src) {
  const n = W.n, rep = W.rep, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) P[i * 3 + c] = pos[rep[i] * 3 + c];
  const T = idx.length / 3, cnt = new Uint32Array(n + 1), tri = new Uint32Array(T * 3); for (let t = 0; t < T * 3; t++) tri[t] = W.id[idx[t]];
  for (let t = 0; t < T * 3; t++) cnt[tri[t] + 1]++; for (let i = 0; i < n; i++) cnt[i + 1] += cnt[i]; const at = cnt.slice(), adj = new Uint32Array(T * 3); for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) adj[at[tri[t * 3 + k]]++] = t;
  const D = new Float32Array(n).fill(1e9), done = new Uint8Array(n), hk = [], hv = [];
  const push = (d, v) => { let i = hk.length; hk.push(d); hv.push(v); while (i) { const p = (i - 1) >> 1; if (hk[p] <= d) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = d; hv[i] = v; };
  const pop = () => { const v = hv[0], d = hk.pop(), w = hv.pop(), m = hk.length; if (m) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= m) break; if (c + 1 < m && hk[c + 1] < hk[c]) c++; if (hk[c] >= d) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = d; hv[i] = w; } return v; };
  const dist = (a, b) => len3(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
  const upd = (a, b, c) => { // c desde el lado a-b, ya fijados
    const ax = P[a * 3] - P[c * 3], ay = P[a * 3 + 1] - P[c * 3 + 1], az = P[a * 3 + 2] - P[c * 3 + 2], bx = P[b * 3] - P[c * 3], by = P[b * 3 + 1] - P[c * 3 + 1], bz = P[b * 3 + 2] - P[c * 3 + 2];
    const aa = ax * ax + ay * ay + az * az, bb = bx * bx + by * by + bz * bz, ab = ax * bx + ay * by + az * bz, det = aa * bb - ab * ab, da = D[a], db = D[b]; let r = Math.min(da + Math.sqrt(aa), db + Math.sqrt(bb));
    if (det > 1e-14) { const i00 = bb / det, i01 = -ab / det, i11 = aa / det, A = i00 + 2 * i01 + i11, B = da * (i00 + i01) + db * (i01 + i11), C = da * da * i00 + 2 * da * db * i01 + db * db * i11 - 1, q = B * B - A * C;
      if (q > 0) { const p = (B + Math.sqrt(q)) / A, u = da - p, v = db - p; if (i00 * u + i01 * v < 0 && i01 * u + i11 * v < 0) r = Math.min(r, p); } } return r; };
  const run = () => { while (hk.length) { const v = pop(); if (done[v]) continue; done[v] = 1;
    for (let q = cnt[v]; q < cnt[v + 1]; q++) { const t = adj[q] * 3, k = tri[t] === v ? 0 : tri[t + 1] === v ? 1 : 2, x = tri[t + (k + 1) % 3], y = tri[t + (k + 2) % 3];
      for (const [e, f] of [[x, y], [y, x]]) if (!done[e]) { const d = done[f] ? upd(v, f, e) : D[v] + dist(v, e); if (d < D[e]) { D[e] = d; push(d, e); } } } } };
  for (const s of src) { const v = W.id[s]; D[v] = 0; push(0, v); } run();
  // piezas sueltas (otra malla dentro del mismo modelo): empiezan por su punto más alto con la distancia en línea recta
  for (let i = 0; i < n; i++) if (!done[i]) { let b = i; const st = [i], seen = new Set([i]); while (st.length) { const v = st.pop(); if (P[v * 3 + 1] > P[b * 3 + 1]) b = v; for (let q = cnt[v]; q < cnt[v + 1]; q++) for (let k = 0; k < 3; k++) { const w = tri[adj[q] * 3 + k]; if (!seen.has(w)) { seen.add(w); st.push(w); } } }
    D[b] = Math.abs(P[b * 3 + 1] - P[W.id[src[0]] * 3 + 1]); push(D[b], b); run(); }
  const out = new Float32Array(pos.length / 3); for (let i = 0; i < out.length; i++) out[i] = D[W.id[i]]; return out;
}

// o: { style: 0 láminas | 1 teselas | 2 puntos, rows, dir, warp, aspect, spikes, spikeR, zone, seed, max }
export function buildVec(mesh, o) {
  const rand = rng((o.seed || 1) + 17); let m = { ...mesh, idx: mesh.idx instanceof Uint32Array ? mesh.idx : new Uint32Array(mesh.idx) };
  { const u = new Int32Array(m.pos.length / 3).fill(-1); let n = 0; for (const i of m.idx) if (u[i] < 0) u[i] = n++; if (n < u.length) { const g = (a, k) => { if (!a) return null; const b = new Float32Array(n * k); for (let i = 0; i < u.length; i++) if (u[i] >= 0) for (let c = 0; c < k; c++) b[u[i] * k + c] = a[i * k + c]; return b; }; m = { ...m, pos: g(m.pos, 3), nrm: g(m.nrm, 3), uv: g(m.uv, 2), col: g(m.col, 4), idx: m.idx.map(i => u[i]) }; } }
  if (!m.nrm) m.nrm = normalsOf(m.pos, m.idx); if (!m.uv) m.uv = new Float32Array(m.pos.length / 3 * 2);
  m = normalize(m); const H = m.box[1][1] - m.box[0][1], rows = Math.max(4, Math.round(o.rows)), style = o.style | 0, smooth = !m.flat;
  let dh = H / rows;
  const fine = style === 2 || (style === 1 && smooth); if (fine) m = refine(m, style === 2 ? 0.034 : 0.06, 170000);
  const { pos, nrm, uv, idx, col } = m, nv = pos.length / 3, T = idx.length / 3, W = weld(pos);

  // ---------- púas: centros repartidos (Poisson) en la zona elegida
  let spk = null, spkId = null; const R = o.spikeR || 0.13;
  if (style === 2 && o.spikes > 0) { const ord = Uint32Array.from({ length: nv }, (_, i) => i); for (let i = nv - 1; i > 0; i--) { const j = (rand() * (i + 1)) | 0, t = ord[i]; ord[i] = ord[j]; ord[j] = t; }
    const C = [], dmin = R * 1.55, z0 = o.zone ?? 0.5, yLow = m.box[0][1] + H * 0.2;
    for (const v of ord) { if (C.length >= Math.min(120, o.spikes)) break; const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], nz = nrm[v * 3 + 2];
      // zona: 0 = solo la nuca, 1 = todo el modelo. La cara queda libre y el borde de la zona es irregular
      const k = -nz * 0.75 - z * 0.45 + vnoise(x * 3 + 5, y * 3, z * 3) * 0.28 + (z0 * 2.4 - 0.95); if (k < 0 || y < yLow) continue;
      let ok = true; for (const c of C) if (len3(c.x - x, c.y - y, c.z - z) < dmin) { ok = false; break; } if (!ok) continue;
      const nx = nrm[v * 3], ny = nrm[v * 3 + 1]; let dx = nx * 0.5, dy = ny * 0.28 - 0.04, dz = nz * 0.5 - 0.62; const l = len3(dx, dy, dz) || 1; C.push({ x, y, z, dx: dx / l, dy: dy / l, dz: dz / l, h: (0.55 + 0.75 * rand()) * Math.min(1, 0.45 + k * 2.2), r: R * (0.8 + 0.4 * rand()) }); }
    spk = new Float32Array(Math.max(1, C.length) * 8); C.forEach((c, i) => spk.set([c.x, c.y, c.z, c.h, c.dx, c.dy, c.dz, c.r], i * 8)); spk.n = C.length;
    spkId = new Float32Array(nv).fill(-1); for (let i = 0; i < nv; i++) { let b = 1e9; for (let k = 0; k < C.length; k++) { const c = C[k], d = len3(c.x - pos[i * 3], c.y - pos[i * 3 + 1], c.z - pos[i * 3 + 2]) / c.r; if (d < b) { b = d; spkId[i] = k; } } if (b > 1.6) spkId[i] = -1; } }
  const spikeAt = (x, y, z) => { if (!spk || !spk.n) return [-1, 9]; let b = 9, k = -1; for (let i = 0; i < spk.n; i++) { const d = len3(spk[i * 8] - x, spk[i * 8 + 1] - y, spk[i * 8 + 2] - z) / spk[i * 8 + 7]; if (d < b) { b = d; k = i; } } return b < 1.25 ? [k, b] : [-1, 9]; };

  // ---------- campo que se corta: a qué «altura» está cada vértice según la cara (planos) o la superficie (geodésica)
  const dir = o.dir | 0, warp = o.warp || 0, wn = (x, y, z) => warp ? warp * (0.16 * vnoise(x * 1.5 + 3, y * 1.5, z * 1.5 + 8) + 0.05 * vnoise(x * 4, y * 4 + 9, z * 4)) : 0;
  const AX = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0.5, 0.78, -0.38], [-0.5, 0.78, 0.38]].map(a => { const l = len3(...a); return a.map(v => v / l); });
  // qué eje corta cada triángulo: 0 horizontal, 1 x, 2 z, 3 y 4 diagonales
  const axisOf = (nx, ny, nz) => { const roof = Math.abs(ny) > 0.3, sx = Math.abs(nx) > Math.abs(nz);
    if (dir === 0) return Math.abs(ny) > 0.93 ? (smooth ? 0 : 1) : 0;
    if (dir === 1) return smooth ? 1 : roof && Math.abs(ny) < 0.93 ? (sx ? 2 : 1) : sx ? 2 : 1;
    if (dir === 2) return smooth ? 3 : sx ? 4 : 3;
    if (dir === 3) return smooth ? (nx + nz > 0 ? 0 : 1) : roof ? 0 : sx ? 0 : 1;
    return smooth ? 0 : roof ? 0 : sx ? 0 : 3; };
  let geo = null; if (style === 1 && smooth) { let b = 0; for (let i = 1; i < nv; i++) if (pos[i * 3 + 1] > pos[b * 3 + 1]) b = i; geo = geodesic(pos, W, idx, [b]); let mxg = 0; for (let i = 0; i < nv; i++) if (geo[i] < 1e8) mxg = Math.max(mxg, geo[i]); dh = mxg / (rows * 1.45); }
  const F = [0, 1, 2].map(() => 0), seg = new Map(), keyOf = new Map(); let nKey = 0;
  const ekey = (a, b) => { const k = a < b ? a * 33554432 + b : b * 33554432 + a; let v = keyOf.get(k); if (v === undefined) { v = nKey++; keyOf.set(k, v); } return v; };
  // cada corte de un triángulo: dos extremos [clave, x,y,z, nx,ny,nz, u,v, r,g,b]
  const ends = new Map(), S = []; const off = 0.37;
  for (let t = 0; t < T; t++) { const i = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]];
    const ax = pos[i[1] * 3] - pos[i[0] * 3], ay = pos[i[1] * 3 + 1] - pos[i[0] * 3 + 1], az = pos[i[1] * 3 + 2] - pos[i[0] * 3 + 2], bx = pos[i[2] * 3] - pos[i[0] * 3], by = pos[i[2] * 3 + 1] - pos[i[0] * 3 + 1], bz = pos[i[2] * 3 + 2] - pos[i[0] * 3 + 2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const nl = len3(nx, ny, nz); if (nl < 1e-12) continue; nx /= nl; ny /= nl; nz /= nl;
    const A = geo ? 9 : axisOf(nx, ny, nz), a = AX[A] || AX[0];
    for (let k = 0; k < 3; k++) { const p = i[k] * 3; F[k] = geo ? geo[i[k]] : pos[p] * a[0] + pos[p + 1] * a[1] + pos[p + 2] * a[2] + wn(pos[p], pos[p + 1], pos[p + 2]); }
    // pendiente del campo sobre la cara: para que las láminas mantengan su grosor aparente
    let gx = 0, gy = 0, gz = 0; { const d1 = F[1] - F[0], d2 = F[2] - F[0], uu = ax * ax + ay * ay + az * az, vv = bx * bx + by * by + bz * bz, uv_ = ax * bx + ay * by + az * bz, det = uu * vv - uv_ * uv_; if (det > 1e-16) { const p = (d1 * vv - d2 * uv_) / det, q = (d2 * uu - d1 * uv_) / det; gx = ax * p + bx * q; gy = ay * p + by * q; gz = az * p + bz * q; } }
    const gl = len3(gx, gy, gz); if (gl < 0.08) continue;
    const lo = Math.min(F[0], F[1], F[2]), hi = Math.max(F[0], F[1], F[2]);
    for (let k = Math.ceil(lo / dh - off); k * dh + off * dh < hi; k++) { const L = (k + off) * dh, e = [];
      for (let q = 0; q < 3 && e.length < 2; q++) { const u = q, v = (q + 1) % 3; if ((F[u] < L) === (F[v] < L)) continue; const s = (L - F[u]) / (F[v] - F[u]), I = i[u], J = i[v], mix = (arr, n, c) => arr[I * n + c] + (arr[J * n + c] - arr[I * n + c]) * s;
        const N = [mix(nrm, 3, 0), mix(nrm, 3, 1), mix(nrm, 3, 2)], l = len3(...N) || 1;
        e.push({ k: ekey(W.id[I], W.id[J]) * 8192 + ((k & 1023) << 3) + (A & 7), p: [mix(pos, 3, 0), mix(pos, 3, 1), mix(pos, 3, 2)], n: smooth ? [N[0] / l, N[1] / l, N[2] / l] : [nx, ny, nz], u: mix(uv, 2, 0), v: mix(uv, 2, 1), c: col ? [mix(col, 4, 0), mix(col, 4, 1), mix(col, 4, 2)] : null }); }
      if (e.length < 2) continue; const id = S.length; S.push({ e, g: [gx / gl, gy / gl, gz / gl], gl, row: k, A, used: false });
      for (const x of e) { const q = ends.get(x.k); if (q) q.push(id); else ends.set(x.k, [id]); } } }
  // ---------- encadenar: los cortes vecinos con la normal parecida forman una tira; en las aristas la tira se parte
  const runs = [], cosA = smooth ? -2 : 0.9;
  const next = (id, key) => { const q = ends.get(key); if (!q) return -1; const a = S[id]; for (const j of q) if (j !== id && !S[j].used) { const b = S[j], na = a.e[0].n, nb = b.e[0].n; if (na[0] * nb[0] + na[1] * nb[1] + na[2] * nb[2] > cosA) return j; } return -1; };
  for (let s = 0; s < S.length; s++) { if (S[s].used) continue; S[s].used = true; const pts = [S[s].e[0], S[s].e[1]], gs = [S[s]];
    let cur = s, key = S[s].e[1].k; for (;;) { const j = next(cur, key); if (j < 0) break; S[j].used = true; const b = S[j], w = b.e[0].k === key ? 1 : 0; pts.push(b.e[w]); gs.push(b); key = b.e[w].k; cur = j; }
    const closed = pts[0].k === key && pts.length > 3; if (!closed) { cur = s; key = S[s].e[0].k; for (;;) { const j = next(cur, key); if (j < 0) break; S[j].used = true; const b = S[j], w = b.e[0].k === key ? 1 : 0; pts.unshift(b.e[w]); gs.unshift(b); key = b.e[w].k; cur = j; } }
    runs.push({ pts, gs, closed, row: S[s].row, A: S[s].A }); }
  // ---------- reparto por longitud de arco
  const ds = style === 1 ? dh * (o.aspect || 1.9) : style === 2 ? dh * 0.92 : smooth ? Math.max(0.022, dh * 0.9) : Math.max(0.05, dh * 1.2);
  let cap = 4096, buf = new ArrayBuffer(cap * STRIDE), f = new Float32Array(buf), b8 = new Int8Array(buf), u8 = new Uint8Array(buf), N = 0; const max = o.max || 140000;
  const emit = (a, b, up, row, s, w, sp, rl, flag0, flag1, rnd, ax = 0) => { if (N >= max) return; if (N >= cap) { cap *= 2; const nb = new ArrayBuffer(cap * STRIDE); new Uint8Array(nb).set(u8); buf = nb; f = new Float32Array(buf); b8 = new Int8Array(buf); u8 = new Uint8Array(buf); }
    const q = N * 20, z = N * STRIDE + 64; f[q] = a.p[0]; f[q + 1] = a.p[1]; f[q + 2] = a.p[2]; f[q + 3] = row; f[q + 4] = b.p[0]; f[q + 5] = b.p[1]; f[q + 6] = b.p[2]; f[q + 7] = s; f[q + 8] = a.u; f[q + 9] = a.v; f[q + 10] = b.u; f[q + 11] = b.v; f[q + 12] = w; f[q + 13] = sp; f[q + 14] = rnd; f[q + 15] = rl;
    for (let c = 0; c < 3; c++) { b8[z + c] = a.n[c] * 127; b8[z + 4 + c] = b.n[c] * 127; b8[z + 8 + c] = up[c] * 127; u8[z + 12 + c] = a.c ? Math.max(0, Math.min(255, a.c[c] * 255)) : 255; } b8[z + 3] = flag0 * 127; b8[z + 7] = flag1 * 127; b8[z + 11] = ax; u8[z + 15] = 255; N++; };
  const lerpP = (a, b, t) => { const n = [0, 1, 2].map(c => a.n[c] + (b.n[c] - a.n[c]) * t), l = len3(...n) || 1; return { p: [0, 1, 2].map(c => a.p[c] + (b.p[c] - a.p[c]) * t), n: n.map(v => v / l), u: a.u + (b.u - a.u) * t, v: a.v + (b.v - a.v) * t, c: a.c ? a.c.map((v, c) => v + (b.c[c] - v) * t) : null }; };
  for (const r of runs) { const P = r.pts, cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + len3(P[i].p[0] - P[i - 1].p[0], P[i].p[1] - P[i - 1].p[1], P[i].p[2] - P[i - 1].p[2])); const Lr = cum[cum.length - 1]; if (Lr < dh * (style ? 0.5 : 0.25)) continue;
    let k = 1; const at = s => { s = Math.max(0, Math.min(Lr, s)); while (k < cum.length - 1 && cum[k] < s) k++; while (k > 1 && cum[k - 1] > s) k--; const d = cum[k] - cum[k - 1]; return [lerpP(P[k - 1], P[k], d > 1e-9 ? (s - cum[k - 1]) / d : 0), r.gs[Math.min(r.gs.length - 1, k - 1)]]; };
    const rowH = vhash(r.row + r.A * 131), rowN = (r.row * dh) / H;
    if (style === 2) { // puntos: más apretados en las laderas de las púas
      let s = (r.row & 1 ? 0.5 : 0) * ds; while (s < Lr) { const [a, g] = at(s), [id, d] = spikeAt(...a.p), st = id < 0 ? 0 : Math.max(0, 1 - d) * 1.4; const step = ds / (1 + 1.6 * st * st + st), [b] = at(s + step); if (g.gl > 0.16) emit(a, b, g.g, rowN, s, Math.min(dh / g.gl, dh * 2.2), id, Lr, 0, 0, rand()); s += step; } continue; }
    const n = Math.max(1, Math.round(Lr / ds)), st = Lr / n, sh = style === 1 && (r.row & 1) ? 0.5 : 0;
    if (style === 1) { for (let i = 0; i < n + (sh && !r.closed ? 1 : 0); i++) { const s0 = (i - (r.closed ? 0 : sh)) * st + (r.closed ? sh * st : 0); let a, b, g; if (r.closed) { [a, g] = at(s0 % Lr); [b] = at(Math.min(Lr, s0 % Lr + st)); if (s0 + st > Lr + 1e-6) { [b] = at(s0 + st - Lr); } } else { [a, g] = at(s0); [b] = at(s0 + st); if (Math.min(Lr, s0 + st) - Math.max(0, s0) < st * 0.2) continue; }
        emit(a, b, g.g, rowN, Math.max(0, s0), Math.min(dh / g.gl, dh * 2.4), -1, Lr, 0, 0, rand(), r.A); } continue; }
    const tip = !r.closed; let g0;
    for (let i = 0; i < n; i++) { const [a, g] = at(i * st), [b] = at((i + 1) * st), w = Math.min(dh / g.gl, dh * 3); if (!i) g0 = g;
      // puntas: en los extremos de cada tira, una pieza más que sale de la arista y se afila (su largo se ajusta en la app)
      if (tip && !i) { const d = [0, 1, 2].map(c => (a.p[c] - b.p[c]) / st), q = { ...a, p: a.p.map((v, c) => v + d[c] * 0.1) }; emit(q, a, g.g, rowN, -0.1, w, -1, Lr, 1, 0, rowH, r.A); }
      emit(a, b, g.g, rowN, i * st, w, -1, Lr, 0, 0, rowH, r.A);
      if (tip && i === n - 1) { const d = [0, 1, 2].map(c => (b.p[c] - a.p[c]) / st), q = { ...b, p: b.p.map((v, c) => v + d[c] * 0.1) }; emit(b, q, g.g, rowN, Lr, w, -1, Lr, 0, 1, rowH, r.A); } } }
  return { inst: buf.slice(0, N * STRIDE), n: N, dh, H, runs: runs.length, flat: !smooth, spikes: spk ? Float32Array.from(spk) : null, nSpk: spk ? spk.n : 0,
    base: { pos, nrm, uv, spk: spkId, col: col || null, idx }, box: m.box };
}
function vhash(i) { let h = Math.imul(i ^ 0x9e3779b9, 1274126177); h ^= h >>> 15; h = Math.imul(h, 668265263); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }
