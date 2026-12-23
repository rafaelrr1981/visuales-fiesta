"""En la app entera: un vídeo guardado con una versión anterior (profundidad sin su imagen ni sus instantes) se vuelve a medir solo al abrirlo si está la red buena, y si no está se ve como estaba. También uno nuevo."""
from comun import *
from lampara import crea
from playwright.sync_api import sync_playwright
PON = """async viejo=>{const {Baul}=await import('./captura.js');const b=await(await fetch('tools/pruebas/datos/lam/lam.mp4')).blob(),w=320,h=180,n=60,d=new Uint16Array(w*h*n);for(let i=0;i<d.length;i++)d[i]=0x3800+(i%(w*h)/w|0)*3;
  const f={id:'uviejo',t:Date.now(),tipo:'video',n:'Vídeo 3',mini:'',mm:{}};await Baul.pon(f,{blob:b,dep:{w,h,n,fps:15,dur:4,lo:.5,hi:1,d}})}"""
RED = """()=>{const H=MT.viva.H;H.est='lista';H.fina={ep:'webgpu'};window.medidas=0;H.mira=async(el,w,h,largo)=>{window.medidas++;const W=392,A=224,d=new Float32Array(W*A);for(let y=0;y<A;y++)for(let x=0;x<W;x++)d[y*W+x]=2+y/A*3+(x>150&&x<240&&y>60&&y<120?4:0);return{data:d,w:W,h:A}}}"""
mal = 0
def bien(q, x):
    global mal; print('BIEN' if x else 'MAL ', q, flush=True); mal += not x
def todo(p):
    b = p.chromium.launch(executable_path=CHROME, args=A)
    for red in (False, True):
        c = b.new_context(viewport={'width': 412, 'height': 915}, has_touch=True, is_mobile=True, service_workers='block'); g = c.new_page(); g.set_default_timeout(200000); er = []; g.on('pageerror', lambda e: er.append(str(e)[:300]))
        g.goto(WEB + 'materia/?prueba'); g.wait_for_function('window.MT'); g.evaluate(PON, True); g.reload(); g.wait_for_function('window.MT'); g.evaluate(BAJO); g.evaluate(RED if red else "()=>{MT.viva.H.est='mal'}")
        g.evaluate("()=>MT.escena('uviejo')"); g.wait_for_function("()=>MT.viva.tipo==='video'&&MT.viva.G!==null&&MT.viva.L.G"); g.wait_for_timeout(1500)
        r = g.evaluate("async()=>{const {Baul}=await import('./captura.js');const d=(await Baul.datos('uviejo')).dep;return{g:!!d.g,ts:d.ts?d.ts.length:0,n:d.n,viva:!!MT.viva.dep.g,medidas:window.medidas||0,gl:MT.viva.gl.getError(),cu:MT.viva.v.currentTime}}"); print(r)
        if red:
            bien('el vídeo viejo se ha vuelto a medir y se ha guardado', r['g'] and r['ts'] == r['n'] and r['medidas'] >= 58 and r['viva'])
            m = r['medidas']; g.evaluate("()=>MT.escena('iglesia')"); g.wait_for_timeout(800); g.evaluate("()=>MT.escena('uviejo')"); g.wait_for_function("()=>MT.viva.tipo==='video'"); g.wait_for_timeout(1000); bien('la segunda vez se abre sin medir', g.evaluate('window.medidas') == m)
        else: bien('sin la red buena, el viejo se ve como estaba', not r['g'] and not r['viva'])
        bien('sin errores', not er and r['gl'] == 0); er and print(er); g.screenshot(path=f'/tmp/paseo/video_app_{int(red)}.png'); c.close()
    b.close()
if __name__ == '__main__':
    crea()
    with sync_playwright() as p: todo(p)
    sys.exit(1 if mal else 0)
