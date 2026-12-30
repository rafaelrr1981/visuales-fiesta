# ¿Ve la red a quien está lejos? Pasa imágenes por huesos-worker.js, una tras otra (sin reloj), y cuenta cuántas miradas tarda en ver a todos, cuántas veces los pierde y cuánto se equivoca.
# python3 lejos.py <carpeta> <gente> [cuántas imágenes]: c1.jpg… = la gente pequeña, en fila de cuatro (cada uno, la misma persona de g1.jpg… a la mitad, con 0, 17, 37 y 57 imágenes de retraso y uno sí y otro no en espejo)
import sys,json,os; AQ=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQ+'/../rendimiento'); D,NP,N=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]) if len(sys.argv)>3 else 150; sys.argv=['x']; import revisa as V, glob, math, statistics
from playwright.sync_api import sync_playwright
JS="""async ([np,ims]) => { const w = new Worker('/v2/huesos-worker.js', { type: 'module' }), pide = (m, t) => new Promise(r => { w.onmessage = e => { if (e.data.tipo !== 'va') r(e.data); }; w.postMessage(m, t || []); }); await pide({ tipo: 'arranca', np, dlg: 'CPU' }); const o = []; for (let i = 0; i < ims.length; i++) { const bm = await createImageBitmap(await (await fetch(ims[i])).blob()), r = await pide({ tipo: 'mira', bm, ts: 1000 + i * 33.3, n: i }, [bm]); o.push({ P: (r.P || []).map(p => Array.from(p.il)), lejos: r.lejos, ms: r.ms, seg: r.seg && [r.seg.w, r.seg.h], er: r.msg }); } w.terminate(); return o; }"""
with sync_playwright() as p:
    ch=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome'); b=p.chromium.launch(**({'executable_path':ch[0]} if ch else {}),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pu=V.sirve(V.RAIZ); g=b.new_page(); g.route('**/__i/**',lambda r:r.fulfill(path=D+'/'+r.request.url.split('/')[-1],content_type='image/jpeg')); g.goto(f'http://127.0.0.1:{pu}/v2/manifest.webmanifest')
    L=g.evaluate(JS,[NP,[f'/__i/c{i+1}.jpg' for i in range(N)]]); G=g.evaluate(JS,[1,[f'/__i/g{i+1}.jpg' for i in range(N)]]); U=g.evaluate(JS,[1,[f'/__i/{i+1}.jpg?1' .replace('/__i/','/__i/s') .replace('?1','') for i in range(N)]]) if os.path.exists(D+'/s1.jpg') else None; b.close()
er=[r['er'] for r in L if r.get('er')]; n=[len(r['P']) for r in L]; print('errores',er[:2]); print('personas por mirada',''.join(map(str,n))); todos=next((i for i,x in enumerate(n) if x>=NP),None); print('primera en',next((i for i,x in enumerate(n) if x),None),'· todas en',todos,'· miradas con todas, desde ahí',f'{100*sum(x>=NP for x in n[todos:])/len(n[todos:]):.0f} %' if todos is not None else '-','· ms',round(statistics.median(r['ms'] for r in L)),'· máscara',next((r['seg'] for r in L if r['seg']),None))
E=[[] for _ in range(4)]; RET=[0,17,37,57]; T=[[] for _ in range(4)]
for i,r in enumerate(L):
    for q in r['P']:
        cx=sum(q[j*4] for j in(11,12,23,24))/4; k=-1
        for z in range(4):   # de quién es: el más cercano de los cuatro en ese instante
            j=max(2,i-RET[z])
            if not G[j]['P']: continue
            a=G[j]['P'][0]; gx=(sum(a[m*4] for m in(11,12,23,24))/4*1280-320)/2; gx=(320-gx if z&1 else gx)+320*z
            if k<0 or abs(gx-cx*1280)<bd: k,bd=z,abs(gx-cx*1280)
        if k<0: continue
        j=max(2,i-RET[k])
        a=G[j]['P'][0]; alt=max(a[m*4+1] for m in range(33))-min(a[m*4+1] for m in range(33)); d=[]
        for m in(11,12,13,14,15,16,23,24,25,26,27,28):
            x=(a[m*4]*1280-320)/2; x=(320-x if k&1 else x)+320*k; y=a[m*4+1]*360+240; mm={11:12,12:11,13:14,14:13,15:16,16:15,23:24,24:23,25:26,26:25,27:28,28:27}[m] if k&1 else m
            if a[m*4+3]>.6: d.append((math.hypot(q[mm*4]*1280-x,q[mm*4+1]*720-y)/(alt*360),q[mm*4]*1280-x,q[mm*4+1]*720-y,m))
        if d: E[k].append(statistics.mean(e[0] for e in d)); T[k].append((i,{e[3]:(e[1]/(alt*360),e[2]/(alt*360)) for e in d}))
for k in range(4):
    if not E[k]: print('persona',k,'nunca'); continue
    s=[math.hypot(b[m][0]-a[m][0],b[m][1]-a[m][1]) for (i,a),(j,b) in zip(T[k],T[k][1:]) if j==i+1 for m in a if m in b]
    print('persona',k,'· vista en',len(E[k]),'· se separa de verla de cerca: mediana %.1f %% de su altura, peor %.1f %%'%(100*statistics.median(E[k]),100*max(E[k])),'· salto entre miradas: %.2f %%'%(100*statistics.mean(s) if s else 0))
if U:   # s1.jpg… = una sola persona, lejos (la de g, a la mitad y en el centro)
    n=[len(r['P']) for r in U]; print('una sola, lejos:',''.join(map(str,n)),'· con el recorte',sum(bool(r['lejos']) for r in U)); e=[]
    for i,r in enumerate(U):
        if r['P'] and G[i]['P']:
            q,a=r['P'][0],G[i]['P'][0]; alt=max(a[m*4+1] for m in range(33))-min(a[m*4+1] for m in range(33)); e+=[statistics.mean(math.hypot(q[m*4]*1280-((a[m*4]*1280-640)*.4+700),q[m*4+1]*720-(a[m*4+1]*288+300))/(alt*288) for m in(11,12,13,14,15,16,23,24,25,26,27,28) if a[m*4+3]>.6)]
    if e: print('  se separa de verla de cerca: mediana %.1f %%, peor %.1f %%'%(100*statistics.median(e),100*max(e)))
