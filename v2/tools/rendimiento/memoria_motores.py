# Cuánta memoria ocupa cada motor de la app, medido uno a uno en una página recién abierta. Uso: python3 memoria_motores.py <parte> <partes> <salida.json>   (servidor en la raíz, puerto 8780)
# gráfica = texturas y búferes que crea (cuenta de MEM) · proceso = lo que crece el proceso de la página (JavaScript, hilos y redes de IA). Aquí no se baja la red buena de profundidad: súmala aparte.
import os; os.environ['HD']='1'
import sys,json,re,runpy; sys.argv_=sys.argv; K,N,OUT=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'todos.py')).read(); exec(src[:src.index("LUZ=")])
R=[]
with sync_playwright() as p:
    b,g=abre(p); L=g.evaluate("(()=>{const V=new Map();T.all().forEach((p,i)=>{if(p.oculto)return;const f=p.name.split(' · ')[0],k=(p.view||'cloud')+'|'+f+(p.skGame?'|juego':'')+(p.nvFx!=null&&p.view==='nuev'?'|'+p.nvFx:'')+(p.hdFx?'|'+p.hdFx:'')+(p.view==='pix2'?'|'+p.p2Modo:'')+(p.view==='p3d'?'|'+(p.p3Eng||''):'');if(!V.has(k))V.set(k,[i,p.name,p.view||'cloud'])});return [...V.values()]})()"); b.close(); L=[x for j,x in enumerate(L) if j%N==K]; print(len(L),'motores',flush=True)
    for i,n,v in L:
        try: b,g=abre(p); m0=ram(); v0=g.evaluate('MEM().mb'); g.evaluate("i=>T.selectPreset(i)",i); g.wait_for_timeout(9000); R.append({'n':n,'v':v,'gpu':round(g.evaluate('MEM().mb')-v0),'ram':round(ram()-m0),'hilos':g.evaluate('MEM().w')}); b.close()
        except Exception as e: R.append({'n':n,'v':v,'gpu':0,'ram':0,'er':str(e)[:120]})
        json.dump(R,open(OUT,'w'),ensure_ascii=False)
