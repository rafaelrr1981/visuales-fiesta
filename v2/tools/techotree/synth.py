# donde el vídeo centellea más de lo que pude seguir (nudos del tronco, haz de arriba): cuentas nuevas sobre las propias curvas quietas
import pickle,numpy as np,cv2
from scipy.spatial import cKDTree as KD
fib,beads=pickle.load(open('exp.pkl','rb')); St,A,gm,ga=pickle.load(open('st.pkl','rb')); base=cv2.imread('base.png').astype(np.float32); T=[20,50,80,110,140]
e=lambda f:cv2.GaussianBlur(np.maximum(f.astype(np.float32)-base-6,0).sum(2),(0,0),11)
Eo=np.mean([e(cv2.imread(f'f/{t+1:03d}.png')) for t in T],0); Er=np.mean([e(cv2.resize(cv2.imread(f'r{t}.png'),(720,1280))) for t in T],0); D=np.clip(Eo-Er,0,None); print('energía vídeo/app',Eo.mean(),Er.mean(),'déficit',D.mean()); cv2.imwrite('def.jpg',np.hstack([np.clip(x*2,0,255) for x in (Eo,Er,D)]))
F=np.stack([cv2.imread(f'f/{t+1:03d}.png') for t in range(0,150,3)]); hi=np.percentile(F,94,axis=0).astype(np.float32); lh=-np.log(1-np.minimum(hi/255,.97))+np.log(1-np.minimum(base/255,.97)); lh=cv2.GaussianBlur(np.maximum(lh,0),(0,0),1.5)
X=np.concatenate([f['P'] for f in fib]); lf=np.concatenate([np.log(f['f']) for f in fib]); mj=np.concatenate([f['maj'] for f in fib]); K=KD(X); rng=np.random.default_rng(4); C=[];cost=[]
for p,s in St:
    if s>2 or len(p)<16: continue
    L=np.hypot(*np.diff(p,axis=0).T).sum()
    if L<24: continue
    xi=np.clip(p.astype(int),0,[719,1279]); d=D[xi[:,1],xi[:,0]].mean()
    if d<5: continue
    if (p[-1]-p[0])@np.array([1,.75])<0: p=p[::-1]
    C.append((p,L,d))
print('curvas candidatas',len(C)); n0=len(fib); nb=0; tot=0
# energía que aporta una cuenta media (área*brillo*color): se reparte el déficit entre las curvas de cada zona
occ=np.zeros((1280,720),np.float32)
for p,L,d in C:
    xi=np.clip(p.astype(int),0,[719,1279]); np.add.at(occ,(xi[:,1],xi[:,0]),L/len(p))
occ=cv2.GaussianBlur(occ,(0,0),11)
for p,L,d in C:
    st=np.linspace(0,L,max(3,int(L/8)+1)); cs=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; P=np.c_[np.interp(st,cs,p[:,0]),np.interp(st,cs,p[:,1])]; dd,ii=K.query(P,k=30); f=np.exp(np.median(lf[ii],1)); f=np.maximum(f,1.0); w=np.r_[0,np.cumsum(np.diff(st)/((f[1:]+f[:-1])/2))]; W=w[-1]
    xi=np.clip(P.astype(int),0,[719,1279]); sz=float(np.clip(np.median(mj[ii])*.75,.9,2.6)); lin=float((D[xi[:,1],xi[:,0]]/np.maximum(occ[xi[:,1],xi[:,0]],.02)).mean()); q=3.14*sz*sz*.75*330; n_vis=L*lin/q; n_vis=min(n_vis,L/7); n=rng.poisson(n_vis*(W+4)/W) ; 
    if n<1: continue
    fi=len(fib); fib.append(dict(P=P,w=w,maj=np.full(len(P),sz),mi=np.full(len(P),sz*.72),an=np.full(len(P),0.),hc=None,f=f))
    for _ in range(n):
        v=float(np.clip(np.exp(rng.normal(-.02,.33)),.45,2)); u=rng.uniform(-4*v,W); k=rng.integers(len(P)); c=np.maximum(lh[xi[k,1],xi[k,0]],1e-3); c=c/c.max(); beads.append((fi,u,v,float(np.clip(np.exp(rng.normal(0,.25)),.6,1.8)),float(rng.uniform(95,190)),0.,151.,float(np.clip(np.exp(rng.normal(0,.2)),.6,1.6)),0.,*c)); nb+=1
print('fibras +',len(fib)-n0,'cuentas +',nb); pickle.dump((fib,beads),open('exp2.pkl','wb'))
