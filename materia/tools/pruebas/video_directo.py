"""Un vídeo guardado en Materia, visto dentro de Visuales 2 (familia Materia): el relieve también se encaja allí, sobre la gráfica de la otra app. Necesita lo mismo que visuales.py."""
from comun import *
from lampara import crea
from video_app import PON, RED
from playwright.sync_api import sync_playwright
crea()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=A); c = b.new_context(viewport={'width': 412, 'height': 915}, has_touch=True, is_mobile=True, service_workers='block'); g = c.new_page(); g.set_default_timeout(200000); er = []; g.on('pageerror', lambda e: er.append(str(e)[:300]))
    g.goto(WEB + 'materia/?prueba'); g.wait_for_function('window.MT'); g.evaluate(PON, True); g.reload(); g.wait_for_function('window.MT'); g.evaluate(BAJO); g.evaluate(RED); g.evaluate("()=>MT.escena('uviejo')"); g.wait_for_function("()=>MT.viva.tipo==='video'&&MT.viva.dep.g"); g.wait_for_timeout(1500)
    g.add_init_script("try{localStorage.setItem('vf2.quality','1');localStorage.setItem('vf2.autoQ','false')}catch{}"); g.goto(WEB + 'v2/index.html?test=../' + DATOS + 'viva/iglesia0.jpg'); g.wait_for_function('window.__g&&window.__appOK'); g.wait_for_timeout(2500); g.evaluate("document.getElementById('start')?.remove()"); g.evaluate("n=>{__g.sel(__g.names().indexOf(n));__g.cur().mtN=60}", 'Materia · Fiel'); g.wait_for_function("document.querySelectorAll('#mtmias .tcard').length===2"); g.evaluate("document.querySelectorAll('#mtmias .tcard')[1].click()"); g.wait_for_timeout(12000)
    Q = """()=>{const m=__g.R().mate,q=o=>o&&Object.values(o).find(x=>x&&x.viva)?.viva,v=m?.viva||q(m)||q(m?.p);return[v?.v?.currentTime,v?.ut,v?.v?.paused,v?.v?.readyState]}"""; T = []
    for _ in range(8): g.wait_for_timeout(1500); T.append(g.evaluate(Q))
    print(T)
    r = g.evaluate("()=>{const m=__g.R().mate,q=o=>o&&Object.values(o).find(x=>x&&x.viva)?.viva,v=m?.viva||q(m)||q(m?.p)||null;return{estado:m?.status,esc:__g.cur().mtId,tipo:v?.tipo,encaje:v?.enc?.vale,g:!!v?.dep?.g,t:v?.v?.currentTime,pausa:v?.v?.paused,listo:v?.v?.readyState,ut:v?.ut,oculto:document.hidden,gl:__g.R().gl.getError()}}"); print(r, er); g.screenshot(path='/tmp/paseo/video_directo.png'); b.close()
sys.exit(0 if r['tipo'] == 'video' and r['encaje'] and r['g'] and not r['gl'] and not er and len({t[1] for t in T}) > 2 else 1)
