# las seis miniaturas (320×240) y una hoja de los ocho planos, con el cráneo de ejemplo: miniaturas.py [hoja.jpg]
import asyncio,base64,sys,os,http.server,threading,functools
import numpy as np,cv2
from playwright.async_api import async_playwright
RA=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'))
class M(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(M,directory=RA));threading.Thread(target=sv.serve_forever,daemon=True).start()
JS='''async()=>{const {Idolo}=await import('/v2/idolo.js'),{ejemplo}=await import('/v2/idolo-cine.js'),P=await import('/v2/presets.js');const L=(P.FACTORY||P.PRESETS||Object.values(P).find(v=>Array.isArray(v)&&v.some(q=>q?.name==='Ídolo · Xochipilli'))).filter(p=>p.view==='idol');
const c=document.createElement('canvas');c.width=640;c.height=480;const E=new Idolo(c.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true}),null);E.pon(await ejemplo());const S={'Xochipilli':[6,.55,1.05],'Al compás':[6,.12,1.1],'Obsidiana':[6,.85,1.05],'Piedra viva':[7,.75,1.9],'Cempasúchil':[5,.85,1.9],'Códice':[2,.75,1.8]},O={};
for(const p of L){const n=p.name.split(' · ')[1],[i,u,z]=S[n];E.rueda({...p,ioZoom:z,gPit:i===6?6:0},640,480,7+i,i,u,null);O[n]=c.toDataURL('image/png');}
c.width=270;c.height=480;for(let i=0;i<8;i++){E.rueda(L[0],270,480,i*5,i,.5,null);O['~'+i]=c.toDataURL('image/png');}return O}'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=await b.new_page();g.on('pageerror',lambda e:print(e));await g.goto(f'http://127.0.0.1:{sv.server_port}/v2/manifest.webmanifest');await g.goto(f'http://127.0.0.1:{sv.server_port}/v2/tools/idolo/banco.html');O=await g.evaluate(JS);await b.close();H=[]
        for n,d in O.items():
            a=cv2.imdecode(np.frombuffer(base64.b64decode(d.split(',')[1]),np.uint8),1)
            if n[0]=='~': H.append(a);continue
            s=n.lower().translate(str.maketrans('áéíóú ','aeiou-'));cv2.imwrite(f'{RA}/v2/thumbs/idolo-{s}.webp',cv2.resize(a,(320,240),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,82]);print(s)
        if len(sys.argv)>1: cv2.imwrite(sys.argv[1],np.hstack(H))
asyncio.run(main())
