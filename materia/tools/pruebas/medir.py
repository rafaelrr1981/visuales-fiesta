"""El botón «Medir» de principio a fin (?mini: a un cuarto de tamaño) y el gobernador con aparatos inventados."""
from comun import *
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=A); c=b.new_context(viewport={'width':412,'height':915},has_touch=True,is_mobile=True,permissions=['clipboard-read','clipboard-write']); g=c.new_page(); g.set_default_timeout(400000); g.on('pageerror',lambda e:print('ERR',str(e)[:700]))
    g.goto(WEB+'materia/?prueba&mini'); g.wait_for_function('window.MT && MT.M.n'); g.evaluate(BAJO); g.click('#p-sin'); g.wait_for_timeout(800)
    r=g.evaluate("""async()=>{const {Ritmo,recta,caben,peldano}=await import('./ritmo.js');const o=[];
      for(const x of [[[150,9.7],[300,18.6],[500,18.4],[800,23.3],[1200,25.9],[1800,35.7],[2500,46.1]],[[150,8.9],[300,19.1],[500,23.2],[800,32.1],[1200,23.8],[1800,31.2],[2500,40.7]]]){const m=recta(x.map(([n,t])=>[n*1e3,t]));m.pix=6;o.push([Math.round(caben(m,15)/1e3),peldano(m,5e5)]);}
      const sim=(F,k,niv=0,s=300,v=1000/120)=>{const r=new Ritmo(niv);r.pide(5e5);let t=0;while(t<s*1e3){const g=F*r.res**2+k*r.n/1e5,ms=Math.max(1000/60,Math.ceil(g/v)*v);r.cuadro(ms);t+=ms;}return [r.nivel,Math.round(r.fps)];};
      o.push(sim(5,1),sim(8,1.3,7),sim(11,1.4),sim(20,4));return o;}"""); print('ritmo',r); assert r[0][0]>200 and r[1][0]>450 and r[2]==[0,60] and r[3]==[0,60] and r[4][1]>=59 and r[5][0]>=5
    q=g.evaluate('MT.mide()'); print(q['txt']); assert 'medición' in q['txt'] and q['m']['k']>0
    g.wait_for_timeout(300); g.screenshot(path='/tmp/paseo/medir.png'); g.click('#medc'); g.wait_for_timeout(300); print(g.inner_text('#medc'), len(g.evaluate('navigator.clipboard.readText()')))
    g.click('#med .x'); g.wait_for_timeout(400); print('granos',g.evaluate('[MT.gob.n,MT.gob.res,MT.gob.nivel,MT.M.n]')); b.close()
