# Multi con amigos de mentira: cuatro vídeos pintados por código hacen de cámaras de amigos. Uso: python3 tools/multi/prueba.py [carpeta para las capturas]
# (servidor en la raíz del repositorio, puerto 8780). Los amigos de verdad, con PeerJS: tools/multi/amigos.py
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','mapa')); from base import *
SAL=sys.argv[1] if len(sys.argv)>1 else '/tmp/multi'; os.makedirs(SAL,exist_ok=True); MAL=0
def ve(n,ok,x=''):
    global MAL; MAL+=not ok; print('bien' if ok else 'MAL ',n,x)
AMIGOS="""n=>{window.__am=[];for(let i=0;i<n;i++){const c=document.createElement('canvas');c.width=640;c.height=360;const x=c.getContext('2d'),q={vel:.6+i*.5,on:true};window.__am.push(q);
 const pinta=()=>{const t=performance.now()/1000*q.vel;x.fillStyle=`hsl(${i*90} 60% 12%)`;x.fillRect(0,0,640,360);for(let k=0;k<3;k++){const X=140+k*180+30*Math.sin(t*2+k),Y=150+16*Math.sin(t*4+k);x.fillStyle=`hsl(${i*90+k*20} 70% 62%)`;x.beginPath();x.ellipse(X,Y-60,30,38,0,0,7);x.fill();x.fillRect(X-38,Y-18,76,140);x.save();x.translate(X-38,Y-10);x.rotate(1.2+Math.sin(t*3+k));x.fillRect(0,0,16,100);x.restore();x.save();x.translate(X+38,Y-10);x.rotate(-1.2-Math.sin(t*3+k));x.fillRect(-16,0,16,100);x.restore()}x.fillStyle='#fff';x.font='bold 90px sans-serif';x.fillText(String.fromCharCode(65+i),20,340)};
 pinta();setInterval(()=>q.on&&pinta(),50);const a=T.RC.camOf('amigo'+i,{name:['Ana','Beto','Carla','Dani','Eva'][i]});a.stream=c.captureStream(20);a.el.srcObject=a.stream;a.el.play();a.on=true}T.RC.emit()}"""
VISTA="(()=>{const c=document.createElement('canvas');c.width=64;c.height=36;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(document.querySelector('canvas'),0,0,64,36);const d=x.getImageData(0,0,64,36).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];return s/64/36/3})()"
if __name__=='__main__':
    with sync_playwright() as p:
        for vp,m in(((412,860),True),((1280,720),False)):
            print('---',vp); b,g=abre2(p,vp=vp,movil=m,preset='Trazos'); E=lambda x,*a:g.evaluate(x,*a)
            E("T.openPanelAt('multi')"); g.wait_for_timeout(500); g.screenshot(path=f'{SAL}/{vp[0]}-0.png')
            ve('pestaña abierta',E("document.getElementById('p-multi').classList.contains('on')")); ve('Ajustes en ☰',E("!!document.querySelector('#smenulist [data-sec=aj]')&&!document.querySelector('.secs [data-sec=aj]')"))
            E(AMIGOS,4); g.wait_for_function("T.layers().filter(L=>L.ctx?.input?.type==='remote').length===4",timeout=60000); g.wait_for_timeout(1200); g.screenshot(path=f'{SAL}/{vp[0]}-1.png')
            ve('cuatro casillas',E("document.querySelectorAll('.muc').length")==4); E("document.getElementById('muon').click();Object.assign(T.multi.M.o,{seg:3,paso:0,compas:false});T.multi.pinta()"); g.wait_for_timeout(2500)
            v=[]; t0=E("performance.now()")
            for _ in range(60):
                v.append(E("[T.multi.M.act,T.multi.M.n,T.multi.M.p]")); g.wait_for_timeout(400)
            s=[x[0] for i,x in enumerate(v) if i==0 or x[1]!=v[i-1][1]]; ve('cambia de cámara',len(s)>3,s); ve('nunca la misma seguida',all(a!=b for a,b in zip(s,s[1:]))); ve('en directo solo una',E("[...T.RC.live].length")==1,E("[...T.RC.live]")); ve('se ve algo',E("window.__perf?.fps")!=None,E("window.__perf"))
            g.screenshot(path=f'{SAL}/{vp[0]}-2.png')
            E("document.querySelector('#p-multi .btns:nth-of-type(1) button:nth-child(3)').click()"); g.wait_for_timeout(300); ve('todas las capas',E("document.querySelectorAll('.muf').length")==1); E("document.querySelectorAll('.muf button')[1].click()"); g.wait_for_timeout(1500); ve('capa fija detrás',E("T.layers().find(L=>L.kind==='main').muF")=='det'); g.screenshot(path=f'{SAL}/{vp[0]}-3.png'); E("document.querySelectorAll('.muf button')[0].click()")
            print([e[:260] for e in g.er][:12]); b.close()
    print('fallos:',MAL)
