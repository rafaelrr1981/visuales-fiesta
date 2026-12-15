import pickle,numpy as np,cv2
from scipy.spatial import cKDTree as KD
from scipy.ndimage import gaussian_filter1d as G1
Fb,tr=pickle.load(open('fib.pkl','rb')); F=np.stack([cv2.imread(f'f/{i:03d}.png') for i in range(1,151)]); med=cv2.imread('med.png').astype(np.float32)
lb=-np.log(1-np.minimum(cv2.imread('base.png').astype(np.float32)/255,.97))
# medida de cada detección: tamaño a media altura, alargamiento, ángulo, color del halo, desfase rojo-azul
def meas(f,x,y,vis=None):
    big_=vis; r=42 if big_ else 22; x0,y0=int(round(x)),int(round(y)); a=max(0,x0-r),min(720,x0+r+1); b=max(0,y0-r),min(1280,y0+r+1); p=F[f][b[0]:b[1],a[0]:a[1]].astype(np.float32)-med[b[0]:b[1],a[0]:a[1]]; p=np.maximum(p,0); g=p.max(2)
    cx,cy=x0-a[0],y0-b[0]; e=5 if big_ else 1; sub=g[max(0,cy-e):cy+e+1,max(0,cx-e):cx+e+1]; pk=sub.max(); qy,qx=np.unravel_index(sub.argmax(),sub.shape); cy,cx=max(0,cy-e)+qy,max(0,cx-e)+qx; m=(g>pk*.5).astype(np.uint8); n,l=cv2.connectedComponents(m,connectivity=4); c=l[cy,cx]
    if c==0: return None
    m=l==c; ys,xs=np.nonzero(m); A=len(xs); w=g[m]; mx,my=(xs*w).sum()/w.sum(),(ys*w).sum()/w.sum(); dx,dy=xs-mx,ys-my; cxx=(dx*dx*w).sum()/w.sum()+.083; cyy=(dy*dy*w).sum()/w.sum()+.083; cxy=(dx*dy*w).sum()/w.sum()
    e,v=np.linalg.eigh([[cxx,cxy],[cxy,cyy]]); ang=np.arctan2(v[1,1],v[0,1]); big=cv2.dilate(m.astype(np.uint8),np.ones((5,5)))>0; rg=big&(g<pk*.6)&(g>pk*.08); fr=F[f][b[0]:b[1],a[0]:a[1]].astype(np.float32); col=np.maximum((-np.log(1-np.minimum(fr[rg]/255,.97))-lb[b[0]:b[1],a[0]:a[1]][rg]),0).sum(0)+1e-3
    R=p[...,2]*big; B=p[...,0]*big; yy,xx=np.mgrid[:g.shape[0],:g.shape[1]]; ca=((R*xx).sum()/max(1,R.sum())-(B*xx).sum()/max(1,B.sum()),(R*yy).sum()/max(1,R.sum())-(B*yy).sum()/max(1,B.sum()))
    return [A,2*np.sqrt(e[1]),2*np.sqrt(e[0]),ang,pk,*col,*ca]
import time; t0=time.time(); M=[]
for t in tr:
    st=max(1,len(t)//12); M.append(np.array([[i]+q for i in range(0,len(t),st) if (q:=meas(int(t[i,0]),t[i,1],t[i,2],t[i,3]<0))]))
print(time.time()-t0)
out=[]
for c,mem in Fb:
    if len(mem)<2: continue
    kc=KD(c); L=len(c); S=[]
    for m in mem:
        t=tr[m]; d,i=kc.query(t[:,1:3]); ok=(d<3.2); 
        if ok.sum()<5: continue
        S.append((m,t[ok,0],i[ok].astype(float)+0,))
    if not S: continue
    # log f(u) por mínimos cuadrados alternos
    U=[];V=[];J=[]
    for j,(m,f,i) in enumerate(S):
        p=tr[m][:,1:3]; 
        k=min(3,len(f)-1); s=(i[k:]-i[:-k])*3/(f[k:]-f[:-k]); u=(i[k:]+i[:-k])/2; g=s>.4; U.append(u[g]);V.append(np.log(s[g]));J.append(np.full(g.sum(),j))
    U=np.concatenate(U);V=np.concatenate(V);J=np.concatenate(J); 
    if len(U)<8: continue
    lf=np.zeros(L); lv=np.zeros(len(S)); ui=np.clip(U.astype(int),0,L-1)
    for it in range(40):
        for j in range(len(S)):
            q=V[J==j]-lf[ui[J==j]]; lv[j]=np.median(q) if len(q) else 0
        lv-=np.median(lv); r=V-lv[J]; n=np.zeros(L);s=np.zeros(L);np.add.at(n,ui,1);np.add.at(s,ui,r); n2=G1(n,9,mode='constant')+1e-4; lf=G1(s,9,mode='constant')/n2
        x=np.nonzero(G1(n,9,mode='constant')>.02)[0]
        if len(x): lf=np.interp(np.arange(L),x,lf[x])
    f=np.exp(lf); w=np.r_[0,np.cumsum(3/((f[1:]+f[:-1])/2))]; B=[]
    for j,(m,ff,i) in enumerate(S):
        wi=np.interp(i,np.arange(L),w); v=np.polyfit(ff,wi,1) if len(ff)>3 else (1,0); q=M[m]
        if not len(q) or v[0]<.15: continue
        uu=np.interp(q[:,0],np.arange(len(tr[m])),np.interp(np.arange(len(tr[m])),np.nonzero(np.isin(tr[m][:,0],ff))[0],i))
        B.append(dict(v=v[0],w0=v[1],t0=ff[0],t1=ff[-1],res=np.std(wi-np.polyval(v,ff)),q=np.c_[uu,q[:,1:]]))
    if B: out.append(dict(c=c,f=f,w=w,B=B))
pickle.dump(out,open('beads.pkl','wb')); print(len(out),sum(len(o['B']) for o in out))
v=np.array([b['v'] for o in out for b in o['B']]); ln=np.array([b['t1']-b['t0'] for o in out for b in o['B']]); print('v',np.percentile(v[ln>15],[1,5,25,50,75,95,99]).round(2)); print('residuo w',np.median([b['res'] for o in out for b in o['B']]))
Q=np.concatenate([np.c_[b['q'],np.full(len(b['q']),o['c'][0,0])] for o in out for b in o['B']]); XY=np.concatenate([o['c'][np.clip(b['q'][:,0].astype(int),0,len(o['c'])-1)] for o in out for b in o['B']]); fs=np.concatenate([o['f'][np.clip(b['q'][:,0].astype(int),0,len(o['c'])-1)] for o in out for b in o['B']])
ok=(Q[:,1]>6)&(Q[:,9]!=0)&(Q[:,5]>60)&(np.abs(Q[:,9])<6)&(np.abs(Q[:,10])<6)
for gy in range(0,1280,213): print([tuple(np.round(np.median(Q[s:=ok&(XY[:,0]>=gx)&(XY[:,0]<gx+180)&(XY[:,1]>=gy)&(XY[:,1]<gy+213)][:,9:11],0),1)) if (ok&(XY[:,0]>=gx)&(XY[:,0]<gx+180)&(XY[:,1]>=gy)&(XY[:,1]<gy+213)).sum()>9 else None for gx in range(0,720,180)])
for a in range(0,24,2):
    s=(fs>=a)&(fs<a+2)&(Q[:,5]>50); 
    if s.sum()>20: print('f',a,s.sum(),'area',np.percentile(Q[s,1],[10,50,90]),'may/men',np.percentile(Q[s,2],[10,50,90]).round(2),np.percentile(Q[s,3],[10,50,90]).round(2),'pico',np.percentile(Q[s,5],[10,50,90]).round())
