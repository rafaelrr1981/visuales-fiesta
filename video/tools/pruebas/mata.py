"""Mata de verdad el proceso de la gráfica del navegador de prueba a mitad de Alargar, como hace Android: python3 mata.py 1 (o 2 veces)"""
# mata de verdad el proceso de la gráfica del navegador de prueba a mitad del trabajo (como hace Android) y prueba el cambio de tamaño
import sys,json,time,subprocess,threading,os,signal
from averias import *
R=RAIZ
def gpus(raiz):
    out=subprocess.run(['ps','-eo','pid,ppid,args'],capture_output=True,text=True).stdout.splitlines()[1:]; T=[(int(a),int(b),c) for a,b,c in (l.split(None,2) for l in out)]
    hijos={raiz}; cambia=True
    while cambia:
        n={a for a,b,c in T if b in hijos}|hijos; cambia=n!=hijos; hijos=n
    return [a for a,b,c in T if a in hijos and '--type=gpu-process' in c]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--disable-gpu-process-crash-limit'])
    g=b.new_page(); g.set_default_timeout(500000); g.on('console',lambda m:print('   C',m.text[:200]) if m.type=='error' and '404' not in m.text and 'ERR_' not in m.text else None)
    A=open(R+'video/alarga.js').read(); q="(max ? [768, 512, 384] : [512, 384]).map(L => ({ L, gpu: true })).concat({ L: 384, gpu: false })"; assert q in A
    g.route('**/video/alarga.js*',lambda r:r.fulfill(body=A.replace(q,"[192, 128].map(L => ({ L, gpu: true })).concat({ L: 128, gpu: false })"),content_type='text/javascript'))
    g.goto('http://localhost:8765/video/tools/pruebas/alarga.html'); g.wait_for_function('window.lista'); t=time.time()
    g.evaluate("()=>{window.fin=null;corre('/test_al3.mp4',{factor:3,audio:'no'}).then(r=>window.fin=r)}")
    veces=int(sys.argv[1]); hechas=0
    while g.evaluate("!window.fin") and time.time()-t<500:
        k=g.evaluate("window.k||0")
        if hechas<veces and k>0.2+0.25*hechas:
            G=gpus(os.getpid()); print('  mato la gráfica',G,'en',round(k,2)); [os.kill(x,signal.SIGKILL) for x in G]; hechas+=1; time.sleep(3)
        time.sleep(.4)
    print(json.dumps(g.evaluate("window.fin"),ensure_ascii=False)[:1500],f'{time.time()-t:.0f} s')
    d=g.evaluate("async()=>{const b=new Uint8Array(await window.ult.arrayBuffer());let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)}")
    import base64; open(f'/tmp/alarga/sal{veces}.mp4','wb').write(base64.b64decode(d)); b.close()
