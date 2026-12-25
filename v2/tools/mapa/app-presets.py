import sys,time,json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
fil=lambda g:[e[:300] for e in g.er if e.startswith('ERR') or 'Mapping' in e or 'hader' in e or 'GL_' in e or e.startswith('error') and not any(k in e for k in('XNN','404','ERR_FAILED'))]
J=json.load(open('/tmp/mapa/esc_cerca/obj.json')); Z=[dict(id=i+1,pts=[[x/1920,y/1080] for x,y in (q if len(q)<20 else q[::4])],que='esc',par=False) for i,(n,q) in enumerate(J)]
with sync_playwright() as p:
    b,g=abre2(p,vp=(1280,720),movil=False,preset='Anémonas'); g.evaluate("Z=>{T.mapa.pon({on:true,zonas:Z,luz:{modo:'viaja',ancho:6,vel:.7,br:1.2}})}",Z); g.evaluate("T.openPanelAt('src');T.showSec('map')"); g.wait_for_timeout(1500)
    def pre(zona,fam,sub):
        g.evaluate("T.showSec('map')"); g.wait_for_timeout(200); g.evaluate('z=>T.mapa.prueba.elige(z)',zona); g.wait_for_timeout(200); g.click('#mapsel'); g.wait_for_timeout(500)
        if g.evaluate("!document.getElementById('pdrop').hidden"): pass
        else: g.click('#p-map .mappre .mas'); g.wait_for_timeout(400)
        print('título:',g.evaluate("document.querySelector('#pdrop .pdt')?.textContent")); g.evaluate("f=>[...document.querySelectorAll('#pdrop .pdc')].find(b=>b.textContent.includes(f)).click()",fam); g.wait_for_timeout(400)
        if g.evaluate("!document.getElementById('pdrop').hidden"): g.evaluate("f=>([...document.querySelectorAll('#pdrop .pdc')].find(b=>b.textContent.includes(f))||document.querySelector('#pdrop .pdc')).click()",sub)
        g.wait_for_timeout(1500); print(zona,g.evaluate("JSON.stringify(T.mapa.M.cfg.pres.map(p=>p.cur.name))"),'capas',g.evaluate("T.layers().map(l=>l.kind+(l.mcP||''))"))
    pre(3,'Trazos','Circuito'); pre(4,'Pixel 2',''); pre(6,'Filamentos',''); g.wait_for_timeout(1200)
    # la puerta y la zona 1, encajadas
    g.evaluate("T.showSec('map')"); g.evaluate('T.mapa.prueba.elige(1)'); g.click('#p-map >> text=Encajar'); g.wait_for_timeout(600)
    print('preset principal sigue siendo',g.evaluate("T.mainCur().name"),'activa',g.evaluate("T.activa().id")); g.evaluate("document.getElementById('close').click()"); g.wait_for_timeout(1800); im=[]
    for i,(m,r) in enumerate([('viaja','no'),('traza','golpe'),('barre','banda'),('golpe','turno')]):
        g.evaluate("([m,r])=>{const c=T.mapa.M.cfg;for(const q of c.zonas){q.bor=true;q.luz.modo=m}c.ritmo=r}",[m,r]); g.wait_for_timeout(1300); g.screenshot(path=f'/tmp/mapa/q{i}.png')
    print('fps',g.evaluate("document.getElementById('fps').textContent")); print(fil(g)[:8]); b.close()
