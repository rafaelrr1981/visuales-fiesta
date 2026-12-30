# enumera.py [regex]: ¿algún motor copia o recorre los mandos enteros ({ ...P }, Object.keys(P), JSON.stringify(P))? Desde que P hereda del preset (mandos.js) eso los perdería. Un preset por motor, o los del regex.
import sys, glob, os, json, re
from playwright.sync_api import sync_playwright
AQ = os.path.dirname(os.path.abspath(__file__)); A = sys.argv[1:]; sys.path.insert(0, AQ); sys.argv = ['x']; import revisa as V
MAL = {}; er = []
with sync_playwright() as p:
    pu = V.sirve(V.RAIZ); ch = glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome'); b = p.chromium.launch(**({'executable_path': ch[0]} if ch else {}), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']); g = b.new_context(viewport={'width': 240, 'height': 320}, service_workers='block').new_page(); g.on('pageerror', lambda e: er.append(str(e)[:300]))
    app = open(V.RAIZ + '/v2/app.js').read() + "\n;window.T={all,selectPreset,get cur(){return cur},get R(){return R},hs:hideStart,cam:startCamera};"; man = open(V.RAIZ + '/v2/mandos.js').read(); t = 'P[k] = serie[k]; return P;'; assert man.count(t) == 1
    man = man.replace(t, "P[k] = serie[k]; return new Proxy(P, { ownKeys(o) { const s = new Error().stack.split('\\n').slice(2, 5).map(x => x.trim().replace(/https?:\\/\\/[^/]*\\//, '')).join(' < '); (self.__E ||= {})[s] = c.name; return Reflect.ownKeys(o); } });")
    g.route('**/*', lambda r: r.fulfill(body=app, content_type='text/javascript') if r.request.url.split('?')[0].endswith('/v2/app.js') else r.fulfill(body=man, content_type='text/javascript') if r.request.url.split('?')[0].endswith('/v2/mandos.js') else r.continue_() if '127.0.0.1' in r.request.url or r.request.url.startswith('blob:') else r.abort())
    g.goto(f'http://127.0.0.1:{pu}/v2/index.html?test=1'); g.wait_for_function('window.T&&T.R', timeout=90000); g.evaluate("T.hs();window.__lv=t=>{const q=t*2%1;return[.7*Math.exp(-q*4),.4,.3*Math.exp(-(t*8%1)*4),q<.1?1:0]};T.cam('user').catch(()=>{})")
    L = g.evaluate("re=>{const V=new Map();T.all().forEach((p,i)=>{if(p.oculto)return;if(re){if(new RegExp(re).test(p.name))V.set(i,[i,p.name]);return}const f=p.name.split(' · ')[0],k=(p.view||'cloud')+'|'+f+(p.nvFx??'')+(p.hdFx||'')+(p.dlEsc??'')+(p.cuEstilo??'')+(p.p2Modo??'')+(p.p3Engine??'')+(p.cbModo??'');if(!V.has(k))V.set(k,[i,p.name])});return [...V.values()]}", A[0] if A else ''); print(len(L), 'presets', flush=True)
    for i, n in L: g.evaluate('i=>T.selectPreset(i)', i); g.wait_for_timeout(1900)
    for s, n in (g.evaluate('self.__E||{}')).items(): print('ENUMERA', n, '|', s)
    print('errores', list(dict.fromkeys(er))[:6]); b.close()
