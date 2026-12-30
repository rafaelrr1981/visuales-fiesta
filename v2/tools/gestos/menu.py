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
        c = x.new_cdp_session(g); os.environ.get('LENTO') and c.send('Emulation.setCPUThrottlingRate', {'rate': float(os.environ['LENTO'])}); t = lambda k, pts: c.send('Input.dispatchTouchEvent', {'type': k, 'touchPoints': [{'x': a, 'y': o, 'id': i} for i, a, o in pts]})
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
        est = lambda: g.evaluate("({on:T.dz.on,lis:T.dz.lis,k:T.dz.L[T.dz.i]?.k,i:T.dz.i,v:Object.fromEntries(T.dz.L.filter(q=>!q.rel).map(q=>[q.k,T.cur[q.k]]))})")
        cx, cy = w * .55, h * .5
        def elige():   # abre la lista, baja unas filas y suelta: queda la línea del elegido
            g.evaluate("T.dz.cierra(),T.dz.fin=0"); g.wait_for_timeout(700); [g.evaluate('T.dz.lis') or (toque(cx, cy), g.wait_for_timeout(420)) for _ in range(4)]; arrastra(cx, cy + 60, 0, -150); return est()   # en una máquina lenta el primer toque puede pasar por dedo quieto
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
        prueba('Android corta el gesto y sigue', lambda: [arrastra(cx, cy, 90, 3, corta=True), arrastra(cx, cy, 90, 3)])
        # el sitio y la vuelta (29-dic-2026): un toque donde sea lo abre en el centro con la primera marcada; tras cambiar un valor, otro dedo ↕ vuelve a sacar la tira. Con el menú cerrado, la velocidad y la cantidad salen junto al dedo
        ve = lambda que, ok, x='': (print('bien' if ok else 'MAL ', nom.ljust(10), que.ljust(34), x, flush=True), ok or MAL.append((nom, que)))
        caja = lambda: g.evaluate("(()=>{const o=document.querySelector('.dz .dzo').getBoundingClientRect(),n=document.querySelector('.dz .dzn'),s=n.querySelector('span').getBoundingClientRect(),b=n.querySelector('b').getBoundingClientRect();return{on:T.dz.e.classList.contains('on'),lis:T.dz.lis,x:o.x+15,y:o.y+15,n:n.innerText.trim(),izq:Math.min(s.left,b.left),der:Math.max(s.right,b.right),k:T.dz.L[T.dz.i]?.k}})()")
        def medio(X, Y, dx, dy, n=10, quieto=0):   # como arrastra, pero mira a mitad del gesto
            t('touchStart', [(0, X, Y)]); g.wait_for_timeout(25)
            for i in range(1, n + 1): t('touchMove', [(0, X + dx * i / n, Y + dy * i / n)]); g.wait_for_timeout(18)
            if quieto: g.wait_for_timeout(quieto); t('touchMove', [(0, X + dx * 1.1, Y + dy * 1.1)]); g.wait_for_timeout(60)   # un gesto largo: al soltar no puede saltar al centro
            z = caja(); t('touchEnd', []); g.wait_for_timeout(120); return z
        g.evaluate("T.selectPreset(T.all().findIndex(p=>p.name==='Recinto · Murallas'))"); g.wait_for_timeout(500)
        for px, py in ((.55, .5), (.12, .3), (.9, .75), (.3, .8), (.75, .25)):
            X, Y = w * px, h * py; en = lambda z: abs(z['x'] - w / 2) < 2 and abs(z['y'] - h / 2) < 2
            g.evaluate("T.selectPreset(T.all().findIndex(p=>p.name==='Recinto · Murallas'))"); g.wait_for_timeout(400)   # si no, el ajuste anterior (Mosh) se queda puesto y ahoga la máquina
            g.evaluate("T.dz.cierra(),T.dz.fin=0"); g.wait_for_timeout(700); [g.evaluate('T.dz.lis') or (toque(X, Y), g.wait_for_timeout(420)) for _ in range(4)]; z = caja(); ve(f'toque en {px},{py}: centro y primera', z['lis'] and en(z) and est()['i'] == 0, (z['x'], z['y'], est()['i']))
            baja = py < .4; z = medio(X, Y, 3, 45 if baja else -45); n1 = est()['i']; ve(f'  dedo {"abajo" if baja else "arriba"}: baja por la lista', z['lis'] and en(z) and n1 >= 2, n1)   # la tira corre 2,2 veces lo que el dedo (SENS en deslizar.js): con los 100 px de antes llegaba al final de la lista
            z = medio(X, Y, 60 if px < .5 else -60, 3); ve('  ↔ cambia ese, en el centro', z['on'] and not z['lis'] and en(z) and z['izq'] >= 0 and z['der'] <= w and est()['i'] == n1, z)
            g.wait_for_timeout(1500); z = medio(X, Y, 3, 27 if baja else -27); ve('  y luego ↕ vuelve la tira', z['lis'] and en(z) and est()['i'] > n1, (est()['i'], z['n'])); z2 = caja(); ve('  al levantar queda el círculo', z2['on'] and not z2['lis'])
            [toque(X, Y), g.wait_for_timeout(420)]; ve('  otro toque: otra vez la primera', est()['i'] == 0 and est()['lis'])
        g.evaluate("T.dz.espera()"); g.wait_for_timeout(6900); ve('a los 6 s se va', not caja()['on'])
        for que, dx, dy in (('menú cerrado, ↔ velocidad', 70, 2), ('menú cerrado, ↕ cantidad', 2, -70)):
            X, Y = w * .6, h * .55
            for _ in range(5):   # en una máquina lenta el primer movimiento llega pasado HOLD y eso ya es «mantener y girar», que no saca círculo: se repite, como con el toque
                g.evaluate("T.dz.cierra()"); g.wait_for_timeout(300); z = medio(X, Y, dx, dy, quieto=1700)
                if z['on']: break
            ve(que + ': junto al dedo', z['on'] and abs(z["x"] - X) < 90 and abs(z['y'] - Y) < 80, z['n']); z = caja(); ve('  al soltar no se mueve', not z['on'] or abs(z['x'] - X) < 90 and abs(z['y'] - Y) < 80, (z['x'], z['y'])); g.wait_for_timeout(1500)
            for _ in range(40):   # en las máquinas de GitHub los relojes de la página llegan tarde: se espera hasta 8 s más. Si no se fuera nunca, sigue saliendo mal
                if not caja()['on']: break
                g.wait_for_timeout(200)
            ve('  y se va solo', not caja()['on'])
        g.evaluate("T.dz.cierra()"); t('touchStart', [(0, w * .4, h * .5), (1, w * .6, h * .5)]); g.wait_for_timeout(30)
        for i in range(10): t('touchMove', [(0, w * .4, h * .5 - i * 9), (1, w * .6, h * .5 - i * 9)]); g.wait_for_timeout(18)
        z = caja(); t('touchEnd', []); ve('dos dedos ↕: junto a ellos', z['on'] and abs(z['x'] - w * .5) < 75 and abs(z['y'] - h * .5) < 80, z['n'])
        if er: MAL.append((nom, 'errores', er[:2])); print(er[:3])
        b.close()
print('TODO BIEN' if not MAL else f'{len(MAL)} FALLOS'); raise SystemExit(1 if MAL else 0)
