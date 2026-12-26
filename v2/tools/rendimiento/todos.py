# Pasa por todos los presets de fábrica y apunta de cada uno: errores, luz de la imagen, ms de procesador y ms parado en llamadas que esperan a la gráfica.
# Uso: python3 todos.py <parte> <partes> <salida.json>   (servidor en la raíz del repositorio, puerto 8780). SOLO='regex' = solo esos; YA=a.json,b.json = sin repetir los hechos; Y4M=vídeo de la cámara de mentira; HD=1 = a 1280×720, con la memoria que ocupa cada uno
import sys,json,glob,time,os,re
from playwright.sync_api import sync_playwright
CH=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0]; K,N,OUT=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
INI='''(()=>{try{localStorage.setItem('vf2.autoQ','false');localStorage.setItem('vf2.quality',window.innerWidth>1000?'1':'0.7');localStorage.setItem('vf2.fpsCap','0')}catch{}
window.__lv=t=>[Math.exp(-(t*2%1)*4),.5+.5*Math.sin(t*2.2)*Math.sin(t*.7),Math.exp(-((t*2+.5)%1)*5),Math.exp(-(t*2%1)*6)];
const S=window.S={f:0,cpu:0,max:0,esp:{},log:[]},G=WebGL2RenderingContext.prototype;
const mide=(o,n,si)=>{const f=o[n];o[n]=function(...a){if(si&&!si(a))return f.apply(this,a);const t=performance.now(),r=f.apply(this,a),d=performance.now()-t;const e=S.esp[n]||=[0,0];e[0]++;e[1]+=d;return r}};
mide(G,'readPixels',a=>typeof a[6]!=='number');for(const n of['getParameter','getError','finish','checkFramebufferStatus','getUniformLocation','getProgramParameter','isTexture'])mide(G,n);mide(CanvasRenderingContext2D.prototype,'getImageData');
const r=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>r(t=>{const a=performance.now();f(t);const c=performance.now()-a;if(f.name==='frame'){S.f++;S.cpu+=c;S.max=Math.max(S.max,c)}});})();'''
MEM=''';(()=>{const G=WebGL2RenderingContext.prototype,B={R8:1,RG8:2,RGB8:3,RGBA8:4,SRGB8_ALPHA8:4,R16F:2,RG16F:4,RGBA16F:8,R32F:4,RG32F:8,RGBA32F:16,R11F_G11F_B10F:4,RGB10_A2:4,DEPTH_COMPONENT16:2,DEPTH_COMPONENT24:4,DEPTH_COMPONENT32F:4,DEPTH24_STENCIL8:4,RGBA:4,RGB:3,RED:1,RG:2,R32UI:4,RG32UI:8,RGBA32UI:16,R32I:4,RGBA8UI:4,LUMINANCE:1,ALPHA:1},by={};for(const k in B)if(k in G)by[G[k]]=B[k];
const T=new Map(),CX=new WeakMap();let tot=0,E=null;const ent=g=>{let e=CX.get(g);if(!e){CX.set(g,e={cur:new Map(),A:{unit:0},bf:{},rb:null,mios:new Set()});g.canvas?.addEventListener?.('webglcontextlost',()=>{for(const o of e.mios){tot-=T.get(o)||0;T.delete(o)}e.mios.clear()})}return e};
window.MEM=()=>({mb:tot/1048576,n:T.size,w:VIVOS});const set=(o,v)=>{if(!o)return;tot+=v-(T.get(o)||0);if(v){T.set(o,v);E.mios.add(o)}else{T.delete(o);E.mios.delete(o)}};
const w=(n,f)=>{const o=G[n];G[n]=function(...a){const r=o.apply(this,a);E=ent(this);f(a,r);return r}};
w('activeTexture',a=>E.A.unit=a[0]);w('bindTexture',a=>E.cur.set(E.A.unit+':'+a[0],a[1]));const tx=t=>E.cur.get(E.A.unit+':'+((t>=34069&&t<=34074)?34067:t));
w('texStorage2D',a=>{let s=0,x=a[3],y=a[4];for(let i=0;i<a[1];i++){s+=x*y;x=Math.max(1,x>>1);y=Math.max(1,y>>1)}set(tx(a[0]),s*(by[a[2]]||4))});w('texStorage3D',a=>set(tx(a[0]),a[3]*a[4]*a[5]*(by[a[2]]||4)*(a[1]>1?1.33:1)));
w('texImage2D',a=>{if(a[1])return;const t=tx(a[0]);if(a.length>=9)set(t,a[3]*a[4]*(by[a[2]]||4));else{const e=a[5];set(t,(e.videoWidth||e.naturalWidth||e.width||0)*(e.videoHeight||e.naturalHeight||e.height||0)*(by[a[2]]||4))}});w('texImage3D',a=>{if(!a[1])set(tx(a[0]),a[3]*a[4]*a[5]*(by[a[2]]||4))});
w('deleteTexture',a=>set(a[0],0));w('bindRenderbuffer',a=>E.rb=a[1]);w('renderbufferStorage',a=>set(E.rb,a[2]*a[3]*(by[a[1]]||4)));w('renderbufferStorageMultisample',a=>set(E.rb,a[1]*a[3]*a[4]*(by[a[2]]||4)));w('deleteRenderbuffer',a=>set(a[0],0));
w('bindBuffer',a=>E.bf[a[0]]=a[1]);w('bufferData',a=>set(E.bf[a[0]],typeof a[1]==='number'?a[1]:a[1]?.byteLength||0));w('deleteBuffer',a=>set(a[0],0));
window.VIVOS=0;const W=window.Worker;window.Worker=function(...a){const x=new W(...a);VIVOS++;const t=x.terminate.bind(x);x.terminate=()=>{VIVOS--;t()};return x};window.Worker.prototype=W.prototype;})();'''
import psutil
# MB del proceso de la página (JavaScript, hilos y redes) y los que cuenta MEM() en la gráfica
def ram(): 
    t=0
    for q in psutil.Process().children(recursive=True):
        try:
            if '--type=renderer' in ' '.join(q.cmdline()): t+=q.memory_info().rss
        except Exception: pass
    return t/1048576
VP=(1280,720) if os.environ.get('HD') else (300,534)
def abre(p):
    b=p.chromium.launch(executable_path=CH,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']+(['--use-file-for-fake-video-capture='+os.environ['Y4M']] if os.environ.get('Y4M') else []))
    c=b.new_context(viewport={'width':VP[0],'height':VP[1]},device_scale_factor=1,is_mobile=not os.environ.get('HD'),has_touch=True,service_workers='block'); g=c.new_page(); g.er=[]
    g.on('pageerror',lambda e:g.er.append('ERR '+str(e)[:220])); g.on('console',lambda m:g.er.append(m.type+' '+m.text[:220]) if m.type in('error','warning') and not any(k in m.text for k in('GL Driver','ERR_FAILED','XNNPACK','TensorFlow','gl_context','OpenGL error checking','inference_feedback','landmark_projection','404')) else None)
    s=open('/home/claude/visuales-fiesta/v2/app.js').read()+"\n;window.T={all,selectPreset,SOLOS,get cur(){return cur},cam:startCamera,hs:typeof hideStart!=='undefined'?hideStart:null};"
    g.route('**/*',lambda x: x.fulfill(body=s,content_type='text/javascript') if x.request.url.split('?')[0].endswith('/v2/app.js') else x.continue_() if '127.0.0.1' in x.request.url or x.request.url.startswith(('blob','data')) else x.abort()); g.add_init_script(INI+(MEM if os.environ.get('HD') else '')); g.fam=None; g.goto('http://127.0.0.1:8780/v2/index.html'); g.wait_for_function('window.T',timeout=60000); g.wait_for_timeout(2500); g.evaluate("T.hs&&T.hs()"); g.evaluate("T.cam('user').catch(()=>0)"); g.wait_for_timeout(1500); return b,g
LUZ="new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const c=document.getElementById('gl'),x=Object.assign(document.createElement('canvas'),{width:48,height:84}).getContext('2d');x.drawImage(c,0,0,48,84);const d=x.getImageData(0,0,48,84).data;let s=0,q=0;for(let i=0;i<d.length;i+=4){const v=d[i]+d[i+1]+d[i+2];s+=v;q+=v*v}const n=48*84;s/=n;r([+(s/3).toFixed(1),+(Math.sqrt(Math.max(0,q/n-s*s))/3).toFixed(1)])})))"
R=[]
with sync_playwright() as p:
    b,g=abre(p); n=g.evaluate("T.all().length"); NO=g.evaluate('T.all().map(p=>p.name)'); SOLO=os.environ.get('SOLO'); YA=set(sum(([r['n'] for r in json.load(open(f))] for f in os.environ.get('YA','').split(',') if f),[])); I=[i for i in range(n) if i%N==K and (not SOLO or re.search(SOLO,NO[i])) and NO[i] not in YA]; t0=time.time()
    for j,i in enumerate(I):
        try:
            g.er.clear(); fam=NO[i].split(' · ')[0]; HD=os.environ.get('HD')
            if HD and g.fam not in(None,fam): b.close(); b,g=abre(p)   # memoria: una página limpia por familia
            if HD and g.fam is None: g.fam=fam; m0=ram(); v0=g.evaluate('MEM().mb')
            nom=g.evaluate("i=>{T.selectPreset(i);return [T.cur.name,T.cur.view,T.SOLOS.has(T.cur.view)]}",i); g.wait_for_timeout(3200); g.evaluate("Object.assign(S,{f:0,cpu:0,max:0,esp:{}})"); g.wait_for_timeout(2600); s=g.evaluate("({f:S.f,cpu:S.cpu/Math.max(1,S.f),max:S.max,esp:S.esp})"); L=g.evaluate(LUZ)
            if L[0]<1.5: g.wait_for_timeout(3500); L=g.evaluate(LUZ)
            R.append({'i':i,'n':nom[0],'v':nom[1],'solo':nom[2],'f':s['f'],'cpu':round(s['cpu'],1),'max':round(s['max']),'esp':{k:[v[0]/max(1,s['f']),round(v[1]/max(1,s['f']),1)] for k,v in s['esp'].items()},'luz':L,'er':list(dict.fromkeys(g.er))[:3],**({'gpu':round(g.evaluate('MEM().mb')-v0),'ram':round(ram()-m0),'hilos':g.evaluate('MEM().w')} if HD else {})})
        except Exception as e:
            R.append({'i':i,'n':str(i),'v':'?','er':['CAE '+str(e)[:200]],'luz':[0,0],'f':0,'cpu':0,'max':0,'esp':{}}); 
            try: b.close()
            except Exception: pass
            b,g=abre(p)
        json.dump(R,open(OUT,'w'),ensure_ascii=False)
        if j%20==19: print(j+1,'de',len(I),round(time.time()-t0),'s',flush=True)
    b.close()
