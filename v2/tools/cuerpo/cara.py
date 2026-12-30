# Cuerpo 3D con cara (la tuya o un personaje) en la app entera, con un vídeo que hace de cámara:  python3 v2/tools/cuerpo/cara.py <cámara.mjpeg> <salida.jpg> 'Tu cara|Tu cara, de cerca|Oni neón' [segundos] [capturas]
# Con el cuerpo de Google de verdad solo se puede en GitHub (acción «Mira Cuerpo 3D», entrada «caras»); aquí, con el de tubos de sintetico.py. LENTO=6 frena el reloj, como en huesos/mira.py.
import sys, os, io, glob, re, json
AQ = os.path.dirname(os.path.abspath(__file__)); cam, sal, NOM = sys.argv[1], sys.argv[2], sys.argv[3].split('|'); seg = float(sys.argv[4]) if len(sys.argv) > 4 else 25; n = int(sys.argv[5]) if len(sys.argv) > 5 else 2
sys.path.insert(0, AQ + '/../rendimiento'); sys.argv = ['x']; import revisa as V
from playwright.sync_api import sync_playwright
from PIL import Image
L = float(os.environ.get('LENTO', '1')); F = []
with sync_playwright() as p:
    pu = V.sirve(V.RAIZ); ch = glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')
    b = p.chromium.launch(**({'executable_path': ch[0]} if ch else {}), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + cam])
    g = b.new_context(viewport=dict(zip(('width', 'height'), map(int, os.environ.get('VENTANA', '412x632').split('x')))), is_mobile=True, has_touch=True, service_workers='block').new_page(); er = []
    g.on('pageerror', lambda e: er.append('PE ' + str(e)[:400])); g.on('console', lambda m: er.append(m.text[:300]) if m.type in ('error', 'warning') and not re.search('GL Driver|XNNPACK|Feedback|OpenGL error|Failed to load|ERR_', m.text) else None)
    if L > 1: g.add_init_script('{const p=performance.now.bind(performance);performance.now=()=>p()/%g;}' % L)
    s = open(V.RAIZ + '/v2/app.js').read() + "\n;window.T={all,selectPreset,get cur(){return cur},get R(){return R},cam:startCamera,hs:hideStart,fija(){autoQ=false;qAuto=1}};"
    g.route('**/*', lambda r: r.fulfill(body=s, content_type='text/javascript') if r.request.url.split('?')[0].endswith('/v2/app.js') else r.continue_() if '127.0.0.1' in r.request.url or r.request.url.startswith('blob:') else r.abort())
    g.goto(f'http://127.0.0.1:{pu}/v2/index.html?test=1'); g.wait_for_function('window.T&&T.R', timeout=90000); g.evaluate("T.hs();document.body.classList.add('hidden');T.cam('environment').then(()=>1,e=>String(e))"); g.wait_for_timeout(2500); os.environ.get('FIJA') and g.evaluate('T.fija()')   # FIJA=1: sin bajar la resolución, para mirar el detalle
    for m in NOM:
        nom, _, mas = m.partition('{'); g.evaluate("([n,m])=>{T.selectPreset(T.all().findIndex(p=>p.name==='Cuerpo 3D · '+n));Object.assign(T.cur,{cuModelo:1},m)}", [nom, json.loads('{' + mas) if mas else {}]); I = []
        for k in range(n):
            g.wait_for_timeout(int(seg * 1000)); I.append(Image.open(io.BytesIO(g.screenshot())).convert('RGB'))
            print(nom, k, g.evaluate("(()=>{const c=T.R.cuer;return {listo:!!c?.listo,cara:c?.cc?.k,pieles:c?.cc?.piel?.n||0,info:typeof c?.info==='function'?String(c.info()).slice(0,160):c?.info,pts:c?.M?.nv}})()"), flush=True)
        F.append(I)
    print('ERRORES', er[:6]); b.close()
w, h = F[0][0].size; o = Image.new('RGB', (w * n * len(F), h)); [o.paste(i, ((r * n + k) * w, 0)) for r, I in enumerate(F) for k, i in enumerate(I)]; o.save(sal, quality=92); print(o.size)
