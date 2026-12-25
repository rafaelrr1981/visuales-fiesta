import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
fil=lambda g:[e[:300] for e in g.er if e.startswith('ERR') or 'Mapping' in e or 'hader' in e or 'GL_' in e or e.startswith('error') and not any(k in e for k in('XNN','404','ERR_FAILED'))]
H='--h' in sys.argv; vp=(860,412) if H else (412,860)
with sync_playwright() as p:
    b,g=abre2(p,vp=vp,movil=True,preset='Trazos'); g.evaluate("T.openPanelAt('src');T.showSec('map')"); g.wait_for_timeout(900); g.screenshot(path='/tmp/mapa/m0.png')
    g.click('#p-map >> text=Cuadro'); g.wait_for_timeout(1500); g.screenshot(path='/tmp/mapa/m1.png'); print('zonas',g.evaluate("JSON.stringify(T.mapa.prueba.zonas())")[:260],'edita',g.evaluate("T.mapa.prueba.edi()"))
    r=g.evaluate("(()=>{const r=document.getElementById('gl').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()"); print('lienzo',r,g.evaluate("[document.getElementById('gl').width,document.getElementById('gl').height]"))
    P=lambda i=0:g.evaluate("i=>{const q=T.mapa.prueba.zonas()[i],r=document.getElementById('gl').getBoundingClientRect();return q.pts.map(([x,y])=>[r.x+x*r.width,r.y+y*r.height])}",i)
    M=g.mouse; Q=P(); c=[sum(q[0] for q in Q)/4,sum(q[1] for q in Q)/4]
    M.move(*c); M.down(); M.move(c[0]-20,c[1]+15,steps=5); M.up(); g.wait_for_timeout(200); R=P(); print('mover',[round(R[0][k]-Q[0][k],1) for k in (0,1)])
    Q=P(); M.move(*Q[2]); M.down(); M.move(Q[2][0]+24,Q[2][1]+18,steps=6); M.up(); g.wait_for_timeout(200); R=P(); print('escalar por una esquina: opuesta quieta',[round(R[0][k]-Q[0][k],1) for k in (0,1)],'lado',round(R[1][0]-R[0][0]),'antes',round(Q[1][0]-Q[0][0]))
    Q=P(); M.move(*Q[1]); M.down(); g.wait_for_timeout(500); g.screenshot(path='/tmp/mapa/m2.png'); g.wait_for_timeout(700); print('esquina suelta',g.evaluate("T.mapa.prueba.suelta()")); M.move(Q[1][0]+22,Q[1][1]-14,steps=6); M.up(); g.wait_for_timeout(200); R=P(); print('deforma',[[round(R[i][k]-Q[i][k],1) for k in (0,1)] for i in range(4)]); g.wait_for_timeout(500); g.screenshot(path='/tmp/mapa/m3.png')
    print('barra',g.evaluate("document.getElementById('mapbar').innerText")); g.click('#mapbb >> text=Listo'); g.wait_for_timeout(1500); g.screenshot(path='/tmp/mapa/m4.png'); print('edita',g.evaluate("T.mapa.prueba.edi()"))
    # mantener encima de los visuales para volver a soltarla
    if not H: g.evaluate("document.getElementById('mapasa').click()"); g.wait_for_timeout(400)
    Q=P(); c=[sum(q[0] for q in Q)/4,sum(q[1] for q in Q)/4]; M.move(*c); M.down(); g.wait_for_timeout(1200); print('tras mantener: edita',g.evaluate("T.mapa.prueba.edi()")); M.move(c[0]+15,c[1],steps=4); M.up(); R=P(); print('y arrastra sin soltar',round(R[0][0]-Q[0][0],1))
    print(fil(g)[:8]); b.close()
