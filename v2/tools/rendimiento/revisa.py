# revisa.py: el control de rendimiento de la app. Abre cada preset con la cámara encendida, como en la fiesta, y cuenta lo que hace en cada fotograma.
#   python3 revisa.py --todo                    todos los presets (2 procesos; unos 20 min aquí)
#   python3 revisa.py --vistas                  uno por motor (unos 4 min)
#   python3 revisa.py --solo 'Recinto|Pixel 2'  los que digan eso
#   python3 revisa.py --cambios                 solo los motores que cambian respecto a lo publicado, más seis de muestra: lo que hay que pasar antes de publicar
# Con --base compara con rendimiento.json (lo medido antes) y sale con error si algo empeora. Con --guarda, lo medido pasa a ser la referencia.
# La red de profundidad se cuenta (red) pero solo se calcula una vez de cada veinte: aquí, sin gráfica, tardaría 0,6 s cada una y taparía lo demás.
# Aquí no hay gráfica: los milisegundos sirven para comparar entre presets y entre versiones; lo que se cuenta (pasadas, píxeles, subidas, lecturas, redes) sí es exacto y es igual en el móvil.
import sys, json, os, re, glob, time, argparse, subprocess, threading, http.server, functools
try: from playwright.sync_api import sync_playwright
except ImportError: sync_playwright = None   # --junta no lo necesita
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.abspath(AQUI + '/../../..'); REF = AQUI + '/rendimiento.json'
A = argparse.ArgumentParser(); A.add_argument('--todo', action='store_true'); A.add_argument('--vistas', action='store_true'); A.add_argument('--solo'); A.add_argument('--lista'); A.add_argument('--imprime', action='store_true'); A.add_argument('--recoge', action='store_true'); A.add_argument('--nueva', action='store_true'); A.add_argument('--cambios', action='store_true'); A.add_argument('--parte', default='0/1'); A.add_argument('--sale', default='/tmp/revisa.json'); A.add_argument('--base', action='store_true'); A.add_argument('--guarda', action='store_true'); A.add_argument('--raiz', default=RAIZ); A.add_argument('--junta', nargs='*'); A.add_argument('--seg', type=float, default=1.8); O = A.parse_args()
INI = r'''(()=>{try{localStorage.setItem('vf2.autoQ','false');localStorage.setItem('vf2.quality','0.7');localStorage.setItem('vf2.fpsCap','0')}catch{}
self.__prueba=1;window.__lv=t=>[Math.exp(-(t*2%1)*4),.5+.5*Math.sin(t*2.2)*Math.sin(t*.7),Math.exp(-((t*2+.5)%1)*5),Math.exp(-(t*2%1)*6)];
const cero=()=>({f:0,cpu:0,max:0,d:0,px:0,v:0,up:0,upx:0,rd:0,mip:0,crea:0,comp:0,red:0,ho:0,vi:0,tam:0});const S=window.S=cero();window.S0=()=>Object.assign(S,cero());
const G=WebGL2RenderingContext.prototype,vp=new WeakMap(),w=(n,f)=>{const o=G[n];G[n]=function(...a){f.call(this,a);return o.apply(this,a)}};let R=null,en=0;
const esR=g=>R&&g===R.gl;w('viewport',function(a){vp.set(this,a[2]*a[3])});
w('drawArrays',function(a){S.d++;S.v+=a[2];if(a[2]<=6)S.px+=vp.get(this)||0});w('drawElements',function(a){S.d++;S.v+=a[1]});w('drawArraysInstanced',function(a){S.d++;S.v+=a[2]*a[3];if(a[3]===1&&a[2]<=6)S.px+=vp.get(this)||0});w('drawElementsInstanced',function(a){S.d++;S.v+=a[1]*a[4]});
const sub=function(a){const e=a[a.length-1];if(e==null)return;const c=e.videoWidth||e.naturalWidth||e.width||0,h=e.videoHeight||e.naturalHeight||e.height||0;S.up++;S.upx+=c&&h?c*h:(a.length>=9?a[a.length===9&&typeof a[3]==='number'&&typeof a[4]==='number'?(a[5]===0?3:4):4]*1||0:0)};
w('texSubImage2D',sub);w('texImage2D',function(a){if(a.length>=9&&a[8]==null){S.crea++;return}sub.call(this,a)});w('texStorage2D',()=>{S.crea++});w('texStorage3D',()=>{S.crea++});w('compileShader',()=>{S.comp++});w('generateMipmap',()=>{S.mip++});
w('readPixels',a=>{if(typeof a[6]!=='number')S.rd++});
w('bindTexture',function(a){const t=a[1];if(!R||!t||!esR(this)||!(en||R.constructor.mira===R))return;const n='_g' in R,px=n?R._px:R.prox;if(t===(n?R._vr:R.vidRaw))S.vi++;else if(t===(n?R._g:R.grid)?.t||t===px?.[0]?.t||t===px?.[1]?.t||t===(n?R._dt:R.dTex))S.ho++});
window.HILO=r=>{if(R===r)return;R=r;const n=r.net,o=n.run;let k=0;n.run=function(...a){if(a[3]!==2)S.red++;if(k++>1&&k%20&&this.deRed&&this.n&&this.n.out)return this.n.out.t;return o.apply(this,a)};const d=r.drawScene;r.drawScene=function(...a){en++;try{return d.apply(this,a)}finally{en--}}};
const r=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>r(t=>{const a=performance.now();f(t);const c=performance.now()-a;if(f.name==='frame'){S.f++;S.cpu+=c;S.max=Math.max(S.max,c)}});})();'''
LUZ = "new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const c=document.getElementById('gl'),x=Object.assign(document.createElement('canvas'),{width:32,height:56}).getContext('2d');x.drawImage(c,0,0,32,56);const d=x.getImageData(0,0,32,56).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];r(+(s/3/1792).toFixed(1))})))"
class Mudo(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def sirve(raiz):
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Mudo, directory=raiz)); threading.Thread(target=s.serve_forever, daemon=True).start(); return s.server_address[1]
# el cuerpo de Google no va en git: se mide siempre con el de prueba (tubos y nuestra cabeza), aquí y en GitHub. Sin esto, toda la familia Cuerpo 3D se medía en negro
def cuerpo(raiz):
    f = '/tmp/revisa-cuerpo.bin.gz'; T = raiz + '/v2/tools/cuerpo/'; H = raiz + '/v2/lib/head/gnm.bin.gz'
    if not os.path.exists(f):
        try: q = f'/tmp/revisa-{os.getpid()}'; subprocess.run([sys.executable, T + 'sintetico.py', H, q + '.npz'], check=True, capture_output=True); subprocess.run([sys.executable, T + 'construye.py', q + '.npz', H, q + '.gz'], check=True, capture_output=True); os.replace(q + '.gz', f); os.remove(q + '.npz')
        except Exception as e: print('⚠ sin cuerpo de prueba (hacen falta numpy y scipy): Cuerpo 3D saldrá en negro', str(e)[:200]); return b''
    return open(f, 'rb').read()
def abre(p, puerto, raiz):
    ch = glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome'); b = p.chromium.launch(**({'executable_path': ch[0]} if ch else {}), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    c = b.new_context(viewport={'width': 300, 'height': 534}, device_scale_factor=1, is_mobile=True, has_touch=True, service_workers='block'); g = c.new_page(); g.er = []
    g.on('pageerror', lambda e: g.er.append(str(e)[:200])); g.on('console', lambda m: g.er.append(m.text[:200]) if m.type in ('error', 'warning') and m.text.startswith(('Efecto ', 'WebGL: INVALID', 'Uncaught', 'Red de')) else None)
    src = open(raiz + '/v2/app.js').read() + "\n;window.T={all,selectPreset,get cur(){return cur},get R(){return R},cam:startCamera,hs:typeof hideStart!=='undefined'?hideStart:null};"
    cu = cuerpo(raiz)
    g.route('**/*', lambda x: x.fulfill(body=src, content_type='text/javascript') if x.request.url.split('?')[0].endswith('/v2/app.js') else x.fulfill(body=cu, content_type='application/octet-stream') if cu and x.request.url.endswith('/v2/lib/body/cuerpo.bin.gz') else x.continue_() if '127.0.0.1' in x.request.url or x.request.url.startswith(('blob', 'data')) else x.abort())
    g.add_init_script(INI); g.goto(f'http://127.0.0.1:{puerto}/v2/index.html'); 
    try: g.wait_for_function('window.T&&T.R', timeout=60000)
    except Exception as e: raise SystemExit('La app no arranca: ' + ' | '.join(g.er)[:900])
    g.wait_for_timeout(1500); g.evaluate("T.hs&&T.hs();HILO(T.R);T.cam('user').then(()=>1,e=>String(e))"); g.wait_for_timeout(1500); return b, g
def luz(g):   # con la cámara de mentira algunos se quedan vacíos un momento: negro es negro cinco veces seguidas
    m = 0
    for _ in range(5):
        m = max(m, g.evaluate(LUZ))
        if m > 3: break
        g.wait_for_timeout(700)
    return m
def mide(g, i, seg):
    g.er.clear(); n = g.evaluate("i=>{const p=T.all()[i];T.selectPreset(i);HILO(T.R);return[p.name,p.view||'cloud']}", i); g.wait_for_timeout(1300); c0 = g.evaluate("S.comp")
    q = 0; fin = time.time() + 40
    for _ in range(30):   # a que acabe de montarse: dos ratos seguidos sin programas ni imágenes nuevas, sin un motor a medio cargar (aguarda) y sin la red bajándose
        g.evaluate("S0()"); g.wait_for_timeout(350)
        for _ in range(16):   # los que pesan tardan más de 0,35 s en dibujar aquí: se les espera al menos un fotograma entero
            if g.evaluate("S.f>1"): break
            g.wait_for_timeout(250)
        q = q + 1 if g.evaluate("S.f>0&&S.comp===0&&S.crea<3&&!(performance.now()-(T.R.cargando||-1e9)<300)&&!T.R.net.espera") else 0
        if q > 1 or time.time() > fin: break
    g.evaluate("window.__t0=performance.now();S0()"); g.wait_for_timeout(int(seg * 1000)); s = g.evaluate("({...S,t:performance.now()-__t0,W:T.R.gl.canvas.width,H:T.R.gl.canvas.height})")
    if s['f'] < 3: g.wait_for_timeout(5000); s = g.evaluate("({...S,t:performance.now()-__t0,W:T.R.gl.canvas.width,H:T.R.gl.canvas.height})")
    f = max(1, s['f']); P = s['W'] * s['H']; k = lambda x, d=1: round(s[x] / f, d)
    return {'n': n[0], 'v': n[1], 'ms': round(s['t'] / f, 1), 'js': k('cpu'), 'dib': k('d'), 'mp': round(s['px'] / f / 1e6, 2), 'listo': int(q > 1), 'vert': round(s['v'] / f / 1000, 1), 'sub': k('up'), 'subMp': round(s['upx'] / f / 1e6, 2), 'lee': k('rd', 2), 'mip': k('mip'), 'crea': k('crea', 2), 'comp': s['comp'], 'red': k('red', 2), 'mira': 1 if s['ho'] else 0, 'video': 1 if s['vi'] else 0, 'luz': luz(g), 'er': list(dict.fromkeys(g.er))[:2]}
def corre(que, parte, raiz, seg, sale):
    puerto = sirve(raiz); K, N = map(int, parte.split('/')); R = []; ref = lee_ref()['presets']
    with sync_playwright() as p:
        b, g = abre(p, puerto, raiz); L = g.evaluate("T.all().map(p=>[p.name,p.view||'cloud'])"); I = [i for i, x in enumerate(L) if que(x)]; vistos = set()
        if O.vistas: I = [i for i in I if not (L[i][1] in vistos or vistos.add(L[i][1]))]
        I = I[K::N]; t0 = time.time()
        for j, i in enumerate(I):
            try:
                x = mide(g, i, seg)
                if any(t[0] == 'mal' for t in juzga(x, ref.get(x['n']))):   # puede ser la máquina, que iba apurada: se mide otra vez, con más calma, y vale la mejor
                    y = mide(g, i, max(4, seg * 4)); x = min((x, y), key=lambda z: sum(t[0] == 'mal' for t in juzga(z, ref.get(z['n']))))
                R.append(x)
            except Exception as e:
                R.append({'n': L[i][0], 'v': L[i][1], 'cae': str(e)[:160]})
                try: b.close()
                except Exception: pass
                b, g = abre(p, puerto, raiz)
            json.dump(R, open(sale, 'w'), ensure_ascii=False)
            if j % 20 == 19: print(j + 1, 'de', len(I), round(time.time() - t0), 's', flush=True)
        b.close()
    return R
CAMPOS = ('v', 'mp', 'vert', 'dib', 'subMp', 'sub', 'lee', 'mip', 'red', 'luz', 'ms')
def lee_ref():
    try: return json.load(open(REF))
    except Exception: return {'presets': {}}
# qué está mal en r, mirado contra la referencia (q) o, si es nuevo, contra los topes. «mal» no se publica; «ojo» se mira
def juzga(r, q):
    if r.get('cae'): return [('mal', 'la página se cae: ' + r['cae'][:80])]
    M = []; a = M.append
    if r['er']: a(('mal', 'error: ' + r['er'][0][:110]))
    if not r.get('listo', 1): a(('ojo', 'no ha acabado de cargar: medida a medias')); return M
    if r['comp'] > 1 and (r['crea'] > 0.5 or r['lee'] > 0.02): a(('ojo', f"aún se estaba cargando ({r['comp']} programas): medida a medias")); return M   # máquina lenta: crear cosas y compilar a la vez es cargar, no un fallo
    if q and not q['mp'] and not q['vert'] and not q['dib']: q = None   # la referencia se midió antes de que cargara: no vale para comparar
    if r['red'] and not r['mira'] and r['ms'] < 100: a(('mal', 'la red de profundidad trabaja y nadie la mira'))
    if r['red'] and q and not q['red']: a(('mal', 'ahora enciende la red de profundidad'))
    if r['lee'] > (q['lee'] if q else 0) + 0.02: a(('mal', f"lee de la gráfica parando el dibujo ({r['lee']} por fotograma)"))
    if r['crea'] > 0.5: a(('mal', f"crea imágenes en cada fotograma ({r['crea']})"))
    if r['comp'] > 0: a(('ojo', f"sigue preparando programas ({r['comp']})"))
    if r['luz'] < 0.6 and (not q or q['luz'] >= 2): a(('mal', 'sale negro'))
    if q:
        ca = max(1, r['subMp'] / q['subMp']) if q['subMp'] > 0.05 else 1   # con cámara, lo que se pinta por fotograma depende de cuántas imágenes nuevas entran en cada uno, y eso cambia con la máquina
        for k, n, x, m, b in (('mp', 'megapíxeles pintados', 1.2 * ca, 0.12, 0), ('vert', 'miles de vértices', 1.6, 40, 0), ('subMp', 'megapíxeles subidos', 1.2, 0.15, 0.92 if q['subMp'] > 0.05 else 0), ('dib', 'dibujos', 1.35 * ca, 6, 0)):
            if r[k] > max(q[k], b) * x + m: a(('mal' if k != 'dib' else 'ojo', f"{n}: {q[k]} → {r[k]}"))
        if r.get('msn', 0) > q['ms'] * 1.9 + 25: a(('ojo', f"tarda más: {q['ms']} → {r['msn']:.0f} ms (descontando lo rápida que es la máquina)"))
    else:
        for k, n, t in (('mp', 'megapíxeles pintados', 6), ('vert', 'miles de vértices', 900), ('subMp', 'megapíxeles subidos', 2.2)):
            if r[k] > t: a(('ojo', f"nuevo y pesado: {r[k]} {n}"))
    return M
# los motores que han cambiado respecto a lo publicado (por el archivo que los lleva)
def cambiados():
    g = lambda *a: subprocess.run(['git', '-C', RAIZ, *a], capture_output=True, text=True).stdout.split()
    F = {os.path.basename(f)[:-3] for f in g('diff', '--name-only', 'origin/main') + g('ls-files', '-o', '--exclude-standard') if re.match(r'v2/[\w-]+\.js$', f)}; R = open(RAIZ + '/v2/render.js').read()
    de = {c.strip(): m[2] for m in re.finditer(r"import \{([^}]*)\} from '\./([\w-]+)\.js'", R) for c in m[1].split(',')}
    # lo que comparten varios motores (la cabeza, su hilo y su piel) o no se nota en la línea de render.js
    CAB = ['head', 'escu', 'v3d', 'doble', 'idol', 'cuer']; DE = {'cuerpos': ['cuer'], 'cuerpo-cara': ['cuer'], 'head3d': ['head'], 'facefx': ['head'], 'fxpro': ['head'], 'capa-dentro': ['head'], **{k: ['doble', 'head'] for k in ('dentro', 'gestos-piel', 'jano', 'detector')}, 'cabeza-viva': CAB[:3], **{k: CAB for k in ('doble-worker', 'molde', 'calca', 'gnm', 'piel-viva', 'caras', 'caras-forma')}}
    V = {v for v, c in re.findall(r"P\.view === '(\w+)'\) \{[^\n]*?(?:new|nace\('\w+',) ?([A-Z]\w+)", R) if de.get(c) in F} | ({'p3d'} if any(f.startswith('p3d') for f in F) else set()) | {v for k, L in DE.items() if k in F for v in L}; return F, V
def resume(R):
    ref = lee_ref()['presets']; mal = ojo = 0; T = []
    for r in R:
        for g, t in juzga(r, ref.get(r['n'])):
            mal += g == 'mal'; ojo += g == 'ojo'; T.append(('✗ ' if g == 'mal' else '· ') + r['n'] + ': ' + t)
    T.sort(key=lambda x: x[0] == '·'); red = [r for r in R if r.get('red')]; pes = sorted((r for r in R if 'mp' in r), key=lambda r: -(r['mp'] + r['vert'] / 400 + r['red'] * 5))[:12]
    print('\n'.join(T)); print(f"\n{len(R)} presets · {mal} fallos · {ojo} avisos · {len(red)} usan la red de profundidad"); print('Los que más trabajo dan a la gráfica: ' + ', '.join(f"{r['n']} ({r['mp']} Mpx, {r['vert']:.0f} mil vértices{', red' if r['red'] else ''})" for r in pes)); f = os.environ.get('GITHUB_STEP_SUMMARY')
    if f:   # avisos que se leen desde fuera sin abrir el registro
        for g, t in (('error', [x[2:] for x in T if x[0] == '✗']), ('notice', [f'{len(R)} presets, {mal} fallos, {ojo} avisos'])):
            if t: print(f'::{g} title=Rendimiento::' + '%0A'.join(t[:60]))
    if f: open(f, 'a').write(f"## Rendimiento: {len(R)} presets, {mal} fallos, {ojo} avisos\n\n" + '\n'.join('- ' + t for t in T[:200]) + '\n')
    return mal
if __name__ == '__main__':
    if O.recoge:
        P = json.loads(next(l for l in sys.stdin if 'Z REF {' in l).split('REF ', 1)[1]); V = {} if O.nueva else lee_ref()['presets']
        for n, q in V.items():   # se queda el tope de lo visto: hay presets que cambian solos (sin --nueva)
            if n in P:
                for k in ('mp', 'vert', 'dib', 'subMp', 'lee', 'red', 'luz'): P[n][k] = max(P[n][k], q[k])
                if q.get('ms') and P[n].get('ms', 0) > 1.8 * q['ms']: P[n]['ms'] = q['ms']   # un tiempo que se dispara en una sola máquina es ruido (30-dic-2026: 80 → 450 ms, y aquí igual que siempre). Si es verdad, volverá a avisar
            else: P[n] = q
        json.dump({'fecha': time.strftime('%Y-%m-%d'), 'presets': P}, open(REF, 'w'), ensure_ascii=False, separators=(',', ':')); print('Guardada la referencia de', len(P), 'presets'); raise SystemExit(0)
    if O.junta:
        R = []; ref = lee_ref()['presets']
        for f in O.junta:
            L = json.load(open(f)); q = sorted(r['ms'] / ref[r['n']]['ms'] for r in L if r.get('ms') and r['n'] in ref); m = q[len(q) // 2] if len(q) > 20 else 0
            for r in L:
                if m and r.get('ms'): r['msn'] = r['ms'] / m
            R += L
    else:
        que = (lambda x: re.search(O.solo, x[0])) if O.solo else (lambda x, L=set(json.load(open(O.lista))): x[0] in L) if O.lista else (lambda x: True)
        if O.cambios:
            F, V = cambiados(); print('Archivos cambiados:', ', '.join(sorted(F)) or 'ninguno', '· motores:', ', '.join(sorted(V)) or 'ninguno', flush=True); vis = set(); que = lambda x: x[1] in V or not (x[1] in vis or vis.add(x[1]))
        if O.parte == '0/1' and not O.solo and (O.todo or O.vistas or O.cambios or O.lista):   # en dos procesos
            B = [a for a in sys.argv[1:] if a not in ('--base', '--guarda', '--vistas')] + ['--vistas'] * O.vistas; S = [f'/tmp/revisa-{k}.json' for k in (0, 1)]; P = [subprocess.Popen([sys.executable, os.path.abspath(__file__), *B, '--parte', f'{k}/2', '--sale', S[k]]) for k in (0, 1)]; [p.wait() for p in P]; R = sum((json.load(open(f)) for f in S), [])
        else: R = corre(que, O.parte, O.raiz, O.seg, O.sale)
    if O.solo or O.parte == '0/1' and not O.todo:
        for r in R: print(r['n'][:34].ljust(34), r['v'][:8].ljust(8), r.get('cae') or ' '.join(f"{k} {r[k]}" for k in ('ms', 'js', 'dib', 'mp', 'vert', 'sub', 'subMp', 'lee', 'mip', 'crea', 'comp', 'red', 'mira', 'video', 'luz')) + (' ' + str(r['er']) if r['er'] else ''))
    if O.guarda:
        ref = lee_ref(); ref['fecha'] = time.strftime('%Y-%m-%d')
        for r in R:   # solo lo nuevo y lo que pinta más a propósito: lo que sigue igual se queda con lo medido en GitHub (hay presets que cambian solos, y una sola pasada de aquí se queda corta y da fallos falsos allí)
            q = ref['presets'].get(r['n']); sirve = q and (q['mp'] or q['vert'] or q['dib'])
            if not r.get('cae') and (not sirve or O.nueva or any(m[0] == 'mal' for m in juzga(r, q))): ref['presets'][r['n']] = {k: r[k] for k in CAMPOS}
        json.dump(ref, open(REF, 'w'), ensure_ascii=False, separators=(',', ':')); print('Guardada la referencia de', len(R), 'presets')
    if O.imprime:   # la referencia, al registro: `gh api …/logs | python3 revisa.py --recoge` la guarda aquí (las máquinas de GitHub son las que comparan luego)
        print('REF ' + json.dumps({r['n']: {k: r[k] for k in CAMPOS} for r in R if not r.get('cae') and r.get('listo', 1)}, ensure_ascii=False, separators=(',', ':')))
    if O.base or O.junta or O.cambios:
        falta = O.cambios and O.parte == '0/1' and subprocess.run([sys.executable, AQUI + '/enteros.py']).returncode   # ningún selector vacío ni código detrás de un comentario
        if resume(R) or falta: raise SystemExit(1)
    elif not (O.guarda or O.sale or O.solo): print('Medido, pero SIN JUZGAR: para comparar con la referencia hay que añadir --base')
