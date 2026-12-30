# El foco en la app de verdad, con una cámara inventada (bailarines de gente.js) y la red de distancia cambiada por una de mentira: quien está a la izquierda, a 2 m; a la derecha, a 3,4 m; el fondo, a 5.
# python3 app.py <cámara.mjpeg> <salida.jpg> ['Preset A|Preset B']   (la cámara la crea tools/gente/video.py o cámara.py de esta carpeta)
import sys, os, glob; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../rendimiento'); A = sys.argv[1:]; sys.argv = ['x']; import revisa as V
from playwright.sync_api import sync_playwright
from PIL import Image
R = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../../..'); CH = (glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome') + glob.glob(os.path.expanduser('~/.cache/ms-playwright/chromium-*/chrome-linux*/chrome')))[0]; N = (A[2] if len(A) > 2 else 'Nube · Hielo').split('|'); MAL = 0
APP = open(R + '/v2/app.js').read() + "\n;window.T={video,all,selectPreset,hs:hideStart,startCamera,get cur(){return cur},get foco(){return foco},focusDe,pon:p=>{const e=$('focus');e.value=p;e.oninput()},$,get RM(){return RM}};"
VERDAD = bool(os.environ.get('VERDAD'))   # con la red de verdad (en GitHub: aquí no se puede bajar)
HILO = open(R + '/v2/foco-worker.js').read().replace("  let mal = null; for (const [ep, m]", "  if (1) { ses = 1; postMessage({ t: 'listo', ep: 'mentira' }); return; }\n  let mal = null; for (const [ep, m]").replace("mide(m.P); decide();", "self.nt = (self.nt || 0) + (m.P?.length || 0); decide(); if (m.P) postMessage({ t: 'baja', k: 1, P: m.P.map(p => +p.z.toFixed(2)) });").replace("async function red(bm) {", "async function red(bm) { const w = bm.width, h = bm.height, d = new Float32Array(w * h); bm.close(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const g = S && S[Math.min(sh - 1, Math.floor((y + .5) * sh / h)) * sw + Math.min(sw - 1, Math.floor((x + .5) * sw / w))]; d[y * w + x] = (g ? x < w / 2 ? 2 : 3.4 : 5) / metro; } await new Promise(r => setTimeout(r, 60)); return { d, w, h }; }\nasync function red0(bm) {")
def ve(q, ok, x=''):
    global MAL; MAL += not ok; print('bien' if ok else 'MAL ', q, x, flush=True)
with sync_playwright() as p:
    pu = V.sirve(R); b = p.chromium.launch(executable_path=CH, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + A[0]])
    g = b.new_context(viewport={'width': 732, 'height': 412} if os.environ.get('ANCHO') else {'width': 412, 'height': 732}, has_touch=True, is_mobile=True, service_workers='block', permissions=['camera']).new_page(); g.on('pageerror', lambda e: print('ERR', str(e)[:300])); g.on('console', lambda m: print('C', m.text[:300]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'inference_feedback' not in m.text and 'XNNPACK' not in m.text and 'performance warning' not in m.text and 'gl_context' not in m.text and 'Failed to load' not in m.text else None)
    def r(x):
        u = x.request.url.split('?')[0]; f = {'/v2/app.js': APP, **({} if VERDAD else {'/v2/foco-worker.js': HILO})}
        for k in f:
            if u.endswith(k): x.fulfill(body=f[k], content_type='text/javascript'); return
        x.continue_() if '127.0.0.1' in u or u.startswith(('blob', 'data')) else x.abort()
    g.route('**/*', r); g.goto(f'http://127.0.0.1:{pu}/v2/index.html'); g.wait_for_function('window.T', timeout=60000); g.wait_for_timeout(1500); g.evaluate("T.hs();T.startCamera('environment');0"); g.wait_for_timeout(2500); F = []
    foto = lambda n: (g.wait_for_timeout(int(os.environ.get("ESPERA", 2600))), g.screenshot(path=f'/tmp/foco_{n}.png'), F.append(f'/tmp/foco_{n}.png'))
    import base64; open('/tmp/foco_cam.jpg', 'wb').write(base64.b64decode(g.evaluate("(()=>{const v=T.video,c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);return c.toDataURL('image/jpeg',.8).split(',')[1]})()")))
    for j, n in enumerate(N):
        ve(n, g.evaluate("n=>{const i=T.all().findIndex(p=>p.name===n);if(i>=0)T.selectPreset(i);return i>=0}", n)); g.evaluate("T.$('afbtn').click();if(!document.body.classList.contains('camopen'))T.$('camb').click()"); foto(f'{j}a')
        g.evaluate('T.pon(T.focusDe(2))'); t = 0
        while t < 240 and not g.evaluate('!!T.foco?.da'): g.wait_for_timeout(1000); t += 1
        ve('  hay recorte', g.evaluate('!!T.foco?.da'), f'{t} s · ' + g.evaluate('T.foco?.informe()||""')); foto(f'{j}b'); print('   gente', g.evaluate("T.foco.gente.map(q=>[+q.z.toFixed(2),q.si,+q.n.toFixed(3)])"), g.evaluate('T.foco.rango'))
        if VERDAD:   # enfoca a la primera persona, a la segunda y abre fondo y frente
            g.wait_for_timeout(int(float(os.environ['VERDAD']) * 1000)); [T for T in range(40) if not g.evaluate('T.foco.gente.some(q=>q.n>.02)') and not g.wait_for_timeout(3000)]; G = g.evaluate("T.foco.gente.filter(q=>q.n>.02).sort((a,b)=>b.n-a.n).map(q=>+q.z.toFixed(2))"); print('   distancias', G, g.evaluate('T.foco.informe()')); z = (G + [2, 3])[:2]
            for q, js in (('c', f'T.pon(T.focusDe({z[0]}))'), ('d', f'T.pon(T.focusDe({z[1]}))'), ('e', "T.pon(T.focusDe(%s));T.$('fofon').click()" % z[0])): g.evaluate(js); g.wait_for_timeout(6000); foto(f'{j}{q}'); print('   ', q, g.evaluate("T.foco.gente.map(q=>[+q.z.toFixed(2),q.si,+q.n.toFixed(3)])"))
            g.evaluate("T.$('fofon').click()"); continue
        g.evaluate('T.pon(T.focusDe(3.4))'); foto(f'{j}c'); g.evaluate("T.pon(T.focusDe(2));T.$('fofon').click()"); foto(f'{j}d'); g.evaluate("T.$('fofon').click();T.pon(T.focusDe(3.4));T.$('fofre').click()"); foto(f'{j}e'); g.evaluate("T.$('fofre').click()")
    b.close()
w, h = Image.open(F[0]).size; k = 330 / w; cam = Image.open('/tmp/foco_cam.jpg'); cam = cam.resize((330, round(330 * cam.height / cam.width))); m = Image.new('RGB', (330 * 5, round(h * k) * len(N) + cam.height)); m.paste(cam, (0, round(h * k) * len(N))); [m.paste(Image.open(f).convert('RGB').resize((330, round(h * k))), ((i % 5) * 330, (i // 5) * round(h * k))) for i, f in enumerate(F)]; m.save(A[1], quality=88); print('fallos:', MAL)
