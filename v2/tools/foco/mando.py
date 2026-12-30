# El foco desde el mando del otro teléfono (servidor en 8780, PeerJS en 9000): python3 mando.py <cámara.mjpeg>
import sys, os; CAM = sys.argv[1]; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../mapa'); from base import *
A = os.path.dirname(os.path.abspath(__file__)); SRC = open(A + '/../../app.js').read() + "\n;window.T={all,selectPreset,mando,startCamera,hideStart,est:()=>[focusPos,focoFr,focoFo],foco:()=>foco?[foco.informe(),foco.gente.map(g=>[g.z,g.n]),foco.p?.state,foco.p?.err]:'sin foco'};"; MAL = 0
HILO = open(A + '/../../foco-worker.js').read().replace("  let mal = null; for (const [ep, m]", "  if (1) { ses = 1; postMessage({ t: 'listo', ep: 'mentira' }); return; }\n  let mal = null; for (const [ep, m]").replace("mide(m.P); decide();", "decide();").replace("async function red(bm) {", "async function red(bm) { const w = bm.width, h = bm.height, d = new Float32Array(w * h); bm.close(); for (let i = 0; i < w * h; i++) { const x = i % w, y = (i - x) / w, g = S && S[Math.min(sh - 1, Math.floor((y + .5) * sh / h)) * sw + Math.min(sw - 1, Math.floor((x + .5) * sw / w))]; d[i] = (g ? x < w / 2 ? 2 : 3.4 : 5) / metro; } return { d, w, h }; }\nasync function red0(bm) {")
def ve(n, ok, x=''):
    global MAL; MAL += not ok; print('bien' if ok else 'MAL ', n, x, flush=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-features=WebRtcHideLocalIpsWithMdns', '--allow-loopback-in-peer-connection', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + CAM]); er = []
    def r(x):
        u = x.request.url; k = u.split('?')[0]
        if k.endswith('/v2/app.js') or k.endswith('/v2/foco-worker.js'): x.fulfill(body=SRC if k.endswith('app.js') else HILO, content_type='text/javascript')
        elif '127.0.0.1' in u or u.startswith(('blob', 'data')): x.continue_()
        else: x.abort()
    c = b.new_context(viewport={'width': 480, 'height': 270}, service_workers='block', permissions=['camera']); c.route('**/*', r); a = c.new_page(); a.on('pageerror', lambda e: er.append('app ' + str(e)[:200])); a.add_init_script("try{localStorage.setItem('vf2.autoQ','false');localStorage.setItem('vf2.quality','0.4')}catch{}")
    a.goto('http://127.0.0.1:8780/v2/index.html?sig=127.0.0.1:9000/'); a.wait_for_function('window.T', timeout=60000); a.wait_for_timeout(1500); a.evaluate("T.hideStart();T.selectPreset(T.all().findIndex(p=>p.name==='Nube · Hielo'));T.startCamera('environment');T.mando.abre();0"); a.wait_for_timeout(3000); u = a.evaluate('T.mando.url()')
    c2 = b.new_context(viewport={'width': 384, 'height': 824}, has_touch=True, is_mobile=True, service_workers='block'); c2.route('**/*', r); m = c2.new_page(); m.on('pageerror', lambda e: er.append('mando ' + str(e)[:200])); m.goto(u); m.wait_for_function("document.getElementById('pnow')?.textContent.includes('Hielo')", timeout=60000)
    m.evaluate("[...document.querySelectorAll('button')].find(b=>/Mandos|Ajustes/.test(b.textContent)&&b.offsetParent)?.click()"); m.wait_for_timeout(1200); ve('sale el foco', m.evaluate("[...document.querySelectorAll('#v-man h2')].some(h=>h.textContent.startsWith('Foco de la cámara'))"))
    toca = lambda t: m.evaluate("t=>{const b=[...document.querySelectorAll('#v-man .b')].find(b=>b.textContent.startsWith(t));b?.click();return !!b}", t)
    ve('quitar el fondo', toca('Quitar el fondo') and (m.wait_for_timeout(500) or a.evaluate('T.est()')[2] is False), a.evaluate('T.est()')); toca('Quitar el fondo'); m.wait_for_timeout(500); ve('  y vuelve', a.evaluate('T.est()')[2] is True)
    q = m.evaluate("(()=>{const f=[...document.querySelectorAll('#v-man .f')].find(f=>f.textContent.startsWith('Distancia'));f.scrollIntoView({block:'center'});const r=f.getBoundingClientRect();return[r.x,r.y+r.height/2,r.width]})()"); m.wait_for_timeout(300); m.touchscreen.tap(q[0] + q[2] * .3, q[1]); m.wait_for_timeout(800); ve('la distancia', abs((a.evaluate('T.est()')[0] or 0) - 150) < 12, a.evaluate('T.est()'))
    for _ in range(40):
        if m.evaluate("[...document.querySelectorAll('#v-man .b')].some(b=>b.textContent.startsWith('Persona a'))"): break
        m.wait_for_timeout(1000)
    L = m.evaluate("[...document.querySelectorAll('#v-man .b')].map(b=>b.textContent).filter(t=>t.startsWith('Persona'))"); ve('un botón por persona', len(L) > 0, L or a.evaluate('T.foco()')); toca('Persona a 3'); m.wait_for_timeout(700); ve('tocarla la enfoca', 210 < (a.evaluate('T.est()')[0] or 0) < 240, a.evaluate('T.est()')); m.evaluate("[...document.querySelectorAll('#v-man h2')].find(h=>h.textContent.startsWith('Foco')).scrollIntoView()"); m.wait_for_timeout(300); m.screenshot(path='/tmp/fomando.png')
    toca('Toda la escena'); m.wait_for_timeout(600); ve('toda la escena', a.evaluate('T.est()')[0] is None); ve('sin errores', not er, er[:3]); b.close()
print('fallos:', MAL); raise SystemExit(1 if MAL else 0)
