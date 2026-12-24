"""El dibujo de las manchas (manchas.js) contra el mismo cálculo hecho a mano: proyección del óvalo, orden y color. python3 manchas.py"""
from comun import *
import numpy as np, cv2
from playwright.sync_api import sync_playwright
rng = np.random.default_rng(3); n = 60; W, H = 480, 360
m = dict(n=n, pos=rng.uniform(-.8, .8, (n, 3)), esc=np.exp(rng.uniform(np.log(.01), np.log(.22), (n, 3))), giro=rng.normal(size=(n, 4)), col=rng.uniform(.05, .85, (n, 3)), op=rng.uniform(.2, .98, n)); m['giro'] /= np.linalg.norm(m['giro'], axis=1, keepdims=True)
def ref(ojo):
    ojo = np.array(ojo, float); Z = ojo / np.linalg.norm(ojo); X = np.cross([0, 1, 0], Z); X /= np.linalg.norm(X); Y = np.cross(Z, X); V = np.stack([X, Y, Z]); f = H / 2 / np.tan(np.radians(25)); im = np.zeros((H, W, 3)); al = np.zeros((H, W)); yy, xx = np.mgrid[0:H, 0:W]; p = (m['pos'] - ojo) @ V.T; o = np.argsort(p[:, 2])
    for i in o:
        x, y, z, w = m['giro'][i]; R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]]); S = V @ R @ np.diag(m['esc'][i] ** 2) @ R.T @ V.T; a, b, c = p[i]; d = -c
        J = np.array([[f / d, 0, f * a / d / d], [0, f / d, f * b / d / d]]); C = J @ S @ J.T + .3 * np.eye(2); I = np.linalg.inv(C); u, v = xx + .5 - (W / 2 + f * a / d), (H - yy - .5) - (H / 2 + f * b / d); e = np.exp(-.5 * (I[0, 0] * u * u + 2 * I[0, 1] * u * v + I[1, 1] * v * v)) * m['op'][i]; e[e < 1 / 255] = 0; im = im * (1 - e[..., None]) + m['col'][i] * e[..., None]; al = al * (1 - e) + e
    return im, al
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=A); g = b.new_page(); g.on('pageerror', lambda e: print('ERR', str(e)[:900])); g.on('console', lambda q: print('C', q.text[:500])); g.goto(WEB + PR + 'manchas.html'); g.wait_for_function("document.title==='lista'"); J = {k: (v if k == 'n' else v.ravel().tolist()) for k, v in m.items()}; L = []; mal = 0
    for ojo in ([0, 0, 3], [1.7, 1.2, 1.9]):
        d, er = g.evaluate("([m,o])=>pinta(m,{ojo:o})", [J, ojo]); d = np.array(d, np.uint8).reshape(H, W, 4)[::-1]; im, al = ref(ojo); hecho = d[..., :3] / 255 * d[..., 3:] / 255; dif = np.abs(hecho - im); print('ojo', ojo, 'diferencia media', round(dif.mean() * 255, 2), 'peor 1 %', round(np.quantile(dif, .99) * 255, 1), 'gl', er); mal += dif.mean() * 255 > 2.5; L.append(np.hstack([hecho, im]))
    d, er = g.evaluate("([m])=>pinta(m,{suelta:1.1})", [J]); cv2.imwrite('/tmp/paseo/manchas.png', np.clip(np.vstack(L) * 255, 0, 255)[..., ::-1]); print('manchas:', 'mal' if mal else 'bien'); b.close()
