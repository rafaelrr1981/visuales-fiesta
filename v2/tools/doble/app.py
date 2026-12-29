# Doble dentro de la app, con un vídeo que hace de cámara. python3 app.py <cámara.mjpeg> <salida.jpg> [regex de presets] [segundos] [panel]   (servidor en la raíz, puerto 8780)
import sys,re,io,json,base64
from playwright.sync_api import sync_playwright
from PIL import Image
import os; RA=os.environ.get('RAIZ','.'); PU=os.environ.get('PUERTO','8780'); cam,out=sys.argv[1:3]; que=sys.argv[3] if len(sys.argv)>3 else '^Doble'; seg=float(sys.argv[4]) if len(sys.argv)>4 else 6; panel=len(sys.argv)>5
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+cam])
    c=b.new_context(viewport={'width':412,'height':892},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block'); g=c.new_page(); er=[]
    g.on('pageerror',lambda e: er.append('PE '+str(e)[:300])); g.on('console',lambda m: er.append(m.text[:240]) if m.type in('error','warning') and not re.search('GL Driver|XNNPACK|Feedback|OpenGL error|Failed to load|ERR_',m.text) else None)
    src=open(RA+'/v2/app.js').read()+"\n;window.T={all,selectPreset,get cur(){return cur},get R(){return R},cam:startCamera,hs:typeof hideStart!=='undefined'?hideStart:null,params:ALLP};"
    g.route('**/v2/app.js*',lambda x: x.fulfill(body=src,content_type='text/javascript')); g.add_init_script("try{localStorage.setItem('vf2.quality','0.7')}catch{};self.__prueba=1;window.__lv=t=>[Math.exp(-(t*2%1)*4),.5+.5*Math.sin(t*2.2)*Math.sin(t*.7),Math.exp(-((t*2+.5)%1)*5),Math.exp(-(t*2%1)*6)]")
    g.goto('http://127.0.0.1:%s/v2/index.html'%PU); g.wait_for_function('window.T&&T.R',timeout=60000); g.wait_for_timeout(1500); print(g.evaluate("T.hs&&T.hs();T.cam('user').then(()=>1,e=>String(e))")); g.wait_for_timeout(1500)
    N=g.evaluate("T.all().map(p=>p.name)"); I=[i for i,n in enumerate(N) if re.search(que,n)]; S=[]
    for k,i in enumerate(I):
        g.evaluate("i=>T.selectPreset(i)",i); g.wait_for_timeout(int(seg*1000)+(9000 if not k else 0)); r=g.evaluate("()=>{const D=T.R.doble;return D?{e:D.status(),ret:Math.round(D.ret),an:D.an.length,per:[...D.G.values()].map(q=>[q.id,+q.v.toFixed(2),q.L.length]),hilo:D.h&&[Math.round(D.h.ms),Math.round(D.h.red)],dbg:D.dbg,tam:[T.R.gl.canvas.width,T.R.gl.canvas.height]}:null}"); print(N[i],json.dumps(r,ensure_ascii=False)); S.append(Image.open(io.BytesIO(g.screenshot())).convert('RGB'))
    if panel:
        g.evaluate("document.querySelector('[data-tab=\"pre\"],#tabs button:nth-child(2)')?.click()"); 
    w,h=S[0].size; co=min(6,len(S)); fi=-(-len(S)//co); M=Image.new('RGB',(w*co,h*fi)); [M.paste(x,((i%co)*w,(i//co)*h)) for i,x in enumerate(S)]; M.save(out,quality=86); print('ERRORES',er[:8]); b.close()
