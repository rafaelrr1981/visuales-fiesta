# movimiento con RIFE entre fotogramas seguidos → a/fNNN.bin (4 planos + máscara, en píxeles de w×h)
import sys,json,time,base64,glob
sys.path.insert(0,'/tmp/al'); import os
import cv2,numpy as np
from playwright.sync_api import sync_playwright
car,sal,L,cic=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); fs=sorted(glob.glob(car+'*.ppm')); 
def x(f): i=cv2.resize(cv2.imread(f),(L,L),interpolation=cv2.INTER_AREA)[:,:,::-1].astype(np.float32)/255; return base64.b64encode(np.ascontiguousarray(i.transpose(2,0,1)).tobytes()).decode()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--no-sandbox']); g=b.new_page(); g.set_default_timeout(200000); g.goto('http://localhost:8765/v2/fonts/')
    g.evaluate("""async L=>{window.U=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Float32Array(u.buffer)};window.B=a=>{const u=new Uint8Array(a.buffer);let t='';for(let i=0;i<u.length;i+=32768)t+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(t)};const W=window.W=new Worker('/video/rife-worker.js');await new Promise((ok,no)=>{W.onmessage=e=>{if(e.data.listo)ok();if(e.data.error)no(new Error(e.data.error))};W.postMessage({abre:1,w:L,h:L,gpu:false})});window.P=(a,b)=>new Promise((ok,no)=>{W.onmessage=e=>e.data.error?no(new Error(e.data.error)):ok([B(e.data.f),B(e.data.m)]);W.postMessage({id:1,a:U(a),b:U(b),t:.5})})}""",L)
    t=time.time(); X=[x(f) for f in fs]
    for i in range(len(fs)-(0 if cic else 1)):
        f,m=g.evaluate("([a,b])=>P(a,b)",[X[i],X[(i+1)%len(fs)]]); open(f'{sal}{i:03d}.bin','wb').write(base64.b64decode(f)+base64.b64decode(m))
    print(len(fs),round(time.time()-t,1),'s'); b.close()
