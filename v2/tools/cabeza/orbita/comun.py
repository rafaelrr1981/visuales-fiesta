import sys,os,time,json,base64,subprocess
from playwright.sync_api import sync_playwright
PUERTO=int(os.environ.get('PUERTO','8765')); SALIDA=os.environ.get('SALIDA','/tmp/orbita')
def abre(p,vp=(412,915)):
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    c=b.new_context(viewport={'width':vp[0],'height':vp[1]},service_workers='block'); g=c.new_page(); g.set_default_timeout(560000); g.er=[]
    g.on('pageerror',lambda e:g.er.append(str(e)[:300]))
    g.add_init_script("try{localStorage.setItem('vf2.quality','1');localStorage.setItem('vf2.autoQ','false')}catch{}"); g.goto(f'http://localhost:{PUERTO}/v2/index.html'); g.wait_for_function('window.__g&&window.__appOK',timeout=90000); time.sleep(2); g.evaluate("document.getElementById('start')?.remove()"); return b,g
