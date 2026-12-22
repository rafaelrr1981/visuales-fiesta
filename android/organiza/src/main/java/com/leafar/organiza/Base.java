package com.leafar.organiza;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;

import java.io.File;
import java.util.HashMap;

// Lo que la app recuerda: la huella de cada vídeo (se reconoce por nombre y tamaño, aunque cambie de carpeta), dónde lo puso y los paquetes movidos
final class Base extends SQLiteOpenHelper {
    static final class Ficha { String clave, puesto; float[] v; boolean corregido; }
    Base(Context c) { super(c, "organiza.db", null, 1); }
    @Override public void onCreate(SQLiteDatabase d) {
        d.execSQL("CREATE TABLE v(clave TEXT PRIMARY KEY, huella BLOB, puesto TEXT, corregido INTEGER DEFAULT 0)");
        d.execSQL("CREATE TABLE lote(id INTEGER PRIMARY KEY AUTOINCREMENT, fecha INTEGER, deshecho INTEGER DEFAULT 0)");
        d.execSQL("CREATE TABLE mov(id INTEGER PRIMARY KEY AUTOINCREMENT, lote INTEGER, clave TEXT, de TEXT, a TEXT, segunda TEXT, seguro REAL, repetido INTEGER DEFAULT 0, fallo TEXT)");
        d.execSQL("CREATE TABLE fuera(carpeta TEXT PRIMARY KEY)");
    }
    @Override public void onUpgrade(SQLiteDatabase d, int a, int b) { /* primera versión */ }

    static String clave(File f) { return f.getName() + "|" + f.length(); }
    HashMap<String, Ficha> todas() { HashMap<String, Ficha> m = new HashMap<>(); try (Cursor c = getReadableDatabase().rawQuery("SELECT clave, huella, puesto, corregido FROM v", null)) { while (c.moveToNext()) { Ficha f = new Ficha(); f.clave = c.getString(0); f.v = Clasifica.deBytes(c.getBlob(1)); f.puesto = c.getString(2); f.corregido = c.getInt(3) == 1; m.put(f.clave, f); } } return m; }
    void guarda(Ficha f) { ContentValues v = new ContentValues(); v.put("clave", f.clave); v.put("huella", Clasifica.aBytes(f.v)); v.put("puesto", f.puesto); v.put("corregido", f.corregido ? 1 : 0); getWritableDatabase().insertWithOnConflict("v", null, v, SQLiteDatabase.CONFLICT_REPLACE); }
    void marca(String clave, String puesto, boolean corregido) { ContentValues v = new ContentValues(); v.put("puesto", puesto); v.put("corregido", corregido ? 1 : 0); getWritableDatabase().update("v", v, "clave=?", new String[]{clave}); }
}
