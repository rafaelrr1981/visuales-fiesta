import sys,io; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
from PIL import Image
import numpy as np
fil=lambda g:[e[:230] for e in g.er if not any(k in e for k in('performance','too many','ERR_FAILED','OpenGL error','eedback','XNN','NORM_RECT','404','selfie_multi'))]
def foto(g,n): im=Image.open(io.BytesIO(g.screenshot(path=f'/tmp/dmx/{n}.png'))).convert('L'); return np.asarray(im).astype(float)
with sync_playwright() as p:
    b,g=abre2(p,vp=(824,384) if '--h' in sys.argv else (384,824),preset=None); g.evaluate("async()=>{const i=T.all().findIndex(p=>p.name.startsWith('Filamentos'));T.selectPreset(i)}"); g.evaluate("T.openPanelAt('src')"); g.wait_for_timeout(600); g.screenshot(path='/tmp/dmx/g0.png')
    print('fuentes:',g.evaluate("[...document.querySelectorAll('#p-src2 .srcg button')].map(b=>b.textContent)"))
    g.evaluate("T.showSec('md')"); g.wait_for_timeout(500); g.screenshot(path='/tmp/dmx/g1.png'); print('secciones',g.evaluate("[...document.querySelectorAll('#p-md .lrh span')].map(b=>b.textContent)"))
    g.click('#gtab >> text=Solo en la gente'); 
    for k in range(45):
        g.wait_for_timeout(700)
        if g.evaluate("!!T.layers().find(l=>l.kind==='main').maskTex"): break
    print(g.evaluate("document.getElementById('gtest')?.textContent"),'máscara a los',round(.7*(k+1),1),'s'); g.wait_for_timeout(1500); A=foto(g,'g2'); g.click('#gtab >> text=Invertir'); g.wait_for_timeout(1800); B=foto(g,'g3'); g.click('#gtab >> text=/^La imagen$/'); g.wait_for_timeout(1500); C=foto(g,'g4')
    z=lambda a:(round(a[620:800,20:120].mean(),1),round(a[90:170,10:110].mean(),1)); print('luz (cuerpo, fondo): solo gente',z(A),' invertido',z(B),' invertido + imagen',z(C))
    print(fil(g)[:5]); g.er.clear()
    g.click('#gtab >> text=/^Bailarines$/'); g.wait_for_timeout(9000); g.screenshot(path='/tmp/dmx/g5.png'); print('bailarines: máscara',g.evaluate("!!T.layers().find(l=>l.kind==='main').maskTex"),fil(g)[:3]); g.er.clear()
    g.evaluate("document.querySelector('#gtab .gtp').scrollIntoView()"); g.wait_for_timeout(400); g.screenshot(path='/tmp/dmx/g6.png'); g.click('#gtab .gtp button >> nth=2'); g.wait_for_timeout(700); g.screenshot(path='/tmp/dmx/g7.png'); print('Esqueletos:',g.evaluate("document.querySelectorAll('#pdrop .pdc').length")); g.click('#pdrop .pdx')
    print(g.evaluate("(async()=>{const s=(await T.captureState()).st;return JSON.stringify([s.esc,s.layers])})()")[:300]); g.evaluate("T.openPanelAt('src')"); g.wait_for_timeout(300); g.screenshot(path='/tmp/dmx/g8.png'); g.click('#p-src2 >> text=Gente bailando'); g.wait_for_timeout(300); print('va a Gente:',g.evaluate("document.querySelector('.secs .on').textContent")); print(fil(g)[:5]); b.close()
L=[Image.open(f'/tmp/dmx/g{i}.png') for i in range(8)]; w,h=L[0].size; c=4 if w<h else 2; o=Image.new('RGB',(c*(w+4),(8//c)*(h+4)),(60,60,60)); [o.paste(i,((k%c)*(w+4),(k//c)*(h+4))) for k,i in enumerate(L)]; o.save('/tmp/dmx/g.png')
