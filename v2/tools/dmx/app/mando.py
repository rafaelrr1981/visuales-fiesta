import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
SRC=open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'../../../app.js')).read()+"\n;window.T={all,selectPreset,dmx,mando,hideStart:typeof hideStart!=='undefined'?hideStart:null};"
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
    a.evaluate("T.dmx.pon({focos:[{tipo:'ctl',modo:'fijo',color:'#ffffff',perfil:'rgb',dir:1,dope:false}]})"); a.evaluate("T.mando.abre()"); a.wait_for_timeout(2500); u=a.evaluate("T.mando.url()"); print(u.split('#')[0])
    c2=b.new_context(viewport={'width':412,'height':860},service_workers='block'); c2.route('**/*',r); m=c2.new_page(); m.on('pageerror',lambda e:er.append('mando '+str(e))); m.goto(u); 
    for _ in range(20):
        m.wait_for_timeout(700); m.evaluate("[...document.querySelectorAll('button')].filter(b=>b.textContent.trim()==='Mandos').at(-1)?.click()")
        if m.evaluate("document.body.textContent.includes('Máster de los focos')"): break
    m.screenshot(path='/tmp/dmx/r0.png'); print([x for x in m.evaluate("[...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(Boolean).slice(0,30)")])
    print('el mando enseña los focos:',m.evaluate("document.body.textContent.includes('Máster de los focos')"), 'enlazados:',a.evaluate("T.mando.hay()"))
    uni=lambda:a.evaluate("[...T.dmx.luces.uni.slice(0,3)]"); print('antes',uni())
    m.evaluate("[...document.querySelectorAll('button')].find(b=>/^Apagón/.test(b.textContent)).click()"); a.wait_for_timeout(900); print('apagón desde el mando',uni(),a.evaluate("JSON.stringify(T.dmx.mando())")); m.wait_for_timeout(600); print('botón:',m.evaluate("[...document.querySelectorAll('button')].find(b=>/^Apagón/.test(b.textContent)).textContent"))
    m.evaluate("[...document.querySelectorAll('button')].find(b=>/^Apagón/.test(b.textContent)).click()"); a.wait_for_timeout(900); print('de vuelta',uni())
    bx=m.evaluate("(()=>{const h=[...document.querySelectorAll('h2')].find(h=>h.textContent==='DMX'); h.scrollIntoView(); const r=h.nextElementSibling.getBoundingClientRect(); return [r.x,r.y,r.width,r.height]})()"); y=bx[1]+bx[3]/2; m.mouse.move(bx[0]+bx[2]*.95,y); m.mouse.down(); m.mouse.move(bx[0]+bx[2]*.7,y,steps=6); m.mouse.move(bx[0]+bx[2]*.45,y,steps=6); m.mouse.up(); m.wait_for_timeout(900); m.screenshot(path='/tmp/dmx/r1.png'); a.wait_for_timeout(700); print('máster 50%',uni(),a.evaluate("JSON.stringify(T.dmx.mando())")); print(er[:4]); b.close()
