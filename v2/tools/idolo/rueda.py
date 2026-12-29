# la secuencia entera a MP4 desde el banco: rueda.py figura.idl salida.mp4 ancho fps [mandos JSON] [parte/partes]
import asyncio,base64,sys,os,json,http.server,threading,functools,subprocess,time
from playwright.async_api import async_playwright
RA=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'));fig,sal,W,FPS=sys.argv[1],sys.argv[2],int(sys.argv[3]),float(sys.argv[4]);man=json.loads(sys.argv[5]) if len(sys.argv)>5 else {};q,Q=map(int,(sys.argv[6] if len(sys.argv)>6 else '0/1').split('/'))
class M(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p): return os.path.abspath(fig) if p.split('?')[0]=='/fig.idl' else super().translate_path(p)
    def log_message(s,*a): pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(M,directory=RA));threading.Thread(target=sv.serve_forever,daemon=True).start()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);g=await b.new_page();H=W*16//9&~1
        await g.goto(f'http://127.0.0.1:{sv.server_port}/v2/tools/idolo/banco.html?w={W}&h={H}')
        while not await g.evaluate('self.listo||self.mal||0'): await asyncio.sleep(.2)
        D=await g.evaluate('DUR');T=sum(D);N=round(T*FPS);d=sal+'.f';os.makedirs(d,exist_ok=True);t0=time.time();n=0
        for k in range(q,N,Q):
            f=f'{d}/{k:05d}.jpg'
            if os.path.exists(f): continue
            t=k/FPS;i=0
            while t>=D[i] and i<len(D)-1: t-=D[i];i+=1
            x=await g.evaluate('([i,u,o])=>foto(i,u,o,1)',[i,t/D[i],man]);open(f+'~','wb').write(base64.b64decode(x.split(',')[1]));os.rename(f+'~',f);n+=1
            if n%20==0: print(k,N,round((time.time()-t0)/n,2),'s/imagen',flush=True)
        await b.close();print('hecho',N)
asyncio.run(main())
