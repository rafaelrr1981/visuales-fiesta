# «Huesos» en la app con un vídeo que hace de cámara:  python3 v2/tools/huesos/mira.py <cámara.mjpeg> <salida.jpg> '<json de mandos>' <capturas> <segundos entre capturas>
import sys,os,io,json,glob,re
AQ=os.path.dirname(os.path.abspath(__file__)); cam,sal,man,n,cada=sys.argv[1],sys.argv[2],json.loads(sys.argv[3]),int(sys.argv[4]),float(sys.argv[5]); sys.path.insert(0,AQ+'/../rendimiento'); sys.argv=['x']; import revisa as V
from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as p:
    pu=V.sirve(V.RAIZ); ch=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome'); b=p.chromium.launch(**({'executable_path':ch[0]} if ch else {}),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+cam])
    g=b.new_context(viewport=dict(zip(('width','height'),map(int,os.environ.get('VENTANA','412x632').split('x')))),is_mobile=True,has_touch=True,service_workers='block').new_page(); er=[]; g.on('pageerror',lambda e:er.append('PE '+str(e)[:600])); g.on('console',lambda m:er.append(m.text[:900]) if m.type in('error','warning') and not re.search('GL Driver|XNNPACK|Feedback|OpenGL error|Failed to load|ERR_',m.text) else None)
    s=open(V.RAIZ+'/v2/app.js').read()+"\n;window.T={all,selectPreset,get cur(){return cur},get R(){return R},cam:startCamera,hs:hideStart};"
    L=float(os.environ.get('LENTO','1'))   # aquí la red va unas seis veces más despacio que en un móvil: LENTO=6 frena el reloj (y el vídeo, con cada imagen repetida) para que las cuentas sean las de allí
    if L>1: g.add_init_script('{const p=performance.now.bind(performance);performance.now=()=>p()/%g;}'%L)
    g.route('**/*',lambda r:r.fulfill(body=s,content_type='text/javascript') if r.request.url.split('?')[0].endswith('/v2/app.js') else r.continue_() if '127.0.0.1' in r.request.url or r.request.url.startswith('blob:') else r.abort())
    g.goto(f'http://127.0.0.1:{pu}/v2/index.html?test=1'); g.wait_for_function('window.T&&T.R',timeout=90000); g.evaluate("T.hs();document.body.classList.add('hidden');T.cam('environment').then(()=>1,e=>String(e))"); g.wait_for_timeout(2500)
    g.evaluate("m=>{T.selectPreset(T.all().findIndex(p=>p.name==='Cuerpo 3D · Huesos'));Object.assign(T.cur,m)}",man); I=[]
    if man.get('cuQuien')==1: g.wait_for_timeout(6000)
    else:
     try: g.wait_for_function("T.R.cuer?.hu?.G.some(q=>q.v>.9)",timeout=20000 if man.get('cuQuien')==2 else 120000)
     except Exception as e: print('sin nadie', g.evaluate("T.R.cuer?.hu?.estado"))
    for k in range(n): g.wait_for_timeout(int(cada*1000)); I.append(Image.open(io.BytesIO(g.screenshot())).convert('RGB')); print(k, g.evaluate("(()=>{const h=T.R.cuer.hu;return [h.estado,h.nB,h.G.length,h.an.length,h.mk.length,+h.dif.toFixed(3),h.h?.multi]})()"),flush=True)
    print('ERRORES',er[:5]); b.close()
o=Image.new('RGB',(I[0].width*len(I),I[0].height)); [o.paste(i,(k*i.width,0)) for k,i in enumerate(I)]; o.save(sal,quality=92)
