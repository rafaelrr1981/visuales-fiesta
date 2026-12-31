# capturas.py pre|op [filtro…] : capturas de 320×240 dentro de la app, con un pulso de música inventado y una modelo inventada
import sys,json,time,os,re,unicodedata
from playwright.sync_api import sync_playwright
def slug(n): n=''.join(c for c in unicodedata.normalize('NFD',n) if not unicodedata.combining(c)).lower(); return re.sub(r'^-|-$','',re.sub(r'[^a-z0-9]+','-',n))
W0=os.environ.get('W0','1500'); N0=os.environ.get('N0','16'); W1=os.environ.get('W1','4200'); VW,VH=[int(v) for v in os.environ.get('VP','320x240').split('x')]
modo=sys.argv[1]; F=sys.argv[2:]; DD=json.load(open('/tmp/nv/dd.json')); CTX=json.load(open('/tmp/nv/ctx.json')) if os.path.exists('/tmp/nv/ctx.json') else {}
OUT=os.environ.get('SAL','/tmp/nv/cap/'+modo)+'/'; os.makedirs(OUT,exist_ok=True)
INI="""async()=>{document.getElementById('start')?.remove();const s=document.createElement('style');s.textContent='.ui,.dz,#toast,#ghud,.camhud,.hud,#lundo,#projbadge{visibility:hidden!important;opacity:0!important}#gl{width:100vw!important}';document.head.append(s);
 const m=await import('./audio.js');let t=0;m.AudioEngine.prototype.update=function(dt){t+=dt;const b=t*124/60,f=b%1,h=(b*2)%1,q=(b*4)%1;this.levels=[.95*Math.exp(-f*3.2)+.08,.38+.3*Math.sin(t*1.7)+.25*Math.exp(-((b+.5)%1)*4),.2+.6*Math.exp(-h*5)+.2*Math.exp(-q*6)].map(v=>Math.max(0,Math.min(1,v)));this.kick=f<.06?1:Math.exp(-f*7);this.label='Prueba'};const P=__g.R().constructor.prototype,o=P.updateDepth,u=P.uploadVideo;let c=0;P.updateDepth=function(x){if(c++<5)return o.call(this,x)};window.reD=()=>{c=0}}"""
def abre(p):
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_page(viewport={'width':VW,'height':VH}); g.add_init_script("try{localStorage.setItem('vf2.quality','1');localStorage.setItem('vf2.autoQ','false')}catch{}"); g.goto('http://localhost:8765/v2/index.html?test=../'+os.environ.get('TEST','test_modelo.png')); g.wait_for_function('window.__g&&window.__appOK',timeout=60000); time.sleep(3); g.evaluate(INI); return b,g
with sync_playwright() as p:
    b,g=abre(p); N=g.evaluate('__g.names()'); n=0; tr=[]
    if modo=='pre': FA=json.load(open('/tmp/nv/fams.json')); no={x for f in ('Esqueletos','Multicámara','Long Movie','Esculturas') for x in FA[f]}; tr=[(x,None,None) for x in N if (F and any(f in x for f in F)) or (not F and x not in no and not x.startswith('AR'))]
    else:
        for k,v in DD.items():
            if F and k not in F: continue
            if not F and (k[:2] in ('sk','eu','lm','mc') or k in ('hdeng','fosrcs')): continue
            for i,o in enumerate(v['ops']): tr.append((CTX.get(k,v['pre'][0]),k,i))
    if os.environ.get('REV'): tr=tr[::-1]
    for nom,k,i in tr:
        fn=OUT+(slug(nom) if k is None else f'{k}_{i:02d}')+'.png'
        if os.path.exists(fn) and not F: continue
        try:
            g.evaluate('n=>{reD();__g.sel(__g.names().indexOf(n))}',nom); t0=time.time()
            g.evaluate('()=>{const c=__g.cur();if(c.view==="escu")c.euN='+os.environ.get('EUN','70')+';if(c.view==="mate")c.mtN='+os.environ.get('MTN','160')+'}')
            if os.environ.get('JS'): time.sleep(.25); g.evaluate(os.environ['JS'])   # p. ej. dejar un motor en un estado concreto
            if k: time.sleep(.25); g.evaluate("([k,i])=>{[...document.getElementById(k).children].filter(x=>!x.id)[i].click();reD()}",[k,i])
            f0=g.evaluate("new Promise(r=>{let n=0,t=performance.now();const f=()=>{n++;if(performance.now()-t>"+W0+"&&n>"+N0+"||performance.now()-t>"+W1+")r(n);else requestAnimationFrame(f)};f()})")
            g.screenshot(path=fn); print(nom,k or '',i if i is not None else '',f0,round(time.time()-t0,1),flush=True)
        except Exception as e:
            print('FALLO',nom,k,i,str(e)[:160],flush=True)
            try: b.close()
            except: pass
            b,g=abre(p)
        n+=1
        if n%45==0: b.close(); b,g=abre(p)
    b.close()
