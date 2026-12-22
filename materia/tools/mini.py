import sys
from playwright.sync_api import sync_playwright
from PIL import Image
import io,base64
O='/home/claude/visuales-fiesta/materia/mini/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_page(viewport={'width':880,'height':660}); g.set_default_timeout(250000); g.on('pageerror',lambda e:print('ERR',str(e)[:700])); g.on('console',lambda m:print('C',m.text[:300]) if m.type=='error' and '404' not in m.text else None)
    g.goto('http://localhost:8765/materia/?prueba'); g.wait_for_function('window.MT && MT.M.n',timeout=60000); g.click('#p-sin'); g.wait_for_timeout(1200); g.evaluate("()=>{MT.parar(true);MT.cam.cx=0;MT.cam.cy=0;const a=document.getElementById('app');for(const x of a.children)if(x.id!=='c')x.style.display='none';document.documentElement.style.setProperty('--lado','0px')}")
    REC='''async([e,m,seg,sue,W])=>{const T=MT;if(T.M.e!==undefined&&T.E.esc!==e||!T.M.n)await T.escena(e);T.M.ini=1;T.E.dope=false;T.E.cam=0;T.E.sue=sue;T.materia(m);const P=(await import('./motor.js')).MATERIAS.find(x=>x.id===m).p;for(const k in P)T.mat[k]=Array.isArray(P[k])?[...P[k]]:P[k];for(let i=0;i<seg*24;i++)T.fotograma(1/24);const c=document.getElementById('c');T.fotograma(1/24);return c.toDataURL('image/png')}'''
    def foto(e,m,s,sue): d=g.evaluate(REC,[e,m,s,sue,0]); return Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB')
    CFG={'fiel':(.8,.2),'polvo':(2.6,.62),'trazos':(2,.5),'cotas':(1.2,.12),'onda':(2.15,.15),'espectro':(2.1,.1),'arena':(1.6,.62)}
    for e in ('iglesia','bosque','anfora'):
        for m,(s,sue) in CFG.items():
            if len(sys.argv)>1 and f'{e}-{m}' not in sys.argv[1:] : continue
            im=foto(e,m,s,sue); im.resize((320,240),Image.LANCZOS).save(O+f'{e}-{m}.webp',quality=80,method=6)
    if len(sys.argv)<2:
        g.set_viewport_size({'width':1200,'height':720}); g.evaluate("document.documentElement.style.setProperty('--lado','0px')")
        for e,m,s,sue in (('iglesia','polvo',2.6,.5),('bosque','polvo',2.2,.45),('anfora','trazos',2,.45)): foto(e,m,s,sue).resize((960,576),Image.LANCZOS).save(O+e+'.webp',quality=80,method=6)
    b.close()
