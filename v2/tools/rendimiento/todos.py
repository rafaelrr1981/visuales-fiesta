# Pasa por todos los presets de fábrica y apunta de cada uno: errores, luz de la imagen, ms de procesador y ms parado en llamadas que esperan a la gráfica.
# Uso: python3 todos.py <parte> <partes> <salida.json>   (servidor en la raíz del repositorio, puerto 8780)
import sys,json,glob,time
from playwright.sync_api import sync_playwright
CH=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0]; K,N,OUT=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
INI='''(()=>{try{localStorage.setItem('vf2.autoQ','false');localStorage.setItem('vf2.quality','0.7');localStorage.setItem('vf2.fpsCap','0')}catch{}
window.__lv=t=>[Math.exp(-(t*2%1)*4),.5+.5*Math.sin(t*2.2)*Math.sin(t*.7),Math.exp(-((t*2+.5)%1)*5),Math.exp(-(t*2%1)*6)];
const S=window.S={f:0,cpu:0,max:0,esp:{},log:[]},G=WebGL2RenderingContext.prototype;
const mide=(o,n,si)=>{const f=o[n];o[n]=function(...a){if(si&&!si(a))return f.apply(this,a);const t=performance.now(),r=f.apply(this,a),d=performance.now()-t;const e=S.esp[n]||=[0,0];e[0]++;e[1]+=d;return r}};
mide(G,'readPixels',a=>typeof a[6]!=='number');for(const n of['getParameter','getError','finish','checkFramebufferStatus','getUniformLocation','getProgramParameter','isTexture'])mide(G,n);mide(CanvasRenderingContext2D.prototype,'getImageData');
const r=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>r(t=>{const a=performance.now();f(t);const c=performance.now()-a;if(f.name==='frame'){S.f++;S.cpu+=c;S.max=Math.max(S.max,c)}});})();'''
def abre(p):
    b=p.chromium.launch(executable_path=CH,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
    c=b.new_context(viewport={'width':300,'height':534},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block'); g=c.new_page(); g.er=[]
    g.on('pageerror',lambda e:g.er.append('ERR '+str(e)[:220])); g.on('console',lambda m:g.er.append(m.type+' '+m.text[:220]) if m.type in('error','warning') and not any(k in m.text for k in('GL Driver','ERR_FAILED','XNNPACK','TensorFlow','gl_context','OpenGL error checking','inference_feedback','landmark_projection','404')) else None)
    s=open('/home/claude/visuales-fiesta/v2/app.js').read()+"\n;window.T={all,selectPreset,SOLOS,get cur(){return cur},cam:startCamera,hs:typeof hideStart!=='undefined'?hideStart:null};"
    g.route('**/*',lambda x: x.fulfill(body=s,content_type='text/javascript') if x.request.url.split('?')[0].endswith('/v2/app.js') else x.continue_() if '127.0.0.1' in x.request.url or x.request.url.startswith(('blob','data')) else x.abort()); g.add_init_script(INI); g.goto('http://127.0.0.1:8780/v2/index.html'); g.wait_for_function('window.T',timeout=60000); g.wait_for_timeout(2500); g.evaluate("T.hs&&T.hs()"); g.evaluate("T.cam('user').catch(()=>0)"); g.wait_for_timeout(1500); return b,g
LUZ="new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const c=document.getElementById('gl'),x=Object.assign(document.createElement('canvas'),{width:48,height:84}).getContext('2d');x.drawImage(c,0,0,48,84);const d=x.getImageData(0,0,48,84).data;let s=0,q=0;for(let i=0;i<d.length;i+=4){const v=d[i]+d[i+1]+d[i+2];s+=v;q+=v*v}const n=48*84;s/=n;r([+(s/3).toFixed(1),+(Math.sqrt(Math.max(0,q/n-s*s))/3).toFixed(1)])})))"
R=[]
with sync_playwright() as p:
    b,g=abre(p); n=g.evaluate("T.all().length"); I=[i for i in range(n) if i%N==K]; t0=time.time()
    for j,i in enumerate(I):
        try:
            g.er.clear(); nom=g.evaluate("i=>{T.selectPreset(i);return [T.cur.name,T.cur.view,T.SOLOS.has(T.cur.view)]}",i); g.wait_for_timeout(3200); g.evaluate("Object.assign(S,{f:0,cpu:0,max:0,esp:{}})"); g.wait_for_timeout(2600); s=g.evaluate("({f:S.f,cpu:S.cpu/Math.max(1,S.f),max:S.max,esp:S.esp})"); L=g.evaluate(LUZ)
            if L[0]<1.5: g.wait_for_timeout(3500); L=g.evaluate(LUZ)
            R.append({'i':i,'n':nom[0],'v':nom[1],'solo':nom[2],'f':s['f'],'cpu':round(s['cpu'],1),'max':round(s['max']),'esp':{k:[v[0]/max(1,s['f']),round(v[1]/max(1,s['f']),1)] for k,v in s['esp'].items()},'luz':L,'er':list(dict.fromkeys(g.er))[:3]})
        except Exception as e:
            R.append({'i':i,'n':str(i),'v':'?','er':['CAE '+str(e)[:200]],'luz':[0,0],'f':0,'cpu':0,'max':0,'esp':{}}); 
            try: b.close()
            except Exception: pass
            b,g=abre(p)
        json.dump(R,open(OUT,'w'),ensure_ascii=False)
        if j%20==19: print(j+1,'de',len(I),round(time.time()-t0),'s',flush=True)
    b.close()
