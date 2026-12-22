package com.leafar.organiza;

import java.text.Normalizer;

// Lo que el usuario ha contado de cada carpeta. Reconoce la carpeta por su nombre y dice cuánto encaja un vídeo con la descripción: por lo que se ve (frases pasadas
// por el mismo modelo que la huella) y por lo que se mide (duración, detalle, velocidad, destellos, contraste, color). Los datos los crea herramientas/guia.py.
// Sin nada de Android para poder probarla en cualquier ordenador.
final class Guia {
    static final int DUR = 0, LADO = 1, C10 = 2, C100 = 3, DES = 4, VAI = 5, LUZ = 6, CON = 7, OSC = 8, DET = 9, SAT = 10, COL = 11, NR = 12;   // las medidas (Rasgos)
    static final double LARGO = 90; static final int NT = 8;
    final String[] id, claves, texto; final boolean[] solo; final double[] media; final float[][][] frases;

    Guia(String[] id, String[] claves, String[] texto, boolean[] solo, int[] n, double[] media, byte[] bin) {
        this.id = id; this.claves = claves; this.texto = texto; this.solo = solo; this.media = media; frases = new float[id.length][][]; int p = 0;
        for (int i = 0; i < id.length; i++) { frases[i] = new float[n[i]][512]; for (float[] f : frases[i]) for (int j = 0; j < 512; j++, p += 2) f[j] = (short) ((bin[p] & 255) | bin[p + 1] << 8) / 32767f; }
    }

    static String llano(String n) { return Normalizer.normalize(n.replaceFirst("(?i)^v_", ""), Normalizer.Form.NFD).toLowerCase().replaceAll("[^a-z0-9]", ""); }
    private static boolean casa(String n, String claves) { for (String a : claves.split("\\|")) { boolean si = true; for (String b : a.split("\\+")) si &= n.contains(b); if (si) return true; } return false; }
    // qué carpeta de la guía es (−1 = no la conoce: solo aprende de sus vídeos)
    int cual(String carpeta) { String n = llano(carpeta); for (int i = 0; i < id.length; i++) if (casa(n, claves[i])) return i; return -1; }
    int de(String x) { for (int i = 0; i < id.length; i++) if (id[i].equals(x)) return i; return -1; }
    // una carpeta «crema» de un estilo conocido (p. ej. la crema de VHS) no recibe vídeos, pero enseña cómo es ese estilo
    int ensena(String carpeta) { int c = cual(carpeta); if (c < 0 || !solo[c]) return c; String n = llano(carpeta).replace("crema", "").replaceFirst("^(glitch)?vh$", "vhs"); for (int i = 0; i < id.length; i++) if (!solo[i] && casa(n, claves[i])) return i; return -1; }

    // parecido entre lo que se ve y las frases de la carpeta c
    double ve(float[] h, int c) { double a = -1, b = -1; for (float[] f : frases[c]) { double s = 0; for (int j = 0; j < 512; j++) s += h[j] * f[j]; if (s > a) { b = a; a = s; } else if (s > b) b = s; } return frases[c].length == 0 ? 0 : 0.75 * a + 0.25 * b; }

    static double sube(double x, double a, double b) { double t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
    // cuánto encaja (0 = ni sí ni no; ±1 = mucho). v = ve() menos lo normal en esa carpeta, r = medidas o null
    double encaja(int c, double v, float[] r) {
        double g = v * 10; String i = id[c]; boolean m = r != null && r[C10] >= 0; double lado = r == null ? 720 : r[LADO], q = 0;
        switch (i) {
            case "cine": g -= 0.2; break; case "funny": g -= 0.3; break; case "fotograficos": g -= 0.12; break; case "neogames": g -= 0.05; break; case "vegetales": g += 0.12; break;
            case "largos": g = r != null && r[DUR] > LARGO ? 0.15 : -1; break;   // la duración solo desempata: manda la estética
            case "lento": g = m ? 0.9 * sube(-Math.log10(r[C100] + 0.003), 1.2, 2.1) - 0.35 - (r[C100] > 0.12 ? 0.6 : 0) : -0.5; break;
            case "rapidos": g = m ? 1.0 * sube(r[C10], 0.2, 0.45) - 0.3 - (r[C10] < 0.15 ? 1 : 0) : -0.5; break;
            case "estrobo": g = m ? 1.1 * sube(r[DES], 1.5, 6) + 0.3 * sube(r[VAI], 0.5, 3) - 0.3 - (r[DES] < 1 ? 1 : 0) : -0.5; break;
            case "tenues": g *= 0.5; if (m) g += 0.95 * sube(-r[CON], -0.095, -0.05) - 0.15 - (r[CON] > 0.13 ? 0.8 : 0); break;
            case "4k": g *= 0.6; if (m) g += 0.6 * sube(r[DET], 0.055, 0.11) - 0.1 - (r[DET] < 0.045 ? 0.6 : 0); g += (lado >= 1080 ? 0.3 : 0) + (lado >= 2000 ? 0.4 : 0); break;
            case "colores": g -= 0.15; if (m) g += 0.45 * sube(r[COL], 0.04, 0.14) + 0.15 * sube(r[SAT], 0.08, 0.18) - 0.45 * sube(r[DET], 0.045, 0.1); break;
            case "texturas": if (m) g += 0.2 * sube(r[DET], 0.03, 0.08) - 0.5 * sube(r[OSC], 0.35, 0.7); break;
            case "vector": case "pixel": case "particulas": case "circulos": case "touch": if (m) g += 0.2 * sube(r[OSC], 0.3, 0.6) - 0.1; break;
            default: break;
        } return Math.max(-1.5, Math.min(1.5, g + q));
    }
    // lo que no puede ser, diga lo que diga el resto
    boolean imposible(int c, float[] r) { if (c < 0 || r == null) return false; if (id[c].equals("largos")) return r[DUR] > 0 && r[DUR] <= LARGO; return id[c].equals("4k") && r[LADO] > 0 && r[LADO] < 700; }

    // las medidas (menos la duración, que no dice nada de la estética) como parte de la huella, para que también se aprenda de ellas (medias y desviaciones de 170 vídeos del usuario)
    static float[] suma(float[] h, float[] r) { float[] v = java.util.Arrays.copyOf(h, h.length + NT); if (r == null) return v; double[][] t = {{Math.log10(Math.max(100, r[LADO])), 2.83, 0.12}, {r[C10] < 0 ? 9e9 : Math.log10(r[C10] + 0.003), -1.31, 0.72}, {r[C10] < 0 ? 9e9 : Math.log10(r[C100] + 0.003), -0.72, 0.68}, {r[C10] < 0 ? 9e9 : Math.log10(r[DES] + 0.3), -0.33, 0.45}, {r[C10] < 0 ? 9e9 : r[CON], 0.143, 0.058}, {r[C10] < 0 ? 9e9 : r[OSC], 0.36, 0.27}, {r[C10] < 0 ? 9e9 : Math.log10(r[DET] + 0.004), -1.38, 0.34}, {r[C10] < 0 ? 9e9 : Math.log10(r[COL] + 0.004), -1.50, 0.50}};
        for (int i = 0; i < NT; i++) v[h.length + i] = t[i][0] > 1e8 ? 0 : (float) (0.16 * Math.max(-2.5, Math.min(2.5, (t[i][0] - t[i][1]) / t[i][2]))); return v; }
}
