# sincobertura.py: la app con poca cobertura (la red no falla, se queda colgada 20 s) y «Guardar todo» (☰ → Sin internet, sincon.js).
# 1) instala el service worker con red; 2) guarda todo con una lista de prueba (todo.json con las miniaturas); 3) deja sin respuesta toda petición a la red y recarga:
# la página tiene que abrir en pocos segundos y lo guardado (una miniatura que no estaba en la instalación) tiene que salir al momento.
import os, sys, glob, time, json
os.environ['PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS'] = '1'
from playwright.sync_api import sync_playwright
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ + '/rendimiento'); sys.argv = ['x']; import revisa as V
V2 = V.RAIZ + '/v2/'; TH = sorted(f for f in os.listdir(V2 + 'thumbs') if f.endswith('.webp'))[:60]
json.dump({'f': [['thumbs/' + f, os.path.getsize(V2 + 'thumbs/' + f), 'x'] for f in TH]}, open(V2 + 'todo.json', 'w'))
MAL = []
def di(ok, q): print('bien' if ok else 'MAL ', q, flush=True); ok or MAL.append(q)
try:
  with sync_playwright() as p:
    pu = V.sirve(V.RAIZ); ch = glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome'); b = p.chromium.launch(**({'executable_path': ch[0]} if ch else {}), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    x = b.new_context(viewport={'width': 900, 'height': 600}); cuelga = {'si': False}; colgadas = []
    def ruta(r):
        if '127.0.0.1' not in r.request.url: return r.abort()
        if cuelga['si']: colgadas.append(r); return   # la petición se queda sin respuesta, como con poca cobertura
        try: r.continue_()
        except Exception: pass
    x.route('**/*', ruta); g = x.new_page(); W = f'http://127.0.0.1:{pu}/v2/'; C = open(V2 + 'sw.js').read().split("const C = '")[1].split("'")[0]
    g.goto(W + 'index.html'); g.evaluate("navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })")   # la app solo lo registra con https
    g.wait_for_function("navigator.serviceWorker.ready.then(r => !!r.active)", timeout=180000); g.reload(); g.wait_for_function("!!navigator.serviceWorker.controller", timeout=60000)
    g.wait_for_function(f"caches.open('{C}').then(c => c.match('app.js')).then(m => !!m)", timeout=180000); g.wait_for_timeout(2000)
    g.evaluate("self.__todo(false)"); g.wait_for_function("(document.getElementById('todoest').textContent||'').includes('Todo guardado')", timeout=120000)
    di(True, 'guardar todo: ' + g.evaluate("document.getElementById('todoest').textContent"))
    cuelga['si'] = True; t = time.time(); g.reload(wait_until='commit', timeout=60000); g.wait_for_function("!!self.__todo && !!document.getElementById('pidx')", timeout=60000); dt = time.time() - t
    di(dt < 10, f'con la red colgada la app arranca en {dt:.1f} s (sus módulos, de lo guardado)')
    t = time.time(); n = g.evaluate(f"fetch('thumbs/{TH[-1]}').then(r => r.blob()).then(b => b.size)"); dt = time.time() - t
    di(n > 0 and dt < 3, f'lo guardado sale sin esperar a la red ({dt:.1f} s)')
    b.close()
finally: os.remove(V2 + 'todo.json')
print('TODO BIEN' if not MAL else f'{len(MAL)} FALLOS'); sys.exit(bool(MAL))
