"""Un paseo corto, en vertical y con una lámpara negra cerca: no puede faltar nada de lo que se ve, ni quedar quemado. Y con muy poco recorrido, la app prepara sola también el vídeo en relieve.
La red buena se simula con la profundidad exacta, estropeada (contornos gordos, escala distinta en cada imagen, ondas del 7 %)."""
from comun import *
import cv2, numpy as np
from video_app import RED as REDV
from playwright.sync_api import sync_playwright
D = DATOS + 'lam/'
if not os.path.exists(D + 'pas.dep') or not os.path.exists(D + 'pas.mp4'):
    os.makedirs(D, exist_ok=True); os.makedirs('/tmp/paseo/bin', exist_ok=True); subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', PR + 'esc_lampara.c', '-o', '/tmp/paseo/bin/lam', '-lm'], check=True); subprocess.run(['/tmp/paseo/bin/lam', '720', '1280', '171', '30', D + 'pas', 'con', '.57'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '720x1280', '-r', '30', '-i', D + 'pas.rgb', '-vf', 'gblur=sigma=1.2', '-c:v', 'libx264', '-crf', '22', '-bf', '0', '-pix_fmt', 'yuv420p', D + 'pas.mp4'], check=True); os.remove(D + 'pas.rgb')
if not os.path.exists(D + 'pas2.mp4'): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', D + 'pas.mp4', '-t', '2.4', '-c:v', 'libx264', '-crf', '20', '-bf', '0', '-pix_fmt', 'yuv420p', D + 'pas2.mp4'], check=True)
RED='''async()=>{const w=360,h=640,n=w*h,e=new Uint8Array(await(await fetch('tools/pruebas/datos/lam/pas.dep')).arrayBuffer());let az=7;const al=()=>(az=az*16807%2147483647)/2147483647;self.__paseoRed=t=>{const f=Math.min(170,Math.floor(t*30+.02)),d=new Uint16Array(e.buffer.slice(f*n*3,f*n*3+n*2)),W=294,H=518,o=new Float32Array(W*H),a=8+al()*3,b=al()*.6,ox=al()*6,oy=al()*6;for(let y=0;y<H;y++)for(let x=0;x<W;x++){let m=0,s=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const X=Math.min(w-1,Math.max(0,((x+.5+i*1.1)*w/W)|0)),Y=Math.min(h-1,Math.max(0,((y+.5+j*1.1)*h/H)|0)),v=d[Y*w+X]/65535;m=Math.max(m,v);s+=v}o[y*W+x]=((m*.6+s/9*.4)*(1+.07*Math.sin(x/47+ox)*Math.sin(y/61+oy)))*a+b}return{data:o,w:W,h:H}}}'''
mal = 0
def bien(q, x, d=''):
    global mal; print('BIEN' if x else 'MAL ', q, d, flush=True); mal += not x
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=A)
    def abre():
        g = b.new_context(viewport={'width': 412, 'height': 915}, service_workers='block').new_page(); g.set_default_timeout(900000); g.on('pageerror', lambda e: bien('sin errores', False, str(e)[:300])); g.goto(WEB + 'materia/?prueba'); g.wait_for_function('window.MT && MT.M.n'); g.evaluate(BAJO); g.click('#p-sin'); g.wait_for_timeout(800); g.evaluate('()=>MT.parar(true)'); g.evaluate(RED); g.evaluate(REDV); return g
    g = abre(); g.set_input_files('#fpas', D + 'pas.mp4'); g.wait_for_function('!!MT.pas()'); g.wait_for_function('!MT.pas()'); print(g.evaluate('MT.informe(MT.mias().find(s=>s.tipo==="paseo"))')); bien('con recorrido suficiente se queda el Paseo', g.evaluate('MT.mias().length') == 1)
    g.evaluate('()=>MT.parar(false)'); g.evaluate("MT.materia('fiel')"); quieto(g, 14); g.screenshot(path='/tmp/paseo/corto.png'); a = cv2.imread('/tmp/paseo/corto.png').astype(int)[250:640]
    lam = (a.max(2) < 60) & (a[..., 0] <= a[..., 2] + 8); hue = (a[..., 0] > a[..., 2] + 12) & (a.max(2) < 75); bien('la lámpara está', lam.sum() > 500, int(lam.sum())); bien('sin agujeros', hue.mean() < .002, f'{hue.mean() * 100:.2f} %'); pa = a[60, 100:230].mean(); bien('sin quemar (el techo es 205)', pa < 228, int(pa)); g.context.close()
    g = abre(); g.set_input_files('#fpas', D + 'pas2.mp4'); g.wait_for_function("MT.mias().some(s=>s.tipo==='video')&&MT.viva.tipo==='video'&&!MT.pas()", timeout=300000); g.wait_for_timeout(1500); m = g.evaluate('MT.mias().map(s=>[s.n,s.tipo,s.est||""])'); bien('con poco recorrido, también el vídeo, y es el que se abre', len(m) == 2 and g.evaluate("MT.mias().find(s=>s.id===MT.E.esc).tipo") == 'video', m); g.context.close()
    # averías en el paso del vídeo, cuando el Paseo ya está hecho. Una caída: se levanta otra red. Todas: sigue la rápida. Ni eso: se queda el Paseo, y el aviso no le echa la culpa al vídeo
    AV = "()=>{window.AV=[];new MutationObserver(()=>{const t=document.getElementById('av').textContent;if(t&&AV.at(-1)!==t)AV.push(t)}).observe(document.getElementById('av'),{childList:true,characterData:true,subtree:true})}"
    for modo, js in (('una caída', "let n=0;H.mira=async(...a)=>{if(++n===8)throw new Error('GPUDevice lost');return o(...a)}"), ('red caída del todo', "H.mira=async()=>{throw new Error('GPUDevice lost')}"), ('todo caído', "H.mira=async()=>{throw new Error('GPUDevice lost')};H.miraRapida=async()=>{throw new Error('sin memoria')}")):
        g = abre(); g.evaluate(AV); g.evaluate("()=>{const H=MT.viva.H,o=H.mira;H.renueva=async()=>true;" + js + "}"); g.set_input_files('#fpas', D + 'pas2.mp4'); g.wait_for_function('!!MT.pas()'); g.wait_for_function('!MT.pas()'); g.wait_for_timeout(1500); g.wait_for_function('!MT.viva.ocupada', timeout=200000); g.wait_for_timeout(2500)
        r = g.evaluate("({t:MT.mias().find(s=>s.id===MT.E.esc)?.tipo,n:MT.mias().length,av:AV,lig:MT.viva.dep?.ligera,vm:MT.mias().at(-1).dat.vmal})"); mala = any('MP4' in t for t in r['av'])
        bien(modo, (r['t'] == 'paseo' and r['n'] == 1 and 'memoria' in (r['vm'] or '') if modo == 'todo caído' else r['t'] == 'video' and r['n'] == 2 and bool(r['lig']) == (modo != 'una caída')) and not mala, r); g.context.close()
    b.close()
sys.exit(1 if mal else 0)
