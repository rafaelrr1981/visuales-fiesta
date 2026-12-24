"""Crea los recorridos de prueba (escenas inventadas, con profundidad y cámara exactas). No van en git porque pesan.
  python3 materia/tools/pruebas/prepara.py        p (ánfora, 24 fotogramas) y a (ánfora, 140 y su vídeo): un par de minutos
  python3 materia/tools/pruebas/prepara.py i b    iglesia (unos 10 minutos con dos núcleos) y bosque (unos 20)"""
import os, subprocess, sys, glob
import cv2
AQ = os.path.dirname(os.path.abspath(__file__)); D = AQ + '/datos/'; B = '/tmp/paseo/bin/'
os.makedirs(B, exist_ok=True)
subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', AQ + '/esc_paseo.c', '-o', B + 'esc', '-lm'], check=True)
QUE = {'p': (2, 24), 'a': (2, 140), 'i': (0, 140), 'b': (1, 50)}   # escena de esc_paseo.c y fotogramas
N = os.cpu_count() or 2
if 't' in sys.argv[1:]:   # el árbol: una vuelta andando, 23 s, de pie
    sys.argv.remove('t'); T = D + 't/'; os.makedirs(T, exist_ok=True)
    for q in ('arbol', 'arbol2'): subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', AQ + '/esc_arbol.c', '-o', B + q, '-lm'], check=True)
    ps = [subprocess.Popen([B + 'arbol', T + 'f', str(i), str(N), '183', '720', '1280', '1']) for i in range(N)]
    if any(p.wait() for p in ps): sys.exit('falló t')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '8', '-i', T + 'f%03d.ppm', '-c:v', 'libx264', '-crf', '21', '-pix_fmt', 'yuv420p', D + 'arbol.mp4'], check=True)
    for f in glob.glob(T + 'f*.ppm'): os.remove(f)
    if len(sys.argv) == 1: sys.exit()
for k in sys.argv[1:] or ['p', 'a']:
    esc, n = QUE[k]; sal = D + k; os.makedirs(sal, exist_ok=True)
    if len(glob.glob(sal + '/*.jpg')) >= n: print(k, 'ya estaba'); continue
    cam = ''.join(open(f'{D}cam_{k}.txt').readlines()[:n])
    ps = [subprocess.Popen([B + 'esc', str(esc), '640', '360', sal + '/f', str(i), str(N)], stdin=subprocess.PIPE, text=True) for i in range(N)]
    for p in ps: p.stdin.write(cam); p.stdin.close()
    if any(p.wait() for p in ps): sys.exit('falló ' + k)
    for f in sorted(glob.glob(sal + '/*.ppm')): cv2.imwrite(f[:-3] + 'jpg', cv2.imread(f), [cv2.IMWRITE_JPEG_QUALITY, 93])
    if k != 'p': subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '8', '-i', sal + '/f%02d.ppm', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', f'{D}paseo_{k}.mp4'], check=True)
    if k == 'p':   # el núcleo en C lee .ppm; de «p» no hace falta
        for f in glob.glob(sal + '/*.ppm'): os.remove(f)
    print(k, len(glob.glob(sal + '/*.jpg')), 'fotogramas')
