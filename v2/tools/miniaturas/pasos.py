# Capturas de las transiciones de Multi y de la Pila (opts/pasos-*.webp): dos miniaturas de la app a mitad de cada paso.
# Uso: python3 v2/tools/miniaturas/pasos.py   (servidor en la raíz del repositorio, puerto 8780)
import io,base64,os
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
V=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); A,B='doble-porcelana','anemonas-arrecife'
N=[(1,'datamosh',.42),(2,'derretido',.42),(3,'latigazo',.5),(4,'por-la-luz',.45),(5,'rodajas',.45),(6,'atravesar',.4),(7,'quemado',.45),(8,'granos',.42)]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(); g.goto(f'http://127.0.0.1:8780/v2/tools/pasos.html?a=/v2/thumbs/{A}.webp&b=/v2/thumbs/{B}.webp&w=640&h=480'); g.wait_for_function('window.lista===1',timeout=30000); P=[]
    for t,n,k in N:
        g.evaluate('([t,k])=>ve(t,k)',[t,k]); u=g.evaluate("()=>document.getElementById('c').toDataURL('image/png')"); im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB').resize((320,240),Image.LANCZOS); im.save(f'{V}/opts/pasos-{n}.webp',quality=82); P.append(im)
    a,c=[Image.open(f'{V}/thumbs/{x}.webp').convert('RGB').resize((320,240)) for x in(A,B)]; m=a.copy(); m.paste(c.crop((160,0,320,240)),(160,0)); m.save(f'{V}/opts/pasos-sin-transicion.webp',quality=82)
    q=Image.new('RGB',(320,240)); [q.paste(P[j].resize((160,120)),((i%2)*160,i//2*120)) for i,j in enumerate((0,7,6,4))]; q.save(f'{V}/opts/pasos-mezcla.webp',quality=82); b.close()
