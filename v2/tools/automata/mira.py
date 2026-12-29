# Fotogramas sueltos de Circuito, Un solo hilo y Láminas sin abrir la app:  python3 mira.py <salida.jpg> '<json de mandos>' <segundos,segundos…> [ancho] [alto]
import sys, os, glob, json, threading, http.server, functools
from playwright.sync_api import sync_playwright
sal, man, seg = sys.argv[1], json.loads(sys.argv[2]), [float(x) for x in sys.argv[3].split(',')]; W, H = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (720, 1280)
R = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../..')
class M(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(M, directory=R)); threading.Thread(target=s.serve_forever, daemon=True).start()
from PIL import Image; import io, base64
X = glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')
with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': X[0]} if X else {}), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(viewport={'width': W, 'height': H}); g.set_default_timeout(280000)
    g.on('console', lambda m: print(m.type, m.text[:1500]) if m.type in ('error', 'warning') else None); g.on('pageerror', lambda e: print('ERROR', str(e)[:1500])); g.goto(f'http://127.0.0.1:{s.server_address[1]}/tools/automata/prueba.html?w={W}&h={H}'); g.wait_for_function('window.listo&&listo()'); I = []
    [(g.evaluate("P=>va(P,.1)", man), g.wait_for_timeout(1200)) for _ in range(3)]; t0 = 0
    for x in seg: e = g.evaluate("([P,s])=>va(P,s)", [man, max(.05, x - t0)]); t0 = x; I.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate("document.getElementById('c').toDataURL('image/png')").split(',')[1]))).convert('RGB')); print(x, 'gl', e)
    b.close()
o = Image.new('RGB', (W * len(I), H)); [o.paste(i, (k * W, 0)) for k, i in enumerate(I)]; o.save(sal, quality=92)
