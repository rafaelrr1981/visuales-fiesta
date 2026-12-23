"""Mira una o varias escenas .mat dentro de la app: ver_mat.py salida.png a.mat b.mat … (de pie; una columna por escena)"""
from comun import *
import base64
from PIL import Image
from playwright.sync_api import sync_playwright
sal,L=sys.argv[1],[os.path.abspath(f) for f in sys.argv[2:]]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=A); g=b.new_context(viewport={'width':412,'height':915}).new_page(); g.set_default_timeout(300000); g.on('pageerror',lambda e:print('ERR',str(e)[:500])); g.goto(WEB+'materia/?prueba'); g.wait_for_function('window.MT && MT.M.n'); g.evaluate(BAJO); g.click('#p-sin'); g.wait_for_timeout(800); R=Image.new('RGB',(420*len(L),915))
    for i,f in enumerate(L):
        g.evaluate("""async([i,d])=>{const {Baul}=await import('./captura.js');const u=Uint8Array.from(atob(d),c=>c.charCodeAt(0));await Baul.pon({id:'v'+i,t:i,tipo:'paseo',n:'Paseo '+(i+1),mini:'',mm:{}},{mat:u.buffer})}""",[i,base64.b64encode(open(f,'rb').read()).decode()])
    for i in range(len(L)):
        g.goto(WEB+f'materia/?prueba&e=v{i}'); g.wait_for_function('window.MT && MT.M.n'); g.evaluate(BAJO); g.click('#p-sin'); g.wait_for_timeout(1500); g.evaluate("MT.materia('fiel')"); quieto(g,14); g.screenshot(path='/tmp/paseo/vm.png'); g.evaluate(BAJO); R.paste(Image.open('/tmp/paseo/vm.png').convert('RGB'),(420*i,0))
    R.save(sal); b.close()
