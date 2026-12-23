"""Averías de la gráfica en Alargar, puestas a propósito en el Worker: python3 averias.py nada memoria1:60 memoria1:133 perdida1:133 memoria:60
memoria = createBuffer falla a partir de la petición N; perdida = la gráfica se va en la petición N; con un 1, solo el primer motor. Todas tienen que acabar en "ok": 1.
WebGPU por software es lentísimo: los clips son de 128 o 192 px. test_al*.mp4 no van en git; se crean solos desde el ánfora de Materia (materia/tools/pruebas/prepara.py)."""
import sys,json,time,subprocess,urllib.request,os,glob
RAIZ=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'))+'/'; CHROME=os.environ.get('CHROME') or sorted(glob.glob('/opt/pw-browsers/chromium-*/chrome-linux64/chrome'))[-1]; os.makedirs('/tmp/alarga',exist_ok=True)
for n,t,q in ((2,128,4),(3,192,5)):
    if not os.path.exists(f'{RAIZ}test_al{n}.mp4'): subprocess.run(['ffmpeg','-v','error','-y','-r','30','-i',RAIZ+'materia/tools/pruebas/datos/paseo_a.mp4','-frames:v',str(q),'-vf',f'crop=360:360,scale={t}:{t}','-r','30','-c:v','libx264','-pix_fmt','yuv420p',f'{RAIZ}test_al{n}.mp4'],check=True)
from playwright.sync_api import sync_playwright
def vivo():
    try: return urllib.request.urlopen('http://localhost:8765/video/tools/pruebas/alarga.html',timeout=3).status==200
    except Exception: return False
if not vivo(): subprocess.Popen([sys.executable,'-m','http.server','8765'],cwd=RAIZ,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True); time.sleep(1.5)
W=open(RAIZ+'video/rife-worker.js').read()
# averías: se pegan delante del código del Worker
CUENTA="const G0=GPUDevice.prototype,c0=G0.createBuffer;let n=0;const dv=new Set();G0.createBuffer=function(d){dv.add(this);if(d.mappedAtCreation)n++;return c0.call(this,d)};"
AV={
 'nada':'',
 'cuenta':"{const c0=GPUDevice.prototype.createBuffer;let n=0,v=0,B=0;GPUDevice.prototype.createBuffer=function(d){v++;B+=d.size;if(d.mappedAtCreation)n++;return c0.call(this,d)};const p0=self.postMessage;self.postMessage=function(m,...a){if(!('baja' in m))console.error('CUENTA',n,v,(B/1e6).toFixed(0)+'MB',Object.keys(m).join());return p0.call(self,m,...a)}}",
 'memoria':"{const c0=GPUDevice.prototype.createBuffer;let n=0;GPUDevice.prototype.createBuffer=function(d){if(d.mappedAtCreation&&++n>+LIM){throw new RangeError('createBuffer failed, size is too large for the implementation when mappedAtCreation == true')}return c0.call(this,d)}}",
 'perdida':"{const c0=GPUDevice.prototype.createBuffer;let n=0;GPUDevice.prototype.createBuffer=function(d){if(d.mappedAtCreation&&++n==+LIM)this.destroy();return c0.call(this,d)}}",
 'mal':"{const g0=GPUBuffer.prototype.getMappedRange;let k=0;GPUBuffer.prototype.getMappedRange=function(...a){const r=g0.apply(this,a);if(this.usage&1&&k++<1)setTimeout(()=>0);if(this.usage&1&&LIM>0)new Uint8Array(r).fill(0);return r}}",
}
def corre(casos,src='/test_al2.mp4',o='{factor:2,audio:"no"}',espera=280000):
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=CHROME,args=['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
        for c in casos:
            q,_,lim=c.partition(':'); una=q.endswith('1'); q=q.rstrip('1'); g=b.new_page(); g.set_default_timeout(espera); veces=[0]
            g.on('console',lambda m:print('   C',m.text[:260]) if m.type in('error','warning') and 'GL Driver' not in m.text and '404' not in m.text and 'ERR_' not in m.text else None); g.on('pageerror',lambda e:print('   ERR',str(e)[:300]))
            def sirve(r):
                veces[0]+=1; r.fulfill(body=(AV[q].replace('LIM',lim or '0')+'\n' if not una or veces[0]==1 else '')+W,content_type='text/javascript')
            g.route('**/rife-worker.js*',sirve); g.goto('http://localhost:8765/video/tools/pruebas/alarga.html'); g.wait_for_function('window.lista'); t=time.time()
            print(c,json.dumps(g.evaluate(f"corre('{src}',{o})"),ensure_ascii=False),f'{time.time()-t:.0f} s · motores {veces[0]}',flush=True); g.close()
        b.close()
if __name__=='__main__': corre(sys.argv[1:])
