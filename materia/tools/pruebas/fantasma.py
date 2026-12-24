"""La IMAGEN FINAL, con la vista girada y en marcha: ¿queda algo de la lámpara en la pared? Se compara con la misma escena grabada SIN lámpara, que es como tiene que verse la pared.
Los bordes van borrosos y la profundidad gorda, como en un vídeo de móvil de verdad.
  pared: % de puntos alrededor de la lámpara que no son la pared que tocaba · a través: % de las líneas de la pared que se ven a través de la lámpara (Cotas)"""
from lampara import *
def crea2():
    for n, sin in (('blando', []), ('vacio', ['sin'])):
        if os.path.exists(D + n + '.mp4') and os.path.exists(D + n + '.dep'): continue
        subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', PR + 'esc_lampara.c', '-o', '/tmp/paseo/bin/lam', '-lm'], check=True); subprocess.run(['/tmp/paseo/bin/lam', '1280', '720', '64', '30', D + n, *sin], check=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '1280x720', '-r', '30', '-i', D + n + '.rgb', '-filter_complex', '[0]split[a][b];[b]crop=1280:680:0:0,gblur=sigma=2.6[c];[a][c]overlay=0:0', '-c:v', 'libx264', '-crf', '24', '-g', '30', '-bf', '0', '-pix_fmt', 'yuv420p', D + n + '.mp4'], check=True); os.remove(D + n + '.rgb')
def corre(mats=('arena', 'fiel', 'cotas'), yaws=(-.16, .16), w=900, h=506, n=240000, fin=52):
    crea2(); X = {}
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=A)
        for v in ('blando', 'vacio'):
            g = b.new_page(viewport={'width': w, 'height': h}); g.set_default_timeout(280000); g.on('pageerror', lambda e: print('ERR', str(e)[:500])); g.goto(WEB + PR + f'lampara.html?w={w}&h={h}&n={n}&dep={v}&gor=2&bor=1.4'); g.wait_for_function('window.lista'); g.evaluate('u=>haz(u)', f'datos/lam/{v}.mp4')
            for m in mats:
                for y in yaws: g.evaluate('([m,f,y])=>marcha(m,f-10,f,y,0,0,.8)', [m, fin, y]); g.locator('#c').screenshot(path='/tmp/paseo/_f.png'); X[v, m, y] = cv2.imread('/tmp/paseo/_f.png').astype(int)
            g.close()
        b.close()
    R = {}; F = []; K = np.ones((3, 3), np.uint8)
    for y in yaws:
        L = (X['blando', 'arena', y].max(2) < 62) & (X['vacio', 'arena', y].max(2) > 90); L = cv2.morphologyEx(L.astype(np.uint8), cv2.MORPH_OPEN, np.ones((7, 7), np.uint8)); ys, xs = np.where(L); z = np.zeros_like(L); z[max(0, ys.min() - 20):ys.max() + 30, max(0, xs.min() - 170):xs.max() + 170] = 1; fu = (z > 0) & (cv2.dilate(L, K, iterations=6) == 0); de = cv2.erode(L, K, iterations=8) > 0
        for m in mats:
            a, o = X['blando', m, y], X['vacio', m, y]
            if m == 'cotas': la, lo = a[..., 1] > 75, o[..., 1] > 75; R[m, y] = (la & lo & de).sum() / max(1, (lo & de).sum()) * 100; t = 'a través'
            else: q = cv2.blur(a.astype(np.float32), (3, 3)) - cv2.blur(o.astype(np.float32), (3, 3)); R[m, y] = (np.abs(q).max(2) > 16)[fu].mean() * 100; t = 'pared'
            print(f'{m}, giro {y}: {t} {R[m, y]:.2f} %', flush=True); F.append(a)
    k = len(mats); cv2.imwrite('/tmp/paseo/fantasma.png', np.vstack([np.hstack(F[i * k:i * k + k]) for i in range(len(yaws))])); return R
if __name__ == '__main__': R = corre(); sys.exit(1 if any(v > (25 if m == 'cotas' else 4.7) for (m, y), v in R.items()) else 0)
