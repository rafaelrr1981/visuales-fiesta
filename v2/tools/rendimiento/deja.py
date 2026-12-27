# lo que queda en memoria tras dejar cada familia
import sys,re,json,os; os.environ['HD']='1'
src=open(os.path.dirname(os.path.abspath(__file__))+'/todos.py').read(); A=sys.argv[1:]; sys.argv=['x','0','1','/dev/null']; exec(src[:src.index("LUZ=")].replace("cur(){return cur}","cur(){return cur},get R(){return R}"))
with sync_playwright() as p:
    b,g=abre(p); cd=g.context.new_cdp_session(g); cd.send('Performance.enable')
    def m():
        cd.send('HeapProfiler.collectGarbage'); q={x['name']:x['value'] for x in cd.send('Performance.getMetrics')['metrics']}; return round(g.evaluate('MEM().mb')),round(q['JSHeapUsedSize']/1e6),round(ram()),g.evaluate('MEM().w'),g.evaluate("import('./memoria.js').then(m=>m.enMemoria?.().join(', ')||'')")
    L=g.evaluate("T.all().findIndex(p=>p.name==='Trazos · Circuito')"); g.evaluate("i=>T.selectPreset(i)",L); g.wait_for_timeout(9000); print('base'.ljust(30),m(),flush=True)
    NO=g.evaluate("T.all().map(p=>[p.name,p.view||'cloud'])"); vis=set()
    for i,(n,v) in enumerate(NO):
        if v in vis or v in('trazo',) or v.startswith('ar-') or not re.search(A[0] if A else '.',v): continue
        vis.add(v); g.evaluate("i=>T.selectPreset(i)",i); g.wait_for_timeout(6000 if v in('head','cuer','aura','skel','manos','rx','escu','v3d') else 3000); a=m(); g.evaluate("i=>T.selectPreset(i)",L); g.wait_for_timeout(9000); print((n[:22]+' '+v).ljust(30),a,'→',m(),list(dict.fromkeys(g.er))[:2],flush=True); g.er.clear()
    b.close()
