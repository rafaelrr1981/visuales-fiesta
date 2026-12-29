# El director de Multi mirando a cuatro amigos (bailarines inventados: haz los vídeos con tools/gente/video.py → /tmp/amigos/0..3.webm).
# Uso: python3 tools/multi/director.py [segundos] [paso]   → qué ha decidido y por qué, y /tmp/multi/dir.jpg
import sys,os,io,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from prueba import *; from PIL import Image
S=int(sys.argv[1]) if len(sys.argv)>1 else 40; PASO=int(sys.argv[2]) if len(sys.argv)>2 else 9
VID="""async n=>{for(let i=0;i<n;i++){const b=await(await fetch('/amigos/'+i+'.webm')).blob(),a=T.RC.camOf('amigo'+i,{name:['Ana','Beto','Carla','Dani'][i]});a.el.src=URL.createObjectURL(b);a.el.loop=true;await a.el.play();a.on=true}T.RC.emit()}"""
with sync_playwright() as p:
    b,g=abre2(p,vp=(1100,620),movil=False,preset='Trazos'); E=lambda x,*a:g.evaluate(x,*a); g.route('**/amigos/*',lambda r:r.fulfill(path='/tmp/amigos/'+r.request.url.split('/')[-1],content_type='video/webm'))
    E("T.openPanelAt('multi')"); E(VID,4); g.wait_for_function("T.layers().filter(L=>L.ctx?.input?.type==='remote').length===4",timeout=60000)
    E("p=>{Object.assign(T.multi.M.o,{dir:true,paso:p,nervio:.7,compas:false});T.multi.M.o.on=false;document.getElementById('muon').click()}",PASO); n=-1; t0=time.time(); F=[]; aire={}
    while time.time()-t0<S:
        q=E("(()=>{const M=T.multi.M,m=[...M.M].map(([k,v])=>[k,+v.mov.toFixed(2),+v.n.toFixed(1),+v.br.toFixed(2),+v.cerca.toFixed(2)]);return{t:+M.t.toFixed(1),n:M.n,act:M.act,k:+M.k.toFixed(2),tr:M.tr,por:M.por,m,E:+M.E.toFixed(2),no:M.de(M.act)?.nombre}})()")
        if q['n']!=n: n=q['n']; print(round(time.time()-t0,1),'reloj',q['t'],q['no'],'·',q['por'],'· paso',q['tr'],'E',q['E'],q['m'],flush=True)
        if 0.12<q['k']<0.9 and len(F)<16: F.append(Image.open(io.BytesIO(g.screenshot())).convert('RGB').resize((550,310)))
        g.wait_for_timeout(120)
    print(E("window.__perf")); print([e[:300] for e in g.er if 'peer' not in e.lower() and 'WebSocket' not in e][:8]); b.close()
    if F:
        m=Image.new('RGB',(550*4,310*((len(F)+3)//4))); [m.paste(f,((i%4)*550,i//4*310)) for i,f in enumerate(F)]; m.save('/tmp/multi/dir.jpg',quality=85)
