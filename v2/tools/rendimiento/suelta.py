# Los motores que sueltan su memoria: ¿bajan de verdad al dejar de usarlos y vuelven igual que antes? Uso: python3 suelta.py [regex de nombres]   (servidor en la raíz, puerto 8780)
# De cada uno: gráfica y JavaScript (MB) con el preset puesto, tras dejarlo (con la espera ya cumplida) y al volver; cuánto tarda en volver a verse y si la imagen sale parecida.
import os,sys,re,json; os.environ['HD']='1'; PAT=sys.argv[1] if len(sys.argv)>1 else ''
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'todos.py')).read(); sys.argv=['x','0','1','/dev/null']; exec(src[:src.index("LUZ=")])
MIRA="new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const c=document.getElementById('gl'),x=Object.assign(document.createElement('canvas'),{width:32,height:18}).getContext('2d');x.drawImage(c,0,0,32,18);const d=x.getImageData(0,0,32,18).data,o=[];for(let i=0;i<d.length;i+=4)o.push((d[i]+d[i+1]+d[i+2])/3);r(o)})))"
VUELVE="i=>new Promise(r=>{const x=Object.assign(document.createElement('canvas'),{width:32,height:18}).getContext('2d',{willReadFrequently:true}),t0=performance.now();T.selectPreset(i);let n=0,neg=0;const f=()=>{n++;x.drawImage(document.getElementById('gl'),0,0,32,18);const d=x.getImageData(0,0,32,18).data;let s=0;for(let k=0;k<d.length;k+=4)s+=d[k]+d[k+1]+d[k+2];s/=32*18*3;const t=performance.now()-t0;if(s<1)neg=t;if(t<6000)requestAnimationFrame(f);else r([Math.round(neg),n])};requestAnimationFrame(f)})"
with sync_playwright() as p:
    b,g=abre(p); NO=g.evaluate("T.all().map(p=>[p.name,p.view||'cloud'])"); b.close(); vis={}
    for i,(n,v) in enumerate(NO):
        if PAT and not re.search(PAT,n+'|'+v): continue
        vis.setdefault(v if v!='head' else v+('fx' if ' · Líneas' in n else ''),(i,n,v))
    L=list(vis.values()) if PAT else [x for x in vis.values() if x[2] in('head','face','flor','v3d','p3d','particles','fluid','grow','phys','long','dio','mosaic','circ','body','world','fil','techo','synth','cflow','vec')]
    for i,n,v in L:
        b,g=abre(p); cd=g.context.new_cdp_session(g); cd.send('Performance.enable')
        def mide():
            cd.send('HeapProfiler.collectGarbage'); m={x['name']:x['value'] for x in cd.send('Performance.getMetrics')['metrics']}; return round(g.evaluate('MEM().mb')),round((m['JSHeapUsedSize'])/1e6),round(ram()),g.evaluate('MEM().w')
        LIG=g.evaluate("T.all().findIndex(p=>p.name==='Trazos · Circuito')"); g.evaluate("i=>T.selectPreset(i)",LIG); g.wait_for_timeout(3500); a=mide(); v1=g.evaluate(VUELVE,i); g.wait_for_timeout(3500); q=mide(); im=g.evaluate(MIRA); g.screenshot(path=f'/tmp/s_{v}_1.png')
        g.evaluate("i=>T.selectPreset(i)",LIG); g.wait_for_timeout(1500); g.evaluate("(async()=>{const m=await import('./memoria.js');m.limpiaTodo(1000)})()"); g.wait_for_timeout(1500); c=mide(); v2=g.evaluate(VUELVE,i); g.wait_for_timeout(3500); d=mide(); im2=g.evaluate(MIRA); g.screenshot(path=f'/tmp/s_{v}_2.png'); dif=sum(abs(x-y) for x,y in zip(im,im2))/len(im)
        print(f"{n[:38]:38} {v:9} gráfica {a[0]:4}→{q[0]:4}→{c[0]:4}→{d[0]:4} · JS {a[1]:4}→{q[1]:4}→{c[1]:4}→{d[1]:4} · proceso {a[2]:5}→{q[2]:5}→{c[2]:5}→{d[2]:5} · hilos {a[3]}→{q[3]}→{c[3]} · negro {v1[0]:5} ms la 1ª, {v2[0]:5} al volver · luz {sum(im)/len(im):5.1f}/{sum(im2)/len(im2):5.1f} dif {dif:4.1f} · {list(dict.fromkeys(g.er))[:3]}",flush=True); b.close()
