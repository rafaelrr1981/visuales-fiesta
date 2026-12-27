# Cuánto cambia la imagen cada mando de cada preset: con el reloj en la mano, lleva cada uno al 15 % y al 85 % de su recorrido, deja correr un golpe de música
# entero en cada sitio y compara el aspecto medio y cuánto se mueve cada zona (igualados en brillo, para que «más luz» no gane siempre) con lo que el preset cambia él solo.
# De aquí salen v2/impacto.js (genera.py): el orden y el tamaño del menú de deslizar y el reparto de los gestos con dos dedos. Mide también si la escena gira.
#   python3 impacto.py medidas.json [--solo 'regex'] [--parte k/n]     sin --parte usa todos los procesadores. Sigue por donde se quedó. Aquí son horas; en GitHub, media: sube una rama «medir-…»
# con esto y .github/workflows/impacto.yml y lee los registros (líneas MED). La rama no publica nada.
# La entrada es entrada.jpg: la «Gente bailando» de la app, personas inventadas. No la cambies por un gris liso: los presets de cámara no medirían nada.
import sys, os, json, re, glob, time, argparse, subprocess
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D + '/../rendimiento'); arg = sys.argv; sys.argv = ['x']; import revisa as V; sys.argv = arg
from playwright.sync_api import sync_playwright
A = argparse.ArgumentParser(); A.add_argument('sale'); A.add_argument('--solo'); A.add_argument('--parte'); A.add_argument('--imprime', action='store_true'); A.add_argument('--max', type=int, default=240); O = A.parse_args()
# fuera del menú pase lo que pase: lo que es igual en todos (imagen, filtros), lo que ya tiene su gesto (cámara, zoom, giro), semillas, entradas y ajustes técnicos
FUERA = r'^(barre|barreV|black|contrast|saturation|hue|temp|bloom|vignette|chroma|exposure|bright|fov|rotate|tilt|zoom|orbitAmp|orbitSpeed|realMix|cut|life|roll|gYaw|gPit|p2Modo|mtEsc|iaTej|p3Engine|iaSeed|coAuto|coRec|reAuto|reX|reY|reZoom|euN|euFoto|euSem|skMax|hdLMN|hdLMT|hdBust|mcEntera|fxText|fxScene|fxAuto|fxBeat)$|^(lq|mh)[A-Z]?|Src$|Seed$|Sem$|Zoom$|Yaw$|Pitch$|Pit$|Tilt$|Elev$|Dist$|DistC$|Fov$|Fov2$|FovCam$|CamH$|Pan[XY]$|Roll$|[a-z]Az$|[a-z]El$|Res$|Hilo$|Modelo$|Malla$|Ritmo$|^cu(Manos|Cara|AA)$|Every$|Secs$|Bright$|Brillo$|Gamma$|Expo$|Contrast$|Auto$'
INIT = """(()=>{const raf=window.requestAnimationFrame.bind(window),pn=performance.now.bind(performance);window.__q=[];window.__frz=false;window.__vt=0;window.__of=0;
window.requestAnimationFrame=f=>window.__frz?(window.__q.push(f),0):raf(()=>window.__frz?window.__q.push(f):f(performance.now()));performance.now=()=>window.__frz?window.__vt:pn()+window.__of;window.__rn=pn;
let s=1;const mr=Math.random;Math.random=()=>{if(!window.__frz)return mr();s=(s*1103515245+12345)&0x7fffffff;return (s>>8)/8388608};window.__seed=v=>{s=v};
window.__T0=0;window.__per=400;window.__lv=t=>{const p=window.__frz?((t*1000-window.__T0)/window.__per%1+1)%1:0,e=Math.exp(-p*4);return [.2+.6*e,.35+.2*Math.exp(-((p+.5)%1)*4),.25+.25*Math.exp(-((p*2)%1)*3),p<.12?1:0]};
for(const [k,v] of [['fpsCap','0'],['quality','1'],['autoQ','false'],['nitidez','false']])localStorage.setItem('vf2.'+k,v);})()"""
JS = """async o=>{const G=window.__g,cv=document.querySelector('canvas'),gl=cv.getContext('webgl2'),sl=ms=>new Promise(r=>setTimeout(r,ms)),F=new RegExp(o.fuera);let N=8,Q=3;const DT=1000/15,g4=4;
const step=()=>{window.__vt+=DT;window.__seed(7);const q=window.__q;window.__q=[];for(const f of q)f(window.__vt)};
const W=cv.width,H=cv.height,w=Math.floor(W/g4),h=Math.floor(H/g4),b=new Uint8Array(W*H*4);
const foto=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,b);const a=new Float32Array(w*h*3);let e=0;for(let y=0;y<h*g4;y++)for(let x=0;x<w*g4;x++){const i=(y*W+x)*4,j=((y>>2)*w+(x>>2))*3;a[j]+=b[i];a[j+1]+=b[i+1];a[j+2]+=b[i+2];if(x)e+=Math.abs(b[i+1]-b[i-3])}return [a,e/(W*H)/255]};
// una ventana: Q pasos para que se asiente y N-Q mirados. Queda el aspecto medio, cuánto se mueve cada zona, la luz y el detalle
let V=1;const mira=async()=>{const M=new Float32Array(w*h*3),D=new Float32Array(w*h);let p=null,e=0;for(let k=0;k<N*V;k++){step();if(!(k%N))await sl(0);if(k<Q)continue;const [a,ee]=foto();e+=ee;for(let i=0;i<a.length;i++)M[i]+=a[i];if(p)for(let i=0;i<D.length;i++)D[i]+=Math.abs(a[i*3]-p[i*3])+Math.abs(a[i*3+1]-p[i*3+1])+Math.abs(a[i*3+2]-p[i*3+2]);p=a}
 const n=N*V-Q;let m=0;for(const v of M)m+=v;m=m/M.length/n;for(let i=0;i<M.length;i++)M[i]/=n*(m+128);for(let i=0;i<D.length;i++)D[i]/=3*Math.max(1,n-1)*(m+128);return {M,D,m:m/16/255,e:e/n}};
const dif=(p,q)=>{let s=0,t=0;for(let i=0;i<p.M.length;i++)s+=Math.abs(p.M[i]-q.M[i]);for(let i=0;i<p.D.length;i++)t+=Math.abs(p.D[i]-q.D[i]);return s/p.M.length+.7*t/p.D.length};
const firma=(p,q)=>{const X=11,Y=16,f=new Float32Array(X*Y*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=(Math.floor(y*Y/h)*X+Math.floor(x*X/w))*4,j=(y*w+x)*3;for(let k=0;k<3;k++)f[c+k]+=q.M[j+k]-p.M[j+k];f[c+3]+=q.D[j/3]-p.D[j/3]}let l=0;for(const v of f)l+=v*v;l=Math.sqrt(l)||1;return f.map(v=>v/l)};
const i=G.names().indexOf(o.n);if(i<0)return null;if(window.__frz){window.__of=window.__vt-window.__rn();window.__frz=false}if(window.__q.length){const q=window.__q;window.__q=[];q.forEach(f=>requestAnimationFrame(f))}
{const RR=G.R();delete RR.updateDepth;delete RR.uploadVideo}G.sel(i);await sl(900);for(let k=0;k<50;k++){const R=G.R();if(!(performance.now()-(R.cargando||-1e9)<400)&&!R.net.espera&&(!R.hon||R._g))break;await sl(200)}
window.__vt=performance.now();window.__frz=true;await sl(60);const c=G.cur(),RR=G.R();c.mods=[];for(let k=0;k<3;k++){step();await sl(0)}RR.updateDepth=()=>{};RR.uploadVideo=()=>{};
let t0=window.__rn();for(let k=0;k<3;k++){step();foto()}const ms=(window.__rn()-t0)/3;[N,Q]=ms<80?[8,3]:ms<200?[6,2]:[4,1];window.__per=N*DT;window.__T0=window.__vt;
const LE=ms<60?64:ms<150?32:16,asienta=async()=>{for(let k=0;k<LE;k++){if(k<8)await sl(40);step()}};   // elegir otra composición o paleta es una transición de unos segundos: hasta que acabe
t0=window.__rn();const out={},fi={},L=G.plist().filter(p=>p.k&&p.k[0]!=='@'&&p.max>p.min&&typeof (c[p.k]??p.d)==='number'&&!F.test(p.k));
await mira();let C=await mira(),r=[C];const mide=async()=>{r=[C];for(let k=0;k<4;k++)r.push(await mira());const R1=[dif(r[0],r[1]),dif(r[1],r[2]),dif(r[2],r[3]),dif(r[3],r[4]),dif(r[0],r[3]),dif(r[1],r[4])].sort((a,b)=>a-b);C=r[4];return (R1[2]+R1[3])/2};let ruido=await mide();if(ruido>.1&&ms<170){V=ms<70?(ruido>.3?4:ruido>.15?3:2):ruido>.15?2:1;C=await mira();ruido=await mide()}const luz=C.m;let cortado=0;   // los que se mueven mucho solos, mirados más rato
for(const p of L){if(window.__rn()-t0>o.max){cortado++;continue}const hay=p.k in c,v0=c[p.k]??p.d,S=p.max-p.min,f=v=>p.step>=1?Math.round(v):v,pon=v=>{c[p.k]=v};let x=f(p.min+S*.15),y=f(p.min+S*.85);
 if(p.opts){const n=p.opts.length,z=v0-p.min;x=p.min+(z+1)%n;y=p.min+(z+(n>3?1+(n>>1):n-1))%n}else if(x===y){x=p.min;y=p.max}
 pon(x);if(p.opts)await asienta();const a=await mira();pon(y);if(p.opts)await asienta();const b=await mira();if(hay)pon(v0);else delete c[p.k];if(p.opts)await asienta();const E=await mira();
 // lo que cambia al llevarlo a un lado, al otro y entre los dos, menos lo que el preset cambia él solo en el mismo rato
 const q=[dif(C,a),dif(a,b),dif(b,E)],n0=dif(C,E),n=.5*n0+.5*ruido,d=(q[0]+q[1]+q[2])/3;out[p.k]=[+Math.sqrt(Math.max(0,d*d-n*n)).toFixed(3),+Math.max(Math.abs(a.m-b.m),Math.abs(a.m-E.m),Math.abs(b.m-E.m)).toFixed(3),+Math.abs(a.e-b.e).toFixed(3),+n.toFixed(3),+Math.min(a.m,b.m).toFixed(3)];fi[p.k]=firma(a,b);C=E}
const K=Object.keys(out).sort((a,b)=>out[b][0]-out[a][0]).slice(0,20),par={};for(let a=0;a<K.length;a++)for(let b=a+1;b<K.length;b++){let s=0;const A=fi[K[a]],B=fi[K[b]];for(let i=0;i<A.length;i++)s+=A[i]*B[i];if(Math.abs(s)>.6)par[K[a]+'|'+K[b]]=+s.toFixed(2)}
const giro={};for(const k of new Set(['gYaw',...G.plist().map(q=>q.k).filter(k=>/Yaw$|^rotate$|^euAz$|^vRot$|^fRotY$|^ttYaw$/.test(k))])){const hay=k in c,v0=c[k]??0,q=G.plist().find(q=>q.k===k)||{min:-180,max:180};c[k]=v0+(q.max-q.min)*.1*(v0>(q.min+q.max)/2+.01?-1:1);const a=await mira();if(hay)c[k]=v0;else delete c[k];const b=await mira(),d=(dif(C,a)+dif(a,b))/2,n=.5*dif(C,b)+.5*ruido;giro[k]=+Math.sqrt(Math.max(0,d*d-n*n)).toFixed(3);C=b}
return {fam:G.fam(),view:c.view,ruido:+ruido.toFixed(3),luz:+luz.toFixed(3),ms:Math.round(ms),N,V,n:L.length,todos:G.plist().length,cortado,s:Math.round((window.__rn()-t0)/1000),giro,out,par}}"""
def corre(nombres, sale, pu):
    try: res = json.load(open(sale))
    except Exception: res = {}
    todo = [n for n in nombres if n not in res]; ch = glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')
    with sync_playwright() as p:
        while todo:
            b = p.chromium.launch(**({'executable_path': ch[0]} if ch else {}), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_context(viewport={'width': 176, 'height': 264}, service_workers='block').new_page(); g.add_init_script(INIT)
            g.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort()); g.set_default_timeout(150000)
            g.goto(f'http://127.0.0.1:{pu}/v2/index.html?test=tools/gestos/entrada.jpg'); g.wait_for_function('window.__g&&window.__g.R&&window.__g.R()&&window.__appOK', timeout=90000); g.wait_for_timeout(1500); g.evaluate("document.getElementById('start')?.remove()")
            for n in todo[:10]:
                t = time.time()
                try: res[n] = g.evaluate('o=>Promise.race([(' + JS + ')(o),new Promise((_,r)=>setTimeout(()=>r(new Error("tarda")),o.max*2+60000))])', {'n': n, 'max': O.max * 1000, 'fuera': FUERA})
                except Exception as e: res[n] = {'err': str(e)[:200]}; print(n, 'ERROR', str(e)[:120], flush=True); json.dump(res, open(sale, 'w'), ensure_ascii=False); break
                r = res[n]; json.dump(res, open(sale, 'w'), ensure_ascii=False); print(f"{time.time() - t:5.0f}s", n, r and {k: r[k] for k in ('ms', 'N', 'V', 'n', 'todos', 'cortado', 'ruido', 'luz', 'giro')}, flush=True); O.imprime and print('MED ' + json.dumps({n: r}, ensure_ascii=False, separators=(',', ':')), flush=True)
            todo = [n for n in nombres if n not in res]; b.close()
if __name__ == '__main__':
    if not O.parte:
        P = [subprocess.Popen([sys.executable, os.path.abspath(__file__), *arg[1:], '--parte', f'{k}/2']) for k in (0, 1)]; [q.wait() for q in P]; R = {}
        for k in (0, 1): R.update(json.load(open(f'{O.sale}.{k}')))
        json.dump(R, open(O.sale, 'w'), ensure_ascii=False, separators=(',', ':')); print(len(R), 'presets,', sum('err' in (r or {'err': 1}) for r in R.values()), 'con error')
    else:
        k, n = map(int, O.parte.split('/')); src = open(V.RAIZ + '/v2/presets.js').read()
        L = json.loads(subprocess.run(['node', '--input-type=module', '-e', "globalThis.document={createElement:()=>({getContext:()=>null,style:{}}),getElementById:()=>null};globalThis.localStorage={getItem:()=>null,setItem(){}};globalThis.self=globalThis;const P=await import('" + V.RAIZ + "/v2/presets.js');process.stdout.write(JSON.stringify(P.FACTORY.filter(p=>!(p.view||'').startsWith('ar-')).map(p=>p.name)))"], capture_output=True, text=True).stdout)
        corre([x for x in L if not O.solo or re.search(O.solo, x)][k::n], f'{O.sale}.{k}', V.sirve(V.RAIZ))
