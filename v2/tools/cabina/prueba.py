# Cabina dentro de la app: los tres presets, sus mandos según el mundo, los dos colores, las opciones y que nada falle. Uso: python3 tools/cabina/prueba.py [carpeta de capturas]   (servidor en la raíz, puerto 8780)
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'mapa')); from base import *
SAL = sys.argv[1] if len(sys.argv) > 1 else '/tmp/cabina'; os.makedirs(SAL, exist_ok=True); MAL = 0
def ve(n, a, b=True):
    global MAL; MAL += a != b; print('bien' if a == b else 'MAL ', n, '' if a == b else f'{a} (esperaba {b})', flush=True)
VIS = "[...document.querySelectorAll('#cbknobs label')].filter(l=>l.offsetParent).map(l=>l.textContent)"
with sync_playwright() as p:
    for vp, m in (((412, 860), True), ((1280, 720), False)):
        b, g = abre2(p, vp=vp, movil=m, preset='Cabina · Horizonte'); er = []; g.on('pageerror', lambda e: er.append(str(e)[:300])); g.on('console', lambda c: c.type == 'error' and er.append(c.text[:300]))
        for n in ('Horizonte', 'Basalto', 'Faro'):
            g.evaluate("n=>T.selectPreset(T.all().findIndex(p=>p.name==='Cabina · '+n))", n); g.wait_for_timeout(5000); g.screenshot(path=f'{SAL}/{n}-{vp[0]}.png')
            ve(f'{n}: puesto', g.evaluate('T.cur.name'), 'Cabina · ' + n); ve(f'{n}: sin error de la gráfica', g.evaluate("document.getElementById('gl').getContext('webgl2').getError()"), 0)
        ve('desplegables y colores', g.evaluate("['cblentos','cbtrs','cbpals'].map(i=>document.getElementById(i).children.length)"), [4, 5, 8])
        g.evaluate("(()=>{const e=document.getElementById('cbcolA');e.value='#00ff88';e.dispatchEvent(new Event('input'))})()"); ve('color 1 a mano', g.evaluate('T.cur.cbA'), '#00ff88')
        g.evaluate("[...document.getElementById('cbpals').children][2].click()"); g.wait_for_timeout(200); ve('elegir paleta quita el color a mano', g.evaluate("[T.cur.cbPal,T.cur.cbA,document.getElementById('cbcolA').value]"), [2, '', '#ff1f8f'])
        s = g.evaluate('T.cur.cbSem'); g.evaluate("document.querySelector('[data-semilla=cbSem]').click()"); ve('otra composición', g.evaluate('T.cur.cbSem') != s)
        # el horizonte retro: sus diez presets, sus fichas y colores, y el sol con el dedo
        RET = ['Neón doble', 'Valle', 'Cañón', 'Sol de píxeles', 'Cordillera violeta', 'Atardecer', 'Eclipse', 'Ceniza', 'Búnker', 'Marea negra']
        for n in RET if m else RET[:2]:
            g.evaluate("n=>T.selectPreset(T.all().findIndex(p=>p.name==='Cabina · '+n))", n); g.wait_for_timeout(2500)
            ve(f'{n}: puesto', g.evaluate('T.cur.name'), 'Cabina · ' + n); ve(f'{n}: sin error de la gráfica', g.evaluate("document.getElementById('gl').getContext('webgl2').getError()"), 0)
        g.evaluate("n=>T.selectPreset(T.all().findIndex(p=>p.name==='Cabina · Neón doble'))", 0); g.wait_for_timeout(2500); g.screenshot(path=f'{SAL}/retro-{vp[0]}.png')
        vis = "id=>{const e=document.getElementById(id);const t=e.closest('.dd')||e.closest('.row')||e;return !t.hidden}"
        ve('retro: sus fichas sí, las del modo antiguo no', g.evaluate(f"['cbformas','cbtipos','cbsoles','cbhexs','cbfiltros','cbrpals','cbcRejA','cbpals','cbtrs','cbcolA'].map({vis})"), [True] * 7 + [False] * 3)
        ve('retro: franjas solo con el sol de franjas', g.evaluate("[...document.querySelectorAll('#cbknobs .sl[data-k=cbFranjas]')].map(e=>!e.hidden)"), [False])
        g.evaluate("[...document.getElementById('cbsoles').children][1].click()"); g.wait_for_timeout(200); ve('retro: sol de franjas', g.evaluate("[T.cur.cbSol, ...[...document.querySelectorAll('#cbknobs .sl[data-k=cbFranjas]')].map(e=>!e.hidden)]"), [1, True])
        g.evaluate("(()=>{const e=document.getElementById('cbcSolA');e.value='#00ff88';e.dispatchEvent(new Event('input'))})()"); ve('retro: un color suelto', g.evaluate('T.cur.cbcSolA'), '#00ff88')
        g.evaluate("[...document.getElementById('cbrpals').children][7].click()"); g.wait_for_timeout(200); ve('retro: otra paleta los devuelve', g.evaluate("[T.cur.cbRPal,T.cur.cbcSolA,document.getElementById('cbcSolA').value]"), [7, '', '#ff3a20'])
        g.evaluate("document.getElementById('sheet').classList.add('closed')"); g.wait_for_timeout(800)
        s0 = g.evaluate("(()=>{const s=window.__R().cabi.retro.sol,r=document.getElementById('gl').getBoundingClientRect();return [r.left+s.x*r.width, r.top+(1-s.y)*r.height, T.cur.cbSolX, T.cur.cbSolY]})()")
        g.mouse.move(s0[0], s0[1]); g.mouse.down(); g.wait_for_timeout(120)
        for i in range(1, 11): g.mouse.move(s0[0] - i * 8, s0[1] - i * 4); g.wait_for_timeout(16)
        g.mouse.up(); g.wait_for_timeout(300)
        s1 = g.evaluate('[T.cur.cbSolX, T.cur.cbSolY]'); ve('retro: el sol se arrastra con el dedo', s1[0] < s0[2] - .05 and s1[1] > s0[3] + .02); ve('retro: arrastrar el sol no abre el menú', g.evaluate("!!document.querySelector('#snap.on, .dz.on')"), False)
        ve('sin errores', er, []); b.close()
print('TODO BIEN' if not MAL else f'{MAL} MAL'); sys.exit(bool(MAL))
