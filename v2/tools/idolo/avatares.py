# avatares.py [carpeta de capturas] [cámara.mjpeg]: los avatares de Ídolo en la app entera, PULSANDO EL MENÚ. Uno detrás de otro (de avatar a avatar, no solo desde la calavera: así se quedaban en negro, 30-dic-2026), a toques rápidos,
# de avatar a objeto propio y vuelta, al cancelar «Pasar a vídeo» y al volver de otro preset. RAPIDO=1: solo el recorrido.
import sys, glob, os, time, json
from playwright.sync_api import sync_playwright
AQ = os.path.dirname(os.path.abspath(__file__)); A = sys.argv[1:]; sys.path.insert(0, AQ + '/../rendimiento'); sys.argv = ['x']; import revisa as V
sal = A[0] if A else '/tmp/avatares'; cam = A[1] if len(A) > 1 else None; os.makedirs(sal, exist_ok=True); er = []; MAL = []
def di(ok, q): print('bien' if ok else 'MAL ', q, flush=True); ok or MAL.append(q); return ok
with sync_playwright() as p:
    pu = V.sirve(V.RAIZ); ch = glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome'); ar = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] + (['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + cam] if cam else [])
    b = p.chromium.launch(**({'executable_path': ch[0]} if ch else {}), args=ar); g = b.new_context(viewport={'width': 412, 'height': 740}, has_touch=True, is_mobile=True, service_workers='block').new_page()
    g.on('pageerror', lambda e: er.append(str(e)[:400])); g.on('console', lambda m: er.append(m.text[:400]) if 'Ídolo' in m.text or 'Shader' in m.text or 'Detector' in m.text else None)
    src = open(V.RAIZ + '/v2/app.js').read() + "\n;window.T={all,selectPreset,get cur(){return cur},get R(){return R},hs:hideStart,get IOU(){return IOU},openPanelAt};"
    g.route('**/*', lambda r: r.fulfill(body=src, content_type='text/javascript') if r.request.url.split('?')[0].endswith('/v2/app.js') else r.continue_() if '127.0.0.1' in r.request.url or r.request.url.startswith('blob:') else r.abort())
    g.goto(f'http://127.0.0.1:{pu}/v2/index.html?test=1'); g.wait_for_function('window.T&&T.R', timeout=90000); g.evaluate("T.hs();window.__lv=t=>{const q=t*2%1;return[.7*Math.exp(-q*4),.4,.3*Math.exp(-(t*8%1)*4),q<.1?1:0]}")
    pon = lambda n: g.evaluate("n=>{const i=T.all().findIndex(p=>p.name===n);if(i>=0)T.selectPreset(i);return i}", n)
    def abre():
        g.evaluate("T.openPanelAt('pre')"); g.wait_for_timeout(150)
        if g.evaluate("document.getElementById('ioaval').hidden"): g.evaluate("document.getElementById('iomete').click()")
        g.wait_for_function("document.querySelectorAll('#ioaval button').length>12", timeout=15000)
    toca = lambda i: (abre(), g.evaluate("i=>document.querySelector(`#ioaval button[data-id=\"${i}\"]`).click()", i))
    EST = "(()=>{const o=T.R.idol;return o?{pide:o.pide,puesta:o.puesta,mal:!!o.mal,av:o.av?.o?.id||null,listo:!!o.av?.listo,suyo:!!o.mal&&o.mal.vivo===o.av,err:String(o.mal2||o.av?.err||''),hilo:o.av?.h?.state}:null})()"
    def sale(i, q, seg=60):
        t = time.time()
        try: g.wait_for_function("i=>{const o=T.R.idol;return o&&o.mal&&o.av&&o.av.o.id===i&&o.mal.vivo===o.av&&o.av.listo}", arg=i, timeout=seg * 1000)
        except Exception: return di(False, f'{q}: no sale. {g.evaluate(EST)}')
        s = time.time() - t; g.wait_for_timeout(900); l = max(g.evaluate('T.R.brillo(T.R.outT.w,T.R.outT.h)') for _ in range(3)); g.evaluate("document.getElementById('sheet').classList.add('closed')"); g.wait_for_timeout(350); g.screenshot(path=f'{sal}/{i}{"-cam" if cam else ""}.png'); return di(l > .004, f'{q}: sale en {s:.1f} s, luz {l:.3f}')
    di(pon('Ídolo · Xochipilli') >= 0, 'el preset existe'); g.wait_for_function('T.R.idol&&T.R.idol.mal', timeout=60000)
    abre(); L = g.evaluate("[...document.querySelectorAll('#ioaval button[data-id]')].map(b=>[b.dataset.id,b.textContent])"); L = [(i, n.replace('×', '')) for i, n in L]; di(len(L) == 12, f'{len(L)} avatares en el menú')
    for i, n in L[2:3] + L: toca(i); sale(i, n, 25)
    if not os.environ.get('RAPIDO'):
        for i in ('ava3', 'ava5', 'avaTu', 'ava8'): toca(i); g.wait_for_timeout(120)
        sale('ava8', 'cuatro toques seguidos: gana el último')
        toca('ava2'); g.wait_for_timeout(60); toca('ava8'); sale('ava8', 'ir y volver al mismo sin esperar')
        g.evaluate("T.openPanelAt('pre')"); g.evaluate("document.querySelector('#iomias button[data-id=\"\"]').click()"); g.wait_for_function("T.R.idol&&T.R.idol.mal&&!T.R.idol.av&&T.R.idol.puesta==='ejemplo'", timeout=40000); di(True, 'vuelve la calavera'); toca('ava10'); sale('ava10', 'de la calavera a Chorlito')
        pon('Nube · Hielo'); g.wait_for_timeout(9000); pon('Ídolo · Obsidiana'); sale('ava10', 'al volver de otro preset')
        # un objeto propio con un avatar puesto
        g.evaluate("""()=>{let n=0,v='',f='';const S=[];for(let a=0;a<=24;a++)for(let b=0;b<48;b++){const t=Math.PI*a/24,u=Math.PI*2*b/48,r=.4+.05*Math.sin(u*5)*Math.sin(t);v+=`${(r*Math.sin(t)*Math.cos(u)).toFixed(4)} ${(r*Math.cos(t)).toFixed(4)} ${(r*Math.sin(t)*Math.sin(u)).toFixed(4)}\\n`;n++}for(let a=0;a<24;a++)for(let b=0;b<48;b++){const p=a*48+b,q=a*48+(b+1)%48;S.push(`3 ${p} ${q} ${p+48}`,`3 ${q} ${q+48} ${p+48}`)}
          const t=`ply\\nformat ascii 1.0\\nelement vertex ${n}\\nproperty float x\\nproperty float y\\nproperty float z\\nelement face ${S.length}\\nproperty list uchar int vertex_indices\\nend_header\\n${v}${S.join('\\n')}\\n`;T.IOU.mete(new File([t],'bola.ply'))}""")
        try: g.wait_for_function("T.IOU&&document.getElementById('ioest').hidden&&T.R.idol?.puesta?.[0]==='f'", timeout=180000); g.wait_for_function("T.R.idol&&T.R.idol.mal&&!T.R.idol.av&&T.R.idol.puesta?.[0]==='f'", timeout=30000); di(True, 'objeto propio con un avatar puesto')
        except Exception: di(False, f'objeto propio con un avatar puesto: {g.evaluate(EST)} {g.evaluate("document.getElementById(`iotxt`).textContent")}')
        toca('ava7'); sale('ava7', 'del objeto propio a Visera')
        g.evaluate("T.openPanelAt('pre');self.__ioPrueba={tam:[96,170],fps:6}"); g.click('#iopasa'); g.wait_for_timeout(2500); g.click('#iono'); g.wait_for_function("document.getElementById('ioest').hidden", timeout=60000); sale('ava7', 'al cancelar «Pasar a vídeo»')
    er = [e for e in er if '404' not in e]; di(not er, 'sin errores ' + str(er[:4])); b.close()
print('TODO BIEN' if not MAL else f'{len(MAL)} FALLOS'); raise SystemExit(1 if MAL else 0)
