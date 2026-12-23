"""La IMAGEN FINAL (no el mapa de profundidad): vídeo en marcha, con los granos por píxel que hay en el móvil y la vista girada, que es como se ve en el móvil.
Mide los agujeros (fondo magenta que asoma) y cuánto se aparta de los mismos granos ya colocados en su sitio."""
from lampara import *
def corre(res=((960, 540), (1200, 675)), yaws=((-.15, 1), (.15, .42))):
    F = []; V = []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=A)
        for w, h in res:
            g = b.new_page(viewport={'width': w, 'height': h}); g.set_default_timeout(280000); g.on('pageerror', lambda e: print('ERR', str(e)[:500])); g.goto(WEB + PR + f'lampara.html?w={w}&h={h}&n=240000'); g.wait_for_function('window.lista'); g.evaluate('u=>haz(u)', 'datos/lam/lam.mp4')
            for y, t in yaws:
                I = []
                for fijo in (0, 1): g.evaluate('([y,f,t])=>marcha("arena",40,55,y,f,0,t)', [y, fijo, t]); g.locator('#c').screenshot(path='/tmp/paseo/_f.png'); I.append(cv2.imread('/tmp/paseo/_f.png'))
                a, o = I; z = slice(h // 6, h * 5 // 6), slice(w // 8, w * 7 // 8); hu = (lambda q: q[..., 0] + q[..., 2] - 2 * q[..., 1] > 130)(a.astype(int))[z].mean() * 100; d = (np.abs(a.astype(int) - o).max(2) > 60)[z].mean() * 100; V.append((hu, d)); F.append(a); print(f'{w}×{h}, giro {y}, tamaño {t}: agujeros {hu:.2f} %, fuera de sitio {d:.2f} %', flush=True)
            g.close()
        b.close()
    F = [cv2.resize(x, (960, 540), interpolation=cv2.INTER_NEAREST) for x in F]; cv2.imwrite('/tmp/paseo/fantasma.png', np.vstack([np.hstack(F[:2]), np.hstack(F[2:])])); return V
if __name__ == '__main__': V = corre(); sys.exit(1 if max(v[0] for v in V) > 1.5 or max(v[1] for v in V) > 3 else 0)
