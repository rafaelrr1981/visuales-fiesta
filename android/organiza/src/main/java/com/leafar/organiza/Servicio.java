package com.leafar.organiza;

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

// Mantiene el trabajo en marcha con la pantalla apagada y enseña el avance en una notificación
public class Servicio extends Service {
    static final String CANAL = "organiza"; private PowerManager.WakeLock luz;
    static void arranca(Context c) { try { c.startForegroundService(new Intent(c, Servicio.class)); } catch (Exception e) { /* sin servicio también funciona, con la app abierta */ } }
    static void para(Context c) { try { c.stopService(new Intent(c, Servicio.class)); } catch (Exception e) { /* ya parado */ } }
    static Notification nota(Context c, String t, int hecho, int total) {
        NotificationManager m = c.getSystemService(NotificationManager.class); if (m.getNotificationChannel(CANAL) == null) { NotificationChannel k = new NotificationChannel(CANAL, "Organizando vídeos", NotificationManager.IMPORTANCE_LOW); k.setShowBadge(false); m.createNotificationChannel(k); }
        PendingIntent p = PendingIntent.getActivity(c, 0, new Intent(c, Inicio.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        return new Notification.Builder(c, CANAL).setSmallIcon(android.R.drawable.ic_menu_sort_by_size).setContentTitle("LEA-FAR Organizar").setContentText(t).setProgress(Math.max(1, total), hecho, total <= 0).setContentIntent(p).setOngoing(total > 0).setOnlyAlertOnce(true).build();
    }
    static void avisa(Context c, String t, int hecho, int total) { try { c.getSystemService(NotificationManager.class).notify(7, nota(c, t, hecho, total)); } catch (Exception e) { /* sin permiso de avisos */ } }
    @Override public int onStartCommand(Intent i, int f, int id) {
        try { startForeground(7, nota(this, "Preparando…", 0, 0), ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC); if (luz == null) { luz = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "leafar:organiza"); luz.acquire(5 * 3600 * 1000L); } } catch (Exception e) { stopSelf(); } return START_NOT_STICKY;
    }
    @Override public void onDestroy() { if (luz != null && luz.isHeld()) luz.release(); luz = null; super.onDestroy(); }
    @Override public IBinder onBind(Intent i) { return null; }
}
