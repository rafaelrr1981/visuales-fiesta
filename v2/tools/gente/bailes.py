# bailes: AIST++ (Google, CC BY 4.0) → bucles de 4, 8 o 16 golpes, sin temblor y con los pies clavados
import sys; sys.path.insert(0,'/tmp/aist/g'); from mh import *; from esq import *; import lee,re,json
from mide_ import bpm
FPS=30
def m2q(M):
    M=np.asarray(M); t=np.stack([1+M[...,0,0]-M[...,1,1]-M[...,2,2],1-M[...,0,0]+M[...,1,1]-M[...,2,2],1-M[...,0,0]-M[...,1,1]+M[...,2,2],1+M[...,0,0]+M[...,1,1]+M[...,2,2]],-1); k=t.argmax(-1); q=np.zeros(M.shape[:-2]+(4,)); a,b,c,d=(M[...,2,1]-M[...,1,2]),(M[...,0,2]-M[...,2,0]),(M[...,1,0]-M[...,0,1]),None
    s=lambda i,j:M[...,i,j]+M[...,j,i]
    O=[np.stack([t[...,0],s(0,1),s(0,2),a],-1),np.stack([s(0,1),t[...,1],s(1,2),b],-1),np.stack([s(0,2),s(1,2),t[...,2],c],-1),np.stack([a,b,c,t[...,3]],-1)]
    for i in range(4): m=k==i; q[m]=O[i][m]
    return q/np.linalg.norm(q,axis=-1,keepdims=True)   # x y z w
def q2m(q):
    x,y,z,w=np.moveaxis(q,-1,0); return np.stack([np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],-1),np.stack([2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],-1),np.stack([2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],-1)],-2)
def cont(q):
    q=q.copy(); s=np.sign((q[1:]*q[:-1]).sum(-1)); s[s==0]=1; q[1:]*=np.cumprod(s,0)[...,None]; return q
def gau(x,s):
    r=int(3*s+.5); k=np.exp(-.5*(np.arange(-r,r+1)/s)**2); k/=k.sum(); y=np.pad(x,((r,r),)+((0,0),)*(x.ndim-1),mode='edge'); o=np.zeros_like(x)
    for i,w in enumerate(k): o+=w*y[i:i+len(x)]
    return o
nq=lambda q:q/np.linalg.norm(q,axis=-1,keepdims=True)
def ang(M): return np.arccos(np.clip((np.trace(M,axis1=-2,axis2=-1)-1)/2,-1,1))
class Base:
    def __init__(s,**k):
        V0,F,Gr,gn=obj(); s.V=forma(V0,**k); s.H,s.C=cabezas(s.V); s.A=ajuste(s.H,s.C); s.W=pesos(len(s.V)); s.T=tri([f for f,g in zip(F,Gr) if g==gn['body']]); s.suelo=s.V[:13380,1].min(); s.pata=s.H[0,1]-s.suelo
        # suela: puntos del talón, del metatarso y de la punta, para saber qué toca el suelo
        s.sue=[]
        for a,b in ((16,17),(20,21)):
            i=np.where((s.V[:13380,1]<s.suelo+.25)&(np.sign(s.V[:13380,0])==np.sign(s.H[a,0])))[0]; z=s.V[i,2]; s.sue.append((np.r_[i[z.argsort()[:12]]].tolist(),i[np.abs(z-s.H[b,2]).argsort()[:16]].tolist(),i[(-z).argsort()[:12]].tolist()))
def ik(H,G,P,h,k,a,obj_):
    """pierna: lleva el tobillo a obj_ (n,3) moviendo cadera y rodilla lo mínimo"""
    l1=np.linalg.norm(H[k]-H[h]); l2=np.linalg.norm(H[a]-H[k]); p0=P[:,h]; d=obj_-p0; D=np.linalg.norm(d,axis=1); D2=np.clip(D,.2,(l1+l2)*.9985); u=d/D[:,None]; ro=P[:,k]-p0; ro=ro-u*(ro*u).sum(1,keepdims=True); eje=G[:,h]@np.array([0,0,1.]); eje=eje-u*(eje*u).sum(1,keepdims=True); n=np.linalg.norm(ro,axis=1,keepdims=True); w=np.clip((n-.15)/.35,0,1); po=nq(ro)*w+nq(eje)*(1-w); po=nq(po-u*(po*u).sum(1,keepdims=True))
    c=np.clip((l1*l1+D2*D2-l2*l2)/(2*l1*D2),-1,1); K=p0+u*(l1*c)[:,None]+po*(l1*np.sqrt(1-c*c))[:,None]; Q=p0+u*D2[:,None]
    def gira(A,B): a=nq(A);b=nq(B);x=np.cross(a,b);s=np.linalg.norm(x,axis=1,keepdims=True); return rod(x/np.maximum(s,1e-9)*np.arctan2(s,(a*b).sum(1,keepdims=True)))
    R1=gira(P[:,k]-p0,K-p0); G[:,h]=R1@G[:,h]; R2=gira((G[:,k]@(H[a]-H[k])),Q-K); G[:,k]=R2@G[:,k]; return G
def limpia(B,n,sig=1.4):
    """devuelve giros globales y raíz, a 60 por segundo, con el suelo en y=0"""
    d=lee.lee('motions/'+n+'.pkl'); po=d['smpl_poses'].reshape(-1,24,3).astype(float); tr=(d['smpl_trans']/d['smpl_scaling']).astype(float)*10; G=global_(po,B.A); q=nq(gau(cont(m2q(G)),sig)); G=q2m(q); P=fk(G,np.zeros_like(tr),B.H); off=tr*1.0; off=gau(off,2.)
    # los datos traen otra pierna: se escala el recorrido a la de este cuerpo
    raiz=off.copy(); sole=lambda G,P,f:[ (G[:,[16,20][f]][:,None]@(B.V[i]-B.H[[16,20][f]])[None,...,None])[...,0].mean(1)+P[:,[16,20][f]] if j<2 else (G[:,[17,21][f]][:,None]@(B.V[i]-B.H[[17,21][f]])[None,...,None])[...,0].mean(1)+P[:,[17,21][f]] for j,i in enumerate(B.sue[f])]
    P=fk(G,raiz,B.H); S=np.stack([np.stack(sole(G,P,f),1) for f in (0,1)],1)   # n,2 pies,3 puntos,3
    lo=S[...,1].min((1,2)); base=gau(lo,1.); piso=np.percentile(lo,15); aire=np.clip((lo-piso-.35)/.5,0,1); aire=gau(aire,3.); raiz[:,1]-=gau(np.where(aire>.5,piso,lo),4.)*(1-aire)+piso*aire
    P=fk(G,raiz,B.H); S=np.stack([np.stack(sole(G,P,f),1) for f in (0,1)],1); n_=len(G)
    for f in (0,1):
        h,k,a=[(14,15,16),(18,19,20)][f]; X=S[:,f]; v=np.zeros((n_,3)); v[1:-1]=np.linalg.norm(X[2:]-X[:-2],axis=-1)*30; v[0]=v[1]; v[-1]=v[-2]; v=gau(v,1.5)
        # apoyo: el punto de la suela más quieto y bajo manda
        ok=(X[...,1]<.55)&(v<4.2); peso=np.where(ok,1/(.4+v),0); toca=ok.any(1); j=peso.argmax(1); w=np.zeros(n_); obj_=np.zeros((n_,3)); i=0
        while i<n_:
            if not toca[i]: i+=1; continue
            e=i
            while e+1<n_ and toca[e+1]: e+=1
            if e-i>=4:
                # dentro del apoyo el pie puede girar sobre el metatarso: se clava ese punto, con deriva lenta permitida
                c=np.bincount(j[i:e+1],minlength=3).argmax(); q=X[i:e+1,c].copy(); m=gau(q,9.) if e-i>24 else np.repeat(q.mean(0)[None],e-i+1,0); m[:,1]=np.minimum(q[:,1],.06*np.ones(len(q))); obj_[i:e+1]=m-q; w[i:e+1]=1
            i=e+1
        # fuera del apoyo la corrección se va apagando
        cor=obj_*w[:,None]; s1=gau(w,3.); cor=gau(cor,3.)/np.maximum(s1,.35)[:,None]*np.clip(s1*1.6,0,1)[:,None]
        T=P[:,a]+cor; G=ik(B.H,G,P,h,k,a,T); P=fk(G,raiz,B.H); X=np.stack(sole(G,P,f),1); hunde=np.maximum(0,-X[...,1].min(1)); 
        if hunde.max()>.02: T=P[:,a]+np.stack([0*hunde,gau(hunde,1.),0*hunde],1); G=ik(B.H,G,P,h,k,a,T); P=fk(G,raiz,B.H)
    q=nq(gau(cont(m2q(G)),.7)); return q2m(q),raiz
def bucle(G,raiz,b,L=8,ini=None):
    """mejor trozo de L golpes; el principio se funde con lo que viene después del final. → q globales a 30 fps, raíz"""
    fb=3600/b; n=len(G); q=cont(m2q(G)); w=1.0*fb; mejor=None; R0=raiz.copy(); rel=lambda i:q2m(nq((q[int(i)]*(1-i%1)+q[min(n-1,int(i)+1)]*(i%1))))
    for s in (range(0,17-L) if ini is None else [ini]):
        i=s*fb; j=(s+L)*fb
        if j+w>n-1: 
            if L<16: continue
        c=0
        for t in np.linspace(0,w,5): 
            if j+t<n-1: M=np.swapaxes(rel(i+t),-1,-2)@rel(j+t); c+=ang(M)[[0,1,2,3,5,7,8,11,12,14,15,18,19]].mean()+.10*np.linalg.norm((raiz[int(i+t)]-raiz[int(j+t)])[[0,2]])
        c+= .0 if s%4==0 else .12
        if mejor is None or c<mejor[0]: mejor=(c,s)
    c,s=mejor; N=int(round(L*fb/2)); t=np.arange(N)*(L*fb/N)+s*fb; mu=lambda A,t:A[np.minimum(n-1,t.astype(int))]*(1-(t%1)).reshape(-1,*[1]*(A.ndim-1))+A[np.minimum(n-1,t.astype(int)+1)]*(t%1).reshape(-1,*[1]*(A.ndim-1))
    Q=nq(mu(q,t)); X=mu(raiz,t); t2=np.minimum(t+L*fb,n-1.001); Q2=nq(mu(q,t2)); X2=mu(raiz,t2); der=(X2[0]-X[0])*np.array([1,0,1.]); a=np.clip((t-t[0])/w,0,1); a=a*a*(3-2*a)
    if (t[-1]+L*fb*.0+w)>n and L>=16: a=np.ones(N)
    X2=X2-0*der; Q2=Q2*np.sign((Q*Q2).sum(-1,keepdims=True)); Qf=nq(Q2*(1-a)[:,None,None]+Q*a[:,None,None]); k=np.arange(N)/N
    # la deriva del sitio se reparte por todo el bucle, y el centro del baile va al origen
    X=X-der*k[:,None]; X2=X2-der; Xf=X2*(1-a)[:,None]+X*a[:,None]; Xf[:,[0,2]]-=Xf[:,[0,2]].mean(0); return Qf,Xf,c,s
