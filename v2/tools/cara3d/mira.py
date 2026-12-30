# Capturas de Cara 3D sin la app. python3 mira.py <vídeo o -> <salida.jpg> 'JSON de casos: [{"P":{...},"s":2,"d":0.4}, ...]' [ancho] [alto]   (servidor en la raíz del repositorio, puerto 8780)
import sys,json,base64,io
from playwright.sync_api import sync_playwright
from PIL import Image
vid,out,casos=sys.argv[1],sys.argv[2],json.loads(sys.argv[3]); W=int(sys.argv[4]) if len(sys.argv)>4 else 640; H=int(sys.argv[5]) if len(sys.argv)>5 else 640
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']); g=b.new_page(viewport={'width':W,'height':H}); er=[]
    g.on('console',lambda m: er.append(m.text[:300]) if m.type in('error','warning') else None); g.on('pageerror',lambda e: er.append('PE '+str(e)[:400]))
    g.goto('http://127.0.0.1:8780/v2/tools/cara3d/prueba.html?w=%d&h=%d%s'%(W,H,'' if vid=='-' else '&v='+vid)); 
    try: g.wait_for_function('window.lista===1',timeout=30000)
    except Exception: print('no arranca',er[:6]); sys.exit(1)
    I=[]
    for c in casos:
        r=g.evaluate('([P,s,d])=>va(P,s,{desde:d})',[c.get('P',{}),c.get('s',1.2),c.get('d')]); print(json.dumps(r,ensure_ascii=False)); u=g.evaluate("()=>document.getElementById('c').toDataURL('image/png')"); I.append(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB'))
    co=min(len(I),int(c.get('col',3))); fi=-(-len(I)//co); M=Image.new('RGB',(W*co,H*fi)); [M.paste(x,((i%co)*W,(i//co)*H)) for i,x in enumerate(I)]; M.save(out,quality=90); print('AVISOS',[e for e in er if 'GL Driver' not in e][:6]); b.close()
