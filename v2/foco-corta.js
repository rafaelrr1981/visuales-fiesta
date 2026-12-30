// VISUALES 2 · FOCO, LA DECISIÓN: qué se queda y qué se va a negro cuando la cámara enfoca a una distancia (lo pidió el usuario, 30-dic-2026). Sin pantalla ni gráfica: solo cuentas, para
// poder medirlo con node contra vídeos con la distancia de verdad (tools/foco/). Entran la distancia en metros de cada punto (red) y la gente (recorte de personas); salen, por punto:
//  · per: de cada persona se decide ENTERA, por su distancia media. Con el ±15 % punto a punto, a 2 m, un brazo estirado hacia la cámara (60 cm) desaparecería.
//  · cosa: lo demás se decide por trozos. Un objeto acaba en un salto de distancia; el suelo y las paredes cruzan la franja sin saltos, y dejarían una tira cortada: fuera.
// Cada decisión recuerda la anterior (margen de vuelta), para que quien baila justo en el borde no parpadee.
const LIM = (v, a, b) => v < a ? a : v > b ? b : v;
export const MARGEN = 0.15;   // un 15 % por delante y por detrás
export class Corte {
  constructor() { this.n = 0; this.suelo = null; }
  mide(w, h) { const n = w * h; if (this.n === n && this.w === w) return; this.n = n; this.w = w; this.h = h; this.L = new Int32Array(n); this.cola = new Int32Array(n); this.ln = new Float32Array(n); this.P = new Uint8Array(n); this.sale = new Float32Array(n * 4); this.antes = new Float32Array(n); this.zAntes = new Float32Array(n); this.cAntes = new Uint8Array(n); this.ds = new Float32Array(n); this.hay = false; }
  olvida() { this.hay = false; this.suelo = null; }
  // D: metros (w×h, fila 0 arriba) · S: gente (sw×sh, 0 = no) o null · o: { f: foco en metros, frente, fondo: true = esa parte se quita, fx: distancia focal / lado largo de la imagen }
  // → { sale: [metros, metros de la persona más cercana (0 = nadie), esa persona se ve 0-1, esta cosa se ve 0-1] por punto, rango: [cerca, lejos] de lo que se ve, gente: [{ z, si, n }] }
  pasa(D, w, h, S, sw, sh, o) {
    this.mide(w, h); const { L, cola, ln, P, sale, antes, zAntes, cAntes, n } = this, f = o.f, m = o.m || MARGEN, a = f * (1 - m), b = f * (1 + m), qf = o.frente !== false, qb = o.fondo !== false, G = [];
    for (let i = 0; i < n; i++) { ln[i] = Math.log(D[i] > 0.05 ? D[i] : 0.05); L[i] = 0; }
    if (S) for (let y = 0; y < h; y++) { const r = Math.min(sh - 1, Math.floor((y + 0.5) * sh / h)) * sw; for (let x = 0; x < w; x++) P[y * w + x] = S[r + Math.min(sw - 1, Math.floor((x + 0.5) * sw / w))] ? 1 : 0; } else P.fill(0);
    // --- la gente: trozos de la silueta sin saltos de distancia dentro (dos que se cruzan a distancias distintas son dos)
    let nl = 0; const T = [null];
    const llena = (i0, vale, tope) => { const k = ++nl; let c = 0, e = 0, toca = 0; cola[e++] = i0; L[i0] = k; while (c < e) { const i = cola[c++], x = i % w; for (let q = 0; q < 4; q++) { const j = q === 0 ? (x ? i - 1 : -1) : q === 1 ? (x < w - 1 ? i + 1 : -1) : q === 2 ? i - w : i + w; if (j < 0 || j >= n) { toca++; continue; } if (!L[j] && vale(j) && Math.abs(ln[j] - ln[i]) < tope) { L[j] = k; cola[e++] = j; } } } return { k, n: e, i: cola.slice(0, e), borde: toca }; };
    if (S) { for (let i = 0; i < n; i++) if (P[i] && !L[i]) T.push(llena(i, j => P[j], 0.07));
      for (const t of T) if (t) { t.z = this.media(t.i); }
      // una mano o un antebrazo hacia la cámara sale como un trozo suelto: se lo queda el cuerpo con el que más linda, si está al alcance de un brazo
      const orden = T.slice(1).sort((p, q) => p.n - q.n); for (const t of orden) { const v = new Map(); for (const i of t.i) for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < n && L[j] && L[j] !== t.k) v.set(L[j], (v.get(L[j]) || 0) + 1); let q = null, c = 0; for (const [k, x] of v) if (x > c && T[k].n > t.n * 3 && Math.abs(T[k].z - t.z) < 1) { c = x; q = T[k]; } if (q) { for (const i of t.i) L[i] = q.k; const u = new Int32Array(q.n + t.n); u.set(q.i); u.set(t.i, q.n); q.i = u; q.n += t.n; t.n = 0; } }
      const min = n * 0.0012; for (const t of T) { if (!t || !t.n) continue; if (t.n < min) { t.no = true; continue; }
        let va = 0, zs = 0, zn = 0; if (this.hay) for (const i of t.i) { va += antes[i]; if (zAntes[i] > 0) { zs += zAntes[i]; zn++; } } va /= t.n; if (zn > t.n * 0.4) { const z0 = zs / zn; if (Math.abs(z0 / t.z - 1) < 0.3) t.z = z0 + (t.z - z0) * 0.5; }   // la distancia de cada uno, serena
        const g = va > 0.5 ? 0.06 : 0; t.si = (!qf || t.z >= f * (1 - m - g)) && (!qb || t.z <= f * (1 + m + g)) ? 1 : 0; G.push({ z: t.z, si: t.si, n: t.n / n }); } }
    // --- las cosas
    const cosa = this.cosa ||= new Uint8Array(n); if (cosa.length !== n) this.cosa = new Uint8Array(n); const C = this.cosa; C.fill(0);
    if (qf && qb) { const su = this.elSuelo(D, w, h, P, o.fx || 0.7), LC = this.LC && this.LC.length === n ? this.LC : (this.LC = new Int32Array(n)), dentro = i => !P[i] && !(su && su[i]) && D[i] >= a && D[i] <= b; LC.fill(0); let k = 0;
      for (let s = 0; s < n; s++) { if (LC[s] || !dentro(s)) continue; k++; let c = 0, e = 0; cola[e++] = s; LC[s] = k; let duro = 0, blando = 0, va = 0; while (c < e) { const i = cola[c++], x = i % w, y = (i - x) / w; va += this.hay ? cAntes[i] : 0; for (let q = 0; q < 4; q++) { const dx = q === 0 ? -1 : q === 1 ? 1 : 0, dy = q === 2 ? -1 : q === 3 ? 1 : 0, X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (dentro(j)) { if (!LC[j]) { LC[j] = k; cola[e++] = j; } continue; } if (P[j]) continue;
            // ¿acaba en un salto o sigue? Se mira unos puntos más allá: el borde de la red es blando
            const X2 = LIM(x + dx * 5, 0, w - 1), Y2 = LIM(y + dy * 5, 0, h - 1), X1 = LIM(x - dx * 2, 0, w - 1), Y1 = LIM(y - dy * 2, 0, h - 1); if (su && su[j]) { blando += 0.3; continue; } Math.abs(ln[Y2 * w + X2] - ln[Y1 * w + X1]) > 0.13 ? duro++ : blando++; } }
        const tot = duro + blando, r = tot < 8 ? 1 : duro / tot; if (e > n * 0.0015 && r > (va > e * 0.5 ? 0.4 : 0.55)) for (let c2 = 0; c2 < e; c2++) C[cola[c2]] = 1; } }
    else if (!qf && !qb) C.fill(1); else for (let i = 0; i < n; i++) if (!P[i]) C[i] = (!qf || D[i] >= a) && (!qb || D[i] <= b) ? 1 : 0;
    // --- a cada punto, la persona más cercana: entre dos medidas la gente se mueve, y donde ahora está su brazo antes había pared
    let c = 0, e = 0; for (let i = 0; i < n; i++) { const t = T[L[i]]; if (t && t.n && !t.no) { cola[e++] = i; } else L[i] = 0; }
    while (c < e) { const i = cola[c++], x = i % w; if (x && !L[i - 1]) { L[i - 1] = L[i]; cola[e++] = i - 1; } if (x < w - 1 && !L[i + 1]) { L[i + 1] = L[i]; cola[e++] = i + 1; } if (i >= w && !L[i - w]) { L[i - w] = L[i]; cola[e++] = i - w; } if (i < n - w && !L[i + w]) { L[i + w] = L[i]; cola[e++] = i + w; } }
    const V = this.ds; let v = 0; for (let i = 0; i < n; i++) { const t = L[i] ? T[L[i]] : null, j = i * 4; sale[j] = D[i]; sale[j + 1] = t ? t.z : 0; sale[j + 2] = t ? t.si : 0; sale[j + 3] = C[i]; antes[i] = P[i] && t ? t.si : 0; zAntes[i] = P[i] && t ? t.z : 0; cAntes[i] = C[i]; if (P[i] ? t && t.si : C[i]) V[v++] = D[i]; }
    this.hay = true; let rango = null; if (v > n * 0.002) { const q = V.subarray(0, v).slice().sort(); rango = [q[Math.floor(v * 0.02)], q[Math.floor(v * 0.98)]]; }
    return { sale, rango, gente: G }; }
  media(I) { const q = this.ds, s = Math.max(1, Math.floor(I.length / 600)), D = this.ln; let c = 0; for (let i = 0; i < I.length; i += s) q[c++] = D[I[i]]; const r = q.subarray(0, c).slice().sort(); return Math.exp(r[c >> 1]); }
  // el suelo: el plano que más puntos junta de la mitad de abajo, mirando hacia arriba. Se busca cada vez que llega una distancia, partiendo del anterior
  elSuelo(D, w, h, P, fx) { const F = Math.max(w, h) * fx, cx = w / 2, cy = h / 2, Q = []; for (let k = 0; k < 900; k++) { const x = (k * 7919 + 13) % w, y = Math.floor(h * 0.45) + (k * 104729 + 7) % Math.max(1, Math.floor(h * 0.55)), i = y * w + x; if (y >= h || P[i]) continue; const z = D[i]; Q.push([(x - cx) * z / F, (y - cy) * z / F, z]); }
    if (Q.length < 80) return this.suelo = null; let mejor = null, mn = 0; const cuenta = p => { let c = 0; for (const q of Q) if (Math.abs(p[0] * q[0] + p[1] * q[1] + p[2] * q[2] - p[3]) < 0.02 + 0.02 * q[2]) c++; return c; };
    if (this.suelo) { mejor = this.suelo; mn = cuenta(mejor) * 1.05; }
    for (let t = 0; t < 90; t++) { const A = Q[(t * 37 + 5) % Q.length], B = Q[(t * 101 + 53) % Q.length], C = Q[(t * 211 + 97) % Q.length], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]]; let x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0]; const l = Math.hypot(x, y, z); if (l < 1e-4) continue; x /= l; y /= l; z /= l; if (y < 0) { x = -x; y = -y; z = -z; } if (y < 0.72) continue; const p = [x, y, z, x * A[0] + y * A[1] + z * A[2]]; if (p[3] < 0.25) continue; const c = cuenta(p); if (c > mn) { mn = c; mejor = p; } }
    if (!mejor || mn < Q.length * 0.18) { this.suelo = null; return null; } this.suelo = mejor; const s = this.sm && this.sm.length === w * h ? this.sm : (this.sm = new Uint8Array(w * h)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, z = D[i]; s[i] = Math.abs(mejor[0] * (x - cx) * z / F + mejor[1] * (y - cy) * z / F + mejor[2] * z - mejor[3]) < 0.035 + 0.03 * z ? 1 : 0; } return s; }
}
