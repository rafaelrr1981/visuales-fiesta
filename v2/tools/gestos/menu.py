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
        # el sitio y la vuelta (29-dic-2026): un toque donde sea lo abre en el centro con la primera marcada; tras cambiar un valor, otro dedo ↕ vuelve a sacar la tira
        ve = lambda que, ok, x='': (print('bien' if ok else 'MAL ', nom.ljust(10), que.ljust(34), x, flush=True), ok or MAL.append((nom, que)))
        caja = lambda: g.evaluate("(()=>{const o=document.querySelector('.dz .dzo').getBoundingClientRect(),n=document.querySelector('.dz .dzn'),s=n.querySelector('span').getBoundingClientRect(),b=n.querySelector('b').getBoundingClientRect();return{on:T.dz.e.classList.contains('on'),lis:T.dz.lis,x:o.x+o.width/2,y:o.y+o.height/2,n:n.innerText.trim(),izq:Math.min(s.left,b.left),der:Math.max(s.right,b.right),k:T.dz.L[T.dz.i]?.k}})()")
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
        # sin menú (30-dic-2026): 1 dedo ↔ gira (o la cantidad si no es 3D), ↕ velocidad; 2 dedos ↔ luz, ↕ aspecto; pellizco, zoom. El aviso, siempre en el mismo sitio, arriba y en el centro, con nombre, número y barra
        aviso = lambda: g.evaluate("(()=>{const e=T.dz.eh,r=e.getBoundingClientRect(),u=e.querySelector('u').getBoundingClientRect(),i=e.querySelector('i').getBoundingClientRect();return{on:e.classList.contains('on'),x:Math.round(r.x+r.width/2),y:Math.round(r.y),b:Math.round(r.bottom),t:e.innerText.trim().replace(/\\s+/g,' '),barra:+(u.width/i.width).toFixed(2),centro:T.dz.e.classList.contains('on')}})()")
        vals = lambda: g.evaluate("(()=>{const s=__g.spec(),K=[s.h1?.x||s.h1?.k,s.v1?.k,s.h2?.k,s.v2?.k,s.p2?.k];return[K,K.map(k=>k&&(T.cur[k]??T.ALLP[k].d))]})()")
        def dedos(P0, P1, n=10):   # de P0 a P1, con uno o dos dedos; mira el aviso a mitad
            t('touchStart', [(i, *q) for i, q in enumerate(P0)]); g.wait_for_timeout(25)
            for k in range(1, n + 1): t('touchMove', [(i, a[0] + (b_[0] - a[0]) * k / n, a[1] + (b_[1] - a[1]) * k / n) for i, (a, b_) in enumerate(zip(P0, P1))]); g.wait_for_timeout(18)
            z = aviso(); t('touchEnd', []); g.wait_for_timeout(150); return z
        X, Y = w * .5, h * .55; sitios = set()
        for n in ('Cara · Oro', 'Cuerpo 3D · Tu cara', 'Esculturas · Medusa', 'Recinto · Murallas', 'Mesa · Cebra naranja', 'Nube · Hielo'):
            if not g.evaluate("n=>{const i=T.all().findIndex(p=>p.name===n);if(i>=0)T.selectPreset(i);return i>=0}", n): MAL.append((nom, 'no existe', n)); continue
            g.wait_for_timeout(900)
            for i, que, P0, P1 in ((0, '1 dedo ↔', [(X, Y)], [(X + 80, Y + 3)]), (1, '1 dedo ↕', [(X, Y)], [(X + 2, Y - 80)]), (2, '2 dedos ↔', [(X - 60, Y), (X + 20, Y + 10)], [(X, Y), (X + 80, Y + 10)]), (3, '2 dedos ↕', [(X - 60, Y), (X + 20, Y + 10)], [(X - 60, Y - 80), (X + 20, Y - 70)]), (4, 'pellizco', [(X - 30, Y), (X + 30, Y)], [(X - 75, Y), (X + 75, Y)])):
                for vez in range(12):   # se repite al revés (ya estaba en el tope) y más largo (los que van de uno en uno), o porque en una máquina lenta el movimiento llega pasado HOLD
                    g.evaluate("T.dz.cierra(),T.dz.avisaYa()"); g.wait_for_timeout(120); K, a = vals()
                    if not K[i]: break
                    f = (1, -1, 2.5, -2.5)[vez % 4] if i < 4 else 1; z = dedos(P0, [(u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f) for u, v in zip(P0, P1)]); d = vals()[1]; cam = [K[j] for j in range(5) if a[j] != d[j]]
                    if cam == [K[i]] and z['on']: break
                if not K[i]: continue
                ve(f'{n}: {que} = {K[i]}', cam == [K[i]] and z['on'] and not z['centro'] and abs(z['x'] - w / 2) < 2 and z['b'] < h * .25 and len(z['t'].split()) > 1, (z['t'], z['barra'])); sitios.add((z['x'], z['y']))
        ve('el aviso, siempre en el mismo sitio', len(sitios) == 1, sitios); g.wait_for_timeout(1500)
        for _ in range(40):   # en las máquinas de GitHub los relojes de la página llegan tarde
            if not aviso()['on']: break
            g.wait_for_timeout(200)
        ve('  y se va solo', not aviso()['on'])
        # al levantar, el dedo resbala unos píxeles: no puede cambiar la opción en la que estaba parado
        g.evaluate("T.selectPreset(T.all().findIndex(p=>p.name==='Recinto · Murallas'))"); g.wait_for_timeout(500)
        for vez in range(8):   # en las máquinas de GitHub el dedo que resbala tarda más de 90 ms en llegar, y eso ya es moverlo a propósito: se repite
            g.evaluate("T.dz.cierra(),T.dz.fin=0"); [g.evaluate('T.dz.lis') or (toque(X, Y), g.wait_for_timeout(420)) for _ in range(4)]; t('touchStart', [(0, X, Y)]); g.wait_for_timeout(25)
            for k in range(1, 11): t('touchMove', [(0, X, Y - 8 * k)]); g.wait_for_timeout(18)
            g.wait_for_timeout(500 + 250 * vez); n1 = est()['i']; t('touchMove', [(0, X, Y - 86)]); t('touchEnd', []); g.wait_for_timeout(120)
            if est()['i'] == n1: break
        ve('al levantar no salta de opción', est()['i'] == n1, (n1, est()['i'], vez))
        # sensibilidad: a paso lento, 6,8 px de dedo por opción
        g.evaluate("T.dz.cierra(),T.dz.fin=0"); [g.evaluate('T.dz.lis') or (toque(X, Y), g.wait_for_timeout(420)) for _ in range(4)]; t('touchStart', [(0, X, Y)]); g.wait_for_timeout(25)
        for k in range(1, 31): t('touchMove', [(0, X, Y - 4 * k)]); g.wait_for_timeout(30)
        n1 = est()['i']; t('touchEnd', []); ve('sensibilidad: unas 15 opciones en 120 px', 12 <= n1 <= 20, n1)
        if er: MAL.append((nom, 'errores', er[:2])); print(er[:3])
        b.close()
print('TODO BIEN' if not MAL else f'{len(MAL)} FALLOS'); raise SystemExit(1 if MAL else 0)
