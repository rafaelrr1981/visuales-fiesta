# Al elegir un preset, la hoja pasa a la pestaña Preset; si está cerrada sigue cerrada, y plegada no se toca.
# Uso: python3 tools/pestana.py   (servidor en la raíz del repositorio, puerto 8780)
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'mapa')); from base import *
MAL=0
def ve(n,a,b):
    global MAL; MAL+=a!=b; print('bien' if a==b else 'MAL ',n,a if a==b else f'{a} (esperaba {b})')
EST="(()=>[document.querySelector('.secs button.on,.smenu button.on')?.dataset.sec,!document.getElementById('sheet').classList.contains('closed'),T.cur.name.split(' · ')[0],T.layers().length])()"
def toca(g,boton,fam,sub=None,largo=False):
    g.evaluate("b=>document.getElementById(b).click()",boton); g.wait_for_timeout(250)
    if boton=='pidx': pon(g,fam,largo and not sub)
    if boton=='pidx' and not sub and not largo and g.evaluate("!document.getElementById('pdrop').hidden"): g.evaluate("document.querySelector('#pdrop.sub .pdc:not(.on)').click()")   # la categoría abre su selector
    if sub: pon(g,sub,largo)
    g.wait_for_timeout(1300)
def pon(g,t,largo): g.evaluate("([t,l])=>{const b=[...document.querySelectorAll('#pdrop .pdc')].find(b=>b.textContent.includes(t));if(!l)return b.click();b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:9,clientY:9}));setTimeout(()=>b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})),700)}",[t,largo]); g.wait_for_timeout(900 if largo else 250)
Z=[dict(id=1,pts=[[.1,.1],[.45,.1],[.45,.5],[.1,.5]],que='esc'),dict(id=2,pts=[[.55,.1],[.9,.1],[.9,.5],[.55,.5]],que='esc')]
with sync_playwright() as p:
    for vp,m in(((412,860),True),((1280,720),False)):
        print('---',vp); b,g=abre2(p,vp=vp,movil=m,preset='Trazos')
        for s in('src','dmx','md','map','aj','proy'):
            g.evaluate("s=>{T.openPanelAt('pre');T.showSec(s)}",s); toca(g,'pidx','Anémonas' if s in('src','md','aj') else 'Trazos'); ve('galería desde '+s,g.evaluate(EST)[:2],['pre',True])
        g.evaluate("T.showSec('src')"); g.evaluate("document.getElementById('pbtn').click()"); g.wait_for_timeout(250); g.evaluate("document.querySelector('#pdrop .pdc:not(.on)').click()"); g.wait_for_timeout(900); ve('submenú desde IN',g.evaluate(EST)[:2],['pre',True])
        g.evaluate("T.showSec('src');document.getElementById('close').click()"); toca(g,'pidx','Anémonas'); ve('cerrada',g.evaluate(EST)[:2],['pre',False])
        g.evaluate("T.openPanelAt('src')"); n=g.evaluate(EST)[3]; toca(g,'pidx','Trazos',largo=True); ve('capa nueva',g.evaluate(EST),['pre',True,'Trazos',n+1])
        g.evaluate("Z=>{T.mapa.pon({on:true,zonas:Z});T.showSec('map')}",Z); g.wait_for_timeout(600); g.evaluate("T.mapa.prueba.elige(2)"); g.wait_for_timeout(300); g.evaluate("document.getElementById('mapsel').click()"); g.wait_for_timeout(300); pon(g,'Anémonas',False)
        if g.evaluate("!document.getElementById('pdrop').hidden"): g.evaluate("document.querySelector('#pdrop .pdc').click()")
        g.wait_for_timeout(2500); ve('preset de una zona',g.evaluate(EST)[:3]+[g.evaluate("T.activa().mcP")],['pre',True,'Anémonas','mapa'])
        g.evaluate("T.showSec('map')"); g.wait_for_timeout(400); g.evaluate("document.getElementById('asa').click()"); g.wait_for_timeout(400); toca(g,'pidx','Trazos'); ve('plegada',g.evaluate(EST)[:2],['map',False])
        print([e[:200] for e in g.er if e.startswith('ERR')]); b.close()
print('fallos:',MAL)
