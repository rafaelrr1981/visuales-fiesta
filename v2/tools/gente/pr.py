import sys,base64,time,json
from playwright.sync_api import sync_playwright
def guarda(d,f): open(f,'wb').write(base64.b64decode(d.split(',')[1]))
class Pag:
    def __enter__(s):
        s.p=sync_playwright().start(); s.b=s.p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']); s.g=s.b.new_page(); s.g.set_default_timeout(280000); s.g.on('console',lambda m:print('C',m.text[:1500]) if m.type in('error','warning') and 'READ-usage' not in m.text and 'ReadPixels' not in m.text else None); s.g.on('pageerror',lambda e:print('ERR',str(e)[:1500])); s.g.goto('http://localhost:8765/v2/tools/gente/prueba.html'); s.g.wait_for_function('window.listo'); s.g.evaluate('nueva()'); return s
    def va(s,op,seg,W,H,f,**o):
        d=s.g.evaluate('([a,b,c,d,e])=>va(a,b,c,d,e)',[op,seg,W,H,o])
        if isinstance(d,list): [guarda(x,f%i) for i,x in enumerate(d)]
        elif d: guarda(d,f)
        else: print('nada')
    def __exit__(s,*a): print('fallos',s.g.evaluate('window.fallos')); s.b.close(); s.p.stop()
