# La Pila: añade cuatro escenas distintas desde el disquete, la pone en marcha y comprueba que cambia sola, sin negros ni parones, y que cada escena vuelve entera.
# Uso: python3 tools/pila/prueba.py [paso]   (servidor en la raíz del repositorio, puerto 8780). Capturas en /tmp/pila
import sys,os,io,time; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','mapa')); from base import *; from PIL import Image
PASO=int(sys.argv[1]) if len(sys.argv)>1 else 9; SAL='/tmp/pila'; os.makedirs(SAL,exist_ok=True); MAL=0
def ve(n,ok,x=''):
    global MAL; MAL+=not ok; print('bien' if ok else 'MAL ',n,x,flush=True)
EST="(()=>[T.mainCur().name,T.layers().filter(L=>L.mcP!=='mapa').map(L=>L.kind+(L.kind==='fx'?':'+L.ctx.cur?.name:'')+(L.visible?'':'·'))])()"
with sync_playwright() as p:
    for vp,m in(((412,860),True),((1100,620),False)):
        print('---',vp); b,g=abre2(p,vp=vp,movil=m,preset='Trazos'); E=lambda x,*a:g.evaluate(x,*a); esc=[]
        def anade():
            E("T.openPanelAt('pre')"); E("document.getElementById('save2').click()"); g.wait_for_timeout(200); E("document.getElementById('smpila').click()"); n=E("T.pila.L.length"); g.wait_for_function("n=>T.pila.L.length>n",arg=n,timeout=20000); esc.append(E(EST)); g.wait_for_timeout(200)
        E("document.getElementById('save2').click()"); g.wait_for_timeout(200); g.screenshot(path=f'{SAL}/{vp[0]}-menu.png'); ve('el disquete da dos opciones',E("[...document.querySelectorAll('#savemenu button')].map(b=>b.textContent).join()")=='Guardar proyecto,Añadir a pila'); E("document.getElementById('savemenu').hidden=true")
        anade()
        for n in('Recinto · Claustro','Anémonas'): E("n=>T.selectPreset(T.all().findIndex(p=>p.name.startsWith(n)))",n); g.wait_for_timeout(2500); anade()
        E("async()=>{const L=await T.makeFxLayer('nada',null,T.all().findIndex(p=>p.name.startsWith('Cordillera')));L.mode=7;T.mete(L)}"); g.wait_for_timeout(2500); anade()
        ve('cuatro escenas',E("T.pila.L.length")==4,E("T.pila.L.map(x=>[x.name,!!x.thumb,x.e])")); E("T.showSec('pila')"); g.wait_for_timeout(600); g.screenshot(path=f'{SAL}/{vp[0]}-0.png')
        E("p=>{Object.assign(T.pila.M.o,{seg:7,paso:p,compas:false,dir:false});document.getElementById('pion').click()}",PASO); t0=time.time(); vis=[]; F=[]; neg=0; n0=0
        while time.time()-t0<170 and len(vis)<9:
            q=E("(()=>{const M=T.pila.M;return[M.n,T.pila.est,+M.k.toFixed(2),M.tr,T.pila.L.findIndex(x=>x.id===M.act),+M.t.toFixed(1)]})()")
            if q[0]!=n0 and q[1]=='' and q[4]>=0: n0=q[0]; vis.append(q[4]); st=E(EST); ve(f'escena {q[4]} entera (reloj {q[5]})',st==esc[q[4]],'' if st==esc[q[4]] else [st,esc[q[4]]])
            im=Image.open(io.BytesIO(g.screenshot())).convert('RGB'); z=im.crop((0,90,int(vp[0]*.3),vp[1]-60)).resize((24,24)); lu=sum(sum(c) for c in z.get_flattened_data())/24/24/3
            if lu<3: neg+=1
            if q[1] and len(F)<24: F.append((q,lu,im.resize((vp[0]*300//vp[1],300))))
        ve('pasa por todas en orden',len(vis)>4 and all((y-x)%4==1 for x,y in zip(vis,vis[1:])),vis); ve('sin fotogramas negros',neg<=1,neg); print([(f[0][1:4],round(f[1])) for f in F])
        if F: w=F[0][2].width; M=Image.new('RGB',(w*8,300*((len(F)+7)//8))); [M.paste(f[2],((i%8)*w,i//8*300)) for i,f in enumerate(F)]; M.save(f'{SAL}/{vp[0]}-pasos.jpg',quality=85)
        g.screenshot(path=f'{SAL}/{vp[0]}-1.png'); E("document.getElementById('pion').click()"); g.wait_for_timeout(1500); ve('se para',E("!T.pila.M.o.on")); i=E("T.pila.L[0].id"); E("i=>T.pila.entra(i)",i); g.wait_for_timeout(9000); ve('tocar una con la pila parada la pone',E(EST)==esc[0],E(EST)); E("i=>T.pila.L.length",0)
        print('proyectos sin la pila:',E("T.projects.list().then(l=>l.filter(p=>p.pila==null).length)"),'errores',[e[:250] for e in g.er if 'peerjs' not in e.lower() and 'WebSocket' not in e and '404' not in e][:6]); b.close()
    print('fallos',MAL)
