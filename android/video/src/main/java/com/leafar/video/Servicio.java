package com.leafar.video;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.IBinder;
import android.os.PowerManager;

// Mientras se hace un vídeo, Android no cierra la app ni duerme el procesador aunque esté minimizada o con la pantalla apagada. El avance se ve en la notificación
public class Servicio extends Service {
    static final String CANAL = "trabajo", LISTO = "listo", PARA = "com.leafar.video.PARA"; private PowerManager.WakeLock luz; static String titulo = "LEA-FAR Vídeo", texto = "Preparando"; static int mil = 0;
    static void arranca(Context c) { try { c.startForegroundService(new Intent(c, Servicio.class)); } catch (Exception e) { android.util.Log.w("LeaFarVideo", "sin servicio: " + e); } }
    static void para(Context c) { try { c.stopService(new Intent(c, Servicio.class)); } catch (Exception e) { /* ya parado */ } }
    static void canales(Context c) { NotificationManager m = c.getSystemService(NotificationManager.class); if (m.getNotificationChannel(CANAL) != null) return; NotificationChannel k = new NotificationChannel(CANAL, "Haciendo un vídeo", NotificationManager.IMPORTANCE_LOW); k.setShowBadge(false); m.createNotificationChannel(k); m.createNotificationChannel(new NotificationChannel(LISTO, "Vídeo terminado", NotificationManager.IMPORTANCE_DEFAULT)); }
    static PendingIntent abrir(Context c) { return PendingIntent.getActivity(c, 0, new Intent(c, Inicio.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }
    static Notification nota(Context c) {
        canales(c); PendingIntent p = PendingIntent.getService(c, 1, new Intent(c, Servicio.class).setAction(PARA), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        return new Notification.Builder(c, CANAL).setSmallIcon(android.R.drawable.ic_media_play).setContentTitle(titulo).setContentText(texto).setProgress(1000, mil, mil <= 0).setContentIntent(abrir(c)).setOngoing(true).setOnlyAlertOnce(true).setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE).addAction(new Notification.Action.Builder(null, "Cancelar", p).build()).build();
    }
    static void avance(Context c, String t, String x, int m) { titulo = t; texto = x; mil = m; try { c.getSystemService(NotificationManager.class).notify(7, nota(c)); } catch (Exception e) { /* sin permiso de avisos */ } }
    static void listo(Context c, String t, String x) { try { canales(c); c.getSystemService(NotificationManager.class).notify(8, new Notification.Builder(c, LISTO).setSmallIcon(android.R.drawable.stat_sys_download_done).setContentTitle(t).setContentText(x).setContentIntent(abrir(c)).setAutoCancel(true).build()); } catch (Exception e) { /* sin permiso de avisos */ } }
    @Override public int onStartCommand(Intent i, int f, int id) {
        if (i != null && PARA.equals(i.getAction())) { Casa.js("document.querySelector('#tra button')?.click()"); if (!Casa.trabaja) stopSelf(); return START_NOT_STICKY; }
        try { startForeground(7, nota(this), ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC); if (luz == null) { luz = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "leafar:video"); luz.acquire(10 * 3600 * 1000L); } } catch (Exception e) { android.util.Log.w("LeaFarVideo", "servicio: " + e); stopSelf(); } return START_NOT_STICKY;
    }
    @Override public void onDestroy() { if (luz != null && luz.isHeld()) luz.release(); luz = null; super.onDestroy(); }
    @Override public IBinder onBind(Intent i) { return null; }
}
