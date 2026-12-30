# Miniaturas de «Huesos» y capturas de «Tu cuerpo» (320×240) con la bailarina inventada: python3 capturas.py <cámara.mjpeg (con cada imagen repetida seis veces)>
import os,sys,json,subprocess
from PIL import Image
A=os.path.dirname(os.path.abspath(__file__)); V=A+'/../..'; E={**os.environ,'LENTO':'6','VENTANA':'800x600'}
def uno(n,m,k=2):
    f='/tmp/hu-'+os.path.basename(n)+'.png'; subprocess.run([sys.executable,A+'/mira.py',sys.argv[1],f,json.dumps(m),str(k),'9'],check=True,env=E,capture_output=True); I=Image.open(f); I=I.crop((I.width-800,0,I.width,600)); I.crop((0,0,600,450)).resize((320,240),Image.LANCZOS).save(f'{V}/{n}.webp',quality=86); print(n,flush=True)
uno('thumbs/cuerpo-3d-huesos',{}); uno('thumbs/cuerpo-3d-huesos-en-negro',{'cuBorra':1}); uno('opts/cuborras-a-oscuras',{'cuBorra':2}); uno('opts/cuborras-se-ve-entero',{'cuBorra':3})
from shutil import copy
copy(V+'/thumbs/cuerpo-3d-huesos.webp',V+'/opts/cuborras-borrado.webp'); copy(V+'/thumbs/cuerpo-3d-huesos.webp',V+'/opts/cuests-huesos.webp'); copy(V+'/thumbs/cuerpo-3d-huesos-en-negro.webp',V+'/opts/cuborras-todo-negro-menos-tu.webp')
