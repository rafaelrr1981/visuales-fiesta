import numpy as np,pickle,ctypes as c,sys
from arma import l,fl,ptr,S,ch,FR
P,VPX,VPY=pickle.load(open('P.pkl','rb')); FRV=[float(x) for x in FR]
rng=np.random.RandomState(3); R1=rng.rand(270,480)
def edge(p,i):   # estado interpolado de la pista
    f=p['f']; r=np.array(p['r']); s=np.array(p['s'])
    k=np.searchsorted(f,i,side='right')-1
    if k<0 : k=0
    if k>=len(f)-1: return [*map(int,r[-1])],float(s[-1])
    a=(i-f[k])/(f[k+1]-f[k]); q=r[k]*(1-a)+r[k+1]*a; return [int(round(v)) for v in (r[k] if a<.5 else r[k+1])],float(s[k]*(1-a)+s[k+1]*a)
IDX=[0]; AN=[0,0]
def tex(o,x0,y0,x1,y1,ax,ay,t,m):
    px,py,fi=t
    if px==0: return
    px=max(1,px//m); py=max(1,py//m)
    X0,Y0,X1,Y1=max(x0,0),max(y0,0),min(x1,479),min(y1,269)
    if X1<X0 or Y1<Y0: return
    xs=np.arange(X0,X1+1); ys=np.arange(Y0,Y1+1); g=((ys-ay)%py==0)[:,None]&((xs-ax)%px==0)[None]
    if fi<.88: g&=R1[(ys-ay)//py%270][:,(xs-ax)//px%480]<fi
    o[Y0:Y1+1,X0:X1+1]|=g.astype(np.uint8)
def pinta(o,r,s,t,vx,vy,flat):
    m=np.zeros_like(o); 
    if flat or s>.985:
        o[max(r[1],0):r[3]+1,max(r[0],0):r[2]+1]=0
        tex(o,*r,r[0]+1+AN[0],r[1]+1+AN[1],t,1); 
        return
    l.caja(ptr(o),ptr(m),*r,fl(vx),fl(vy),fl(s),fl((IDX[0]%30)/120),fl(0),fl(0),0)
    b=[int(np.floor(vx+(r[0]-vx)*s+.5)),int(np.floor(vy+(r[1]-vy)*s+.5)),int(np.floor(vx+(r[2]-vx)*s+.5)),int(np.floor(vy+(r[3]-vy)*s+.5))]
    q=o.copy(); mm=1 if s>=.707 else 2 if s>=.354 else 4; tex(q,b[0]+1,b[1]+1,b[2]-1,b[3]-1,b[0]+1+AN[0]//mm,b[1]+1+AN[1]//mm,t,mm); o[m==2]=q[m==2]
    x0,y0,x1,y1=max(r[0],0),max(r[1],0),min(r[2],479),min(r[3],269); o[y0,x0:x1+1]=1;o[y1,x0:x1+1]=1;o[y0:y1+1,x0]=1;o[y0:y1+1,x1]=1
if __name__=='__main__':
    ims=[]
    from PIL import Image
    for i in map(int,sys.argv[2:]):
        o=np.zeros((270,480),np.uint8,order='C')
        IDX[0]=i
        for p in P:
            if p['f'][0]<=i<=p['f'][-1]:
                r,s=edge(p,i); t=max(p['tx'].items(),key=lambda a:a[1]*(a[0][2]>.6)+a[1]*.01)[0] if p['tx'] else (0,0,0)
                fk=p['f'][np.searchsorted(p['f'],i,side='right')-1]; pinta(o,r,s,t,VPX[i],VPY[i],s>=.985)
        k=2; a=S[i]; im=np.zeros((270,480,3),np.uint8); im[...,1]=(a&o)*255; im[...,0]=(a&(1-o))*255; im[...,2]=((1-a)&o)*255; im[...,1]|=im[...,2]//3; ims.append(np.pad(im.repeat(k,0).repeat(k,1),((0,4),(0,4),(0,0)),constant_values=90)); 
    Image.fromarray(np.vstack([np.hstack(ims[a:a+2]) for a in range(0,len(ims),2)])).save(sys.argv[1])
