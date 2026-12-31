package com.leafar.visuals;

// MANDO SIN INTERNET (lo pidió el usuario, 31-dic-2026: en sitios sin red móvil comparte la wifi del S23 y el mando tiene que funcionar igual).
// Un servidor pequeño en el propio teléfono, en el puerto 8765:
//  - sirve las páginas del mando (assets/mando; las copia herramientas/mando.py al compilar), así el otro teléfono no necesita internet ni haberlas abierto antes;
//  - hace de MQTT mínimo por WebSocket en /ws (rele.js, «lan:»): "s\n<tema>" se apunta a un tema, "p\n<tema>\n<texto>" lo reparte a los apuntados como "<tema>\n<texto>".
// La app de este teléfono no usa la red: entra por el puente (lanSub, lanPub en MainActivity) y recibe en `oido`.
// Sin nada de Android aquí dentro, para poder probarlo con java normal (v2/tools/mando/lan.py).
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

final class Lan {
    static final int PUERTO = 8765;
    interface Archivos { InputStream abre(String ruta) throws IOException; }
    interface Oido { void llega(String tema, String texto); }

    private final Archivos arch;
    private volatile ServerSocket ss;
    private final Map<String, Set<Cli>> temas = new ConcurrentHashMap<>();
    final Set<String> mios = ConcurrentHashMap.newKeySet();   // temas de la app de este teléfono
    volatile Oido oido;

    Lan(Archivos a) { arch = a; }

    synchronized boolean arranca() {
        if (ss != null) return true;
        try { ServerSocket s = new ServerSocket(); s.setReuseAddress(true); s.bind(new InetSocketAddress(PUERTO)); ss = s; } catch (IOException e) { return false; }
        Thread t = new Thread(() -> { while (true) { ServerSocket s = ss; if (s == null) break; try { Socket c = s.accept(); new Thread(() -> atiende(c), "lan-cli").start(); } catch (IOException e) { break; } } }, "lan");
        t.setDaemon(true); t.start(); return true;
    }

    synchronized void para() { try { if (ss != null) ss.close(); } catch (IOException e) { /* ya cerrado */ } ss = null; }

    void publica(String tema, String texto) {
        Oido o = oido; if (o != null && mios.contains(tema)) o.llega(tema, texto);
        Set<Cli> cs = temas.get(tema); if (cs != null) for (Cli c : cs) c.manda(tema + "\n" + texto);
    }

    // la dirección de este teléfono en su punto de acceso (Samsung: swlan0); si no, la primera de red local
    static String ip() {
        String otra = "";
        try { for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) { if (!n.isUp() || n.isLoopback()) continue; String nm = n.getName();
            for (InetAddress a : Collections.list(n.getInetAddresses())) { if (!(a instanceof Inet4Address)) continue; String ip = a.getHostAddress();
                if (nm.startsWith("swlan") || nm.startsWith("ap") || nm.startsWith("softap") || nm.equals("wlan1")) return ip;
                if (otra.isEmpty() && a.isSiteLocalAddress() && !nm.startsWith("rmnet")) otra = ip; } } } catch (Exception e) { /* sin red */ }
        return otra;
    }

    private void atiende(Socket s) {
        try { s.setTcpNoDelay(true); InputStream in = new BufferedInputStream(s.getInputStream()); OutputStream out = s.getOutputStream();
            String linea = lee(in); if (linea == null) { s.close(); return; }
            Map<String, String> h = new HashMap<>(); for (String l; (l = lee(in)) != null && !l.isEmpty(); ) { int i = l.indexOf(':'); if (i > 0) h.put(l.substring(0, i).trim().toLowerCase(Locale.ROOT), l.substring(i + 1).trim()); }
            String[] p = linea.split(" "); String ruta = p.length > 1 ? p[1] : "/"; int q = ruta.indexOf('?'); if (q >= 0) ruta = ruta.substring(0, q); q = ruta.indexOf('#'); if (q >= 0) ruta = ruta.substring(0, q);
            if (ruta.equals("/ws") && "websocket".equalsIgnoreCase(h.get("upgrade"))) { websocket(s, in, out, h.get("sec-websocket-key")); return; }
            sirve(out, URLDecoder.decode(ruta, "UTF-8")); s.close();
        } catch (Exception e) { try { s.close(); } catch (IOException x) { /* nada */ } }
    }

    private void sirve(OutputStream out, String ruta) throws IOException {
        if (ruta.equals("/") || ruta.isEmpty()) ruta = "/mando.html";
        ruta = ruta.substring(1); byte[] b = null;
        if (!ruta.contains("..")) try (InputStream f = arch.abre(ruta)) { b = todo(f); } catch (IOException e) { b = null; }
        String cab = b == null ? "HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"
            : "HTTP/1.1 200 OK\r\nContent-Type: " + tipo(ruta) + "\r\nContent-Length: " + b.length + "\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n";
        out.write(cab.getBytes(StandardCharsets.US_ASCII)); if (b != null) out.write(b); out.flush();
    }

    private static String tipo(String r) {
        String e = r.substring(r.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        switch (e) { case "html": return "text/html; charset=utf-8"; case "js": case "mjs": return "text/javascript; charset=utf-8"; case "css": return "text/css";
            case "json": case "webmanifest": return "application/manifest+json"; case "png": return "image/png"; case "webp": return "image/webp"; case "svg": return "image/svg+xml";
            case "woff2": return "font/woff2"; case "wasm": return "application/wasm"; default: return "application/octet-stream"; }
    }

    // ---------- WebSocket (solo texto; los navegadores no trocean mensajes de este tamaño) ----------
    final class Cli {
        final OutputStream out; final Set<String> suyos = new HashSet<>();
        Cli(OutputStream o) { out = o; }
        synchronized void manda(String t) { try { byte[] p = t.getBytes(StandardCharsets.UTF_8); out.write(0x81); int n = p.length;
            if (n < 126) out.write(n); else if (n < 65536) { out.write(126); out.write(n >> 8); out.write(n & 255); } else { out.write(127); for (int i = 7; i >= 0; i--) out.write(i >= 4 ? 0 : (n >> (8 * i)) & 255); }
            out.write(p); out.flush(); } catch (IOException e) { /* se cerrará al leer */ } }
        synchronized void control(int op, byte[] p) { try { out.write(0x80 | op); out.write(p.length); out.write(p); out.flush(); } catch (IOException e) { /* nada */ } }
    }

    private void websocket(Socket s, InputStream in, OutputStream out, String key) throws Exception {
        if (key == null) { s.close(); return; }
        String acc = Base64.getEncoder().encodeToString(MessageDigest.getInstance("SHA-1").digest((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").getBytes(StandardCharsets.US_ASCII)));
        out.write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + acc + "\r\n\r\n").getBytes(StandardCharsets.US_ASCII)); out.flush();
        Cli c = new Cli(out);
        try {
            while (true) {
                int b0 = in.read(), b1 = in.read(); if (b0 < 0 || b1 < 0) break;
                int op = b0 & 15; long n = b1 & 127;
                if (n == 126) n = (in.read() << 8) | in.read(); else if (n == 127) { n = 0; for (int i = 0; i < 8; i++) n = (n << 8) | in.read(); }
                if (n > (8 << 20)) break;
                byte[] m = new byte[4]; if ((b1 & 128) != 0) lleno(in, m);
                byte[] p = new byte[(int) n]; lleno(in, p); if ((b1 & 128) != 0) for (int i = 0; i < p.length; i++) p[i] ^= m[i & 3];
                if (op == 8) break;
                if (op == 9) { c.control(10, p); continue; }
                if (op != 1) continue;
                String t = new String(p, StandardCharsets.UTF_8); int a = t.indexOf('\n'); if (a < 0) continue;
                String que = t.substring(0, a), resto = t.substring(a + 1);
                if (que.equals("s")) { temas.computeIfAbsent(resto, k -> ConcurrentHashMap.newKeySet()).add(c); c.suyos.add(resto); }
                else if (que.equals("p")) { int b = resto.indexOf('\n'); if (b > 0) publica(resto.substring(0, b), resto.substring(b + 1)); }
            }
        } finally { for (String t : c.suyos) { Set<Cli> cs = temas.get(t); if (cs != null) cs.remove(c); } try { s.close(); } catch (IOException e) { /* nada */ } }
    }

    private static String lee(InputStream in) throws IOException {
        StringBuilder b = new StringBuilder(); int c;
        while ((c = in.read()) >= 0) { if (c == '\n') break; if (c != '\r') b.append((char) c); if (b.length() > 8192) return null; }
        return c < 0 && b.length() == 0 ? null : b.toString();
    }
    private static void lleno(InputStream in, byte[] b) throws IOException { int o = 0; while (o < b.length) { int r = in.read(b, o, b.length - o); if (r < 0) throw new EOFException(); o += r; } }
    private static byte[] todo(InputStream in) throws IOException { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; for (int r; (r = in.read(b)) > 0; ) o.write(b, 0, r); return o.toByteArray(); }
}
