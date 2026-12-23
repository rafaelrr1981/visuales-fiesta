"""La pantalla Alargar con el motor roto del todo (aviso, Copiar informe) y con la gráfica rota (acaba con el procesador): python3 pantalla.py f4"""
import sys,json,time
from averias import *
R=RAIZ
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    c=b.new_context(viewport={'width':412,'height':915},device_scale_factor=1.5,has_touch=True,service_workers='block',permissions=['clipboard-read','clipboard-write']); g=c.new_page(); g.set_default_timeout(250000); g.on('pageerror',lambda e:print('ERR',str(e)[:400])); g.on('console',lambda m:print('  C',m.text[:160]) if m.type=='error' and 'ERR_' not in m.text and '404' not in m.text else None)
    modo=['todo']
    def sirve(r):
        if modo[0]=='todo': r.fulfill(body="postMessage=(p=>function(m,...a){return p.call(self,m,...a)})(postMessage);"+W.replace("async function prueba() {","async function prueba() { throw new TypeError(\"Cannot read properties of undefined (reading 'destroy')\");"),content_type='text/javascript')
        elif modo[0]=='gpu': r.fulfill(body=AV['memoria'].replace('LIM','60')+'\n'+W,content_type='text/javascript')
    g.route('**/rife-worker.js*',sirve); g.goto('http://localhost:8765/video/index.html'); g.wait_for_timeout(1200)
    ent=g.evaluate("[...document.querySelectorAll('input[type=file]')].map(i=>i.id)"); print(ent)
    g.set_input_files('#'+sys.argv[1],R+'test_al3.mp4'); g.wait_for_selector('#ahaz',state='visible'); g.wait_for_timeout(800); g.click('#ahaz'); g.wait_for_timeout(1500); g.screenshot(path='/tmp/alarga/u1.png')
    g.wait_for_selector('#avi.mal'); g.wait_for_timeout(400); g.screenshot(path='/tmp/alarga/u2.png'); g.click('#avi button'); g.wait_for_timeout(300); print(g.inner_text('#avi')); print('---\n'+g.evaluate("navigator.clipboard.readText()")+'\n---'); print('video vuelve',g.evaluate("[!!pvid.src,pvid.paused]"))
    print('nivel guardado',g.evaluate("JSON.stringify(localStorage)")); modo[0]='gpu'; g.evaluate("localStorage.removeItem('lfv.rife.false')"); g.click('#avi'); g.click('#ahaz'); g.wait_for_selector('#res',state='visible'); g.wait_for_timeout(700); g.screenshot(path='/tmp/alarga/u3.png'); print(g.inner_text('#res .da')); b.close()
