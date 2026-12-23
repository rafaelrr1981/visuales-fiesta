// MATERIA · PASEO: la profundidad de cada fotograma clave, en el procesador (antes lo hacía la gráfica, y en la del S23 salía vacía).
// 1. Barrido: se prueban P distancias; en cada una se compara cada vecina con ventanas (NCC) y luego el acuerdo se reparte por la imagen en ocho
//    direcciones (SGM), así que lo liso y lo que tiene ruido se apoya en lo de al lado.
// 2. Afinado: cada píxel busca el plano inclinado que mejor encaja, probando el de sus vecinos y pequeños cambios al azar (PatchMatch).
// Todo en inversa de la profundidad (w = 1/z). Un plano es w y cuánto cambia por píxel a la derecha y hacia abajo (gu, gv).
// Se compila con hazlo.sh. Cada hilo tiene su copia. Las imágenes llegan ya al tamaño del mapa (w × h).
#include <stdint.h>
#include <wasm_simd128.h>
#define SAL __attribute__((visibility("default")))
#define NV 5
#define ML 672   // lado mayor de un mapa
typedef v128_t v4;
#define UNO(x) wasm_f32x4_splat(x)
#define MAS wasm_f32x4_add
#define MEN wasm_f32x4_sub
#define POR wasm_f32x4_mul
#define LEE wasm_v128_load
#define PON wasm_v128_store
static inline float raiz(float x) { return __builtin_sqrtf(x); }
static inline float absf(float x) { return __builtin_fabsf(x); }

extern uint8_t __heap_base; static uintptr_t cima;
static void *pide(unsigned long n) { uintptr_t p = cima; cima = (cima + n + 127) & ~63ul; uintptr_t hay = __builtin_wasm_memory_size(0) * 65536ul; if (cima > hay && __builtin_wasm_memory_grow(0, (cima - hay + 65535) / 65536) == (unsigned long)-1) return 0; return (void *)p; }
static int w, h, wh, n, P; static float f, k1, cx, cy, sr;      // sr: desviación del ruido, en niveles de 0 a 255
static uint8_t *im, *C, *lin; static uint16_t *S; static float *rx, *ry, *A[NV], *Wv, *I, *mI, *vI, *b0, *b1, *b2, *m1, *m2, *ws, *D; static uint32_t *Q[NV]; static float par[NV * 12 + 8], w0, w1; static uint32_t sem;
static inline float azar(void) { sem ^= sem << 13; sem ^= sem >> 17; sem ^= sem << 5; return (sem >> 8) / 16777216.f; }

SAL float *entra(void) { return par; }
SAL uint8_t *imagen(int i) { return im + (unsigned long)i * wh; }
SAL float *mapa(void) { return D; }
SAL int nuevo(int w_, int h_, int n_, int P_, float f_, float k, float ruido) {
  w = w_; h = h_; n = n_; P = P_; f = f_; k1 = k; sr = ruido; wh = w * h; cx = w * 0.5f - 0.5f; cy = h * 0.5f - 0.5f; cima = ((uintptr_t)&__heap_base + 63) & ~63ul;
  const unsigned long F = wh * 4ul + 64; im = pide((unsigned long)wh * n); C = pide((unsigned long)wh * P); S = pide((unsigned long)wh * P * 2);
  for (int v = 0; v < NV; v++) { A[v] = pide(F * 3); Q[v] = pide(F); }
  float **L[] = { &rx, &ry, &Wv, &I, &mI, &vI, &b0, &b1, &b2, &m1, &m2, &ws }; for (int i = 0; i < 12; i++) *L[i] = pide(F);
  D = pide(F * 4); lin = pide(6ul * (ML + 2) * (P + 32) + 2 * (P + 32) + 64); if (!lin || w > ML || h > ML) return 0;
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { float a = (x - cx) / f, b = (y - cy) / f, p = a, q = b; for (int i = 0; i < 5; i++) { float r = 1 + k1 * (p * p + q * q); p = a / r; q = b / r; } rx[y * w + x] = p; ry[y * w + x] = q; }
  return 1; }

// los cuatro píxeles que hacen falta para interpolar, juntos en un entero: una lectura por muestra
static void cuadra(const uint8_t *a, uint32_t *q) { for (int y = 0; y < h; y++) { const uint8_t *u = a + y * w, *d = y + 1 < h ? u + w : u; for (int x = 0; x < w; x++) { int e = x + 1 < w ? x + 1 : x; q[y * w + x] = u[x] | u[e] << 8 | d[x] << 16 | (uint32_t)d[e] << 24; } } }
static inline v4 toma(const uint32_t *q, v4 u, v4 v, v4 *ok) {
  const v4 O = UNO(0), mu = UNO(w - 1.001f), mv = UNO(h - 1.001f); *ok = wasm_v128_and(wasm_v128_and(wasm_f32x4_ge(u, O), wasm_f32x4_le(u, mu)), wasm_v128_and(wasm_f32x4_ge(v, O), wasm_f32x4_le(v, mv)));
  u = wasm_f32x4_pmin(mu, wasm_f32x4_pmax(O, u)); v = wasm_f32x4_pmin(mv, wasm_f32x4_pmax(O, v)); v4 iu = wasm_i32x4_trunc_sat_f32x4(u), iv = wasm_i32x4_trunc_sat_f32x4(v), a = MEN(u, wasm_f32x4_convert_i32x4(iu)), b = MEN(v, wasm_f32x4_convert_i32x4(iv)), id = wasm_i32x4_add(iu, wasm_i32x4_mul(iv, wasm_i32x4_splat(w)));
  v4 t = wasm_i32x4_make(q[wasm_i32x4_extract_lane(id, 0)], q[wasm_i32x4_extract_lane(id, 1)], q[wasm_i32x4_extract_lane(id, 2)], q[wasm_i32x4_extract_lane(id, 3)]); const v4 K = wasm_i32x4_splat(255);
  v4 p = wasm_f32x4_convert_i32x4(wasm_v128_and(t, K)), r = wasm_f32x4_convert_i32x4(wasm_v128_and(wasm_u32x4_shr(t, 8), K)), s = wasm_f32x4_convert_i32x4(wasm_v128_and(wasm_u32x4_shr(t, 16), K)), z = wasm_f32x4_convert_i32x4(wasm_u32x4_shr(t, 24));
  p = MAS(p, POR(a, MEN(r, p))); s = MAS(s, POR(a, MEN(z, s))); return MAS(p, POR(b, MEN(s, p))); }
// punto en la vecina → su píxel
static inline v4 cae(v4 X, v4 Y, v4 Z, v4 *u, v4 *v) { const v4 E = UNO(1e-6f); v4 iz = wasm_f32x4_div(UNO(1), wasm_f32x4_pmax(Z, E)), a = POR(X, iz), b = POR(Y, iz), r = POR(UNO(f), MAS(UNO(1), POR(UNO(k1), MAS(POR(a, a), POR(b, b))))); *u = MAS(POR(a, r), UNO(cx)); *v = MAS(POR(b, r), UNO(cy)); return wasm_f32x4_gt(Z, E); }

// medias por ventana de (2r+1)²: de b, de b² y de a·b
static void ventana(const float *a, const float *b, int r, float *o0, float *o1, float *o2) {
  static float c[3][ML + 16]; const int L = 2 * r + 1; const v4 E = UNO(1.f / (L * L)); __builtin_memset(c, 0, sizeof c);
  for (int e = 0; e < h; e++) { const float *p = b + e * w, *q = a + e * w; for (int x = 0; x < w; x += 4) { const v4 t = LEE(p + x); PON(c[0] + x, MAS(LEE(c[0] + x), t)); PON(c[1] + x, MAS(LEE(c[1] + x), POR(t, t))); PON(c[2] + x, MAS(LEE(c[2] + x), POR(t, LEE(q + x)))); }
    if (e >= L) { p -= L * w; q -= L * w; for (int x = 0; x < w; x += 4) { const v4 t = LEE(p + x); PON(c[0] + x, MEN(LEE(c[0] + x), t)); PON(c[1] + x, MEN(LEE(c[1] + x), POR(t, t))); PON(c[2] + x, MEN(LEE(c[2] + x), POR(t, LEE(q + x)))); } }
    if (e < L - 1) continue; long y = (long)(e - r) * w; float *o[3] = { o0 + y, o1 + y, o2 + y }; for (int k = 0; k < 3; k++) for (int x = r; x < w - r; x += 4) { v4 t = LEE(c[k] + x - r); for (int j = 1 - r; j <= r; j++) t = MAS(t, LEE(c[k] + x + j)); PON(o[k] + x, POR(t, E)); } } }

// ---- 1. barrido ----
static void barre(int i, int nb, int r) {
  ventana(I, I, r, mI, vI, b2); for (int k = 0; k < wh; k += 4) { const v4 m = LEE(mI + k); PON(vI + k, wasm_f32x4_pmax(MEN(LEE(vI + k), POR(m, m)), UNO(0))); } const v4 ep = UNO(5 + 1.5f * sr * sr), N9 = UNO(9);
  for (int q = 0; q < P; q++) { const float iw = w0 + (w1 - w0) * q / (P - 1); for (int k = 0; k < wh; k += 4) { PON(m1 + k, N9); PON(m2 + k, N9); }
    for (int v = 0; v < nb; v++) { const float *a = A[v], *T = par + 8 + v * 12 + 9; const v4 tx = UNO(T[0] * iw), ty = UNO(T[1] * iw), tz = UNO(T[2] * iw); int de = 0;
      for (int k = 0; k < wh; k += 4) { v4 u, z, ok, d = cae(MAS(LEE(a + k), tx), MAS(LEE(a + wh + k), ty), MAS(LEE(a + 2 * wh + k), tz), &u, &z), t = toma(Q[v], u, z, &ok); ok = wasm_v128_and(ok, d); de += wasm_v128_any_true(ok); PON(Wv + k, wasm_v128_bitselect(t, UNO(-1), ok)); }
      if (de * 40 < wh) continue; ventana(I, Wv, r, b0, b1, b2);
      for (int y = r; y < h - r; y++) for (int k = y * w + r, z = y * w + w - r; k < z; k += 4) { v4 mw = LEE(b0 + k), va = wasm_f32x4_pmax(MEN(LEE(b1 + k), POR(mw, mw)), UNO(0)), co = MEN(LEE(b2 + k), POR(mw, LEE(mI + k))), c = MEN(UNO(1), wasm_f32x4_div(co, wasm_f32x4_sqrt(POR(MAS(LEE(vI + k), ep), MAS(va, ep))))); c = wasm_v128_bitselect(c, N9, wasm_f32x4_ge(LEE(Wv + k), UNO(0))); v4 p = LEE(m1 + k), s = LEE(m2 + k); PON(m1 + k, wasm_f32x4_pmin(p, c)); PON(m2 + k, wasm_f32x4_pmin(s, wasm_f32x4_pmax(p, c))); } }
    // las dos vecinas que mejor encajan: la tercera suele estar tapada
    uint8_t *c = C + q; for (int k = 0; k < wh; k++, c += P) { float a = m1[k], b = m2[k], e = a > 8 ? 88 : b > 8 ? a * 56 + 30 : (a * 0.55f + b * 0.45f) * 80; *c = e < 0 ? 0 : e > 110 ? 110 : (uint8_t)e; } } }

// ---- reparto en ocho direcciones ----
// L = coste + lo mejor del píxel anterior (igual, una distancia al lado con multa p1 o un salto con multa p2). Devuelve el mínimo de L
static inline int paso(const uint8_t *c, const uint8_t *La, int ma, uint8_t *L, uint16_t *s, int p1, int p2) {
  const v4 P1 = wasm_u8x16_splat(p1), M = wasm_u8x16_splat(ma), T = wasm_u8x16_splat(ma + p2 > 255 ? 255 : ma + p2); v4 mi = wasm_u8x16_splat(255);
  for (int d = 0; d < P; d += 16) { v4 x = wasm_u8x16_min(wasm_u8x16_min(LEE(La + d), T), wasm_u8x16_add_sat(wasm_u8x16_min(LEE(La + d - 1), LEE(La + d + 1)), P1)); x = wasm_u8x16_add_sat(LEE(c + d), wasm_u8x16_sub_sat(x, M)); PON(L + d, x); mi = wasm_u8x16_min(mi, x); PON(s + d, wasm_i16x8_add(LEE(s + d), wasm_u16x8_extend_low_u8x16(x))); PON(s + d + 8, wasm_i16x8_add(LEE(s + d + 8), wasm_u16x8_extend_high_u8x16(x))); }
  mi = wasm_u8x16_min(mi, wasm_i8x16_shuffle(mi, mi, 8, 9, 10, 11, 12, 13, 14, 15, 0, 1, 2, 3, 4, 5, 6, 7)); mi = wasm_u8x16_min(mi, wasm_u64x2_shr(mi, 32)); mi = wasm_u8x16_min(mi, wasm_u64x2_shr(mi, 16)); mi = wasm_u8x16_min(mi, wasm_u64x2_shr(mi, 8)); return wasm_u8x16_extract_lane(mi, 0); }
static void reparte(const uint8_t *g, int p1, int pa, int pb) {
  const long st = P + 32; static int mn[2][3][ML + 2]; uint8_t p2[256]; const float sg = 9 + 3 * sr; for (int k = 0; k < 256; k++) p2[k] = pb + (pa - pb) / (1 + (k / sg) * (k / sg)); __builtin_memset(S, 0, (unsigned long)wh * P * 2);
  for (int vez = 0; vez < 2; vez++) { const int s = vez ? -1 : 1; __builtin_memset(lin, 255, (6ul * (w + 2) + 2) * st); for (long k = 0; k < 6l * (w + 2) + 2; k++) __builtin_memset(lin + k * st + 16, 0, P); __builtin_memset(mn, 0, sizeof mn); uint8_t *Hz = lin + 6l * (w + 2) * st;
    for (int j = 0, y = vez ? h - 1 : 0; j < h; j++, y += s) { uint8_t *Lc = lin + (j & 1) * 3l * (w + 2) * st, *Lp = lin + (1 - (j & 1)) * 3l * (w + 2) * st; int (*mc)[ML + 2] = mn[j & 1], (*mp)[ML + 2] = mn[1 - (j & 1)], mh = 0; __builtin_memset(Hz + st + 16, 0, P);
      for (int e = 0, x = vez ? w - 1 : 0; e < w; e++, x += s) { const long k = (long)y * w + x; const uint8_t *c = C + k * P; uint16_t *so = S + k * P; const int v = g[k];
        { int d = e ? v - g[k - s] : 0; mh = paso(c, Hz + (1 - (e & 1)) * st + 16, mh, Hz + (e & 1) * st + 16, so, p1, p2[d < 0 ? -d : d]); }
        for (int q = 0; q < 3; q++) { const int xa = x + q - 1; int d = j && xa >= 0 && xa < w ? v - g[k - (long)s * w + q - 1] : 0; const long o = (long)q * (w + 2) * st; mc[q][x + 1] = paso(c, Lp + o + (xa + 1) * st + 16, mp[q][xa + 1], Lc + o + (x + 1) * st + 16, so, p1, p2[d < 0 ? -d : d]); } } } } }

// ---- 2. afinado ----
static const float OX[28] = { -3, -1, 1, 3, -2, 0, 2, 0, -3, -1, 1, 3, -2, 0, 2, 0, -3, -1, 1, 3, -2, 0, 2, 0, -3, -1, 1, 3 }, OY[28] = { -3, -3, -3, -3, -2, -2, -2, 0, -1, -1, -1, -1, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 0, 3, 3, 3, 3 }, OW[28] = { .45f, .6f, .6f, .45f, .65f, .8f, .65f, 0, .6f, .9f, .9f, .6f, .8f, 1, .8f, 0, .6f, .9f, .9f, .6f, .65f, .8f, .65f, 0, .45f, .6f, .6f, .45f };
static v4 pw[7], pg[7]; static float psw, pmr, pvr, pla; static int nvs; static float dq;
static inline float suma(v4 a) { a = MAS(a, wasm_i32x4_shuffle(a, a, 2, 3, 0, 1)); return wasm_f32x4_extract_lane(a, 0) + wasm_f32x4_extract_lane(a, 1); }
static void mira(int k) { float g[28]; for (int j = 0; j < 28; j++) g[j] = I[k + (int)OY[j] * w + (int)OX[j]]; const float sc = 1 / (14 + 3.5f * sr); const v4 c = UNO(I[k]), E = UNO(sc * sc); v4 s = UNO(0), m = s, q = s; for (int j = 0; j < 7; j++) { v4 v = LEE(g + j * 4), d = MEN(v, c), p = wasm_f32x4_div(LEE(OW + j * 4), MAS(UNO(1), POR(POR(d, d), E))); pw[j] = p; pg[j] = v; s = MAS(s, p); m = MAS(m, POR(p, v)); q = MAS(q, POR(p, POR(v, v))); } psw = suma(s); pmr = suma(m) / psw; pvr = suma(q) / psw - pmr * pmr; if (pvr < 0) pvr = 0; }
static float prueba(int k, float wc, float gu, float gv, float tope) {
  if (!(wc > w0 * 0.6f) || wc > w1 * 1.4f) return 9; // plano casi de canto: no se cree
  { const float gx = gu * f, gy = gv * f, gz = wc - gx * rx[k] - gy * ry[k]; if (wc * wc < 0.012f * (gx * gx + gy * gy + gz * gz) * (1 + rx[k] * rx[k] + ry[k] * ry[k])) return 9; }
  const float ep = 5 + 1.2f * sr * sr; float a1 = 1.6f, a2 = 1.6f, a3 = 1.6f; const float pe = pla * __builtin_fminf(1, absf(wc - ws[k]) / (3 * dq));
  for (int v = 0; v < nvs; v++) { const float *a = A[v] + k, *T = par + 8 + v * 12 + 9; float B[3], U[3], V[3]; for (int e = 0; e < 3; e++) { const float *q = a + (long)e * wh; B[e] = q[0] + T[e] * wc; U[e] = (q[2] - q[-2]) * 0.25f + T[e] * gu; V[e] = (q[2 * w] - q[-2 * w]) * 0.25f + T[e] * gv; } if (B[2] <= 1e-6f) continue; v4 s = UNO(0), q = s, m = s, bien = wasm_i32x4_splat(-1);
    for (int j = 0; j < 7; j++) { const v4 ox = LEE(OX + j * 4), oy = LEE(OY + j * 4); v4 u, z, ok, d = cae(MAS(UNO(B[0]), MAS(POR(ox, UNO(U[0])), POR(oy, UNO(V[0])))), MAS(UNO(B[1]), MAS(POR(ox, UNO(U[1])), POR(oy, UNO(V[1])))), MAS(UNO(B[2]), MAS(POR(ox, UNO(U[2])), POR(oy, UNO(V[2])))), &u, &z), t = toma(Q[v], u, z, &ok), p = POR(pw[j], t); bien = wasm_v128_and(bien, wasm_v128_and(ok, d)); s = MAS(s, p); q = MAS(q, POR(p, t)); m = MAS(m, POR(p, pg[j])); }
    if (!wasm_i32x4_all_true(bien)) continue; const float i = 1 / psw, ms = suma(s) * i, va = suma(q) * i - ms * ms, co = suma(m) * i - ms * pmr, c = 1 - co / raiz((pvr + ep) * ((va > 0 ? va : 0) + ep)); if (c < a1) { a3 = a2; a2 = a1; a1 = c; } else if (c < a2) { a3 = a2; a2 = c; } else if (c < a3) a3 = c;
    if (v >= 1 && nvs - v < 2 && (a1 + a2) * 0.5f + pe > tope * 1.25f) return 9; }
  return (nvs > 3 ? (a1 + a2 + 0.5f * (a3 < 1.2f ? a3 : 1.2f)) / 2.5f : nvs > 1 ? (a1 + a2) * 0.5f : a1) + pe; }
static void afina(int vueltas, float amp) { const int m = 4; for (int it = 0; it < vueltas; it++) { const int s = it & 1 ? -1 : 1; for (int j = m, y = s > 0 ? m : h - 1 - m; j < h - m; j++, y += s) for (int e = m, x = s > 0 ? m : w - 1 - m; e < w - m; e++, x += s) { const int k = y * w + x; float *d = D + k * 4; mira(k); pla = 0.1f + 0.45f / (1 + pvr / (8 + 4 * sr * sr)); if (!it) d[3] = prueba(k, d[0], d[1], d[2], 9);
      for (int q = 0; q < 2; q++) { const float *b = q ? d - 4 * s * w : d - 4 * s; const float wn = b[0] + s * b[1 + q]; if (absf(wn - d[0]) < 0.03f * dq && absf(b[1] - d[1]) + absf(b[2] - d[2]) < 0.02f * dq) continue; const float c = prueba(k, wn, b[1], b[2], d[3]); if (c < d[3]) { d[0] = wn; d[1] = b[1]; d[2] = b[2]; d[3] = c; } }
      const float g = d[0] / f; { const float wn = d[0] + (azar() * 2 - 1) * amp * 1.6f * dq, c = prueba(k, wn, d[1], d[2], d[3]); if (c < d[3]) { d[0] = wn; d[3] = c; } } { const float gu = d[1] + (azar() * 2 - 1) * amp * g * 1.2f, gv = d[2] + (azar() * 2 - 1) * amp * g * 1.2f, wn = d[0] + (azar() * 2 - 1) * amp * 0.25f * dq, c = prueba(k, wn, gu, gv, d[3]); if (c < d[3]) { d[0] = wn; d[1] = gu; d[2] = gv; d[3] = c; } } } amp *= 0.5f; } }

// prepara la clave i: par = [w0, w1, …] y desde par[8], por cada vecina, giro (9, por filas) y desplazamiento (3). vs: sus números
static void monta(int i, int nb, const int *vs) { w0 = par[0]; w1 = par[1]; dq = (w1 - w0) / (P - 1); sem = 7919 * (i + 1); nvs = nb; const uint8_t *g = im + (unsigned long)i * wh; for (int k = 0; k < wh; k++) I[k] = g[k]; for (int v = 0; v < nb; v++) { const float *R = par + 8 + v * 12; for (int e = 0; e < 3; e++) { float *a = A[v] + (long)e * wh; for (int k = 0; k < wh; k += 4) PON(a + k, MAS(MAS(POR(UNO(R[e * 3]), LEE(rx + k)), POR(UNO(R[e * 3 + 1]), LEE(ry + k))), UNO(R[e * 3 + 2]))); } cuadra(im + (unsigned long)vs[v] * wh, Q[v]); } }
static int vs_[NV]; SAL int *vecinas(void) { return vs_; }
// de los planos a lo que usa el resto: normal x, y · profundidad · coste
static void saca(void) {
  // la inclinación de un solo píxel tiene mucho ruido: se promedia con la recta que forman los vecinos de su misma superficie
  for (int k = 0; k < wh; k++) ws[k] = D[k * 4]; const int R = 4; for (int y = R; y < h - R; y++) for (int x = R; x < w - R; x++) { const int k = y * w + x; const float c = ws[k], um = 1.6f * dq; float a = 0, b = 0, e = 0, g = 0; for (int j = -1; j <= 1; j++) for (int i = 1; i <= R; i++) { float p = ws[k + j * w + i], q = ws[k + j * w - i]; if (absf(p - c) < um + 0.4f * dq * i && absf(q - c) < um + 0.4f * dq * i) { a += i * (p - q); b += 2 * i * i; } p = ws[k + i * w + j]; q = ws[k - i * w + j]; if (absf(p - c) < um + 0.4f * dq * i && absf(q - c) < um + 0.4f * dq * i) { e += i * (p - q); g += 2 * i * i; } } float *d = D + k * 4; if (b > 30) d[1] = d[1] * 0.2f + 0.8f * a / b; if (g > 30) d[2] = d[2] * 0.2f + 0.8f * e / g; }
  for (int k = 0; k < wh; k++) { float *d = D + k * 4, gx = d[1] * f, gy = d[2] * f, gz = d[0] - gx * rx[k] - gy * ry[k], l = raiz(gx * gx + gy * gy + gz * gz), z = d[0] > 0 ? 1 / d[0] : 0, c = d[3]; if (!(l > 0)) l = 1; d[0] = -gx / l; d[1] = -gy / l; d[2] = z; d[3] = c; } for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) if (x < 4 || y < 4 || x >= w - 4 || y >= h - 4) D[(y * w + x) * 4 + 3] = 9; }
// r: media ventana del barrido. nbb: con cuántas vecinas se barre (las primeras)
SAL void mide(int i, int nb, int nbb, int r, int vueltas) { monta(i, nb, vs_); barre(i, nbb < nb ? nbb : nb, r); reparte(im + (unsigned long)i * wh, 5, 90, 30);
  for (int k = 0; k < wh; k++) { const uint16_t *s = S + (long)k * P; v4 m = LEE(s); for (int d = 8; d < P; d += 8) m = wasm_u16x8_min(m, LEE(s + d)); m = wasm_u16x8_min(m, wasm_i64x2_shuffle(m, m, 1, 0)); m = wasm_u16x8_min(m, wasm_u64x2_shr(m, 32)); m = wasm_u16x8_min(m, wasm_u64x2_shr(m, 16)); const int mi = wasm_u16x8_extract_lane(m, 0); int b = 0; while (s[b] != mi) b++; float o = 0; if (b > 0 && b < P - 1) { const int a = s[b - 1], c = s[b + 1], q = a + c - 2 * mi; if (q > 0) o = 0.5f * (a - c) / q; } ws[k] = w0 + (b + o) * dq; }
  // plano de partida: recta de los vecinos que están en la misma superficie
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { const int k = y * w + x; float gu = 0, gv = 0; if (x >= 3 && y >= 3 && x < w - 3 && y < h - 3) { float a = 0, b = 0, c = 0, d = 0; for (int e = -3; e <= 3; e++) { const float p = ws[k + e] - ws[k], q = ws[k + e * w] - ws[k]; if (absf(p) < 2.5f * dq) { a += e * p; b += e * e; } if (absf(q) < 2.5f * dq) { c += e * q; d += e * e; } } gu = b > 4 ? a / b : 0; gv = d > 4 ? c / d : 0; } float *o = D + k * 4; o[0] = ws[k]; o[1] = gu; o[2] = gv; o[3] = 9; }
  afina(vueltas, 1); saca(); }
