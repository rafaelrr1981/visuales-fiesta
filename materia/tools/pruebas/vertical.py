"""Un Paseo grabado con el móvil de pie: el recorrido «a» recortado a 9:16. La focal tiene que salir a menos del 2 % de la verdadera."""
from comun import *
import subprocess
from playwright.sync_api import sync_playwright
V=DATOS+'vertical.mp4'
if not os.path.exists(V): subprocess.run(['ffmpeg','-v','error','-y','-i',DATOS+'paseo_a.mp4','-vf','crop=204:360,scale=576:1016:flags=lanczos','-crf','16','-pix_fmt','yuv420p',V],check=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=A); c=b.new_context(viewport={'width':412,'height':915},has_touch=True,is_mobile=True); g=c.new_page(); g.set_default_timeout(900000); g.on('pageerror',lambda e:print('ERR',str(e)[:700]))
    g.goto(WEB+'materia/?prueba&claves=9'); g.wait_for_function('window.MT && MT.M.n'); g.evaluate(BAJO); g.click('#p-sin'); g.wait_for_timeout(900); g.evaluate('()=>MT.parar(true)'); g.set_input_files('#fpas',V); g.wait_for_function('!!MT.pas()'); g.wait_for_function('!MT.pas()'); print(g.evaluate('MT.informe(MT.mias()[0])'))
    d=g.evaluate('({est:MT.mias()[0].est||"",...MT.mias()[0].dat})'); f=d['f']/(640/360*180/0.46630766); print('focal',round(f,4),'claves',d['buenas'],'/',d['claves']); assert not d['est'] and abs(f-1)<0.02 and d['buenas']>d['claves']*0.85 and d['vert']=='ejes'
    g.evaluate('()=>MT.parar(false)'); g.evaluate("MT.materia('fiel')"); quieto(g,14); g.screenshot(path='/tmp/paseo/vertical.png'); b.close()
