"""Paseos difíciles: con muy poca luz (ruido, movimiento y compresión), con un corte en medio y reintento de los que fallaron con otra versión.
oscuro.py [poca] [corte] [viejos] [imagen]"""
from comun import *
import numpy as np, cv2
from playwright.sync_api import sync_playwright
Q=sys.argv[1:] or ['poca','corte','viejos','imagen']
def osc(sal, luz, fot, mov):
    if os.path.exists(sal): return
    r=np.random.default_rng(3); v=cv2.VideoCapture(DATOS+'paseo_a.mp4'); p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1280x720','-r','8','-i','-','-c:v','libx264','-b:v','4M','-pix_fmt','yuv420p',sal],stdin=subprocess.PIPE)
    while True:
        ok,a=v.read()
        if not ok: break
        x=(cv2.resize(a,(1280,720),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255)**2.2; k=np.zeros((mov,mov),np.float32); k[mov//2]=1/mov; x=cv2.filter2D(x,-1,k)
        y=cv2.GaussianBlur(np.clip((r.poisson(x*fot)+r.normal(0,1.6,x.shape))/fot,0,1).astype(np.float32),(0,0),1.1); p.stdin.write((np.clip(y*luz,0,1)**(1/2.2)*255+.5).astype('u1').tobytes())
    p.stdin.close(); p.wait()
osc(DATOS+'oscuro.mp4',.04,25,5)
if 'corte' in Q and not os.path.exists(DATOS+'corte.mp4'):   # 6 s de la iglesia y, de golpe, 13,5 s del ánfora: tiene que salir el tramo largo (hace falta prepara.py i)
    subprocess.run(['ffmpeg','-v','error','-y','-i',DATOS+'paseo_i.mp4','-i',DATOS+'paseo_a.mp4','-filter_complex','[0:v]trim=0:6,setpts=PTS-STARTPTS[a];[1:v]trim=4:17.5,setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1','-crf','18','-pix_fmt','yuv420p',DATOS+'corte.mp4'],check=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=A)
    def abre(n=9):
        c=b.new_context(viewport={'width':412,'height':915},has_touch=True,is_mobile=True); g=c.new_page(); g.set_default_timeout(900000); g.on('pageerror',lambda e:print('ERR',str(e)[:700])); g.goto(WEB+f'materia/?prueba&claves={n}'); g.wait_for_function('window.MT && MT.M.n'); g.evaluate(BAJO); g.click('#p-sin'); g.wait_for_timeout(900); return g
    def haz(g,f,foto): g.evaluate('()=>MT.parar(true)'); g.set_input_files('#fpas',f); g.wait_for_function('!!MT.pas()'); g.wait_for_function('!MT.pas()'); print(g.evaluate('MT.informe(MT.mias()[0])')); d=g.evaluate('({est:MT.mias()[0].est||"",...MT.mias()[0].dat})'); g.evaluate('()=>MT.parar(false)'); g.evaluate("MT.materia('fiel')"); quieto(g,14); g.screenshot(path=f'/tmp/paseo/{foto}.png'); return d
    if 'poca' in Q: g=abre(20); d=haz(g,DATOS+'oscuro.mp4','o_poca'); assert not d['est'] and d['luz']>3 and d['cub']>.12 and d['buenas']>20; g.context.close()
    if 'corte' in Q: g=abre(12); d=haz(g,DATOS+'corte.mp4','o_corte'); assert not d['est'] and d['buenas']>15 and d['i0']>40; g.context.close()
    if 'viejos' in Q:
        g=abre(7); g.evaluate("""async()=>{const {Baul}=await import('./captura.js');const f=await (await fetch('tools/pruebas/datos/paseo_a.mp4')).blob();for(const [i,n] of [['ua','Paseo 1'],['ub','Paseo 2']])await Baul.pon({id:i,t:Date.now()+(i==='ub'),tipo:'paseo',n,mini:'',mm:{},est:'mal',dat:{v:'7',por:'profundidad'}},{video:f})}"""); g.reload(); g.wait_for_function('window.MT && MT.M.n'); g.evaluate(BAJO); g.click('#p-sin'); g.wait_for_timeout(1700); print(g.inner_text('#vfal')); g.screenshot(path='/tmp/paseo/o_viejos.png'); assert '2 Paseos' in g.inner_text('#vfal'); g.click('#falr'); g.wait_for_function('!!MT.pas()'); g.evaluate('()=>MT.parar(true)'); g.wait_for_function("MT.mias().every(s=>!s.est) && !MT.pas()"); print('los dos hechos',g.evaluate('MT.mias().map(s=>[s.n,s.dat.n])'))
    if 'imagen' in Q:   # cámara quieta: no hay recorrido, pero con una sola imagen sí sale una escena
        g=abre(7); q=DATOS+'quieto.mp4'
        if not os.path.exists(q): subprocess.run(['ffmpeg','-v','error','-y','-loop','1','-i',DATOS+'a/f00.jpg','-t','6','-r','8','-pix_fmt','yuv420p',q],check=True)
        g.set_input_files('#fpas',q); g.wait_for_function("!document.getElementById('vfal').hidden"); print(g.inner_text('#vfal')); g.screenshot(path='/tmp/paseo/o_falla.png'); g.click('#fal1'); g.wait_for_function("MT.mias().some(s=>s.tipo==='foto')&&!MT.viva.ocupada",timeout=200000); g.wait_for_timeout(1500); print(g.evaluate('MT.mias().map(s=>[s.n,s.tipo,s.est])')); g.screenshot(path='/tmp/paseo/o_imagen.png')
    b.close()
