package com.leafar.organiza;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.MediaMetadataRetriever;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;
import java.util.Collections;

import ai.onnxruntime.OnnxTensor;
import ai.onnxruntime.OrtEnvironment;
import ai.onnxruntime.OrtSession;

// De un vídeo a su huella: 6 fotogramas repartidos, cada uno mirado entero y con lupa (el centro ampliado, donde se ve la trama), pasados por la torre de
// imagen de OpenCLIP. Sale un vector de 1024 números que resume la estética.
final class Huella {
    static final int NF = 6, L = 224, PL = 3 * L * L;
    static final float LUPA = 0.42f, PESO_LUPA = 0.8f;
    private final OrtEnvironment env = OrtEnvironment.getEnvironment();
    private final OrtSession ses;

    static final class Fotos { final float[] x; final int n; Fotos(float[] x, int n) { this.x = x; this.n = n; } }

    Huella(Context c) throws Exception {
        File f = new File(c.getFilesDir(), "huella-v1.onnx");
        long quiere; try (android.content.res.AssetFileDescriptor d = c.getAssets().openFd("huella.onnx")) { quiere = d.getLength(); }
        if (f.length() != quiere) { File t = new File(c.getFilesDir(), "huella.tmp"); try (InputStream i = c.getAssets().open("huella.onnx"); OutputStream o = new FileOutputStream(t)) { byte[] b = new byte[1 << 20]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); } if (!t.renameTo(f)) throw new Exception("No hay sitio para el modelo"); }
        OrtSession.SessionOptions o = new OrtSession.SessionOptions(); o.setIntraOpNumThreads(Math.max(2, Math.min(4, Runtime.getRuntime().availableProcessors() - 3))); ses = env.createSession(f.getPath(), o);
    }

    static boolean esVideo(String n) { return n.toLowerCase().matches(".*\\.(mp4|m4v|mov|webm|mkv|3gp|avi|ts)$"); }
    static boolean esFoto(String n) { return n.toLowerCase().matches(".*\\.(jpe?g|png|webp)$"); }

    // fotogramas ya reducidos y listos para el modelo; guarda también la miniatura
    static Fotos mira(File f, File mini) throws Exception {
        float[] x = new float[NF * 2 * PL]; int n = 0;
        if (esFoto(f.getName())) {
            BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true; BitmapFactory.decodeFile(f.getPath(), o); o.inSampleSize = Math.max(1, Integer.highestOneBit(Math.max(1, Math.min(o.outWidth, o.outHeight) / 540))); o.inJustDecodeBounds = false;
            Bitmap b = BitmapFactory.decodeFile(f.getPath(), o); if (b == null) throw new Exception("No se puede abrir"); mete(b, x, 0); guardaMini(b, mini); b.recycle(); return new Fotos(x, 1);
        }
        MediaMetadataRetriever r = new MediaMetadataRetriever();
        try {
            r.setDataSource(f.getPath()); long ms = num(r, MediaMetadataRetriever.METADATA_KEY_DURATION, 0); int w = (int) num(r, MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH, 720), h = (int) num(r, MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT, 720), g = (int) num(r, MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION, 0);
            if (g % 180 != 0) { int t = w; w = h; h = t; } float k = Math.min(1f, L / LUPA / Math.max(1, Math.min(w, h))); int tw = Math.max(2, Math.round(w * k)), th = Math.max(2, Math.round(h * k)); long visto = 0; Bitmap medio = null;
            for (int i = 0; i < NF; i++) { long us = Math.max(1, ms) * 1000L * (2 * i + 1) / (2 * NF); Bitmap b = r.getScaledFrameAtTime(us, MediaMetadataRetriever.OPTION_CLOSEST_SYNC, tw, th); long s = b == null ? 0 : firma(b);
                // con un solo fotograma clave saldría siempre la misma imagen: entonces se busca el momento exacto
                if (b == null || s == visto) { Bitmap e = r.getScaledFrameAtTime(us, MediaMetadataRetriever.OPTION_CLOSEST, tw, th); if (e != null) { b = e; s = firma(e); } } if (b == null) continue; visto = s; mete(b, x, n++); if (medio == null || i == NF / 2) { if (medio != null) medio.recycle(); medio = b; } else b.recycle(); }
            if (n == 0) throw new Exception("No se puede leer el vídeo"); guardaMini(medio, mini); medio.recycle(); return new Fotos(x, n);
        } finally { try { r.release(); } catch (Exception e) { /* ya cerrado */ } }
    }

    private static long num(MediaMetadataRetriever r, int k, long d) { try { return Long.parseLong(r.extractMetadata(k)); } catch (Exception e) { return d; } }
    private static long firma(Bitmap b) { long s = 7; for (int i = 1; i < 12; i++) for (int j = 1; j < 12; j++) s = s * 31 + b.getPixel(b.getWidth() * i / 12, b.getHeight() * j / 12); return s; }

    // entero en la primera mitad y con lupa en la segunda
    private static void mete(Bitmap b, float[] x, int n) {
        Bitmap c = b.getConfig() == Bitmap.Config.ARGB_8888 ? b : b.copy(Bitmap.Config.ARGB_8888, false); int w = c.getWidth(), h = c.getHeight(); int[] p = new int[w * h]; c.getPixels(p, 0, w, 0, 0, w, h); if (c != b) c.recycle();
        int m = Math.min(w, h), q = Math.min(m, Math.max(L, Math.round(m * LUPA))); if (m <= L * 1.3f) q = Math.min(m, L); Clasifica.reduce(p, w, 0, 0, w, h, L, x, n * PL); Clasifica.reduce(p, w, (w - q) / 2, (h - q) / 2, q, q, L, x, (NF + n) * PL);
    }

    private static void guardaMini(Bitmap b, File f) {
        if (b == null || f == null) return; try { float k = 220f / Math.min(b.getWidth(), b.getHeight()); Bitmap m = Bitmap.createScaledBitmap(b, Math.max(1, Math.round(b.getWidth() * k)), Math.max(1, Math.round(b.getHeight() * k)), true); try (OutputStream o = new FileOutputStream(f)) { m.compress(Bitmap.CompressFormat.JPEG, 78, o); } if (m != b) m.recycle(); } catch (Exception e) { /* sin miniatura */ }
    }

    synchronized float[] calcula(Fotos f) throws Exception {
        int n = f.n; FloatBuffer b = ByteBuffer.allocateDirect(n * 2 * PL * 4).order(ByteOrder.nativeOrder()).asFloatBuffer(); b.put(f.x, 0, n * PL); b.put(f.x, NF * PL, n * PL); b.rewind();
        try (OnnxTensor t = OnnxTensor.createTensor(env, b, new long[]{n * 2, 3, L, L}); OrtSession.Result r = ses.run(Collections.singletonMap("x", t))) {
            float[][] y = (float[][]) r.get(0).getValue(); int d = y[0].length; float[] v = new float[d * 2]; for (int i = 0; i < n; i++) for (int j = 0; j < d; j++) { v[j] += y[i][j]; v[d + j] += y[n + i][j]; }
            Clasifica.norma(v, 0, d); Clasifica.norma(v, d, d); for (int j = 0; j < d; j++) v[d + j] *= PESO_LUPA; return v;
        }
    }
}
