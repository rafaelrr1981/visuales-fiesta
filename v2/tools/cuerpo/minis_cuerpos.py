# Miniaturas 320×240 de los cuerpos (opciones `cuformas-*` y presets `cuerpo-3d-*`) sacadas de las imágenes de mira-cuerpo.yml, con el cuerpo de Google de verdad.
#   gh workflow run mira-cuerpo.yml -f mandos='{"cuForma":5,"cuEnc":1};{"cuForma":7,"cuEnc":1}' -f segundos=9
#   gh api repos/<repo>/actions/jobs/<id>/logs | python3 v2/tools/automata/saca.py /tmp/m.jpg
#   python3 v2/tools/cuerpo/minis_cuerpos.py /tmp/m.jpg neon,voxel        (una figura por nombre, de arriba abajo; «-» = saltar; opción y preset)
# Recorta la figura por su brillo (sin el reflejo del suelo), la centra en 4:3 sobre el color del fondo con los bordes fundidos y la reduce.
import sys, os, numpy as np
from PIL import Image
V2 = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../..')
def mini(im, sal):
    a = np.asarray(im).astype(np.float32); l = a.max(2); H, W = l.shape
    fondo = np.median(np.concatenate([a[:40, :40].reshape(-1, 3), a[:40, -40:].reshape(-1, 3)]), 0)
    m = l > np.percentile(l, 50) + 40; m[int(H * .78):] = False; ys, xs = np.nonzero(m)
    y0, y1, x0, x1 = (0, H, 0, W) if len(ys) < 50 else (np.percentile(ys, 1), np.percentile(ys, 99.5), np.percentile(xs, 1), np.percentile(xs, 99))
    cy, cx, hh = (y0 + y1) / 2, (x0 + x1) / 2, (y1 - y0) * 1.12; ww = hh * 4 / 3
    al = np.ones((H, W), np.float32); f = 60; al *= np.clip(np.minimum(np.arange(W), np.arange(W)[::-1]) / f, 0, 1)[None, :]; al *= np.clip(np.minimum(np.arange(H), np.arange(H)[::-1]) / f, 0, 1)[:, None]
    lz = Image.new('RGB', (int(ww), int(hh)), tuple(int(v) for v in fondo)); lz.paste(im, (int(ww / 2 - cx), int(hh / 2 - cy)), Image.fromarray((al * 255).astype(np.uint8)))
    lz.resize((320, 240), Image.LANCZOS).save(sal, 'WEBP', quality=82)
if __name__ == '__main__':
    im = Image.open(sys.argv[1]).convert('RGB'); N = sys.argv[2].split(','); h = im.height // len(N)
    for k, n in enumerate(N):
        if n == '-': continue
        f = im.crop((0, k * h, im.width, (k + 1) * h))
        if n != 'radiografia': mini(f, f'{V2}/opts/cuformas-{n}.webp')
        if n != 'humano': mini(f, f'{V2}/thumbs/cuerpo-3d-{n}.webp')
        print('hecha', n)
