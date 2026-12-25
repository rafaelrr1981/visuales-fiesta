import sys,io,json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
from PIL import Image
import numpy as np
fil=lambda g:[e[:220] for e in g.er if e.startswith('ERR') or 'Mapping' in e or 'hader' in e or 'GL_' in e or 'falla' in e]
with sync_playwright() as p:
    b,g=abre2(p,vp=(860,412),movil=True,preset=None); g.evaluate("T.openPanelAt('src');T.showSec('md')"); g.wait_for_timeout(400); g.evaluate("[...document.querySelectorAll('#gtab button')].find(b=>/C.mara/.test(b.textContent)).click()"); g.wait_for_timeout(2500); g.evaluate("document.getElementById('close').click()")
    L=['Motion Detect · Aura','Neón escaneado','Nube · Hielo','Cara · Esqueletos neón','Pixel 2 · Mosaico','Filamentos','Partículas','Multicámara','Rayos X · Lente','Mundo','Foto 3D','Pálpito','Mesa · Cebra','Circuito','Materia','IA']
    for n in L:
        i=g.evaluate("n=>{const i=T.all().findIndex(p=>p.name.startsWith(n));if(i>=0)T.selectPreset(i);return i>=0?T.all()[i].name:null}",n)
        if not i: print(n,'no está'); continue
        o=[]
        for on in (0,1):
            g.evaluate("on=>T.mapa.pon({on:!!on,fuera:'neg',luz:{modo:'no'},zonas:[{id:1,pts:[[.3,.25],[.7,.25],[.7,.75],[.3,.75]]}]})",on); g.wait_for_timeout(3600 if not on else 1500); im=np.asarray(Image.open(io.BytesIO(g.screenshot())).convert('L')).astype(float); r=g.evaluate("(()=>{const r=document.getElementById('gl').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()"); q=lambda u0,v0,u1,v1: im[int(max(0,r[1]+v0*r[3])):int(r[1]+v1*r[3]),int(max(0,r[0]+u0*r[2])):int(r[0]+u1*r[2])]; o.append((q(.32,.28,.68,.72).mean(),q(.05,.35,.27,.95).mean()))
        print(f'{i:30s} apagado: dentro {o[0][0]:6.1f} fuera {o[0][1]:6.1f} · encendido: dentro {o[1][0]:6.1f} fuera {o[1][1]:5.1f}',flush=True)
    print(fil(g)[:8]); b.close()
