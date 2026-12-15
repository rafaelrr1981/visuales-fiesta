# auditoría: en cada preset mueve cada deslizador visible al mínimo y al máximo con el tiempo parado y mira si la imagen cambia
import asyncio,sys,json; sys.path.insert(0,'/tmp/w'); from app import App
INIT="""(()=>{const raf=window.requestAnimationFrame.bind(window),pn=performance.now.bind(performance);window.__q=[];window.__frz=false;window.__vt=0;
window.requestAnimationFrame=f=>window.__frz?(window.__q.push(f),0):raf(f);performance.now=()=>window.__frz?window.__vt:pn();window.__rn=pn;
let s=1;const mr=Math.random;Math.random=()=>{if(!window.__frz)return mr();s=(s*1103515245+12345)&0x7fffffff;return (s>>8)/8388608};window.__seed=v=>{s=v};
localStorage.setItem('vf2.fpsCap','0');localStorage.setItem('vf2.quality','1');localStorage.setItem('vf2.gestures','true');})()"""
JS="""async(o)=>{const G=window.__g,cv=document.querySelector('canvas'),gl=cv.getContext('webgl2');const sl=ms=>new Promise(r=>setTimeout(r,ms));
window.__lv=t=>o.lv;const step=(dt)=>{window.__vt+=dt*1000;window.__seed(7);const q=window.__q;window.__q=[];for(const f of q)f(window.__vt);const W=cv.width,H=cv.height,b=new Uint8Array(W*H*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,b);return b};
const met=(a,b)=>{if(a.length!==b.length)return [99,1];let s=0,n=0;for(let i=0;i<a.length;i+=4){const d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);s+=d;if(d>9)n++}return [s/a.length*4/3,n/a.length*4]};
const i=G.names().indexOf(o.n);if(i<0)return null;delete G.R().updateDepth;delete G.R().uploadVideo;window.__frz=false;if(window.__q.length){const q=window.__q;window.__q=[];q.forEach(f=>requestAnimationFrame(f))}
G.sel(i);await sl(o.warm);window.__vt=window.__rn();window.__frz=true;await sl(60);const c=G.cur();c.mods=[];c.camShake=0;c.camZoom=0;Object.assign(c,o.set||{});const RR=G.R();for(let k=0;k<2;k++)step(1/30);delete RR.updateDepth;delete RR.uploadVideo;step(1/30);RR.updateDepth=()=>{};RR.uploadVideo=()=>{};for(let k=0;k<6;k++)step(1/30);
const out={};let t0=window.__rn();window.__lv=t=>{const b=(window.__vt/500)%1;return [Math.pow(1-b,2)*.9,.45+.2*Math.sin(window.__vt/600),.35+.25*Math.sin(window.__vt/230),b<.08?1:0]};
const Wd=cv.width,Hd=cv.height,lum=b=>{const o=new Float32Array(b.length>>2);for(let i=0;i<o.length;i++)o[i]=(b[i*4]*.3+b[i*4+1]*.59+b[i*4+2]*.11)/255;return o};let m=0,l=0,d=0,e=0,n=0,prev=null;
for(let k=0;k<30;k++){const L=lum(step(1/30));if(k>3){let s=0,q=0,p=0,g=0;for(let i=0;i<L.length;i++){q+=L[i];if(L[i]>.14)p++;if(prev)s+=Math.abs(L[i]-prev[i]);if(i%Wd)g+=Math.abs(L[i]-L[i-1])}m+=s/L.length;l+=q/L.length;d+=p/L.length;e+=g/L.length;n++}prev=L}
Object.assign(out,{mov:+(m/n).toFixed(5),luz:+(l/n).toFixed(4),lleno:+(d/n).toFixed(4),borde:+(e/n).toFixed(5)});
return {out,ms:Math.round(window.__rn()-t0),size:[cv.width,cv.height],view:c.view}}"""
async def m(names,fo,lv,warm):
    res={}; 
    try: res=json.load(open(fo))
    except Exception: pass
    todo=[n for n in names if n not in res]
    while todo:
        chunk,todo=todo[:14],todo[14:]
        a=App(W=412,H=600,extra=['--js-flags=--max-old-space-size=3000'])
        try:
            orig=a.__aenter__
            import playwright.async_api as pa
            a.p=await pa.async_playwright().start(); a.b=await a.p.chromium.launch(executable_path='/usr/bin/google-chrome',args=__import__('app').ARGS)
            a.c=await a.b.new_context(viewport={'width':176,'height':264},device_scale_factor=1,service_workers='block'); a.g=await a.c.new_page(); a.log=[]
            await a.c.add_init_script(INIT+";try{localStorage.setItem('vf2.autoQ','false')}catch{}")
            g=a.g; g.on('pageerror',lambda e:a.log.append(str(e)))
            await g.goto('http://localhost:8766/v2/index.html?test=1'); await g.wait_for_function('window.__g&&window.__g.R&&window.__g.R()',timeout=60000)
            await g.set_input_files('#file','/home/claude/visuales-fiesta/v2/test_head.jpg'); await g.wait_for_timeout(1500)
            await g.evaluate("()=>{const s=document.getElementById('start');s&&s.remove();document.getElementById('sheet').classList.remove('closed');document.querySelector('.secs [data-sec=fx]').click();const f=document.getElementById('fpscap');f.value='0';f.dispatchEvent(new Event('change'))}")
            for n in chunk:
                try: r=await asyncio.wait_for(g.evaluate(JS,{'n':n,'lv':lv,'warm':warm}),400)
                except Exception as e: r={'err':str(e)[:200]}; res[n]=r; json.dump(res,open(fo,'w')); print(n,'ERR',str(e)[:150],flush=True); break
                res[n]=r; json.dump(res,open(fo,'w')); print(n,r and (r['out'],r['ms']),flush=True)
            todo=[n for n in chunk if n not in res]+todo
        finally:
            try: await a.b.close(); await a.p.stop()
            except Exception: pass
if __name__=='__main__':
    names=json.load(open(sys.argv[1])); part=sys.argv[3] if len(sys.argv)>3 else '0/1'; i,n=map(int,part.split('/')); asyncio.run(m(names[i::n],sys.argv[2],[.6,.5,.45,.3],1500))
