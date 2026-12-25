import sys,json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
SRC=open('/home/claude/visuales-fiesta/v2/app.js').read()+"\n;window.T={all,selectPreset,mando,mapa,MTU,get cur(){return cur},hideStart:typeof hideStart!=='undefined'?hideStart:null};"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CH,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-features=WebRtcHideLocalIpsWithMdns','--allow-loopback-in-peer-connection'])
    c=b.new_context(viewport={'width':412,'height':860},service_workers='block')
    def r(x):
        u=x.request.url
        if u.split('?')[0].endswith('/v2/app.js'): x.fulfill(body=SRC,content_type='text/javascript')
        elif '127.0.0.1' in u or u.startswith(('blob','data')): x.continue_()
        else: x.abort()
    c.route('**/*',r); a=c.new_page(); er=[]; a.on('pageerror',lambda e:er.append('app '+str(e)))
    a.goto('http://127.0.0.1:8780/v2/index.html?sig=127.0.0.1:9000/'); a.wait_for_function('window.T',timeout=60000); a.wait_for_timeout(1500); a.evaluate("T.hideStart&&T.hideStart()")
    a.evaluate("T.mapa.pon({on:true,zonas:[{id:1,pts:[[.1,.1],[.4,.1],[.4,.6],[.1,.6]]},{id:2,pts:[[.6,.2],[.9,.2],[.8,.7]]}]})"); a.evaluate("T.mando.abre()"); a.wait_for_timeout(2500); u=a.evaluate("T.mando.url()")
    c2=b.new_context(viewport={'width':412,'height':860},service_workers='block'); c2.route('**/*',r); m=c2.new_page(); m.on('pageerror',lambda e:er.append('mando '+str(e))); m.goto(u)
    for _ in range(60):
        m.wait_for_timeout(700); m.evaluate("[...document.querySelectorAll('button')].filter(b=>b.textContent.trim()==='Mandos').at(-1)?.click()")
        if m.evaluate("document.body.textContent.includes('Zonas y música')"): break
    if not m.evaluate("document.body.textContent.includes('Zonas y música')"): print('EL MANDO NO CONECTA:',m.evaluate("document.body.innerText.slice(0,300)"),er); m.screenshot(path='/tmp/mapa/s4.png'); sys.exit(1)
    est=lambda:a.evaluate("JSON.stringify(T.mapa.mando())"); print('antes',est())
    for t in ['Por turnos','2','Encendido']: m.evaluate("t=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===t).click()",t); a.wait_for_timeout(900); m.wait_for_timeout(400); print(t,'→',est())
    # Materia: qué se ve
    a.evaluate("T.selectPreset(T.all().findIndex(p=>p.name==='Materia · Polvo'));T.cur.mtN=100"); a.wait_for_timeout(2500); a.set_input_files('#mtfile','/home/claude/visuales-fiesta/materia/tools/pruebas/datos/viva/bosque0.jpg'); a.wait_for_function("document.querySelectorAll('#mtmias .tcard').length===2",timeout=60000); a.wait_for_timeout(1500); m.wait_for_timeout(1200)
    print('Materia antes',a.evaluate("JSON.stringify([T.MTU.mando(),T.cur.mtEsc])"),'· en el mando:',m.evaluate("[...document.querySelectorAll('#v-man button')].map(b=>b.textContent.trim()).filter(t=>/IN|Foto/.test(t))")); m.evaluate("[...document.querySelectorAll('#v-man button')].find(b=>b.textContent.trim()==='Lo de IN').click()"); a.wait_for_timeout(1200); print('Lo de IN →',a.evaluate("T.cur.mtEsc")); m.evaluate("[...document.querySelectorAll('#v-man button')].find(b=>b.textContent.trim()==='Foto 1').click()"); a.wait_for_timeout(1200); print('Foto 1 →',a.evaluate("[T.cur.mtEsc,T.cur.mtId]"))
    m.screenshot(path='/tmp/mapa/s4.png'); print(er[:4]); b.close()
