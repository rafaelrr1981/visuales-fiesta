# Lo llama .github/workflows/mira-cuerpo.yml: una fila por juego de mandos y la imagen, en base64, al registro
import os, sys, json, subprocess, base64, io
from PIL import Image
A = os.path.dirname(os.path.abspath(__file__)); F = []
for k, m in enumerate(os.environ['MANDOS'].split(';')):
    f = f'/tmp/r{k}.jpg'; r = subprocess.run([sys.executable, A + '/mira.py', f, json.dumps({'cuQuien': 1, 'cuHalo': .5, **json.loads(m)}), os.environ.get('SEG', '4')], capture_output=True, text=True); print(r.stdout[-1500:], r.stderr[-1500:]); F.append(Image.open(f)) if os.path.exists(f) else None
if len(F) > 4: n = (len(F) + 1) // 2; q = [Image.new('RGB', (F[0].width * n, F[0].height)) for _ in (0, 1)]; [q[k // n].paste(i, (k % n * i.width, 0)) for k, i in enumerate(F)]; F = q   # muchas: en dos filas
w = max(i.width for i in F); o = Image.new('RGB', (w, sum(i.height for i in F))); y = 0
for i in F: o.paste(i, (0, y)); y += i.height
o.thumbnail((1080, 2600)); b = io.BytesIO(); o.save(b, 'JPEG', quality=84); s = base64.b64encode(b.getvalue()).decode()
for i in range(0, len(s), 900): print('IMG:' + s[i:i + 900])
