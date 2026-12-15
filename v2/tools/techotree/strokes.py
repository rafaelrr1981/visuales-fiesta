# mediana temporal (lo que está quieto) -> trazos vectoriales con grosor y color + malla de degradado
import cv2,numpy as np,ctypes,pickle
from scipy.ndimage import gaussian_filter1d as G1
L=ctypes.CDLL('./st.so'); fp=np.ctypeslib.ndpointer(np.float32,flags='C'); 
for f in (L.splat,L.gather): f.argtypes=[ctypes.c_int,fp,fp,fp]
F=np.stack([cv2.imread(f'f/{i:03d}.png') for i in range(1,151,2)]); lo=np.percentile(F,28,axis=0).astype(np.float32); m0=cv2.imread('med.png').astype(np.float32); yy,xx=np.mgrid[:1280,:720]; k=np.clip((330-np.hypot(xx,(yy-190)*1.15))/130,0,1)[...,None].astype(np.float32); med=lo+(m0-lo)*k; cv2.imwrite('base.png',med); med/=255; lin=-np.log(1-np.minimum(med,.97))   # la app suma luz y comprime con 1-exp(-x)
def splat(p,a): o=np.zeros((1280,720,3),np.float32); L.splat(len(p),p,a,o); return o
def gather(p,im): a=np.zeros((len(p),3),np.float32); L.gather(len(p),p,np.ascontiguousarray(im.astype(np.float32)),a); return a
GS=24; gx,gy=np.meshgrid(np.arange(-GS,720+2*GS,GS),np.arange(-GS,1280+2*GS,GS)); gm=np.c_[gx.ravel(),gy.ravel(),np.full(gx.size,GS*.75)].astype(np.float32)
base=cv2.GaussianBlur(cv2.erode(lin,np.ones((17,17))),(0,0),9)
# malla: amplitudes por EM
ga=np.full((len(gm),3),.02,np.float32)
for i in range(60): ga*=gather(gm,base/np.maximum(splat(gm,ga),1e-4))
R=lin-splat(gm,ga); St=[]
def ridges(R,s,thr,minl):
    g=R.sum(2); K=cv2.GaussianBlur(g,(0,0),s); xx=cv2.Sobel(K,5,2,0,ksize=3)/4; yy=cv2.Sobel(K,5,0,2,ksize=3)/4; xy=cv2.Sobel(K,5,1,1,ksize=3)/4; d=np.sqrt((xx-yy)**2/4+xy**2); l=(xx+yy)/2-d; n=-l*s*s
    th=.5*np.arctan2(2*xy,xx-yy)+np.pi/2; nx,ny=np.cos(th),np.sin(th)   # normal (máxima curvatura)
    dx=cv2.Sobel(K,5,1,0,ksize=3)/8; dy=cv2.Sobel(K,5,0,1,ksize=3)/8; t=-(dx*nx+dy*ny)/np.where(np.abs(l)<1e-9,-1e-9,l); on=(np.abs(t*nx)<=.6)&(np.abs(t*ny)<=.6)&(n>thr); px=np.arange(720)[None]+t*nx; py=np.arange(1280)[:,None]+t*ny
    used=np.zeros_like(on); out=[]; ys,xs=np.nonzero(on&(n>thr*2)); 
    for k in np.argsort(-n[ys,xs]):
        y,x=ys[k],xs[k]
        if used[y,x]: continue
        ch=[(y,x)]; used[y,x]=True
        for sg in (1,-1):
            cy,cx=y,x; tx,ty=-ny[y,x]*sg,nx[y,x]*sg; add=[]
            while len(add)<1500:
                best=None
                for oy in (-2,-1,0,1,2):
                    for ox in (-2,-1,0,1,2):
                        m=max(abs(oy),abs(ox)); Y,X=cy+oy,cx+ox
                        if m==0 or Y<0 or X<0 or Y>1279 or X>719 or used[Y,X] or not on[Y,X]: continue
                        h=np.hypot(ox,oy); c=(ox*tx+oy*ty)/h; c2=abs(-ny[Y,X]*tx+nx[Y,X]*ty)
                        if c<.7 or c2<.8: continue
                        q=c+c2-.25*(m-1)
                        if best is None or q>best[0]: best=(q,Y,X)
                if best is None: break
                _,cy,cx=best; a,b=-ny[cy,cx],nx[cy,cx]; sg2=1 if a*tx+b*ty>0 else -1; tx,ty=a*sg2,b*sg2; used[cy,cx]=True; add.append((cy,cx))
            ch=ch+add if sg==1 else add[::-1]+ch
        # apartar vecinos paralelos
        for cy,cx in ch: r=max(1,int(s*.6)); used[max(0,cy-r):cy+r+1,max(0,cx-r):cx+r+1]=True
        p=np.array([(px[a],py[a]) for a in ch]); Ln=np.hypot(*np.diff(p,axis=0).T).sum() if len(p)>1 else 0
        if Ln>=minl: out.append(p)
    return out
def rs(p,h,sg):
    q=np.r_[2*p[0]-p[min(len(p)-1,12):0:-1],p,2*p[-1]-p[-2:-min(len(p),14):-1]]; n=min(len(p)-1,12); q=G1(q,sg,axis=0)[n:n+len(p)] if len(p)>6 else p
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; m=max(2,int(round(d[-1]/h))+1); s=np.linspace(0,d[-1],m); return np.c_[np.interp(s,d,q[:,0]),np.interp(s,d,q[:,1])]
def pack(St): p=np.concatenate([np.c_[q,np.full(len(q),s)] for q,s in St]).astype(np.float32); return p,np.cumsum([0]+[len(q) for q,_ in St])
def em(St,A,n):
    global ga
    p,ix=pack(St); a=np.concatenate(A).astype(np.float32); al=np.concatenate([p,gm])
    for i in range(n):
        r=splat(al,np.concatenate([a,ga])); g=gather(al,lin/np.maximum(r,2e-3)); a*=np.clip(g[:len(a)],.3,3); ga*=np.clip(g[len(a):],.5,2)
        if i%4==3:
            for j in range(len(ix)-1):
                if ix[j+1]-ix[j]>4: a[ix[j]:ix[j+1]]=G1(a[ix[j]:ix[j+1]],1.0,axis=0,mode='nearest')
    r=splat(al,np.concatenate([a,ga])); return [a[ix[j]:ix[j+1]] for j in range(len(ix)-1)],r
A=[]; r=splat(gm,ga)
for s,thr,ml in ((7,.02,40),(3.4,.014,22),(1.8,.012,14),(1.0,.012,9),(1.0,.012,8),(.75,.012,7)):
    P=ridges(lin-r,s,thr,ml); h=max(1.2,s*1.0); new=[(rs(p,h,max(1,s*.8)).astype(np.float32),s) for p in P]; new=[n for n in new if len(n[0])>=3]; R=np.maximum(lin-r,0); St+=new; A+=[np.maximum(gather(np.c_[q,np.full(len(q),s)].astype(np.float32),R)*.5,1e-3) for q,s in new]
    A,r=em(St,A,24); e=np.abs((1-np.exp(-r))-med).mean()*255; print('σ',s,'trazos',len(new),'puntos',sum(len(q) for q,_ in new),'error medio /255',round(float(e),2),flush=True)
A,r=em(St,A,60); out=np.clip((1-np.exp(-r))*255,0,255).astype(np.uint8); print('final',np.abs(out.astype(float)-med*255).mean())
pickle.dump((St,A,gm,ga),open('st.pkl','wb')); cv2.imwrite('strk.png',out); cv2.imwrite('p5.jpg',np.hstack([cv2.imread('base.png'),out]),[1,93])
