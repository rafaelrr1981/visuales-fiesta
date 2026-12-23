"""Quita un fotograma de cada dos, los vuelve a inventar y los compara con los de verdad (PSNR): python3 calidad.py vídeo.mp4 segundo. La ruta, desde la raíz del repositorio"""
# calidad: se quita un fotograma de cada dos, se vuelve a inventar y se compara con el de verdad
import sys,json,time,base64,subprocess
from averias import *
import cv2,numpy as np
R=RAIZ
src,ini=sys.argv[1],sys.argv[2]; N=17
subprocess.run(['ffmpeg','-v','error','-y','-ss',ini,'-i',R+src,'-frames:v',str(N),'-vf','setpts=N/30/TB','-r','30','-c:v','libx264','-crf','8','-pix_fmt','yuv420p','/tmp/alarga/v.mp4'],check=True)
subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/alarga/v.mp4','-vf',"select='not(mod(n,2))',setpts=N/30/TB",'-r','30','-c:v','libx264','-crf','8','-pix_fmt','yuv420p',R+'test_al4.mp4'],check=True)
def lee(f):
    c=cv2.VideoCapture(f); L=[]
    while True:
        o,i=c.read()
        if not o: break
        L.append(i)
    return L
V=lee('/tmp/alarga/v.mp4'); print(len(V),V[0].shape)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    A=open(R+'video/alarga.js').read(); q="(max ? [768, 512, 384] : [512, 384]).map(L => ({ L, gpu: true })).concat({ L: 384, gpu: false })"; assert q in A
    for L in (512,):
        g=b.new_page(); g.set_default_timeout(500000); g.route('**/video/alarga.js*',lambda r:r.fulfill(body=A.replace(q,"[{L:%d,gpu:false}]"%L),content_type='text/javascript'))
        g.goto('http://localhost:8765/video/tools/pruebas/alarga.html'); g.wait_for_function('window.lista'); r=g.evaluate("corre('/test_al4.mp4',{factor:2,audio:'no'})")
        d=g.evaluate("async()=>{const b=new Uint8Array(await window.ult.arrayBuffer());let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)}"); open(f'/tmp/alarga/q{L}.mp4','wb').write(base64.b64decode(d)); g.close()
        O=lee(f'/tmp/alarga/q{L}.mp4'); ps=[cv2.PSNR(O[i],V[i]) for i in range(1,min(len(O),len(V)),2)]; pp=[cv2.PSNR(O[i],V[i]) for i in range(0,min(len(O),len(V)),2)]
        print(L,r.get('trabajo'),r.get('ms'),'ms/par','inventados',round(np.mean(ps),2),'peor',round(min(ps),2),'copiados',round(np.mean(pp),2),r.get('e',''),flush=True)
    b.close()
I=[(V[i-1].astype(int)+V[i+1])//2 for i in range(1,len(V)-1,2)]; print('fundido simple',round(np.mean([cv2.PSNR(a.astype(np.uint8),V[i]) for a,i in zip(I,range(1,len(V)-1,2))]),2))
