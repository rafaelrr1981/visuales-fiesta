"""Lo común de las pruebas de Materia. Se usa con: from comun import *
Carpeta de trabajo (capturas y archivos que salen): /tmp/paseo. Servidor: python3 -m http.server 8765 en la raíz del repositorio."""
import glob, os, subprocess, sys, time, urllib.request
RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
os.chdir(RAIZ); os.makedirs('/tmp/paseo', exist_ok=True)
PR = 'materia/tools/pruebas/'; DATOS = PR + 'datos/'; WEB = 'http://localhost:8765/'
CHROME = os.environ.get('CHROME') or (sorted(glob.glob('/opt/pw-browsers/chromium-*/chrome-linux64/chrome')) or [None])[-1]
A = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']
def _vivo():
    try: return urllib.request.urlopen(WEB + 'materia/index.html', timeout=3).status == 200
    except Exception: return False
if not _vivo():
    subprocess.Popen([sys.executable, '-m', 'http.server', '8765'], cwd=RAIZ, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True); time.sleep(1.5)
def quieto(g, n=30):
    """Para el bucle y dibuja n fotogramas a mano con todos los granos (aquí no hay gráfica)."""
    g.evaluate("(n)=>{MT.parar(true);MT.gob.n=500000;MT.gob.res=1;for(let i=0;i<n;i++)MT.fotograma(1/30)}", n)
BAJO = "()=>{MT.parar(false);MT.gob.n=60000;MT.gob.res=.35;MT.E.dope=false}"   # ligero, para que la página responda (si no, un dedo rápido parece mantenido)
