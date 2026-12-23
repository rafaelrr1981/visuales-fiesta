# variantes del sombreador, en los mismos momentos: prueba.py "de=>a;de2=>a2" sal
import sys,time,cv2,numpy as np
from playwright.sync_api import sync_playwright
var,sal=sys.argv[1],sys.argv[2]; src=open('/home/claude/visuales-fiesta/v2/palpito.js').read()
for q in [x for x in var.split(';;') if x]:
    a,b=q.split('=>'); assert src.count(a)==1,(src.count(a),a); src=src.replace(a,b)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']); g=b.new_page(viewport={'width':520,'height':700}); g.on('pageerror',lambda e:print('ERR',str(e)[:400])); g.on('console',lambda m:print(m.text[:300]) if m.type=='error' and '404' not in m.text else None)
    g.route('**/v2/palpito.js',lambda r:r.fulfill(body=src,content_type='text/javascript')); g.goto('http://localhost:8765/test_palpito.html?w=480&h=640'); g.wait_for_function('window.lista'); I=[]
    for T,pos in ((0,5),(.2,5),(.4,20),(.6,20),(.8,30)):
        for _ in range(60):
            if g.evaluate("([T,pos])=>pinta({},T,pos)",[T,pos]): break
            time.sleep(.1)
        time.sleep(.3); g.evaluate("([T,pos])=>pinta({},T,pos)",[T,pos]); g.locator('#c').screenshot(path='/tmp/fi/ui/_.png'); I.append(cv2.imread('/tmp/fi/ui/_.png'))
    b.close()
G=[]
for f in I: m=cv2.resize(f,(360,480),interpolation=cv2.INTER_AREA).max(2).astype(np.float32); g=np.hypot(cv2.Sobel(m,5,1,0),cv2.Sobel(m,5,0,1))/8; G.append([g.mean(),(g>12).mean(),(m<40).mean(),(m>200).mean()])
print(sal,'borde, bordes fuertes, oscuro, lleno',np.round(np.mean(G,0),3)); cv2.imwrite('/tmp/fi/ui/%s.jpg'%sal,np.hstack(I))
