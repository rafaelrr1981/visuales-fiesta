# «Dentro» como capa de Cara 3D (capa-dentro.js): las dieciocho recetas sobre un preset y, luego, una receta distinta sobre cada uno de los presets de Cara 3D. Comprueba que no hay errores, que la capa dibuja,
# que no se queda en negro y que con «Dentro: No» ni siquiera se crea. Abre su propio servidor.   python3 dentro.py [carpeta donde guardar las imágenes]
import sys,os,io,base64,threading,http.server,functools
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops, ImageStat
RAIZ=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../../..'); OUT=sys.argv[1] if len(sys.argv)>1 else None
H=functools.partial(type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}),directory=RAIZ); S=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=S.serve_forever,daemon=True).start()
if OUT: os.makedirs(OUT,exist_ok=True)
mal=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(); er=[]
    g.on('console',lambda m: er.append(m.text[:260]) if m.type in('error','warning') and not any(x in m.text for x in('GL Driver','Failed to load','OpenGL error checking')) else None); g.on('pageerror',lambda e: er.append('PE '+str(e)[:260]))
    g.goto(f'http://127.0.0.1:{S.server_port}/v2/tools/cara3d/prueba.html?w=320&h=320'); g.wait_for_function('window.lista===1',timeout=60000)
    def foto(P,s):
        r=g.evaluate('([P,s])=>va(P,s,{})',[P,s]); u=g.evaluate("()=>document.getElementById('c').toDataURL()"); return r,Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB')
    def mira(n,d):
        er.clear(); r,i=foto({'pre':n,'dlDen':d},1.2)
        u=g.evaluate("([n,d])=>{const o=window.capa; return o&&o.f?1:0}",[n,d]); q=ImageStat.Stat(i); luz=sum(q.mean)/3; f=[]
        if r['gl']: f.append('error de la gráfica %d'%r['gl'])
        if er: f.append(er[0])
        if not u: f.append('la capa no ha llegado a dibujar')
        if luz<2: f.append('sale negro')
        if OUT: i.save(f'{OUT}/{n.replace(" · ","-").replace(" ","_")}-{d}.jpg',quality=88)
        print('✗' if f else '·',n,d,'luz',round(luz,1),*f,flush=True); mal.extend(f)
    N=[n for n in g.evaluate('FACTORY') if 'Coche' not in n]
    for d in range(1,19): mira('Cara · Oro',d)
    for k,n in enumerate(N): mira(n,[5,7,10,17,18,12,3,15,1,11,8,13][k%12])
    # con «No», la capa no hace nada: lo dice dentroOn; con «Cuánto» a cero, tampoco
    if g.evaluate("async()=>{const {dentroOn}=await import('../../capa-dentro.js');return dentroOn({dlDen:0})||dentroOn({dlDen:5,dlDenA:0})||!dentroOn({dlDen:5})}"): mal.append('dentroOn')
    b.close()
print('FALLOS',len(mal)); sys.exit(1 if mal else 0)
