"""Un Paseo de una versión anterior, sin vídeo guardado: sale el aviso, «Rehacer» pide el vídeo, se rehace en la misma escena y la siguiente vez ya no lo pide. python3 rehacer.py"""
from comun import *
from playwright.sync_api import sync_playwright
mal = []; ve = lambda n, v: (print(n, v), v or mal.append(n))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=A); g = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=1.5, has_touch=True, is_mobile=True).new_page(); g.set_default_timeout(400000); g.on('pageerror', lambda e: print('ERR', str(e)[:500]) or mal.append('error'))
    g.goto(WEB + 'materia/?prueba&claves=7'); g.wait_for_function('window.MT&&MT.M.n'); g.evaluate("""async()=>{const {Baul}=await import('./captura.js'),{ESCENAS}=await import('./datos.js'); const mat=await (await fetch('esc/anfora.mat')).arrayBuffer(); await Baul.pon({id:'uviejo',t:Date.now(),tipo:'paseo',n:'Paseo 6',mini:'',mm:{},dat:{v:'12',propio:false,claves:85,buenas:85,n:623448}},{mat}); const k='leafar-materia',E=JSON.parse(localStorage.getItem(k)||'{}'); localStorage.setItem(k,JSON.stringify({...E,esc:'uviejo',mat:'onda',dope:false}))}""")
    g.reload(); g.wait_for_function("window.MT&&MT.M.n&&MT.E.esc==='uviejo'"); g.click('#p-sin'); g.wait_for_timeout(1200); g.evaluate(BAJO); g.screenshot(path='/tmp/paseo/viejo.png'); ve('aviso a la vista', g.is_visible('#viejo')); print(g.inner_text('#viejo'))
    n0 = g.evaluate('MT.mias().length')
    with g.expect_file_chooser() as fc: g.tap('#vieh')
    fc.value.set_files(os.path.abspath(DATOS + 'paseo_a.mp4')); g.wait_for_timeout(3000); ve('el aviso se va mientras trabaja', not g.is_visible('#viejo')); g.wait_for_function("document.getElementById('pro').hidden&&!MT.pas()"); g.wait_for_timeout(800)
    r = g.evaluate("async()=>{const {Baul}=await import('./captura.js'),s=MT.mias().find(x=>x.id==='uviejo'),d=await Baul.datos('uviejo');return [MT.mias().length,s.dat.v,s.n,s.est||'',!!d.mat,d.video?.size||0,MT.E.mat,MT.E.esc,!!MT.M.e.ruta]}"); print(r); ve('misma escena, rehecha', r[0] == n0 and r[1] != '12' and r[2] == 'Paseo 6' and not r[3] and r[4] and r[7] == 'uviejo' and r[8]); ve('guarda el vídeo', r[5] > 1e6); ve('se abre en Fiel', r[6] == 'fiel'); ve('sin aviso', not g.is_visible('#viejo')); g.evaluate('()=>MT.gob.n=400000'); g.screenshot(path='/tmp/paseo/rehecho.png')
    g.tap('#bmas'); ve('rehacer en el menú', g.is_visible('#mmas [data-a=reh]')); b.close()
print('rehacer:', 'mal ' + str(mal) if mal else 'bien')
