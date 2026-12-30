# menu_mando.py: el menú de deslizar en el teléfono del mando, con la app de verdad al otro lado (WebRTC). El menú sale en el centro, los gestos sin menú salen arriba y ↕ vuelve a abrir la tira tras cambiar un valor.
# Hace falta el servidor en 8780 (raíz del repositorio) y PeerJS en 9000 (npm i peer)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../mapa'); from base import *
SRC = open(os.path.dirname(os.path.abspath(__file__)) + '/../../app.js').read() + "\n;window.T={all,selectPreset,mando,dz,get cur(){return cur},hideStart:typeof hideStart!=='undefined'?hideStart:null};"; MAL = 0
def ve(n, ok, x=''):
    global MAL; MAL += not ok; print('bien' if ok else 'MAL ', n, x, flush=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-features=WebRtcHideLocalIpsWithMdns', '--allow-loopback-in-peer-connection']); er = []
    def r(x):
        u = x.request.url
        if u.split('?')[0].endswith('/v2/app.js'): x.fulfill(body=SRC, content_type='text/javascript')
        elif '127.0.0.1' in u or u.startswith(('blob', 'data')): x.continue_()
        else: x.abort()
    c = b.new_context(viewport={'width': 640, 'height': 360}, service_workers='block'); c.route('**/*', r); a = c.new_page(); a.on('pageerror', lambda e: er.append('app ' + str(e)[:200])); a.add_init_script("try{localStorage.setItem('vf2.autoQ','false');localStorage.setItem('vf2.quality','0.4')}catch{}")
    a.goto('http://127.0.0.1:8780/v2/index.html?sig=127.0.0.1:9000/'); a.wait_for_function('window.T', timeout=60000); a.wait_for_timeout(1500); a.evaluate("T.hideStart&&T.hideStart();T.selectPreset(T.all().findIndex(p=>p.name==='Recinto · Murallas'));T.mando.abre()"); a.wait_for_timeout(2500); u = a.evaluate('T.mando.url()')
    c2 = b.new_context(viewport={'width': 384, 'height': 824}, has_touch=True, is_mobile=True, service_workers='block'); c2.route('**/*', r); m = c2.new_page(); m.on('pageerror', lambda e: er.append('mando ' + str(e)[:200])); m.goto(u)
    m.wait_for_function("document.getElementById('pnow')?.textContent.includes('Murallas')", timeout=60000); m.wait_for_timeout(800); C = c2.new_cdp_session(m)
    t = lambda k, P: C.send('Input.dispatchTouchEvent', {'type': k, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(P)]})
    V = "(()=>{const e=document.querySelector('.dz'),o=e.querySelector('.dzo').getBoundingClientRect();return{c:e.className,n:e.querySelector('.dzn').innerText.replace(/\\n/g,' '),x:o.x+o.width/2,y:o.y+o.height/2}})()"
    H = "(()=>{const e=document.querySelector('.dzh'),r=e.getBoundingClientRect();return{on:e.classList.contains('on'),n:e.innerText.trim().replace(/\\s+/g,' '),x:Math.round(r.x+r.width/2),y:Math.round(r.y),menu:document.querySelector('.dz').classList.contains('on')}})()"
    def tr(P, dx, dy, espera=250):
        t('touchStart', P); m.wait_for_timeout(20)
        for i in range(1, 13): t('touchMove', [(x + dx * i / 12, y + dy * i / 12) for x, y in P]); m.wait_for_timeout(18)
        m.wait_for_timeout(espera); v = m.evaluate(V); t('touchEnd', []); m.wait_for_timeout(200); return v
    def tr2(P, dx, dy):
        t('touchStart', P); m.wait_for_timeout(20)
        for i in range(1, 13): t('touchMove', [(x + dx * i / 12, y + dy * i / 12) for x, y in P]); m.wait_for_timeout(18)
        m.wait_for_timeout(900); v = m.evaluate(H); t('touchEnd', []); m.wait_for_timeout(300); return v
    S = []
    for que, P, dx, dy in (('1 dedo ↔', [(230, 420)], 70, 2), ('1 dedo ↕', [(230, 420)], 2, -80), ('2 dedos ↔', [(120, 400), (250, 400)], 70, 2), ('2 dedos ↕', [(120, 400), (250, 400)], 2, -80)):
        v = tr2(P, dx, dy); ve('menú cerrado, ' + que + ': arriba y con nombre', v['on'] and not v['menu'] and v['n'] != '', v); S.append((v['x'], v['y'])); m.wait_for_timeout(500)
    ve('siempre en el mismo sitio', len(set(S)) == 1, S[0]); m.wait_for_timeout(1800); ve('  y se va', not m.evaluate(H)['on'])
    t('touchStart', [(230, 420)]); m.wait_for_timeout(50); t('touchEnd', []); m.wait_for_timeout(250); R = m.evaluate("(()=>{const r=document.getElementById('menu').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]})()"); en = lambda v: abs(v['x'] - R[0]) < 2 and abs(v['y'] - R[1]) < 2; v = m.evaluate(V); ve('un toque abre la tira en el centro', 'lis' in v['c'] and en(v), v)
    v = tr([(230, 470)], 2, -120); ve('↕ elige', 'lis' in v['c'], v['n']); v = tr([(230, 470)], 60, 2); ve('↔ cambia', 'lis' not in v['c'] and en(v), v); m.wait_for_timeout(2000); v = tr([(110, 600)], 2, -70); ve('a los 2 s, ↕ vuelve a abrir la tira', 'lis' in v['c'] and en(v), v); m.wait_for_timeout(6900); ve('a los 6 s se va', 'on' not in m.evaluate(V)['c'])
    ve('sin errores', not er, er[:3]); b.close()
print('fallos:', MAL)
