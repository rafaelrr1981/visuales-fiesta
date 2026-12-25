import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
M="""async s=>{const F=[];let a=performance.now();const L=[];const o=new PerformanceObserver(l=>{for(const e of l.getEntries())L.push(e.duration)});try{o.observe({entryTypes:['longtask']})}catch{}
 const t0=a;await new Promise(r=>{const f=()=>{const n=performance.now();F.push(n-a);a=n;n-t0<s*1000?requestAnimationFrame(f):r()};requestAnimationFrame(f)});o.disconnect();F.sort((x,y)=>x-y);const q=p=>Math.round(F[Math.floor((F.length-1)*p)]);return {fps:+(F.length/s).toFixed(1),mediana:q(.5),p95:q(.95),peor:q(1),largas:L.length,estado:document.getElementById('mdst').textContent}}"""
roto='--roto' in sys.argv; fil=lambda g:[e[:260] for e in g.er if 'performance' not in e and 'too many' not in e and 'ERR_FAILED' not in e and 'OpenGL error' not in e and 'feedback' not in e.lower() and 'XNN' not in e and 'NORM_RECT' not in e]
INI="const _t=WebGL2RenderingContext.prototype.transformFeedbackVaryings;WebGL2RenderingContext.prototype.transformFeedbackVaryings=function(...a){if(self.ROMPE)throw new Error('Link: simulado, como en una gráfica que no lo acepta');return _t.apply(this,a)};" if roto else ''
# cuánto tarda la app en atender un toque mientras Aura funciona
TOQ="""async()=>{const R=[];for(let k=0;k<12;k++){await new Promise(r=>setTimeout(r,170));const t=performance.now();await new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0)});R.push(performance.now()-t)}R.sort((a,b)=>a-b);return {medio:Math.round(R[6]),peor:Math.round(R[11])}}"""
with sync_playwright() as p:
    b,g=abre2(p,vp=(384,824),preset=None,ini=INI); g.evaluate("async()=>{const i=T.all().findIndex(p=>p.name.startsWith('Filamentos'));T.selectPreset(i);await new Promise(r=>setTimeout(r,1500));self.ROMPE=true}"); g.evaluate("T.openPanelAt('src');T.showSec('md')"); g.wait_for_timeout(500)
    g.evaluate("[...document.querySelectorAll('#mdpre button')].find(b=>/Aura/.test(b.textContent)).click()")
    for k in range(20):
        g.wait_for_timeout(1500); s=g.evaluate("document.getElementById('mdst').textContent")
        if ' ms' in s: break
    print(k,s); g.wait_for_timeout(1500); print(g.evaluate(M,6)); print('toque',g.evaluate(TOQ)); print('aviso:',g.evaluate("[document.getElementById('toast').textContent,document.getElementById('toast').className]"), g.evaluate("(JSON.parse(localStorage.getItem('vf2.fallo')||'{}').m||'').slice(0,90)")); g.screenshot(path='/tmp/dmx/a3.png' if roto else '/tmp/dmx/a3b.png'); print(fil(g)[:5])
    g.evaluate("[...document.querySelectorAll('#mdpre button')].find(b=>/Esfera/.test(b.textContent)).click()"); g.wait_for_timeout(5000); print('Esfera',g.evaluate("document.getElementById('mdst').textContent")); b.close()
