// VISUALES 2 · FOCO, LA DECISIÓN: qué se queda y qué se va a negro cuando la cámara enfoca a una distancia (lo pidió el usuario, 30-dic-2026). Sin pantalla ni gráfica: solo cuentas, para
// poder medirlo con node contra vídeos con la distancia de verdad (tools/foco/). Entran la distancia en metros de cada punto (red) y la gente (recorte de personas); salen, por punto:
//  · per: de cada persona se decide ENTERA, por su distancia media. Con el ±15 % punto a punto, a 2 m, un brazo estirado hacia la cámara (60 cm) desaparecería.
//  · cosa: lo demás se decide por trozos. Un objeto acaba en un salto de distancia; el suelo y las paredes cruzan la franja sin saltos, y dejarían una tira cortada: fuera.
// Cada decisión recuerda la anterior (margen de vuelta), para que quien baila justo en el borde no parpadee.
const LIM = (v, a, b) => v < a ? a : v > b ? b : v;
export const MARGEN = 0.15;   // un 15 % por delante y por detrás
export class Corte {
  constructor() { this.n = 0; }
  mide(w, h) { const n = w * h; if (this.n === n && this.w === w) return; this.n = n; this.w = w; this.h = h; this.L = new Int32Array(n); this.cola = new Int32Array(n); this.ln = new Float32Array(n); this.P = new Uint8Array(n); this.sale = new Float32Array(n * 4); this.antes = new Float32Array(n); this.zAntes = new Float32Array(n); this.cAntes = new Uint8Array(n); this.ds = new Float32Array(n); this.hay = false; }
  olvida() { this.hay = false; }
  // D: metros (w×h, fila 0 arriba) · S: gente (sw×sh, 0 = no) o null · o: { f: foco en metros, frente, fondo: true = esa parte se quita, fx: distancia focal / lado largo de la imagen }
  // → { sale: [metros, metros de la persona más cercana (0 = nadie; en negativo, si estaba justo ahí), esa persona se ve 0-1, esta cosa se ve 0-1] por punto, rango: [cerca, lejos] de lo que se ve, gente: [{ z, si, n }] }
  pasa(D, w, h, S, sw, sh, o) {
    this.mide(w, h); const { L, cola, ln, P, sale, antes, zAntes, cAntes, n } = this, f = o.f, m = o.m || MARGEN, a = f * (1 - m), b = f * (1 + m), qf = o.frente !== false, qb = o.fondo !== false, G = [];
    for (let i = 0; i < n; i++) { ln[i] = Math.log(D[i] > 0.05 ? D[i] : 0.05); L[i] = 0; }
    if (S) for (let y = 0; y < h; y++) { const r = Math.min(sh - 1, Math.floor((y + 0.5) * sh / h)) * sw; for (let x = 0; x < w; x++) P[y * w + x] = S[r + Math.min(sw - 1, Math.floor((x + 0.5) * sw / w))] ? 1 : 0; } else P.fill(0);
    // --- la gente: trozos de la silueta sin saltos de distancia dentro (dos que se cruzan a distancias distintas son dos)
    let nl = 0; const T = [null];
    const llena = (i0, vale, tope) => { const k = ++nl; let c = 0, e = 0, toca = 0; cola[e++] = i0; L[i0] = k; while (c < e) { const i = cola[c++], x = i % w; for (let q = 0; q < 4; q++) { const j = q === 0 ? (x ? i - 1 : -1) : q === 1 ? (x < w - 1 ? i + 1 : -1) : q === 2 ? i - w : i + w; if (j < 0 || j >= n) { toca++; continue; } if (!L[j] && vale(j) && Math.abs(ln[j] - ln[i]) < tope) { L[j] = k; cola[e++] = j; } } } return { k, n: e, i: cola.slice(0, e), borde: toca }; };
    if (S) { for (let i = 0; i < n; i++) if (P[i] && !L[i]) T.push(llena(i, j => P[j], 0.07));
      for (const t of T) if (t) { t.z = this.media(t.i); }
      // una mano o un antebrazo hacia la cámara sale como un trozo suelto: se lo queda el cuerpo con el que más linda, si está al alcance de un brazo; a la cabeza, pequeña sobre un fondo lejano, la red le da a veces metros del fondo
      const orden = T.slice(1).sort((p, q) => p.n - q.n); for (const t of orden) { const v = new Map(); for (const i of t.i) for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < n && L[j] && L[j] !== t.k) v.set(L[j], (v.get(L[j]) || 0) + 1); let q = null, c = 0; for (const [k, x] of v) { const g = T[k], e = g.z > t.z ? g.z / t.z : t.z / g.z; if (x > c && (g.n > t.n * 10 ? e < 1.7 : g.n > t.n * 3 && Math.abs(g.z - t.z) < 1 && e < 1.5)) { c = x; q = g; } } if (q) { for (const i of t.i) L[i] = q.k; const u = new Int32Array(q.n + t.n); u.set(q.i); u.set(t.i, q.n); q.i = u; q.n += t.n; t.n = 0; } }
      const min = n * 0.0012; for (const t of T) { if (!t || !t.n) continue; if (t.n < min) { t.no = true; continue; }
        let va = 0, zs = 0, zn = 0; if (this.hay) for (const i of t.i) { va += antes[i]; if (zAntes[i] > 0) { zs += zAntes[i]; zn++; } } va /= t.n; if (zn > t.n * 0.4) { const z0 = zs / zn; if (Math.abs(z0 / t.z - 1) < 0.3) t.z = z0 + (t.z - z0) * 0.5; }   // la distancia de cada uno, serena
        const g = va > 0.5 ? 0.06 : 0; t.si = (!qf || t.z >= f * (1 - m - g)) && (!qb || t.z <= f * (1 + m + g)) ? 1 : 0; G.push({ z: t.z, si: t.si, n: t.n / n }); } }
    // --- las cosas
    const cosa = this.cosa ||= new Uint8Array(n); if (cosa.length !== n) this.cosa = new Uint8Array(n); const C = this.cosa; C.fill(0);
    if (qf && qb) { const su = this.tumbado(D, w, h, o.fx || 0.7), LC = this.LC && this.LC.length === n ? this.LC : (this.LC = new Int32Array(n)), libre = i => !P[i] && !su[i], dentro = i => libre(i) && D[i] >= a && D[i] <= b, TS = [0], DS = [0]; LC.fill(0);
      // cada superficie seguida, entera: cuánta hay y cuánta cae dentro. Un panel de frente cae casi todo; una pared que se aleja, solo una tira
      for (let s = 0; s < n; s++) { if (LC[s] || !libre(s)) continue; const k = TS.length; let c = 0, e = 0, d = 0; cola[e++] = s; LC[s] = k; while (c < e) { const i = cola[c++], x = i % w; if (D[i] >= a && D[i] <= b) d++; for (let q = 0; q < 4; q++) { const j = q === 0 ? (x ? i - 1 : -1) : q === 1 ? (x < w - 1 ? i + 1 : -1) : q === 2 ? i - w : i + w; if (j < 0 || j >= n || LC[j] || !libre(j) || Math.abs(ln[j] - ln[i]) > 0.028) continue; LC[j] = k; cola[e++] = j; } } TS.push(e); DS.push(d); }
      const V2 = this.V2 && this.V2.length === n ? this.V2 : (this.V2 = new Uint8Array(n)); V2.fill(0);
      for (let s = 0; s < n; s++) { if (V2[s] || !dentro(s)) continue; let c = 0, e = 0, duro = 0, blando = 0, va = 0, sup = 0, supD = 0, ul = 0; cola[e++] = s; V2[s] = 1; while (c < e) { const i = cola[c++], x = i % w, y = (i - x) / w; va += this.hay ? cAntes[i] : 0; sup += TS[LC[i]]; supD += DS[LC[i]]; for (let q = 0; q < 4; q++) { const dx = q === 0 ? -1 : q === 1 ? 1 : 0, dy = q === 2 ? -1 : q === 3 ? 1 : 0, X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (dentro(j)) { if (!V2[j]) { V2[j] = 1; cola[e++] = j; } continue; } if (P[j]) continue; if (su[j]) { ul++; continue; }
            // ¿acaba en un salto o sigue? Se mira unos puntos más allá: el borde de la red es blando
            const X2 = LIM(x + dx * 5, 0, w - 1), Y2 = LIM(y + dy * 5, 0, h - 1), X1 = LIM(x - dx * 2, 0, w - 1), Y1 = LIM(y - dy * 2, 0, h - 1); Math.abs(ln[Y2 * w + X2] - ln[Y1 * w + X1]) > 0.13 ? duro++ : blando++; } }
        const tot = duro + blando, r = tot < 8 ? 1 : duro / tot, g = va > e * 0.5 ? 0.12 : 0; if (e > n * 0.002 && (r > 0.58 - g || supD > sup * (0.62 - g))) for (let c2 = 0; c2 < e; c2++) C[cola[c2]] = 1; }
      // una raya estrecha dentro de un objeto (el canto de una pantalla) no es una mesa: se rellena
      const tapa = (i0, paso, m) => { let u = -99; for (let k = 0, i = i0; k < m; k++, i += paso) if (C[i]) { if (k - u > 1 && k - u < 13) for (let j = i - paso; j > i - (k - u) * paso; j -= paso) if (su[j]) C[j] = 1; u = k; } }; for (let x = 0; x < w; x++) tapa(x, w, h); for (let y = 0; y < h; y++) tapa(y * w, 1, w); }
    else if (!qf && !qb) C.fill(1); else for (let i = 0; i < n; i++) C[i] = P[i] ? qb ? 0 : 1 : (!qf || D[i] >= a) && (!qb || D[i] <= b) ? 1 : 0;   // detrás de una persona está el fondo: se ve en cuanto ella se aparta, si el fondo se ve
    // --- a cada punto, la persona más cercana: entre dos medidas la gente se mueve, y donde ahora está su brazo antes había pared
    let c = 0, e = 0; for (let i = 0; i < n; i++) { const t = T[L[i]]; if (t && t.n && !t.no) { cola[e++] = i; } else L[i] = 0; }
    while (c < e) { const i = cola[c++], x = i % w; if (x && !L[i - 1]) { L[i - 1] = L[i]; cola[e++] = i - 1; } if (x < w - 1 && !L[i + 1]) { L[i + 1] = L[i]; cola[e++] = i + 1; } if (i >= w && !L[i - w]) { L[i - w] = L[i]; cola[e++] = i - w; } if (i < n - w && !L[i + w]) { L[i + w] = L[i]; cola[e++] = i + w; } }
    const V = this.ds; let v = 0; for (let i = 0; i < n; i++) { const t = L[i] ? T[L[i]] : null, j = i * 4; sale[j] = D[i]; sale[j + 1] = t ? P[i] ? -t.z : t.z : 0; sale[j + 2] = t ? t.si : 0; sale[j + 3] = C[i]; antes[i] = P[i] && t ? t.si : 0; zAntes[i] = P[i] && t ? t.z : 0; cAntes[i] = C[i]; if (P[i] ? t && t.si : C[i]) V[v++] = D[i]; }
    this.hay = true; let rango = null; if (v > n * 0.002) { const q = V.subarray(0, v).slice().sort(); rango = [q[Math.floor(v * 0.02)], q[Math.floor(v * 0.98)]]; }
    return { sale, rango, gente: G }; }
  media(I) { const q = this.ds, s = Math.max(1, Math.floor(I.length / 600)), D = this.ln; let c = 0; for (let i = 0; i < I.length; i += s) q[c++] = D[I[i]]; const r = q.subarray(0, c).slice().sort(); return Math.exp(r[c >> 1]); }
  // lo que está tumbado (suelo, mesas, techo): superficies que miran hacia arriba o hacia abajo. Cruzan la franja siempre, así que con los dos lados quitados no se ven nunca
  tumbado(D, w, h, fx) { const n = w * h, s = this.sm && this.sm.length === n ? this.sm : (this.sm = new Uint8Array(n)), F = Math.max(w, h) * fx, cx = w / 2, cy = h / 2, q = 4; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - q), x1 = Math.min(w - 1, x + q), y0 = Math.max(0, y - q), y1 = Math.min(h - 1, y + q), a = D[y * w + x0], b = D[y * w + x1], c = D[y0 * w + x], d = D[y1 * w + x], ax = (x1 - cx) * b / F - (x0 - cx) * a / F, ay = (y - cy) * (b - a) / F, az = b - a, bx = (x - cx) * (d - c) / F, by = (y1 - cy) * d / F - (y0 - cy) * c / F, bz = d - c, nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz);
      // en un salto de distancia la cuenta no vale: eso es un borde, no una mesa
      s[y * w + x] = l > 0 && Math.abs(ny) > 0.76 * l && Math.abs(az) < 0.3 * D[y * w + x] && Math.abs(bz) < 0.3 * D[y * w + x] ? 1 : 0; } return s; }
}
// La red, serena: entre dos imágenes seguidas lo que no es gente no se mueve; si todo se ha estirado a la vez, es la red, y se deshace. La referencia vuelve poco a poco a lo que dice la red (FUGA): sin eso, los
// errores se sumaban y en un minuto las personas estaban a la mitad de distancia (visto con las redes de verdad). Si casi nada coincide, se ha movido la cámara: se empieza de nuevo
const FUGA = 0.06;
export class Serena { constructor() { this.ref = null; this.m = 0; }
  pasa(d, w, h, S, sw, sh) { const n = w * h, L = i => Math.log(d[i] > 0.05 ? d[i] : 0.05), nueva = () => { this.ref = this.ref?.length === n ? this.ref : new Float32Array(n); for (let i = 0; i < n; i++) this.ref[i] = L(i); this.m = 0; return d; }; const ref = this.ref; if (!ref || ref.length !== n) return nueva(); const q = [];
    for (let i = 7; i < n; i += 23) { if (S) { const x = i % w, y = (i - x) / w; if (S[Math.min(sh - 1, Math.floor((y + 0.5) * sh / h)) * sw + Math.min(sw - 1, Math.floor((x + 0.5) * sw / w))]) continue; } q.push(ref[i] - L(i)); } if (q.length < 60) return nueva(); q.sort((a, b) => a - b);
    const m = q[q.length >> 1]; let c = 0; for (const v of q) if (Math.abs(v - m) < 0.12) c++; if (c < q.length * 0.45 || Math.abs(m) > 0.7) return nueva(); const e = Math.exp(m); this.m = m;
    for (let i = 0; i < n; i++) { d[i] *= e; const l = L(i); ref[i] += (l - ref[i]) * (Math.abs(l - ref[i]) < 0.2 ? 0.12 : 0.3) - m * FUGA; } return d; } }
