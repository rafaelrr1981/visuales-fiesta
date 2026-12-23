"""Vídeo: ¿cae la profundidad encima de la imagen? Una lámpara negra colgada, la cámara en la mano y cada fotograma con su número.
  python3 materia/tools/pruebas/lampara.py [vídeo]   Mide, en píxeles de un vídeo de 1280, cuánto se separa la lámpara en relieve de la lámpara en la imagen."""
from comun import *
import base64, json, numpy as np, cv2
from playwright.sync_api import sync_playwright
D = DATOS + 'lam/'
def crea():
    if os.path.exists(D + 'l.dep') and os.path.exists(D + 'lam.mp4'): return
    os.makedirs(D, exist_ok=True); os.makedirs('/tmp/paseo/bin', exist_ok=True)
    subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', PR + 'esc_lampara.c', '-o', '/tmp/paseo/bin/lam', '-lm'], check=True); subprocess.run(['/tmp/paseo/bin/lam', '1280', '720', '120', '30', D + 'l'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '1280x720', '-r', '30', '-i', D + 'l.rgb', '-c:v', 'libx264', '-crf', '16', '-g', '30', '-bf', '0', '-pix_fmt', 'yuv420p', D + 'lam.mp4'], check=True); os.remove(D + 'l.rgb')
crea(); EX = np.fromfile(D + 'l.dep', np.uint8).reshape(-1, 640 * 360 * 3)
def exacta(f): r = EX[f]; return np.frombuffer(r[:640 * 360 * 2].tobytes(), np.uint16).reshape(360, 640) / 65535., r[640 * 360 * 2:].reshape(360, 640)
def compara(o, img=None):
    """desfase (px de 1280), distancia media entre contornos (px de 1280), coincidencia (0-1) de la lámpara y error del resto (paredes, techo) en % del relieve"""
    g = np.frombuffer(base64.b64decode(o['g']), np.float32).reshape(o['h'], o['w']); g = cv2.resize(g, (640, 360), interpolation=cv2.INTER_LINEAR); e, m = exacta(o['f']); m = m > 0; m[340:] = 0
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9), np.uint8)) > 0   # la pantalla, sin el cordón
    if m.sum() < 900: return None
    y, x = np.where(m); a, b, c, d = max(0, y.min() - 45), min(340, y.max() + 45), max(0, x.min() - 45), min(640, x.max() + 45)
    if x.min() < 6 or x.max() > 633: return None
    dl = cv2.erode(m.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0; lib = ~cv2.dilate((exacta(o['f'])[1] > 0).astype(np.uint8), np.ones((41, 41), np.uint8)).astype(bool); lib[330:] = 0
    k, s = np.polyfit(e[lib], g[lib], 1); el = np.median(e[dl]); bo = m[a:b, c:d]; fo = e[a:b, c:d][~bo]; um = (el + np.percentile(fo, 90)) / 2 * k + s; q = (g[a:b, c:d] > um).astype(np.uint8); q = cv2.morphologyEx(q, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8)); bo = bo.astype(np.uint8)
    C = cv2.matchTemplate(cv2.copyMakeBorder(q, 26, 26, 34, 34, cv2.BORDER_CONSTANT, value=0).astype(np.float32), bo.astype(np.float32), cv2.TM_CCORR); V = C / np.maximum(1, int(bo.sum()) + int(q.sum()) - C); b0 = np.argwhere(V >= V.max() - 1e-6); mj = min((abs(j - 26) + abs(i - 34), j - 26, i - 34) for j, i in b0); mej = (V.max(), mj[1], mj[2])
    bd = lambda z: cv2.distanceTransform((cv2.morphologyEx(z, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)) == 0).astype(np.uint8), cv2.DIST_L2, 5); bq, bb = bd(q), bd(bo)
    dist = (bq[bb == 0].mean() + (bb[bq == 0].mean() if (bq == 0).any() else 99)) / 2; return np.hypot(mej[1], mej[2]) * 2, dist * 2, (bo & q).sum() / max(1, (bo | q).sum()), np.percentile(np.abs(g - e * k - s)[lib], 95) * 100
def resume(n, R):
    v = np.array([r for r in map(compara, R) if r]); 
    if not len(v): print(n, 'nada que medir'); return None
    print(f"{n}: {len(v)} imágenes · desfase mediana {np.median(v[:,0]):.1f} px, peor décima parte {np.percentile(v[:,0],90):.1f} · contorno {np.median(v[:,1]):.1f} px (peor {np.percentile(v[:,1],90):.1f}) · coincide {np.median(v[:,2])*100:.0f} % (peor {np.percentile(v[:,2],10)*100:.0f}) · paredes ±{np.median(v[:,3]):.2f} %", flush=True); return v
def prueba(url='datos/lam/lam.mp4', q='', reales=24, pasos=range(1, 118)):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=A); g = b.new_page(viewport={'width': 640, 'height': 360}); g.set_default_timeout(280000); g.on('pageerror', lambda e: print('ERR', str(e)[:900])); g.on('console', lambda m: print('C', m.text[:300]) if m.type in ('error', 'warning') and '404' not in m.text and 'ReadPixels' not in m.text else None)
        g.goto(WEB + PR + 'lampara.html?' + q); g.wait_for_function('window.lista', timeout=60000); I = g.evaluate('u=>haz(u)', url); S = [g.evaluate('t=>salta(t)', (i + 0.5) / 30) for i in pasos]; R = g.evaluate('n=>corre(n)', reales) if reales else []; b.close()
    return I, S, R
VAR = {   # el mismo vídeo en otras condiciones
  'normal': None,
  'rapido': ['-vf', "select='not(mod(n,2))',setpts=N/30/TB"],
  'oscuro': ['-vf', 'eq=contrast=0.3:brightness=-0.28,noise=alls=16:allf=t+u'],
  'corte': ['-vf', "select='lt(n,40)+gt(n,88)',setpts=N/30/TB"],
  'desfasado': ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-vf', 'setpts=PTS+0.13/TB', '-c:a', 'aac', '-t', '4.1'],
  'girado': ['-vf', 'transpose=1'] }
def variante(n):
    if not VAR[n]: return 'datos/lam/lam.mp4'
    f = D + n + '.mp4'
    if not os.path.exists(f):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', D + 'lam.mp4', *VAR[n], '-fps_mode', 'passthrough', '-c:v', 'libx264', '-crf', '17', '-g', '30', '-bf', '0', '-pix_fmt', 'yuv420p', f], check=True)
        if n == 'girado': os.rename(f, f + '.mp4'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-display_rotation', '90', '-i', f + '.mp4', '-c', 'copy', f], check=True); os.remove(f + '.mp4')
    return 'datos/lam/' + n + '.mp4'
if __name__ == '__main__':   # uno de cada tres: caen tanto en imágenes medidas (las impares) como en intermedias
    mal = 0
    for n in sys.argv[1:] or list(VAR):
        m = {'rapido': 58, 'corte': 70}.get(n, 117); I, S, R = prueba(variante(n), '', 16, range(1, m, 3)); P = I['prep']; print(f"{n}: {len(P)} medidas de {I['dur']:.2f} s"); s = resume('   a saltos', S); r = resume('   en marcha', R)
        for v in (s, r): mal += v is None or np.percentile(v[:, 0], 90) > (6 if n in ('oscuro', 'corte') else 4.1) or np.median(v[:, 2]) < .85
    print('MAL' if mal else 'BIEN'); sys.exit(1 if mal else 0)
