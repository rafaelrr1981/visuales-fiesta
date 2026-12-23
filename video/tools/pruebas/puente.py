"""La web dentro de la app de Android, con un puente de mentira: compartir, trabajar «minimizada», guardar por trozos y avisar. python3 puente.py"""
import base64
from averias import *
PUENTE="""window.R=[];window.S={};window.detras=false;window.LeaFarVideo={trabaja(){R.push('trabaja')},descansa(){R.push('descansa')},avance(t,x,m){R.push('avance '+m)},listo(t,x){R.push('listo '+t+' · '+x)},oculta(){return detras},lista(){R.push('lista');setTimeout(()=>traeApp(['mi vídeo.mp4']),50)},abre(n){S[n]=[];return n},escribe(i,b){S[i].push(b);return true},cierra(i,b){R.push('cierra '+b);return true},comparte(i){R.push('comparte '+i)},copia(t){R.push('copia')}};
Object.defineProperty(document,'hidden',{get:()=>window.detras});"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    for app in (True,False):
        c=b.new_context(viewport={'width':412,'height':915},service_workers='block',user_agent='Mozilla/5.0 (Linux; Android 15; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36'); g=c.new_page(); g.set_default_timeout(120000); g.on('pageerror',lambda e:print('ERR',str(e)[:300]))
        if app: g.add_init_script(PUENTE); g.route('**/_app/entrada/*',lambda r:r.fulfill(path=RAIZ+'test_al3.mp4',content_type='video/mp4'))
        g.goto('http://localhost:8765/video/index.html'); g.wait_for_timeout(1500)
        if app: print(g.inner_text('#traido')); g.click('#b3')
        else: g.set_input_files('#f4',RAIZ+'test_al3.mp4')
        g.wait_for_selector('#ahaz',state='visible'); g.wait_for_timeout(500); print(g.inner_text('#anota')); g.screenshot(path=f'/tmp/alarga/puente{int(app)}.png')
        if app: g.evaluate("detras=true")
        g.click('#ahaz'); g.wait_for_selector('#res',state='visible'); g.wait_for_timeout(2000)
        if app:
            d=g.evaluate("[R,Object.entries(S).map(([k,v])=>[k,v.join('')]),!document.getElementById('comp').hidden]"); print(d[0],[(k,len(base64.b64decode(v)),base64.b64decode(v)[4:8]) for k,v in d[1]],'compartir a la vista:',d[2]); g.click('#guar'); g.wait_for_timeout(300); print(g.inner_text('#avi')); g.click('#comp'); g.wait_for_timeout(300); print(g.evaluate("R.at(-1)"))
        c.close()
    b.close()
