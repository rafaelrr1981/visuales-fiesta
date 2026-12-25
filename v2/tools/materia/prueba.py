# Materia dentro de Visuales: qué se ve según de dónde venga la escena. Uso: python3 tools/materia/prueba.py   (servidor en la raíz del repositorio, puerto 8780)
import sys,os,json; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../mapa')); from base import *
D=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../materia/tools/pruebas/datos'))+'/'; INI="try{localStorage.setItem('vf2.autoQ','false');localStorage.setItem('vf2.quality','0.6')}catch{}"; MAL=0
EST="(()=>{const m=__R().mate;return {esc:Math.round(T.cur.mtEsc),id:T.cur.mtId,e:m?.puesta?.e,pid:m?.puesta?.id||'',tipo:m?.pu?.viva.tipo,n:m?.pu?.M.n||0,fichas:document.querySelectorAll('#mtmias .tx').length,gl:m?.gl.getError(),haz:!!m?.ocupado}})()"
LUZ="new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const c=document.getElementById('gl'),x=Object.assign(document.createElement('canvas'),{width:48,height:84}).getContext('2d');x.drawImage(c,0,0,48,84);const d=x.getImageData(0,0,48,84).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];r(s/(48*84*3))})))"
def ve(g,t,**k):
    global MAL
    for _ in range(40):
        e=g.evaluate(EST); l=g.evaluate(LUZ); bien=l>4 and not e['gl'] and all((v(e[q]) if callable(v) else e[q]==v) for q,v in k.items())
        if bien: break
        g.wait_for_timeout(500)
    MAL+=not bien; print('bien' if bien else 'MAL ',t,'' if bien else [e,round(l,1)],flush=True); return e
def pre(g,n): g.evaluate("n=>{T.selectPreset(T.all().findIndex(p=>p.name===n));if(T.cur.view==='mate')T.cur.mtN=100}",n)
def entra(g,t): g.evaluate("t=>{T.showSec('src');[...document.querySelectorAll('#p-src2 .srcg button')].find(b=>b.textContent===t).click();T.showSec('pre')}",t)
def ficha(g,t): g.evaluate("t=>[...document.querySelectorAll('#mtmias .tcard')].find(b=>b.textContent.startsWith(t)).click()",t)
with sync_playwright() as p:
    for vp,m in(((412,860),True),((1000,600),False)):
        print('---',vp); b,g=abre2(p,vp=vp,movil=m,ini=INI,preset='Trazos'); g.set_default_timeout(120000); g.evaluate("T.openPanelAt('pre')")
        pre(g,'Materia · Polvo'); ve(g,'sin nada, un ejemplo',e=1); pre(g,'Trazos · Circuito'); entra(g,'Cámara frontal'); g.wait_for_timeout(1500); g.evaluate("__R().mate.pu.cierra();__R().mate=null"); pre(g,'Materia · Polvo'); ve(g,'cámara encendida antes',e=3,tipo='cam')
        entra(g,'Gente bailando'); ve(g,'gente bailando',e=3,tipo='tex')
        g.set_input_files('#mtfile',D+'viva/bosque0.jpg'); f=ve(g,'foto',e=4,tipo='foto',fichas=1,haz=False)['pid']; pre(g,'Materia · Brasas'); ve(g,'otro aspecto, la misma foto',pid=f); pre(g,'Trazos · Circuito'); g.wait_for_timeout(400); pre(g,'Materia · Fiel'); ve(g,'tras otra familia, la misma foto',pid=f)
        g.set_input_files('#mtfile3',D+'gs.ply'); a=ve(g,'archivo 3D',e=4,tipo='',fichas=2,haz=False,pid=lambda v:v!=f)['pid']; ficha(g,'Foto'); ve(g,'vuelve a la foto',pid=f); ficha(g,'Lo de IN'); ve(g,'lo de IN',e=3)
        q=g.evaluate("(T.selectPreset(T.all().findIndex(p=>p.name==='Trazos · Circuito')),T.selectPreset(T.all().findIndex(p=>p.name==='Materia · Arena')),T.cur.mtN=100,T.captureState().then(r=>r.st.cur.mtEsc))"); MAL+=q!=3; print('bien' if q==3 else 'MAL ','el proyecto guarda la escena',q)
        ficha(g,'Foto'); ve(g,'foto otra vez',pid=f); g.evaluate("document.querySelector('#mtmias .on .tx').click()"); ve(g,'borrada',fichas=1,pid=a); g.evaluate("document.getElementById('lundob').click()"); ve(g,'deshecho',fichas=2,pid=f)
        g.set_input_files('#mtfile',D+'viva/iglesia0.jpg'); g.evaluate("document.getElementById('mtno').click()"); g.wait_for_timeout(4000); ve(g,'cancelada',fichas=2,haz=False)
        pre(g,'Trazos · Circuito'); g.wait_for_timeout(500); g.evaluate("__R().mem.L.get('mate').t-=60000"); g.wait_for_timeout(6500); s=g.evaluate("!__R().mate"); MAL+=not s; print('bien' if s else 'MAL ','suelta su memoria'); pre(g,'Materia · Trazos'); ve(g,'y vuelve',pid=f)
        er=[e[:200] for e in g.er if e.startswith('ERR') or 'Materia' in e]; MAL+=len(er); print(er); b.close()
print('fallos:',MAL)
