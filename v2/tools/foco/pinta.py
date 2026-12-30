# pinta.py <carpeta> <salida.jpg>: hoja para mirar los recortes de mide.mjs
import sys, json, base64, numpy as np
from PIL import Image, ImageDraw
C, S = sys.argv[1:3]; L = json.load(open(C + '/pinta.json')); A = []
for e in L:
    im = Image.open(f"{C}/{e['n']}.jpg"); k = 150 / im.height if im.height < im.width else 200 / im.height; im = im.resize((round(im.width * k), round(im.height * k))); f = [im]
    for q in e['L']:
        m = Image.frombytes('L', (e['w'], e['h']), base64.b64decode(q['m'])).resize(im.size, Image.BILINEAR); x = Image.composite(im, Image.new('RGB', im.size), m); ImageDraw.Draw(x).text((3, 3), f"{q['f']:.1f} m" + ('' if q['fondo'] else ' con fondo'), fill=(0, 255, 255)); f.append(x)
    t = Image.new('RGB', (sum(i.width + 4 for i in f), im.height + 4), (40, 40, 40)); o = 0
    for i in f: t.paste(i, (o, 0)); o += i.width + 4
    A.append(t)
W = max(a.width for a in A); H = Image.new('RGB', (W * 2, sum(a.height for a in A[::2]) + 10)); y = [0, 0]
for i, a in enumerate(A): c = i % 2; H.paste(a, (c * W, y[c])); y[c] += a.height
H.crop((0, 0, W * 2, max(y))).save(S, quality=62)
