// CALCAR UNA CARA: de los puntos que da el detector en un fotograma a la cabeza GNM entera puesta en su sitio (tamaño, giro, gesto e identidad), en perspectiva. Sin pantalla ni gráfica:
// trabaja en doble-worker.js. Una Calca = una persona. Vale para dos detectores:
//   'mp'  · MediaPipe Face Landmarker: 468 puntos aproximados (cada uno, dentro de un triángulo de la malla) con su profundidad y 52 gestos. Ligero.
//   'glr' · GNM Landmark Regressor de Google (Apache 2.0): 729 puntos que SON puntos de la malla, también en el cráneo, las orejas, el cuello y la lengua.
// Cada fotograma: mínimos cuadrados con freno (Gauss-Newton) sobre giro, sitio, cuello y gesto. La identidad se aprende sola: los fotogramas distintos entre sí dejan lo que saben de la
// forma, quitado lo que se explica con postura o gesto (complemento de Schur), y se resuelve con todos a la vez; así una sonrisa no se queda pegada a la cara.
import { suma, horn, cholesky, OVALO, FINOS, COPIA, COPIA1 } from './gnm.js';
import { GLR, MPT, MPB } from './calca-datos.js';
// dónde cae cada punto de MediaPipe en la malla, corregido con el detector de Google sobre las mismas caras (tools/doble/calibra.mjs)
export const MP3 = (() => { const b = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)); return MPT ? { T: new Uint16Array(b(MPT).buffer), B: Float32Array.from(new Uint16Array(b(MPB).buffer), x => x / 65535) } : {}; })();

const lim = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const mm = (A, B) => { const o = new Float64Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]; return o; };
export const tras = A => Float64Array.of(A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]);
export const expo = (x, y, z) => { const a = Math.hypot(x, y, z); if (a < 1e-9) return Float64Array.of(1, -z, y, z, 1, -x, -y, x, 1); const s = Math.sin(a) / a, c = (1 - Math.cos(a)) / (a * a); return Float64Array.of(1 - c * (y * y + z * z), c * x * y - s * z, c * x * z + s * y, c * x * y + s * z, 1 - c * (x * x + z * z), c * y * z - s * x, c * x * z - s * y, c * y * z + s * x, 1 - c * (x * x + y * y)); };
export const loga = R => { const c = lim((R[0] + R[4] + R[8] - 1) / 2, -1, 1), a = Math.acos(c), k = a < 1e-6 ? 0.5 : a / (2 * Math.sin(a)); return [k * (R[7] - R[5]), k * (R[2] - R[6]), k * (R[3] - R[1])]; };
export const euler = R => [Math.atan2(R[2], R[8]), Math.asin(lim(-R[5], -1, 1)), Math.atan2(R[3], R[4])];   // yaw, cabeceo, ladeo
export const deEuler = (y, p, r) => mm(expo(0, y, 0), mm(expo(p, 0, 0), expo(0, 0, r)));

// ---------- los puntos del detector, puestos en la malla ----------
// n puntos; p0 y las bases, respecto a la articulación de la cabeza; cu = cuánto los lleva el cuello; w = cuánto cuentan; ojo = 1 o 2 si son del ojo; len = de la lengua
export function puntosDe(M, tipo) { const J = [M.juntas[3], M.juntas[4], M.juntas[5]], T = new Uint16Array(tipo === 'glr' ? 729 * 3 : 468 * 3), B = new Float32Array(T.length), n = T.length / 3;
  if (tipo === 'glr') { const g = Uint16Array.from(atob(GLR).match(/../gs), c => c.charCodeAt(0) | c.charCodeAt(1) << 8); g.forEach((v, i) => { T[i * 3] = T[i * 3 + 1] = T[i * 3 + 2] = v; B[i * 3] = 1; }); } else if (MP3.T) { T.set(MP3.T); B.set(MP3.B); } else { T.set(M.mpT); B.set(M.mpB); }
  const pto = f => { const o = new Float64Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const w = B[i * 3 + j]; if (w) for (let c = 0; c < 3; c++) o[i * 3 + c] += w * f(T[i * 3 + j], c); } return o; };
  const S = { tipo, n, T, B, J, p0: pto((v, c) => M.v[v * 3 + c] - J[c]), id: M.id.map(([d, e]) => pto((v, c) => d[v * 3 + c] * e)), ex: M.ex.map(([ix, d, e]) => { const F = new Float32Array(M.nv * 3); ix.forEach((v, k) => { for (let c = 0; c < 3; c++) F[v * 3 + c] = d[k * 3 + c] * e; }); return pto((v, c) => F[v * 3 + c]); }), cu: new Float64Array(n), w: new Float64Array(n).fill(1), ojo: new Uint8Array(n), len: new Uint8Array(n) };
  // hacia dónde mira cada punto en reposo: los que dan la espalda a la cámara el detector se los inventa
  const N = new Float32Array(M.nv * 3), I = M.idx, O = M.orig, V = M.v; for (let t = 0; t < I.length; t += 3) { const a = O[I[t]] * 3, b = O[I[t + 1]] * 3, c = O[I[t + 2]] * 3, u = [0, 1, 2].map(k => V[b + k] - V[a + k]), w = [0, 1, 2].map(k => V[c + k] - V[a + k]), q = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const v of [a, b, c]) for (let k = 0; k < 3; k++) N[v + k] += q[k]; }
  S.nl = pto((v, c) => N[v * 3 + c] / (Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1));
  for (let i = 0; i < n; i++) { let c = 0; for (let j = 0; j < 3; j++) c += B[i * 3 + j] * M.pesos[T[i * 3 + j] * 4] / 255; S.cu[i] = c; const v = T[i * 3]; if (M.pesos[v * 4 + 2] > 127) S.ojo[i] = 1; else if (M.pesos[v * 4 + 3] > 127) S.ojo[i] = 2; if (M.parte[v] === 8) S.len[i] = 1; }
  if (tipo === 'mp') { for (const i of OVALO) S.w[i] = 0.45; for (const i of FINOS) S.w[i] = 2.4; }
  // los gestos que se buscan: la mirada va aparte; la lengua, solo si el detector la ve
  S.usa = M.nom.map((e, i) => /look|lips_toward/.test(e) || (/tongue/.test(e) && tipo !== 'glr') ? -1 : i).filter(i => i >= 0); S.lengua = new Set(M.nom.map((e, i) => /tongue/.test(e) ? i : -1).filter(i => i >= 0));
  // de los gestos de MediaPipe a los del modelo
  S.copia = []; for (const [k, L] of Object.entries(COPIA)) for (const [lado, s] of [['Left', '_r'], ['Right', '_l']]) for (const e of L) if (M.en[e + s] != null) S.copia.push([k + lado, M.en[e + s], k === 'eyeBlink' ? 1.1 : 0.9]); for (const [k, L] of Object.entries(COPIA1)) for (const e of L) if (M.en[e] != null) S.copia.push([k, M.en[e], k === 'jawOpen' ? 1 : 0.8]);
  return S; }

const SG = 0.0014 * 0.0014 * 6, NP = 9;   // error de un punto (metros) y lo que se parecen los errores de puntos vecinos
export class Calca {
  constructor(M, S) { this.M = M; this.S = S; this.be = new Float64Array(M.nid); this.nace(); }
  nace() { this.ps = new Float64Array(this.M.nom.length); this.A = null; this.t = [0, 0, -0.6]; this.ro = [0, 0, 0]; this.info = []; this.nk = 0; this.n = 0; this.base = null; this.verId = 0; this.err = 0; }
  // los puntos en reposo con la identidad de ahora
  conId() { if (this.base) return this.base; const { S, be } = this, P = Float64Array.from(S.p0); S.id.forEach((b, k) => { const q = be[k]; if (q) for (let i = 0; i < P.length; i++) P[i] += b[i] * q; }); return this.base = P; }
  // el cuerpo no gira tanto como la cabeza: el cuello se queda un poco atrás
  cuello() { const [y, p, r] = euler(this.A); return deEuler(y * 0.45, p * 0.3, r * 0.35); }
  arranca(o, W, H) { const { S } = this, P = this.conId(); this.f = Math.max(W, H) * 0.85; this.cx = W / 2; this.cy = H / 2;
    if (o.z) { const T = new Float64Array(S.n * 3); for (let i = 0; i < S.n; i++) { T[i * 3] = o.p[i * 2]; T[i * 3 + 1] = -o.p[i * 2 + 1]; T[i * 3 + 2] = -o.z[i]; } const h = horn(P, T, S.w), z = -this.f / h.s; this.A = Float64Array.from(h.R); this.t = [(h.t[0] - this.cx) / this.f * -z, (h.t[1] + this.cy) / this.f * -z, z]; }
    else { let sx = 0, sy = 0, mx = 0, my = 0, n = 0; for (let i = 0; i < S.n; i++) if (!S.ojo[i] && !S.len[i]) { sx += o.p[i * 2]; sy += o.p[i * 2 + 1]; mx += P[i * 3]; my += P[i * 3 + 1]; n++; } sx /= n; sy /= n; mx /= n; my /= n; let a = 0, b = 0; for (let i = 0; i < S.n; i++) if (!S.ojo[i] && !S.len[i]) { a += Math.hypot(o.p[i * 2] - sx, o.p[i * 2 + 1] - sy); b += Math.hypot(P[i * 3] - mx, P[i * 3 + 1] - my); } const s = a / b, z = -this.f / s; this.A = expo(0, 0, 0); this.t = [(sx - this.cx) / s - mx, -(sy - this.cy) / s - my, z]; }
    this.ro = loga(mm(tras(this.A), this.cuello())); }
  // o: { p: [x, y…] en píxeles, z?: profundidad (mp), sig?: duda de cada punto (glr), gestos?: los 52 de MediaPipe }
  paso(o, W, H) { const { S, M } = this, nuevo = !this.A; if (nuevo) this.arranca(o, W, H); this.f = Math.max(W, H) * 0.85; this.cx = W / 2; this.cy = H / 2; const mu = this.mu ||= new Float64Array(M.nom.length); mu.fill(0); if (o.gestos) for (const [k, i, q] of S.copia) mu[i] = Math.max(mu[i], (o.gestos[k] || 0) * q);
    if (nuevo) { for (let i = 0; i < (o.z ? 4 : 12); i++) this.vuelta(o, 0); } const nv = nuevo ? 5 : 2; for (let i = 0; i < nv; i++) this.vuelta(o, 1);
    this.n++; if (this.toca()) this.aprende(o); this.mirada(o); return this; }
  // una vuelta de Gauss-Newton. que: 0 = solo la postura; 1 = postura y gesto; 2 = además, la identidad (devuelve las ecuaciones en vez de resolverlas)
  vuelta(o, que) { const { S, M, ps, f, cx, cy } = this, n = S.n, usa = S.usa, ne = que ? usa.length : 0, ni = que === 2 ? M.nid : 0, N = NP + ne + ni, Pb = this.conId(), Q = this.Q ||= new Float64Array(n * 3); Q.set(Pb); for (const k of usa) { const q = ps[k]; if (q) { const b = S.ex[k]; for (let i = 0; i < Q.length; i++) Q[i] += b[i] * q; } }
    const A = this.A, B = mm(A, expo(...this.ro)), t = this.t, G = new Float64Array(N * N), g = new Float64Array(N), J = new Float64Array(N * 2), aSig = o.sig; let e2 = 0, ew = 0;
    for (let i = 0; i < n; i++) { let w = S.w[i]; if (S.ojo[i] || (S.len[i] && que === 0)) continue; const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2], cu = S.cu[i], ca = 1 - cu, X = new Array(9); for (let k = 0; k < 9; k++) X[k] = ca * A[k] + cu * B[k];
      const nz = X[6] * S.nl[i * 3] + X[7] * S.nl[i * 3 + 1] + X[8] * S.nl[i * 3 + 2], vi = lim((nz + 0.25) / 0.5); w *= 0.08 + 0.92 * vi * vi * (3 - 2 * vi); if (aSig) { const s = aSig[i] / 0.004; w *= 1 / (0.35 + s * s); } if (S.len[i]) w *= 0.6; if (w < 1e-4) continue;
      const dx = X[0] * x + X[1] * y + X[2] * z, dy = X[3] * x + X[4] * y + X[5] * z, dz = X[6] * x + X[7] * y + X[8] * z, cX = dx + t[0], cY = dy + t[1], cZ = Math.min(-0.05, dz + t[2]), iz = -1 / cZ, a = f * iz, b = f * cX * iz * iz, d = -f * cY * iz * iz, ru = o.p[i * 2] - (f * cX * iz + cx), rv = o.p[i * 2 + 1] - (cy - f * cY * iz), m = 1 / (f * iz), rm = Math.hypot(ru, rv) * m;
      e2 += w * rm * rm; ew += w; w *= m * m / SG; if (que && rm > 0.004) w *= 0.004 / rm;   // un punto disparatado (una mano delante) no arrastra al resto
      // filas de la derivada: u = [a, 0, b]·dc, v = [0, -a, d]·dc
      J[0] = b * dy; J[1] = a * dz - b * dx; J[2] = -a * dy; J[N] = a * dz + d * dy; J[N + 1] = -d * dx; J[N + 2] = -a * dx; J[3] = a; J[4] = 0; J[5] = b; J[N + 3] = 0; J[N + 4] = -a; J[N + 5] = d;
      if (cu > 0.003) { const u0 = a * B[0] + b * B[6], u1 = a * B[1] + b * B[7], u2 = a * B[2] + b * B[8], v0 = -a * B[3] + d * B[6], v1 = -a * B[4] + d * B[7], v2 = -a * B[5] + d * B[8]; J[6] = cu * (u2 * y - u1 * z); J[7] = cu * (u0 * z - u2 * x); J[8] = cu * (u1 * x - u0 * y); J[N + 6] = cu * (v2 * y - v1 * z); J[N + 7] = cu * (v0 * z - v2 * x); J[N + 8] = cu * (v1 * x - v0 * y); } else J[6] = J[7] = J[8] = J[N + 6] = J[N + 7] = J[N + 8] = 0;
      if (ne) { const u0 = a * X[0] + b * X[6], u1 = a * X[1] + b * X[7], u2 = a * X[2] + b * X[8], v0 = -a * X[3] + d * X[6], v1 = -a * X[4] + d * X[7], v2 = -a * X[5] + d * X[8], i3 = i * 3; for (let k = 0; k < ne; k++) { const e = S.ex[usa[k]], p = e[i3], q = e[i3 + 1], r = e[i3 + 2]; J[NP + k] = u0 * p + u1 * q + u2 * r; J[N + NP + k] = v0 * p + v1 * q + v2 * r; } for (let k = 0; k < ni; k++) { const e = S.id[k], p = e[i3], q = e[i3 + 1], r = e[i3 + 2]; J[NP + ne + k] = u0 * p + u1 * q + u2 * r; J[N + NP + ne + k] = v0 * p + v1 * q + v2 * r; } }
      for (let r = 0; r < N; r++) { const ju = J[r] * w, jv = J[N + r] * w; if (ju === 0 && jv === 0) continue; g[r] += ju * ru + jv * rv; const o2 = r * N; for (let c = 0; c <= r; c++) G[o2 + c] += ju * J[c] + jv * J[N + c]; } }
    this.err = Math.sqrt(e2 / Math.max(1e-9, ew)) * 1000;
    // el cuello: con MediaPipe se supone; con el detector de Google se ve y manda lo que se ve
    { const q = loga(mm(tras(A), this.cuello())), s = S.tipo === 'glr' ? 1 / (0.16 * 0.16) : 1e5; for (let k = 0; k < 3; k++) { G[(6 + k) * N + 6 + k] += s; g[6 + k] += s * (q[k] - this.ro[k]); } }
    for (let k = 0; k < ne; k++) { const i = usa[k], s = S.lengua.has(i) ? 0.3 : 0.3, p = 1 / (s * s); G[(NP + k) * N + NP + k] += p; g[NP + k] += p * (this.mu[i] - ps[i]); }
    if (que === 2) return { G, g, N, ne };
    for (let k = 0; k < NP; k++) G[k * N + k] *= 1.0001; const x = cholesky(G, g, N); this.A = mm(expo(lim(x[0], -0.5, 0.5), lim(x[1], -0.5, 0.5), lim(x[2], -0.5, 0.5)), A); const lz = -t[2] * 0.4; for (let k = 0; k < 3; k++) { t[k] += lim(x[3 + k], -lz, lz); this.ro[k] += x[6 + k]; } for (let k = 0; k < ne; k++) ps[usa[k]] = lim(ps[usa[k]] + x[NP + k], -0.1, 1.15); return null; }
  // ¿se aprende de este fotograma? Los primeros, sí, seguidos; luego, uno por segundo o cuando la cabeza mira hacia otro lado. Los más viejos se van olvidando: si se pone otra persona, en unos segundos es ella
  toca() { if (this.err > 6) return false; if (this.n <= 24) return this.n % 3 === 1; if (this.n % 30 === 0) return true; if (this.n % 6) return false; const e = euler(this.A); return !this.info.some(q => Math.hypot(q.e[0] - e[0], q.e[1] - e[1]) < 0.14); }
  aprende(o) { const { M } = this, r = this.vuelta(o, 2); if (!r) return; const { G, g, N, ne } = r, a = NP + ne, ni = M.nid, L = new Float64Array(a * a), H = new Float64Array(ni * ni), y = new Float64Array(ni); for (let i = 0; i < a; i++) for (let j = 0; j <= i; j++) L[i * a + j] = G[i * N + j];
    for (let i = 0; i < a; i++) for (let j = 0; j <= i; j++) { let s = L[i * a + j]; for (let k = 0; k < j; k++) s -= L[i * a + k] * L[j * a + k]; L[i * a + j] = i === j ? Math.sqrt(Math.max(s, 1e-9)) : s / L[j * a + j]; }
    // Z = L⁻¹ · Gpb; el complemento es Gbb − ZᵀZ
    const Z = new Float64Array(a * ni), zg = new Float64Array(a); for (let i = 0; i < a; i++) { let s = g[i]; for (let k = 0; k < i; k++) s -= L[i * a + k] * zg[k]; zg[i] = s / L[i * a + i]; for (let c = 0; c < ni; c++) { let q = G[(a + c) * N + i]; for (let k = 0; k < i; k++) q -= L[i * a + k] * Z[k * ni + c]; Z[i * ni + c] = q / L[i * a + i]; } }
    for (let r2 = 0; r2 < ni; r2++) { let v = g[a + r2]; for (let k = 0; k < a; k++) v -= Z[k * ni + r2] * zg[k]; y[r2] = v; for (let c = 0; c <= r2; c++) { let q = G[(a + r2) * N + a + c]; for (let k = 0; k < a; k++) q -= Z[k * ni + r2] * Z[k * ni + c]; H[r2 * ni + c] = H[c * ni + r2] = q; } }
    for (let r2 = 0; r2 < ni; r2++) for (let c = 0; c < ni; c++) y[r2] += H[r2 * ni + c] * this.be[c]; this.info.push({ H, y, e: euler(this.A) }); if (this.info.length > 12) this.info.shift();
    const S2 = new Float64Array(ni * ni), s2 = new Float64Array(ni), k = Math.min(3, this.info.length) / this.info.length; for (const q of this.info) { for (let i = 0; i < S2.length; i++) S2[i] += q.H[i] * k; for (let i = 0; i < ni; i++) s2[i] += q.y[i] * k; } for (let i = 0; i < ni; i++) S2[i * ni + i] += 1; const x = cholesky(S2, s2, ni); for (let i = 0; i < ni; i++) this.be[i] = lim(x[i], -3, 3); this.base = null; this.verId++; }
  mirada(o) { let y = 0, p = 0; const g = o.gestos; if (g) { const L = n => g[n] || 0; y = (L('eyeLookOutLeft') + L('eyeLookInRight') - L('eyeLookInLeft') - L('eyeLookOutRight')) * 0.3; p = (L('eyeLookUpLeft') + L('eyeLookUpRight') - L('eyeLookDownLeft') - L('eyeLookDownRight')) * 0.22; } this.mira = [y, p]; }
  // lo que falta en cada punto (metros, en los ejes de la cabeza) para clavar lo que vio el detector
  resto(o) { const { S, M, f, cx, cy, t } = this, D = new Float64Array(S.n * 3), Q = Float64Array.from(this.conId()), A = this.A, B = mm(A, expo(...this.ro)); for (const k of S.usa) { const q = this.ps[k]; if (q) { const b = S.ex[k]; for (let i = 0; i < Q.length; i++) Q[i] += b[i] * q; } } void M;
    for (let i = 0; i < S.n; i++) { if (S.ojo[i] || S.len[i]) continue; const cu = S.cu[i], x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2], X = k => (1 - cu) * A[k] + cu * B[k], cX = X(0) * x + X(1) * y + X(2) * z + t[0], cY = X(3) * x + X(4) * y + X(5) * z + t[1], cZ = X(6) * x + X(7) * y + X(8) * z + t[2], m = -cZ / f, ex = (o.p[i * 2] - cx) * m - cX, ey = -(o.p[i * 2 + 1] - cy) * m - cY; for (let c = 0; c < 3; c++) D[i * 3 + c] = X(c) * ex + X(3 + c) * ey; } return D; }
}
