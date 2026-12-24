# Pálpito, tercera cocina (prototipo): escena + miradas de cerca, todo llevado por el movimiento, y la ola integrada (sin dientes en los bordes)
import cv2,numpy as np,sys,os,time
from nat3 import lut
W,H=1280,720; w0,h0=448,256; Y,X=np.mgrid[0:h0,0:w0].astype(np.float32); f32=np.float32
gs=lambda a,s: cv2.GaussianBlur(a,(0,0),s,borderType=cv2.BORDER_REFLECT)
def lejos(a,s,k=4): h,w=a.shape[:2]; q=cv2.resize(a,(w//k,h//k),interpolation=cv2.INTER_AREA); return cv2.resize(gs(q,s/k),(w,h),interpolation=cv2.INTER_CUBIC)
def guiado(p,r,e): b=lambda a:cv2.blur(a,(2*r+1,2*r+1),borderType=cv2.BORDER_REFLECT); m=b(p); v=b(p*p)-m*m; a=v/(v+e); return b(a)*p+b(m-a*m)
def sigue(I,p,s,e): # difumina p sin cruzar los bordes de I
    k=4; h,w=I.shape; q=lambda a:cv2.resize(a,(w//k,h//k),interpolation=cv2.INTER_AREA); i,o=q(I),q(p); b=lambda a:gs(a,s/k); mi,mo=b(i),b(o); a=(b(i*o)-mi*mo)/(b(i*i)-mi*mi+e); c=mo-a*mi; g=lambda a:cv2.resize(b(a),(w,h),interpolation=cv2.INTER_CUBIC); return g(a)*I+g(c)
def ventana(w,h,m,x,y): # se apaga hacia los lados, menos en los que dan al borde de la imagen
    def f(n,p,N): u=np.ones(n,f32); r=np.clip((np.arange(n)+.5)/(n*m),0,1); a=u if p<=0 else r; b=u if p+n>=N else r[::-1]; q=np.minimum(a,b); return q*q*(3-2*q)
    return np.outer(f(h,y,H),f(w,x,W)).astype(f32)
def recta(d,b,w):
    x,y,q=[a[::6,::6].ravel().astype(np.float64) for a in (d,b,w)]; k=q.copy()
    for _ in range(10): s=k.sum(); mx,my=(k*x).sum()/s,(k*y).sum()/s; a=(k*(x-mx)*(y-my)).sum()/((k*(x-mx)**2).sum()+1e-9); c=my-a*mx; e=np.abs(a*x+c-y); m=np.average(e,weights=q)*1.5+1e-6; k=q/(1+(e/m)**4)
    return a,c
mu=lambda F,x,y: cv2.remap(F,x,y,1,borderMode=cv2.BORDER_REPLICATE)
class Cine:
    def __init__(s,fs,rife,vda,claves):
        s.F=np.load(rife)['f'].astype(f32); s.n=len(s.F)+1; s.I=[cv2.resize(cv2.imread(f),(w0,h0),interpolation=cv2.INTER_AREA).astype(f32) for f in fs]; D=np.load(vda).astype(f32); lo,hi=np.percentile(D,[.5,99.6]); s.D=(D-lo)/(hi-lo); s.T={}
        for q in claves:
            if os.path.exists(q):
                z=np.load(q); K,A,B,ra,rb=[z[n] for n in ('K','A','B','ra','rb')]
                for i,k in enumerate(K): s.T[int(k)]=((A,ra[i]),(B,rb[i]))
        s.K=sorted(s.T)
    def cadena(s,t,a,b): # dónde estaba en cada fotograma a..b lo que se ve en el instante t
        i=min(int(t),s.n-2); u=t-i; P={}
        def medio(px,py,i,u): # pasa a la posición a mitad de camino
            mx,my=px,py
            for _ in range(3): f=mu(s.F[i],mx,my); mx=px-(u-.5)*(f[...,2]-f[...,0]); my=py-(u-.5)*(f[...,3]-f[...,1])
            return mx,my,mu(s.F[i],mx,my)
        mx,my,f=medio(X,Y,i,u); P[i]=(mx+f[...,0],my+f[...,1]); P[i+1]=(mx+f[...,2],my+f[...,3])
        for j in range(i+1,min(b,s.n-1)): mx,my,f=medio(*P[j],j,0.); P[j+1]=(mx+f[...,2],my+f[...,3])
        for j in range(i,max(a,0),-1): mx,my,f=medio(*P[j],j-1,1.); P[j-1]=(mx+f[...,0],my+f[...,1])
        return P,(i,u)
    def lleva(s,G,t,sig,alc,ajuste=(X,Y),val=None): # media de los fotogramas de G a lo largo del movimiento: por un lado la altura de cada zona (pesos muy suaves), por otro su forma y su borde (solo donde la imagen coincide)
        ks=[k for k in G if abs(k-t)<=alc]; P,(i,u)=s.cadena(t,min(ks+[int(t)]),max(ks+[int(t)+1])); j=min(i+1,s.n-1); I0=(1-u)*mu(s.I[i],*P[i])+u*mu(s.I[j],*P[j]); h,w=G[ks[0]].shape[:2]; q=[]; d=[]
        for k in ks:
            e=gs(np.abs(mu(s.I[k],*P[k])-I0).sum(2)/3,3); v=gs((P[k][0]-X)**2+(P[k][1]-Y)**2,5); r=np.exp(-.5*((k-t)/sig)**2-.5*v/64)*(np.exp(-(e/7)**2)+.003)+1e-9; r=r if val is None else r*(mu(val[k],*P[k])**2+1e-4); px,py=[cv2.resize(mu(p,*ajuste),(w,h),interpolation=1) for p in P[k]]; q.append(cv2.resize(mu(r.astype(f32),*ajuste),(w,h),interpolation=1)); d.append(cv2.remap(G[k],(px+.5)*w/w0-.5,(py+.5)*h/h0-.5,1,borderMode=cv2.BORDER_REPLICATE))
        paso=min(abs(k2-k1) for k1,k2 in zip(ks,ks[1:])) if len(ks)>1 else 1; m=[np.exp(-.5*((k-t)/(.8 if val is not None else .5))**2)*v+1e-9*v+1e-12 for k,v in zip(ks,q)]; c=sum(a*b for a,b in zip(m,d))/sum(m); Q=sum(q); S=[lejos(v,14) for v in q]; QS=sum(S); o=c
        for v,vs,x in zip(q,S,d): z=.12*np.tanh((x-c)/.12); l=lejos(z,20); o=o+v/Q*(z-l)+vs/QS*l
        return o.astype(f32)
    def funde(s,k): # una clave: la escena manda en lo grande; cada mirada de cerca, en su forma y sus bordes
        val=np.zeros((h0,w0),f32); b=cv2.resize(s.lleva({j:s.D[j] for j in range(max(0,k-3),min(s.n,k+4))},k,1.6,3),(W,H),interpolation=cv2.INTER_CUBIC); 
        for (C,R),sg,mg in zip(s.T[k],(44,26),(.25,.3)):
            N,V=np.zeros((H,W),f32),np.full((H,W),1e-3,f32); N+=1e-3*b
            for (x,y,w,h),r in zip(C,R):
                d=cv2.resize(r.astype(f32),(int(w),int(h)),interpolation=cv2.INTER_CUBIC); v=ventana(w,h,mg,x,y); z=b[y:y+h,x:x+w]; a,c=recta(d,z,v); d=a*d+c; r0=d-z; cf=1-np.clip((gs(np.abs(r0),2)-.05)/.09,0,1); cf=gs(cv2.erode(cf.astype(f32),np.ones((7,7))),3); d=d-lejos((r0*cf).astype(f32),sg)/(lejos(cf,sg)+.03); v=v*cf; N[y:y+h,x:x+w]+=v*d; V[y:y+h,x:x+w]+=v
            b2=N/V
            m=gs(np.clip((V-1e-3)*1.02,0,1),12); b=b+(b2-b)*m
            if sg>40: val=cv2.resize(m,(w0,h0),interpolation=cv2.INTER_AREA)
        return b,val
def camara(c,sig=14,zoom=1.045): # el pulso de la mano: se quita el temblor y se deja el movimiento lento
    M=[]; g=(np.arange(12,h0-12,12)[:,None],np.arange(12,w0-12,12)[None])
    for i in range(c.n-1): f=c.F[i][g]; a=np.stack(np.broadcast_arrays(g[1]+f[...,0],g[0]+f[...,1]),-1).reshape(-1,2); b=np.stack(np.broadcast_arrays(g[1]+f[...,2],g[0]+f[...,3]),-1).reshape(-1,2); m,_=cv2.estimateAffinePartial2D(a.astype(f32),b.astype(f32),method=cv2.RANSAC,ransacReprojThreshold=.6,maxIters=4000); M.append([m[0,2]+(m[0,0]-1)*w0/2+m[0,1]*h0/2,m[1,2]+m[1,0]*w0/2+(m[1,1]-1)*h0/2,np.arctan2(m[1,0],m[0,0]),np.log(np.hypot(m[0,0],m[1,0]))])
    C=np.vstack([[0]*4,np.cumsum(M,0)]); k=np.exp(-.5*(np.arange(-40,41)/sig)**2); k/=k.sum(); L=np.stack([np.convolve(np.pad(C[:,j],40,mode='reflect',reflect_type='odd'),k,'valid') for j in range(4)],1); return C-L,zoom
def quieta(E,zoom,t): # de la imagen quieta a la del fotograma
    i=min(int(t),len(E)-1); j=min(i+1,len(E)-1); e=E[i]+(t-i)*(E[j]-E[i]); k=np.exp(e[3])/zoom; c,s=np.cos(e[2])*k,np.sin(e[2])*k; x,y=X-w0/2,Y-h0/2; return (c*x-s*y+w0/2+e[0]).astype(f32),(s*x+c*y+h0/2+e[1]).astype(f32)
