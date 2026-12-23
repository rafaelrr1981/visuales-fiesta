"""Grabar un Paseo con la guía (cámara falsa = el recorrido «a»; giroscopio inventado) y que ninguno se pierda: parar, cerrar la página a mitad, fallar, reintentar.
grabar.py [entero]: con «entero» además reconstruye lo grabado (unos minutos)."""
from comun import *
import subprocess
from playwright.sync_api import sync_playwright
if not os.path.exists(DATOS+'cam.mjpeg'): subprocess.run(['ffmpeg','-v','error','-y','-i',DATOS+'paseo_a.mp4','-vf','fps=30','-q:v','4','-f','mjpeg',DATOS+'cam.mjpeg'],check=True)
if not os.path.exists(DATOS+'quieto.mp4'): subprocess.run(['ffmpeg','-v','error','-y','-loop','1','-i',DATOS+'a/f00.jpg','-t','6','-r','8','-pix_fmt','yuv420p',DATOS+'quieto.mp4'],check=True)
GIRO="""()=>{window.gi={v:0,a:0};let u=performance.now();setInterval(()=>{const t=performance.now();gi.a+=gi.v*(t-u)/1000;u=t;dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:((gi.a%360)+360)%360,beta:80,gamma:0}))},16)}"""
FICHAS="async()=>{const {Baul}=await import('./captura.js');const o=[];for(const f of await Baul.fichas()){const d=await Baul.datos(f.id);o.push([f.n,f.est||'hecha',f.dat?.por||'',!!f.mini,d?.video?.size||0,!!d?.mat])}return o}"
def reg(g): g.set_default_timeout(600000); g.on('pageerror',lambda e:print('ERR',str(e)[:700])); g.on('console',lambda m:print('C',m.text[:260]) if m.type in('error','warning') and '404' not in m.text and 'ReadPixels' not in m.text and 'ERR_' not in m.text and 'swiftshader' not in m.text.lower() and m.text[:5]!='paseo' else None)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=A+['--use-file-for-fake-video-capture='+os.path.abspath(DATOS+'cam.mjpeg')]); c=b.new_context(viewport={'width':412,'height':915},device_scale_factor=1.6,has_touch=True,is_mobile=True,permissions=['camera','clipboard-read','clipboard-write']); g=c.new_page(); reg(g)
    S=lambda n:g.screenshot(path=f'/tmp/paseo/g_{n}.png')
    def entra(q=''): g.goto(WEB+'materia/?prueba&claves=7'+q); g.wait_for_function('window.MT && MT.M.n'); g.evaluate(BAJO); g.click('#p-sin'); g.wait_for_timeout(1000); g.evaluate(BAJO)
    entra(); g.evaluate(GIRO); g.click('#besc'); g.click('#vesc [data-f=paseo]'); g.wait_for_timeout(300); S('paseo'); g.click('#bfgra'); g.wait_for_function("MT.gra.s && !document.querySelector('#gra').hidden"); g.wait_for_timeout(900); S('lista')
    g.click('#gra .gb'); g.evaluate('gi.v=-16'); g.wait_for_timeout(2500); print('empieza',g.inner_text('#gra .gm')); g.click('#gra .gb'); g.wait_for_timeout(200); print('muy corto:',g.inner_text('#gra .gm')); assert g.evaluate('!!MT.gra.rec')
    g.wait_for_timeout(7000); print('a mitad',g.evaluate('[MT.gra.V.grados,MT.gra.V.mide,MT.gra.V.luz|0,MT.gra.V.paso,MT.gra.V.aviso(),JSON.stringify(MT.gra.V.informe())]')); S('mitad'); g.evaluate('gi.v=-70'); g.wait_for_timeout(1200); print('deprisa:',g.inner_text('#gra .gm'),g.get_attribute('#gra .gm','class')); assert 'mal' in g.get_attribute('#gra .gm','class'); S('prisa')
    g.set_viewport_size({'width':915,'height':412}); g.wait_for_timeout(300); S('tumbado'); g.set_viewport_size({'width':412,'height':915}); g.evaluate('gi.v=-16'); g.wait_for_timeout(1500); g.click('#gra .gb'); g.wait_for_function('!!MT.pas()'); g.evaluate(BAJO); print('para → hace',g.evaluate("[document.getElementById('gra').hidden,MT.mias()[0].n,MT.mias()[0].est]"))
    g.wait_for_timeout(7000); print('guardado',g.evaluate(FICHAS),g.inner_text('#pro')); S('haciendo'); q=g.evaluate(FICHAS)[0]; assert q[1]=='pend' and q[4]>50000
    # la página se cierra a mitad
    entra(); g.wait_for_timeout(1200); print('tras el corte:',g.inner_text('#vfal')); S('corte'); assert not g.evaluate("document.getElementById('vfal').hidden"); g.click('#fali'); g.wait_for_timeout(400); print(g.evaluate('navigator.clipboard.readText()'))
    g.click('#falr'); g.wait_for_function('!!MT.pas()'); g.wait_for_timeout(3000); g.click('#pro button'); g.wait_for_function('!MT.pas()'); g.wait_for_timeout(500); print('parado a mano',g.evaluate(FICHAS)); assert g.evaluate(FICHAS)[0][4]>50000
    g.click('#besc'); g.wait_for_timeout(500); S('lista_escenas'); g.click('#escs .es button'); g.wait_for_timeout(300); print('al tocarla:',g.inner_text('#falp')); g.click('#vfal .x')
    # un vídeo que no se puede reconstruir (cámara quieta) y uno que no es un vídeo
    g.set_input_files('#fpas',DATOS+'quieto.mp4'); g.wait_for_function("!document.getElementById('vfal').hidden",timeout=300000); print('quieto:',g.inner_text('#vfal')); S('falla'); g.click('#fali'); g.wait_for_timeout(300); print(g.evaluate('navigator.clipboard.readText()')); g.click('#vfal .x')
    g.set_input_files('#fpas',DATOS+'cam_a.txt'); g.wait_for_function("!document.getElementById('vfal').hidden",timeout=300000); print('no es vídeo:',g.inner_text('#falp')); g.click('#vfal .x'); print(g.evaluate(FICHAS))
    if 'entero' in sys.argv:
        g.evaluate("()=>{MT.escena(MT.mias().at(-1).id)}"); g.wait_for_timeout(200); g.click('#falr'); g.wait_for_function('!!MT.pas()'); g.wait_for_timeout(6000); g.evaluate('()=>MT.parar(true)')
        g.wait_for_function('!MT.pas()',timeout=900000); print('hecha',g.evaluate(FICHAS)); g.evaluate('()=>MT.parar(false)'); g.evaluate("MT.materia('fiel')"); quieto(g,14); S('hecha'); print('granos',g.evaluate('[MT.gob.n,MT.gob.nube]')); g.evaluate(BAJO); print(g.evaluate('MT.informe(MT.mias().at(-1))')); g.click('#bmas'); g.wait_for_timeout(300); S('mas'); assert g.is_visible('[data-a=reh]') and g.is_visible('[data-a=inf]')
    b.close()
