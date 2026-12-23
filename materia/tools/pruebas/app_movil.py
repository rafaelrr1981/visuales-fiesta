from comun import *
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=A)
    c=b.new_context(viewport={'width':412,'height':915},device_scale_factor=1.6,has_touch=True,is_mobile=True,permissions=['microphone']); g=c.new_page(); g.set_default_timeout(90000); g.on('pageerror',lambda e:print('ERR',str(e)[:700])); g.on('console',lambda m:print('C',m.text[:300]) if m.type in('error','warning') and '404' not in m.text and 'swiftshader' not in m.text.lower() and 'ReadPixels' not in m.text else None)
    S=lambda n:g.screenshot(path=f'/tmp/paseo/u_{n}.png')
    g.goto('http://localhost:8765/materia/?prueba'); g.wait_for_function('window.MT && MT.M.n'); quieto(g,70); S('port')
    g.evaluate("MT.parar(false)"); g.click('#p-mic'); g.wait_for_timeout(1500); print('dentro',g.evaluate("[document.getElementById('port').hidden,document.getElementById('av').textContent]")); g.wait_for_timeout(4500); quieto(g,30); S('viva'); g.evaluate("MT.parar(false)")
    g.touchscreen.tap(200,430); g.wait_for_timeout(700); print('menu',g.evaluate("[MT.dz.on,document.querySelector('.dz').className]")); S('menu')
    g.touchscreen.tap(20,640); g.wait_for_timeout(500); print('menu2',g.evaluate("MT.dz.on"))
    cd=c.new_cdp_session(g)
    def dedo(ps,paso=16,espera=0):
        cd.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(ps[0])]}); g.wait_for_timeout(espera)
        for q in ps[1:]: cd.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(q)]}); g.wait_for_timeout(paso)
        cd.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    v=lambda:g.evaluate("[MT.E.sue,MT.E.vel,+MT.cam.yaw.toFixed(2),+MT.cam.pit.toFixed(2),+MT.cam.zoom.toFixed(2)].map(x=>+x.toFixed(2))")
    g.wait_for_timeout(400); print(v()); dedo([[(200,500-i*8)] for i in range(12)]); g.wait_for_timeout(200); print('sube',v()); dedo([[(120+i*8,500)] for i in range(12)]); print('lado',v()); dedo([[(120+i*8,500)] for i in range(12)],espera=600); print('mantener',v()); dedo([[(150-i*4,450),(260+i*4,470+i*3)] for i in range(12)]); g.wait_for_timeout(100); print('dos',v())
    g.wait_for_timeout(500); g.touchscreen.tap(200,430); g.touchscreen.tap(200,430); g.wait_for_timeout(500); print('oculta',g.evaluate("document.getElementById('app').className"),g.evaluate("MT.dz.on")); g.touchscreen.tap(200,430); g.touchscreen.tap(200,430); g.wait_for_timeout(500); print('oculta',repr(g.evaluate("document.getElementById('app').className")))
    g.click('#besc'); g.wait_for_timeout(500); S('esc'); g.click('#escs button:nth-child(2)'); g.wait_for_function("MT.E.esc==='bosque'&&MT.M.e.nombre==='Bosque'"); quieto(g,30); S('bosque'); g.evaluate("MT.parar(false)")
    g.click('#bcol'); g.wait_for_timeout(300); S('col'); g.click('#mcol button:nth-child(5)'); g.click('#tira button:nth-child(4)'); quieto(g,40); S('coral'); g.evaluate("MT.parar(false)"); g.click('#bmus'); g.wait_for_timeout(300); S('mus')
    g.click('#mmus [data-f=sin]'); g.click('#bdope'); print('dope',g.evaluate("MT.E.dope")); b.close()
