from playwright.sync_api import sync_playwright
from comun import *
from PIL import Image
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=A); c=b.new_context(viewport={'width':640,'height':360}); g=c.new_page(); g.set_default_timeout(300000); g.on('pageerror',lambda e:print('ERR',str(e)[:700])); g.on('console',lambda m:print('C',m.text[:300]) if m.type in('error','warning') and '404' not in m.text and 'ReadPixels' not in m.text else None)
    g.goto('http://localhost:8765/materia/?prueba'); g.wait_for_function('window.MT && MT.M.n'); g.evaluate("()=>{MT.parar(true);for(const x of document.getElementById('app').children)if(x.id!=='c')x.style.display='none';document.documentElement.style.setProperty('--lado','0px')}"); ims=[]
    for e in ('iglesia','bosque','anfora'):
        g.evaluate("e=>MT.escena(e)",e); g.wait_for_function("e=>MT.M.e&&MT.E.esc===e&&MT.M.e.nombre.normalize('NFD').replace(/[^a-zA-Z]/g,'').toLowerCase()===e",arg=e)
        for k in range(8):
            r=g.evaluate("()=>{MT.gob.n=250000;MT.gob.res=1;for(let i=0;i<100;i++)MT.fotograma(1/24);const G=document.getElementById('c').getContext('webgl2');return [MT.mu.estado,MT.E.mat,+MT.dp.sue.toFixed(2),G.getError()]}"); print(e,k,r,flush=True); g.screenshot(path='/tmp/paseo/_l.png'); ims.append(Image.open('/tmp/paseo/_l.png').convert('RGB').resize((480,270)))
    b.close()
R=Image.new('RGB',(4*484,6*274))
for i,m in enumerate(ims): R.paste(m,((i%4)*484,(i//4)*274))
R.save('/tmp/paseo/L.png')
