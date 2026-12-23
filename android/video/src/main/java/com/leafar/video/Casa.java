package com.leafar.video;

import android.annotation.SuppressLint;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.MutableContextWrapper;
import android.content.pm.ApplicationInfo;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.BufferedOutputStream;
import java.io.ByteArrayInputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;

// La web de LEA-FAR Vídeo (la publicada, que se actualiza sola). No vive en la pantalla, sino en la app: si se minimiza o se quita de recientes a mitad de
// un vídeo, sigue. Mientras trabaja, la página cree que está a la vista; si no, Android le frenaría los relojes y le vaciaría la gráfica.
@SuppressLint("StaticFieldLeak")
class Casa {
    static final String CASA = "https://rafaelrr1981.github.io/visuales-fiesta/video/", TAG = "LeaFarVideo"; static final Handler ui = new Handler(Looper.getMainLooper());
    static Vista web; static MutableContextWrapper cw; static Context app; static Inicio pantalla; static boolean trabaja, lista, depura; static ValueCallback<Uri[]> elige; static List<Uri> traidos = new ArrayList<>(); static String alCargar;
    static final HashMap<String, Salida> salidas = new HashMap<>(); static class Salida { OutputStream o; Uri u; }

    static class Vista extends WebView {
        int real = View.VISIBLE; Vista(Context c) { super(c); }
        @Override protected void onWindowVisibilityChanged(int v) { real = v; super.onWindowVisibilityChanged(trabaja ? View.VISIBLE : v); }
        void repasa() { super.onWindowVisibilityChanged(trabaja || !isAttachedToWindow() ? View.VISIBLE : real); }
    }

    static WebView de(Inicio a) {
        pantalla = a; app = a.getApplicationContext(); depura = (app.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        if (web == null) crea(a); else { cw.setBaseContext(a); if (web.getParent() != null) ((ViewGroup) web.getParent()).removeView(web); } return web;
    }
    private static void crea(Context a) {
        WebView.setWebContentsDebuggingEnabled(depura); cw = new MutableContextWrapper(a); web = new Vista(cw); lista = false; WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setSupportZoom(false); s.setTextZoom(100); s.setUserAgentString(s.getUserAgentString() + " LeaFarApp");
        web.setBackgroundColor(0xff000000); web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false); web.addJavascriptInterface(new Puente(), "LeaFarVideo"); web.setWebViewClient(new Cliente()); web.setWebChromeClient(new Cromo()); web.loadUrl(CASA + "index.html");
    }
    // la pantalla se cierra: si hay trabajo, la web se queda; si no, también se va
    static void suelta(Inicio a) { if (pantalla != a) return; pantalla = null; if (web == null) return; if (web.getParent() != null) ((ViewGroup) web.getParent()).removeView(web); cw.setBaseContext(app); if (!trabaja) tira(); }
    static void tira() { if (web != null) { web.destroy(); web = null; } lista = false; trabaja = false; Servicio.para(app); }
    static void js(String q) { ui.post(() -> { if (web != null) web.evaluateJavascript(q, null); }); }
    static void trae(List<Uri> l) { traidos = l; if (lista) entrega(); }
    static void entrega() { if (traidos.isEmpty()) return; StringBuilder b = new StringBuilder("window.traeApp&&traeApp(["); for (int i = 0; i < traidos.size(); i++) b.append(i > 0 ? "," : "").append(org.json.JSONObject.quote(nombre(traidos.get(i)))); js(b.append("])").toString()); }
    static String nombre(Uri u) { try (android.database.Cursor c = app.getContentResolver().query(u, new String[]{android.provider.OpenableColumns.DISPLAY_NAME}, null, null, null)) { if (c != null && c.moveToFirst() && c.getString(0) != null) return c.getString(0); } catch (Exception e) { /* sin nombre */ } return "video.mp4"; }

    static class Puente {
        @JavascriptInterface public void trabaja() { ui.post(() -> { if (trabaja) return; trabaja = true; Servicio.titulo = "LEA-FAR Vídeo"; Servicio.texto = "Preparando"; Servicio.mil = 0; Servicio.arranca(app); }); }
        @JavascriptInterface public void descansa() { ui.post(() -> { trabaja = false; Servicio.para(app); if (web != null) web.repasa(); }); }
        @JavascriptInterface public void avance(String t, String x, int mil) { if (depura) Log.i(TAG, "avance " + mil + " " + x + (oculta() ? " [detrás]" : " [a la vista]")); ui.post(() -> { if (trabaja) Servicio.avance(app, t, x, mil); }); }
        @JavascriptInterface public void listo(String t, String x) { Log.i(TAG, "listo " + t + ": " + x); Servicio.listo(app, t, x); }
        @JavascriptInterface public boolean oculta() { return pantalla == null || !pantalla.delante; }
        @JavascriptInterface public void lista() { if (depura) Log.i(TAG, "página lista"); ui.post(() -> { lista = true; entrega(); if (depura && alCargar != null) { js(alCargar); alCargar = null; } }); }
        // guardar en la galería (Películas/LEA-FAR), por trozos
        @JavascriptInterface public String abre(String n) { try { ContentValues v = new ContentValues(); v.put(MediaStore.Video.Media.DISPLAY_NAME, n.replaceAll("[\\\\/:*?\"<>|]", " ")); v.put(MediaStore.Video.Media.MIME_TYPE, "video/mp4"); v.put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/LEA-FAR"); v.put(MediaStore.Video.Media.IS_PENDING, 1); Salida s = new Salida(); s.u = app.getContentResolver().insert(MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), v); s.o = new BufferedOutputStream(app.getContentResolver().openOutputStream(s.u), 1 << 20); String id = s.u.toString(); synchronized (salidas) { salidas.put(id, s); } return id; } catch (Exception e) { Log.w(TAG, "abre", e); return ""; } }
        @JavascriptInterface public boolean escribe(String id, String b64) { Salida s; synchronized (salidas) { s = salidas.get(id); } if (s == null) return false; try { s.o.write(Base64.decode(b64, Base64.DEFAULT)); return true; } catch (Exception e) { Log.w(TAG, "escribe", e); return false; } }
        @JavascriptInterface public boolean cierra(String id, boolean bien) { Salida s; synchronized (salidas) { s = salidas.remove(id); } if (s == null) return false; try { s.o.close(); if (bien) { ContentValues v = new ContentValues(); v.put(MediaStore.Video.Media.IS_PENDING, 0); app.getContentResolver().update(s.u, v, null, null); return true; } } catch (Exception e) { Log.w(TAG, "cierra", e); } try { app.getContentResolver().delete(s.u, null, null); } catch (Exception e) { /* nada que borrar */ } return false; }
        @JavascriptInterface public void comparte(String id) { ui.post(() -> { try { Intent i = new Intent(Intent.ACTION_SEND).setType("video/mp4").putExtra(Intent.EXTRA_STREAM, Uri.parse(id)).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(android.content.ClipData.newRawUri("", Uri.parse(id))); if (pantalla != null) pantalla.startActivity(Intent.createChooser(i, null)); } catch (Exception e) { Log.w(TAG, "comparte", e); } }); }
        @JavascriptInterface public void copia(String t) { ui.post(() -> app.getSystemService(android.content.ClipboardManager.class).setPrimaryClip(android.content.ClipData.newPlainText("LEA-FAR", t))); }
    }

    static class Cromo extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) { if (elige != null) elige.onReceiveValue(null); elige = cb; try { Intent i = p.createIntent(); if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true); pantalla.startActivityForResult(i, 7); return true; } catch (Exception e) { elige = null; return false; } }
        @Override public Bitmap getDefaultVideoPoster() { return Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888); }
        @Override public boolean onConsoleMessage(android.webkit.ConsoleMessage m) { if (depura) Log.i(TAG, "web: " + m.message()); return true; }
    }

    static class Cliente extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            String u = r.getUrl().toString(); if (u.startsWith(CASA)) return false;
            try { Intent i = u.startsWith("intent:") ? Intent.parseUri(u, Intent.URI_INTENT_SCHEME) : new Intent(Intent.ACTION_VIEW, r.getUrl()); i.addCategory(Intent.CATEGORY_BROWSABLE); i.setComponent(null); i.setSelector(null); if (pantalla != null) pantalla.startActivity(i); } catch (Exception e) { js("window.noAbre&&noAbre()"); } return true;
        }
        // los vídeos que llegan de Compartir se sirven a la página como si fueran suyos
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            String u = r.getUrl().toString(); if (!u.startsWith(CASA + "_app/entrada/")) return null; HashMap<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-store");
            try { Uri q = traidos.get(Integer.parseInt(r.getUrl().getLastPathSegment())); String t = app.getContentResolver().getType(q); return new WebResourceResponse(t == null ? "video/mp4" : t, null, 200, "OK", h, app.getContentResolver().openInputStream(q)); } catch (Exception e) { Log.w(TAG, "entrada", e); return new WebResourceResponse("text/plain", "utf-8", 404, "No esta", h, new ByteArrayInputStream(new byte[0])); }
        }
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            Log.w(TAG, "la web se ha cerrado, fallo=" + d.didCrash()); boolean t = trabaja; Inicio p = pantalla; if (v.getParent() != null) ((ViewGroup) v.getParent()).removeView(v); tira(); if (t) Servicio.listo(app, "El vídeo no se ha terminado", "El teléfono se ha quedado sin memoria. Ábrela y prueba otra vez."); if (p != null) p.pon(); return true;
        }
        @Override public void onReceivedError(WebView v, WebResourceRequest r, android.webkit.WebResourceError e) { if (r.isForMainFrame()) v.loadDataWithBaseURL(null, "<body style='background:#000;color:#00f0ff;font:22px monospace;padding:40px 24px'>La primera vez hace falta conexión a internet.<br><br><a style='color:#fff' href='" + CASA + "index.html'>Volver a intentarlo</a>", "text/html", "utf-8", null); }
    }
}
