// Arranca Lan.java (el servidor del mando sin internet de la app Android) con java normal, sirviendo los archivos de una carpeta. Lo usa lan.py.
package com.leafar.visuals;
public class LanPrueba { public static void main(String[] a) throws Exception { String d = a[0]; Lan l = new Lan(r -> new java.io.FileInputStream(d + "/" + r)); if (!l.arranca()) { System.out.println("no arranca"); System.exit(1); } System.out.println("ip " + Lan.ip() + " listo"); Thread.sleep(Long.MAX_VALUE); } }
