import sys,time,json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
fil=lambda g:[e[:300] for e in g.er if e.startswith('ERR') or 'Mapping' in e or 'hader' in e or 'GL_' in e or e.startswith('error') and not any(k in e for k in('XNN','404','ERR_FAILED'))]
with sync_playwright() as p:
    b,g=abre2(p,vp=(412,860),movil=True,preset='Anémonas'); g.evaluate("T.openPanelAt('src');T.showSec('map')"); g.wait_for_timeout(700); c=g.context.new_cdp_session(g); g.set_input_files('#mapfoto','/tmp/mapa/pared1.png')
    for k in range(200):
        g.wait_for_timeout(400)
        if g.evaluate("T.mapa.prueba.zonas().length")>0: break
    g.evaluate("(()=>{const i=T.mapa.prueba.ia();i.w.postMessage({para:true})})()"); g.wait_for_timeout(300); print('zonas',g.evaluate("T.mapa.prueba.zonas().length"),'modo',g.evaluate("T.mapa.prueba.modo()")); g.screenshot(path='/tmp/mapa/u0.png')
    g.evaluate("document.querySelector('#mapbb button.on:last-child').click()"); g.wait_for_timeout(300); g.evaluate("T.mapa.pon({...T.mapa.M.cfg,zonas:[]})"); g.wait_for_timeout(300); g.evaluate("[...document.querySelectorAll('#p-map button')].find(b=>b.textContent==='Tocar objetos').click()"); g.wait_for_timeout(1200)
    def toca(u,v):
        r=g.evaluate("(()=>{const r=document.getElementById('gl').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()"); x,y=r[0]+u*r[2],r[1]+v*r[3]; c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]}); g.wait_for_timeout(60); c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    for (n,u,v) in [('círculo del cuadro',1580/1920,300/1080),('otra vez, más grande',1580/1920,300/1080),('flecha',1550/1920,930/1080)]:
        t=time.time(); toca(u,v)
        a=g.evaluate("JSON.stringify(T.mapa.prueba.zonas().map(z=>z.pts))")
        for k in range(100):
            g.wait_for_timeout(200)
            if g.evaluate("JSON.stringify(T.mapa.prueba.zonas().map(z=>z.pts))")!=a: break
        t1=time.time()-t; g.wait_for_timeout(6500); print(n,round(t1,1),'s → zonas',g.evaluate("T.mapa.prueba.zonas().map(z=>[z.pts.length,+(Math.max(...z.pts.map(p=>p[0]))-Math.min(...z.pts.map(p=>p[0]))).toFixed(3)])"),g.evaluate("document.getElementById('mapbt').textContent"))
    g.screenshot(path='/tmp/mapa/u1.png'); print(fil(g)[:8]); b.close()
