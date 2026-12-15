import cv2,numpy as np,pickle
from scipy.spatial import cKDTree as KD
F=np.stack([cv2.imread(f'f/{i:03d}.png') for i in range(1,151)]); med=cv2.imread('med.png').astype(np.float32)
d=[float(np.abs(F[i].astype(int)-F[i+1]).mean()) for i in range(149)]; print('dif min/max',min(d),max(d),[i for i in range(149) if d[i]<5])
S=2; P=[]
for f in F:
    h=f.astype(np.float32); g=h.max(2)*.6+h.min(2)*.4; g=g-(med.max(2)*.6+med.min(2)*.4)
    b=cv2.GaussianBlur(g,(0,0),1.0)-cv2.GaussianBlur(g,(0,0),5); m=(b==cv2.dilate(b,np.ones((3,3))))&(b>9); ys,xs=np.nonzero(m); L=[]
    for y,x in zip(ys,xs):
        if x<2 or y<2 or x>717 or y>1277: continue
        dx=.5*(b[y,x+1]-b[y,x-1])/max(1e-3,2*b[y,x]-b[y,x+1]-b[y,x-1]); dy=.5*(b[y+1,x]-b[y-1,x])/max(1e-3,2*b[y,x]-b[y+1,x]-b[y-1,x]); L.append((x+np.clip(dx,-.6,.6),y+np.clip(dy,-.6,.6),b[y,x]))
    P.append(np.array(L))
print('puntos por fotograma',np.mean([len(p) for p in P]))
T=[KD(p[:,:2]) for p in P]; used=[np.zeros(len(p),bool) for p in P]; tracks=[]
# velocidades: campo estático aprendido en dos vueltas
def seeds(f,vf):
    p=P[f]; out=[]
    for i in np.argsort(-p[:,2]):
        if used[f][i]: continue
        best=None
        if vf is not None:
            v0=vf(p[i,:2]); 
            if v0 is None: continue
            J=T[f+1].query_ball_point(p[i,:2]+v0,1.5+.25*np.hypot(*v0))
        else: J=T[f+1].query_ball_point(p[i,:2],26)
        for j in J:
            if used[f+1][j]: continue
            v=P[f+1][j,:2]-p[i,:2]; s=np.hypot(*v)
            if s<1.0 or v[0]+v[1]*.8<0: continue
            q=P[f+1][j,:2]+v; e,k=T[f+2].query(q) 
            if e>1.0+.06*s or used[f+2][k]: continue
            v2=P[f+2][k,:2]-P[f+1][j,:2]; e3,k3=T[min(f+3,149)].query(P[f+2][k,:2]+v2+(v2-v)) if f<147 else (0,0)
            if f<147 and e3>1.2+.06*s: continue
            a=np.array([p[i,2],P[f+1][j,2],P[f+2][k,2]]); c=e+e3*.7+2*np.std(np.log(a))+.02*s
            if best is None or c<best[0]: best=(c,j,k)
        if best: out.append((best[0],i,best[1],best[2]))
    return sorted(out)
def run(vf):
    global tracks; tracks=[]
    for u in used: u[:]=False
    for f in range(0,147):
        for c,i,j,k in seeds(f,vf):
            if used[f][i] or used[f+1][j] or used[f+2][k]: continue
            tr=[(f,i),(f+1,j),(f+2,k)]; X=[P[a][b] for a,b in tr]; miss=0; g=f+2
            while g<149:
                g+=1; n=len(X); dt=g-tr[-1][0]; v=(X[-1][:2]-X[-min(4,n)][:2])/(tr[-1][0]-tr[-min(4,n)][0]); s=np.hypot(*v)
                ac=((X[-1][:2]-X[-2][:2])-(X[-2][:2]-X[-3][:2])) if tr[-1][0]-tr[-3][0]==2 else 0
                q=X[-1][:2]+v*dt+ac*.5; e,m=T[g].query(q,k=3); ok=None
                for ee,mm in zip(e,m):
                    if ee<1.3+.1*s and not used[g][mm] and abs(np.log(P[g][mm,2]/X[-1][2]))<1.1: ok=mm; break
                if ok is None:
                    miss+=1
                    if miss>2: break
                    continue
                miss=0; tr.append((g,ok)); X.append(P[g][ok])
            if len(tr)>=6:
                for a,b in tr: used[a][b]=True
                tracks.append(np.array([[a,*P[a][b]] for a,b in tr]))
def field():
    A=np.concatenate([np.c_[t[1:-1,1:3],(t[2:,1:3]-t[:-2,1:3])/(t[2:,0]-t[:-2,0])[:,None]] for t in tracks if len(t)>=9]); K=KD(A[:,:2])
    def vf(p):
        d,i=K.query(p,k=9); 
        if d[4]>14: return None
        return np.median(A[i,2:],0)
    return vf,A

def cone(vf,X,mind,tol=.9):
    """segunda vuelta: lo que quedó suelto, admitiendo de 0,35 a 2,4 veces la velocidad media del sitio (cada cuenta tiene la suya)"""
    n0=len(tracks); TT=[KD(x[:,:2]) if len(x) else None for x in X]; us=[np.zeros(len(x),bool) for x in X]
    for f in range(0,147):
        o=np.argsort(-X[f][:,2])
        for i in o:
            if us[f][i]: continue
            p=X[f][i]; v0=vf(p[:2])
            if v0 is None: continue
            s0=max(1.2,np.hypot(*v0)); d0=v0/s0; best=None
            for j in TT[f+1].query_ball_point(p[:2]+v0*1.35,1.5+1.2*s0):
                if us[f+1][j]: continue
                v=X[f+1][j,:2]-p[:2]; s=np.hypot(*v); 
                if s<.35*s0 or s>2.4*s0 or v@d0<s*.985-.6: continue
                tr_=[(f,i),(f+1,j)]; Q=[p,X[f+1][j]]; miss=0; g=f+1; err=0
                while g<149:
                    g+=1; m=min(3,len(Q)-1); w=(Q[-1][:2]-Q[-1-m][:2])/(tr_[-1][0]-tr_[-1-m][0]); dt=g-tr_[-1][0]; q=Q[-1][:2]+w*dt*(1+.012*dt); e,k=TT[g].query(q,k=min(3,len(X[g]))); ok=None
                    for ee,kk in zip(np.atleast_1d(e),np.atleast_1d(k)):
                        if ee<tol+.06*np.hypot(*w) and not us[g][kk] and abs(np.log(X[g][kk,2]/Q[-1][2]))<.9: ok=kk; err+=ee; break
                    if ok is None:
                        miss+=1
                        if miss>1: break
                        continue
                    miss=0; tr_.append((g,ok)); Q.append(X[g][ok])
                if len(tr_)>=mind and (best is None or len(tr_)-err*.5>best[0]): best=(len(tr_)-err*.5,tr_)
            if best:
                for a,b in best[1]: us[a][b]=True
                tracks.append(np.array([[a,*X[a][b]] for a,b in best[1]]))
    return len(tracks)-n0
run(None); vf,A=field(); run(vf); vf,A=field(); print(len(tracks))
rest=[P[f][(~used[f])&(P[f][:,2]>14)] for f in range(150)]; print('sueltos',np.mean([len(r) for r in rest])); print('segunda vuelta +',cone(vf,rest,6))
# discos grandes y alargados: detección gruesa
CO=[]
for f in F:
    g=np.maximum(f.astype(np.float32)-med,0); g=g.max(2)*.6+g.min(2)*.4; b=cv2.GaussianBlur(g,(0,0),4)-cv2.GaussianBlur(g,(0,0),11); m=(b==cv2.dilate(b,np.ones((7,7))))&(b>13); ys,xs=np.nonzero(m); L=[]
    for y,x in zip(ys,xs):
        if 3<x<716 and 3<y<1276: L.append((x+.5*(b[y,x+1]-b[y,x-1])/max(1e-3,2*b[y,x]-b[y,x+1]-b[y,x-1]),y+.5*(b[y+1,x]-b[y-1,x])/max(1e-3,2*b[y,x]-b[y+1,x]-b[y-1,x]),b[y,x]))
    CO.append(np.array(L))
n1=len(tracks); print('gruesos +',cone(vf,CO,6)); 
# de los gruesos, solo los que no son ya una cuenta seguida
K=[KD(np.array([t[k,1:3] for t in tracks[:n1] for k in np.nonzero(t[:,0]==f)[0]])) for f in range(150)]
keep=tracks[:n1]
for t in tracks[n1:]:
    d=np.array([K[int(r[0])].query(r[1:3])[0] for r in t]); 
    if (d<4).mean()<.45: t=t.copy(); t[:,3]=-t[:,3]; keep.append(t)
print('gruesos nuevos',len(keep)-n1); tracks=keep
# discos vistos de canto (banda malva): filtro alargado en su dirección
LB=[]; a=np.radians(-38); r=21; yy,xx=np.mgrid[-r:r+1,-r:r+1]; al=xx*np.cos(a)+yy*np.sin(a); ac=-xx*np.sin(a)+yy*np.cos(a); k=np.exp(-al**2/(2*8**2))*(np.exp(-ac**2/(2*1.5**2))/1.5-np.exp(-ac**2/(2*4.5**2))/4.5); k=(k/np.abs(k).sum()).astype(np.float32)
Y,X=np.mgrid[:1280,:720]; lane=np.abs((X-230)*(-.784)+(Y-560)*.62)<(26+ (X-230)*.11); lane&=(X>255)&(Y>560)
for f in F:
    g=np.maximum(f.astype(np.float32)-med,0); g=g[...,2]*.7+g[...,0]*.3; b=cv2.filter2D(g,-1,k); m=(b==cv2.dilate(b,np.ones((7,7))))&(b>5)&lane; ys,xs=np.nonzero(m); LB.append(np.array([(x+.5*(b[y,x+1]-b[y,x-1])/max(1e-3,2*b[y,x]-b[y,x+1]-b[y,x-1]),y+.5*(b[y+1,x]-b[y-1,x])/max(1e-3,2*b[y,x]-b[y+1,x]-b[y-1,x]),b[y,x]) for y,x in zip(ys,xs) if 3<x<716 and 3<y<1276]))
n2=len(tracks); print('banda: puntos/fotograma',np.mean([len(l) for l in LB]),'+',cone(vf,LB,6,4.0)); K=[KD(np.array([t[k,1:3] for t in tracks[:n2] for k in np.nonzero(t[:,0]==f)[0]])) for f in range(150)]; keep=tracks[:n2]
for t in tracks[n2:]:
    d=np.array([K[int(r[0])].query(r[1:3])[0] for r in t])
    if (d<3).mean()<.5: t=t.copy(); t[:,3]=-t[:,3]; keep.append(t)
print('banda nuevos',len(keep)-n2); tracks=keep
pickle.dump((tracks,A,P),open('trk.pkl','wb'))
im=np.zeros((1280,720,3),np.uint8)
for t in tracks:
    c=F[int(t[len(t)//2,0])][int(t[len(t)//2,2]),int(t[len(t)//2,1])]; cv2.polylines(im,[np.round(t[:,1:3]*8).astype(np.int32)],False,[int(x) for x in c],1,cv2.LINE_AA,3)
sp=np.zeros((1280,720,3),np.uint8)
for x,y,u,v in A[::3]: s=np.hypot(u,v); cv2.circle(sp,(int(x),int(y)),2,cv2.applyColorMap(np.uint8([[min(255,s*14)]]),cv2.COLORMAP_TURBO)[0,0].tolist(),-1)
cv2.imwrite('p3.jpg',np.hstack([im,sp,cv2.imread('mx.png')]),[1,92])
