# nube fundida → escena de Materia: cabecera + posición (3×uint16), color (3×uint8) y normal octaédrica (2×int8); orden al azar (los primeros n ya son la escena entera)
import numpy as np,glob,json,struct
from PIL import Image
O='/home/claude/visuales-fiesta/materia/esc/'; rng=np.random.default_rng(2)
def carga(e):
    A=[]
    for f in sorted(glob.glob(f's{e}_*.f32')):
        P=np.fromfile(f,np.float32).reshape(-1,7); I=np.asarray(Image.open(f[:-4]+'.ppm')).reshape(-1,3); ok=P[:,6]>0; A.append(np.c_[P[ok,:3],I[ok]/255.,P[ok,3:6]].astype(np.float32))
    return np.concatenate(A)
def funde(M,c):
    k=np.floor(M[:,:3]/c).astype(np.int64); h=(k[:,0]*73856093)^(k[:,1]*19349663)^(k[:,2]*83492791); o=rng.permutation(len(M)); _,u=np.unique(h[o],return_index=True); return M[o[u]]
C={0:('iglesia','Iglesia',lambda M:((np.hypot(M[:,0],M[:,2]+4)<24*(.75+.25*rng.random(len(M))**2))|(M[:,1]>.4))&(np.abs(M[:,0])<24)&(M[:,2]>-26),16,[-15,3.2,41],[0,15.5,0],51),
 1:('bosque','Bosque',lambda M:(np.abs(M[:,0])<13)&(M[:,2]>-24)&(M[:,2]<15)&(M[:,1]<13),6,[.3,2.1,13.5],[.9,4.2,-6],70),
 2:('anfora','Ánfora',lambda M:np.hypot(M[:,0],M[:,2])<1.9*(.8+.2*rng.random(len(M))),1.6,[1.5,2.0,4.0],[0,1.72,0],36)}
N=500000
for e,(n,nom,f,esc,ojo,mira,fov) in C.items():
    M=carga(e); M=M[f(M)]; a,b=1e-3,1.
    for _ in range(12):
        c=(a*b)**.5; k=len(np.unique((lambda q:(q[:,0]*73856093)^(q[:,1]*19349663)^(q[:,2]*83492791))(np.floor(M[::3,:3]/c).astype(np.int64)))); a,b=(c,b) if k>N else (a,c)
    M=funde(M,(a*b)**.5*.97); M=M[rng.permutation(len(M))[:N]]; lo,hi=M[:,:3].min(0),M[:,:3].max(0); q=np.round((M[:,:3]-lo)/(hi-lo)*65535).astype('<u2'); col=np.round(np.clip(M[:,3:6],0,1)*255).astype('u1'); m=M[:,6:9]; m=m/np.abs(m).sum(1,keepdims=True); neg=m[:,2]<0; ox=np.where(neg,(1-np.abs(m[:,1]))*np.sign(m[:,0]+1e-9),m[:,0]); oy=np.where(neg,(1-np.abs(m[:,0]))*np.sign(m[:,1]+1e-9),m[:,1]); o=np.round(np.c_[ox,oy]*127).astype('i1')
    esp=float(((a*b)**.5)); j=json.dumps(dict(n=len(M),nombre=nom,lo=lo.tolist(),hi=hi.tolist(),esc=esc,ojo=ojo,mira=mira,fov=fov,esp=round(esp,5)),ensure_ascii=False).encode(); j+=b' '*((-len(j)-8)%4)
    open(O+n+'.mat','wb').write(b'LFM1'+struct.pack('<I',len(j))+j+q.tobytes()+col.tobytes()+o.tobytes()); print(n,len(M),round(esp,4),lo,hi)
