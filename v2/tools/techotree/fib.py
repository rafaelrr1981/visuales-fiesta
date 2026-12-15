# tracks -> fibras: curvas suaves; cada cuenta con su velocidad propia y un factor de perspectiva f(u) común a la fibra
import pickle,numpy as np,cv2,time
from scipy.spatial import cKDTree as KD
from scipy.ndimage import gaussian_filter1d as G1
tr,A,P=pickle.load(open('trk.pkl','rb')); tr=[t for t in tr if len(t)>=7 and np.hypot(*(t[-1,1:3]-t[0,1:3]))>9]; print(len(tr))
def resamp(p,h=3.0):
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; k=np.r_[True,np.diff(d)>1e-6]; p=p[k]; d=d[k]; n=max(3,int(d[-1]/h)+1); s=np.linspace(0,d[-1],n); return np.c_[np.interp(s,d,p[:,0]),np.interp(s,d,p[:,1])]
def smooth(p,sg):
    if len(p)<5: return p
    # suavizado con extremos por reflexión impar (no encoge)
    n=min(len(p)-1,int(sg*4)+1); a=2*p[0]-p[n:0:-1]; b=2*p[-1]-p[-2:-n-2:-1]; q=np.r_[a,p,b]; return G1(q,sg,axis=0)[n:n+len(p)]
def tang(p): t=np.gradient(p,axis=0); return t/np.maximum(1e-6,np.hypot(*t.T))[:,None]
C=[smooth(resamp(t[:,1:3]),2) for t in tr]; T=[tang(c) for c in C]
ptsA=np.concatenate(C); tA=np.concatenate(T); idA=np.repeat(np.arange(len(C)),[len(c) for c in C]); K=KD(ptsA); done=np.zeros(len(C),bool)
order=np.argsort([-np.hypot(*np.diff(c,axis=0).T).sum() for c in C]); Fb=[]; t0=time.time(); len_=np.array([len(c) for c in C])
def grow(c):
    mem=set()
    for it in range(14):
        tc=tang(c); kc=KD(c); near=K.query_ball_point(c,2.3); J=np.unique(np.concatenate([np.array(n,int) for n in near])) if len(near) else []
        d,i=kc.query(ptsA[J]); cosv=(tc[i]*tA[J]).sum(1); ok=(d<2.0)&(cosv>.985); cnt=np.bincount(idA[J][ok],minlength=len(C)); cand=np.nonzero((cnt>=5)&~done)[0]; mem=[]; pool=[]
        L0=len(c)
        for m in cand:
            dd,ii=kc.query(C[m]); inside=(ii>0)&(ii<len(c)-1); n_in=inside.sum()
            if n_in<4: continue
            good=(dd[inside]<2.0)&((tc[ii[inside]]*T[m][inside]).sum(1)>.98)
            if good.mean()<.85: continue
            mem.append(m); pool.append((C[m],T[m]))
        if not mem: return c,[]
        # promedio transversal
        X=np.concatenate([p for p,_ in pool]); dd,ii=kc.query(X); w=dd<2.2; off=np.zeros_like(c); n=np.zeros(len(c)); no=np.c_[-tc[:,1],tc[:,0]]; e=((X-c[ii])*no[ii]).sum(1)
        np.add.at(n,ii[w],1); s=np.zeros(len(c)); np.add.at(s,ii[w],e[w]); s=G1(s,1.5); n=G1(n,1.5); c2=c+no*(s/np.maximum(n,.5)*(n>.3))[:,None]
        # alargar por los extremos con la cuenta que más avance
        for end in (0,1):
            E=c2[-1] if end else c2[0]; te=tc[-1] if end else tc[0]; best=None
            for m in mem:
                q=C[m]; a=((q-E)@te)*(1 if end else -1); j=np.nonzero((a>1.5)&(np.hypot(*(q-E).T)<400))[0]
                if len(j)<3: continue
                j=j[j>=len(q)//2] if False else j
                seg=q[j] 
                if np.hypot(*( (seg[0] if end else seg[-1])-E))>7: continue
                if best is None or len(seg)>len(best): best=seg
            if best is not None: c2=np.r_[c2,best] if end else np.r_[best,c2]
        c2=smooth(resamp(c2),2)
        if abs(len(c2)-L0)<2 and it>3: c=c2; break
        c=c2
        if len(c)>700: break
    return c,mem
for o in order:
    if done[o]: continue
    c,mem=grow(C[o].copy()); done[o]=True
    mem=list(set(mem)|{o})
    for m in mem: done[m]=True
    Fb.append((c,mem))
print(len(Fb),'fibras',round(time.time()-t0),'s'); L=np.array([len(c)*3 for c,_ in Fb]); N=np.array([len(m) for _,m in Fb]); print('con >=2 cuentas',(N>=2).sum(),'cuentas cubiertas',N[N>=2].sum(),'/',len(C)); print(np.percentile(L[N>=2],[10,50,90]),np.percentile(N[N>=2],[10,50,90]))
pickle.dump((Fb,tr),open('fib.pkl','wb'))
im=np.zeros((1280,720,3),np.uint8); rng=np.random.default_rng(2)
for c,m in Fb:
    if len(m)>=2: cv2.polylines(im,[np.round(c*8).astype(np.int32)],False,cv2.cvtColor(np.uint8([[[rng.integers(180),200,255]]]),cv2.COLOR_HSV2BGR)[0,0].tolist(),1,cv2.LINE_AA,3)
cv2.imwrite('p4.jpg',np.hstack([im,cv2.imread('mx.png')]),[1,93])
