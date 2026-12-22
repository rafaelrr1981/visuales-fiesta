from final import *
from final import OUT,rdp
from desv import A,Ar,B,Cc,Dd,E as EE,El
X=np.load('X.npy')
VIVO={'n':(9,138),'n8':(139,149),'n9':(150,248),'N2':(146,305),'N3':(66,145)}
def ser(v,tol=1.):
    v=np.r_[v,v[:1]].astype(float); k=rdp(list(range(241)),v[:,None],np.array([tol])); return [x for j in k for x in (j,int(round(v[j])))]
pan=[]
for n,t,ks in OUT:
    a,b=VIVO.get(n,(0,240)); fl=[]
    for k in ks: fl+=[k[0],*k[1:5],int(round(k[5]*100))]
    pan.append([t[0],t[1],int(t[2]*100),a,b,fl])
vp=[]
for x in range(0,241):
    pass
kv=rdp(list(range(241)),np.c_[np.r_[VPX,VPX[:1]],np.r_[VPY,VPY[:1]]],np.array([1.,1.])); vp=[int(round(v)) for k in kv for v in (k,np.r_[VPX,VPX[:1]][k],np.r_[VPY,VPY[:1]][k])]
# tiras: [eje 0 = columna que sube o baja, 1 = fila que va de lado; desde, hasta; serie]
E=EE; tir=[[0,88,98,ser(np.where(Ar==98,A,0))],[0,88,108,ser(np.where(Ar==108,A,0))],[0,98,170,ser(np.where(Ar==98,B,0))],[0,108,170,ser(np.where(Ar==108,B,0))],[0,276,322,ser(Cc)],[0,352,410,ser(Dd)],[0,374,436,ser(np.where(El==374,E,0))],[0,410,436,ser(np.where(El==410,E,0))],
 [1,64,104,ser(X[:,0])],[1,80,94,ser(X[:,1])],[1,108,134,ser(X[:,2])],[1,134,156,ser(X[:,3])],[1,192,216,ser(X[:,4])]]
j=lambda o: json.dumps(o,separators=(',',':'))
s=f"""// MOSAICO ROTO: el bucle de 8 s (240 pasos de 1/30 s, 480×270 píxeles) medido del vídeo 1000533782. Lo crea v2/tools/mosaico/; no se edita a mano.
// panel: [paso x, paso y, relleno %, vivo desde, vivo hasta, [paso, x0, y0, x1, y1, hondo × 100, …]] · fuga: [paso, x, y, …] · tira: [eje, desde, hasta, [paso, desplazamiento, …]]
export const PANELES = {j(pan)};
export const FUGA = {j(vp)};
export const TIRAS = {j(tir)};
"""
open('/home/claude/visuales-fiesta/v2/mosaico-datos.js','w').write(s); print(len(s),len(pan))
