import sys,os,time,json,base64,subprocess
from playwright.sync_api import sync_playwright
PUERTO=int(os.environ.get('PUERTO','8765')); SALIDA=os.environ.get('SALIDA','/tmp/orbita')
def abre(p,vp=(412,915)):
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    c=b.new_context(viewport={'width':vp[0],'height':vp[1]},service_workers='block'); g=c.new_page(); g.set_default_timeout(560000); g.er=[]
    g.on('pageerror',lambda e:g.er.append(str(e)[:300]))
    g.add_init_script("try{localStorage.setItem('vf2.quality','1');localStorage.setItem('vf2.autoQ','false')}catch{}"); g.goto(f'http://localhost:{PUERTO}/v2/index.html'); g.wait_for_function('window.__g&&window.__appOK',timeout=90000); time.sleep(2); g.evaluate("document.getElementById('start')?.remove()"); return b,g

# piel con pecas por todas partes (también en los lados) y pelo rapado, para saber si cada vista aporta detalle de verdad
MARCA_JS = """async (c) => { const T = c.tex, S = T.width, d = T.data, h = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }, C = 22;
  for (let y = 0; y < S * 0.9; y++) for (let x = 0; x < S; x++) { const i = Math.floor(x / C), j = Math.floor(y / C); let k = 1; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const cx = (i + a + 0.2 + 0.6 * h(i + a, j + b)) * C, cy = (j + b + 0.2 + 0.6 * h(j + b + 7, i + a)) * C, r = 2.5 + 4 * h(i + a + 3, j + b + 5), e = Math.hypot(x - cx, y - cy); if (e < r + 1.5) k = Math.min(k, 0.6 + 0.4 * Math.min(1, Math.max(0, (e - r + 1.5) / 3))); }
    const o = (y * S + x) * 4; for (let q = 0; q < 3; q++) d[o + q] = Math.min(255, d[o + q] * k * (0.95 + 0.1 * h(x, y))); }
  c.tin = null; c.pelo = { ...c.pelo, estilo: 'rapado' }; return c; }"""

if os.environ.get('MARCA') == '0': MARCA_JS = 'async (c) => c'   # la persona tal cual sale (pelo largo, sin pecas)
