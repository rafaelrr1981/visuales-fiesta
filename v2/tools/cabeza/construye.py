# Prepara la cabeza de Google (GNM Head v4, Apache 2.0) para la app: v2/lib/head/gnm.bin.gz
#   python3 construye.py <carpeta con gnm_v4_openxr.bin.gz y gnm_v4_meta.json> <facemodel.js> <salida>
# (los datos empaquetados salen de github.com/dawsonja/gnm-face-studio, public/, también Apache 2.0)
# Qué añade: coordenadas de textura propias (la cara ocupa media imagen), la correspondencia con los 468 puntos de MediaPipe y el cuero cabelludo.
import sys,re,json,gzip,numpy as np
sys.argv=(sys.argv+[None]*4)[:4]; D=sys.argv[1] or '/tmp/gnm/s/public'
import gnm; from gnm import *
import trimesh
from scipy.interpolate import RBFInterpolator
A=np.concatenate([TS,TI]); C0=np.array([0,.30,.02]); NID=48
# ---- textura: carta A (cabeza, esférica), carta B (cuello y busto, cilíndrica) y casillas para ojos, dientes, encías, lengua y boca
fis=np.linspace(-90,90,1801); den=1+2.4*np.exp(-((fis+8)/32)**2); den[fis<-75]*=.4; cum=np.cumsum(den); cum/=cum[-1]
def ang(P): d=P-C0; return np.arctan2(d[:,0],d[:,2]),np.degrees(np.arctan2(d[:,1],np.hypot(d[:,0],d[:,2])))
g=lambda t: .5*(.72*(1-(1-t)**2)+.28*t)
def uvA(P): th,fi=ang(P); t=np.abs(th)/np.pi; return np.stack([.5+np.sign(th)*g(t),.76*(1-np.interp(fi,fis,cum))],1)
def uvB(P): th=np.arctan2(P[:,0],P[:,2]+.01); t=np.abs(th)/np.pi; y=(P[:,1]-.064)/(.245-.064); return np.stack([.5+np.sign(th)*g(t),.90-.14*np.clip(y,0,1)],1)
corte=lambda P: np.where(P[:,2]>.06,.178,.178+(.06-P[:,2])*.285)
cen=V[A].mean(1); pt=part[A[:,0]]; ch=np.where((pt==0)|(pt==1),np.where(cen[:,1]>corte(cen),0,1),pt+10)
ua,ub=uvA(V),uvB(V); UV=[]; orig=[]; mapa={}; T2=np.zeros_like(A)
TILE={12:0,13:0,14:0,16:2,17:3,18:4,19:5}   # 0-1 ojos, 2 dientes, 3 encías, 4 lengua, 5 interior de la boca
ojo={s:V[(part==4)&(np.sign(V[:,0])==s)].mean(0) for s in(1,-1)}; Rj=.0165
def casilla(i,x,y): return [(i+.06+.88*np.clip(x,0,1))*.1,.905+.09*np.clip(y,0,1)]
for f,(tri,c) in enumerate(zip(A,ch)):
    if c<2:
        u=(ua if c==0 else ub)[tri].copy(); lado=0
        if np.ptp(u[:,0])>.5: u[u[:,0]<.5,0]+=1; lado=1   # la costura va por la nuca
        if u[:,0].min()>=1: u[:,0]-=1
    else:
        u=np.zeros((3,2)); lado=0
        for k,v in enumerate(tri):
            if c in(12,13,14): s=np.sign(cen[f,0]); q=(V[v]-ojo[s])/Rj; u[k]=casilla(0 if s>0 else 1,.5+.5*q[0],.5-.5*q[1])
            else: lo,hi=V[part==c-10].min(0),V[part==c-10].max(0); q=(V[v]-lo)/(hi-lo); u[k]=casilla(TILE[c],q[0],1-q[1])
    for k,v in enumerate(tri):
        K=(int(v),int(c),int(round(u[k,0]*8192)),int(round(u[k,1]*8192)))
        if K not in mapa: mapa[K]=len(orig); orig.append(int(v)); UV.append(u[k])
        T2[f,k]=mapa[K]
UV=np.array(UV); orig=np.array(orig); print('vértices',nv,'->',len(orig),'triángulos',len(T2),'uv',UV.min(0),UV.max(0))
e1,e2=UV[T2[:,1]]-UV[T2[:,0]],UV[T2[:,2]]-UV[T2[:,0]]; ar=e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]; print('caras al revés en A',int((ar[ch==0]>0).sum()),'de',int((ch==0).sum()),' B',int((ar[ch==1]>0).sum()),'de',int((ch==1).sum()))
# ---- 468 puntos de MediaPipe sobre la piel
js=open(sys.argv[2] or '/home/claude/visuales-fiesta/v2/facemodel.js').read(); CV=np.array([float(x) for x in re.search(r'CANON_V\s*=\s*(?:new Float32Array\()?\[([^\]]*)\]',js).group(1).split(',')]).reshape(-1,3)
M68=[162,234,93,58,172,136,149,148,152,377,378,365,397,288,323,454,389,71,63,105,66,107,336,296,334,293,301,168,197,5,4,75,97,2,326,305,33,160,158,133,153,144,362,385,387,263,373,380,61,39,37,0,267,269,291,405,314,17,84,181,78,82,13,312,308,317,14,87]
Q=RBFInterpolator(CV[M68],LT,kernel='thin_plate_spline',smoothing=1e-3)(CV); solo=TS[part[TS[:,0]]!=9]; q,_,t=trimesh.proximity.closest_point(trimesh.Trimesh(V,solo,process=False),Q); bc=trimesh.triangles.points_to_barycentric(V[solo[t]],q)
# ---- cuero cabelludo: 1 donde nace pelo; la línea baja por las patillas, rodea la oreja y llega a la nuca
th,_=ang(V); a=np.degrees(np.abs(th)); lin=np.interp(a,[0,22,38,52,66,78,88,98,112,126,145,180],[.369,.368,.372,.366,.352,.326,.318,.338,.336,.292,.256,.246]); pelo=np.clip((V[:,1]-lin)/.012+.5,0,1)*(part==0); oreja=(np.abs(V[:,0])>.079)&(V[:,1]<.335)&(V[:,1]>.24)&(V[:,2]>-.03)&(V[:,2]<.05); pelo[oreja]=0
# ---- guardar
W4=np.round(sec('skinningWeights','<f4').reshape(4,-1).T*255).astype('u1'); buf=bytearray(); S2={}
def mete(k,a): 
    while len(buf)%4: buf.append(0)
    S2[k]=[len(buf),a.dtype.str,int(a.size)]; buf.extend(a.tobytes())
mete('v',V.astype('<f4')); mete('idx',T2.astype('<u2')); mete('orig',orig.astype('<u2')); mete('uv',np.round(np.clip(UV,0,1.2)*50000).astype('<u2')); mete('parte',part.astype('u1')); mete('pesos',W4); mete('juntas',J.astype('<f4')); mete('pelo',np.round(pelo*255).astype('u1')); mete('mpT',solo[t].astype('<u2')); mete('mpB',bc.astype('<f4'))
def cuant(d,bits): s=float(np.abs(d).max())/(32767 if bits==16 else 127) or 1.; return np.round(d/s).astype('<i2' if bits==16 else 'i1'),s
esc=[]
for k in list(range(NID))+[48,49,50]:
    d=np.zeros((nv,3)); i,x=ID[k]; d[i]=x; q8,s=cuant(d,16 if k<14 else 8); mete('id%d'%len(esc),q8); esc.append(s)
ex=[]
for k,(i,x) in enumerate(EX): q8,s=cuant(x,8 if np.abs(x).max()<.004 else 16); mete('xi%d'%k,i.astype('<u2')); mete('xd%d'%k,q8); ex.append(s)
cab=json.dumps(dict(nv=nv,nt=len(T2),nid=NID,nojos=3,idS=esc,exS=ex,ex=m['expressionNames'],ojos=[ojo[1].tolist(),ojo[-1].tolist()],S=S2)).encode(); 
while len(cab)%4: cab+=b' '
out=gzip.compress(np.array([len(cab)],'<u4').tobytes()+cab+bytes(buf),9); f=sys.argv[3] or '/home/claude/visuales-fiesta/v2/lib/head/gnm.bin.gz'; open(f,'wb').write(out); print('archivo',round(len(out)/1e6,2),'MB'); np.savez('/tmp/cab/uv.npz',UV=UV,T2=T2,orig=orig,pelo=pelo,ch=ch)
