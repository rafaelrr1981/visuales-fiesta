# une: por pista, rect, hueco (s) suavizado y trama → render y comparación
import numpy as np,pickle,ctypes as c
from enlaza import L,S,ch,T
l=c.CDLL('./mod.so'); fl=c.c_float; V=pickle.load(open('VP.pkl','rb')); G=np.arange(.05,1.01,.01)[:96]; FR=(.235,.49,.755)
def ptr(a): return a.ctypes.data_as(c.c_void_p)
# VP limpio
vp={}
K=[(0,264,14),(11,263,14),(16,262,20),(18,260,30),(20,258,42),(22,255,58),(23,250,84),(25,245,112),(27,241,124),(30,240,131),(36,240,134),(125,240,134),(128,240,128),(130,240,104),(131,238,82),(132,236,72),(133,236,66),(135,236,62),(186,236,62),(195,238,58),(199,240,52),(201,246,44),(202,250,36),(203,254,30),(204,256,26),(205,258,22),(206,260,20),(208,262,16),(214,263,14),(240,264,14)]
kx=np.array(K); VPX=np.interp(np.arange(240),kx[:,0],kx[:,1]); VPY=np.interp(np.arange(240),kx[:,0],kx[:,2])
def curva(i,r):
    o=np.zeros(96,np.float32); l.curva(ptr(np.ascontiguousarray(S[i])),(c.c_int*4)(*r[:4]),fl(VPX[i]),fl(VPY[i]),fl((i%30)/120),fl(0),fl(0),ptr(o)); return o
def trama(crop):   # (px,py,ox,oy,relleno)
    h,w=crop.shape; tot=crop.sum()
    if h<4 or w<4: return None
    if tot<.004*h*w: return (0,0,0,0,0.)
    if tot>.9*h*w: return (1,1,0,0,1.)
    best=None
    for px in (1,2,3,4,6,8,12,16):
        for py in (1,2,3,4,6,8,12,16):
            for ox in range(px):
                for oy in range(py):
                    q=crop[oy::py,ox::px]; on=q.sum()/tot
                    if on<.93: continue
                    fi=q.mean(); sc=fi*on
                    if best is None or sc>best[0]+.02 or (abs(sc-best[0])<=.02 and px*py>best[1]*best[2]): best=(sc,px,py,ox,oy,fi)
    return best and (*best[1:5],round(float(best[5]),2))
if __name__=='__main__':
    P=[]
    for t in T:
        f=sorted(t); Z=[]
        for i in f: Z.append(curva(i,t[i]) if t[i][4]==0 else np.where(G>=.99,1.,0.))
        Z=np.array(Z); n=len(f); D=np.abs(G[:,None]-G[None]); pen=.35*D+.015*(D>0)
        A=Z[0].copy(); Q=[]
        for k in range(1,n):
            M=A[None]-pen; Q.append(M.argmax(1)); A=M.max(1)+Z[k]
        q=[A.argmax()]
        for b in Q[::-1]: q.append(b[q[-1]])
        s=G[np.array(q[::-1])]
        tx={}
        for i,sv in list(zip(f,s))[::max(1,n//12)]:
            r=t[i]; vx,vy=VPX[i],VPY[i]
            b=[int(np.floor(vx+(r[0]-vx)*sv+.5)),int(np.floor(vy+(r[1]-vy)*sv+.5)),int(np.floor(vx+(r[2]-vx)*sv+.5)),int(np.floor(vy+(r[3]-vy)*sv+.5))] if r[4]==0 else r[:4]
            x0,y0,x1,y1=max(b[0]+1,r[0]+1,0),max(b[1]+1,r[1]+1,0),min(b[2],r[2]),min(b[3],r[3])
            if x1-x0>8 and y1-y0>8:
                u=trama(S[i][y0:y1,x0:x1]); m=1 if sv>=.707 else 2 if sv>=.354 else 4
                if u: k=(u[0]*m,u[1]*m,1. if u[4]>.88 else u[4]); tx[k]=tx.get(k,0)+1
        P.append(dict(f=f,r=[t[i][:4] for i in f],s=[round(float(v),2) for v in s],tx=tx,flat=[t[i][4:6] for i in f if t[i][4]][:1]))
    pickle.dump((P,VPX,VPY),open('P.pkl','wb'))
    for k,p in enumerate(P): print(k,p['f'][0],p['f'][-1],p['r'][0],p['flat'],p['s'][::max(1,len(p['s'])//6)],sorted(p['tx'].items(),key=lambda a:-a[1])[:3])
