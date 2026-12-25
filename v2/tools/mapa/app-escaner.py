import sys,time,json; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from base import *
cam=sys.argv[1] if len(sys.argv)>1 else 'cerca'; H='--movil' in sys.argv
SIM="""(()=>{ const CAM='%s'; let listo=null; const prep=()=>listo||=(async()=>{ const g=document.getElementById('gl'), uv=new Float32Array(await (await fetch('/test_mapa/cam_'+CAM+'_uv.f32')).arrayBuffer()), A=new Uint16Array(await (await fetch('/test_mapa/cam_'+CAM+'_a.u16')).arrayBuffer()); const v=document.createElement('video'); v.muted=true; v.srcObject=g.captureStream(60); v.play().catch(()=>{}); const c=document.createElement('canvas'); c.width=960;c.height=540; const x=c.getContext('2d'), s=document.createElement('canvas'), sx=s.getContext('2d',{willReadFrequently:true}), im=x.createImageData(960,540), D=im.data, G=new Uint8Array(4096); for(let i=0;i<4096;i++) G[i]=Math.min(255,255*Math.pow(i/4095,1/2.2)); const cola=[]; self.__simN=0;
 const paso=()=>{ const w=v.videoWidth,h=v.videoHeight; if(w){ if(s.width!==w||s.height!==h){s.width=w;s.height=h;} sx.drawImage(v,0,0); const L=sx.getImageData(0,0,w,h).data; for(let i=0,j=0,k=0;i<uv.length;i+=2,j+=4,k+=3){ let l0=0,l1=0,l2=0; if(uv[i]>=0){ const p=(Math.min(h-1,uv[i+1]*h|0)*w+Math.min(w-1,uv[i]*w|0))*4; l0=L[p]/255;l1=L[p+1]/255;l2=L[p+2]/255; } const n=(Math.random()-.5)*8; D[j]=G[Math.min(4095,A[k+2]/65535*(l0*.9+.03)*4095|0)]+n; D[j+1]=G[Math.min(4095,A[k+1]/65535*(l1*.9+.03)*4095|0)]+n; D[j+2]=G[Math.min(4095,A[k]/65535*(l2*.9+.03)*4095|0)]+n; D[j+3]=255; } cola.push(new ImageData(new Uint8ClampedArray(D),960,540)); if(cola.length>3) x.putImageData(cola.shift(),0,0); self.__simN++; } setTimeout(paso,30); }; paso(); return c; })();
 const o=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia=async q=>{ if(!q.video) return o(q); const c=await prep(); return c.captureStream(30); }; })();"""%cam
fil=lambda g:[e[:300] for e in g.er if e.startswith('ERR') or 'Mapping' in e or 'hader' in e or 'GL_' in e or e.startswith('error') and not any(k in e for k in('XNN','404','ERR_FAILED'))]
with sync_playwright() as p:
    b,g=abre2(p,vp=(412,860) if H else (1280,720),movil=H,preset='Trazos',ini=SIM); g.evaluate("T.openPanelAt('src');T.showSec('map')"); g.wait_for_timeout(700); g.click('#p-map >> text=Escanear'); g.wait_for_timeout(300); g.screenshot(path='/tmp/mapa/o0.png'); t=time.time(); g.click('#mapdl >> text=Con esta cámara'); n=0; g.wait_for_function('T.mapa.prueba.escan()',timeout=20000); t=time.time()
    for k in range(600):
        g.wait_for_timeout(400); e=g.evaluate("(()=>{const e=T.mapa.prueba.escan();return e?[e.v.toFixed(2),JSON.stringify(e.q)]:null})()")
        if k==14: g.screenshot(path='/tmp/mapa/o1.png')
        if not e: break
        if k%8==0: print(round(time.time()-t,1),e,flush=True)
    print('escaneo',round(time.time()-t,1),'s ·',g.evaluate("T.mapa.prueba.aviso()"),'· lienzo',g.evaluate("[document.getElementById('gl').width,document.getElementById('gl').height]"),'cuadros de cámara',g.evaluate("self.__simN")); g.wait_for_timeout(500); g.screenshot(path='/tmp/mapa/o2.png')
    for k in range(200):
        g.wait_for_timeout(600)
        if g.evaluate("T.mapa.prueba.zonas().length")>0: break
    g.wait_for_timeout(900); g.screenshot(path='/tmp/mapa/o3.png'); Z=g.evaluate("T.mapa.prueba.zonas().map(z=>z.pts)"); json.dump(Z,open('/tmp/mapa/o.json','w')); print('zonas',len(Z)); print(fil(g)[:8]); b.close()
import numpy as np
J=json.load(open(f'/tmp/mapa/esc_{cam}/obj.json'))
for n,q in J:
    q=np.array(q)/[1920,1080]; c=q.mean(0); m=None
    for z in Z:
        z=np.array(z); d=np.linalg.norm((z.mean(0)-c)*[1920,1080])
        if d<60: e=[min(np.linalg.norm((z-a)*[1920,1080],axis=1)) for a in q] if len(q)<20 else [d]; m=min(m or 1e9,float(np.mean(e)))
    print(f'  {n:10s}', 'no encontrado' if m is None else f'error medio {m:.1f} px de 1920')
