package com.leafar.organiza;

import android.graphics.ImageFormat;
import android.graphics.Rect;
import android.media.Image;
import android.media.MediaCodec;
import android.media.MediaExtractor;
import android.media.MediaFormat;

import java.io.File;
import java.nio.ByteBuffer;
import java.util.ArrayList;
import java.util.List;

// Mide cada vídeo: cuánto dura, qué tamaño tiene, a qué velocidad cambia, si da destellos, cuánto detalle, contraste y color. Mira dos trozos de un segundo,
// fotograma a fotograma, en una rejilla de 48 × 48. Lo que sale tiene el orden de Guia (DUR, LADO, C10…); C10 = −1 si no se ha podido leer la imagen.
final class Rasgos {
    static final int L = 48, M = 5; static final double TROZO = 1.05;
    static final class Cuadro { final float[] y = new float[L * L], u = new float[L * L], v = new float[L * L]; double t; }

    static float[] mide(File f) {
        float[] r = new float[Guia.NR]; r[Guia.C10] = -1; MediaExtractor e = new MediaExtractor();
        try {
            e.setDataSource(f.getPath()); MediaFormat m = null; int pista = -1; for (int i = 0; i < e.getTrackCount(); i++) { MediaFormat q = e.getTrackFormat(i); if (String.valueOf(q.getString(MediaFormat.KEY_MIME)).startsWith("video/")) { m = q; pista = i; break; } } if (m == null) return null;
            long dur = m.containsKey(MediaFormat.KEY_DURATION) ? m.getLong(MediaFormat.KEY_DURATION) : 0; r[Guia.DUR] = dur / 1e6f; r[Guia.LADO] = Math.min(m.getInteger(MediaFormat.KEY_WIDTH), m.getInteger(MediaFormat.KEY_HEIGHT)); e.selectTrack(pista);
            double[] det = {0, 0}; List<List<Cuadro>> S = new ArrayList<>(); long antes = -1; for (double q : new double[]{0.22, 0.68}) { long quiere = (long) (dur * q); e.seekTo(quiere, MediaExtractor.SEEK_TO_CLOSEST_SYNC); long s = Math.max(0, e.getSampleTime());
                // sin más fotogramas clave (vídeos cortos) se avanza desde el que haya; al principio se salta el fundido de entrada
                long desde = s == antes || s == 0 ? Math.min(quiere, s + (s == antes ? 7_000_000L : 1_000_000L)) : s; if (s == antes && desde <= s) break; antes = s; List<Cuadro> l = trozo(e, m, desde, det); if (l.size() > 2) S.add(l); }
            if (!S.isEmpty()) cuenta(S, det[1] > 0 ? det[0] / det[1] : 0, r);
        } catch (Exception x) { android.util.Log.w("Organiza", "medidas de " + f.getName() + ": " + x); if (r[Guia.DUR] <= 0) return null; } finally { e.release(); } return r;
    }

    private static List<Cuadro> trozo(MediaExtractor e, MediaFormat m, long desde, double[] det) throws Exception {
        List<Cuadro> l = new ArrayList<>(); MediaCodec c = MediaCodec.createDecoderByType(m.getString(MediaFormat.KEY_MIME)); try {
            MediaFormat k = new MediaFormat(m); k.setInteger(MediaFormat.KEY_COLOR_FORMAT, android.media.MediaCodecInfo.CodecCapabilities.COLOR_FormatYUV420Flexible); c.configure(k, null, null, 0); c.start(); MediaCodec.BufferInfo b = new MediaCodec.BufferInfo(); boolean fin = false; int n = 0; long hasta = desde + (long) (TROZO * 1e6), tope = System.nanoTime() + 9_000_000_000L; boolean detalle = false;
            while (System.nanoTime() < tope && n < 420) {
                if (!fin) { int i = c.dequeueInputBuffer(4000); if (i >= 0) { ByteBuffer d = c.getInputBuffer(i); int s = e.readSampleData(d, 0); if (s < 0) { c.queueInputBuffer(i, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM); fin = true; } else { c.queueInputBuffer(i, 0, s, e.getSampleTime(), 0); e.advance(); } } }
                int o = c.dequeueOutputBuffer(b, 4000); if (o < 0) continue; n++; boolean ult = (b.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0;
                if (b.size > 0 && b.presentationTimeUs >= desde && b.presentationTimeUs <= hasta) { Image im = c.getOutputImage(o); if (im != null) { boolean mide = !detalle && b.presentationTimeUs > (desde + hasta) / 2; l.add(cuadro(im, b.presentationTimeUs / 1e6, mide ? det : null)); detalle |= mide; im.close(); } }
                boolean pasado = b.presentationTimeUs > hasta; c.releaseOutputBuffer(o, false); if (ult || pasado) break;
            } if (!detalle && det[1] == 0 && !l.isEmpty()) det[1] = 0; } finally { try { c.stop(); } catch (Exception x) { /* ya parado */ } c.release(); } return l;
    }

    // de los planos de color del vídeo a la rejilla; si «det» no es null, mide además el detalle fino (diferencia entre píxeles vecinos, a la escala de 720)
    private static Cuadro cuadro(Image im, double t, double[] det) {
        Cuadro q = new Cuadro(); q.t = t; Rect c = im.getCropRect(); int w = c.width(), h = c.height(); Image.Plane[] P = im.getPlanes(); int alto = android.os.Build.VERSION.SDK_INT >= 31 && im.getFormat() == ImageFormat.YCBCR_P010 ? 1 : 0, n = L * M; float[][] sale = {q.y, q.u, q.v}; byte[] fila = new byte[0];
        for (int p = 0; p < 3; p++) { ByteBuffer d = P[p].getBuffer(); int rs = P[p].getRowStride(), ps = P[p].getPixelStride(), z = p == 0 ? 1 : 2, cap = d.capacity(); if (fila.length < rs) fila = new byte[rs]; float[] s = sale[p];
            for (int j = 0; j < n; j++) { int y = (c.top + (int) ((j + 0.5) * h / n)) / z, de = y * rs, lon = Math.min(rs, cap - de); if (lon <= 0) continue; d.position(de); d.get(fila, 0, lon); int f = j / M * L; for (int i = 0; i < n; i++) { int x = (c.left + (int) ((i + 0.5) * w / n)) / z * ps + alto; if (x < lon) s[f + i / M] += fila[x] & 255; } }
            float k = 1f / (M * M); for (int i = 0; i < s.length; i++) s[i] = p == 0 ? Math.max(0, Math.min(1, (s[i] * k - 16) / 219)) : (s[i] * k - 128) / 224; }
        if (det != null) { ByteBuffer d = P[0].getBuffer(); int rs = P[0].getRowStride(), ps = P[0].getPixelStride(), cap = d.capacity(), g = Math.max(1, Math.round(Math.min(w, h) / 720f)); byte[] a = new byte[rs], b = new byte[rs]; double s = 0; long k = 0; for (int y = c.top; y < c.bottom - g; y += 3) { int de = y * rs, ab = (y + g) * rs; if (ab + rs > cap) break; d.position(de); d.get(a, 0, rs); d.position(ab); d.get(b, 0, rs); for (int x = c.left; x < c.right - g; x += 2) { int o = x * ps + alto, v = a[o] & 255; s += Math.abs(v - (b[o] & 255)) + Math.abs(v - (a[o + g * ps] & 255)); k++; } } if (k > 0) { det[0] += s / k / 219; det[1]++; } }
        return q;
    }

    // ---------- cuentas (sin Android) ----------
    private static double media(float[] a) { double s = 0; for (float x : a) s += x; return s / a.length; }
    static double cambia(float[] a, float[] b) { double ma = media(a), mb = media(b), ab = 0, aa = 0, bb = 0, e = 0.015 * 0.015; for (int i = 0; i < a.length; i++) { double x = a[i] - ma, y = b[i] - mb; ab += x * y; aa += x * x; bb += y * y; } int n = a.length; return 1 - (ab / n + e) / Math.sqrt((aa / n + e) * (bb / n + e)); }
    private static double tras(List<List<Cuadro>> S, double seg) { double s = 0; int n = 0; for (List<Cuadro> R : S) { double paso = (R.get(R.size() - 1).t - R.get(0).t) / (R.size() - 1); int k = Math.max(1, Math.min(R.size() - 1, (int) Math.round(seg / Math.max(paso, 1e-3)))); for (int i = 0; i + k < R.size(); i++) { s += cambia(R.get(i).y, R.get(i + k).y); n++; } } return n == 0 ? 0 : s / n; }
    static void cuenta(List<List<Cuadro>> S, double det, float[] r) {
        r[Guia.C10] = (float) tras(S, 0.1); r[Guia.C100] = (float) tras(S, 1); double des = 0, vai = 0, seg = 0, luz = 0, con = 0, osc = 0, sat = 0, col = 0; int n = 0;
        for (List<Cuadro> R : S) { double an = 0; double[] m = new double[R.size()]; for (int i = 0; i < m.length; i++) { Cuadro q = R.get(i); m[i] = media(q.y); double v = 0; for (int j = 0; j < q.y.length; j++) { double x = q.y[j] - m[i]; v += x * x; if (q.y[j] < 0.06f) osc += 1.0 / q.y.length; sat += Math.hypot(q.u[j], q.v[j]) / q.y.length; } con += Math.sqrt(v / q.y.length); luz += m[i]; n++; if (i > 0) { double d = m[i] - m[i - 1]; if (Math.abs(d) > 0.05) des++; if (an * d < 0 && Math.min(Math.abs(an), Math.abs(d)) > 0.03) vai++; an = d; } } seg += R.get(R.size() - 1).t - R.get(0).t; Cuadro a = R.get(0), b = R.get(R.size() - 1); double c = 0; for (int j = 0; j < a.u.length; j++) c += Math.hypot(b.u[j] - a.u[j], b.v[j] - a.v[j]); col += c / a.u.length / S.size(); }
        Cuadro a = S.get(0).get(0), b = S.get(S.size() - 1).get(S.get(S.size() - 1).size() - 1); col += Math.hypot(media(b.u) - media(a.u), media(b.v) - media(a.v));
        r[Guia.DES] = (float) (des / Math.max(seg, 0.2)); r[Guia.VAI] = (float) (vai / Math.max(seg, 0.2)); r[Guia.LUZ] = (float) (luz / n); r[Guia.CON] = (float) (con / n); r[Guia.OSC] = (float) (osc / n); r[Guia.DET] = (float) det; r[Guia.SAT] = (float) (sat / n); r[Guia.COL] = (float) col;
    }
}
