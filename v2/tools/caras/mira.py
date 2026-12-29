# Las caras, vistas. python3 mira.py <salida.jpg> [caras: 1,2,5 o todas] [giros en grados: 0,40,-40] ['JSON de opciones'] [lado]   (servidor en la raíz, puerto 8780)
import sys,json,io,base64,math
from playwright.sync_api import sync_playwright
from PIL import Image
out=sys.argv[1]; ks=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 and sys.argv[2]!='todas' else list(range(1,11)); gi=[float(x) for x in (sys.argv[3] if len(sys.argv)>3 else '0,45,-60').split(',')]; op=json.loads(sys.argv[4]) if len(sys.argv)>4 else {}; L=int(sys.argv[5]) if len(sys.argv)>5 else 480
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(viewport={'width':L,'height':L}); er=[]; g.on('pageerror',lambda e: er.append(str(e)[:900])); g.on('console',lambda m: er.append(m.text[:900]) if m.type=='error' else None)
    g.goto('http://127.0.0.1:8780/v2/tools/caras/banco.html?w=%d&h=%d'%(L,L))
    try: g.wait_for_function('window.lista===1',timeout=40000)
    except Exception: print('no arranca',er[:4]); sys.exit(1)
    S=[]
    for k in ks:
        for a in gi:
            try: S.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate('([k,a,p,o])=>foto(k,a,p,o)',[k,math.radians(a),math.radians(op.get('pi',6)),op]).split(',')[1]))).convert('RGB'))
            except Exception as e: print(k,a,str(e)[:1500]); S.append(Image.new('RGB',(L,L),(90,0,0)))
    co=len(gi) if len(ks)>1 or len(gi)<5 else 4; co=co*(2 if len(ks)>4 else 1); fi=-(-len(S)//co); M=Image.new('RGB',(L*co,L*fi)); [M.paste(x,((i%co)*L,(i//co)*L)) for i,x in enumerate(S)]; M.save(out,quality=90); print(M.size,er[:3]); b.close()
