# Una noche en pocos minutos: cambia de preset sin parar y mira si algo crece y no baja (memoria, elementos de la página, hilos, vídeos). Uso: python3 noche.py [minutos]   (servidor en la raíz, puerto 8780)
import os,sys,time,random; MIN=float(sys.argv[1]) if len(sys.argv)>1 else 8
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'todos.py')).read(); sys.argv=['x','0','1','/dev/null']; os.environ['HD']=''; exec(src[:src.index("LUZ=")].replace("(MEM if os.environ.get('HD') else '')","MEM"))
with sync_playwright() as p:
    b,g=abre(p); cd=g.context.new_cdp_session(g); cd.send('Performance.enable'); n=g.evaluate("T.all().length"); r=random.Random(3); t0=time.time(); k=0; F=[]; ER=set()
    def mide(e):
        try: cd.send('HeapProfiler.collectGarbage')
        except Exception: pass
        m={x['name']:x['value'] for x in cd.send('Performance.getMetrics')['metrics']}; q=dict(js=round(m['JSHeapUsedSize']/1e6),nodos=int(m['Nodes']),oyentes=int(m['JSEventListeners']),gpu=round(g.evaluate('MEM().mb')),hilos=g.evaluate('MEM().w'),proceso=round(ram()),presets=k); F.append(q); print(e,q,flush=True)
    g.evaluate("T.selectPreset(T.all().findIndex(p=>p.name==='Trazos · Circuito'))"); g.wait_for_timeout(3000); mide('empieza')
    while time.time()-t0<MIN*60:
        g.evaluate("i=>T.selectPreset(i)",r.randrange(n)); k+=1; g.wait_for_timeout(2300)
        for e in g.er:
            if e.startswith('ERR') or 'Efecto' in e: ER.add(e[:200])
        g.er.clear()
        if k%25==0: mide(f'{(time.time()-t0)/60:4.1f} min')
    g.evaluate("T.selectPreset(T.all().findIndex(p=>p.name==='Trazos · Circuito'))"); g.wait_for_timeout(45000); mide('45 s quieto'); g.evaluate("(async()=>{const m=await import('./mp-hilo.js')})()"); g.wait_for_timeout(65000); mide('110 s quieto'); print('errores',list(ER)[:8]); b.close()
