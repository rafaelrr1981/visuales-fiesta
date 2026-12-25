from playwright.sync_api import sync_playwright
from PIL import Image
from comun import *
# hace falta lo que en la web pone el despliegue: python3 tools/build_weights.py <fastdepth_7.onnx> (paquete npm com.bonjour-lab.monoculardepth) deja model.json y weights.js
for f in ('third_party','model.json','weights.js'):
    if not os.path.exists('v2/'+f): os.symlink('../'+f,'v2/'+f)
if not os.path.exists('model.json'): sys.exit('falta model.json: mira el comentario de arriba')
def reg(g): g.set_default_timeout(120000); g.on('pageerror',lambda e:print('ERR',str(e)[:700])); g.on('console',lambda m:print('C',m.text[:260]) if m.type in('error',) and '404' not in m.text and 'ERR_' not in m.text else None)
N=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=A); c=b.new_context(viewport={'width':412,'height':915},has_touch=True,is_mobile=True,device_scale_factor=1.2); g=c.new_page(); reg(g)
    S=lambda n:(g.screenshot(path=f'/tmp/paseo/s_{n}.png'),N.append(n))
    # una escena guardada en Materia
    g.goto('http://localhost:8765/materia/?prueba&e=anfora'); g.wait_for_function('window.MT && MT.M.n'); g.click('#p-sin'); g.wait_for_timeout(800); g.evaluate("()=>{MT.gob.n=60000;MT.gob.res=.3;MT.E.dope=false}"); g.set_input_files('#ffoto',DATOS+'viva/iglesia0.jpg'); g.wait_for_function("MT.mias().length===1&&MT.mias()[0].mini&&!MT.viva.ocupada"); g.wait_for_timeout(1500); print('materia',g.evaluate("[MT.E.esc,MT.M.gl.getError()]"))
    g.add_init_script("try{localStorage.setItem('vf2.quality','1');localStorage.setItem('vf2.autoQ','false')}catch{}")
    g.goto('http://localhost:8765/v2/index.html?test=../'+DATOS+'viva/iglesia0.jpg'); g.wait_for_function('window.__g&&window.__appOK'); g.wait_for_timeout(2500); g.evaluate("document.getElementById('start')?.remove()")
    g.evaluate("n=>{__g.sel(__g.names().indexOf(n));__g.cur().mtN=120}",'Materia · Fiel'); g.wait_for_function("document.querySelectorAll('#mtmias .tcard').length===2"); g.evaluate("document.querySelectorAll('#mtmias .tcard')[1].click()"); g.wait_for_timeout(9000); print('mia',g.evaluate("[__g.cur().mtEsc,__g.cur().mtId,__g.R().mate&&__g.R().mate.status,__g.R().gl.getError()]")); S('mia')
    g.evaluate("()=>document.getElementById('pidx').click()"); g.wait_for_timeout(1500); S('indice'); g.keyboard.press('Escape'); g.evaluate("()=>{const x=document.querySelector('.dz .x, #dropx, .dropx');x&&x.click()}"); g.wait_for_timeout(500)
    g.evaluate("()=>{document.getElementById('sheet').classList.remove('closed')}"); g.wait_for_timeout(1500); S('panel'); b.close()
R=Image.new('RGB',(len(N)*418,915))
for i,n in enumerate(N): R.paste(Image.open(f'/tmp/paseo/s_{n}.png').convert('RGB').resize((412,915),Image.LANCZOS),(i*418,0))
R.save('/tmp/paseo/S.png')
