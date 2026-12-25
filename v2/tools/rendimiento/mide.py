# Mide lo mismo en dos versiones de la app: ms de procesador por fotograma, llamadas y píxeles pintados, subidas y lecturas de la gráfica, y lo que tarda de verdad cada fotograma
import sys,glob,json
from playwright.sync_api import sync_playwright
CH=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0]
INI='''(()=>{try{localStorage.setItem('vf2.autoQ','false');localStorage.setItem('vf2.quality','0.7');localStorage.setItem('vf2.fpsCap','0')}catch{}
window.__lv=t=>[Math.exp(-(t*2%1)*4),.5+.5*Math.sin(t*2.2)*Math.sin(t*.7),Math.exp(-((t*2+.5)%1)*5),Math.exp(-(t*2%1)*6)];
const S=window.S={d:0,px:0,up:0,upb:0,rd:0,fb:0,mip:0,f:0,cpu:0,ls:0};const G=WebGL2RenderingContext.prototype,w=(n,f)=>{const o=G[n];G[n]=function(...a){f.call(this,a);return o.apply(this,a)}};
const vp=new WeakMap();w('viewport',function(a){vp.set(this,a[2]*a[3])});for(const n of['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'])w(n,function(a){S.d++;const full=(n==='drawArrays'&&a[2]<=6||n==='drawArraysInstanced'&&a[2]<=6&&a[3]===1);if(full)S.px+=vp.get(this)||0});
for(const n of['texImage2D','texSubImage2D'])w(n,()=>{S.up++});w('readPixels',()=>{S.rd++});w('generateMipmap',()=>{S.mip++});w('bindFramebuffer',()=>{S.fb++});
const r=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>r(t=>{const a=performance.now();f(t);const c=performance.now()-a;if(f.name==='frame'){S.f++;S.cpu+=c}});})();'''
def corre(ver,presets,vp=(412,892),dpr=2,seg=5,antes='',cam=True):
    R={}
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=CH,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
        c=b.new_context(viewport={'width':vp[0],'height':vp[1]},has_touch=True,is_mobile=True,device_scale_factor=dpr,service_workers='block'); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)[:160])); g.on('response',lambda r:er.append(str(r.status)+' '+r.url) if r.status>=400 else None)
        src=open(f'/tmp/ver/{ver}/v2/app.js').read()+"\n;window.T={all,selectPreset,get cur(){return cur},mapa:typeof mapa!=='undefined'?mapa:null,dmx:typeof dmx!=='undefined'?dmx:null,cam:startCamera,get R(){return R},hs:typeof hideStart!=='undefined'?hideStart:null,layers:()=>layers,showSec,$};"
        def r(x):
            u=x.request.url
            if u.split('?')[0].endswith('/v2/app.js'): x.fulfill(body=src,content_type='text/javascript')
            elif '127.0.0.1' in u or u.startswith(('blob','data')): x.continue_()
            else: x.abort()
        g.route('**/*',r); g.add_init_script(INI); g.goto(f'http://127.0.0.1:8790/{ver}/v2/index.html'); g.wait_for_function('window.T',timeout=60000); g.wait_for_timeout(2500); g.evaluate("T.hs&&T.hs()")
        if cam: g.evaluate("T.cam('user').then(()=>1,e=>String(e))"); g.wait_for_timeout(1500)
        if antes: g.evaluate(antes); g.wait_for_timeout(800)
        for n in presets:
            ok=g.evaluate("n=>{const i=T.all().findIndex(p=>p.name===n||p.name.startsWith(n+' · '));if(i<0)return 0;T.selectPreset(i);return 1}",n)
            if not ok: R[n]=None; continue
            g.wait_for_timeout(2500); a=g.evaluate("(()=>({...S,t:performance.now()}))()"); g.wait_for_timeout(seg*1000); z=g.evaluate("(()=>({...S,t:performance.now(),w:document.getElementById('gl').width,h:document.getElementById('gl').height}))()"); f=max(1,z['f']-a['f']); P=z['w']*z['h']
            R[n]={'fps':round(f*1000/(z['t']-a['t']),1),'cpu':round((z['cpu']-a['cpu'])/f,2),'dib':round((z['d']-a['d'])/f,1),'pant':round((z['px']-a['px'])/f/P,1),'sub':round((z['up']-a['up'])/f,1),'lee':round((z['rd']-a['rd'])/f,2),'mip':round((z['mip']-a['mip'])/f,1),'tam':f"{z['w']}x{z['h']}"}
        b.close()
    return R,er[:4]
if __name__=='__main__':
    vs=sys.argv[1].split(','); ps=json.loads(sys.argv[2]); O={}
    for v in vs: O[v],e=corre(v,ps); print(v,'errores',e,flush=True)
    for n in ps:
        print(n)
        for v in vs: print('   %-8s'%v,O[v][n])
