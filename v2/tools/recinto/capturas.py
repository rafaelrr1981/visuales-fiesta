# caps.py: miniaturas y opciones de Recinto
import subprocess,sys,json
from PIL import Image

D='reHondo:.2,reAgua:.12,reHalo:.25,reFilo:.2,reVar:.35,reAuto:0'; NN='N.u=null;N.n0=null;N.niv=0;N.drop=0;'
esc=['claustro','foso','molinete','bloques','murallas','cruz-de-luz','lluvia','patio']
J=[];S=[]
for i,n in enumerate(esc): J.append(f'{NN}return va({{{D},reEsc:{i},mudo:1}},.3)'); S.append((f'../opts/reescs-{n}',)); 
f=['al-azar','desde-el-centro','desde-los-bordes','desde-semillas','linea-de-luz','de-la-trama','en-giro','por-capas']
for i,n in enumerate(f):
    m=i or 3; J.append(f'{NN}va({{{D},reEsc:4,mudo:1}},.1);N.n0.sem=77;N.n0.rev={[0,.2,.2,.24,.27,.3,.3,.3][m]};N.n0.meta=N.n0.rev;N.n0.modo={m};N.n0.vieja=-1;const q=N.anima;N.anima=()=>0;const r=va({{{D},reEsc:4,mudo:1,reAzar:0,reCeldas:{1 if i==0 else 0}}},.1);N.anima=q;return r'); S.append((f'../opts/reformas-{n}',))
T={'viaje':"va({reEsc:4},.3);return va({reEsc:0,rePaso:2.5},.9)",'claustro':'va({reEsc:0},.5)','foso':'va({reEsc:1},.5)','molinete':'va({reEsc:2,reZoom:1.4},1.2)','bloques':'va({reEsc:3,reHondo:.6},.6)','murallas':'va({reEsc:4},.5)','cruz-de-luz':'va({reEsc:5,reHalo:.5,reZoom:1.5},1)','lluvia':'va({reEsc:6,reFlujo:1.8},.7)','patio':'va({reEsc:7},.5)','se-forma-solo':"va({reEsc:4},.3);N.r=()=>.35;return va({reEsc:3,reMorph:0,reForma:3,rePaso:2.4,reCeldas:.35},1)",'zoom-sin-fin':'va({reEsc:4,reZoom:1.9},2.2)','plano':'va({reEsc:0,rePal:2,reHueco:.75,reFilo:.5,reAgua:0},.8)'}
for n,js in T.items():
    js=js.replace('va({','va({'+D+','); J.append(NN+(js if 'return' in js else 'return '+js)); S.append(('recinto-'+n,))
open('/tmp/recinto-caps.json','w').write(json.dumps(S))
r=subprocess.run(['python3','../miniaturas/motor.py','640','480','k.png','||'.join(J),'recinto.js,Recinto'],capture_output=True,text=True); print(r.stdout[-300:],r.stderr[-300:])
V='../../thumbs/'
for i,(n,) in enumerate(S): Image.open(f'k_{i}.png').convert('RGB').resize((320,240),1).save(V+n+'.webp',quality=82)
W=Image.new('RGB',(7*324,4*244))
for i in range(len(S)): W.paste(Image.open(f'k_{i}.png').convert('RGB').resize((320,240),1),((i%7)*324,(i//7)*244))
W.save('v.png')
