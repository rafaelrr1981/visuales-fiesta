package com.leafar.organiza;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

// La pantalla es una página propia (assets/index.html) que habla con Motor por el puente «Org». Todo va por una dirección interna: nada sale a internet
public class Inicio extends Activity {
    static final String CASA = "https://organiza.local/"; WebView web; Motor m;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b); m = Motor.de(this); web = new WebView(this); WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setTextZoom(100); web.setBackgroundColor(0xff000000); web.addJavascriptInterface(new Puente(), "Org"); web.setWebViewClient(new Cliente()); setContentView(web); web.loadUrl(CASA + "index.html");
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != 0) requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
        if (permiso()) m.mira(); prueba(getIntent());
    }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); prueba(i); }
    private void prueba(Intent i) { if (i != null && permiso() && i.getIntExtra("organiza", -1) >= 0) m.organiza(i.getIntExtra("organiza", 100)); }   // la usa la prueba automática
    @Override protected void onResume() { super.onResume(); if (permiso() && !m.ocupado) m.mira(); web.evaluateJavascript("window.vuelve&&vuelve()", null); }
    @Override public void onBackPressed() { web.evaluateJavascript("window.atras?atras():false", r -> { if (!"true".equals(r)) moveTaskToBack(true); }); }
    static boolean permiso() { return Environment.isExternalStorageManager(); }

    class Puente {
        @JavascriptInterface public boolean permiso() { return Inicio.permiso(); }
        @JavascriptInterface public void pidePermiso() { runOnUiThread(() -> { try { startActivity(new Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:" + getPackageName()))); } catch (Exception e) { startActivity(new Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION)); } }); }
        @JavascriptInterface public String estado() { try { return m.estado(); } catch (Exception e) { return "{}"; } }
        @JavascriptInterface public void mira() { if (!m.ocupado) m.mira(); }
        @JavascriptInterface public void organiza(int n) { m.organiza(n); }
        @JavascriptInterface public void repasa() { m.organiza(0, true); }
        @JavascriptInterface public void para() { m.parar = true; }
        @JavascriptInterface public String lotes() { try { return m.lotes(); } catch (Exception e) { return "[]"; } }
        @JavascriptInterface public String lote(String id) { try { return m.lote(Long.parseLong(id)); } catch (Exception e) { return "[]"; } }
        @JavascriptInterface public String cambia(String id, String carpeta) { return m.ocupado ? "Espera a que acabe este paquete" : m.cambia(Long.parseLong(id), carpeta); }
        @JavascriptInterface public String deshace(String id) { if (m.ocupado) return "[0,0]"; int[] r = m.deshace(Long.parseLong(id)); return "[" + r[0] + "," + r[1] + "]"; }
        @JavascriptInterface public void usa(String carpeta, boolean si) { if (!m.ocupado) m.usa(carpeta, si); }
    }

    class Cliente extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !r.getUrl().toString().startsWith(CASA); }
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            String u = r.getUrl().getPath(); if (!"organiza.local".equals(r.getUrl().getHost()) || u == null) return new WebResourceResponse("text/plain", "utf-8", 403, "No", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
            try { if (u.startsWith("/mini/")) return new WebResourceResponse("image/jpeg", null, new FileInputStream(new File(m.minis, new File(u).getName()))); if (u.startsWith("/video/")) return video(m.archivo(Long.parseLong(new File(u).getName())), r.getRequestHeaders().get("Range")); String n = u.length() < 2 ? "index.html" : u.substring(1); return new WebResourceResponse(n.endsWith(".html") ? "text/html" : n.endsWith(".woff2") ? "font/woff2" : "application/octet-stream", n.endsWith(".html") ? "utf-8" : null, getAssets().open(n)); }
            catch (Exception e) { return new WebResourceResponse("text/plain", "utf-8", 404, "No esta", new HashMap<>(), new ByteArrayInputStream(new byte[0])); }
        }
        // el vídeo por trozos, como lo pide el reproductor
        private WebResourceResponse video(File f, String rango) throws IOException {
            if (f == null) throw new IOException("no está"); long n = f.length(), a = 0, b = n - 1; Map<String, String> h = new HashMap<>(); h.put("Accept-Ranges", "bytes"); int c = 200; if (rango != null && rango.startsWith("bytes=")) { String[] p = rango.substring(6).split("-", 2); if (!p[0].isEmpty()) a = Long.parseLong(p[0]); if (p.length > 1 && !p[1].isEmpty()) b = Math.min(b, Long.parseLong(p[1])); c = 206; h.put("Content-Range", "bytes " + a + "-" + b + "/" + n); } final long largo = b - a + 1; h.put("Content-Length", "" + largo); FileInputStream i = new FileInputStream(f); i.getChannel().position(a);
            InputStream s = new FilterInputStream(i) { long q = largo; @Override public int read() throws IOException { if (q <= 0) return -1; int x = super.read(); if (x >= 0) q--; return x; } @Override public int read(byte[] d, int o, int l) throws IOException { if (q <= 0) return -1; int x = super.read(d, o, (int) Math.min(l, q)); if (x > 0) q -= x; return x; } }; String e = f.getName().toLowerCase(); return new WebResourceResponse(e.endsWith(".webm") ? "video/webm" : "video/mp4", null, c, c == 206 ? "Partial Content" : "OK", h, s);
        }
    }
}
