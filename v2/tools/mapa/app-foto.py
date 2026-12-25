import sys,time; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
fil=lambda g:[e[:300] for e in g.er if e.startswith('ERR') or 'Mapping' in e or 'hader' in e or 'GL_' in e or e.startswith('error') and not any(k in e for k in('XNN','404','ERR_FAILED'))]
with sync_playwright() as p:
    b,g=abre2(p,vp=(1280,720),movil=False,preset='Trazos'); g.evaluate("T.openPanelAt('src');T.showSec('map')"); g.wait_for_timeout(700)
    t=time.time(); g.set_input_files('#mapfoto','/tmp/mapa/pared0.png'); ant=''
    for k in range(400):
        g.wait_for_timeout(300); s=g.evaluate("document.getElementById('mapest')?.textContent||''")
        if s[:22]!=ant[:22]: print(round(time.time()-t,1),'s',s,flush=True); ant=s
        if g.evaluate("T.mapa.prueba.zonas().length")>0 and not g.evaluate("T.mapa.prueba.ia().busca"): break
        if k==20: g.screenshot(path='/tmp/mapa/n0.png')
    print('total',round(time.time()-t,1),'s · zonas',g.evaluate("T.mapa.prueba.zonas().length"),'gráfica',g.evaluate("T.mapa.prueba.ia().gpu"),'mirar',g.evaluate("T.mapa.prueba.ia().ms"),'ms · modo',g.evaluate("T.mapa.prueba.modo()")); g.wait_for_timeout(900); g.screenshot(path='/tmp/mapa/n1.png')
    # cuatro esquinas: se lleva una y las zonas van detrás
    e=g.evaluate("(()=>{const r=document.getElementById('gl').getBoundingClientRect();return [r.right,r.bottom]})()"); z0=g.evaluate("JSON.stringify(T.mapa.prueba.zonas().map(z=>z.pts[0]))"); M=g.mouse; M.move(300,300); M.down(); M.move(330,330,steps=6); g.wait_for_timeout(200); M.up(); g.wait_for_timeout(400); print('se mueven con la esquina',z0!=g.evaluate("JSON.stringify(T.mapa.prueba.zonas().map(z=>z.pts[0]))")); g.screenshot(path='/tmp/mapa/n2.png')
    g.click('#mapbb >> text=Listo'); g.wait_for_timeout(1800); g.screenshot(path='/tmp/mapa/n3.png'); print(fil(g)[:8]); b.close()
