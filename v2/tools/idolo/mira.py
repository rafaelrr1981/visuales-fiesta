# hoja de fotogramas del banco junto a los del vídeo de referencia: mira.py figura.idl salida.jpg "plano:u plano:u ..." [ancho] [mandos JSON] [carpeta de fotogramas]
import asyncio,base64,sys,os,json,http.server,threading,functools,io,time
import numpy as np,cv2
from playwright.async_api import async_playwright
RA=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'));fig,sal,lis=sys.argv[1:4];W=int(sys.argv[4]) if len(sys.argv)>4 else 540;man=json.loads(sys.argv[5]) if len(sys.argv)>5 else {};ref=sys.argv[6] if len(sys.argv)>6 else None
S=[0,322,443,603,916,1015,1119,1273,1380]
class M(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p): return fig if p.split('?')[0]=='/fig.idl' else super().translate_path(p)
    def log_message(s,*a): pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(M,directory=RA));threading.Thread(target=sv.serve_forever,daemon=True).start()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=await b.new_page();g.on('console',lambda m:print('·',m.text[:600]))
        await g.goto(f'http://127.0.0.1:{sv.server_port}/v2/tools/idolo/banco.html?w={W}&h={W*16//9}')
        for _ in range(200):
            if await g.evaluate('self.listo||self.mal||0'): break
            await asyncio.sleep(.2)
        e=await g.evaluate('self.mal||""')
        if e: print(e[:3000]);return
        F=[]
        for x in lis.split():
            i,u=x.split(':');i=int(i)-1;u=float(u);t=time.time();d=await g.evaluate('([i,u,o])=>foto(i,u,o)',[i,u,man]);im=cv2.imdecode(np.frombuffer(base64.b64decode(d.split(',')[1]),np.uint8),1);t=time.time()-t
            if ref: r=cv2.imread(f'{ref}/{min(S[i+1]-2,max(S[i]+1,round(S[i]+u*(S[i+1]-S[i]))))+1:04d}.jpg');r=cv2.resize(r,(im.shape[1],im.shape[0]),interpolation=cv2.INTER_AREA);im=np.vstack([r,im])
            F.append(im);print(x,round(t,1),'s',flush=True)
        n=min(6,len(F));cv2.imwrite(sal,np.vstack([np.hstack(F[k:k+n]+[np.zeros_like(F[0])]*(n-len(F[k:k+n]))) for k in range(0,len(F),n)]),[1,90]);await b.close()
asyncio.run(main())
