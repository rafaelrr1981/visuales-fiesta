# Las cabezas de aquí las hacía cabeza.js, el generador que se quitó el 30-dic-2026: para volver a hacer el vídeo de ejemplo hay que sacar ese archivo, gnm.js y hair.js del commit f34fa6b
import sys,time,json,base64,subprocess,urllib.request
from playwright.sync_api import sync_playwright
try: urllib.request.urlopen('http://localhost:8765/v2/cabeza.js',timeout=3)
except Exception: subprocess.Popen([sys.executable,'-m','http.server','8765'],cwd='/home/claude/visuales-fiesta',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True); time.sleep(1.5)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
    g=b.new_page(); g.set_default_timeout(300000); g.on('console',lambda m:print('C',m.text[:200]) if m.type=='error' else None); g.goto('http://localhost:8765/v2/fonts/')
    for s,est in [(3,'largo'),(8,'corto'),(12,'ondas'),(21,'tupe'),(5,'media'),(17,'flequillo'),(30,'rizos'),(41,'largo')]:
        r=g.evaluate("""async([s,est])=>{const m=await import('/v2/cabeza.js');const c=await m.Cabeza.inventa(s,true);if(m.PEINADOS[est])c.pelo.estilo=c.auto=est;c.pelo.cant=1;const q=c.malla(),o={};for(const k in q){const v=q[k];o[k]=v&&v.length?[v.constructor.name,v.length]:typeof v}
        const B=a=>{const u=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);let t='';for(let i=0;i<u.length;i+=32768)t+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(t)};const k=q.mesh;return {nk:k.nk,npes:k.npes,pos:B(k.pos),idx:B(k.idx),mat:B(Float32Array.from({length:k.pos.length/3},(_,i)=>k.mat[i*4])),e:c.estilo}}""",[s,est]); import numpy as np
        P=np.frombuffer(base64.b64decode(r['pos']),np.float32).reshape(-1,3); I=np.frombuffer(base64.b64decode(r['idx']),np.uint32); M=np.frombuffer(base64.b64decode(r['mat']),np.float32); k=[3,8,12,21,5,17,30,41].index(s); print(k,s,r['e'],r['nk'],len(P),len(I)//3,'min',P[:r['nk']].min(0).round(2),'max',P[:r['nk']].max(0).round(2),'pelo',P[r['nk']:].min(0).round(2),P[r['nk']:].max(0).round(2))
        with open(f'/tmp/fi/c{k}.bin','wb') as f: np.array([len(P),len(I)//3,r['nk']],np.int32).tofile(f); P.tofile(f); M.tofile(f); I.astype(np.int32).tofile(f)
    b.close()
