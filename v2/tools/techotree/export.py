import pickle,numpy as np,cv2,json,struct
from scipy.spatial import cKDTree as KD
from scipy.ndimage import gaussian_filter1d as G1, median_filter
out=pickle.load(open('beads.pkl','rb')); St,A,gm,ga=pickle.load(open('st.pkl','rb')); F=np.stack([cv2.imread(f'f/{i:03d}.png') for i in range(1,151)]); lm=-np.log(1-np.minimum(cv2.imread('med.png').astype(np.float32)/255,.97))
W,H=720,1280
# 1) unir trozos de una misma fibra (final -> principio)
for o in out: o['L']=len(o['c'])
def ends(o): c=o['c']; k=min(6,len(c)-1); a=c[k]-c[0]; b=c[-1]-c[-1-k]; return c[0],a/np.hypot(*a),c[-1],b/np.hypot(*b)
changed=True; joins=0
while changed:
    changed=False; E=[ends(o) for o in out]; K=KD([e[0] for e in E]); cand=[]
    for i,e in enumerate(E):
        for j in K.query_ball_point(e[2],26):
            if i==j: continue
            g=E[j][0]-e[2]; d=np.hypot(*g); 
            if d>1.5 and (g@e[3])/d<.93 and d>4: continue
            if e[3]@E[j][1]<.955: continue
            lat=abs(g[0]*e[3][1]-g[1]*e[3][0]); fr=np.log(out[i]['f'][-1]/out[j]['f'][0]); cand.append((d*.15+lat*1.2+abs(fr)*3,i,j))
    used=set(); new=[]
    for s,i,j in sorted(cand):
        if s>4.5 or i in used or j in used: continue
        a,b=out[i],out[j]; n=max(0,int(round(np.hypot(*(b['c'][0]-a['c'][-1]))/3))-1); mid=np.linspace(a['c'][-1],b['c'][0],n+2)[1:-1]; c=np.r_[a['c'],mid,b['c']]; f=np.exp(G1(np.log(np.r_[a['f'],np.linspace(a['f'][-1],b['f'][0],n+2)[1:-1],b['f']]),4,mode='nearest')); w=np.r_[0,np.cumsum(3/((f[1:]+f[:-1])/2))]
        ob=len(a['c'])+n; B=[]
        for src,off in ((a,0),(b,ob)):
            for q in src['B']:
                # reexpresar w0,v en la nueva escala
                tt=np.array([q['t0'],q['t1']],float); u=np.interp(q['w0']+q['v']*tt,src['w'],np.arange(len(src['w'])))+off; ww=np.interp(u,np.arange(len(w)),w); v=(ww[1]-ww[0])/max(1,tt[1]-tt[0]); qq=q['q'].copy(); qq[:,0]+=off
                if v>.1: B.append(dict(v=v,w0=ww[0]-v*tt[0],t0=q['t0'],t1=q['t1'],res=q['res'],q=qq))
        new.append(dict(c=c,f=f,w=w,B=B)); used|={i,j}; changed=True; joins+=1
    out=[o for k,o in enumerate(out) if k not in used]+new
print('fibras tras unir',len(out),'uniones',joins)
# 2) juntar fragmentos de la misma cuenta
tot=0; raw=0
for o in out:
    B=sorted(o['B'],key=lambda b:-(b['t1']-b['t0'])); keep=[]; raw+=len(B)
    for b in B:
        dup=False
        for k in keep:
            tm=(b['t0']+b['t1'])/2; g=abs(k['w0']+k['v']*tm-b['w0']-b['v']*tm); gap=max(0,max(b['t0'],k['t0'])-min(b['t1'],k['t1']))
            if g<.9+.05*gap and abs(np.log(k['v']/b['v']))<.16: dup=True; k['q']=np.r_[k['q'],b['q']]; k['n']+=1; k['seg'].append((b['t0'],b['t1'],b['w0'],b['v'])); break
        if not dup: b['n']=1; b['seg']=[(b['t0'],b['t1'],b['w0'],b['v'])]; keep.append(b)
    for k in keep:
        X=np.concatenate([np.linspace(a,b,max(2,int(b-a)+1)) for a,b,_,_ in k['seg']]); Y=np.concatenate([w+v*np.linspace(a,b,max(2,int(b-a)+1)) for a,b,w,v in k['seg']]); k['v'],k['w0']=np.polyfit(X,Y,1); k['t0']=min(s[0] for s in k['seg']); k['t1']=max(s[1] for s in k['seg'])
    o['B']=[k for k in keep if k['v']>.12]; tot+=len(keep)
print('cuentas',raw,'->',tot)
# 3) curvas de tamaño, ángulo y color de cada fibra; tamaño y brillo de cada cuenta
def bc(b):
    c=b['q'][:,6:9]; w=c.sum(1); c=c/c.max(1,keepdims=True); return np.median(c[w>=np.median(w)],0)   # BGR
yy,xx=np.mgrid[-12:13,-12:13]; rr=np.hypot(xx,yy)
fib=[];beads=[];allq=[]
for fi,o in enumerate(out): allq.append(np.concatenate([b['q'] for b in o['B']]))
ALL=np.concatenate([np.c_[o['c'][np.clip(q[:,0].astype(int),0,len(o['c'])-1)],np.log(q[:,2]),np.log(q[:,3]),q[:,4],q[:,1]] for o,q in zip(out,allq)]); KA=KD(ALL[:,:2])
hist=[]
for fi,(o,q) in enumerate(zip(out,allq)):
    c=o['c']; n=len(c); sel=np.unique(np.r_[np.arange(0,n,4),n-1]); P=c[sel]; maj=np.zeros(len(sel));mi=maj.copy();an=maj.copy()
    for k,s in enumerate(sel):
        m=np.abs(q[:,0]-s)<22; Q=q[m]
        if len(Q)<6: j=KA.query(P[k],k=25)[1]; a1,b1,th=ALL[j,2],ALL[j,3],ALL[j,4]; sz=ALL[j,5]
        else: a1,b1,th,sz=np.log(Q[:,2]),np.log(Q[:,3]),Q[:,4],Q[:,1]
        maj[k]=np.median(a1); mi[k]=np.median(b1); ww=np.exp(a1-b1)-1; an[k]=.5*np.arctan2((ww*np.sin(2*th)).sum(),(ww*np.cos(2*th)).sum())
    S=3; maj=np.exp(G1(maj,S,mode='nearest')); mi=np.exp(G1(mi,S,mode='nearest')); z=G1(np.exp(2j*an).real,S,mode='nearest')+1j*G1(np.exp(2j*an).imag,S,mode='nearest'); an=np.angle(z)/2
    hc=[]
    for b in o['B']:
        v=b['q']; s=np.interp(v[:,0],sel,np.sqrt(maj*mi)); b['s']=float(np.exp(np.percentile(np.log(np.sqrt(v[:,2]*v[:,3])/s),35))); b['a']=float(np.percentile(v[:,5],65)); b['sa']=float(np.exp(np.percentile(np.log(v[:,2]/np.interp(v[:,0],sel,maj)),35))); b['sb']=float(np.exp(np.percentile(np.log(v[:,3]/np.interp(v[:,0],sel,mi)),35))); da=v[:,4]-np.interp(v[:,0],sel,np.unwrap(an*2)/2); wz=v[:,2]/v[:,3]-1+1e-3; b['da']=float(np.angle((wz*np.exp(2j*da)).sum())/2)
        for t in np.linspace(b['t0'],b['t1'],4)[1:3]:
            t=int(round(t)); u=np.interp(b['w0']+b['v']*t,o['w'],np.arange(n)); x,y=c[int(u)]
            if not(14<x<705 and 14<y<1265): continue
            p=cv2.getRectSubPix(F[t],(25,25),(float(x),float(y))).astype(np.float32)/255; l=-np.log(1-np.minimum(p,.97))-cv2.getRectSubPix(lm,(25,25),(float(x),float(y))); r0=np.interp(u,sel,maj)*b['s']; m=(rr>r0+.8)&(rr<r0+3.5); h=np.maximum(np.median(l[m],0),0); 
            if h.max()>.02: hc.append(h)
    hc=np.median(np.array([h/h.max() for h in hc]),0) if len(hc)>2 else None; fib.append(dict(P=P,w=o['w'][sel],maj=maj,mi=mi,an=an,hc=hc,f=o['f'][sel])); 
    for b in o['B']: beads.append((fi,b['w0'],b['v'],np.clip(b['sa'],.3,3.9),b['a'],b['t0'],b['t1'],np.clip(b['sb'],.3,3.9),b['da']%np.pi,*bc(b)))
cen=np.array([f['P'].mean(0) for f in fib if f['hc'] is not None]); hcs=np.array([f['hc'] for f in fib if f['hc'] is not None]); Kc=KD(cen)
for f in fib:
    if f['hc'] is None: f['hc']=np.median(hcs[Kc.query(f['P'].mean(0),k=5)[1]],0)
    f['hc']=f['hc']/f['hc'].max()
pickle.dump((fib,beads),open('exp.pkl','wb'))
B=np.array(beads); vis=[0]
t=60; W_=np.array([f['w'][-1] for f in fib]); w=B[:,1]+B[:,2]*t; print('visibles en t=60:',((w>0)&(w<W_[B[:,0].astype(int)])).sum()); print('s',np.percentile(B[:,3],[5,25,50,75,95]).round(2),'pico',np.percentile(B[:,4],[5,50,95]),'v',np.percentile(B[:,2],[5,50,95]).round(2))
