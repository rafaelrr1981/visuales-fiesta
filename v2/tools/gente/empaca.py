# junta cuerpos y bailes en un archivo: cabecera JSON + matrices, comprimido
from gentes import *; from bailes import Base,m2q,q2m,nq,cont,fk; from lista import FIESTA; import fast_simplification as fs, gzip,json,pickle,struct; from scipy.spatial import cKDTree
from multiprocessing import Pool
def simple(L,meta):
    """reduce cada pieza por separado y recupera sus datos del punto original más cercano"""
    o=[]; n0=sum(len(x.V) for x in L)
    for x in L:
        k={0:.62,1:.36,2:.34,3:.42,4:.50,5:.35,6:.42}[x.mat]*meta
        N=x.N(); 
        partes=[(x.T,k*(1.25 if x.mat==0 and meta==1 else 1))]
        for T,r in partes:
            if len(T)<8: continue
            u,i=np.unique(T,return_inverse=True); V=x.V[u]; F=i.reshape(-1,3)
            if r<.98: P,F2=fs.simplify(V.astype(np.float32),F.astype(np.int32),target_reduction=float(1-r)); P=np.asarray(P,float); F2=np.asarray(F2)
            else: P,F2=V,F
            j=u[cKDTree(V).query(P)[1]]; o.append((P,N[j],x.W[j],F2,x.mat,*[x.E.get(q,np.zeros(len(x.V)))[j] for q in ('t','s','f')]))
    b=0; T=[]
    for q in o: T.append(q[3]+b); b+=len(q[0])
    return [np.concatenate([q[i] for q in o]) for i in (0,1,2)]+[np.vstack(T)]+[np.concatenate([np.full(len(q[0]),q[4]) for q in o])]+[np.concatenate([q[i] for q in o]) for i in (5,6,7)]
meta_y=[0]
def una(k):
    s,L=persona(k); meta_y[0]=s.H[4,1]+.55; out=[]
    for m in (1.,.26): out.append(simple(L,m))
    c=s.H[5]; y=s.oj[1]; H=np.vstack([s.H,[c+[0,y+.05,-.75],c+[0,y-1.35,-1.05]]]); K=m2q(np.swapaxes(CA,1,2)@s.A); return G_[k][0],s.kw['gen'],H,K,s.H[0,1]-s.suelo,out
B=Base(gen=.5); CA=B.A
BUF=[]; OFF=[0]
def mete(a):
    a=np.ascontiguousarray(a); b=a.tobytes(); b+=b'\0'*(-len(b)%4); BUF.append(b); o=OFF[0]; OFF[0]+=len(b); return o
def geo(q):
    P,N,W,T,m,t,s,f=q; n=len(P); I=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,I,1); w=w/w.sum(1,keepdims=True); w8=np.floor(w*255+.5).astype(int); w8[:,0]+=255-w8.sum(1); I=np.where(w8>0,I,0)
    # orden de los triángulos y los puntos por cercanía: comprime mejor y la gráfica repite menos trabajo
    N=N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9); assert n<65536
    return dict(n=n,i=int(T.size),p=mete(np.round(P*2500).clip(-32767,32767).astype('<i2').T),no=mete(np.round(N*127).astype('i1').T),m=mete(np.stack([m.astype('u1'),np.round(np.clip(t,0,1)*255).astype('u1'),np.round(np.clip(s,0,1)*255).astype('u1'),(np.round(f*8)%256).astype('u1')])),b=mete(I.astype('u1').T),w=mete(w8.clip(0,255).astype('u1').T),t=mete(T.astype('<u2')))
def baile(Q,X,n,b,golpes,ener,man,lazo):
    PA22=PA[:22]; L=np.zeros((len(Q),22,4)); q=lambda a,c:nq(np.stack([a[...,3]*c[...,0]+a[...,0]*c[...,3]+a[...,1]*c[...,2]-a[...,2]*c[...,1],a[...,3]*c[...,1]-a[...,0]*c[...,2]+a[...,1]*c[...,3]+a[...,2]*c[...,0],a[...,3]*c[...,2]+a[...,0]*c[...,1]-a[...,1]*c[...,0]+a[...,2]*c[...,3],a[...,3]*c[...,3]-a[...,0]*c[...,0]-a[...,1]*c[...,1]-a[...,2]*c[...,2]],-1)); cj=np.array([-1,-1,-1,1])
    for k in range(22): L[:,k]=Q[:,k] if k==0 else q(Q[:,PA22[k]]*cj,Q[:,k])
    L=cont(L); L*=np.where(L[:1,:,3:]<0,-1,1); a=np.round(L*32767).astype('<i2'); r=np.round(X/B.pata*8000).clip(-32767,32767).astype('<i2')   # x y z w enteros; la raíz, en piernas
    d=lambda x:np.diff(x,axis=0,prepend=x[:1]*0).astype('<i2')
    return dict(n=n,bpm=b,g=golpes,f=len(Q),e=round(ener,2),m=round(man,2),l=int(lazo),q=mete(d(a).reshape(len(a),-1).T),r=mete(d(r).T))
if __name__=='__main__':
    with Pool(2) as p: G=p.map(una,range(12))
    P_=[dict(n=n,g=g,H=np.round(H,3).ravel().tolist(),K=np.round(K,4).ravel().tolist(),pata=round(pa,3),lod=[geo(q) for q in out]) for n,g,H,K,pa,out in G]
    D=pickle.load(open('bucles.pkl','rb')); M={r['n']:r for r in json.load(open('mide.json'))}; BL=[]
    for n in FIESTA:
        if n[1:3]=='JS': continue
        Q,X,c,s=D[n][8]; BL.append(baile(Q,X,n[1:3]+n[14:16]+n[-4:],M[n]['bpm'],8,M[n]['ener'],M[n]['man'],1))
    for g in ('gHO_sFM_cAll_d19','gHO_sFM_cAll_d21','gLH_sFM_cAll_d18','gMH_sFM_cAll_d23','gWA_sFM_cAll_d25','gKR_sFM_cAll_d28','gJS_sFM_cAll_d03','gPO_sFM_cAll_d12'):
        n=next(k for k in D if k.startswith(g)); from bailes import limpia; Go,x=limpia(B,n); b=M[n]['bpm']; N=int(round(64*30*60/b)); t=np.minimum(np.arange(N)*(len(Go)-1.01)/N,len(Go)-1.01); q=cont(m2q(Go)); i=t.astype(int); u=(t%1)[:,None,None]; Q=nq(q[i]*(1-u)+q[i+1]*u); X=x[i]*(1-u[:,0])+x[i+1]*u[:,0]; X=X-np.r_[X[:,0].mean(),0,X[:,2].mean()]; BL.append(baile(Q,X,n[1:3]+n[14:16]+'FM',b,64,M[n]['ener'],M[n]['man'],0))
    J=dict(gente=P_,bailes=BL,pata=B.pata); j=json.dumps(J,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); d=b'GNT1'+struct.pack('<I',len(j))+j+b''.join(BUF); z=gzip.compress(d,9); open('gente.bin','wb').write(z); print([(p['n'],p['lod'][0]['n'],p['lod'][1]['n']) for p in P_]); print(len(BL),'bailes',len(d),len(z),'bailes',sum(b['f'] for b in BL)*188)
