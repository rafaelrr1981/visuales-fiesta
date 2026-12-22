package com.leafar.organiza;

import java.util.Arrays;

// Aprende de los vídeos que ya están en cada carpeta y decide a cuál se parece uno nuevo.
// Es una regresión con freno (ridge) sobre las huellas, con el mismo peso para cada carpeta aunque unas tengan muchos más vídeos que otras,
// y las correcciones del usuario contando el triple. Sin nada de Android para poder probarla en cualquier ordenador.
final class Clasifica {
    static final double FRENO = 0.3;
    final int clases, dim;
    final float[] media;
    final float[][] x;      // huellas de ejemplo, centradas
    final double[][] alfa;  // un peso por ejemplo y carpeta
    double acierto = -1;    // de cada ejemplo, dejándolo fuera
    int[][] confunde;

    static final class Voto { int clase, segunda; double seguro; float parecido; int gemelo; }

    Clasifica(float[][] ej, int[] y, float[] peso, int clases) {
        int n = ej.length; this.clases = clases; dim = ej[0].length; media = new float[dim]; x = new float[n][];
        for (float[] e : ej) for (int j = 0; j < dim; j++) media[j] += e[j] / n;
        for (int i = 0; i < n; i++) { x[i] = new float[dim]; for (int j = 0; j < dim; j++) x[i][j] = ej[i][j] - media[j]; }
        double[] porClase = new double[clases]; for (int i = 0; i < n; i++) porClase[y[i]] += peso[i];
        double[] w = new double[n]; double sw = 0; for (int i = 0; i < n; i++) { w[i] = peso[i] / porClase[y[i]]; sw += w[i]; } for (int i = 0; i < n; i++) w[i] *= n / sw;
        double[][] a = new double[n][n]; for (int i = 0; i < n; i++) for (int j = 0; j <= i; j++) a[i][j] = a[j][i] = punto(x[i], x[j]); for (int i = 0; i < n; i++) a[i][i] += FRENO / w[i];
        double[][] inv = inversa(a);
        alfa = new double[n][clases]; confunde = new int[clases][clases]; int bien = 0;
        for (int i = 0; i < n; i++) for (int c = 0; c < clases; c++) { double s = 0; for (int j = 0; j < n; j++) s += inv[i][j] * (y[j] == c ? 1 : -1); alfa[i][c] = s; }
        // qué habría dicho de cada ejemplo sin haberlo visto (fórmula cerrada)
        for (int i = 0; i < n; i++) { int m = 0; double mv = -1e9; for (int c = 0; c < clases; c++) { double p = (y[i] == c ? 1 : -1) - alfa[i][c] / inv[i][i]; if (p > mv) { mv = p; m = c; } } confunde[y[i]][m]++; if (m == y[i]) bien++; }
        acierto = bien / (double) n;
    }

    Voto decide(float[] h) {
        float[] q = new float[dim]; for (int j = 0; j < dim; j++) q[j] = h[j] - media[j]; double[] p = new double[clases]; Voto v = new Voto(); v.parecido = -1; v.gemelo = -1;
        for (int i = 0; i < x.length; i++) { double k = punto(q, x[i]); for (int c = 0; c < clases; c++) p[c] += k * alfa[i][c]; }
        double a = -1e9, b = -1e9; for (int c = 0; c < clases; c++) if (p[c] > a) { b = a; v.segunda = v.clase; a = p[c]; v.clase = c; } else if (p[c] > b) { b = p[c]; v.segunda = c; }
        if (clases < 2) v.segunda = v.clase; v.seguro = clases < 2 ? 1 : a - b; return v;
    }

    static double punto(float[] a, float[] b) { double s = 0; for (int i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }

    // inversa de una matriz simétrica y positiva (Cholesky)
    static double[][] inversa(double[][] a) {
        int n = a.length; double[][] l = new double[n][n];
        for (int i = 0; i < n; i++) { double[] li = l[i]; for (int j = 0; j <= i; j++) { double s = a[i][j]; double[] lj = l[j]; for (int k = 0; k < j; k++) s -= li[k] * lj[k]; li[j] = i == j ? Math.sqrt(Math.max(s, 1e-12)) : s / lj[j]; } }
        double[][] u = new double[n][n];   // inversa de l, guardada por columnas
        for (int c = 0; c < n; c++) { double[] uc = u[c]; uc[c] = 1 / l[c][c]; for (int i = c + 1; i < n; i++) { double s = 0; double[] li = l[i]; for (int k = c; k < i; k++) s -= li[k] * uc[k]; uc[i] = s / li[i]; } }
        double[][] r = new double[n][n]; for (int i = 0; i < n; i++) for (int j = 0; j <= i; j++) { double s = 0; double[] ui = u[i], uj = u[j]; for (int k = i; k < n; k++) s += ui[k] * uj[k]; r[i][j] = r[j][i] = s; } return r;
    }

    // reduce una imagen ARGB promediando los píxeles que caen en cada celda (sin el parpadeo de saltarse píxeles). Rellena dst: 3 planos RGB de 0 a 1
    static void reduce(int[] px, int an, int x0, int y0, int w, int h, int lado, float[] dst, int en) {
        int L2 = lado * lado; for (int j = 0; j < lado; j++) { double ya = y0 + (double) j * h / lado, yb = y0 + (double) (j + 1) * h / lado; int a = (int) ya, b = Math.min(y0 + h, (int) Math.ceil(yb)); for (int i = 0; i < lado; i++) { double xa = x0 + (double) i * w / lado, xb = x0 + (double) (i + 1) * w / lado; int c = (int) xa, d = Math.min(x0 + w, (int) Math.ceil(xb)); double r = 0, g = 0, bl = 0, s = 0; for (int y = a; y < b; y++) { double fy = Math.min(y + 1, yb) - Math.max(y, ya); for (int x = c; x < d; x++) { double f = fy * (Math.min(x + 1, xb) - Math.max(x, xa)); int p = px[y * an + x]; r += f * (p >> 16 & 255); g += f * (p >> 8 & 255); bl += f * (p & 255); s += f; } } int o = en + j * lado + i; if (s <= 0) s = 1; dst[o] = (float) (r / s / 255); dst[o + L2] = (float) (g / s / 255); dst[o + 2 * L2] = (float) (bl / s / 255); } }
    }

    static void norma(float[] a, int de, int n) { double s = 0; for (int i = 0; i < n; i++) s += a[de + i] * a[de + i]; s = 1 / Math.sqrt(s + 1e-12); for (int i = 0; i < n; i++) a[de + i] *= s; }
    static byte[] aBytes(float[] v) { byte[] b = new byte[v.length * 2]; for (int i = 0; i < v.length; i++) { int q = Math.round(Math.max(-1, Math.min(1, v[i])) * 32767); b[i * 2] = (byte) q; b[i * 2 + 1] = (byte) (q >> 8); } return b; }
    static float[] deBytes(byte[] b) { float[] v = new float[b.length / 2]; for (int i = 0; i < v.length; i++) v[i] = (short) ((b[i * 2] & 255) | b[i * 2 + 1] << 8) / 32767f; return v; }
    @Override public String toString() { return "Clasifica " + x.length + " ejemplos, acierto " + acierto + " " + Arrays.deepToString(confunde); }
}
