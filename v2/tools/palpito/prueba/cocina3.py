# la cocina entera en la app, con un vídeo de verdad y la IA en servidor.py
from ui import *
f,sal=sys.argv[1],sys.argv[2]; esc=sys.argv[3] if len(sys.argv)>3 else ''; ex=sys.argv[4] if len(sys.argv)>4 else '{}'
IA="""async([esc,ex])=>{const b=esc?new Float32Array(await(await fetch(esc)).arrayBuffer()):null;await fetch('http://localhost:8766/?olvida=1',{method:'POST',body:new ArrayBuffer(4)});self.__ppPrueba={...ex,ia:async(forma,cerca)=>{let i=0;const S=518*294;return{W:{postMessage(){fetch('http://localhost:8766/?olvida=1',{method:'POST',body:new ArrayBuffer(4)})}},pide:async m=>{if(b&&!cerca)return{d:b.slice(S*i,S*++i)};return{d:new Float32Array(await(await fetch('http://localhost:8766/?f='+(m.f||forma)+(cerca?'&c=1':''),{method:'POST',body:m.x})).arrayBuffer())}},cierra(){}}}}}"""
with sync_playwright() as p:
    b,g=abre(p); g.evaluate("n=>__g.sel(__g.names().indexOf(n))",'Pálpito · Magenta'); time.sleep(2); g.evaluate(IA,[esc,json.loads(ex)]); g.evaluate("document.getElementById('sheet').classList.remove('closed');[...document.querySelectorAll('#sheet button')].find(x=>/^preset$/i.test(x.textContent.trim())).click()"); time.sleep(1); t=time.time(); g.set_input_files('#ppfile',f); u=''
    while time.time()-t<3000:
        time.sleep(3); q=g.evaluate("document.getElementById('pptxt').textContent")
        if q!=u: u=q; print(round(time.time()-t),q[:110],flush=True) if int(time.time())%5==0 or 'Hecho' in q or 'No ha' in q else None
        if 'Hecho' in q or 'No ha salido' in q: break
    print(g.evaluate("(async()=>{const {Pelis}=await import('./palpito-cocina.js');const L=await Pelis.todas();return L.map(f=>({n:f.n,w:f.w,h:f.h,dur:f.dur,hw:f.hw,hh:f.hh,hn:f.hn,traza:f.traza}))})()"))
    if 'No ha' in q: g.click('#ppno'); print(q); 
    d=g.evaluate("(async()=>{const {Pelis}=await import('./palpito-cocina.js');const L=await Pelis.todas();if(!L.length)return null;const b64=async b=>{const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};return[await b64(await Pelis.blob(L[0].id)),await b64(await Pelis.hondo(L[0].id))]})()")
    import base64
    if d: open(sal+'.mp4','wb').write(base64.b64decode(d[0])); open(sal+'.gz','wb').write(base64.b64decode(d[1]))
    time.sleep(2); g.screenshot(path=sal+'.png'); b.close()
