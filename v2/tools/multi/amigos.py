# Multi con conexión de verdad: tres móviles abren cam.html por el enlace del QR y el mando a distancia maneja Multi.
# Antes: npm i peer && node -e "require('peer').PeerServer({port:9000,path:'/',host:'127.0.0.1'})"   (y el servidor de la app en el 8780). Uso: python3 tools/multi/amigos.py
import sys,os,glob; from playwright.sync_api import sync_playwright
CH=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0]; AQUI=os.path.dirname(os.path.abspath(__file__)); MAL=0
def ve(n,ok,x=''):
    global MAL; MAL+=not ok; print('bien' if ok else 'MAL ',n,x)
SRC=open(AQUI+'/../../app.js').read()+"\n;window.T={all,selectPreset,mando,multi,pila,RC,layers:()=>layers,showSec,openPanelAt,captureState,openProject,projects,hideStart:typeof hideStart!=='undefined'?hideStart:null};"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CH,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-features=WebRtcHideLocalIpsWithMdns','--allow-loopback-in-peer-connection','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required'])
    def r(x):
        u=x.request.url
        if u.split('?')[0].endswith('/v2/app.js'): x.fulfill(body=SRC,content_type='text/javascript')
        elif '127.0.0.1' in u or u.startswith(('blob','data')): x.continue_()
        else: x.abort()
    er=[]
    def pagina(n,vp=(412,860)): c=b.new_context(viewport={'width':vp[0],'height':vp[1]},service_workers='block',permissions=['camera','microphone']); c.route('**/*',r); g=c.new_page(); g.on('pageerror',lambda e:er.append(n+' '+str(e))); return g
    a=pagina('app'); a.goto('http://127.0.0.1:8780/v2/index.html?sig=127.0.0.1:9000/'); a.wait_for_function('window.T',timeout=60000); a.wait_for_timeout(1500); a.evaluate("T.hideStart&&T.hideStart();T.openPanelAt('multi')"); a.evaluate("document.querySelector('#p-multi .btns button:nth-child(2)').click()"); a.wait_for_function("T.RC.state==='ready'",timeout=20000); u=a.evaluate("T.RC.url"); print(u); ve('se abre el QR',a.evaluate("!document.getElementById('rcover').hidden")); a.evaluate("document.getElementById('rcover').click()")
    F=[]
    for i,n in enumerate(('Ana','Beto','Carla')):
        g=pagina(n,(360,640)); g.goto(u if 'sig=' in u else u.replace('cam.html','cam.html?sig=127.0.0.1:9000/')); g.wait_for_timeout(700); g.evaluate("n=>{const i=document.querySelector('input');if(i){i.value=n;i.dispatchEvent(new Event('input',{bubbles:true}))}document.getElementById('go').click()}",n); F.append(g); a.wait_for_function("n=>T.RC.cams.filter(c=>T.RC.ok(c)).length>n",arg=i,timeout=30000)
    a.wait_for_function("T.layers().filter(L=>L.ctx?.input?.type==='remote').length===3",timeout=30000); ve('tres amigos, tres capas',True,a.evaluate("T.layers().map(L=>[L.id,L.ctx?.input?.sel,L.visible])")); a.wait_for_timeout(1500); a.screenshot(path='/tmp/multi/am-app.png')
    a.evaluate("document.getElementById('muon').click()"); a.evaluate("Object.assign(T.multi.M.o,{seg:4,paso:1,compas:false})"); a.wait_for_timeout(6000); L=a.evaluate("[...T.RC.live]"); ve('en directo solo uno',len(L)==1); R=[g.evaluate("document.body.className+' '+document.body.innerText.replace(/\\s+/g,' ').slice(0,90)") for g in F]; print(R); F[0].screenshot(path='/tmp/multi/am-cam.png')
    a.evaluate("T.mando.abre()"); a.wait_for_timeout(2500); m=pagina('mando'); m.goto(a.evaluate("T.mando.url()"))
    for _ in range(25):
        m.wait_for_timeout(700); m.evaluate("[...document.querySelectorAll('button')].filter(b=>b.textContent.trim()==='Cámaras').at(-1)?.click()")
        if m.evaluate("document.getElementById('v-cam').textContent.includes('Parar Multi')"): break
    ve('Multi en el mando',m.evaluate("document.getElementById('v-cam').textContent.includes('Parar Multi')")); m.screenshot(path='/tmp/multi/am-mando.png'); bt=lambda t:m.evaluate("t=>{const b=[...document.querySelectorAll('#v-cam button')].find(b=>b.textContent.trim().startsWith(t));b?.click();return !!b}",t)
    act=lambda:a.evaluate("T.multi.M.de(T.multi.M.act)?.nombre"); q=a.evaluate("T.multi.M.V.find(c=>c.id!==T.multi.M.act).nombre"); bt(q); a.wait_for_timeout(3500); ve('el mando manda entrar a '+q,a.evaluate("q=>T.multi.M.por==='Desde el mando'||T.multi.M.de(T.multi.M.act)?.nombre===q",q),act()); bt('Director'); a.wait_for_timeout(800); ve('director desde el mando',a.evaluate("T.multi.M.o.dir")); bt('Random'); a.wait_for_timeout(800); ve('random desde el mando',a.evaluate("!T.multi.M.o.dir&&T.multi.M.o.azar"),a.evaluate("T.multi.M.o.pat"))
    a.evaluate("T.multi.M.o.seg=2"); F[1].close(); a.wait_for_timeout(9000); s=set()
    for _ in range(20): s.add(act()); a.wait_for_timeout(600)
    ve('uno se va: siguen los otros dos',a.evaluate("T.multi.M.V.filter(c=>c.vivo).length")==2 and len(s)==2,s)
    # la Pila desde el mando
    a.evaluate("T.pila.anade().then(()=>{T.selectPreset(T.all().findIndex(p=>p.name.startsWith('Recinto')));return T.pila.anade()})"); a.wait_for_function('T.pila.L.length===2',timeout=20000); m.evaluate("[...document.querySelectorAll('button')].filter(b=>b.textContent.trim()==='Mandos').at(-1)?.click()"); m.wait_for_timeout(1500); bm=lambda t:m.evaluate("t=>{const b=[...document.querySelectorAll('#v-man button')].find(b=>b.textContent.trim().startsWith(t));b?.click();return !!b}",t); m.screenshot(path='/tmp/multi/am-mando2.png'); ve('la Pila en el mando',bm('Poner la pila')); a.wait_for_timeout(2500); ve('se pone desde el mando',a.evaluate('T.pila.M.o.on')); bm('Parar la pila'); a.wait_for_timeout(1200); ve('se para desde el mando',a.evaluate('!T.pila.M.o.on'))
    # proyecto: guardar y abrir
    st=a.evaluate("T.captureState().then(q=>q.st)"); ve('el proyecto guarda Multi',bool(st.get('multi')) and sum(1 for l in st['layers'] if l.get('input',{}).get('sel'))==3,st.get('multi'))
    print('errores',er[:5]); b.close(); print('fallos',MAL)
