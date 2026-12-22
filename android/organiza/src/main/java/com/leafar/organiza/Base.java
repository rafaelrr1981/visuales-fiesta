package com.leafar.organiza;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;

import java.io.File;
import java.nio.ByteBuffer;
import java.util.HashMap;

// Lo que la app recuerda: la huella de cada vídeo (se reconoce por nombre y tamaño, aunque cambie de carpeta), dónde lo puso y los paquetes movidos
final class Base extends SQLiteOpenHelper {
    static final class Ficha { String clave, puesto; float[] v; boolean corregido; }
    Base(Context c) { super(c, "organiza.db", null, 2); }
    @Override public void onCreate(SQLiteDatabase d) {
        d.execSQL("CREATE TABLE v(clave TEXT PRIMARY KEY, huella BLOB, puesto TEXT, corregido INTEGER DEFAULT 0)");
        d.execSQL("CREATE TABLE lote(id INTEGER PRIMARY KEY AUTOINCREMENT, fecha INTEGER, deshecho INTEGER DEFAULT 0)");
        d.execSQL("CREATE TABLE mov(id INTEGER PRIMARY KEY AUTOINCREMENT, lote INTEGER, clave TEXT, de TEXT, a TEXT, segunda TEXT, seguro REAL, repetido INTEGER DEFAULT 0, fallo TEXT)");
        d.execSQL("CREATE TABLE fuera(carpeta TEXT PRIMARY KEY)"); dos(d);
    }
    // versión 2: las medidas de cada vídeo, las carpetas «solo mías» que el usuario haya encendido y por qué fue cada vídeo a su carpeta
    private void dos(SQLiteDatabase d) { d.execSQL("CREATE TABLE rasgos(clave TEXT PRIMARY KEY, r BLOB)"); d.execSQL("CREATE TABLE dentro(carpeta TEXT PRIMARY KEY)"); d.execSQL("ALTER TABLE mov ADD COLUMN motivo TEXT"); }
    @Override public void onUpgrade(SQLiteDatabase d, int a, int b) { if (a < 2) dos(d); }
    HashMap<String, float[]> medidas() { HashMap<String, float[]> m = new HashMap<>(); try (Cursor c = getReadableDatabase().rawQuery("SELECT clave, r FROM rasgos", null)) { while (c.moveToNext()) { ByteBuffer b = ByteBuffer.wrap(c.getBlob(1)); float[] r = new float[b.remaining() / 4]; b.asFloatBuffer().get(r); if (r.length == Guia.NR) m.put(c.getString(0), r); } } return m; }
    void mide(String clave, float[] r) { ByteBuffer b = ByteBuffer.allocate(r.length * 4); b.asFloatBuffer().put(r); ContentValues v = new ContentValues(); v.put("clave", clave); v.put("r", b.array()); getWritableDatabase().insertWithOnConflict("rasgos", null, v, SQLiteDatabase.CONFLICT_REPLACE); }

    static String clave(File f) { return f.getName() + "|" + f.length(); }
    HashMap<String, Ficha> todas() { HashMap<String, Ficha> m = new HashMap<>(); try (Cursor c = getReadableDatabase().rawQuery("SELECT clave, huella, puesto, corregido FROM v", null)) { while (c.moveToNext()) { Ficha f = new Ficha(); f.clave = c.getString(0); f.v = Clasifica.deBytes(c.getBlob(1)); f.puesto = c.getString(2); f.corregido = c.getInt(3) == 1; m.put(f.clave, f); } } return m; }
    void guarda(Ficha f) { ContentValues v = new ContentValues(); v.put("clave", f.clave); v.put("huella", Clasifica.aBytes(f.v)); v.put("puesto", f.puesto); v.put("corregido", f.corregido ? 1 : 0); getWritableDatabase().insertWithOnConflict("v", null, v, SQLiteDatabase.CONFLICT_REPLACE); }
    void marca(String clave, String puesto, boolean corregido) { ContentValues v = new ContentValues(); v.put("puesto", puesto); v.put("corregido", corregido ? 1 : 0); getWritableDatabase().update("v", v, "clave=?", new String[]{clave}); }
}
