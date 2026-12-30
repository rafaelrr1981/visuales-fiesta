# Lo que ocupan de verdad los presets con detectores: memoria propia del proceso de la página (USS), nueve muestras en 45 s.
# Uso:  python3 memoria_redes.py 'Cuerpo 3D · Huesos,Cuerpo 3D · Tu cara' [versión de git] [vídeo de cámara .mjpeg]
# Con una versión de git (HEAD, origin/main…) mide también con el mpbase.js de entonces, en la misma tanda: entre tandas distintas la cuenta baila un 50 % y no vale compararlas.
import sys,os,re,glob,subprocess,statistics
AQ=os.path.dirname(os.path.abspath(__file__)); A=sys.argv[1:]; QUE=A[0].split(','); REF=A[1] if len(A)>1 else ''; CAM=A[2] if len(A)>2 else ''; sys.path.insert(0,AQ); sys.argv=['x']; import revisa as V, psutil
from playwright.sync_api import sync_playwright
def ram():   # sin la caché de imágenes de Chrome (bloques compartidos de 4 MB + 4 KB): pintar un vídeo en un lienzo la llena hasta unos 460 MB y ahí se para; la suelta él si falta memoria. No es de la app ni es una fuga
    t=0
    for q in psutil.Process().children(recursive=True):
        try:
            if '--type=renderer' not in ' '.join(q.cmdline()): continue
            fuera=False
            for l in open(f'/proc/{q.pid}/smaps'):
                m=re.match(r'^([0-9a-f]+)-([0-9a-f]+) \S+ \S+ \S+ \S+\s*(.*)$',l)
                if m: fuera='memfd' in m[3] and int(m[2],16)-int(m[1],16)==4100*1024
                elif not fuera and l.startswith(('Private_Dirty','Private_Clean')): t+=int(l.split()[1])/1024
        except Exception: pass
    return t
L=float(os.environ.get('LENTO','1'))   # como en huesos/mira.py: sin frenar el reloj, en una máquina sin gráfica el detector se rinde por lento
APP=open(V.RAIZ+'/v2/app.js').read()+"\n;window.T={all,selectPreset,get cur(){return cur},get R(){return R},cam:startCamera,hs:hideStart};"
VIEJO=subprocess.check_output(['git','-C',V.RAIZ,'show',REF+':v2/mpbase.js'],text=True) if REF else None
with sync_playwright() as p:
    pu=V.sirve(V.RAIZ); ch=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')
    for n in QUE:
        for nom,mb in ([('antes',VIEJO)] if VIEJO else [])+[('ahora',None)]:
            b=p.chromium.launch(**({'executable_path':ch[0]} if ch else {}),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']+(['--use-file-for-fake-video-capture='+os.path.abspath(CAM)] if CAM else []))
            g=b.new_context(viewport={'width':1280,'height':720},service_workers='block').new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)[:200]))
            if L>1: g.add_init_script('{const p=performance.now.bind(performance);performance.now=()=>p()/%g;}'%L)
            def ruta(r):
                u=r.request.url.split('?')[0]
                if u.endswith('/v2/app.js'): r.fulfill(body=APP,content_type='text/javascript')
                elif mb and u.endswith('/v2/mpbase.js'): r.fulfill(body=mb,content_type='text/javascript')
                elif '127.0.0.1' in u or u.startswith(('blob:','data:')): r.continue_()
                else: r.abort()
            g.route('**/*',ruta); g.goto(f'http://127.0.0.1:{pu}/v2/index.html?test=1'); g.wait_for_function('window.T&&T.R',timeout=90000); g.evaluate("T.hs();T.cam('environment').catch(()=>0)"); g.wait_for_timeout(4000); m0=ram()
            g.evaluate("n=>T.selectPreset(T.all().findIndex(p=>p.name===n))",n); o=[]
            for _ in range(9): g.wait_for_timeout(5000); o.append(round(ram()-m0))
            print(f'{n:28} {nom:6} mediana {statistics.median(o):4.0f} MB · máximo {max(o):4}  {o}',g.evaluate("(()=>{const h=T.R.cuer?.hu;return h?h.estado+(h.h?.multi?' · con la red de partes':''):''})()"),*er[:2],flush=True); b.close()
