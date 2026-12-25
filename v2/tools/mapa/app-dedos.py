import sys,time,json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
fil=lambda g:[e[:300] for e in g.er if e.startswith('ERR') or 'Mapping' in e or 'hader' in e or 'GL_' in e or e.startswith('error') and not any(k in e for k in('XNN','404','ERR_FAILED'))]
with sync_playwright() as p:
    b,g=abre2(p,vp=(860,412),movil=True,preset='Anémonas'); g.evaluate("T.openPanelAt('src');T.showSec('map')"); g.wait_for_timeout(900); c=g.context.new_cdp_session(g)
    def T(t,P): c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(P)]})
    def arrastra(A,B,n=8,ms=25):
        T('touchStart',A)
        for k in range(1,n+1): T('touchMove',[(a[0]+(q[0]-a[0])*k/n,a[1]+(q[1]-a[1])*k/n) for a,q in zip(A,B)]); g.wait_for_timeout(ms)
        T('touchEnd',[])
    R=lambda:g.evaluate("(()=>{const r=document.getElementById('gl').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()"); P=lambda i=0:g.evaluate("i=>{const q=T.mapa.prueba.zonas()[i],r=document.getElementById('gl').getBoundingClientRect();return q.pts.map(([x,y])=>[r.x+x*r.width,r.y+y*r.height])}",i)
    # dibujar con puntos
    g.click('#p-map >> text=Dibujar'); g.wait_for_timeout(500); r=R(); print('lienzo',[round(v) for v in r]); q=[(r[0]+r[2]*u,r[1]+r[3]*v) for u,v in [(.2,.25),(.5,.2),(.55,.6),(.3,.75)]]
    for a in q: arrastra([a],[(a[0]+1,a[1])],2); g.wait_for_timeout(120)
    g.screenshot(path='/tmp/mapa/r0.png'); arrastra([q[0]],[(q[0][0]+1,q[0][1]+1)],2); g.wait_for_timeout(400); print('zona dibujada, puntos',g.evaluate("T.mapa.prueba.zonas().map(z=>z.pts.length)"))
    # a mano alzada: un círculo
    import math; g.click('#mapbb >> text=A mano'); C=(r[0]+r[2]*.78,r[1]+r[3]*.5); T('touchStart',[(C[0]+50,C[1])])
    for k in range(1,60): T('touchMove',[(C[0]+50*math.cos(k/59*6.283),C[1]+50*math.sin(k/59*6.283))]); g.wait_for_timeout(6)
    T('touchEnd',[]); g.wait_for_timeout(400); print('tras el trazo',g.evaluate("T.mapa.prueba.zonas().map(z=>z.pts.length)")); g.click('#mapbb >> text=Listo'); g.wait_for_timeout(700); g.screenshot(path='/tmp/mapa/r1.png')
    # mantener y soltar; luego dos dedos: mover, girar y agrandar a la vez
    i=g.evaluate("T.mapa.prueba.zonas().findIndex(z=>z.pts.length===4)"); a=P(i); m=[sum(v[k] for v in a)/4 for k in (0,1)]; T('touchStart',[tuple(m)]); g.wait_for_timeout(1250); T('touchEnd',[]); g.wait_for_timeout(300); print('suelta tras mantener',g.evaluate("T.mapa.prueba.edi()"),'zona',i)
    A0=P(i); arrastra([(m[0]-30,m[1]),(m[0]+30,m[1])],[(m[0]-30,m[1]-18),(m[0]+48,m[1]+22)],10); g.wait_for_timeout(300); A1=P(i); ar=lambda Q:abs(sum(Q[k][0]*Q[(k+1)%4][1]-Q[(k+1)%4][0]*Q[k][1] for k in range(4)))/2; an=lambda Q:math.degrees(math.atan2(Q[1][1]-Q[0][1],Q[1][0]-Q[0][0])); print('dos dedos: tamaño ×%.2f, giro %.1f°'%(math.sqrt(ar(A1)/ar(A0)),an(A1)-an(A0))); g.screenshot(path='/tmp/mapa/r2.png')
    # esquina con el dedo, despacio: se mueve menos que el dedo
    E=P(i)[2]; T('touchStart',[tuple(E)]); g.wait_for_timeout(1200)
    for k in range(1,21): T('touchMove',[(E[0]+k,E[1])]); g.wait_for_timeout(60)
    T('touchEnd',[]); E2=P(i)[2]; print('esquina suelta despacio: dedo 20 px, esquina %.1f px'%(E2[0]-E[0]))
    g.click('#mapbb >> text=Deshacer'); g.wait_for_timeout(200); print('deshacer',round(P(i)[2][0]-E[0],1)); g.evaluate("document.querySelector('#mapbb button.on').click()"); g.wait_for_timeout(300)
    # quitar manteniendo la casilla, y recuperar
    n=g.evaluate("T.mapa.prueba.zonas().length"); bx=g.evaluate("(()=>{const e=document.querySelector('#mapzs button');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()"); T('touchStart',[tuple(bx)]); g.wait_for_timeout(1300); T('touchEnd',[]); g.wait_for_timeout(300); n1=g.evaluate("T.mapa.prueba.zonas().length"); g.evaluate("document.getElementById('lundob').click()"); g.wait_for_timeout(300); print('zonas',n,'→ quitada',n1,'→ deshecha',g.evaluate("T.mapa.prueba.zonas().length"))
    # proyecto
    g.evaluate("(async()=>{const s=await T.captureState();await T.projects.put({id:'pm',created:1,updated:1,name:'Pared',state:JSON.parse(JSON.stringify(s.st)),media:[],summary:'',thumb:null})})()"); g.wait_for_timeout(400); z=g.evaluate("JSON.stringify(T.mapa.prueba.zonas())"); g.evaluate("T.mapa.pon({zonas:[]})"); g.wait_for_timeout(300); v=g.evaluate("T.mapa.prueba.zonas().length"); g.evaluate("(async()=>{await T.openProject('pm')})()"); g.wait_for_timeout(2500); print('proyecto: vacío',v,'→ abierto',g.evaluate("T.mapa.prueba.zonas().length"),'igual',z==g.evaluate("JSON.stringify(T.mapa.prueba.zonas())"))
    # recarga: siguen ahí
    g.wait_for_timeout(500); g.reload(); g.wait_for_function('window.T'); g.wait_for_timeout(2500); print('tras recargar',g.evaluate("T.mapa.prueba.zonas().length"),'mapping activo',g.evaluate("T.mapa.activo()")); g.evaluate("T.hideStart&&T.hideStart()"); g.wait_for_timeout(1500); g.screenshot(path='/tmp/mapa/r3.png'); print(fil(g)[:8]); b.close()
