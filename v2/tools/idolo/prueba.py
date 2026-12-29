# prueba.py [figura.ply] [carpeta de capturas]: la app entera. Ejemplo → objeto propio → pasar a vídeo (pequeño) → otro efecto encima → nada queda en memoria
import sys, glob, os, time
from playwright.sync_api import sync_playwright
AQ = os.path.dirname(os.path.abspath(__file__)); A = sys.argv[1:]; sys.path.insert(0, AQ + '/../rendimiento'); sys.argv = ['x']; import revisa as V
fig = A[0] if A else None; sal = A[1] if len(A) > 1 else '/tmp/idolo'; os.makedirs(sal, exist_ok=True); er = []; MAL = []
def di(ok, q): print('bien' if ok else 'MAL ', q, flush=True); ok or MAL.append(q)
with sync_playwright() as p:
    pu = V.sirve(V.RAIZ); ch = glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome'); b = p.chromium.launch(**({'executable_path': ch[0]} if ch else {}), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); x = b.new_context(viewport={'width': 412, 'height': 740}, has_touch=True, is_mobile=True, service_workers='block'); g = x.new_page()
    g.on('pageerror', lambda e: er.append(str(e)[:400])); g.on('console', lambda m: er.append(m.text[:400]) if 'Ídolo' in m.text or 'Shader' in m.text else None)
    src = open(V.RAIZ + '/v2/app.js').read() + "\n;window.T={all,selectPreset,get cur(){return cur},get R(){return R},hs:hideStart,get IOU(){return IOU},srcPick,openPanelAt,get escSrc(){return escSrc}};"
    g.route('**/*', lambda r: r.fulfill(body=src, content_type='text/javascript') if r.request.url.split('?')[0].endswith('/v2/app.js') else r.continue_() if '127.0.0.1' in r.request.url or r.request.url.startswith('blob:') else r.abort())
    g.goto(f'http://127.0.0.1:{pu}/v2/index.html?test=1'); g.wait_for_function('window.T&&T.R', timeout=90000); g.evaluate("T.hs();window.__lv=t=>{const q=t*2%1;return[.7*Math.exp(-q*4),.4,.3*Math.exp(-(t*8%1)*4),q<.1?1:0]}")
    pon = lambda n: g.evaluate("n=>{const i=T.all().findIndex(p=>p.name===n);if(i>=0)T.selectPreset(i);return i}", n)
    foto = lambda n: g.screenshot(path=f'{sal}/{n}.png')
    di(pon('Ídolo · Xochipilli') >= 0, 'el preset existe')
    try: g.wait_for_function('T.R.idol&&T.R.idol.mal', timeout=60000); di(True, 'el ejemplo carga')
    except Exception as e: di(False, 'el ejemplo carga ' + str(er[:3]))
    g.wait_for_timeout(3000); foto('1-ejemplo'); di(g.evaluate('T.R.brillo(T.R.outT.w,T.R.outT.h)') > .004, 'se ve algo')
    for n in ('Al compás', 'Obsidiana', 'Piedra viva', 'Cempasúchil', 'Códice'): pon('Ídolo · ' + n); g.wait_for_timeout(1200); foto('2-' + n)
    pon('Ídolo · Xochipilli'); g.evaluate("T.openPanelAt('pre')"); g.wait_for_timeout(1200); foto('3-panel')
    if fig:
        g.set_input_files('#iofile', fig); g.wait_for_function("document.getElementById('iomias').children.length>1&&document.getElementById('ioest').hidden", timeout=180000); g.wait_for_function('T.R.idol&&T.R.idol.mal', timeout=60000); g.wait_for_timeout(2500); di(g.evaluate('T.R.idol.puesta')[:1] == 'f', 'el objeto propio está puesto'); foto('4-objeto')
        g.click('#iogira'); g.wait_for_timeout(300); g.wait_for_function("document.getElementById('ioest').hidden", timeout=180000); di(g.evaluate("document.getElementById('iomias').children.length") == 2, 'girarlo no lo duplica')
    g.evaluate("self.__ioPrueba={tam:[96,170],fps:6}"); t = time.time(); g.click('#iopasa'); g.wait_for_timeout(1500); foto('5-calculando'); g.wait_for_function("document.getElementById('ioest').hidden", timeout=900000); print('película en', round(time.time() - t), 's'); g.wait_for_timeout(3000)
    di(g.evaluate("document.querySelector('#iomias .on')?.textContent.includes('▶')") is True, 'la película queda puesta'); di(g.evaluate('T.escSrc') == 'idolo', 'y pasa a ser la imagen de entrada'); di(g.evaluate('!T.R.idol?.mal'), 'la figura 3D ya no está en memoria'); foto('6-video')
    di(g.evaluate("(async()=>{const v=T.R.idol.ci;if(!v)return false;const a=v.v[v.i].currentTime;await new Promise(r=>setTimeout(r,1200));return v.v[v.i].currentTime!==a})()"), 'el vídeo corre')
    for n in ('Nube · Hielo', 'Mesa · Relieve iridiscente', 'Cuerpo · Ola de tiempo radial'):
        if pon(n) < 0: continue
        g.wait_for_timeout(3500); foto('7-' + n.replace(' · ', '-')); di(g.evaluate('T.R.brillo(T.R.outT.w,T.R.outT.h)') > .002, 'el vídeo entra en ' + n)
    er = [e for e in er if '404' not in e]; di(not er, 'sin errores ' + str(er[:4])); b.close()
print('TODO BIEN' if not MAL else f'{len(MAL)} FALLOS'); raise SystemExit(1 if MAL else 0)
