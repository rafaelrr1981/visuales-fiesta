import sys,time,json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
import numpy as np
fil=lambda g:[e[:300] for e in g.er if e.startswith('ERR') or 'Mapping' in e or 'hader' in e or 'GL_' in e or e.startswith('error') and not any(k in e for k in('XNN','404','ERR_FAILED'))]
with sync_playwright() as p:
    b,g=abre2(p,vp=(1280,720),movil=False,preset='Trazos'); g.evaluate("T.store.set('mapSerie',{w:1920,h:1080});T.openPanelAt('src');T.showSec('map')"); g.wait_for_timeout(700)
    for f in ['v_corto.webm','../dmx/per.png','v_luz.webm']:
        t=time.time(); g.set_input_files('#mapvid','/tmp/mapa/'+f); g.wait_for_timeout(300); d=0
        for k in range(300):
            g.wait_for_timeout(300)
            if k==8: g.screenshot(path='/tmp/mapa/p0.png')
            if not g.evaluate("!!T.mapa.prueba.escan()"): break
        print(f,round(time.time()-t,1),'s →',g.evaluate("T.mapa.prueba.aviso()"),'· pared',g.evaluate("(()=>{const p=T.mapa.prueba.pared();return p&&[p.width,p.height]})()"),flush=True)
    for k in range(200):
        g.wait_for_timeout(600)
        if g.evaluate("T.mapa.prueba.zonas().length")>0: break
    Z=g.evaluate("T.mapa.prueba.zonas().map(z=>z.pts)"); print('zonas',len(Z)); g.wait_for_timeout(600); g.screenshot(path='/tmp/mapa/p1.png'); print(fil(g)[:8]); b.close()
J=json.load(open('/tmp/mapa/esc_cerca/obj.json'))
for n,q in J:
    q=np.array(q); m=min(float(np.mean([min(np.linalg.norm(np.array(z)*[1920,1080]-a,axis=1)) for a in q])) for z in Z) if len(q)<20 else 0; print(f'  {n:10s} error medio {m:.1f} px')
