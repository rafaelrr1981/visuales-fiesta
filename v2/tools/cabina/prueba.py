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
        ve('sin errores', er, []); b.close()
print('TODO BIEN' if not MAL else f'{MAL} MAL'); sys.exit(bool(MAL))
