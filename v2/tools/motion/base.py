# Pruebas de Motion Detect con una persona de mentira delante de la cámara: /tmp/dmx/per.y4m (un vídeo de 480×640 con alguien; se crea con ffmpeg desde cualquier foto) y las redes en v2/lib/mpt (ver pages.yml).
import glob
from playwright.sync_api import sync_playwright
CH=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0]
def abre(p, vp=(412,860), movil=True, ini=None, q=''):
    b=p.chromium.launch(executable_path=CH,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture=/tmp/dmx/per.y4m'])
    c=b.new_context(viewport={'width':vp[0],'height':vp[1]},has_touch=movil,is_mobile=movil,device_scale_factor=1.0,service_workers='block'); g=c.new_page(); g.er=[]
    g.on('pageerror',lambda e:g.er.append('ERR '+str(e))); g.on('console',lambda m:g.er.append(m.type+' '+m.text[:300]) if m.type in('error','warning') else None)
    g.route('**/*',lambda r: r.continue_() if '127.0.0.1' in r.request.url or r.request.url.startswith(('blob','data')) else r.abort())
    if ini: g.add_init_script(ini)
    g.goto('http://127.0.0.1:8780/v2/index.html'+q); return b,g
def prueba(p, vp=(412,860), movil=True, preset='Trazos', ini=None):
    b,g=abre.__wrapped__(p,vp,movil,ini) if hasattr(abre,'__wrapped__') else (None,None)
    return b,g
_abre=abre
def abre2(p, vp=(412,860), movil=True, ini='', preset=None, musica=True):
    b=p.chromium.launch(executable_path=CH,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture=/tmp/dmx/per.y4m'])
    c=b.new_context(viewport={'width':vp[0],'height':vp[1]},has_touch=movil,is_mobile=movil,device_scale_factor=1.0,service_workers='block'); g=c.new_page(); g.er=[]
    g.on('pageerror',lambda e:g.er.append('ERR '+str(e))); g.on('console',lambda m:g.er.append(m.type+' '+m.text[:300]) if m.type in('error','warning') and 'GL Driver' not in m.text and 'ERR_FAILED' not in m.text else None)
    src=open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'../../app.js')).read()+"\n;window.T={get cur(){return cur},dmx,all,selectPreset,showSec,dir,layers:()=>layers,captureState,openPanelAt,$,store,audio,hideStart:typeof hideStart!=='undefined'?hideStart:null,mando,md,fu:()=>FU,capa:async(i,ent)=>{for(const L of layers.filter(l=>l.kind==='fx'))removeLayer(L);const L=await makeFxLayer(ent==='nada'?'nada':'cam-back',null,i);L.mode=0;layers.unshift(L);activateLayer(L,true);renderLayers();return layers.length}};"
    def r(x):
        u=x.request.url
        if u.split('?')[0].endswith('/v2/app.js'): x.fulfill(body=src,content_type='text/javascript')
        elif '127.0.0.1' in u or u.startswith(('blob','data')): x.continue_()
        else: x.abort()
    g.route('**/*',r)
    g.add_init_script((ini or '')+(";window.__lv=t=>[Math.exp(-(t*2%1)*4),.5+.5*Math.sin(t*2.2)*Math.sin(t*.7),Math.exp(-((t*2+.5)%1)*5),Math.exp(-(t*2%1)*6)];" if musica else ''))
    g.goto('http://127.0.0.1:8780/v2/index.html'); g.wait_for_function('window.T&&!document.querySelector("#start")||window.T&&document.querySelector("#start.ok")',timeout=60000)
    g.evaluate("T.hideStart&&T.hideStart()"); g.wait_for_timeout(300)
    if preset: g.evaluate("n=>{const i=T.all().findIndex(p=>p.name.startsWith(n));T.selectPreset(i)}",preset); g.wait_for_timeout(1500)
    return b,g
