# «Dentro» de la app: los quince presets, el desplegable, los mandos que salen y lo que pasa al quitarlo. Uso: python3 v2/tools/doble/dentro.py [carpeta de capturas]   (servidor en la raíz, puerto 8780)
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../mapa')); from base import *
MAL=0; OUT=sys.argv[1] if len(sys.argv)>1 else None
def ve(n,ok,x=''):
    global MAL; MAL+=not ok; print('bien' if ok else 'MAL ',n,x)
VIS="[...document.querySelectorAll('#p-dl .kbox [data-k]')].filter(e=>e.offsetParent!==null||!e.closest('[hidden],.hide')).map(e=>e.dataset.k)"
LUZ="(async()=>{const c=document.getElementById('gl');await new Promise(r=>requestAnimationFrame(r));const d=document.createElement('canvas');d.width=96;d.height=96;const x=d.getContext('2d');await new Promise(r=>requestAnimationFrame(()=>{x.drawImage(c,0,0,96,96);r()}));const p=x.getImageData(0,0,96,96).data;let s=0,n=0;for(let i=0;i<p.length;i+=4){const l=(p[i]+p[i+1]+p[i+2])/3;s+=l;n+=l>40}return[+(s/9216).toFixed(1),n]})()"
with sync_playwright() as p:
    for vp,m in(((412,860),True),((1280,720),False)):
        print('---',vp); b,g=abre2(p,vp=vp,movil=m,preset='Doble · Huella'); g.wait_for_timeout(2500)
        N=g.evaluate("T.all().filter(q=>q.dlDen).map(q=>q.name)"); ve('los presets',len(N)==17,len(N))
        for n in(N if m else N[:3]):
            g.evaluate("n=>T.selectPreset(T.all().findIndex(q=>q.name===n))",n); g.wait_for_timeout(1800); l=g.evaluate(LUZ); ve(n,l[1]>200,l)
            if OUT: g.screenshot(path=f'{OUT}/{"m" if m else "e"}-{n.split(" · ")[1]}.png')
        g.evaluate("T.openPanelAt('pre')"); g.wait_for_timeout(900); t=g.evaluate("[...document.querySelectorAll('#p-dl .dd')].filter(d=>d.offsetParent).map(d=>d.innerText.replace(/\\n/g,' '))"); ve('fichas',any('Dentro' in x for x in t),t)
        if OUT: g.screenshot(path=f'{OUT}/{"m" if m else "e"}-panel.png')
        k=g.evaluate(VIS); ve('mandos con Dentro','dlDenA' in k,len(k))
        for v,q in((0,False),(5,True),(16,True)):
            g.evaluate("v=>[...document.getElementById('dldens').children].filter(x=>!x.id)[v].click()",v); g.wait_for_timeout(1500); a=g.evaluate("[T.cur.dlDen,[...document.querySelectorAll('#p-dl [data-k=dlDenA]')].some(e=>getComputedStyle(e).display!=='none'&&e.closest('.lr').offsetParent)]"); ve(f'botón {v}',a==[v,q],a)
        g.evaluate("T.cur.dlEsc=8;T.sync&&T.sync()"); g.wait_for_timeout(1500); print([e[:200] for e in g.er if e.startswith('ERR')]); ve('sin errores',not [e for e in g.er if e.startswith('ERR')]); b.close()
print('fallos:',MAL)
