# prueba-video.py video.mp4 [carpeta] [claves]: la app entera. Se mete un vídeo dando la vuelta por su botón → la figura sale puesta en pantalla. Con 48 claves tarda unos 8 minutos sin gráfica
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
    pon('Ídolo · Xochipilli'); g.wait_for_function('T.R.idol&&T.R.idol.mal', timeout=60000); g.evaluate("T.openPanelAt('pre')"); g.wait_for_timeout(1500); foto('v1-panel')
    di(g.evaluate("(()=>{const r=document.getElementById('iovid').getBoundingClientRect();return r.top>0&&r.bottom<innerHeight})()"), 'el botón del vídeo se ve sin bajar')
    g.click('#iomat'); g.wait_for_timeout(1500); di(g.is_visible('#iomatn') or g.is_visible('#iomatl'), 'Materia contesta'); g.click('#iomat')
    g.evaluate("k=>{self.__ioPaseo={maxK:k};self.__fases=[];const o=document.getElementById('iotxt');new MutationObserver(()=>self.__fases.push([performance.now()/1000|0,o.textContent,document.querySelector('#ioest i').style.width])).observe(o,{childList:true,subtree:true,characterData:true})}", int(A[2]) if len(A) > 2 else 48)
    t0 = time.time(); g.set_input_files('#iofilev', fig); g.wait_for_timeout(9000); foto('v2-nube')
    g.wait_for_function("document.getElementById('ioest').hidden", timeout=1500000); print('tarda', round(time.time() - t0), 's'); di(g.evaluate("document.getElementById('iomias').children.length") > 1, 'hay ficha nueva'); g.wait_for_timeout(5000); foto('v3-lista')
    print(g.evaluate("(()=>{const o=[];let u='';for(const [t,q,w] of self.__fases){const n=q.split('.')[0];if(n!==u){o.push(t+' s '+w+' '+q);u=n}}return o.join(' | ')})()")); di(str(g.evaluate('T.R.idol.puesta'))[:1] == 'f', 'la figura está puesta')
    g.evaluate("T.hs();document.querySelector('.panel,#panel')?.classList.remove('open')"); foto('v4-figura')
    for n in ('Piedra viva', 'Obsidiana', 'Al compás'): pon('Ídolo · ' + n); g.wait_for_timeout(2500); foto('v5-' + n)
    print('errores', er[:5]); b.close()
print('TODO BIEN' if not MAL else f"{len(MAL)} FALLOS")
