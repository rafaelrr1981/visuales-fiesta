import sys,time,json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
fil=lambda g:[e[:300] for e in g.er if e.startswith('ERR') or 'Mapping' in e or 'hader' in e or 'GL_' in e or e.startswith('error') and not any(k in e for k in('XNN','404','ERR_FAILED'))]
J=json.load(open('/tmp/mapa/esc_cerca/obj.json')); Z=[dict(id=i+1,pts=[[x/1920,y/1080] for x,y in (q if len(q)<20 else q[::4])],que='esc') for i,(n,q) in enumerate(J)]
with sync_playwright() as p:
    b,g=abre2(p,vp=(1280,720),movil=False,preset='Anémonas'); g.evaluate("Z=>{T.mapa.pon({on:true,zonas:Z})}",Z); g.evaluate("T.openPanelAt('src');T.showSec('map')"); g.wait_for_timeout(1200)
    with g.context.expect_page(timeout=15000) as q: g.click('#mapsal')
    w=q.value; w.wait_for_timeout(3500); print('ventana',w.url.split('/')[-1],w.evaluate("(()=>{const v=document.getElementById('v');return [v.videoWidth,v.videoHeight,v.paused,getComputedStyle(document.getElementById('msg')).display]})()"),'app: proyecta',g.evaluate("[T.proj.on,T.proj.mode,JSON.stringify(T.proj.disp)]"),'lienzo',g.evaluate("[document.getElementById('gl').width,document.getElementById('gl').height]")); w.screenshot(path='/tmp/mapa/s0.png'); g.screenshot(path='/tmp/mapa/s1.png')
    # rayas para otro móvil, con la ventana de control a la vista
    g.click('#p-map >> text=Escanear'); g.click('#mapdl >> text=Proyectar las rayas'); g.wait_for_timeout(5500); w.screenshot(path='/tmp/mapa/s2.png'); g.screenshot(path='/tmp/mapa/s3.png'); g.click('#mapesx'); g.wait_for_timeout(800); print('cancelado',g.evaluate("T.mapa.prueba.escan()"),g.evaluate("T.mapa.prueba.aviso()"))
    g.click('#mapsal'); g.wait_for_timeout(1200); print('dejar de proyectar',g.evaluate("T.proj.on"),'ventanas',len(g.context.pages)); print(fil(g)[:8]); b.close()
