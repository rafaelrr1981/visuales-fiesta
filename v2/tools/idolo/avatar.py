# hoja de un avatar en los planos de Ídolo: avatar.py salida.jpg "ava,avaTu" "1:.2 2:.5" [mandos JSON] [/camara.webm] [ancho]. Hace falta un servidor en 8780 en la raíz del repositorio
import sys, json, glob, base64, io, time
from PIL import Image
from playwright.sync_api import sync_playwright
A = sys.argv[1:]; ids = A[1].split(','); pl = A[2].split(); man = json.loads(A[3]) if len(A) > 3 and A[3] else {}; cam = A[4] if len(A) > 4 else ''; W = int(A[5]) if len(A) > 5 else 300; H = W * 16 // 9; F = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0], args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for k in ids:
        g = b.new_page(); g.on('console', lambda m: print('·', m.text[:700]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'GL Driver' not in m.text else None); t = time.time(); g.goto(f'http://127.0.0.1:8780/v2/tools/idolo/avatar.html?id={k}&w={W}&h={H}&v={cam}'); g.wait_for_function('self.listo||self.mal', timeout=120000); e = g.evaluate('self.mal||""')
        if e: print(k, e[:2500]); continue
        print(k, 'listo', round(time.time() - t, 1), 's', flush=True); fila = []
        if cam: print(g.evaluate('anda(60)'))
        for x in pl:
            i, u = x.split(':'); d, er = g.evaluate('([i,u,o])=>foto(i,u,o)', [int(i) - 1, float(u), man]); fila.append(Image.open(io.BytesIO(base64.b64decode(d.split(',')[1])))); er and print(k, x, 'gl', er)
            if cam: g.evaluate('anda(14)')
        F.append(fila); g.close()
    b.close()
if F:
    n = max(map(len, F)); M = Image.new('RGB', (n * W, len(F) * H)); [M.paste(im, (j * W, i * H)) for i, f in enumerate(F) for j, im in enumerate(f)]; M.save(A[0], quality=90); print(M.size)
