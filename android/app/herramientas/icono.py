#!/usr/bin/env python3
# Icono de Lea-Far Visuals: la cara del logotipo de la portada (v2/logo-leafar.png), en píxeles más gordos y sobre negro.
#   python3 android/app/herramientas/icono.py     (pip install pillow numpy opencv-python-headless)
# Escribe los iconos de la app Android (adaptable + los de siempre) y los de la web (v2/icon.svg, icon-192.png, icon-512.png, icon-mask.png).
import os, numpy as np, cv2
from PIL import Image
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..')); AZUL = (0, 240, 255); N = 80   # columnas: con los puntos originales (158) el icono del móvil queda turbio
A = np.asarray(Image.open(R + '/v2/logo-leafar.png').convert('RGBA')); a = ((A[..., 3] > 127) & (A[..., 1] > 60)).astype(np.float32)[34:138]
ys, xs = np.where(a > 0); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; h, w = a.shape; M = round(h * N / w)
d = cv2.resize(a, (N, M), interpolation=cv2.INTER_AREA); g = cv2.GaussianBlur(d, (0, 0), N / 14); m = (d > 0.45 * g + 0.231).astype(np.uint8)
n, l, s, _ = cv2.connectedComponentsWithStats(m, connectivity=8); m = np.isin(l, [i for i in range(1, n) if s[i, 4] > 1]).astype(np.uint8)   # sin motas sueltas
ys, xs = np.where(m); m = m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; M, N = m.shape
def pinta(S, parte, fondo):   # cara a «parte» del lado; se dibuja en grande con píxeles exactos y se reduce
    e = 12; L = round(N * e / parte); o = np.zeros((L, L, 4), np.uint8)
    if fondo: o[..., 3] = 255
    t = np.kron(m, np.ones((e, e), np.uint8)) > 0; y, x = (L - M * e) // 2 + round(L * .01), (L - N * e) // 2; o[y:y + M * e, x:x + N * e][t] = (*AZUL, 255)
    if not fondo: o[..., :3] = AZUL
    return Image.fromarray(cv2.resize(o, (S, S), interpolation=cv2.INTER_AREA))
res = R + '/android/app/src/main/res/'
for q, S in (('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)):
    pinta(S, .84, True).convert('RGB').save(f'{res}mipmap-{q}/ic_launcher.png'); pinta(S * 108 // 48, 240 / 432, False).save(f'{res}mipmap-{q}/ic_launcher_fg.png')
os.makedirs(res + 'mipmap-anydpi-v26', exist_ok=True)
open(res + 'mipmap-anydpi-v26/ic_launcher.xml', 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@android:color/black" />\n    <foreground android:drawable="@mipmap/ic_launcher_fg" />\n    <monochrome android:drawable="@mipmap/ic_launcher_fg" />\n</adaptive-icon>\n')
pinta(192, .84, True).convert('RGB').save(R + '/v2/icon-192.png'); pinta(512, .84, True).convert('RGB').save(R + '/v2/icon-512.png'); pinta(512, .68, True).convert('RGB').save(R + '/v2/icon-mask.png')
L = round(N / .84); x0, y0 = (L - N) // 2, (L - M) // 2; p = ''
for y in range(M):
    x = 0
    while x < N:
        if m[y, x]:
            k = x
            while k < N and m[y, k]: k += 1
            p += f'M{x0 + x} {y0 + y}h{k - x}v1h-{k - x}z'; x = k
        else: x += 1
open(R + '/v2/icon.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {L} {L}" shape-rendering="crispEdges"><path fill="#000" d="M0 0h{L}v{L}H0z"/><path fill="#00f0ff" d="{p}"/></svg>\n'); print(N, 'x', M, 'svg', os.path.getsize(R + '/v2/icon.svg'))
