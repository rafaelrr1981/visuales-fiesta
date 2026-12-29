# El contorno en la app de verdad. python3 mira.py <salida.jpg> '[["Cara · Oro", {"cnT":3}, 4], ...]' [ancho] [alto]   (nombre del preset, cambios, segundos)   ·   python3 mira.py opts → capturas de la ventana del desplegable
import sys,re,io,json,os,unicodedata
from playwright.sync_api import sync_playwright
from PIL import Image
V=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')+'/'
def slug(n): n=''.join(c for c in unicodedata.normalize('NFD',n) if not unicodedata.combining(c)).lower(); return re.sub(r'^-|-$','',re.sub(r'[^a-z0-9]+','-',n))
op=sys.argv[1]=='opts'; W=int(sys.argv[3]) if len(sys.argv)>3 else 640; H=int(sys.argv[4]) if len(sys.argv)>4 else 480
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_context(viewport={'width':W,'height':H},service_workers='block').new_page(); er=[]
    g.on('pageerror',lambda e: er.append(str(e)[:300])); g.on('console',lambda m: er.append(m.text[:300]) if m.type in('error','warning') and 'GL Driver' not in m.text and 'ERR_' not in m.text else None)
    g.route('**/v2/ritmo.js*',lambda x: x.fulfill(body=open(V+'ritmo.js').read().replace('paso(t, dt, meta) {','paso(t, dt, meta) { return false;',1),content_type='text/javascript'))
    src=open(V+'app.js').read()+"\n;window.T={all,selectPreset,get cur(){return cur},get R(){return R},hs:hideStart};"
    g.route('**/v2/app.js*',lambda x: x.fulfill(body=src,content_type='text/javascript')); g.add_init_script("try{localStorage.setItem('vf2.quality','1')}catch{};self.__prueba=1")
    g.goto('http://127.0.0.1:8780/v2/index.html'); g.wait_for_function('window.T&&T.R',timeout=60000); g.wait_for_timeout(1200)
    g.evaluate("""async()=>{T.hs();const s=document.createElement('style');s.textContent='.ui,.dz,#toast,#ghud,.camhud,.hud,#lundo,#projbadge{visibility:hidden!important;opacity:0!important}#gl{width:100vw!important}';document.head.append(s);
      const m=await import('./audio.js');let t=0;m.AudioEngine.prototype.update=function(dt){t+=dt;const b=t*124/60,f=b%1,h=(b*2)%1;this.levels=[.95*Math.exp(-f*3.2)+.08,.38+.3*Math.sin(t*1.7),.2+.6*Math.exp(-h*5),f<.1?1:0]}}""")
    CN=g.evaluate("[...document.querySelectorAll('#dlcns button')].map(x=>x.textContent.trim())"); L=[['Doble · Arcilla',{'cnT':i,'dlTam':1.18,'dlSem':3},9 if i==0 else 5] for i in range(len(CN))] if op else json.loads(sys.argv[2]); I=[]; ant=None
    for i,(n,P,s) in enumerate(L):
        if n!=ant: g.evaluate("n=>T.selectPreset(T.all().findIndex(p=>p.name===n))",n); ant=n
        g.evaluate("P=>Object.assign(T.cur,P)",P); g.wait_for_timeout(int(1000*s)); im=Image.open(io.BytesIO(g.screenshot())).convert('RGB')
        if op: d=V+'opts/cns-'+slug(CN[i])+'.webp'; im.resize((320,240),1).save(d,quality=82,method=6); print(d)
        I.append(im)
    co=min(len(I),7 if len(I)>12 else 3); fi=-(-len(I)//co); M=Image.new('RGB',(W*co,H*fi)); [M.paste(x,((i%co)*W,(i//co)*H)) for i,x in enumerate(I)]; M.save('/tmp/cn_opts.jpg' if op else sys.argv[1],quality=90); print('avisos',er[:8]); b.close()
