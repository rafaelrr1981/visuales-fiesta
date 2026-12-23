from comun import *
import sys,json
from playwright.sync_api import sync_playwright
from PIL import Image
out,W,H=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=A); g=b.new_page(viewport={'width':W,'height':H}); g.set_default_timeout(250000); g.on('pageerror',lambda e:print('ERR',str(e)[:900])); g.on('console',lambda m:print('C',m.text[:300]) if m.type in('error','warning') and '404' not in m.text and 'ReadPixels' not in m.text else None); ims=[]
    g.goto(f'http://localhost:8765/materia/tools/pruebas/viva.html?w={W}&h={H}'); g.wait_for_function('window.lista',timeout=60000)
    for a in sys.argv[4:]:
        i,d,m,s,*r=a.split('|'); o=json.loads(r[0]) if r else {}
        try: print(a,g.evaluate('([i,d,m,s,o])=>va(i,d,m,s,o)',[i,d,m,float(s),o]),flush=True)
        except Exception as x: print(a,str(x)[:1200]); break
        g.locator('#c').screenshot(path='/tmp/paseo/_m.png'); ims.append(Image.open('/tmp/paseo/_m.png').convert('RGB').copy())
    b.close()
c=min(len(ims),max(1,1930//W)); R=Image.new('RGB',(c*(W+4),((len(ims)+c-1)//c)*(H+4)))
for i,m in enumerate(ims): R.paste(m,((i%c)*(W+4),(i//c)*(H+4)))
R.save(out)
