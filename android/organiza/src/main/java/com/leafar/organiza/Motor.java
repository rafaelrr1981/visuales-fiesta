package com.leafar.organiza;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.media.MediaScannerConnection;
import android.os.Environment;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.InputStream;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

// El trabajo entero: mirar las carpetas V_…, aprender de los vídeos que ya tienen, repartir un paquete de la carpeta de descargas y poder deshacerlo
final class Motor {
    static final int EJ_PRIMERA = 24, EJ_MAX = 72, A_LA_VEZ = 3;
    private static Motor yo; static synchronized Motor de(Context c) { if (yo == null) yo = new Motor(c.getApplicationContext()); return yo; }

    final Context c; final Base base; final Guia guia; final File minis; private Huella huella;
    private final ExecutorService hilo = Executors.newSingleThreadExecutor(), ojos = Executors.newFixedThreadPool(A_LA_VEZ);
    volatile boolean ocupado, parar; private volatile String fase = "quieto", txt = "", ultimo = "", error = "", carpetaU = ""; private volatile int hecho, total; private volatile double resta = -1; private volatile long lote; private volatile JSONObject mapa;

    private Motor(Context c) { this.c = c; base = new Base(c); try { guia = abreGuia(c); } catch (Exception e) { throw new RuntimeException(e); } minis = new File(c.getFilesDir(), "mini"); minis.mkdirs(); }

    private static byte[] lee(Context c, String n) throws Exception { try (InputStream i = c.getAssets().open(n); ByteArrayOutputStream o = new ByteArrayOutputStream()) { byte[] b = new byte[1 << 16]; int k; while ((k = i.read(b)) > 0) o.write(b, 0, k); return o.toByteArray(); } }
    static Guia abreGuia(Context c) throws Exception { JSONArray a = new JSONObject(new String(lee(c, "guia.json"), "UTF-8")).getJSONArray("carpetas"); int n = a.length(); String[] id = new String[n], cl = new String[n], tx = new String[n]; boolean[] so = new boolean[n]; int[] nf = new int[n]; double[] me = new double[n]; for (int i = 0; i < n; i++) { JSONObject o = a.getJSONObject(i); id[i] = o.getString("id"); cl[i] = o.getString("claves"); tx[i] = o.getString("texto"); so[i] = o.getInt("solo") == 1; nf[i] = o.getInt("n"); me[i] = o.getDouble("media"); } return new Guia(id, cl, tx, so, nf, me, lee(c, "guia.bin")); }

    // ---------- carpetas ----------
    static File raiz() {
        File d = new File(Environment.getExternalStorageDirectory(), "DCIM"), mejor = d; int n = cuentaV(d); File[] l = d.listFiles(File::isDirectory);
        if (l != null) for (File f : l) { int k = cuentaV(f) + (f.getName().toLowerCase().replaceAll("[^a-z]", "").matches("videomap+ing") ? 1000 : 0); if (k > n) { n = k; mejor = f; } } return mejor;
    }
    private static int cuentaV(File d) { File[] l = d.listFiles(f -> f.isDirectory() && f.getName().toLowerCase().startsWith("v_")); return l == null ? 0 : l.length; }
    static File[] carpetas() { File[] l = raiz().listFiles(f -> f.isDirectory() && f.getName().toLowerCase().startsWith("v_")); if (l == null) l = new File[0]; Arrays.sort(l, (a, b) -> a.getName().compareToIgnoreCase(b.getName())); return l; }
    static boolean esOrigen(File f) { return f.getName().toLowerCase().replaceAll("[^a-z]", "").contains("snaptube"); }
    static List<File> archivos(File d, boolean fotos) { File[] l = d.listFiles(f -> f.isFile() && f.length() > 1000 && !f.getName().startsWith(".") && (Huella.esVideo(f.getName()) || fotos && Huella.esFoto(f.getName()))); return l == null ? new ArrayList<>() : new ArrayList<>(Arrays.asList(l)); }
    private HashSet<String> lista(String tabla) { HashSet<String> s = new HashSet<>(); try (Cursor q = base.getReadableDatabase().rawQuery("SELECT carpeta FROM " + tabla, null)) { while (q.moveToNext()) s.add(q.getString(0)); } return s; }
    // carpetas donde la app no pone nada: las que el usuario ha apagado y las «solo mías» de la guía (favoritos, colmena), si no las ha encendido
    boolean solo(String n) { int k = guia.cual(n); return k >= 0 && guia.solo[k]; }
    HashSet<String> fuera() { HashSet<String> s = lista("fuera"), d = lista("dentro"); for (File f : carpetas()) if (solo(f.getName()) && !d.contains(f.getName())) s.add(f.getName()); return s; }
    void usa(String carpeta, boolean si) { ContentValues v = new ContentValues(); v.put("carpeta", carpeta); base.getWritableDatabase().delete(si ? "fuera" : "dentro", "carpeta=?", new String[]{carpeta}); base.getWritableDatabase().insertWithOnConflict(si ? "dentro" : "fuera", null, v, 5); mira(); }

    // recuento de carpetas para la pantalla de inicio (en segundo plano)
    void mira() { hilo.execute(() -> { try { mapa = haceMapa(); } catch (Exception e) { error = String.valueOf(e.getMessage()); } }); }
    private JSONObject haceMapa() throws JSONException {
        HashSet<String> no = fuera(); JSONArray a = new JSONArray(); int origen = 0; String nom = ""; for (File f : carpetas()) { if (esOrigen(f)) { origen += archivos(f, false).size(); nom = f.getName(); continue; } int k = guia.cual(f.getName()); a.put(new JSONObject().put("n", f.getName()).put("c", archivos(f, true).size()).put("si", !no.contains(f.getName())).put("d", k < 0 ? "" : guia.texto[k])); }
        int rep = 0; try (Cursor q = base.getReadableDatabase().rawQuery("SELECT count(*) FROM v WHERE puesto IS NOT NULL AND corregido=0", null)) { if (q.moveToNext()) rep = q.getInt(0); }
        return new JSONObject().put("raiz", raiz().getPath().replace(Environment.getExternalStorageDirectory().getPath() + "/", "")).put("origen", nom).put("pendientes", origen).put("repaso", rep).put("carpetas", a);
    }

    // ---------- el trabajo ----------
    void organiza(int cuantos) { organiza(cuantos, false); }
    void organiza(int cuantos, boolean repaso) { if (ocupado) return; ocupado = true; parar = false; error = ""; fase = "prepara"; txt = "Preparando…"; hecho = 0; total = 0; resta = -1; lote = 0; Servicio.arranca(c);
        hilo.execute(() -> { try { trabaja(cuantos, repaso); fase = "hecho"; } catch (Throwable e) { android.util.Log.e("Organiza", "fallo", e); error = e.getMessage() == null ? e.toString() : e.getMessage(); fase = "error"; } finally { ocupado = false; Servicio.para(c); try { mapa = haceMapa(); } catch (Exception e) { /* se verá al volver */ } } }); }

    // repaso = volver a mirar lo que ya repartió la app (y el usuario no ha corregido) con lo que sabe ahora
    private void trabaja(int cuantos, boolean repaso) throws Exception {
        List<File> origen = new ArrayList<>(), dest = new ArrayList<>(), tuyas = new ArrayList<>(); HashSet<String> no = fuera(); for (File f : carpetas()) if (esOrigen(f)) origen.add(f); else if (!no.contains(f.getName())) dest.add(f); else if (solo(f.getName())) tuyas.add(f);
        if (origen.isEmpty()) throw new Exception("No encuentro la carpeta de SnapTube dentro de " + raiz().getName()); HashMap<String, Base.Ficha> sabe = base.todas(); HashMap<String, float[]> med = base.medidas();
        List<File> cola = new ArrayList<>(); if (repaso) { for (File d : dest) for (File f : archivos(d, false)) { Base.Ficha k = sabe.get(Base.clave(f)); if (k != null && !k.corregido && d.getName().equals(k.puesto)) cola.add(f); } } else for (File f : origen) cola.addAll(archivos(f, false)); if (cola.isEmpty()) throw new Exception(repaso ? "No hay nada que repasar" : "No queda ningún vídeo por ordenar"); HashMap<File, Long> cuando = new HashMap<>(); for (File f : cola) cuando.put(f, f.lastModified()); cola.sort((a, b) -> Long.compare(cuando.get(b), cuando.get(a)));
        if (huella == null) { txt = "Abriendo el modelo de visión…"; huella = new Huella(c); }

        // 1 · aprender: qué hay en cada carpeta. La primera vez, pocos ejemplos de cada una; cada paquete añade más. Una carpeta «crema» de un estilo enseña ese estilo
        fase = "aprende"; List<String> nom = new ArrayList<>(); List<Integer> gui = new ArrayList<>(); List<List<File>> ej = new ArrayList<>(); List<File> faltan = new ArrayList<>(); Random al = new Random(11);
        for (File d : dest) { int g = guia.cual(d.getName()); List<File> l = archivos(d, true); if (g >= 0) for (File t : tuyas) if (guia.ensena(t.getName()) == g) l.addAll(archivos(t, true)); java.util.Collections.shuffle(l, al); List<File> si = new ArrayList<>(), nuevos = new ArrayList<>(); for (File f : l) { Base.Ficha k = sabe.get(Base.clave(f)); if (k == null) { nuevos.add(f); continue; } String ahora = f.getParentFile().getName(); if (k.puesto != null && !k.puesto.equals(ahora)) { k.puesto = ahora; k.corregido = true; base.marca(k.clave, k.puesto, true); } if (repaso && k.puesto != null && !k.corregido) continue; si.add(f); }
            if (g < 0 && si.size() + nuevos.size() < 2) continue; si.sort((a, b) -> Integer.compare(sabe.get(Base.clave(b)).corregido ? 1 : 0, sabe.get(Base.clave(a)).corregido ? 1 : 0)); int meta = Math.min(EJ_MAX, Math.max(EJ_PRIMERA, si.size() + 12)); List<File> pone = new ArrayList<>(si.subList(0, Math.min(si.size(), EJ_MAX))); for (File f : nuevos) { if (pone.size() >= meta) break; pone.add(f); } for (File f : pone) if (!sabe.containsKey(Base.clave(f)) || Huella.esVideo(f.getName()) && !med.containsKey(Base.clave(f))) faltan.add(f); nom.add(d.getName()); gui.add(g); ej.add(pone); }
        if (nom.size() < 2) throw new Exception("Necesito al menos dos carpetas V_ de destino");
        pasa(faltan, sabe, med, "Aprendiendo de tus carpetas", null); if (parar) { txt = "Parado"; return; }

        // 2 · la regla que separa tus carpetas: lo que se aprende de sus vídeos más lo que has contado de cada una
        txt = "Comparando tus carpetas…"; total = 0; int C = nom.size(); List<float[]> xs = new ArrayList<>(), rs = new ArrayList<>(); List<Integer> ys = new ArrayList<>(); List<Float> ps = new ArrayList<>(); for (int k = 0; k < C; k++) for (File f : ej.get(k)) { Base.Ficha q = sabe.get(Base.clave(f)); if (q == null) continue; xs.add(q.v); rs.add(med.get(q.clave)); ys.add(k); ps.add(q.corregido ? 3f : q.puesto != null ? 0.25f : 1f); }
        int N = xs.size(), lar = -1, nl = 0, kl = 0; float[][] V = xs.toArray(new float[0][]), X = new float[N][]; int[] Y = new int[N]; float[] P = new float[N]; for (int i = 0; i < N; i++) { X[i] = Guia.suma(V[i], rs.get(i)); Y[i] = ys.get(i); P[i] = ps.get(i); } int[] G = new int[C]; for (int k = 0; k < C; k++) { G[k] = gui.get(k); if (G[k] >= 0 && guia.id[G[k]].equals("largos")) lar = k; }
        // «largos» manda por duración, salvo que tus otras carpetas estén llenas de vídeos largos: entonces solo recoge los que no encajan en otra
        for (int i = 0; i < N; i++) { float[] r = rs.get(i); if (r != null && r[Guia.DUR] > Guia.LARGO) { nl++; if (Y[i] == lar) kl++; } } final int cl0 = lar; final boolean firme = (kl + 5.4) / (nl + 6) > 0.35;
        // qué es lo normal en cada descripción: la media de tus propios vídeos de las demás carpetas
        double[] med0 = new double[C]; double[][] ve = new double[N][C]; for (int k = 0; k < C; k++) { if (G[k] < 0) continue; double s = 0, w = 0; for (int i = 0; i < N; i++) { ve[i][k] = guia.ve(V[i], G[k]); if (Y[i] != k) { double q = 1.0 / Math.max(1, ej.get(Y[i]).size()); s += ve[i][k] * q; w += q; } } double h = N / (N + 60.0); med0[k] = w == 0 ? guia.media[G[k]] : h * s / w + (1 - h) * guia.media[G[k]]; }
        double[][] g = new double[N][]; boolean[][] nop = new boolean[N][]; for (int i = 0; i < N; i++) { g[i] = encaja(G, med0, ve[i], rs.get(i), cl0, firme); nop[i] = imposible(G, rs.get(i)); }
        Clasifica cl = new Clasifica(X, Y, P, C); cl.conGuia(g, nop); android.util.Log.i("Organiza", "acierto " + cl.acierto + ", peso de la guía " + cl.peso + ", largos " + kl + "/" + nl); guardaAprendido(cl, nom, N, cl0 >= 0 && !firme);

        // 3 · repartir: cada vídeo se mueve en cuanto se decide, así que parar a medias no estropea nada
        fase = "ordena"; List<File> lista = new ArrayList<>(cola.subList(0, Math.min(cuantos <= 0 ? cola.size() : cuantos, cola.size()))); ContentValues v = new ContentValues(); v.put("fecha", System.currentTimeMillis()); lote = base.getWritableDatabase().insert("lote", null, v); final long mio = lote; final int[] cambian = {0};
        pasa(lista, sabe, med, repaso ? "Repasando" : "Repartiendo", (f, k) -> { ContentValues m = new ContentValues(); String de = f.getParentFile().getName(); m.put("lote", mio); m.put("clave", k == null ? Base.clave(f) : k.clave); m.put("de", de); if (k == null) { if (repaso) return; m.put("a", de); m.put("fallo", "No se puede leer"); m.put("seguro", 0); } else { float[] r = med.get(k.clave); double[] vk = new double[C]; for (int i = 0; i < C; i++) if (G[i] >= 0) vk[i] = guia.ve(k.v, G[i]); double[] gk = encaja(G, med0, vk, r, cl0, firme); Clasifica.Voto q = cl.decide(Guia.suma(k.v, r), gk, imposible(G, r)); String a = nom.get(q.clase); if (repaso && (a.equals(de) || q.seguro < 0.05)) return; int rep = 0; for (int i = 0; i < N; i++) if (Y[i] == q.clase && Clasifica.punto(k.v, V[i]) > 1.64 * 0.985) { rep = 1; break; } File z = mueve(f, new File(raiz(), a)); m.put("a", z == null ? de : a); m.put("segunda", nom.get(q.segunda)); m.put("seguro", q.seguro); m.put("repetido", rep); m.put("motivo", motivo(G[q.clase], q, r)); if (z == null) m.put("fallo", "Android no me ha dejado moverlo"); else { cambian[0]++; String nk = Base.clave(z); if (!nk.equals(k.clave)) { File mi = mini(k.clave); k.clave = nk; mi.renameTo(mini(nk)); if (r != null) base.mide(nk, r); m.put("clave", nk); } k.puesto = a; k.corregido = false; base.guarda(k); carpetaU = a; } } base.getWritableDatabase().insert("mov", null, m); });
        if (repaso && cambian[0] == 0) { base.getWritableDatabase().delete("lote", "id=?", new String[]{"" + mio}); lote = 0; if (!parar) error = "Repasados " + hecho + ": todos estaban en su sitio"; }
        txt = parar ? "Parado" : "Listo"; Servicio.avisa(c, repaso ? txt + ": " + hecho + " repasados, " + cambian[0] + " cambian de carpeta" : txt + ": " + hecho + " vídeos repartidos", 1, 0);
    }
    private double[] encaja(int[] G, double[] media, double[] ve, float[] r, int lar, boolean firme) { double[] g = new double[G.length]; for (int k = 0; k < G.length; k++) if (k == lar) g[k] = r != null && r[Guia.DUR] > Guia.LARGO ? firme ? 40 : 0.5 : -0.5; else if (G[k] >= 0) g[k] = guia.encaja(G[k], ve[k] - media[k], r); return g; }
    private boolean[] imposible(int[] G, float[] r) { boolean[] b = new boolean[G.length]; for (int k = 0; k < G.length; k++) b[k] = guia.imposible(G[k], r); return b; }
    // por qué ha ido ahí, en pocas palabras
    private String motivo(int g, Clasifica.Voto q, float[] r) { String i = g < 0 ? "" : guia.id[g]; if (i.equals("largos") && r != null) return "Dura " + (int) (r[Guia.DUR] / 60) + ":" + String.format(java.util.Locale.ROOT, "%02d", Math.round(r[Guia.DUR]) % 60); if (g < 0 || !q.porGuia) return "Se parece a los que ya tienes ahí"; switch (i) { case "lento": return "Se mueve muy despacio"; case "rapidos": return "Cambia muy deprisa"; case "estrobo": return "Da destellos"; case "tenues": return "Es muy sutil"; case "4k": return "Tiene muchísimo detalle"; default: return "Encaja con lo que me contaste de esa carpeta"; } }

    interface Alacabar { void con(File f, Base.Ficha k); }
    // calcula las huellas que faltan: varios vídeos se abren a la vez mientras el modelo mira el anterior
    private void pasa(List<File> l, HashMap<String, Base.Ficha> sabe, HashMap<String, float[]> med, String que, Alacabar fin) throws Exception {
        hecho = 0; total = l.size(); resta = -1; long t0 = System.nanoTime(); ArrayDeque<Object[]> d = new ArrayDeque<>(); int i = 0; double ritmo = -1; long ta = t0;
        while ((i < l.size() || !d.isEmpty()) && !(parar && d.isEmpty())) { while (!parar && i < l.size() && d.size() < A_LA_VEZ) { File f = l.get(i++); String k = Base.clave(f); boolean ver = !sabe.containsKey(k) || !mini(k).exists(), medir = Huella.esVideo(f.getName()) && !med.containsKey(k); d.add(new Object[]{f, k, !ver && !medir ? null : ojos.submit(() -> { Huella.Fotos x = ver ? Huella.mira(f, mini(k)) : null; return new Object[]{x, medir ? Rasgos.mide(f) : null}; })}); }
            Object[] o = d.poll(); if (o == null) break; File f = (File) o[0]; String k = (String) o[1]; txt = que + " · " + f.getParentFile().getName(); Base.Ficha h = sabe.get(k);
            if (o[2] != null) try { Object[] z = (Object[]) ((Future<?>) o[2]).get(); Huella.Fotos x = (Huella.Fotos) z[0]; float[] r = (float[]) z[1]; if (r != null) { med.put(k, r); base.mide(k, r); } if (h == null && x != null) { h = new Base.Ficha(); h.clave = k; h.v = huella.calcula(x); base.guarda(h); sabe.put(k, h); } } catch (Exception e) { android.util.Log.w("Organiza", f.getName() + ": " + e); }
            ultimo = h == null ? ultimo : h.clave; if (fin != null) { fin.con(f, h); if (h != null) ultimo = h.clave; } hecho++; long ah = System.nanoTime(); double s = (ah - ta) / 1e9; ta = ah; ritmo = ritmo < 0 ? s : ritmo * 0.92 + s * 0.08; resta = hecho < 4 ? -1 : (l.size() - hecho) * Math.max(ritmo, (ah - t0) / 1e9 / hecho * 0.5); if (hecho % 3 == 0) Servicio.avisa(c, txt, hecho, total); }
    }

    private void guardaAprendido(Clasifica cl, List<String> nom, int n, boolean largosBlando) throws JSONException {
        JSONArray lios = new JSONArray(); List<int[]> p = new ArrayList<>(); for (int a = 0; a < nom.size(); a++) for (int b = a + 1; b < nom.size(); b++) { int s = cl.confunde[a][b] + cl.confunde[b][a]; if (s > 1) p.add(new int[]{s, a, b}); } p.sort((x, y) -> y[0] - x[0]); for (int i = 0; i < Math.min(3, p.size()); i++) lios.put(new JSONArray().put(nom.get(p.get(i)[1])).put(nom.get(p.get(i)[2])));
        c.getSharedPreferences("o", 0).edit().putString("aprendido", new JSONObject().put("acierto", cl.acierto).put("ejemplos", n).put("lios", lios).put("largos", largosBlando).toString()).apply();
    }

    // ---------- mover ----------
    File mueve(File f, File carpeta) {
        if (!carpeta.isDirectory() && !carpeta.mkdirs()) return null; String n = f.getName(); int p = n.lastIndexOf('.'); String a = p > 0 ? n.substring(0, p) : n, b = p > 0 ? n.substring(p) : ""; File d = new File(carpeta, n); for (int i = 2; d.exists() && i < 500; i++) d = new File(carpeta, a + " (" + i + ")" + b); if (d.exists() || !f.renameTo(d)) return null;
        MediaScannerConnection.scanFile(c, new String[]{f.getPath(), d.getPath()}, null, null); return d;
    }
    private File busca(String carpeta, String clave) { int p = clave.lastIndexOf('|'); File f = new File(new File(raiz(), carpeta), clave.substring(0, p)); return f.exists() && String.valueOf(f.length()).equals(clave.substring(p + 1)) ? f : null; }
    File mini(String clave) { return new File(minis, Integer.toHexString(clave.hashCode()) + Long.toHexString(clave.length()) + ".jpg"); }
    File archivo(long mov) { try (Cursor q = base.getReadableDatabase().rawQuery("SELECT a, clave FROM mov WHERE id=?", new String[]{"" + mov})) { return q.moveToNext() ? busca(q.getString(0), q.getString(1)) : null; } }

    // corregir: el vídeo va a la carpeta que dice el usuario y ese ejemplo cuenta el triple la próxima vez
    synchronized String cambia(long mov, String carpeta) { try (Cursor q = base.getReadableDatabase().rawQuery("SELECT a, clave FROM mov WHERE id=?", new String[]{"" + mov})) { if (!q.moveToNext()) return "No lo encuentro"; File f = busca(q.getString(0), q.getString(1)); if (f == null) return "Ese vídeo ya no está ahí"; if (q.getString(0).equals(carpeta)) return ""; File r = mueve(f, new File(raiz(), carpeta)); if (r == null) return "Android no me ha dejado moverlo"; String k = q.getString(1), nk = Base.clave(r); if (!nk.equals(k)) { ContentValues v = new ContentValues(); v.put("clave", nk); base.getWritableDatabase().update("v", v, "clave=?", new String[]{k}); mini(k).renameTo(mini(nk)); } ContentValues v = new ContentValues(); v.put("a", carpeta); v.put("clave", nk); v.put("seguro", 9); base.getWritableDatabase().update("mov", v, "id=?", new String[]{"" + mov}); boolean o = esOrigen(new File(carpeta)); base.marca(nk, o ? null : carpeta, !o); return ""; } }

    synchronized int[] deshace(long id) { int si = 0, no = 0; try (Cursor q = base.getReadableDatabase().rawQuery("SELECT a, clave, de FROM mov WHERE lote=? AND a<>de", new String[]{"" + id})) { while (q.moveToNext()) { File f = busca(q.getString(0), q.getString(1)); if (f != null && mueve(f, new File(raiz(), q.getString(2))) != null) { si++; base.marca(q.getString(1), null, false); } else no++; } } ContentValues v = new ContentValues(); v.put("deshecho", 1); base.getWritableDatabase().update("lote", v, "id=?", new String[]{"" + id}); mira(); return new int[]{si, no}; }

    // ---------- lo que lee la pantalla ----------
    String estado() throws JSONException { return new JSONObject().put("fase", fase).put("ocupado", ocupado).put("txt", txt).put("hecho", hecho).put("total", total).put("resta", resta).put("error", error).put("lote", lote).put("mini", ultimo.isEmpty() ? "" : mini(ultimo).getName()).put("carpeta", carpetaU).put("mapa", mapa).put("aprendido", new JSONObject(c.getSharedPreferences("o", 0).getString("aprendido", "{}"))).toString(); }
    String lotes() throws JSONException { JSONArray a = new JSONArray(); try (Cursor q = base.getReadableDatabase().rawQuery("SELECT l.id, l.fecha, l.deshecho, count(m.id) FROM lote l JOIN mov m ON m.lote=l.id GROUP BY l.id ORDER BY l.id DESC LIMIT 60", null)) { while (q.moveToNext()) a.put(new JSONObject().put("id", q.getLong(0)).put("fecha", q.getLong(1)).put("deshecho", q.getInt(2) == 1).put("n", q.getInt(3))); } return a.toString(); }
    String lote(long id) throws JSONException { JSONArray a = new JSONArray(); try (Cursor q = base.getReadableDatabase().rawQuery("SELECT id, clave, a, segunda, seguro, repetido, fallo, motivo FROM mov WHERE lote=? ORDER BY a COLLATE NOCASE, seguro", new String[]{"" + id})) { while (q.moveToNext()) { String k = q.getString(1); a.put(new JSONObject().put("id", q.getLong(0)).put("n", k.substring(0, k.lastIndexOf('|'))).put("a", q.getString(2)).put("s", q.getString(3)).put("q", q.getDouble(4)).put("r", q.getInt(5)).put("f", q.getString(6)).put("p", q.getString(7)).put("m", mini(k).getName())); } } return a.toString(); }
}
