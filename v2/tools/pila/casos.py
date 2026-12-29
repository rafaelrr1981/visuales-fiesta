# Casos difíciles de la Pila: escenas con distinta fuente (cámara, vídeo, bailarines), cabeza, máscara, dos capas y Multi; pasa por todas tres veces y mira memoria y fallos.
# Uso: python3 tools/pila/casos.py   (servidor en el 8780; vídeo de prueba en /tmp/amigos/1.webm: tools/multi/director.py dice cómo se hace)
import sys,os,io,time; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','mapa')); from base import *; from PIL import Image
MAL=0; _m=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','rendimiento','memoria.py')).read(); MEM=_m[_m.index("MEM='''")+7:]; MEM=MEM[:MEM.index("'''")]
def ve(n,ok,x=''):
    global MAL; MAL+=not ok; print('bien' if ok else 'MAL ',n,x,flush=True)
EST="(()=>[T.mainCur().name,T.fuente(),T.layers().filter(L=>L.mcP!=='mapa').map(L=>L.kind+(L.kind==='fx'?':'+L.ctx.cur?.name+'/'+L.ctx.input.type:''))])()"
with sync_playwright() as p:
    b,g=abre2(p,vp=(1100,620),movil=False,preset='Trazos',ini=MEM); E=lambda x,*a:g.evaluate(x,*a); esc=[]; g.route('**/amigos/*',lambda r:r.fulfill(path='/tmp/amigos/'+r.request.url.split('/')[-1],content_type='video/webm'))
    P=lambda n:E("n=>T.selectPreset(T.all().findIndex(p=>p.name.startsWith(n)))",n)
    def anade(n):
        g.wait_for_timeout(2500); k=E("T.pila.L.length"); E("T.pila.anade()"); g.wait_for_function("n=>T.pila.L.length>n",arg=k,timeout=30000); esc.append(E(EST)); print('añadida',n,esc[-1],flush=True)
    E("T.startCamera('user')"); P('Vec · Venas'); anade('cámara de delante')
    E("async()=>{const b=await(await fetch('/amigos/1.webm')).blob();await T.openFile(new File([b],'uno.webm',{type:'video/webm'}))}"); P('Flujo · Neón diagonal'); anade('vídeo')
    E("T.setEsc('gente')"); P('Nube · Color real'); anade('bailarines')
    E("T.setEsc('')"); E("T.startCamera('environment')"); P('Doble · Arcilla'); anade('cabeza')
    E("async()=>{const L=await T.makeFxLayer('layer','main',T.all().findIndex(p=>p.name.startsWith('Create · 8')));L.mode=0;T.mete(L)}"); anade('capa que procesa a la principal')
    E("T.openPanelAt('pila')"); E("()=>{Object.assign(T.pila.M.o,{seg:6,paso:9,compas:false,dir:false});document.getElementById('pion').click()}"); vis=[]; n0=0; t0=time.time(); neg=0; esp=0; mem=[]
    while time.time()-t0<260 and len(vis)<14:
        q=E("(()=>{const M=T.pila.M;return[M.n,T.pila.est,T.pila.L.findIndex(x=>x.id===M.act),+M.t.toFixed(1)]})()")
        if q[0]!=n0 and q[1]=='' and q[2]>=0: n0=q[0]; vis.append(q[2]); st=E(EST); mem.append(E("Math.round(MEM().mb)")); ve(f'escena {q[2]} (reloj {q[3]})',st==esc[q[2]],'' if st==esc[q[2]] else [st,esc[q[2]]])
        im=Image.open(io.BytesIO(g.screenshot())).convert('RGB').crop((0,60,600,560)).resize((24,24)); lu=sum(sum(c) for c in im.get_flattened_data())/24/24/3
        if lu<2: neg+=1; im.resize((240,240)).save(f'/tmp/pila/neg{neg}.png'); print('  negro',q)
        g.wait_for_timeout(120)
    ve('todas en orden',all((y-x)%5==1 for x,y in zip(vis,vis[1:])),vis); ve('sin negros',neg==0,neg); print('capas vivas',E("T.layers().length"),'memoria',mem)
    print('errores',[e[:300] for e in g.er if 'peerjs' not in e.lower() and 'WebSocket' not in e and '404' not in e][:8]); b.close(); print('fallos',MAL)
