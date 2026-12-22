from comp2 import *
import pickle,time
from multiprocessing import Pool
def punt(i,n,t,q,box):
    r=[int(round(v)) for v in q[:4]]; z=q[4]; x0,y0,x1,y1=box
    if r[2]-r[0]<6 or r[3]-r[1]<5 or r[1]>264 or r[0]>474 or r[3]>270 or r[2]>481 or r[1]<-2 or r[0]<-8: return -1
    o=np.zeros((270,480),np.uint8); pinta(o,r,1/(1+z),t,VPX[i],VPY[i],z<.015)
    a=S[i][y0:y1,x0:x1].astype(bool); b=o[y0:y1,x0:x1].astype(bool)
    # dentro del rect cuenta todo; fuera solo penaliza encogerse
    m=np.zeros((270,480),bool); m[max(r[1],0):r[3]+1,max(r[0],0):r[2]+1]=1; m=m[y0:y1,x0:x1]
    tp=(a&b).sum(); fp=(b&~a).sum(); fn=(a&~b&m).sum(); out=(a&~m).sum()
    return (2*tp)/(2*tp+fp+fn+.5*out+20)
def uno(a):
    n,t,k=a; comp.R1=np.zeros((270,480))
    best=None; val=[i for i in ch if vivo(n,i)]
    if t[0]:
        paso=1
        for ox in range(0,max(1,t[0]),1):
            for oy in range(0,max(1,t[1]),1):
                comp.AN[:]=[ox,oy]; r=corre(n,t,k,val[::9],((2,1),1)); s=np.mean([v[5] for v in r.values()])
                if best is None or s>best[0]+.003: best=(s,ox,oy)
        comp.AN[:]=best[1:]
    r=corre(n,t,k,val,((6,3,2,1),2)); an=list(comp.AN); comp.AN[:]=[0,0]
    return n,(an,r)
def corre(n,t,k,val,modo):
    res={}; prev=None
    for i in val:
        comp.IDX[0]=i; q=list(en(k,i)); q[:4]=[round(v) for v in q[:4]]
        cand=[q]
        if prev is not None: cand.append([*prev[1][:5]])
        bx=(max(0,int(min(c[0] for c in cand))-14),max(0,int(min(c[1] for c in cand))-10),min(480,int(max(c[2] for c in cand))+14),min(270,int(max(c[3] for c in cand))+10))
        best=max(((punt(i,n,t,c,bx),c) for c in cand),key=lambda v:v[0]); s0=best[0]
        for paso in modo[0]:
            for vuelta in range(modo[1]):
                mej=False
                for j in ([0,2],[0],[2],[1,3],[1],[3]):
                    for d in (-paso,paso):
                        c=list(best[1])
                        for e in j: c[e]+=d
                        if c[2]>479 and best[1][2]<=479: continue
                        s=punt(i,n,t,c,bx)
                        if s>best[0]+.004: best=(s,c); mej=True
                if not mej: break
            for d in (-.24,-.12,.12,.24) if paso==6 else (-.06,.06) if paso==3 else (-.03,.03) if paso==2 else (-.015,.015):
                c=list(best[1]); c[4]=max(0,c[4]+d); s=punt(i,n,t,c,bx)
                if s>best[0]+.004: best=(s,c)
        res[i]=(*best[1],round(best[0],3)); prev=best if best[0]>.6 else None
    return res
if __name__=='__main__':
    t0=time.time()
    with Pool(2) as p: R=dict(p.imap_unordered(uno,KK))
    pickle.dump(R,open('R.pkl','wb')); print(time.time()-t0)
    for n,_,_ in KK: an,v=R[n]; print(n,an,round(np.mean([a[5] for a in v.values()]),2),'flojos',[i for i in v if v[i][5]<.5])
