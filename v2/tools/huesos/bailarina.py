# vídeo de prueba con una bailarina inventada y el fondo quieto: python3 bailarina.py <salida.mjpeg> <segundos> [cambia de sitio cada N s]
import sys,os,glob,base64,io,threading,http.server,functools,math
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageChops, ImageFilter
import numpy as np
sal,seg=sys.argv[1],float(sys.argv[2]); R=os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../..')
class M(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(M,directory=R)); threading.Thread(target=s.serve_forever,daemon=True).start()
# un salón dibujado: pared, cuadros, estantería y sofá
F=Image.new('RGB',(1280,720),(96,112,84)); d=ImageDraw.Draw(F)
for x in range(0,1280,64): d.line([(x,0),(x,400)],fill=(90,105,79),width=2)
d.rectangle([90,60,330,300],fill=(150,118,70),outline=(70,48,28),width=12); d.ellipse([140,110,280,250],fill=(60,120,70)); d.rectangle([900,40,1220,330],fill=(120,72,40)); [d.rectangle([915+i*22,60+j*92,932+i*22,130+j*92],fill=((i*53)%200+40,(i*97)%180+40,(j*80+i*31)%200+40)) for i in range(13) for j in range(3)]
d.rectangle([0,420,1280,720],fill=(46,82,60)); [d.line([(x,420),(x+30,560)],fill=(36,66,48),width=4) for x in range(0,1280,80)]; [d.ellipse([x+26,556,x+38,568],fill=(28,52,38)) for x in range(0,1280,80)]; d.rectangle([0,570,1280,590],fill=(30,54,40))
F=F.filter(ImageFilter.GaussianBlur(1)); FA=np.asarray(F).astype(np.float32)
with sync_playwright() as p, open(sal,'wb') as o:
    ch=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome'); b=p.chromium.launch(**({'executable_path':ch[0]} if ch else {}),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(); g.on('pageerror',lambda e:print(e)); g.goto(f'http://127.0.0.1:{s.server_address[1]}/tools/huesos/bailarina.html'); g.wait_for_function('window.ya',timeout=60000)
    lee=lambda t,n: np.asarray(Image.open(io.BytesIO(base64.b64decode(g.evaluate('([t,n])=>foto(t,n)',[t,n]).split(',')[1]))).convert('RGB')).astype(np.float32)
    lee(0,0); lee(.1,1); V=lee(.15,1); g.evaluate("location.reload()"); g.wait_for_function('window.ya',timeout=60000); lee(0,0)
    for k in range(int(seg*30)):
        t=.2+k/30; A=lee(t,0); m=np.clip((np.abs(A-V).max(2)-14)/22,0,1); dx=int(210*math.sin(t*.9)); A=np.roll(A[::-1],dx,1); m=np.roll(m[::-1],dx,1); m=np.asarray(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(.8))).astype(np.float32)[...,None]/255
        I=Image.fromarray((FA*(1-m)+A*m).clip(0,255).astype(np.uint8)); q=io.BytesIO(); I.save(q,'JPEG',quality=92); o.write(q.getvalue())
        if k in (0,60): I.save(sal+f'.{k}.png')
    b.close()
