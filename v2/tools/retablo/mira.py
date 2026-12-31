# Vela y Kintsugi (retablo.js) dentro de la app: capturas en varios momentos, con las muestras o con una foto (que nunca se sube).
# Uso: python3 tools/retablo/mira.py <carpeta> [foto]   (servidor en la raíz del repositorio, puerto 8780)
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'mapa')); from base import *
SAL = sys.argv[1] if len(sys.argv) > 1 else '/tmp/retablo'; FOTO = sys.argv[2] if len(sys.argv) > 2 else None; os.makedirs(SAL, exist_ok=True); MAL = 0
def ve(n, a, b=True):
    global MAL; MAL += a != b; print('bien' if a == b else 'MAL ', n, '' if a == b else f'{a} (esperaba {b})', flush=True)
with sync_playwright() as p:
    b, g = abre2(p, vp=(1280, 720), movil=False, preset='Foto 3D · Vela'); er = []; g.on('pageerror', lambda e: er.append(str(e)[:300])); g.on('console', lambda c: c.type == 'error' and 'Failed to load resource' not in c.text and er.append(c.text[:300]))
    if FOTO:
        g.set_input_files('#fofile', FOTO); g.wait_for_function("document.getElementById('fostatus').textContent.includes('foto tuya')", timeout=180000); print('foto puesta', flush=True)
    g.evaluate("document.getElementById('sheet').classList.add('closed')")
    for n in ('Vela', 'Kintsugi'):
        g.evaluate("n=>T.selectPreset(T.all().findIndex(p=>p.name==='Foto 3D · '+n))", n); g.wait_for_timeout(4000)
        ve(f'{n}: puesto', g.evaluate('T.cur.name'), 'Foto 3D · ' + n); ve(f'{n}: sin error de la gráfica', g.evaluate("document.getElementById('gl').getContext('webgl2').getError()"), 0)
        for i in range(3):
            if n == 'Kintsugi' and i == 1: g.evaluate("T.cur.foTiro=(T.cur.foTiro||0)+1"); g.wait_for_timeout(900)
            if n == 'Kintsugi' and i == 2: g.wait_for_timeout(1400)
            if n == 'Vela' and i: g.wait_for_timeout(5000)
            g.screenshot(path=f'{SAL}/{n}-{i}.png')
    ve('sin errores', er, []); b.close()
print('TODO BIEN' if not MAL else f'{MAL} MAL'); sys.exit(bool(MAL))
