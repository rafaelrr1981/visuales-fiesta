# «Tu cara de verdad» en la app, con un vídeo que hace de cámara: cada preset sin la casilla y con ella. python3 v2/tools/doble/cara.py <cámara.mjpeg> <salida.jpg> [regex] [segundos]
import sys,re,io,json,os,glob
AQ=os.path.dirname(os.path.abspath(__file__)); cam,out=sys.argv[1:3]; que=sys.argv[3] if len(sys.argv)>3 else '^Doble'; seg=float(sys.argv[4]) if len(sys.argv)>4 else 6; sys.path.insert(0,AQ+'/../rendimiento'); sys.argv=['x']; import revisa as V
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
MAL=[]
with sync_playwright() as p:
    pu=V.sirve(V.RAIZ); ch=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome'); b=p.chromium.launch(**({'executable_path':ch[0]} if ch else {}),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+cam])
    c=b.new_context(viewport={'width':400,'height':620},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block'); g=c.new_page(); er=[]
    g.on('pageerror',lambda e: er.append('PE '+str(e)[:400])); g.on('console',lambda m: er.append(m.text[:500]) if m.type in('error','warning') and not re.search('GL Driver|XNNPACK|Feedback|OpenGL error|Failed to load|ERR_',m.text) else None)
    src=open(V.RAIZ+'/v2/app.js').read()+"\n;window.T={all,selectPreset,get cur(){return cur},get R(){return R},cam:startCamera,hs:hideStart,openPanelAt};"
    g.route('**/v2/app.js*',lambda x: x.fulfill(body=src,content_type='text/javascript')); g.add_init_script("try{localStorage.setItem('vf2.quality','0.7')}catch{};window.__lv=t=>[Math.exp(-(t*2%1)*4),.5+.5*Math.sin(t*2.2)*Math.sin(t*.7),Math.exp(-((t*2+.5)%1)*5),Math.exp(-(t*2%1)*6)]")
    g.goto(f'http://127.0.0.1:{pu}/v2/index.html'); g.wait_for_function('window.T&&T.R',timeout=60000); g.wait_for_timeout(1000); g.evaluate("T.hs();document.body.classList.add('hidden');T.cam('user').then(()=>1,e=>String(e))"); g.wait_for_timeout(1500)
    def foto():   # sin gráfica, el detector pierde la cara a ratos y los actos se quedan en negro: se espera a que haya
        g.wait_for_timeout(int(seg*1000))
        for _ in range(14):
            x=Image.open(io.BytesIO(g.screenshot())).convert('RGB')
            if max(x.convert('L').resize((40,62)).getdata())>40: break
            g.wait_for_timeout(700)
        return x
    N=[n for n in g.evaluate("T.all().map(p=>p.name)") if re.search(que,n)]; S=[]
    for k,n in enumerate(N):
        g.evaluate("n=>{T.cur.dlFoto=0;T.selectPreset(T.all().findIndex(p=>p.name===n))}",n)
        if not k: g.wait_for_function("T.R.doble&&T.R.doble.caras>0",timeout=90000)
        A=foto(); g.evaluate("T.cur.dlFoto=1"); B=foto()
        r=g.evaluate("()=>{const D=T.R.doble;if(!D)return{e:'SIN MOTOR',mapas:0};return{e:D.status(),mapas:D.pi?[...D.pi.M.values()].map(m=>m.n):0}}"); print(n,json.dumps(r,ensure_ascii=False),flush=True)
        if not r['mapas']: MAL.append(n)
        for x,q in((A,n.split(' · ')[1]),(B,'+ tu cara')): x.thumbnail((240,372)); ImageDraw.Draw(x).text((6,6),q,fill=(255,255,0)); S.append(x)
    w,h=S[0].size; co=min(8,len(S)); fi=-(-len(S)//co); M=Image.new('RGB',(w*co,h*fi)); [M.paste(x,((i%co)*w,(i//co)*h)) for i,x in enumerate(S)]; M.save(out,quality=88); print('ERRORES',er[:6]); b.close()
print('fallos:',MAL)
