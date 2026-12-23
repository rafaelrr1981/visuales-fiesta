from playwright.sync_api import sync_playwright
from PIL import Image
from comun import *
F=''
def reg(g): g.set_default_timeout(900000); g.on('pageerror',lambda e:print('ERR',str(e)[:700])); g.on('console',lambda m:print('C',m.text[:260]) if m.type in('error','warning') and '404' not in m.text and 'ReadPixels' not in m.text and 'ERR_' not in m.text else None)
N=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=A); c=b.new_context(viewport={'width':1280,'height':720}); g=c.new_page(); reg(g)
    S=lambda n:(g.screenshot(path=f'/tmp/paseo/s_{n}.png'),N.append(n))
    BAJO="()=>{MT.parar(false);MT.gob.n=60000;MT.gob.res=.3;MT.E.dope=false}"
    g.goto('http://localhost:8765/materia/?prueba&claves=7'); g.wait_for_function('window.MT && MT.M.n'); g.click('#p-sin'); g.wait_for_timeout(900); g.evaluate(BAJO); g.evaluate("MT.materia('polvo')")
    g.set_input_files('#fpas',DATOS+'paseo_a.mp4'); g.wait_for_timeout(9000); S('pre'); g.evaluate("()=>MT.parar(true)")
    for i in range(110):
        g.wait_for_timeout(5000); t=g.evaluate("[document.getElementById('pro').hidden,document.getElementById('pro').textContent,document.getElementById('av').textContent]")
        if t[0]: break
        if i%12==0: print(t)
    print(g.evaluate("[MT.E.esc,MT.M.n,!!MT.M.e.ruta,JSON.stringify(MT.mias().map(s=>[s.n,s.dat,Object.keys(s.mm)])),MT.M.gl.getError()]"))
    ALTO="()=>{MT.parar(false);MT.gob.n=500000;MT.gob.res=.8}"
    g.evaluate("MT.materia('fiel')"); g.evaluate(ALTO); quieto(g,12); S('fiel'); g.evaluate("MT.materia('polvo')"); quieto(g,50); S('polvo'); g.evaluate("MT.materia('trazos')"); quieto(g,60); S('trazos')
    g.evaluate(BAJO); g.reload(); g.wait_for_function('window.MT && MT.M.n'); g.wait_for_timeout(2500); print('reabre',g.evaluate("[MT.E.esc,!!MT.M.e.ruta,MT.M.n]")); g.click('#p-sin'); g.wait_for_timeout(600); g.evaluate(BAJO)
    g.evaluate("()=>{const i=document.querySelector('#mandos [data-k=fon]');i.value=.4;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))}"); g.wait_for_timeout(1500); print('fondo',g.evaluate("[MT.E.fon,MT.M.e.n]")); g.evaluate("MT.materia('fiel')"); g.evaluate(ALTO); quieto(g,12); S('fondo'); b.close()
R=Image.new('RGB',(3*640,2*360))
for i,n in enumerate(N): R.paste(Image.open(f'/tmp/paseo/s_{n}.png').convert('RGB').resize((640,360),Image.LANCZOS),((i%3)*640,(i//3)*360))
R.save('/tmp/paseo/S.png')
