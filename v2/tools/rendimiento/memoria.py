# memoria de la gráfica que queda ocupada al ir pasando por familias, y cuánto va un preset sencillo antes y después
import sys,json; sys.path.insert(0,'/tmp/ver'); import mide
from playwright.sync_api import sync_playwright
MEM=''';(()=>{const G=WebGL2RenderingContext.prototype,B={R8:1,RG8:2,RGB8:3,RGBA8:4,SRGB8_ALPHA8:4,R16F:2,RG16F:4,RGBA16F:8,R32F:4,RG32F:8,RGBA32F:16,R11F_G11F_B10F:4,RGB10_A2:4,DEPTH_COMPONENT16:2,DEPTH_COMPONENT24:4,DEPTH_COMPONENT32F:4,DEPTH24_STENCIL8:4,RGBA:4,RGB:3,RED:1,RG:2,R32UI:4,RG32UI:8,RGBA32UI:16,R32I:4,RGBA8UI:4,LUMINANCE:1,ALPHA:1},by={};for(const k in B)if(k in G)by[G[k]]=B[k];
const cur=new Map(),T=new Map(),A={unit:0};let tot=0;window.MEM=()=>({mb:tot/1048576,n:T.size,w:VIVOS});const set=(o,v)=>{if(!o)return;tot+=v-(T.get(o)||0);v?T.set(o,v):T.delete(o)};
const w=(n,f)=>{const o=G[n];G[n]=function(...a){const r=o.apply(this,a);f(a,r);return r}};
w('activeTexture',a=>A.unit=a[0]);w('bindTexture',a=>cur.set(A.unit+':'+a[0],a[1]));const tx=t=>cur.get(A.unit+':'+((t>=34069&&t<=34074)?34067:t));
w('texStorage2D',a=>{let s=0,x=a[3],y=a[4];for(let i=0;i<a[1];i++){s+=x*y;x=Math.max(1,x>>1);y=Math.max(1,y>>1)}set(tx(a[0]),s*(by[a[2]]||4))});w('texStorage3D',a=>set(tx(a[0]),a[3]*a[4]*a[5]*(by[a[2]]||4)*(a[1]>1?1.33:1)));
w('texImage2D',a=>{if(a[1])return;const t=tx(a[0]);if(a.length>=9)set(t,a[3]*a[4]*(by[a[2]]||4));else{const e=a[5];set(t,(e.videoWidth||e.naturalWidth||e.width||0)*(e.videoHeight||e.naturalHeight||e.height||0)*(by[a[2]]||4))}});w('texImage3D',a=>{if(!a[1])set(tx(a[0]),a[3]*a[4]*a[5]*(by[a[2]]||4))});
w('deleteTexture',a=>set(a[0],0));let rb=null;w('bindRenderbuffer',a=>rb=a[1]);w('renderbufferStorage',a=>set(rb,a[2]*a[3]*(by[a[1]]||4)));w('renderbufferStorageMultisample',a=>set(rb,a[1]*a[3]*a[4]*(by[a[2]]||4)));w('deleteRenderbuffer',a=>set(a[0],0));
const bf={};w('bindBuffer',a=>bf[a[0]]=a[1]);w('bufferData',a=>set(bf[a[0]],typeof a[1]==='number'?a[1]:a[1]?.byteLength||0));w('deleteBuffer',a=>set(a[0],0));
window.VIVOS=0;const W=window.Worker;window.Worker=function(...a){const x=new W(...a);VIVOS++;const t=x.terminate.bind(x);x.terminate=()=>{VIVOS--;t()};return x};window.Worker.prototype=W.prototype;})();'''
F0=['Filamentos','Vec','Partículas','Partículas3','Circuito','Mundo','Flor','Lugares','Espectro','Nube','Crecer','M2','Cara','Flujo','Mosaico','Create','Sinte','Vector 3D']; F1=['Trazos','Anémonas','Esculturas','Nuevos','Pixel 2','IA','Materia','Apariciones','Foto 3D','Multicámara','Pálpito']
def va(ver,fs):
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=mide.CH,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']); c=b.new_context(viewport={'width':412,'height':892},is_mobile=True,has_touch=True,device_scale_factor=2,service_workers='block'); g=c.new_page()
        s=open(f'/tmp/ver/{ver}/v2/app.js').read()+"\n;window.T={all,selectPreset,get cur(){return cur},hs:typeof hideStart!=='undefined'?hideStart:null};"
        g.route('**/*',lambda x: x.fulfill(body=s,content_type='text/javascript') if x.request.url.split('?')[0].endswith('/v2/app.js') else x.continue_() if '127.0.0.1' in x.request.url or x.request.url.startswith(('blob','data')) else x.abort()); g.add_init_script(mide.INI+MEM+';window.VV=new Set();(()=>{const M=HTMLMediaElement.prototype,p=M.play;M.play=function(){VV.add(this);return p.apply(this,arguments)}})();'); g.goto(f'http://127.0.0.1:8790/{ver}/v2/index.html'); g.wait_for_function('window.T'); g.wait_for_timeout(2500); g.evaluate("T.hs&&T.hs()"); m=g.evaluate('MEM()'); print(ver,'al empezar %.0f MB'%m['mb'],flush=True); a=m['mb']
        for f in fs:
            if not g.evaluate("n=>{const i=T.all().findIndex(p=>p.name.startsWith(n+' · '));if(i<0)return 0;T.selectPreset(i);return 1}",f): continue
            g.wait_for_timeout(4200); m=g.evaluate('MEM()'); print('   %-12s +%4.0f MB → %5.0f MB · hilos %d'%(f,m['mb']-a,m['mb'],m['w']),flush=True); a=m['mb']
        g.evaluate("T.selectPreset(T.all().findIndex(p=>p.name.startsWith('Filamentos · ')))"); g.wait_for_timeout(50000); m=g.evaluate('MEM()'); print('   50 s después de volver a Filamentos: %.0f MB'%m['mb'],flush=True)
        print('   vídeos que siguen corriendo:',g.evaluate("[...VV].filter(v=>!v.paused&&!v.ended).length"),flush=True); er=[]; g.on('pageerror',lambda e:er.append(str(e)[:200])); g.on('console',lambda c:er.append(c.text[:200]) if c.type in('warning','error') and ('Efecto' in c.text or 'INVALID' in c.text or 'Memoria' in c.text) else None)
        for f in F1+['Partículas3','Espectro','Estratos','Cara']:
            if not g.evaluate("n=>{const i=T.all().findIndex(p=>p.name.startsWith(n+' · '));if(i<0)return 0;T.selectPreset(i);return 1}",f): continue
            g.wait_for_timeout(4500); L=g.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const c=document.getElementById('gl'),x=Object.assign(document.createElement('canvas'),{width:64,height:128}).getContext('2d');x.drawImage(c,0,0,64,128);const d=x.getImageData(0,0,64,128).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];r(s/(64*128*3))})))"); print('   otra vez %-12s luz %.1f'%(f,L),flush=True)
        print('   errores al volver:',er[:5]); b.close()
import os
va('hoy',F0+F1)
