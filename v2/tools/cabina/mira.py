# mira.py salida.jpg '[{"P":{"cbModo":0},"s":20}, ...]' [ancho] [alto] [columnas]: capturas del motor solo (servidor en 8780, en la raíz del repositorio)
import sys, json, base64, io
from PIL import Image
from playwright.sync_api import sync_playwright
out, C = sys.argv[1], json.loads(sys.argv[2]); W = int(sys.argv[3]) if len(sys.argv) > 3 else 960; H = int(sys.argv[4]) if len(sys.argv) > 4 else 540; co = int(sys.argv[5]) if len(sys.argv) > 5 else 2; I = []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(); g.on('console', lambda m: print('·', m.text[:900]) if m.type in ('error', 'warning') and 'GL Driver' not in m.text else None); g.on('pageerror', lambda e: print('ERROR', str(e)[:900])); g.goto(f'http://127.0.0.1:8780/v2/tools/cabina/banco.html?w={W}&h={H}'); g.wait_for_function('self.lista', timeout=20000)
    for c in C: e = g.evaluate('([P,s])=>va(P,s)', [c['P'], c.get('s', 20)]); e and print('gl', e); I.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate("document.getElementById('c').toDataURL('image/png')").split(',')[1]))).convert('RGB'))
    b.close()
M = Image.new('RGB', (W * min(co, len(I)), H * -(-len(I) // co))); [M.paste(x, (i % co * W, i // co * H)) for i, x in enumerate(I)]; M.save(out, quality=92); print(M.size)
