from playwright.sync_api import sync_playwright
from PIL import Image
from comun import *
F=DATOS
def reg(g): g.set_default_timeout(280000); g.on('pageerror',lambda e:print('ERR',str(e)[:700])); g.on('console',lambda m:print('C',m.text[:360]) if m.type in('error','warning') and '404' not in m.text and 'ReadPixels' not in m.text and 'ERR_' not in m.text else None)
N=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=A+['--autoplay-policy=no-user-gesture-required']); c=b.new_context(viewport={'width':1280,'height':720},accept_downloads=True); g=c.new_page(); reg(g)
    S=lambda n:(g.screenshot(path=f'/tmp/paseo/s_{n}.png'),N.append(n))
    BAJO="()=>{MT.parar(false);MT.gob.n=60000;MT.gob.res=.35;MT.E.dope=false;MT.E.n=60}"
    g.goto('http://localhost:8765/materia/?prueba&mini'); g.wait_for_function('window.MT && MT.M.n'); g.click('#p-sin'); g.wait_for_timeout(700); g.evaluate(BAJO)
    for f in ('gs.ply','gs.spz','txt.ply'):
        k=g.evaluate("MT.mias().length"); g.set_input_files('#f3d',F+f); g.wait_for_function(f"MT.mias().length>{k}&&MT.mias()[0].mini"); print(f,g.evaluate("[MT.M.e.n,MT.mias()[0].n,MT.M.e.esp,document.getElementById('av').textContent]")); g.wait_for_timeout(600); S(f)
    g.evaluate("MT.gira90()"); g.wait_for_timeout(1500); S('girada')
    with g.expect_download() as d: g.evaluate("MT.sacaPly()")
    d.value.save_as('/tmp/paseo/sal.ply')
    g.evaluate("MT.escena('anfora')"); g.wait_for_timeout(2500); g.evaluate("MT.materia('trazos')"); g.wait_for_timeout(2500)
    with g.expect_download() as d: g.evaluate("MT.imagen()")
    d.value.save_as('/tmp/paseo/sal.png')
    g.evaluate("()=>{document.getElementById('bmas').click()}"); g.wait_for_timeout(200); S('menu'); g.click('#mmas [data-a=clip]'); g.wait_for_timeout(400); S('clip')
    g.click('#vclip [data-g=comp] [data-v="4"]'); g.evaluate("()=>{MT.CL.bpm=200}"); g.click('#clhaz'); g.wait_for_timeout(9000); S('calc'); g.wait_for_function("!document.getElementById('clres').hidden"); g.wait_for_timeout(1000); S('res')
    with g.expect_download() as d: g.click('#clgua')
    d.value.save_as('/tmp/paseo/clip1.mp4'); print('clip',d.value.suggested_filename)
    g.click('#vclip .x'); g.set_input_files('#fcan',DATOS+'canto.ogg'); g.wait_for_timeout(2500); g.evaluate(BAJO); g.evaluate("()=>{document.getElementById('bmas').click()}"); g.click('#mmas [data-a=clip]'); g.evaluate("()=>{MT.CL.bpm=200;MT.CL.comp=4}"); g.click('#vclip [data-g=bucle] [data-v="false"]'); S('clip2'); g.click('#clhaz'); g.wait_for_function("!document.getElementById('clres').hidden")
    with g.expect_download() as d: g.click('#clgua')
    d.value.save_as('/tmp/paseo/clip2.mp4'); print(g.evaluate("[MT.M.gl.getError()]")); b.close()
R=Image.new('RGB',(3*644,3*364+10)); 
for i,n in enumerate(N[:9]): R.paste(Image.open(f'/tmp/paseo/s_{n}.png').convert('RGB').resize((640,360),Image.LANCZOS),((i%3)*644,(i//3)*364))
R.save('/tmp/paseo/S.png'); print(N)
