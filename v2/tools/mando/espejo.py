# espejo.py: el mando avanzado (index.html?espejo, espejo.js) contra la app, por el relé con un servidor MQTT propio en local (antes: node broker.cjs, puerto 8883).
# Comprueba: conecta, no dibuja, un preset elegido en el espejo se pone en la app, un mando movido en el espejo llega, y lo que cambia en la app vuelve al espejo.
import sys, os, glob
from playwright.sync_api import sync_playwright
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ + '/../rendimiento'); sys.argv = ['x']; import revisa as V
MAL = []; er = []
def di(ok, q): print('bien' if ok else 'MAL ', q, flush=True); ok or MAL.append(q)
R = 'rele=ws://127.0.0.1:8883'
with sync_playwright() as p:
    pu = V.sirve(V.RAIZ); ch = glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome'); b = p.chromium.launch(**({'executable_path': ch[0]} if ch else {}), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    W = f'http://127.0.0.1:{pu}/v2/'; s = open(V.RAIZ + '/v2/app.js').read() + "\n;window.T={all,selectPreset,get cur(){return cur},get R(){return R},mando,get last(){return last}};"
    dentro = lambda r: r.continue_() if '127.0.0.1' in r.request.url or r.request.url.startswith('blob:') else r.abort()
    ruta = lambda r: r.fulfill(body=s, content_type='text/javascript') if r.request.url.split('?')[0].endswith('/v2/app.js') else dentro(r)
    x = b.new_context(viewport={'width': 900, 'height': 600}); g = x.new_page(); g.on('pageerror', lambda e: er.append('app ' + str(e)[:300])); g.route('**/*', ruta)
    g.goto(W + 'index.html?test=1&' + R); g.wait_for_function('window.T&&T.R', timeout=90000); g.evaluate("T.mando.abre()"); g.wait_for_timeout(2500); hs = g.evaluate("T.mando.url()").split('#')[1]
    y = b.new_context(viewport={'width': 412, 'height': 900}); e = y.new_page(); e.on('pageerror', lambda q: er.append('espejo ' + str(q)[:300])); e.route('**/*', ruta)
    e.goto(W + 'index.html?espejo&test=1&solorele&' + R + '#' + hs); e.wait_for_function('window.T', timeout=90000)
    try: e.wait_for_function("(document.getElementById('espejo')?.textContent||'').startsWith('●')", timeout=45000); di(True, 'el espejo conecta')
    except Exception: di(False, 'el espejo no conecta: ' + e.evaluate("document.getElementById('espejo')?.textContent"))
    a = e.evaluate('T.last'); e.wait_for_timeout(1000); di(e.evaluate('T.last') == a and not e.query_selector('#start'), 'el espejo no dibuja ni enseña la portada')
    n1 = 'Cabina · Faro'; e.evaluate(f"T.selectPreset(T.all().findIndex(p=>p.name==='{n1}'))"); g.wait_for_timeout(3000); di(g.evaluate('T.cur.name') == n1, 'preset del espejo a la app: ' + g.evaluate('T.cur.name'))
    e.wait_for_timeout(2000); di(e.evaluate('T.cur.name') == n1, 'el espejo no vuelve atrás: ' + e.evaluate('T.cur.name'))
    k = g.evaluate("T.mando.hay() && Object.keys(T.cur).find(k=>typeof T.cur[k]==='number'&&/^cb/.test(k)&&T.cur[k]>0&&T.cur[k]<1)")
    v = round(e.evaluate(f"T.cur['{k}']") * 0.5, 3); e.evaluate(f"T.cur['{k}']={v}"); g.wait_for_timeout(2500); di(abs(g.evaluate(f"T.cur['{k}']") - v) < 1e-3, f'mando del espejo a la app ({k}={v}): ' + str(g.evaluate(f"T.cur['{k}']")))
    n2 = g.evaluate("T.all().find(p=>/^Recinto/.test(p.name)).name"); g.evaluate(f"T.selectPreset(T.all().findIndex(p=>p.name==='{n2}'))"); e.wait_for_timeout(4000); di(e.evaluate('T.cur.name') == n2, 'preset de la app al espejo: ' + e.evaluate('T.cur.name'))
    e.click('#pidx'); e.wait_for_timeout(2500); e.screenshot(path='/tmp/espejo-indice.png'); di(not er, 'sin errores ' + str(er[:4])); b.close()
print('TODO BIEN' if not MAL else f'{len(MAL)} FALLOS'); sys.exit(bool(MAL))
