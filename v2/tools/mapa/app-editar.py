# Lo que se hace con los dedos sobre las zonas: elegir, mover, agrandar, girar, deformar, sumar, unir, separar, deshacer. --h apaisado, --pc portátil
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
Z='''(()=>{const c=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];return {v:2,on:true,asp:16/9,zonas:[c(.08,.2,.17,.34),c(.33,.12,.14,.26),c(.58,.28,.22,.44),c(.33,.55,.17,.34),[[.86,.1],[.95,.3],[.9,.45],[.82,.3]]].map((pts,i)=>({id:i+1,pts,que:'esc',on:true})),pres:[],pared:null}})()'''
fil=lambda g:[e[:300] for e in g.er if e.startswith('ERR') or 'Mapping' in e or 'hader' in e or 'GL_' in e or e.startswith('error') and not any(k in e for k in('XNN','404','ERR_FAILED'))]
M='h' if '--h' in sys.argv else 'pc' if '--pc' in sys.argv else 'v'; vp={'v':(412,860),'h':(860,412),'pc':(1366,768)}[M]; mal=0
def di(t,ok,x=''):
    global mal; mal+=not ok; print('OK ' if ok else 'MAL',t,x)
with sync_playwright() as p:
    b,g=abre2(p,vp=vp,movil=M!='pc',preset='Trazos'); g.evaluate("m=>{T.mapa.pon(eval(m));T.openPanelAt('src');T.showSec('map')}",Z); g.wait_for_timeout(700)
    if M=='v': g.click('#close'); g.wait_for_timeout(400)
    Q=lambda id:g.evaluate("i=>{const q=T.mapa.prueba.zonas().find(q=>q.id===i),r=document.getElementById('gl').getBoundingClientRect();return q&&q.pts.map(([x,y])=>[r.x+x*r.width,r.y+y*r.height])}",id)
    F=lambda id:g.evaluate("i=>{const q=T.mapa.prueba.zonas().find(q=>q.id===i),r=document.getElementById('gl').getBoundingClientRect();return q.q.map(([x,y])=>[r.x+x*r.width,r.y+y*r.height])}",id)
    G=lambda:g.evaluate("T.mapa.prueba.zonas().map(q=>[q.id,q.g]).sort((a,b)=>a[0]-b[0]).map(q=>q[1])"); sel=lambda:g.evaluate("T.mapa.prueba.sel()"); c=lambda P:[sum(q[k] for q in P)/len(P) for k in (0,1)]
    def tap(x,y,ms=50): g.mouse.move(x,y); g.mouse.down(); g.wait_for_timeout(ms); g.mouse.up(); g.wait_for_timeout(250)
    def tira(a,b,ms=0,n=6): g.mouse.move(*a); g.mouse.down(); g.wait_for_timeout(ms); g.mouse.move(*b,steps=n); g.mouse.up(); g.wait_for_timeout(200)
    fondo=g.evaluate("(()=>{const r=document.getElementById('gl').getBoundingClientRect();return innerWidth<innerHeight?[r.x+r.width*.53,r.y-70]:[r.x+r.width*.53,r.y+r.height*.06]})()")
    A=Q(3); tira(c(A),[c(A)[0]+20,c(A)[1]+10]); di('arrastrar una zona sin elegir no la mueve',Q(3)==A)
    tap(*c(A)); di('tocar elige',sel()==3); tira(c(A),[c(A)[0]-18,c(A)[1]+12]); B=Q(3); d=[round(B[0][k]-A[0][k]) for k in (0,1)]; di('arrastrar la elegida la mueve',abs(d[0]+18)<9 and abs(d[1]-12)<9,d)
    A=Q(3); tira(A[2],[A[2][0]+20,A[2][1]+18]); B=Q(3); di('esquina: agranda con la contraria quieta',abs(B[0][0]-A[0][0])<1 and B[1][0]-B[0][0]>A[1][0]-A[0][0]+6)
    A=Q(3); tira(A[1],[A[1][0]+16,A[1][1]-14],1200); B=Q(3); di('mantener una esquina: solo se mueve ella',abs(B[1][0]-A[1][0])>6 and all(abs(B[i][k]-A[i][k])<.6 for i in (0,2,3) for k in (0,1)),'suelta '+str(g.evaluate("T.mapa.prueba.suelta()")))
    tap(*c(Q(3))); A=Q(3); g.mouse.move(*c(A)); g.mouse.down(); g.wait_for_timeout(1200); g.mouse.up(); g.wait_for_timeout(200); di('mantener la zona: empieza a sumar',g.evaluate("T.mapa.prueba.grupo()")==[3] and sel()==0)
    tap(*c(Q(1))); tap(*c(Q(5))); tap(*c(Q(4))); tap(*c(Q(4))); di('tocar suma y quita',sorted(g.evaluate("T.mapa.prueba.grupo()"))==[1,3,5]); tap(*fondo); g.wait_for_timeout(300); di('el fondo une',G()==[3,2,3,4,3] and sel()==3,G())
    if M=='v' and g.evaluate("!document.getElementById('sheet').classList.contains('closed')"): g.click('#close'); g.wait_for_timeout(300)
    A=[Q(1),Q(3),Q(5)]; a=c(Q(3)); tira(a,[a[0]-10,a[1]+14]); B=[Q(1),Q(3),Q(5)]; D=[[round(y[0][k]-x[0][k],1) for k in (0,1)] for x,y in zip(A,B)]; di('la zona unida se mueve entera',D[0]==D[1]==D[2] and D[0][1]>4,D)
    f=F(3); A=[Q(1),Q(3)]; tira(f[2],[f[2][0]-14,f[2][1]-16],1200); B=[Q(1),Q(3)]; di('esquina del grupo mantenida: se deforma todo en perspectiva',abs(B[1][2][1]-A[1][2][1])>4 and abs(F(3)[0][0]-f[0][0])<1)
    g.evaluate("[...document.querySelectorAll('#mapbb button,#p-map button')].filter(b=>b.textContent==='Separar').at(-1).click()"); g.wait_for_timeout(300); di('separar',G()==[1,2,3,4,5],G())
    g.evaluate("document.getElementById('mapsvg').focus()"); 
    for _ in range(4): g.keyboard.press('Control+z'); g.wait_for_timeout(120)
    di('deshacer cuatro veces: vuelve a antes de unir',G()==[1,2,3,4,5],G()); tap(*c(Q(2))); n=len(G()); g.evaluate("[...document.querySelectorAll('#mapbb button,#p-map button')].filter(b=>b.textContent==='Duplicar').at(-1).click()"); g.wait_for_timeout(400); di('duplicar',len(G())==n+1 and sel()==6,sel()); g.keyboard.press('Delete') if g.evaluate("(document.getElementById('mapsvg').focus(),1)") else 0; g.wait_for_timeout(200); di('quitar',len(G())==n)
    tap(*c(Q(2))); tap(*fondo); di('tocar el fondo la suelta',sel()==0)
    if M=='v': g.click('#mapbb >> text=Listo'); g.wait_for_timeout(300); di('Listo: fuera guías y barra',g.evaluate("!T.mapa.visible()&&document.getElementById('mapedit').hidden&&document.getElementById('mapbar').hidden"))
    di('sin errores',not fil(g),fil(g)[:4]); print('FALLOS',mal); b.close()
