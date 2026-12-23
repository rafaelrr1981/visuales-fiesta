import sys,json,time
from playwright.sync_api import sync_playwright
VW,VH=412,915
def abre(p,test='../test_modelo.png',vp=(VW,VH)):
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']); c=b.new_context(viewport={'width':vp[0],'height':vp[1]},has_touch=True,permissions=['camera'],accept_downloads=True); g=c.new_page(); g.set_default_timeout(240000)
    g.on('console',lambda m:print('C',m.text[:300]) if m.type in('error','warning') and '404' not in m.text and 'ERR_' not in m.text and 'GPU stall' not in m.text and 'willRead' not in m.text else None); g.on('pageerror',lambda e:print('ERR',str(e)[:900]))
    g.add_init_script("try{localStorage.setItem('vf2.quality','1');localStorage.setItem('vf2.autoQ','false')}catch{}"); g.goto('http://localhost:8765/v2/index.html?test='+test); g.wait_for_function('window.__g&&window.__appOK',timeout=90000); time.sleep(2); g.evaluate("document.getElementById('start')?.remove()"); return b,g
