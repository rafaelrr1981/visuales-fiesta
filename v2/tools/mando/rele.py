# rele.py: el mando y la app sin camino directo, por el relé de internet (rele.js), con un servidor MQTT propio en local.
# Antes: node broker.cjs (aedes + websocket-stream en el puerto 8883). Comprueba que conecta, que las órdenes llegan, que los dedos mueven y que la imagen vuelve.
import sys, os, glob
from playwright.sync_api import sync_playwright
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ + '/../rendimiento'); sys.argv = ['x']; import revisa as V
MAL = []; er = []
def di(ok, q): print('bien' if ok else 'MAL ', q, flush=True); ok or MAL.append(q)
R = 'rele=' + 'ws://127.0.0.1:8883'
with sync_playwright() as p:
    pu = V.sirve(V.RAIZ); ch = glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome'); b = p.chromium.launch(**({'executable_path': ch[0]} if ch else {}), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    W = f'http://127.0.0.1:{pu}/v2/'; x = b.new_context(viewport={'width': 900, 'height': 600})
    dentro = lambda r: r.continue_() if '127.0.0.1' in r.request.url or r.request.url.startswith('blob:') else r.abort()
    # ---- la app, con el mando encendido; sin el servidor de PeerJS (está bloqueado), así que solo puede entrar por el relé
    g = x.new_page(); g.on('pageerror', lambda e: er.append('app ' + str(e)[:300])); s = open(V.RAIZ + '/v2/app.js').read() + "\n;window.T={all,selectPreset,get cur(){return cur},get R(){return R},mando};"
    g.route('**/*', lambda r: r.fulfill(body=s, content_type='text/javascript') if r.request.url.split('?')[0].endswith('/v2/app.js') else dentro(r)); g.goto(W + 'index.html?test=1&' + R); g.wait_for_function('window.T&&T.R', timeout=90000)
    g.evaluate("T.mando.abre()"); g.wait_for_timeout(2500); u = g.evaluate("T.mando.url()"); hs = u.split('#')[1]; print('código', hs)
    # ---- el mando (con sus funciones a la vista para la prueba)
    um = open(V.RAIZ + '/v2/mando-ui.js').read() + "\n;self.MM={manda,get cam(){return cam}};"
    m = x.new_page(); m.on('pageerror', lambda e: er.append('mando ' + str(e)[:300])); m.route('**/*', lambda r: r.fulfill(body=um, content_type='text/javascript') if r.request.url.split('?')[0].endswith('/mando-ui.js') else dentro(r)); m.goto(W + 'mando.html?' + R + '#' + hs)
    try: m.wait_for_function("document.getElementById('dot').className==='ok'", timeout=45000); di(True, 'el mando conecta por internet sin camino directo')
    except Exception: di(False, 'el mando no conecta: ' + m.evaluate("document.getElementById('initx').textContent"))
    di(m.evaluate('!!(MM.cam&&MM.cam.rele)'), 'va por el relé'); g.wait_for_timeout(1500); di(g.evaluate('T.mando.hay()') == 1, 'la app ve un mando')
    m.evaluate("MM.manda({t:'pre',n:'Cabina · Faro'})"); g.wait_for_timeout(2500); di(g.evaluate('T.cur.name') == 'Cabina · Faro', 'una orden del mando pone un preset en la app: ' + g.evaluate('T.cur.name'))
    m.wait_for_timeout(2500); di('Faro' in m.evaluate("document.getElementById('pnow').textContent"), 'el estado vuelve al mando: ' + m.evaluate("document.getElementById('pnow').textContent"))
    m.evaluate("MM.manda({t:'ver',q:'img',on:1})"); m.wait_for_timeout(4000); di(m.evaluate("(document.getElementById('vis').src||'').startsWith('blob:')"), 'la imagen de la app llega al mando')
    m.screenshot(path='/tmp/mando-rele.png')
    # se corta la app: el mando lo nota y vuelve a entrar solo cuando vuelve
    g.evaluate("T.mando.cierra()"); m.wait_for_timeout(3000); di(m.evaluate("document.getElementById('dot').className") != 'ok', 'el mando nota que se apagó')
    g.evaluate("T.mando.abre()")
    try: m.wait_for_function("document.getElementById('dot').className==='ok'", timeout=45000); di(True, 'vuelve a conectar solo')
    except Exception: di(False, 'no vuelve a conectar: ' + m.evaluate("document.getElementById('initx').textContent"))
    di(not er, 'sin errores ' + str(er[:4])); b.close()
print('TODO BIEN' if not MAL else f'{len(MAL)} FALLOS'); sys.exit(bool(MAL))
