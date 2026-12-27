import sys, json, asyncio, base64
from playwright.sync_api import sync_playwright
# motor.py: dibuja un motor suelto sin abrir la app. Uso: motor.py ancho alto salida.png 'JS que devuelve algo; usa va(P,seg,fps)' 
W,H,sal,js=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3],sys.argv[4]; mo=sys.argv[5] if len(sys.argv)>5 else 'cordillera.js,Cordillera'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(viewport={'width':min(W,1600),'height':min(H,1600)}); er=[]
    g.on('console',lambda m: er.append(m.text) if m.type in('error','warning') else None); g.on('pageerror',lambda e: er.append('PE '+str(e)))
    g.goto(f'http://127.0.0.1:8765/v2/tools/miniaturas/prueba-motor.html?w={W}&h={H}&m={mo}'); 
    try: g.wait_for_function('window.lista===1',timeout=20000); g.wait_for_function('!("D" in window.N) || window.N.D || window.N.err',timeout=20000)
    except Exception as e: print('no arranca',er[:4]); sys.exit(1)
    partes=js.split('||'); 
    for i,s in enumerate(partes):
        r=g.evaluate('()=>{'+s+'}'); d=g.evaluate("()=>document.getElementById('c').toDataURL('image/png')"); f=sal if len(partes)==1 else sal.replace('.png',f'_{i}.png'); open(f,'wb').write(base64.b64decode(d.split(',')[1])); print(i,r)
    if er: print('AVISOS',er[:6])
    b.close()
