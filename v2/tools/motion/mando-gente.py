import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
SRC=open('/home/claude/visuales-fiesta/v2/app.js').read()+"\n;window.T={all,selectPreset,mando,layers:()=>layers,showSec,openPanelAt,md,hideStart:typeof hideStart!=='undefined'?hideStart:null};"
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
    a.evaluate("T.openPanelAt('src');T.showSec('md')"); a.wait_for_timeout(500); a.evaluate("[...document.querySelectorAll('#gtab button')].find(b=>b.textContent.trim().startsWith('Bailarines')).click()"); a.wait_for_timeout(1500)
    a.evaluate("T.mando.abre()"); a.wait_for_timeout(2500); u=a.evaluate("T.mando.url()")
    c2=b.new_context(viewport={'width':412,'height':860},service_workers='block'); c2.route('**/*',r); m=c2.new_page(); m.on('pageerror',lambda e:er.append('mando '+str(e))); m.goto(u)
    for _ in range(25):
        m.wait_for_timeout(700); m.evaluate("[...document.querySelectorAll('button')].filter(b=>b.textContent.trim()==='Mandos').at(-1)?.click()")
        if m.evaluate("document.body.textContent.includes('Un color por persona')"): break
    est=lambda:a.evaluate("(()=>{const L=T.layers();return {pp:!!L.find(l=>l.kind==='main').pp,mask:!!L.find(l=>l.kind==='mask'),inv:!!L.find(l=>l.kind==='mask')?.invert}})()"); bot=lambda:m.evaluate("[...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(t=>/^(Solo en la gente|Invertir|Un color)/.test(t))")
    print('antes',est(),bot())
    for t in ['Un color por persona','Solo en la gente','Invertir']: m.evaluate("t=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim().startsWith(t)).click()",t); a.wait_for_timeout(1200); m.wait_for_timeout(500); print(t,'→',est(),bot())
    m.screenshot(path='/tmp/mando-gente.png'); m.evaluate("t=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim().startsWith(t)).click()",'Solo en la gente'); a.wait_for_timeout(1200); print('quitar máscara →',est(),bot()); print(er[:4]); b.close()
