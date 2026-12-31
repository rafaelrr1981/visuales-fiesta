package com.leafar.visuals;

// LEA-FAR VISUALS para Android: envuelve la web de los visuales (siempre la versión publicada, que se actualiza sola) y
// hace lo que un navegador no puede: usar el proyector conectado por USB-C → HDMI como segunda pantalla independiente,
// igual que la galería o el reproductor de vídeo. Cuando la web pulsa ⛶ se abre en el proyector una «presentación» de
// Android con salida.html, que recibe la imagen del teléfono por WebRTC (dentro del propio teléfono); si WebRTC no
// conecta, la web manda fotogramas JPEG y se pintan aquí directamente. El teléfono sigue con los controles.
// El puente «LeaFar» (web del teléfono) y «LeaFarOut» (web del proyector) se pasan los mensajes de la conexión.

import android.Manifest;
import android.app.Activity;
import android.app.Presentation;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.hardware.display.DisplayManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.Display;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.JavascriptInterface;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;

public class MainActivity extends Activity {
    static final String BASE = "https://rafaelrr1981.github.io/visuales-fiesta/";
    static final int REQ_PERMS = 1, REQ_MEDIA = 2, REQ_FILE = 7;

    WebView web;
    OutScreen out;
    DisplayManager dm;
    final Handler ui = new Handler(Looper.getMainLooper());
    PermissionRequest pendingPerm;
    ValueCallback<Uri[]> fileCb;
    boolean immersive = true;
    long backT = 0;
    final HashMap<String, Sink> sinks = new HashMap<>();

    static class Sink { OutputStream os; Uri uri; String name; boolean video; }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);   // la pantalla del teléfono no se apaga mientras se usa
        if (Build.VERSION.SDK_INT >= 28) w.getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        WebView.setWebContentsDebuggingEnabled(true);

        web = new WebView(this);
        setup(web);
        web.addJavascriptInterface(new Bridge(), "LeaFar");
        web.setWebChromeClient(new Chrome());
        web.setWebViewClient(new Client());
        setContentView(web);
        setFullScreen(true);

        dm = (DisplayManager) getSystemService(Context.DISPLAY_SERVICE);
        dm.registerDisplayListener(displays, ui);
        askPerms();
        // el motor de la web con la misma prioridad que la app, también minimizada (así Android no lo descarta primero)
        if (Build.VERSION.SDK_INT >= 26) web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        KeepAlive.start(this);
        web.loadUrl(BASE + "index.html?app=android");
    }

    static void setup(WebView v) {
        WebSettings s = v.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setUserAgentString(s.getUserAgentString() + " LeaFarApp");
        v.setBackgroundColor(Color.BLACK);
    }

    // ---------- permisos de cámara y micrófono ----------
    void askPerms() {
        List<String> need = new ArrayList<>();
        for (String p : new String[]{Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO})
            if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) need.add(p);
        if (Build.VERSION.SDK_INT < 29 && checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED)
            need.add(Manifest.permission.WRITE_EXTERNAL_STORAGE);
        if (!need.isEmpty()) requestPermissions(need.toArray(new String[0]), REQ_PERMS);
    }

    String[] allowed(PermissionRequest r) {
        List<String> ok = new ArrayList<>();
        for (String res : r.getResources()) {
            if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res) && checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) ok.add(res);
            else if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res) && checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) ok.add(res);
        }
        return ok.toArray(new String[0]);
    }

    boolean missing(PermissionRequest r) {
        for (String res : r.getResources()) {
            if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res) && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) return true;
            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res) && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) return true;
        }
        return false;
    }

    void answer(PermissionRequest r) {
        String[] ok = allowed(r);
        if (ok.length > 0) r.grant(ok); else r.deny();
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        super.onRequestPermissionsResult(req, perms, res);
        if (pendingPerm != null) { PermissionRequest r = pendingPerm; pendingPerm = null; answer(r); }
    }

    class Chrome extends WebChromeClient {
        @Override
        public void onPermissionRequest(final PermissionRequest r) {
            ui.post(() -> {
                if (!missing(r)) { answer(r); return; }
                pendingPerm = r;
                requestPermissions(new String[]{Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO}, REQ_MEDIA);
            });
        }

        @Override
        public void onPermissionRequestCanceled(PermissionRequest r) { if (pendingPerm == r) pendingPerm = null; }

        // elegir fotos y vídeos de la galería (añadir invitados, foto fija, vídeos…)
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (fileCb != null) fileCb.onReceiveValue(null);
            fileCb = cb;
            try {
                Intent i = p.createIntent();
                i.addCategory(Intent.CATEGORY_OPENABLE);
                String[] acc = p.getAcceptTypes();
                if (acc != null && acc.length > 0) {
                    List<String> types = new ArrayList<>();
                    for (String a : acc) for (String t : a.split(",")) { t = t.trim(); if (t.contains("/")) types.add(t); }
                    if (types.size() > 1) { i.setType("*/*"); i.putExtra(Intent.EXTRA_MIME_TYPES, types.toArray(new String[0])); }
                    else if (types.size() == 1) i.setType(types.get(0));
                }
                if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                startActivityForResult(Intent.createChooser(i, "Elegir archivo"), REQ_FILE);
                return true;
            } catch (ActivityNotFoundException e) {
                fileCb = null;
                return false;
            }
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == REQ_FILE && fileCb != null) {
            Uri[] r = null;
            if (res == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    int n = data.getClipData().getItemCount();
                    r = new Uri[n];
                    for (int i = 0; i < n; i++) r[i] = data.getClipData().getItemAt(i).getUri();
                } else if (data.getData() != null) r = new Uri[]{data.getData()};
            }
            fileCb.onReceiveValue(r);
            fileCb = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    class Client extends WebViewClient {
        // la web de los visuales se queda dentro; cualquier otro enlace se abre fuera (navegador, descargas…)
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (u.toString().startsWith(BASE)) return false;
            try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* nada que abra el enlace */ }
            return true;
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            // si el motor de la web se cae, se cierra el proyector y se vuelve a cargar: la web retoma la sesión donde estaba
            hideOut(false);
            recreate();
            return true;
        }
    }

    // ---------- pantallas externas ----------
    final DisplayManager.DisplayListener displays = new DisplayManager.DisplayListener() {
        @Override public void onDisplayAdded(int id) { notifyDisplays(); }
        @Override public void onDisplayRemoved(int id) {
            if (out != null && out.getDisplay() != null && out.getDisplay().getDisplayId() == id) hideOut(true);
            notifyDisplays();
        }
        @Override public void onDisplayChanged(int id) { notifyDisplays(); }
    };

    String displaysJson() {
        JSONArray a = new JSONArray();
        if (dm == null) return "[]";
        for (Display d : dm.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION)) {
            try {
                JSONObject o = new JSONObject();
                Display.Mode m = d.getMode();
                o.put("id", d.getDisplayId());
                o.put("name", d.getName());
                o.put("w", m.getPhysicalWidth());
                o.put("h", m.getPhysicalHeight());
                o.put("hz", (double) m.getRefreshRate());
                a.put(o);
            } catch (Exception e) { /* pantalla que desaparece mientras se lee */ }
        }
        return a.toString();
    }

    void notifyDisplays() { js(web, "window.__lfDisplay&&window.__lfDisplay(" + JSONObject.quote(displaysJson()) + ")"); }

    static void js(WebView v, String code) { if (v != null) v.evaluateJavascript(code, null); }

    void showOut(int id) {
        if (out != null && out.isShowing()) return;
        Display d = null;
        for (Display x : dm.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION)) if (id <= 0 || x.getDisplayId() == id) { d = x; break; }
        if (d == null) { toast("No hay proyector conectado"); js(web, "window.__lfSig&&window.__lfSig('{\"t\":\"closed\"}')"); return; }
        out = new OutScreen(this, d);
        try {
            out.show();
        } catch (WindowManager.InvalidDisplayException e) {
            out = null;
            toast("No se pudo abrir el proyector");
            js(web, "window.__lfSig&&window.__lfSig('{\"t\":\"closed\"}')");
        }
    }

    void hideOut(boolean tellWeb) {
        OutScreen o = out;
        out = null;
        if (o != null) {
            try { o.dismiss(); } catch (Exception e) { /* ya cerrada */ }
            o.destroyWeb();
        }
        if (tellWeb) js(web, "window.__lfSig&&window.__lfSig('{\"t\":\"closed\"}')");
    }

    // lo que se ve en el proyector: la web de salida (WebRTC) o, en modo básico, una imagen que se cambia en cada fotograma
    class OutScreen extends Presentation {
        WebView view;
        ImageView img;

        OutScreen(Context c, Display d) { super(c, d); }

        @Override
        protected void onCreate(Bundle b) {
            super.onCreate(b);
            Window w = getWindow();
            if (w != null) w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            FrameLayout root = new FrameLayout(getContext());
            root.setBackgroundColor(Color.BLACK);
            view = new WebView(getContext());
            setup(view);
            view.addJavascriptInterface(new OutBridge(), "LeaFarOut");
            view.setWebViewClient(new WebViewClient());
            img = new ImageView(getContext());
            img.setScaleType(ImageView.ScaleType.FIT_CENTER);
            img.setBackgroundColor(Color.BLACK);
            img.setVisibility(View.GONE);
            root.addView(view, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            root.addView(img, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            setContentView(root);
            view.loadUrl(BASE + "salida.html");
        }

        void frameMode(boolean on) {
            if (img == null) return;
            img.setVisibility(on ? View.VISIBLE : View.GONE);
            view.setVisibility(on ? View.INVISIBLE : View.VISIBLE);
        }

        void frame(Bitmap b) {
            if (img == null || b == null) return;
            if (img.getVisibility() != View.VISIBLE) frameMode(true);
            img.setImageBitmap(b);
        }

        void destroyWeb() {
            if (view != null) {
                try {
                    ViewGroup p = (ViewGroup) view.getParent();
                    if (p != null) p.removeView(view);
                    view.destroy();
                } catch (Exception e) { /* ya destruida */ }
                view = null;
            }
        }

        @Override
        public void onDisplayRemoved() {
            super.onDisplayRemoved();
            ui.post(() -> { if (out == OutScreen.this) hideOut(true); });
        }
    }

    // puente de la web del proyector: solo devuelve las señales de la conexión al teléfono
    class OutBridge {
        @JavascriptInterface
        public void signal(final String msg) {
            ui.post(() -> js(web, "window.__lfSig&&window.__lfSig(" + JSONObject.quote(msg) + ")"));
        }
    }

    // ---------- puente con la web del teléfono ----------
    // mando sin internet (Lan.java): se enciende al abrir el panel del mando; los mensajes para la app entran en la web por self.__lanLlega(tema, texto)
    final Lan lan = new Lan(r -> getAssets().open("mando/" + r));
    class Bridge {
        @JavascriptInterface public String displays() { return displaysJson(); }

        @JavascriptInterface public String lan() {
            if (lan.oido == null) lan.oido = (t, m) -> ui.post(() -> { if (web != null) web.evaluateJavascript("self.__lanLlega&&self.__lanLlega(" + org.json.JSONObject.quote(t) + "," + org.json.JSONObject.quote(m) + ")", null); });
            boolean ok = lan.arranca(); return "{\"ok\":" + ok + ",\"ip\":" + org.json.JSONObject.quote(Lan.ip()) + ",\"puerto\":" + Lan.PUERTO + "}";
        }
        @JavascriptInterface public void lanSub(String t) { lan.mios.add(t); }
        @JavascriptInterface public void lanPub(String t, String m) { lan.publica(t, m); }

        @JavascriptInterface
        public void present(final boolean on, final int id) { ui.post(() -> { if (on) showOut(id); else hideOut(false); }); }

        @JavascriptInterface
        public void signal(final String msg) {
            ui.post(() -> { if (out != null) js(out.view, "window.__lfSig&&window.__lfSig(" + JSONObject.quote(msg) + ")"); });
        }

        @JavascriptInterface
        public void frameMode(final boolean on) { ui.post(() -> { if (out != null) out.frameMode(on); }); }

        // modo básico: un JPEG por fotograma (se descodifica aquí, fuera del hilo de la pantalla)
        @JavascriptInterface
        public void frame(String b64) {
            if (out == null) return;
            try {
                byte[] d = Base64.decode(b64, Base64.DEFAULT);
                final Bitmap bm = BitmapFactory.decodeByteArray(d, 0, d.length);
                ui.post(() -> { if (out != null) out.frame(bm); });
            } catch (Exception e) { /* fotograma roto: se salta */ }
        }

        @JavascriptInterface public void immersive(final boolean on) { ui.post(() -> setFullScreen(on)); }

        @JavascriptInterface public boolean isImmersive() { return immersive; }

        @JavascriptInterface
        public String version() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; }
        }

        // guardar archivos (clips, proyectos) por trozos en base64: vídeos en Películas/LeaFar, el resto en Descargas/LeaFar
        @JavascriptInterface
        public String saveBegin(String name, String mime) {
            try {
                Sink s = new Sink();
                s.name = name.replaceAll("[\\\\/:*?\"<>|]", "_");
                s.video = mime != null && mime.startsWith("video/");
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.MediaColumns.DISPLAY_NAME, s.name);
                    cv.put(MediaStore.MediaColumns.MIME_TYPE, mime == null || mime.isEmpty() ? "application/octet-stream" : mime);
                    cv.put(MediaStore.MediaColumns.RELATIVE_PATH, (s.video ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_DOWNLOADS) + "/LeaFar");
                    cv.put(MediaStore.MediaColumns.IS_PENDING, 1);
                    ContentResolver cr = getContentResolver();
                    Uri coll = s.video ? MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY) : MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
                    s.uri = cr.insert(coll, cv);
                    if (s.uri == null) return "";
                    s.os = cr.openOutputStream(s.uri);
                } else {
                    File dir = new File(Environment.getExternalStoragePublicDirectory(s.video ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_DOWNLOADS), "LeaFar");
                    if (!dir.exists() && !dir.mkdirs()) return "";
                    s.os = new FileOutputStream(new File(dir, s.name));
                }
                if (s.os == null) return "";
                s.os = new BufferedOutputStream(s.os, 1 << 16);
                String id = Long.toString(System.nanoTime());
                synchronized (sinks) { sinks.put(id, s); }
                return id;
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public boolean saveChunk(String id, String b64) {
            Sink s;
            synchronized (sinks) { s = sinks.get(id); }
            if (s == null) return false;
            try { s.os.write(Base64.decode(b64, Base64.DEFAULT)); return true; } catch (Exception e) { return false; }
        }

        @JavascriptInterface
        public String saveEnd(String id) {
            Sink s;
            synchronized (sinks) { s = sinks.remove(id); }
            if (s == null) return "";
            try {
                s.os.close();
                if (s.uri != null) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.MediaColumns.IS_PENDING, 0);
                    getContentResolver().update(s.uri, cv, null, null);
                }
                return (s.video ? "Películas/LeaFar/" : "Descargas/LeaFar/") + s.name;
            } catch (Exception e) {
                return "";
            }
        }
    }

    // ---------- pantalla completa del teléfono ----------
    void setFullScreen(boolean on) {
        immersive = on;
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(!on);
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                if (on) {
                    c.hide(WindowInsets.Type.systemBars());
                    c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                } else c.show(WindowInsets.Type.systemBars());
            }
        } else {
            w.getDecorView().setSystemUiVisibility(on ? (View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN) : 0);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean has) {
        super.onWindowFocusChanged(has);
        if (has && immersive) setFullScreen(true);
    }

    void toast(String m) { Toast.makeText(this, m, Toast.LENGTH_SHORT).show(); }

    // atrás: dos veces seguidas para salir (así no se corta la fiesta por un toque sin querer)
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        long now = System.currentTimeMillis();
        if (now - backT < 2000) { hideOut(false); super.onBackPressed(); return; }
        backT = now;
        toast(out != null ? "Pulsa otra vez para salir (se apagará el proyector)" : "Pulsa otra vez para salir");
    }

    @Override
    protected void onDestroy() {
        if (isFinishing()) KeepAlive.stop(this);
        if (isFinishing()) lan.para();
        if (dm != null) dm.unregisterDisplayListener(displays);
        hideOut(false);
        if (web != null) {
            try { ((ViewGroup) web.getParent()).removeView(web); } catch (Exception e) { /* ya fuera */ }
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
