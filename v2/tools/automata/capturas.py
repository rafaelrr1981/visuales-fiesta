# Miniaturas de Circuito, Un solo hilo y Láminas y capturas de sus opciones (320×240), con el maniquí de pruebas: python3 capturas.py
import os, sys, json, subprocess
from PIL import Image
A = os.path.dirname(os.path.abspath(__file__)); V = A + '/../..'; B = {'cuQuien': 1, 'cuHalo': .5, 'cuGrueso': 1.5}
L = [('thumbs/cuerpo-3d-circuito', 4, 5, 7.4, {}), ('thumbs/cuerpo-3d-un-solo-hilo', 5, 0, 17.4, {}), ('thumbs/cuerpo-3d-laminas', 6, 5, 7.5, {}), ('opts/cuquiens-un-bailarin', 0, 0, 7.4, {}), ('opts/cubailes-coreografias', 0, 3, 9, {}), ('opts/cubailes-pasos-de-fiesta', 0, 4, 6, {'cuBaile': 1}), ('opts/cuquiens-tu', 0, 1, 1, {'cuQuien': 0}), ('opts/cuquiens-tu-y-si-no-hay-nadie-baila', 0, 2, 12, {})]
def uno(x): n, e, p, t, o = x; f = f'/tmp/cap-{os.path.basename(n)}.png'; subprocess.run([sys.executable, A + '/mira.py', f, json.dumps({**B, 'cuEstilo': e, 'cuPal': p, **o}), str(t), '960', '720'], check=True, capture_output=True); Image.open(f).resize((320, 240), Image.LANCZOS).save(f'{V}/{n}.webp', quality=86); print(n, flush=True)
for x in L: uno(x)
from shutil import copy
for a, b in (('circuito', 'circuito'), ('un-solo-hilo', 'un-solo-hilo'), ('laminas', 'laminas')): copy(f'{V}/thumbs/cuerpo-3d-{a}.webp', f'{V}/opts/cuests-{b}.webp')
