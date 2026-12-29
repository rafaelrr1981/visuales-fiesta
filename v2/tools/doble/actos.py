# Miniaturas y capturas de los actos de Doble (escenas 8-13) y de los planos, con la cabeza inventada y sin la app. python3 actos.py   (servidor en la raíz, puerto 8780)
import io,base64,os,sys
from playwright.sync_api import sync_playwright
from PIL import Image
V=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')+'/'; W,H=640,480
A=[('porcelana',{'dlEsc':8,'dlPla':2},3.2,{'dlTiro':1,'dlPla':0},0.7),('velo',{'dlEsc':9,'dlMat':2,'dlPla':1},3.4,None,0),('latex',{'dlEsc':10,'dlPla':1,'dlMul':5},3.0,None,0),('tiempo',{'dlEsc':11,'dlMat':2,'dlPla':1},2.75,None,0),('cubista',{'dlEsc':12},3.0,None,0),('laser',{'dlEsc':13,'dlMat':2,'dlPal':2,'dlPla':1},2.2,None,0),('polvo',{'dlEsc':14,'dlGra':1,'dlPla':1,'cola':50},2.4,None,0),('melena-de-luz',{'dlEsc':14,'dlGra':2,'dlPal':2,'dlPla':3,'cola':25},2.4,None,0),('arena',{'dlEsc':14,'dlGra':6,'dlPal':5,'dlSue':.55,'dlPla':1,'cola':25},2.3,None,0)]
GR=['fiel','polvo','trazos','cotas','onda','espectro','arena','la-musica-elige']
PL=['corta-con-la-musica','tres-cuartos','frontal','perfil','contrapicado','ojo','boca','nuca','cenital','general']
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def abre():
        g=b.new_page(viewport={'width':W,'height':H}); g.goto('http://127.0.0.1:8780/v2/tools/doble/prueba.html?w=%d&h=%d'%(W,H)); g.wait_for_function('window.lista===1',timeout=30000); return g
    def foto(g,P,s,*sal):
        g.evaluate('([P,s])=>va(P,s)',[P,s]); u=g.evaluate("()=>document.getElementById('c').toDataURL('image/png')"); im=Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB').resize((320,240),1)
        for d in sal: im.save(V+d,quality=84,method=6); print(d,os.path.getsize(V+d),flush=True)
    for n,P,s,Q,s2 in A:
        if 'granos' in sys.argv and P['dlEsc']!=14: continue
        g=abre()
        if Q: g.evaluate('([P,s])=>va(P,s)',[P,s]); foto(g,{**P,**Q},s2,'thumbs/doble-'+n+'.webp','opts/dlescs-'+n+'.webp')
        else: foto(g,P,s,'thumbs/doble-'+n+'.webp','opts/dlescs-'+n+'.webp')
        g.close()
    g=abre(); foto(g,{'dlEsc':8,'dlPla':1},2.2)
    for i,n in enumerate(PL if len(sys.argv)<2 else []): foto(g,{'dlEsc':8,'dlPla':i or 4},0.35,'opts/dlplas-'+n+'.webp')
    for i,n in enumerate(GR):
        if 'granos' in sys.argv or len(sys.argv)<2: g.close(); g=abre(); foto(g,{'dlEsc':14,'dlGra':i if i<7 else 1,'dlPal':[0,0,2,0,0,6,5,4][i],'dlPla':1,'cola':25},2.2,*(['opts/dlgras-'+n+'.webp']+(['opts/dlescs-granos.webp'] if i==1 else [])))
    b.close()
