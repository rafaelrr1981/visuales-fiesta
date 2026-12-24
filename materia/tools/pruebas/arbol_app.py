"""Un .mat visto en la app como en el móvil: arbol_app.py salida.png granos(miles),… a.mat b.mat …   (una fila por escena, una columna por número de granos)"""
from comun import *
import base64
from PIL import Image
from playwright.sync_api import sync_playwright
sal, NN, L = sys.argv[1], [int(x) for x in sys.argv[2].split(',')], [os.path.abspath(f) for f in sys.argv[3:]]; MAT = os.environ.get('MATE', 'fiel')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=A); g = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2).new_page(); g.set_default_timeout(300000); g.on('pageerror', lambda e: print('ERR', str(e)[:500])); g.goto(WEB + 'materia/?prueba'); g.wait_for_function('window.MT && MT.M.n'); g.evaluate(BAJO)
    R = Image.new('RGB', (424 * len(NN), 915 * len(L)))
    for j, f in enumerate(L): g.evaluate("""async([i,d])=>{const {Baul}=await import('./captura.js');const u=Uint8Array.from(atob(d),c=>c.charCodeAt(0));await Baul.pon({id:'v'+i,t:i,tipo:'paseo',n:'Paseo '+(i+1),mini:'',mm:{}},{mat:u.buffer})}""", [j, base64.b64encode(open(f, 'rb').read()).decode()])
    for j in range(len(L)):
        for i, n in enumerate(NN):
            g.evaluate("n=>{const k='leafar-materia',o=JSON.parse(localStorage.getItem(k)||'{}');o.n=n;o.niv=0;o.dope=false;localStorage.setItem(k,JSON.stringify(o))}", n); g.goto(WEB + f'materia/?prueba&e=v{j}'); g.wait_for_function('window.MT && MT.M.n'); g.evaluate('()=>MT.parar(true)'); g.click('#p-sin'); g.wait_for_timeout(300); g.evaluate(f"MT.materia('{MAT}')")
            print(g.evaluate("(n)=>{MT.gob.res=1;MT.gob.n=n;for(let i=0;i<16;i++)MT.fotograma(1/30);return [MT.M.n,MT.gob.n,MT.gl?.drawingBufferWidth]}", n * 1000)); g.screenshot(path='/tmp/paseo/aa.png'); R.paste(Image.open('/tmp/paseo/aa.png').convert('RGB').resize((412, 915)), (424 * i, 915 * j))
    R.save(sal); b.close()
