# quita líneas repetidas, vuelve a ajustar y empaqueta las curvas: cordillera.bin
import numpy as np, gzip, json, struct
from scipy import ndimage as N
from PIL import Image
from afina import paso, C,H,W,xs
NL=1000
def alisa(Y,f=.92):   # quita el temblor que es de una sola línea y deja el rizo que comparten las vecinas
    m=N.gaussian_filter1d(Y,2.6,axis=1,mode='nearest'); r=Y-m; o=np.argsort(Y.mean(1)); co=np.empty_like(r); co[o]=N.gaussian_filter1d(np.clip(r[o],-9,9),5,axis=0); return Y-(r-co)*f
def rep(i):
    d=np.load(f'c3_{i}.npz'); Y=d['Y'].copy(); S=d['S'].copy(); a=np.asarray(Image.open(f'r{i}.png')).astype(np.float32)/255; I=np.ascontiguousarray(N.uniform_filter1d(a,3,axis=1)[:,xs].transpose(1,0,2)).astype(np.float32)
    for vuelta in range(2):
        o=np.argsort(Y.mean(1)); Y=Y[o]; S=S[o]; quita=np.zeros(len(Y),bool)
        for j in range(len(Y)):
            if quita[j]: continue
            for k in range(j+1,min(j+14,len(Y))):
                if quita[k]: continue
                v=(Y[j]>0)&(Y[j]<H); 
                if v.sum()>10 and (abs(Y[j]-Y[k])[v]<1.7).mean()>.5: quita[k]=True; S[j]=np.maximum(S[j],S[k]*.8)
        Y=np.ascontiguousarray(Y[~quita]).astype(np.float32); S=np.ascontiguousarray(S[~quita]).astype(np.float32); l=np.log(np.maximum(S,1e-3)); mY=vY=mS=vS=0; its=150
        for k in range(its):
            f=k/its; e,gY,gS=paso(Y,S,I,2.6,max(.35,3*(1-f)**2)); gY=N.gaussian_filter(gY,(.8,2.2)); gl=gS*S; mY=.9*mY+.1*gY; vY=.98*vY+.02*np.maximum(gY**2,1e-14); mS=.9*mS+.1*gl; vS=.98*vS+.02*np.maximum(gl**2,1e-14); b1=1-.9**(k+1); b2=1-.98**(k+1)
            Y=np.ascontiguousarray(Y-N.gaussian_filter1d(mY/b1/np.sqrt(vY/b2+1e-13),1.2,axis=1)*(.4*(1-f)+.08)).astype(np.float32); l=np.clip(l-(.04*(1-f)+.006)*(mS/b1/np.sqrt(vS/b2+1e-13)),-7,1.25); S=np.exp(l).astype(np.float32)
            if k%10==9 or k==its-1: Y=np.ascontiguousarray(alisa(Y)).astype(np.float32)
    R=np.zeros((C,H,3),np.float32); paso(Y,S,I,2.6,.3,R); P=1-np.exp(-R); print(i,'líneas',len(Y),'parecido',np.corrcoef(P.ravel(),I.ravel())[0,1].round(3),flush=True); return Y,S,I,P
AA=[];out=[];SS=[];BB=[];Q=[]
for i in range(1,7):
    Y,S,I,P=rep(i); o=np.argsort(Y.mean(1)); Y=Y[o]; S=S[o]; n=len(Y); vis=((Y>0)&(Y<H)).mean(1)>.05
    # las que quedan fuera de cuadro: color de su reflejo dentro
    iv=np.where(vis)[0]; a,b=iv[0],iv[-1]
    for k in range(a): S[k]=S[min(2*a-k,b)]
    for k in range(b+1,n): S[k]=S[max(2*b-k,a)]
    # bandas de color: tramos seguidos de líneas con color
    sat=(S.max(1)-S.min(1))/(S.max(1)+.02); lum=S.sum(1); m=N.gaussian_filter1d(sat*lum,4)/N.gaussian_filter1d(lum,4)>.42; m=N.binary_opening(N.binary_closing(m,iterations=5),iterations=4); lab,nb=N.label(m); B=np.zeros((n,4),np.float32)
    largo=[(lab==q).sum() for q in range(1,nb+1)]; orden=np.argsort(largo)[::-1]
    for r,q in enumerate(orden):
        z=np.where(lab==q+1)[0]; B[z,0]=1+r%3; B[z,1]=(np.arange(len(z))+.5)/len(z); B[z,2]=z[0]; B[z,3]=len(z)
    print('   bandas',[(int(np.where(lab==q+1)[0][0]),largo[q],'GMA'[r%3]) for r,q in enumerate(orden)])
    # huecos: cada paisaje usa sus líneas repartidas por las 1000 plazas
    pl=np.floor((np.arange(n)+.5)*NL/n).astype(int); YY=np.zeros((NL,C),np.float32); SL=np.zeros((NL,3),np.float32); BL=np.zeros((NL,4),np.float32)
    src=np.clip(np.searchsorted(pl,np.arange(NL)),0,n-1); YY[:]=Y[src]; SL[:]=S[src]; AL=np.zeros(NL,np.uint8); AL[pl]=1; AA.append(AL); BL[:]=B[src]; g=NL/n
    BL[:,2]*=g; BL[:,3]*=g; BL[:,0][~np.isin(np.arange(NL),pl)]*=1
    out.append(YY); SS.append(SL); BB.append(BL); f=lambda z:np.asarray(Image.fromarray((np.clip(z.transpose(1,0,2),0,1)*255).astype(np.uint8)).resize((480,640),Image.LANCZOS)); Q.append(np.concatenate([f(I),f(P)],1))
Image.fromarray(np.concatenate([np.concatenate(Q[:3],1),np.concatenate(Q[3:],1)],0)).save('calco4.png')
np.savez('hornea.npz',Y=np.stack(out),S=np.stack(SS),B=np.stack(BB),A=np.stack(AA))
