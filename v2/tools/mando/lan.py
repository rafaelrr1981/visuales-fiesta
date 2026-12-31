# lan.py: el mando SIN INTERNET. Arranca Lan.java (el de la app Android) con java normal, sirviendo las páginas que copia android/app/herramientas/mando.py; la app hace como si
# estuviera dentro de la app Android (un LeaFar de mentira que habla con ese servidor) y el mando se abre desde el servidor, como lo abriría el otro teléfono por la wifi del S23.
# Sin PeerJS ni servidores públicos (todo lo de fuera está cortado). Comprueba: el mando se carga entero, conecta, manda un preset y le vuelve el estado.
import sys, os, glob, subprocess, time
from playwright.sync_api import sync_playwright
AQ = os.path.dirname(os.path.abspath(__file__)); RA = os.path.abspath(AQ + '/../../..'); sys.path.insert(0, AQ + '/../rendimiento'); sys.argv = ['x']; import revisa as V
MAL = []; er = []; falta = []
def di(ok, q): print('bien' if ok else 'MAL ', q, flush=True); ok or MAL.append(q)
subprocess.run([sys.executable, RA + '/android/app/herramientas/mando.py'], check=True)
subprocess.run(['javac', '-d', '/tmp/lanj', RA + '/android/app/src/main/java/com/leafar/visuals/Lan.java', AQ + '/LanPrueba.java'], check=True, stderr=subprocess.DEVNULL)
J = subprocess.Popen(['java', '-cp', '/tmp/lanj', 'com.leafar.visuals.LanPrueba', RA + '/android/app/src/main/assets/mando'], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True); print(J.stdout.readline().strip())
PUENTE = """self.LeaFar = (() => { const q = []; let ws = new WebSocket('ws://127.0.0.1:8765/ws'); ws.onopen = () => { for (const m of q.splice(0)) ws.send(m); };
  ws.onmessage = e => { const i = e.data.indexOf('\\n'); self.__lanLlega && self.__lanLlega(e.data.slice(0, i), e.data.slice(i + 1)); }; const tx = m => ws.readyState === 1 ? ws.send(m) : q.push(m);
  return { lan: () => '{"ok":true,"ip":"127.0.0.1","puerto":8765}', lanSub: t => tx('s\\n' + t), lanPub: (t, m) => tx('p\\n' + t + '\\n' + m), displays: () => '[]' }; })();"""
try:
  with sync_playwright() as p:
    pu = V.sirve(V.RAIZ); ch = glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome'); b = p.chromium.launch(**({'executable_path': ch[0]} if ch else {}), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    W = f'http://127.0.0.1:{pu}/v2/'; x = b.new_context(viewport={'width': 900, 'height': 600})
    dentro = lambda r: r.continue_() if '127.0.0.1' in r.request.url or r.request.url.startswith('blob:') else r.abort()
    g = x.new_page(); g.add_init_script(PUENTE); g.on('pageerror', lambda e: er.append('app ' + str(e)[:300])); s = open(V.RAIZ + '/v2/app.js').read() + "\n;window.T={all,get selectPreset(){return selectPreset},get cur(){return cur},get R(){return R},mando};"
    g.route('**/*', lambda r: r.fulfill(body=s, content_type='text/javascript') if r.request.url.split('?')[0].endswith('/v2/app.js') else dentro(r)); g.goto(W + 'index.html?test=1'); g.wait_for_function('window.T&&T.R', timeout=90000)
    g.evaluate("T.mando.abre()"); g.wait_for_timeout(2000); hs = g.evaluate("T.mando.url()").split('#')[1]
    g.evaluate("document.getElementById('wifinom').value='Fiesta S23';document.getElementById('wifinom').dispatchEvent(new Event('input'));document.getElementById('wificla').value='clave;123';document.getElementById('wificla').dispatchEvent(new Event('input'))")
    di(g.evaluate("!document.getElementById('mandolan').hidden && document.getElementById('qrwifi').width>0 && document.getElementById('qrlan').width>0"), 'la app enseña los dos códigos (wifi y mando)')
    um = open(V.RAIZ + '/v2/mando-ui.js').read() + "\n;self.MM={manda,get cam(){return cam}};"
    m = x.new_page(); m.on('pageerror', lambda e: er.append('mando ' + str(e)[:300])); m.on('response', lambda r: r.status >= 400 and falta.append(r.url))
    m.route('**/*', lambda r: r.fulfill(body=um, content_type='text/javascript') if r.request.url.split('?')[0].endswith('/mando-ui.js') else dentro(r)); m.goto('http://127.0.0.1:8765/mando.html#' + hs)
    try: m.wait_for_function("document.getElementById('dot').className==='ok'", timeout=45000); di(True, 'el mando servido por el teléfono conecta sin internet')
    except Exception: di(False, 'el mando no conecta: ' + m.evaluate("document.getElementById('initx').textContent"))
    di(not falta, 'el teléfono sirve todo lo que pide el mando ' + str(falta[:5]))
    m.evaluate("MM.manda({t:'pre',n:'Cabina · Faro'})"); g.wait_for_timeout(2500); di(g.evaluate('T.cur.name') == 'Cabina · Faro', 'una orden del mando pone un preset en la app: ' + g.evaluate('T.cur.name'))
    m.wait_for_timeout(2000); di('Faro' in m.evaluate("document.getElementById('pnow').textContent"), 'el estado vuelve al mando: ' + m.evaluate("document.getElementById('pnow').textContent"))
    m.evaluate("MM.manda({t:'ver',q:'img',on:1})"); m.wait_for_timeout(4000); di(m.evaluate("(document.getElementById('vis').src||'').startsWith('blob:')"), 'la imagen de la app llega al mando')
    g.screenshot(path='/tmp/lan-app.png'); di(not er, 'sin errores ' + str(er[:4])); b.close()
finally: J.kill()
print('TODO BIEN' if not MAL else f'{len(MAL)} FALLOS'); sys.exit(bool(MAL))
