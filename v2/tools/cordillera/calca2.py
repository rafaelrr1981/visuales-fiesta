# sigue las líneas de cada imagen y siembra más donde el relieve se abre. Salida: Y[línea, columna] y color de cada línea
import numpy as np, sys
from PIL import Image
from scipy import ndimage as N
W,H=1440,1920; ST=12; xs=np.arange(6,W,ST); C=len(xs); M=420
def mu(a,Y,X): return N.map_coordinates(a,[Y,X],order=1,mode='nearest')
def traza(s,y0,c0):   # cada línea, desde su columna de siembra
    n=len(y0); Y=np.full((n,C),np.nan); Y[np.arange(n),c0]=y0
    for d in (1,-1):
        for c in (range(0,C-1) if d>0 else range(C-1,0,-1)):
            ok=~np.isnan(Y[:,c])&np.isnan(Y[:,c+d]); 
            if not ok.any(): continue
            y=Y[ok,c].copy(); h=ST/4*d
            for k in range(4):
                x=np.full(len(y),xs[c]+k*h); k1=mu(s,y,x); y=y+mu(s,y+k1*h/2,x+h/2)*h
            Y[ok,c+d]=y
    return Y
def sigue(i,GM=6.5,Gm=1.6):
    a=np.asarray(Image.open(f'r{i}.png')).astype(np.float32)/255; L=a.sum(2)/3
    J=np.zeros((3,H,W),np.float32)
    for q in [a[...,0],a[...,1],a[...,2],L]:
        q=N.gaussian_filter(q,1.6); gy=N.sobel(q,0); gx=N.sobel(q,1); J+=np.stack([gx*gx,gx*gy,gy*gy])
    J=np.stack([N.gaussian_filter(q,(6,9)) for q in J]); th=.5*np.arctan2(2*J[1],J[0]-J[2]); s=-np.cos(th)/np.where(abs(np.sin(th))<1e-3,1e-3,np.sin(th)); s=N.gaussian_filter(np.clip(s,-2.5,2.5).astype(np.float32),(3,8))
    Y=traza(s,np.arange(-M,H+M,5.),np.full(int((H+2*M)/5),C//2))
    dent=lambda Y:(Y>-20)&(Y<H+20)
    for r in range(9):
        Y=Y[np.argsort(Y.mean(1))]; Y=np.sort(Y,axis=0); g=np.diff(Y,axis=0)*(dent(Y[1:])|dent(Y[:-1])); gm=g.max(1); k=np.where(gm>GM)[0]
        if len(k)==0: break
        c=g[k].argmax(1); Y=np.concatenate([Y,traza(s,(Y[k,c]+Y[k+1,c])/2,c)])
    Y=np.sort(Y,axis=0)
    # sobran las que van siempre pegadas a su vecina
    keep=[0]; 
    for j in range(1,len(Y)):
        g=(Y[j]-Y[keep[-1]])*(dent(Y[j])); 
        if g.max()>GM*.55 or (not dent(Y[j]).any() and (Y[j]-Y[keep[-1]]).max()>5): keep.append(j)
    Y=Y[keep]; n=len(Y); X=np.repeat(xs[None].astype(float),n,0); a3=[N.gaussian_filter(a[...,k],(.8,.6)) for k in range(3)]
    for it in range(12):
        dv=np.maximum(np.gradient(Y,axis=0),.15); w=((Y>4)&(Y<H-5))*np.minimum(dv/3.5,1)**2+1e-6
        A=np.stack([mu(q,Y,X) for q in a3])*np.minimum(dv,9)[None]; sg=max(4,24-2*it)
        S=np.stack([N.gaussian_filter1d(q*w,sg,axis=1)/N.gaussian_filter1d(w,sg,axis=1) for q in A])
        G=np.stack([np.gradient(q,axis=0) for q in A]); num=(G*(S-A)*w).sum(0); den=(G*G*w).sum(0); g=(8,3)
        dY=np.clip(N.gaussian_filter(num,g)/(N.gaussian_filter(den,g)+.03*den[w>.01].mean()),-.6,.6)*dv; Y=np.maximum.accumulate(Y+.7*N.gaussian_filter(dY,(2,1.5)),axis=0)
    dv=np.maximum(np.gradient(Y,axis=0),.15); w=((Y>2)&(Y<H-3))*np.minimum(dv/3.5,1)**2+1e-7
    A=np.stack([mu(a[...,k],Y,X) for k in range(3)])*np.minimum(dv,9)[None]; S=(A*w).sum(2)/w.sum(1); vis=((Y>0)&(Y<H)).any(1)
    return a,Y,S,vis
def pinta(Y,S,fw=2.6,esc=1):   # suma de líneas, como en la gráfica
    R=np.zeros((H,C,3)); yy=np.arange(H)
    for c in range(C):
        y=Y[:,c]
        for o in range(-5,7):
            k=np.floor(y).astype(int)+o; ok=(k>=0)&(k<H); g=np.exp(-((k-y)/fw)**2*2)/(fw*1.2533)
            for q in range(3): np.add.at(R[:,c,q],k[ok],(g*S[q])[ok])
    return R*esc
if __name__=='__main__':
    Q=[]
    for i in range(1,7):
        a,Y,S,vis=sigue(i); np.savez(f'c2_{i}.npz',Y=Y,S=S,vis=vis); R=pinta(Y,S); o=np.asarray(Image.open(f'r{i}.png').resize((C*4,H//3),1)); r=np.asarray(Image.fromarray((np.clip(R,0,1)*255).astype(np.uint8)).resize((C*4,H//3)))
        print(i,'líneas',len(Y),'a la vista en alguna columna',vis.sum(),'por columna',round(((Y>0)&(Y<H)).sum(0).mean()),'parecido',np.corrcoef(o.ravel().astype(float),r.ravel().astype(float))[0,1].round(3),'luz',o.mean().round(1),r.mean().round(1)); Q.append(np.concatenate([o,r],1))
    Image.fromarray(np.concatenate([np.concatenate(Q[:3],1),np.concatenate(Q[3:],1)],0)).save('calco2.png')
