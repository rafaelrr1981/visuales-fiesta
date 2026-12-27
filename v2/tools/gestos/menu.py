# menu.py: el menú de deslizar con dedos de verdad, en vertical y en horizontal. Lo que se elige se queda elegido, también con la mano que sujeta el móvil
# apoyada en la pantalla, con el dedo parado un rato antes de moverlo, en diagonal, con varios empujones seguidos o si Android corta el gesto.
import sys, glob, time, os
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../rendimiento'); A = sys.argv[1:]; sys.argv = ['x']; import revisa as V
MAL = []
with sync_playwright() as p:
    pu = V.sirve(V.RAIZ); ch = glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')
    for nom, w, h in (('horizontal', 824, 384), ('vertical', 384, 824)):
        b = p.chromium.launch(**({'executable_path': ch[0]} if ch else {}), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); x = b.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True, service_workers='block'); g = x.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e)[:200]))
        src = open(V.RAIZ + '/v2/app.js').read() + "\n;window.T={all,selectPreset,get cur(){return cur},get R(){return R},hs:hideStart,dz,ALLP,snapOrden,get layers(){return layers},LT};"
        g.route('**/*', lambda r: r.fulfill(body=src, content_type='text/javascript') if r.request.url.split('?')[0].endswith('/v2/app.js') else r.continue_() if '127.0.0.1' in r.request.url else r.abort()); g.add_init_script("try{localStorage.setItem('vf2.autoQ','false');localStorage.setItem('vf2.quality','0.4')}catch{}"); g.goto(f'http://127.0.0.1:{pu}/v2/index.html'); g.wait_for_function('window.T&&T.R', timeout=60000); g.wait_for_timeout(1200); g.evaluate('T.hs()')
        c = x.new_cdp_session(g); t = lambda k, pts: c.send('Input.dispatchTouchEvent', {'type': k, 'touchPoints': [{'x': a, 'y': o, 'id': i} for i, a, o in pts]})
        def toque(X, Y): t('touchStart', [(0, X, Y)]); g.wait_for_timeout(60); t('touchEnd', [])
        def arrastra(X, Y, dx, dy, n=14, otro=None, espera=0, corta=False, despues=None):
            f = [otro] if otro else []; 
            if f: t('touchStart', f); g.wait_for_timeout(120)
            t('touchStart', f + [(0, X, Y)]); g.wait_for_timeout(espera or 20)
            for i in range(1, n + 1):
                if despues and i == n // 2: t('touchStart', [(0, X + dx * i / n, Y + dy * i / n), despues]); f = [despues]
                t('touchMove', [(0, X + dx * i / n, Y + dy * i / n)] + f); g.wait_for_timeout(18)
            t('touchCancel' if corta else 'touchEnd', [] if corta or not f else f)
            if f and not corta: g.wait_for_timeout(40); t('touchEnd', [])
            g.wait_for_timeout(120)
        est = lambda: g.evaluate("({on:T.dz.on,lis:T.dz.e.classList.contains('lis'),k:T.dz.L[T.dz.i]?.k,i:T.dz.i,v:Object.fromEntries(T.dz.L.filter(q=>!q.rel).map(q=>[q.k,T.cur[q.k]]))})")
        cx, cy = w * .55, h * .5
        def elige():   # abre la lista, baja unas filas y suelta: queda la línea del elegido
            g.evaluate("T.dz.cierra(),T.dz.fin=0"); g.wait_for_timeout(700); toque(cx, cy); g.wait_for_timeout(420); arrastra(cx, cy + 60, 0, -150); return est()
        def prueba(que, f, presets=('Recinto · Murallas', 'Foto 3D · Muro', 'Nube · Hielo')):
            for n in presets:
                if not g.evaluate("n=>{const i=T.all().findIndex(p=>p.name===n);if(i>=0)T.selectPreset(i);return i>=0}", n): continue
                g.wait_for_timeout(500); a = elige(); f(); z = est(); cam = [k for k in a['v'] if a['v'][k] != z['v'].get(k)]
                q = g.evaluate("k=>{const q=T.ALLP[k];return q?[q.min,q.max,q.step||0]:0}", a['k']); tope = q and (a['v'][a['k']] >= q[1]); ok = a['i'] > 0 and cam in ([a['k']], ([] if tope else [a['k']]))
                if not ok: MAL.append((nom, que, n)); 
                print('bien' if ok else 'MAL ', nom.ljust(10), que.ljust(34), n.ljust(20), 'elegido', a['k'], '· cambia', cam, flush=True)
        prueba('un dedo a los lados', lambda: arrastra(cx, cy, 130, 6))
        prueba('con la otra mano apoyada', lambda: arrastra(cx, cy, 130, 6, otro=(3, 12, h - 40)))
        prueba('la otra mano se apoya a mitad', lambda: arrastra(cx, cy, 130, 6, despues=(3, 12, h - 40)))
        prueba('dedo parado 0,8 s y a los lados', lambda: arrastra(cx, cy, 130, 6, espera=800))
        prueba('en diagonal', lambda: arrastra(cx, cy, 110, 100))
        prueba('tres empujones seguidos', lambda: [arrastra(cx - 60, cy, 70, 4) for _ in range(3)])
        prueba('Android corta el gesto y sigue', lambda: [arrastra(cx, cy, 60, 3, corta=True), arrastra(cx, cy, 60, 3)])
        if er: MAL.append((nom, 'errores', er[:2])); print(er[:3])
        b.close()
print('TODO BIEN' if not MAL else f'{len(MAL)} FALLOS'); raise SystemExit(1 if MAL else 0)
