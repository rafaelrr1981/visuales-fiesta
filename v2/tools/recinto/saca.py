# de imagen a piezas: rectángulos con su color, de atrás hacia delante. Un cuadrante (o dos) de cada composición, en unidades de 540 px
import numpy as np, json
from numba import njit
from PIL import Image
from scipy import ndimage as N
S=720
SIM={1:'D2',2:'D4',3:'C2',4:'C2',5:'D4',6:'D4',7:'Y',8:'D4'}
def lamina(i):   # la composición entera como cuadrado de 1440 con centro en el medio
    a=np.asarray(Image.open(f'g{i}.png')).astype(np.float32); s=SIM[i]
    if s in('D2','D4'):
        a=(a+a[:,::-1]+a[::-1]+a[::-1,::-1])/4 if i!=1 else (a+a[:,::-1])/2
    if s=='D4': m=a[180:1260]; a=a.copy(); a[180:1260]=(m+m.transpose(1,0,2))/2
    if s=='C2': a=(a+a[::-1,::-1])/2
    if s=='Y': a=a
    q=np.zeros((1440,1440,3),np.float32); q[:,180:1260]=a; t=q.transpose(1,0,2)
    for lado in (slice(0,180),slice(1260,1440)): q[:,lado]=t[:,lado] if s!='Y' else a[:, [0] if lado.start==0 else [-1]]
    # esquinas: se prolonga cada anillo
    if s!='Y':
        for lx in (slice(0,180),slice(1260,1440)):
            for ly in (slice(0,180),slice(1260,1440)): 
                yy,xx=np.mgrid[ly,lx]; r=np.maximum(abs(xx-719.5),abs(yy-719.5)); sy=np.where(yy<720,719.5-r,719.5+r).round().astype(int).clip(0,1439); sx=np.where(xx<720,190,1249); q[ly,lx]=q[sy,sx]
    return q
def sin_trama(q):
    # la trama es una rejilla de puntos cada 6 px: se busca su fase y se tapan solo esos píxeles, sin tocar las rayas finas
    l=q.sum(2); d=l-N.median_filter(l,size=5); F=np.array([[d[y::6,x::6].mean() for x in range(6)] for y in range(6)])
    if F.max()>6*max(1e-3,np.median(abs(F))) and F.max()>2.5:
        P=F>F.max()*.16; H,W=l.shape; m=np.tile(P,(H//6+1,W//6+1))[:H,:W]; r=q.copy(); w=(~m).astype(np.float32)
        # valor del vecino limpio más parecido a la mediana de los limpios de alrededor
        pil=[]
        for dy in (-3,-2,-1,0,1,2,3):
            for dx in (-3,-2,-1,0,1,2,3): 
                if abs(dy)+abs(dx) in (0,): continue
                if dy and dx: continue
                pil.append((np.roll(q,(dy,dx),(0,1)),np.roll(w,(dy,dx),(0,1))))
        V=np.stack([p[0] for p in pil]); K=np.stack([p[1] for p in pil]); L=V.sum(3); L[K<.5]=np.nan; o=np.nanmedian(L,axis=0); i=np.nanargmin(np.abs(L-o),axis=0); r[m]=np.take_along_axis(V,i[None,...,None],0)[0][m]
        # lo que queda de los puntos se va con una mediana; las rayas finas se devuelven si son largas
        s5=np.stack([N.median_filter(r[...,k],size=5) for k in range(3)],-1); d=np.abs(np.sqrt(r.clip(0))-np.sqrt(s5.clip(0))).max(2); f=np.zeros(l.shape,bool)
        for sz in ((1,17),(17,1)): f|=N.percentile_filter(d,30,size=sz)>1.1
        s5[f]=r[f]; return s5,f
    m=np.stack([N.median_filter(q[...,k],size=3) for k in range(3)],-1); return m,None
@njit(cache=True)
def mayor(M,U,c,y0,y1,x0,x1):   # el rectángulo que más píxeles nuevos cubre, donde M==c o ya cubierto (U)
    w=x1-x0; H=y1-y0; h=np.zeros(w,np.int64); I=np.zeros((H+1,w+1),np.int64)
    for y in range(H):
        for x in range(w): I[y+1,x+1]=I[y,x+1]+I[y+1,x]-I[y,x]+(1 if (M[y+y0,x+x0]==c and not U[y+y0,x+x0]) else 0)
    best=0; bb=(0,0,0,0)
    for y in range(H):
        for x in range(w): h[x]=h[x]+1 if (M[y+y0,x+x0]==c or U[y+y0,x+x0]) else 0
        for x in range(w):
            if h[x]==0 or (x+1<w and h[x+1]>=h[x]): continue
            m=h[x]; k=x
            while k>=0 and h[k]>0:
                if h[k]<m: m=h[k]
                if k==0 or h[k-1]<m:
                    a=I[y+1,x+1]-I[y+1-m,x+1]-I[y+1,k]+I[y+1-m,k]
                    if a>best: best=a; bb=(y-m+1+y0,y+1+y0,k+x0,x+1+x0)
                if m*(x+1)<=best: break
                k-=1
    return best,bb
def piezas(q,nc=15,minimo=5,tope=360,oct=False):   # oct: solo el octavo y ≥ x (la otra mitad es su traspuesta)
    H,W=q.shape[:2]; tri=np.arange(W)[None]>np.arange(H)[:,None]; tope=tope//2 if oct else tope; from scipy.cluster.vq import kmeans2
    r,f=sin_trama(q); z=np.sqrt(r.reshape(-1,3).clip(0,255))*16; rng=np.random.default_rng(3); lum=z.sum(1); idx=np.concatenate([rng.choice(len(z),6000),rng.choice(np.where(lum>300)[0],4000) if (lum>300).any() else []]).astype(int)
    C,_=kmeans2(z[idx],nc,seed=4,minit='++',iter=30); M=np.zeros(H*W,np.int16); best=np.full(H*W,1e9,np.float32)
    for k,c in enumerate(C): d=((z-c)**2).sum(1); M=np.where(d<best,k,M); best=np.minimum(best,d)
    # tonos casi iguales, el mismo
    jef=list(range(nc))
    for a_ in range(nc):
        for b_ in range(a_):
            if np.linalg.norm(C[a_]-C[b_])<11: jef[a_]=jef[b_]; break
    M=np.array(jef)[M].reshape(H,W).astype(np.int64); U=(tri.copy() if oct else np.zeros((H,W),np.bool_))
    comps=[]
    for k in range(nc):
        lab,n=N.label(M==k)
        for j,s in enumerate(N.find_objects(lab)): comps.append(((lab[s]==j+1).sum() if not oct else ((lab[s]==j+1)&~tri[s]).sum(),k,s,j+1))
    comps.sort(key=lambda t:t[0]); out=[]
    for ar,k,s,j in comps:
        y0,y1,x0,x1=s[0].start,s[0].stop,s[1].start,s[1].stop
        if ar<minimo: U[s]|=(M[s]==k); continue
        g=0
        while g<40:
            falta=((M[s]==k)&~U[s]).sum()
            if falta<max(minimo,ar*.006): break
            a,(b0,b1,c0,c1)=mayor(M,U,k,y0,y1,x0,x1); nuevo=(~U[b0:b1,c0:c1]&(M[b0:b1,c0:c1]==k)).sum()
            if a==0 or nuevo<minimo: break
            if oct: c1=min(c1,b1); b0=max(b0,c0)   # lo que asoma al otro lado de la diagonal volvería, traspuesto, donde no toca
            if oct and c0>=c1: break
            out.append((b0,b1,c0,c1,k)); U[b0:b1,c0:c1]=True; g+=1
        U[s]|=(M[s]==k)
    # color real de cada pieza: la media de sus píxeles visibles
    P=out[::-1]; vis=np.full((H,W),-1,np.int32)
    for n,(b0,b1,c0,c1,k) in enumerate(P): vis[b0:b1,c0:c1]=n
    col=np.stack([N.mean(r[...,k],np.where(tri,-1,vis) if oct else vis,np.arange(len(P))) for k in range(3)],-1); vo=np.where(tri,-1,vis) if oct else vis; area=np.bincount(vo[vo>=0],minlength=len(P)); col=np.nan_to_num(col)
    L=[(b0,b1,c0,c1,*col[n]) for n,(b0,b1,c0,c1,k) in enumerate(P) if area[n]>=minimo and col[n].max()>=0]
    A=np.array([l[:4] for l in L],int); CO=np.sqrt(np.array([l[4:] for l in L]).clip(0,255)); J=np.sqrt(r.clip(0,255)); vivas=np.arange(len(L))
    while True:   # fuera las piezas que menos se echan de menos, de poco en poco
        v1=np.full((H,W),-1,np.int32); v2=v1.copy()
        for n,k in enumerate(vivas): y0,y1,x0,x1=A[k]; v2[y0:y1,x0:x1]=v1[y0:y1,x0:x1]; v1[y0:y1,x0:x1]=n
        cc=np.concatenate([CO[vivas],np.zeros((1,3))]); e=(((J-cc[v2])**2).sum(2)-((J-cc[v1])**2).sum(2))*(~tri if oct else 1); g=N.sum(e,v1,np.arange(len(vivas)))
        if len(vivas)<=tope and g.min()>18: break
        nq=max(1,min(int(len(vivas)*.1),len(vivas)-tope)) if len(vivas)>tope else int((g<=18).sum()); deb=np.full(len(vivas),-9); o_=np.argsort(v1.ravel(),kind='stable'); lim_=np.searchsorted(v1.ravel()[o_],np.arange(len(vivas)+1)); plano=v2.ravel()[o_]
        fuera=set(); toca=set()   # una pieza y la que tiene debajo no se quitan a la vez: podrían ser la misma mancha dos veces
        for n in np.argsort(g):
            if len(fuera)>=nq or (len(vivas)<=tope and g[n]>18): break
            t=plano[lim_[n]:lim_[n+1]]; bajo=set(np.where(np.bincount(t[t>=0],minlength=1)>max(2,.02*len(t)))[0].tolist())
            if n in toca or bajo&fuera: continue
            fuera.add(n); toca|=bajo
        if not fuera: break
        vivas=np.delete(vivas,sorted(fuera))
    L=[L[k] for k in vivas]
    # repaso: lo que aún no se parece se tapa con piezas nuevas encima
    R=np.zeros_like(q)
    for b0,b1,c0,c1,a,b,c in L: R[b0:b1,c0:c1]=(a,b,c)
    er=(((J-np.sqrt(R.clip(0)))**2).sum(2)>7)&(~tri if oct else True); ex=[]
    for k in range(nc):
        lab,n=N.label(er&(M==k))
        for j,sl in enumerate(N.find_objects(lab)):
            ar=(lab[sl]==j+1).sum()
            if ar<60: continue
            U2=~((lab==j+1)|(tri if oct else False)); y0,y1,x0,x1=sl[0].start,sl[0].stop,sl[1].start,sl[1].stop; M2=np.where(lab==j+1,1,0).astype(np.int64); UU=np.zeros_like(U)
            if oct: UU|=tri
            for g in range(5):
                a,(b0,b1,c0,c1)=mayor(M2,UU,1,y0,y1,x0,x1)
                if a<40: break
                if oct: c1=min(c1,b1); b0=max(b0,c0)   # lo que asoma al otro lado de la diagonal volvería, traspuesto, donde no toca
                if c0>=c1: break
                ex.append((a,(b0,b1,c0,c1,*r[b0:b1,c0:c1][lab[b0:b1,c0:c1]==j+1].mean(0)))); UU[b0:b1,c0:c1]=True
    ex.sort(key=lambda t:-t[0]); L+=[e[1] for e in ex[:(12 if oct else 24)]]
    if oct: L=[z for l in L for z in (l,(l[2],l[3],l[0],l[1],*l[4:]))]
    R=np.zeros_like(q)
    for b0,b1,c0,c1,a,b,c in L: R[b0:b1,c0:c1]=(a,b,c)
    return L,R
if __name__=='__main__':
    T={}; I=Image.new('RGB',(8*330,2*330))
    for i in range(1,9):
        q=lamina(i); cu={'D2':[(slice(720,1440),slice(720,1440),1,1)],'D4':[(slice(720,1440),slice(720,1440),1,1)],'C2':[(slice(720,1440),slice(720,1440),1,1),(slice(720,1440),slice(0,720),-1,1)],'Y':[(slice(720,1440),slice(720,1440),1,1),(slice(720,1440),slice(0,720),-1,1)]}[SIM[i]]
        T[i]=[]; Z=np.zeros((720,1440,3),np.float32)
        for (sy,sx,ex,ey) in cu:
            z=q[sy,sx]; z=z[:,::ex]; L,R=piezas(z,oct=SIM[i]=='D4'); T[i].append([[float(v) for v in l] for l in L]); Z[:, 720:]=R if ex>0 else Z[:,720:]; 
            if ex<0: Z[:,:720]=R[:,::-1]
        print(i,[len(x) for x in T[i]],flush=True)
        if len(cu)==1: Z[:,:720]=Z[:,1439:719:-1]
        I.paste(Image.fromarray(q.clip(0,255).astype(np.uint8)).resize((326,326),1),((i-1)*330,0)); I.paste(Image.fromarray(np.concatenate([Z[::-1] if SIM[i]!='C2' else Z[::-1,::-1],Z]).clip(0,255).astype(np.uint8)).resize((326,326),1),((i-1)*330,330))
    json.dump(T,open('piezas.json','w')); I.save('piezas.png')
