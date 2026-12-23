package com.leafar.video;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.WebChromeClient;

import java.util.ArrayList;

// Solo la ventana: enseña la web que guarda Casa y le pasa los vídeos elegidos o compartidos
public class Inicio extends Activity {
    boolean delante;
    @Override protected void onCreate(Bundle b) { super.onCreate(b); pon(); if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != 0) requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1); if (b == null) mira(getIntent()); }
    void pon() { setContentView(Casa.de(this)); }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); mira(i); }
    private void mira(Intent i) {
        if (i == null) return; if (Casa.depura && i.getStringExtra("js") != null) { if (Casa.lista) Casa.js(i.getStringExtra("js")); else Casa.alCargar = i.getStringExtra("js"); }   // solo en la versión de prueba
        ArrayList<Uri> l = new ArrayList<>(); if (Intent.ACTION_SEND.equals(i.getAction())) { Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM); if (u != null) l.add(u); } else if (Intent.ACTION_SEND_MULTIPLE.equals(i.getAction())) { ArrayList<Uri> m = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM); if (m != null) l.addAll(m); } l.removeIf(u -> !"content".equals(u.getScheme())); if (!l.isEmpty()) Casa.trae(l);
    }
    @Override protected void onStart() { super.onStart(); delante = true; Casa.js("window.vuelveApp&&vuelveApp()"); }
    @Override protected void onStop() { super.onStop(); delante = false; }
    @Override protected void onDestroy() { Casa.suelta(this); super.onDestroy(); }
    @Override public void onBackPressed() { if (Casa.web != null && Casa.web.canGoBack()) Casa.web.goBack(); else moveTaskToBack(true); }
    @Override protected void onActivityResult(int q, int r, Intent d) {
        super.onActivityResult(q, r, d); if (q != 7 || Casa.elige == null) return; Uri[] u = null; if (r == RESULT_OK && d != null) { ClipData c = d.getClipData(); if (c != null && c.getItemCount() > 0) { u = new Uri[c.getItemCount()]; for (int i = 0; i < u.length; i++) u[i] = c.getItemAt(i).getUri(); } else u = WebChromeClient.FileChooserParams.parseResult(r, d); } Casa.elige.onReceiveValue(u); Casa.elige = null;
    }
}
