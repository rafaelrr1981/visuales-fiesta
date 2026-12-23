# ver.py salida w h cinta|- pos params(json) T1 T2 ...
import sys,json,time,base64
from playwright.sync_api import sync_playwright
from PIL import Image
import io
sal,w,h,ci,pos,P=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],sys.argv[5],sys.argv[6]; Ts=sys.argv[7:]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']); g=b.new_page(viewport={'width':w,'height':h}); g.on('console',lambda m:print('C',m.text[:600]) if m.type in('error','warning') and '404' not in m.text and 'ERR_' not in m.text and 'GPU stall' not in m.text else None); g.on('pageerror',lambda e:print('ERR',str(e)[:900]))
    g.goto(f'http://localhost:8765/test_palpito.html?w={w}&h={h}'+('' if ci=='-' else '&cinta='+ci)); g.wait_for_function('window.lista'); I=[]
    for T in Ts:
        t,po=(T.split('@')+[pos])[:2]
        for _ in range(60):
            if g.evaluate(f"pinta({P},{t},{po})"): break
            time.sleep(.15)
        for _ in range(3): g.evaluate(f"pinta({P},{t},{po})"); time.sleep(.12)
        I.append(Image.open(io.BytesIO(base64.b64decode(g.evaluate("document.getElementById('c').toDataURL('image/png').split(',')[1]")))).convert('RGB'))
    b.close()
R=Image.new('RGB',(sum(i.width+6 for i in I),h)); x=0
for i in I: R.paste(i,(x,0)); x+=w+6
R.save(sal)
