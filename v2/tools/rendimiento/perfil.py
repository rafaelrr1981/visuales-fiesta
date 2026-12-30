# perfil.py 'Preset A|Preset B' [cámara.mjpeg] [segundos]: en qué se va el tiempo del PROCESADOR (el hilo del dibujo) en cada fotograma, función a función. Para cuando el informe del móvil da más de 12 ms de procesador.
import sys, glob, os, json, re, collections
from playwright.sync_api import sync_playwright
AQ = os.path.dirname(os.path.abspath(__file__)); A = sys.argv[1:]; sys.path.insert(0, AQ); sys.argv = ['x']; import revisa as V
NOM = A[0].split('|'); cam = A[1] if len(A) > 1 and A[1] else None; seg = float(A[2]) if len(A) > 2 else 8; TOP = int(os.environ.get('TOP', 16))
with sync_playwright() as p:
    pu = V.sirve(V.RAIZ); ch = glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome'); ar = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] + (['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + cam] if cam else [])
    b = p.chromium.launch(**({'executable_path': ch[0]} if ch else {}), args=ar); g = b.new_context(viewport={'width': 412, 'height': 740}, has_touch=True, is_mobile=True, service_workers='block').new_page()
    src = open(V.RAIZ + '/v2/app.js').read() + "\n;window.T={all,selectPreset,get cur(){return cur},get R(){return R},hs:hideStart,cam:startCamera};"
    g.route('**/*', lambda r: r.fulfill(body=src, content_type='text/javascript') if r.request.url.split('?')[0].endswith('/v2/app.js') else r.continue_() if '127.0.0.1' in r.request.url or r.request.url.startswith('blob:') else r.abort())
    g.goto(f'http://127.0.0.1:{pu}/v2/index.html?test=1'); g.wait_for_function('window.T&&T.R', timeout=90000); g.evaluate("T.hs();window.__lv=t=>{const q=t*2%1;return[.7*Math.exp(-q*4),.4,.3*Math.exp(-(t*8%1)*4),q<.1?1:0]};document.body.classList.add('hidden')")
    if cam: g.evaluate("T.cam('user').then(()=>1,e=>String(e))"); g.wait_for_timeout(2500)
    c = g.context.new_cdp_session(g); c.send('Profiler.enable'); c.send('Profiler.setSamplingInterval', {'interval': 250})
    for n in NOM:
        i = g.evaluate("n=>{const i=T.all().findIndex(p=>p.name===n);if(i>=0)T.selectPreset(i);return i}", n)
        if i < 0: print('no existe', n); continue
        g.wait_for_timeout(14000); g.evaluate("(()=>{const o=T.R.draw.bind(T.R);window.__f=0;if(!T.R.__p){T.R.__p=1;T.R.draw=(...a)=>{window.__f++;return o(...a)}}})()"); c.send('Profiler.start'); g.wait_for_timeout(int(seg * 1000)); f = g.evaluate('window.__f'); P = c.send('Profiler.stop')['profile']
        N = {x['id']: x for x in P['nodes']}; pa = {h: x['id'] for x in P['nodes'] for h in x.get('children', [])}; self_ = collections.Counter(); tot = collections.Counter()
        nom = lambda x: f"{x['callFrame']['functionName'] or '(anónima)'} · {x['callFrame']['url'].split('/')[-1].split('?')[0]}:{x['callFrame']['lineNumber'] + 1}"
        for s, d in zip(P['samples'], P['timeDeltas']):
            x = N[s]; q = nom(x); self_[q] += d; vis = set(); y = s
            while y is not None:
                z = nom(N[y]); z in vis or tot.update({z: d}); vis.add(z); y = pa.get(y)
        oc = sum(d for s, d in zip(P['samples'], P['timeDeltas']) if N[s]['callFrame']['functionName'] not in ('(idle)', '(program)')); f = max(1, f); print(f"\n== {n}: {f} fotogramas, {oc / f / 1000:.1f} ms de procesador cada uno")
        print('  propio:'); [print(f'   {v / f / 1000:6.2f} ms  {k}') for k, v in self_.most_common(TOP + 3) if '(idle)' not in k and '(program)' not in k]
        print('  con lo que llama:'); [print(f'   {v / f / 1000:6.2f} ms  {k}') for k, v in tot.most_common(TOP + 8) if '(idle)' not in k and '(program)' not in k and '(root)' not in k]
    b.close()
