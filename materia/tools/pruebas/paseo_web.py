from comun import *
import sys,base64,json
from playwright.sync_api import sync_playwright
c,n,op,sal=sys.argv[1:5]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=A); g=b.new_page(); g.set_default_timeout(3000000); g.on('pageerror',lambda e:print('ERR',str(e)[:600])); g.on('console',lambda m:print('C',m.text[:400]) if m.type=='error' else None)
    g.goto('http://localhost:8765/materia/tools/pruebas/paseo.html'); g.wait_for_function('window.listo'); r=g.evaluate(f"corre('datos/{c}/f',{n},{op})"); print(r[:2500])
    if g.evaluate("!!R.fin?.mat"):
        open(sal+'.mat','wb').write(base64.b64decode(g.evaluate('b64(R.fin.mat)')))
        for i in range(0,g.evaluate('R.fin.mapas.length'),max(1,g.evaluate('R.fin.mapas.length')//4)): open(f'{sal}_{i}.map','wb').write(base64.b64decode(g.evaluate(f'b64(R.fin.mapas[{i}])')))
    b.close()
