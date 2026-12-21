# Qué mandos cambian más el aspecto de cada preset: con el tiempo parado, lleva cada uno al 15 % y al 85 % de su recorrido y compara las dos
# imágenes (igualadas en brillo, para que «más luz» no gane siempre). De aquí sale v2/impacto.js, el reparto de los gestos con dos dedos.
# Uso: python3 impacto.py nombres.json salida.json   (servidor local en :8765 con el repositorio, y una foto en ?test=)
import asyncio, sys, json
from playwright.async_api import async_playwright
CH = '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'
INIT = """(()=>{const raf=window.requestAnimationFrame.bind(window),pn=performance.now.bind(performance);window.__q=[];window.__frz=false;window.__vt=0;
window.requestAnimationFrame=f=>window.__frz?(window.__q.push(f),0):raf(f);performance.now=()=>window.__frz?window.__vt:pn();window.__rn=pn;
let s=1;const mr=Math.random;Math.random=()=>{if(!window.__frz)return mr();s=(s*1103515245+12345)&0x7fffffff;return (s>>8)/8388608};window.__seed=v=>{s=v};
localStorage.setItem('vf2.fpsCap','0');localStorage.setItem('vf2.quality','1');localStorage.setItem('vf2.autoQ','false');})()"""
JS = """async o=>{const G=window.__g,cv=document.querySelector('canvas'),gl=cv.getContext('webgl2'),sl=ms=>new Promise(r=>setTimeout(r,ms));
window.__lv=()=>[.45,.4,.35,0];const step=()=>{window.__vt+=1000/30;window.__seed(7);const q=window.__q;window.__q=[];for(const f of q)f(window.__vt)};
const read=()=>{step();const W=cv.width,H=cv.height,b=new Uint8Array(W*H*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,b);
 const g=4,w=Math.floor(W/g),h=Math.floor(H/g),a=new Float32Array(w*h*3);for(let y=0;y<h*g;y++)for(let x=0;x<w*g;x++){const i=(y*W+x)*4,j=(Math.floor(y/g)*w+Math.floor(x/g))*3;a[j]+=b[i];a[j+1]+=b[i+1];a[j+2]+=b[i+2]}
 let m=0;for(const v of a)m+=v;m=m/a.length||1;let e=0;for(let i=4;i<b.length;i+=4)e+=Math.abs(b[i+1]-b[i-3]);const med=m;for(let i=0;i<a.length;i++)a[i]/=(m+16*16*.5);return {a,m:med/16/255,e:e/(b.length/4)/255}};
const dif=(p,q)=>{let s=0;for(let i=0;i<p.a.length;i++)s+=Math.abs(p.a[i]-q.a[i]);return s/p.a.length};
const i=G.names().indexOf(o.n);if(i<0)return null;window.__frz=false;if(window.__q.length){const q=window.__q;window.__q=[];q.forEach(f=>requestAnimationFrame(f))}
{const RR=G.R();delete RR.updateDepth;delete RR.uploadVideo}G.sel(i);await sl(o.warm);window.__vt=window.__rn();window.__frz=true;await sl(80);const c=G.cur(),RR=G.R();c.mods=[];delete RR.updateDepth;delete RR.uploadVideo;for(let k=0;k<2;k++)step();RR.updateDepth=()=>{};RR.uploadVideo=()=>{};for(let k=0;k<3;k++)step();const N=3,t0=window.__rn(),out={};
const L=G.plist().filter(p=>p.k&&p.k[0]!=='@'&&p.max>p.min&&typeof c[p.k]==='number'),lat=()=>{for(let k=0;k<N;k++)step();return read()};
let r0=lat(),r1=lat(),r2=lat();const ruido=(dif(r0,r1)+dif(r1,r2))/2;
for(const p of L){if(window.__rn()-t0>o.max)break;const v0=c[p.k],S=p.max-p.min,f=v=>p.step>=1?Math.round(v):v;c[p.k]=f(p.min+S*.15);const a=lat();c[p.k]=f(p.min+S*.85);const b=lat();c[p.k]=v0;out[p.k]=[+(dif(a,b)).toFixed(3),+Math.abs(a.m-b.m).toFixed(3),+Math.abs(a.e-b.e).toFixed(3)]}
return {fam:G.fam(),ruido:+ruido.toFixed(3),n:L.length,ms:Math.round(window.__rn()-t0),out}}"""
async def main(names, fo):
    try: res = json.load(open(fo))
    except Exception: res = {}
    todo = [n for n in names if n not in res]
    async with async_playwright() as p:
        while todo:
            b = await p.chromium.launch(executable_path=CH, args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
            pg = await (await b.new_context(viewport={'width': 176, 'height': 264}, service_workers='block')).new_page(); await pg.add_init_script(INIT)
            await pg.goto('http://localhost:8765/v2/index.html?test=test_rxf/00019.jpg'); await pg.wait_for_function('window.__g&&window.__g.R&&window.__g.R()', timeout=90000); await asyncio.sleep(2)
            await pg.evaluate("document.getElementById('start')?.remove()")
            for n in todo[:8]:
                try: r = await asyncio.wait_for(pg.evaluate(JS, {'n': n, 'warm': 1200, 'max': 40000}), 100)
                except Exception as e: res[n] = {'err': str(e)[:160]}; print(n, 'ERR', str(e)[:100], flush=True); json.dump(res, open(fo, 'w')); break
                res[n] = r; json.dump(res, open(fo, 'w')); print(n, r and (r['fam'], r['ruido'], len(r['out']), r['n'], r['ms']), flush=True)
            todo = [n for n in names if n not in res]
            try: await asyncio.wait_for(b.close(), 10)
            except Exception: pass
asyncio.run(main(json.load(open(sys.argv[1])), sys.argv[2]))
