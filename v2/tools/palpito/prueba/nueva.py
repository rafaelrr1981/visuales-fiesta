# la cocina entera en la app con el vídeo real del usuario. MODO=cpu: IA de verdad con el procesador; MODO=guardada: la IA ya calculada aquí (rápido)
from ui import *
import os
IA="""async()=>{const b=new Float32Array(await(await fetch('/test_vda.f32')).arrayBuffer()),S=518*294;self.__ppPrueba={ia:async f=>{let i=0;return{pide:async()=>({d:b.slice(S*i,S*++i)}),cierra(){}}}}}"""
with sync_playwright() as p:
    b,g=abre(p); g.evaluate("n=>__g.sel(__g.names().indexOf(n))",'Pálpito · Magenta'); time.sleep(2)
    if os.environ.get('MODO')!='cpu': g.evaluate(IA)
    g.evaluate("document.getElementById('sheet').classList.remove('closed');[...document.querySelectorAll('#sheet button')].find(x=>/^preset$/i.test(x.textContent.trim())).click()"); time.sleep(1)
    g.set_input_files('#ppfile','/home/claude/visuales-fiesta/'+os.environ.get('VID','test_us.mp4')); t=time.time(); u=''
    while time.time()-t<float(os.environ.get('LIM','1500')):
        e=g.evaluate("[document.getElementById('pptxt').textContent,!document.getElementById('ppest').hidden&&document.getElementById('ppno').textContent==='Cancelar']")
        if e[0]!=u and (len(u)<3 or time.time()-t0>12): u=e[0]; t0=time.time(); print(round(time.time()-t),u,flush=True)
        if not e[1] and time.time()-t>8: break
        time.sleep(.5)
    print('fin',round(time.time()-t),'s',g.evaluate("document.getElementById('toast')?.textContent"),g.evaluate("document.getElementById('pptxt').textContent")); time.sleep(3); g.screenshot(path='ui/1.png')
    print(json.dumps(g.evaluate("""async()=>{const {Pelis}=await import('./palpito-cocina.js');const f=(await Pelis.todas())[0];if(!f)return null;const b=await Pelis.blob(f.id),u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));window.__b=btoa(s);return{...f,foto:f.foto.length,mb:u.length/1e6}}"""),ensure_ascii=False,indent=0)[:1500])
    B=g.evaluate("window.__b"); 
    if B: import base64; open(os.environ.get('SALE','ui/peli.mp4'),'wb').write(base64.b64decode(B))
    g.evaluate("document.getElementById('sheet').classList.add('closed')"); time.sleep(2); g.screenshot(path='ui/2.png'); g.evaluate("__g.cur().ppCol=2"); time.sleep(2); g.screenshot(path='ui/3.png'); print('fps',g.evaluate("new Promise(r=>{let n=0,t=performance.now();const f=()=>{n++;performance.now()-t>4000?r(n/4):requestAnimationFrame(f)};f()})")); b.close()
