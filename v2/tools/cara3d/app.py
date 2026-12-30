# Cara 3D dentro de la app: panel, personajes, cámara y los demás motores que usan la misma cabeza. python3 app.py <cámara.mjpeg o -> <carpeta de salida> [ancho]x[alto]   (servidor en la raíz, puerto 8780)
import sys,re,io,json,os
from playwright.sync_api import sync_playwright
cam,out=sys.argv[1:3]; W,H=[int(x) for x in (sys.argv[3] if len(sys.argv)>3 else '412x892').split('x')]; os.makedirs(out,exist_ok=True); mal=0
def dice(ok,t,x=''):
    global mal; mal+=0 if ok else 1; print('  ' if ok else 'MAL',t,x,flush=True)
A=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream']
if cam!='-': A+=['--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+cam]
with sync_playwright() as p:
    b=p.chromium.launch(args=A); c=b.new_context(viewport={'width':W,'height':H},is_mobile=W<H,has_touch=True,service_workers='block'); g=c.new_page(); er=[]
    g.on('pageerror',lambda e: er.append('PE '+str(e)[:300])); g.on('console',lambda m: er.append(m.text[:240]) if m.type in('error','warning') and not re.search('GL Driver|XNNPACK|Feedback|OpenGL error|Failed to load|ERR_|READ-usage',m.text) else None)
    src=open(os.path.join(os.path.dirname(__file__),'../../app.js')).read()+"\n;window.T={all,selectPreset,get cur(){return cur},get R(){return R},CAB,cam:startCamera,hideStart,abre:s=>openPanelAt(s),src:setHeadSrc,get hs(){return headSrc},kv,cap:captureState,pon:headDeProy,media,get lib(){return headLib},all,guarda:()=>$('psave').onclick(),get us(){return userPresets}};"
    g.route('**/v2/app.js*',lambda x: x.fulfill(body=src,content_type='text/javascript')); g.add_init_script("try{localStorage.setItem('vf2.quality','0.7')}catch{};self.__prueba=1;window.__lv=t=>[Math.exp(-(t*2%1)*4),.5+.5*Math.sin(t*2.2)*Math.sin(t*.7),Math.exp(-((t*2+.5)%1)*5),Math.exp(-(t*2%1)*6)]")
    g.goto('http://127.0.0.1:8780/v2/index.html'); g.wait_for_function('window.T&&T.R',timeout=60000); g.wait_for_timeout(1500)
    pon=lambda n: g.evaluate("n=>T.selectPreset(T.all().findIndex(p=>p.name===n))",n); foto=lambda n: g.screenshot(path=out+'/'+n+'.png'); est=lambda: g.evaluate("()=>({listo:T.CAB.listo,puesta:T.CAB.puesta,caras:T.CAB.caras,visto:T.CAB.visto,be:!!T.CAB.be,h:T.CAB.h&&T.CAB.h.state,t:document.getElementById('hdstatus').textContent})")
    luz=lambda: g.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>{const c=document.getElementById('gl'),k=document.createElement('canvas');k.width=64;k.height=64;const x=k.getContext('2d');x.drawImage(c,0,0,64,64);const d=x.getImageData(0,0,64,64).data;let s=0,m=0;for(let i=0;i<d.length;i+=4){const l=d[i]+d[i+1]+d[i+2];s+=l;m=Math.max(m,l)}r([Math.round(s/4096),m])}))")
    # restos de antes: una galería y una foto plana guardadas tienen que desaparecer
    g.evaluate("T.kv.set('hdLib',[{id:'x',nombre:'Vieja'}]).then(()=>T.kv.set('fx_still',new Blob(['a'])))"); g.wait_for_timeout(300); g.reload(); g.wait_for_function('window.T&&T.R',timeout=60000); g.wait_for_timeout(2500)
    dice(g.evaluate("async()=>!(await T.kv.get('hdLib'))&&!(await T.kv.get('fx_still'))"),'las cabezas y la foto de antes se borran del teléfono')
    g.evaluate("T.hideStart()")
    if cam!='-': print(g.evaluate("T.cam('user').then(()=>1,e=>String(e))"))
    else: g.wait_for_timeout(500)
    pon('Cara · Avatar'); g.wait_for_function('T.CAB.listo',timeout=60000); g.wait_for_timeout(14000 if cam!='-' else 1500); e=est(); print(json.dumps(e,ensure_ascii=False)); dice(e['listo'],'la cabeza sale'); dice(cam=='-' or e['visto']>5,'ve tu cara',e['visto']); foto('1-avatar')
    g.evaluate("T.abre('pre')"); g.wait_for_timeout(1500); foto('2-panel'); print(est()['t']); dice(g.evaluate("[...document.querySelectorAll('#hdcaras button')].length")==11,'once caras en el selector')
    if cam!='-':   # la galería: guardar dos caras, que sigan al volver a abrir la app, ponerse una, proyecto, preset propio y borrar
        g.evaluate("document.getElementById('cabfija').click()"); g.wait_for_timeout(2500); g.evaluate("document.getElementById('cabfija').click()"); g.wait_for_timeout(2500); L=g.evaluate("T.lib.map(f=>[f.nombre,(f.mini||'').length])"); dice(len(L)==2 and L[0][1]>1500,'guarda dos caras, una detrás de otra',L); g.wait_for_timeout(800); foto('2b-galeria')
        g.evaluate("document.querySelector('#cabgal .cabt:last-child').click()"); g.wait_for_timeout(4000); dice(g.evaluate("T.CAB.fija===T.lib[1].id&&!!T.CAB.be&&T.CAB.piel.n>0"),'se pone la guardada',est()['t']); foto('2c-guardada')
        pr=g.evaluate("async()=>{const c=await T.cap();window.__st=c.st;return [c.st.head.cara,c.st.head.ficha&&c.st.head.ficha.nombre,(await T.media.get(c.st.head.datos)).size]}"); dice(pr[2]>50000,'el proyecto lleva la cara dentro',pr)
        g.evaluate("T.guarda()"); g.wait_for_timeout(600); dice(g.evaluate("T.us[T.us.length-1].cab&&T.us[T.us.length-1].cab.f===T.CAB.fija"),'el preset propio recuerda la cabeza')
        g.evaluate("T.selectPreset(0)"); g.reload(); g.wait_for_function('window.T&&T.R',timeout=60000); g.wait_for_timeout(2500); g.evaluate("T.hideStart()"); g.evaluate("T.cam('user')"); dice(g.evaluate("T.lib.length")==2,'al volver a abrir la app siguen las dos')
        g.evaluate("document.querySelector('#hdcaras button').click()"); g.evaluate("T.selectPreset(T.all().length-1)"); g.wait_for_timeout(9000); dice(g.evaluate("T.CAB.fija&&T.CAB.fija===T.lib[1].id&&T.CAB.listo&&!!T.CAB.be"),'el preset propio vuelve con su cara'); foto('2d-preset')
        g.evaluate("async()=>{const i=T.lib[1].id;[...document.querySelectorAll('#cabgal .cabt')][1].querySelector('u').click();await new Promise(r=>setTimeout(r,600));[...document.querySelectorAll('dialog button,.ask button,#ask button,button')].find(b=>b.textContent.trim()==='Borrar'&&b.offsetParent)?.click();await new Promise(r=>setTimeout(r,900));}"); dice(g.evaluate("T.lib.length")==1 and not g.evaluate("T.CAB.fija"),'se borra con su ✕, y solo esa')
        g.evaluate("async()=>{await T.pon(__st?.head||{},k=>T.media.get(k))}") if g.evaluate("!!window.__st") else None
        pon('Cara · Avatar'); g.evaluate("T.abre('pre')"); g.wait_for_timeout(3000)
    g.evaluate("document.querySelector('#hdcaras').closest('.dd').querySelector('.ddb').click()"); g.wait_for_timeout(1200); foto('3-elige'); dice(g.evaluate("[...document.querySelectorAll('#pdrop img')].filter(i=>i.naturalWidth).length")>5,'con sus capturas'); g.evaluate("[...document.querySelectorAll('#pdrop .pdc')].find(b=>b.textContent.includes('Oni')).click()"); g.wait_for_timeout(3500); dice(est()['puesta']==7,'cambia a Oni neón'); foto('4-oni')
    g.evaluate("document.getElementById('sheet').classList.add('closed')")
    for n in ['Cara · Cebra VHS','Cara · Red de colores','Cara · Corte de luz']: pon(n); g.wait_for_timeout(2500); foto('5-'+re.sub('[^a-z]+','-',n.lower())); dice(luz()[1]>120,n+' con Oni',luz())
    st=g.evaluate("T.cap().then(s=>s.st.head)"); dice(st and st['cara']==7,'el proyecto guarda quién es',st); g.evaluate("T.pon({cara:2,src:false},async()=>null)"); dice(g.evaluate("T.CAB.cara")==2,'y lo devuelve'); g.evaluate("T.pon({ficha:{nombre:'vieja'},src:false},async()=>null)"); dice(g.evaluate("T.CAB.cara")==0,'un proyecto antiguo se abre con tu cara')
    E=g.evaluate("T.all().filter(p=>p.view==='escu'&&!Math.round(p.euFig||0)).map(p=>p.name)"); print('esculturas con cabeza',E)
    for i,n in enumerate(E[:3]): pon(n); g.wait_for_timeout(7000 if i==0 else 4000); foto('6-escu%d'%i); dice(luz()[1]>120,n,luz())
    g.evaluate("T.pon({cara:7,src:false},async()=>null)"); g.wait_for_timeout(3500); foto('6-escu-oni')
    V=g.evaluate("T.all().filter(p=>p.view==='v3d').map(p=>p.name)"); pon(V[0]); g.evaluate("T.cur.v3Src='cabeza'"); g.wait_for_timeout(9000); foto('7-vector'); dice(luz()[1]>100,V[0]+' con la cabeza',luz()); g.evaluate("T.pon({cara:0,src:false},async()=>null)")
    k0=g.evaluate("T.R.v3d&&T.R.v3d.srcKey"); pon(V[0]); g.evaluate("T.cur.v3Src='cabeza'"); g.wait_for_timeout(26000 if cam!='-' else 16000); dice(g.evaluate("!T.CAB.h&&!T.CAB.B"),'Vector 3D suelta la cabeza y el detector cuando ya tiene la figura'); dice(luz()[1]>100 and g.evaluate("T.R.v3d.srcKey")!=k0,'y sigue en pantalla, con la cara nueva',luz()); foto('7b-vector'); g.evaluate("T.pon({cara:7,src:false},async()=>null)"); g.wait_for_timeout(9000); dice(g.evaluate("T.R.v3d.srcKey")!=k0,'al elegir otra, la vuelve a pedir'); foto('7c-vector'); g.evaluate("T.pon({cara:0,src:false},async()=>null)")
    g.evaluate("T.src(true)"); O=[n for n in g.evaluate("T.all().map(p=>p.name)") if re.search('ASCII|Malla|Relieve|Estratos',n)][:3]; print(O)
    for i,n in enumerate(O): pon(n); g.wait_for_timeout(5000); foto('8-fuente%d'%i); dice(luz()[1]>60,'la cabeza hace de cámara: '+n,luz())
    g.evaluate("T.src(false)"); i=g.evaluate("T.all().findIndex(p=>p.view==='synth')"); g.evaluate("i=>T.selectPreset(i)",i); g.wait_for_timeout(16000); dice(g.evaluate("!T.CAB.B&&!T.CAB.piel"),'al dejarla suelta su memoria'); pon('Cara · Avatar'); g.wait_for_timeout(6000); dice(est()['listo'],'y vuelve',json.dumps(est(),ensure_ascii=False)); foto('9-vuelve')
    dice(not er,'sin errores',er[:6]); print('FALLOS',mal); b.close()
