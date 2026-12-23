from comun import *
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=A); g=b.new_page(viewport={'width':1280,'height':720}); g.set_default_timeout(300000); g.on('pageerror',lambda e:print('ERR',str(e)[:600])); g.on('console',lambda m:print('C',m.text[:300]) if m.type=='error' and '404' not in m.text else None)
    g.goto('http://localhost:8765/materia/tools/pruebas/sala.html'); g.wait_for_function('window.listo')
    print(g.evaluate("corre([...Array(24).keys()],false,'fiel')")); g.screenshot(path='/tmp/paseo/sa1.png'); print(g.evaluate("corre([...Array(24).keys()],true,'polvo')")); g.screenshot(path='/tmp/paseo/sa2.png'); b.close()
