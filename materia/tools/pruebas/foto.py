"""El acabado de foto sin gráfica: entrena unos pocos pasos en pequeño con WebGPU por programa y mira que salga algo. Antes: node arbol.mjs v20 foto=1 (y el motor en materia/lib/brush/).
python3 foto.py [pasos] [vistas] [lado] [puntos]"""
from comun import *
import base64, json, numpy as np
from playwright.sync_api import sync_playwright
pasos, vistas, lado, puntos = [int(x) for x in (sys.argv[1:] + ['60', '12', '192', '15000'][len(sys.argv) - 1:])]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=A + ['--enable-unsafe-webgpu', '--disable-dawn-features=tiered_adapter_limits'] + (['--enable-features=Vulkan', '--use-vulkan=native', '--disable-vulkan-surface'] if os.environ.get('VK_ICD_FILENAMES') else ['--use-webgpu-adapter=swiftshader']), env={**os.environ}); g = b.new_page(); g.set_default_timeout(3000000); g.on('console', lambda m: print('C', m.text[:260], flush=True)); g.on('pageerror', lambda e: print('ERR', str(e)[:500], flush=True))
    g.goto(WEB + PR + 'foto.html'); g.wait_for_function("document.title==='lista'"); t = time.time(); r = g.evaluate("([a,b,c,d])=>entrena({pasos:a,puntos:d,cielo:3000,cada:10,lado:1024},b,c).catch(e=>({mal:String(e.message||e)}))", [pasos, vistas, lado, puntos]); print(json.dumps(r)[:1500], round(time.time() - t), 's')
    if r.get('n'):
        o = {k: np.frombuffer(base64.b64decode(g.evaluate(f"base64(R.{k})")), np.float32) for k in ('pos', 'esc', 'giro', 'col', 'op')}; np.savez('/tmp/paseo/foto.npz', **o); print({k: (v.shape, float(np.nanmin(v)), float(np.nanmax(v))) for k, v in o.items()})
    b.close()
