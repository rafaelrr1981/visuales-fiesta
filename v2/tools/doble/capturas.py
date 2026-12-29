# Miniaturas (thumbs/doble-*.webp) y capturas de los materiales (opts/dlmats-*.webp) con cabezas inventadas, nunca con personas. python3 capturas.py [regex] [semillas JSON]   (servidor en la raíz, puerto 8780)
import sys,re,io,json,os,unicodedata
from playwright.sync_api import sync_playwright
from PIL import Image
V=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')+'/'; que=re.compile(sys.argv[1] if len(sys.argv)>1 else '.')
def slug(n): n=''.join(c for c in unicodedata.normalize('NFD',n) if not unicodedata.combining(c)).lower(); return re.sub(r'^-|-$','',re.sub(r'[^a-z0-9]+','-',n))
# lo que se cambia de cada preset para la foto (P) y cuántos segundos se deja correr
FOTO=json.loads(sys.argv[2]) if len(sys.argv)>2 else {k:{'P':{'dlTam':1.28}} for k in ('doble-arcilla','doble-anillos','doble-cera','doble-cromo','doble-obsidiana','doble-rodajas','doble-espiral','doble-mil-caras','doble-totem')}
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_context(viewport={'width':640,'height':480},service_workers='block').new_page(); er=[]
    g.on('pageerror',lambda e: er.append(str(e)[:200]))
    g.route('**/v2/ritmo.js*',lambda x: x.fulfill(body=open(V+'ritmo.js').read().replace('paso(t, dt, meta) {','paso(t, dt, meta) { return false;',1),content_type='text/javascript'))   # sin bajar la resolución, tarde lo que tarde este ordenador
    src=open(V+'app.js').read()+"\n;window.T={all,selectPreset,get cur(){return cur},get R(){return R},hs:hideStart};"
    g.route('**/v2/app.js*',lambda x: x.fulfill(body=src,content_type='text/javascript')); g.add_init_script("try{localStorage.setItem('vf2.quality','1')}catch{};self.__prueba=1")
    g.goto('http://127.0.0.1:8780/v2/index.html'); g.wait_for_function('window.T&&T.R',timeout=60000); g.wait_for_timeout(1200)
    g.evaluate("""async()=>{T.hs();const s=document.createElement('style');s.textContent='.ui,.dz,#toast,#ghud,.camhud,.hud,#lundo,#projbadge{visibility:hidden!important;opacity:0!important}#gl{width:100vw!important}';document.head.append(s);
      const m=await import('./audio.js');let t=0;m.AudioEngine.prototype.update=function(dt){t+=dt;const b=t*124/60,f=b%1,h=(b*2)%1;this.levels=[.95*Math.exp(-f*3.2)+.08,.38+.3*Math.sin(t*1.7),.2+.6*Math.exp(-h*5),f<.1?1:0]}}""")
    N=g.evaluate("T.all().map(p=>p.name)"); ES=g.evaluate("[...document.querySelectorAll('#dlescs button')].map(x=>x.textContent.trim())"); ESP=['Arcilla','Se divide','De lado a lado','Espejo infinito','Túnel','Corro','Muro','Muro']; tr=[(n,None) for n in N if n.startswith('Doble · ')]+[('Doble · Arcilla',i) for i in range(5)]+[('Doble · '+ESP[i],'e%d'%i) for i in range(len(ES))]; MA=g.evaluate("[...document.querySelectorAll('#dlmats button')].map(x=>x.textContent.trim())")
    for n,m in tr:
        es=isinstance(m,str); k='dlescs-'+slug(ES[int(m[1])]) if es else slug(n) if m is None else 'dlmats-'+slug(MA[m])
        if not que.search(k): continue
        f=FOTO.get(k,{}); g.evaluate("n=>T.selectPreset(T.all().findIndex(p=>p.name===n))",n)
        if es and m=='e7': g.evaluate("()=>Object.assign(T.cur,{dlEsc:4,dlMat:3,dlPal:6,dlVar:1,dlMul:30})")
        elif m is not None and not es: g.evaluate("([m,P])=>Object.assign(T.cur,{dlMat:m,dlTam:1.25},P)",[m,{}])
        g.evaluate("P=>Object.assign(T.cur,P)",f.get('P',{})); g.evaluate("()=>{const f=()=>{const m=T.R.doble&&T.R.doble.mu;if(m)m.fijo=0;else setTimeout(f,60)};f()}"); g.wait_for_timeout(int(1000*f.get('s',8 if es or 'dlEsc' in str(f) or k[6:] in ('se-divide','de-lado-a-lado','espejo-infinito','tunel','corro','muro') else 7)))
        im=Image.open(io.BytesIO(g.screenshot())).convert('RGB').resize((320,240),1); d=V+('thumbs/' if m is None else 'opts/')+k+'.webp'; im.save(d,quality=82,method=6); print(k,os.path.getsize(d),flush=True)
    print('errores',er[:4]); b.close()
