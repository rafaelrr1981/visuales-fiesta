// VISUALES 2 · CUERPO 3D, el motor: el GNM Body de Google (Apache 2.0) ya convertido por tools/cuerpo/construye.py en lib/body/cuerpo.bin.gz.
// Aquí no se dibuja nada (eso es cuerpofx.js): se aplica la identidad y los gestos a la malla en reposo, se calcula el esqueleto con su
// aparejo de torsión (88 juntas) y se dejan las matrices de cada junta listas para la gráfica. Las cuentas son las de gnm_common.py y
// gnm_deformation_rig.py de Google; tools/cuerpo/compara.mjs las mide contra ellas en cada despliegue. Sin WebGL: también corre en node.
// Unidades: metros. Ejes del modelo: y arriba; el lado izquierdo y el frente salen de los datos (izq, frente).
export const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
import { ocioso } from './memoria.js';
// ---- cuaterniones [x, y, z, w]
export const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qInv = a => [-a[0], -a[1], -a[2], a[3]];
export const qRot = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
export const qEje = (ax, an) => { const s = Math.sin(an / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(an / 2)]; };
export const qAA = r => { const a = Math.hypot(r[0], r[1], r[2]); if (a < 1e-9) return [r[0] / 2, r[1] / 2, r[2] / 2, 1]; return qEje([r[0] / a, r[1] / a, r[2] / a], a); };
export const qNor = q => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
export const qSlerp = (a, b, t) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0) { d = -d; s = -1; } if (d > 0.9995) return qNor([a[0] + (s * b[0] - a[0]) * t, a[1] + (s * b[1] - a[1]) * t, a[2] + (s * b[2] - a[2]) * t, a[3] + (s * b[3] - a[3]) * t]); const th = Math.acos(d), k0 = Math.sin((1 - t) * th) / Math.sin(th), k1 = s * Math.sin(t * th) / Math.sin(th); return [a[0] * k0 + b[0] * k1, a[1] * k0 + b[1] * k1, a[2] * k0 + b[2] * k1, a[3] * k0 + b[3] * k1]; };
// giro más corto que lleva la dirección a (unitaria) a b (unitaria)
export const qDe = (a, b) => { const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; if (d < -0.99999) { let p = Math.abs(a[0]) < 0.9 ? [0, -a[2], a[1]] : [a[2], 0, -a[0]]; const l = Math.hypot(...p); return [p[0] / l, p[1] / l, p[2] / l, 0]; } const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; return qNor([c[0], c[1], c[2], 1 + d]); };
// matriz 3×3 (por filas) de una base ortonormal dada por columnas x, y, z → cuaternión
export const qBase = (x, y, z) => { const m00 = x[0], m01 = y[0], m02 = z[0], m10 = x[1], m11 = y[1], m12 = z[1], m20 = x[2], m21 = y[2], m22 = z[2], tr = m00 + m11 + m22; let q;
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, s / 4]; }
  else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; q = [s / 4, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; }
  else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; q = [(m01 + m10) / s, s / 4, (m12 + m21) / s, (m02 - m20) / s]; }
  else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; q = [(m02 + m20) / s, (m12 + m21) / s, s / 4, (m10 - m01) / s]; }
  return qNor(q); };
export const v3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], k: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cr: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(a[0], a[1], a[2]), nor: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };

// ---- el archivo
export function parsea(ab) {
  const dv = new DataView(ab), n = dv.getUint32(0, true), C = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n))), base = 4 + n;
  const TA = { '<f4': Float32Array, '<u2': Uint16Array, '<i2': Int16Array, '|u1': Uint8Array, '|i1': Int8Array, '<u4': Uint32Array };
  const g = k => { const s = C.S[k]; if (!s) return null; return new TA[s[1]](ab, base + s[0], s[2]); };
  const M = { C, nv: C.nv, nt: C.nt, nj: C.nj, nd: C.nd, juntas: C.juntas, def: C.def_, v: g('v'), tri: g('tri'), ari: g('ari'), mat: g('mat'), wi: g('wi'), ww: g('ww'), jp: g('jp'), par: g('par'), ori: g('ori'), ci: g('ci'), td: g('td'), tf: g('tf'), idj: g('idj'), cab: g('cab') };
  M.id = C.ids.map((_, k) => g('id' + k)); M.idS = C.idS; M.ex = C.ex.map((nom, k) => ({ nom, i: g('xi' + k), d: g('xd' + k), s: C.exS[k] }));
  M.ix = {}; C.juntas.forEach((n, i) => { M.ix[n] = i; });
  M.ixEx = {}; C.ex.forEach((n, i) => { M.ixEx[n] = i; });
  M.boneBone = C.giros === 'bone_aligned';
  // ejes del personaje sacados de la plantilla: izquierda = de la mano derecha a la izquierda; frente = izquierda × arriba
  const J = i => [M.jp[i * 3], M.jp[i * 3 + 1], M.jp[i * 3 + 2]], iz = v3.nor(v3.sub(J(M.ix.left_arm), J(M.ix.right_arm)));
  M.izq = iz; M.arriba = [0, 1, 0]; M.frente = v3.nor(v3.cr(iz, [0, 1, 0]));
  M.hijos = Array.from({ length: M.nj }, () => []); for (let j = 1; j < M.nj; j++) M.hijos[M.par[j]].push(j);
  return M;
}
let pC = null; let usoC = 0; export const tocaCuerpo = () => { usoC = performance.now(); };
ocioso('cuerpo 3D', { hay: () => !!pC, uso: () => usoC, suelta: () => { pC = null; } });
export function cargaCuerpo(url = new URL('./lib/body/cuerpo.bin.gz', import.meta.url)) {
  tocaCuerpo(); return pC ||= (async () => { const r = await fetch(url); if (!r.ok) throw new Error('Falta el cuerpo (lib/body/cuerpo.bin.gz): ' + r.status); let b = await r.arrayBuffer(); const u = new Uint8Array(b);
    if (u[0] === 31 && u[1] === 139) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    return parsea(b); })().catch(e => { pC = null; throw e; });
}

// ---- un cuerpo: identidad, gestos y postura
export class Cuerpo {
  constructor(M) { this.M = M; const nv = M.nv;
    this.base = new Float32Array(nv * 3); this.P = new Float32Array(nv * 3); this.N = new Float32Array(nv * 3); this.J = new Float32Array(M.nj * 3);
    this.gw = new Float32Array(M.ex.length); this.gu = new Float32Array(M.ex.length);   // gestos pedidos y puestos
    this.W = new Float32Array(M.nj * 16); this.S = new Float32Array(M.nd * 12);   // juntas en el mundo (4×4 por columnas) y matrices de piel (3×4 por filas)
    this.q = Array.from({ length: M.nj }, () => [0, 0, 0, 1]); this.tr = [0, 0, 0];
    // vértices y triángulos que tocan los gestos (para rehacer solo esa parte)
    const toca = new Uint8Array(nv); for (const e of M.ex) for (let k = 0; k < e.i.length; k++) toca[e.i[k]] = 1;
    const tv = []; for (let i = 0; i < nv; i++) if (toca[i]) tv.push(i); this.gv = Uint32Array.from(tv);
    const tt = []; for (let t = 0; t < M.nt; t++) { const a = M.tri[t * 3], b = M.tri[t * 3 + 1], c = M.tri[t * 3 + 2]; if (toca[a] || toca[b] || toca[c]) tt.push(t); } this.gt = Uint32Array.from(tt);
    const nvz = new Uint8Array(nv); for (const t of tt) for (let k = 0; k < 3; k++) nvz[M.tri[t * 3 + k]] = 1; const nn = []; for (let i = 0; i < nv; i++) if (nvz[i]) nn.push(i); this.gn = Uint32Array.from(nn);
    this.gMin = nn.length ? nn[0] : 0; this.gMax = nn.length ? nn[nn.length - 1] : 0;
    this.identidad(); this.ver = 1; }
  // z = coeficientes N(0, 1): [proporciones (10), complexión (16), cara (10)]
  identidad(z = []) { const M = this.M, nv = M.nv, B = this.base, J = this.J; B.set(M.v); J.set(M.jp);
    for (let k = 0; k < M.id.length; k++) { const c = z[k] || 0; if (Math.abs(c) < 1e-4) continue; const q = M.id[k], s = c * M.idS[k]; for (let i = 0; i < nv * 3; i++) B[i] += q[i] * s; const o = k * M.nj * 3; for (let i = 0; i < M.nj * 3; i++) J[i] += M.idj[o + i] * c; }
    if (this.extra) { const X = this.extra; for (let i = 0; i < nv * 3; i++) B[i] += X[i]; }   // lo esculpido de una cara (caras-forma.js)
    this.z = z.slice(); this.P.set(B); this.gu.fill(0); this.gestos(this.gw, true); normales(M, this.P, this.N); this.ver = (this.ver || 0) + 1; this.verP = this.ver; }
  // gestos OpenXR (nombres en M.ex), 0-1; solo se rehace la zona de la cara si algo cambió
  gestos(w, forza = false) { const M = this.M, P = this.P, B = this.base, U = this.gu; let cambia = forza;
    for (let e = 0; e < M.ex.length; e++) if (Math.abs((w[e] || 0) - U[e]) > 0.004) { cambia = true; break; }
    if (!cambia) return false;
    for (const i of this.gv) { P[i * 3] = B[i * 3]; P[i * 3 + 1] = B[i * 3 + 1]; P[i * 3 + 2] = B[i * 3 + 2]; }
    for (let e = 0; e < M.ex.length; e++) { const a = w[e] || 0; U[e] = a; if (Math.abs(a) < 0.004) continue; const E = M.ex[e], s = a * E.s, I = E.i, D = E.d; for (let k = 0; k < I.length; k++) { const o = I[k] * 3; P[o] += D[k * 3] * s; P[o + 1] += D[k * 3 + 1] * s; P[o + 2] += D[k * 3 + 2] * s; } }
    if (this.esc) { const E = this.esc; for (const i of this.gv) { const e = E[i]; if (e !== 1) for (let c = i * 3; c < i * 3 + 3; c++) P[c] = B[c] + (P[c] - B[c]) * e; } }
    normales(M, P, this.N, this.gt, this.gn); this.verP = (this.verP || 0) + 1; return true; }
  // postura: q = giros locales de las 64 juntas (cuaterniones, ejes del mundo como en Google; con w ≥ 0 = el giro de menos de 180°), tr = cadera
  posa(q = this.q, tr = this.tr) { const M = this.M, W = this.W, J = this.J, nj = M.nj;
    for (let j = 0; j < nj; j++) { const [x, y, z, w] = q[j], R = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
      const p = M.par[j], o = j * 16; let tx, ty, tz;
      if (j === 0) { tx = J[0] + tr[0]; ty = J[1] + tr[1]; tz = J[2] + tr[2]; } else { tx = J[j * 3] - J[p * 3]; ty = J[j * 3 + 1] - J[p * 3 + 1]; tz = J[j * 3 + 2] - J[p * 3 + 2]; }
      if (j === 0) { W[o] = R[0]; W[o + 1] = R[3]; W[o + 2] = R[6]; W[o + 4] = R[1]; W[o + 5] = R[4]; W[o + 6] = R[7]; W[o + 8] = R[2]; W[o + 9] = R[5]; W[o + 10] = R[8]; W[o + 12] = tx; W[o + 13] = ty; W[o + 14] = tz; W[o + 15] = 1; continue; }
      const P = p * 16; // W_j = W_p · [R t]
      for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) W[o + c * 4 + r] = W[P + r] * R[c] + W[P + 4 + r] * R[3 + c] + W[P + 8 + r] * R[6 + c];
      for (let r = 0; r < 3; r++) W[o + 12 + r] = W[P + r] * tx + W[P + 4 + r] * ty + W[P + 8 + r] * tz + W[P + 12 + r];
      W[o + 3] = W[o + 7] = W[o + 11] = 0; W[o + 15] = 1; }
    // juntas de deformación: la de control + un giro sobre el eje del hueso (torsión repartida)
    const S = this.S;
    for (let d = 0; d < M.nd; d++) { const c = M.ci[d], o = c * 16; let r00 = W[o], r10 = W[o + 1], r20 = W[o + 2], r01 = W[o + 4], r11 = W[o + 5], r21 = W[o + 6], r02 = W[o + 8], r12 = W[o + 9], r22 = W[o + 10];
      const k = M.td[d]; if (k >= 0) { const ax = [M.ori[c * 9 + 2], M.ori[c * 9 + 5], M.ori[c * 9 + 8]], qq = q[k], tw = 2 * Math.atan2(qq[0] * ax[0] + qq[1] * ax[1] + qq[2] * ax[2], qq[3]), sc = M.tf[d] - (k === c ? 1 : 0), an = sc * tw;
        if (Math.abs(an) > 1e-7) { const cs = Math.cos(an), sn = Math.sin(an), t = 1 - cs, [x, y, z] = ax, T = [t * x * x + cs, t * x * y - sn * z, t * x * z + sn * y, t * x * y + sn * z, t * y * y + cs, t * y * z - sn * x, t * x * z - sn * y, t * y * z + sn * x, t * z * z + cs];
          const a00 = r00 * T[0] + r01 * T[3] + r02 * T[6], a01 = r00 * T[1] + r01 * T[4] + r02 * T[7], a02 = r00 * T[2] + r01 * T[5] + r02 * T[8], a10 = r10 * T[0] + r11 * T[3] + r12 * T[6], a11 = r10 * T[1] + r11 * T[4] + r12 * T[7], a12 = r10 * T[2] + r11 * T[5] + r12 * T[8], a20 = r20 * T[0] + r21 * T[3] + r22 * T[6], a21 = r20 * T[1] + r21 * T[4] + r22 * T[7], a22 = r20 * T[2] + r21 * T[5] + r22 * T[8];
          r00 = a00; r01 = a01; r02 = a02; r10 = a10; r11 = a11; r12 = a12; r20 = a20; r21 = a21; r22 = a22; } }
      const jx = J[c * 3], jy = J[c * 3 + 1], jz = J[c * 3 + 2], s = d * 12;   // piel: v' = R v + (t − R j)
      S[s] = r00; S[s + 1] = r01; S[s + 2] = r02; S[s + 3] = W[o + 12] - (r00 * jx + r01 * jy + r02 * jz);
      S[s + 4] = r10; S[s + 5] = r11; S[s + 6] = r12; S[s + 7] = W[o + 13] - (r10 * jx + r11 * jy + r12 * jz);
      S[s + 8] = r20; S[s + 9] = r21; S[s + 10] = r22; S[s + 11] = W[o + 14] - (r20 * jx + r21 * jy + r22 * jz); }
    return S; }
  // dónde queda una junta (tras posa)
  junta(j) { const o = j * 16; return [this.W[o + 12], this.W[o + 13], this.W[o + 14]]; }
  // la piel en el procesador (pruebas y medidas; la app lo hace en la gráfica)
  cpu(out = new Float32Array(this.M.nv * 3), P = this.P) { const M = this.M, S = this.S;
    for (let i = 0; i < M.nv; i++) { let x = 0, y = 0, z = 0; const px = P[i * 3], py = P[i * 3 + 1], pz = P[i * 3 + 2];
      for (let k = 0; k < 4; k++) { const w = M.ww[i * 4 + k] / 255; if (!w) continue; const s = M.wi[i * 4 + k] * 12; x += w * (S[s] * px + S[s + 1] * py + S[s + 2] * pz + S[s + 3]); y += w * (S[s + 4] * px + S[s + 5] * py + S[s + 6] * pz + S[s + 7]); z += w * (S[s + 8] * px + S[s + 9] * py + S[s + 10] * pz + S[s + 11]); }
      out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z; }
    return out; }
}
// normales por vértice (ponderadas por área); con lista de triángulos y vértices, solo esa zona
export function normales(M, P, N, tris = null, verts = null) { const T = M.tri;
  if (verts) for (const i of verts) N[i * 3] = N[i * 3 + 1] = N[i * 3 + 2] = 0; else N.fill(0);
  const nt = tris ? tris.length : M.nt;
  for (let u = 0; u < nt; u++) { const t = tris ? tris[u] : u, a = T[t * 3] * 3, b = T[t * 3 + 1] * 3, c = T[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[b] += nx; N[b + 1] += ny; N[b + 2] += nz; N[c] += nx; N[c + 1] += ny; N[c + 2] += nz; }
  const L = verts || null, n = L ? L.length : M.nv;
  for (let u = 0; u < n; u++) { const i = L ? L[u] : u, o = i * 3, l = Math.sqrt(N[o] * N[o] + N[o + 1] * N[o + 1] + N[o + 2] * N[o + 2]) || 1; N[o] /= l; N[o + 1] /= l; N[o + 2] /= l; }
}
// giro de Google (eje-ángulo en el marco del hueso, si el modelo lo usa) → cuaternión en ejes del mundo
export function deHueso(M, j, r) { if (!M.boneBone) return qAA(r); const o = j * 9, B = M.ori; return qAA([B[o] * r[0] + B[o + 1] * r[1] + B[o + 2] * r[2], B[o + 3] * r[0] + B[o + 4] * r[1] + B[o + 5] * r[2], B[o + 6] * r[0] + B[o + 7] * r[1] + B[o + 8] * r[2]]); }
