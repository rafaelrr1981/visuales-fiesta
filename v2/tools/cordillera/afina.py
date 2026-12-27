import numpy as np, ctypes as T
from PIL import Image
from scipy import ndimage as N
from calca2 import xs,C,H,W
L=T.CDLL('./aj.so'); L.paso.restype=T.c_double; F=T.POINTER(T.c_float); p=lambda a:a.ctypes.data_as(F)
def paso(Y,S,I,fw,sg,R=None):
    gY=np.zeros_like(Y); gS=np.zeros_like(S); e=L.paso(len(Y),C,p(Y),p(S),p(I),T.c_float(fw),T.c_float(sg),p(gY),p(gS),p(R) if R is not None else None); return e,gY,gS
def afina(i,its=300,fw=2.6):
    a=np.asarray(Image.open(f'r{i}.png')).astype(np.float32)/255; I=np.ascontiguousarray(N.uniform_filter1d(a,3,axis=1)[:,xs].transpose(1,0,2)).astype(np.float32)
    d=np.load(f'c2_{i}.npz'); Y=np.ascontiguousarray(d['Y']).astype(np.float32); S=np.ascontiguousarray(np.maximum(d['S'],.002).T).astype(np.float32); S=(S*1.25).astype(np.float32); l=np.log(S)
    mY=vY=0; mS=vS=0; rng=np.random.default_rng(i)
    # las líneas que el calco dejó pegadas se separan un poco para que cada una encuentre la suya
    junta=N.gaussian_filter(np.clip(1-np.gradient(Y,axis=0)/2.2,0,1),(1.5,3)); Y=(Y+4.0*junta*N.gaussian_filter1d(rng.standard_normal(Y.shape),14,axis=1)*7).astype(np.float32)
    for k in range(its):
        f=k/its; sg=9*(1-f)**2.2+.35 if f<.85 else .3; e,gY,gS=paso(Y,S,I,fw,sg)
        gs=(max(.8,5*(1-f)**1.5),2.2); gY=N.gaussian_filter(gY,gs); gl=gS*S
        mY=.9*mY+.1*gY; vY=.98*vY+.02*np.maximum(gY**2,1e-14); mS=.9*mS+.1*gl; vS=.98*vS+.02*np.maximum(gl**2,1e-14); b1=1-.9**(k+1); b2=1-.98**(k+1)
        paY=mY/b1/np.sqrt(vY/b2+1e-13); Y=Y-N.gaussian_filter1d(paY,1.2,axis=1).astype(np.float32)*(.9*(1-f)+.12); l=np.clip(l-(.05*(1-f)+.008)*(mS/b1/np.sqrt(vS/b2+1e-13)),-7,.95); S=np.exp(l).astype(np.float32)
        if f<.6: Y=Y+.4*junta*(1-f)*N.gaussian_filter1d(rng.standard_normal(Y.shape),7,axis=1)*4.2
        if k%10==0 and f<.8: Y=N.gaussian_filter1d(Y,.55,axis=1,mode='nearest')
        Y=np.ascontiguousarray(Y).astype(np.float32)
    R=np.zeros((C,H,3),np.float32); e,_,_=paso(Y,S,I,fw,.3,R); Pn=1-np.exp(-R); cc=np.corrcoef(Pn.ravel(),I.ravel())[0,1]
    print(i,'líneas',len(Y),'parecido columna a columna',cc.round(3),'error',np.sqrt(e).round(4),'cruces %',(np.diff(Y,axis=0)<0).mean().round(3)*100,flush=True); np.savez(f'c3_{i}.npz',Y=Y,S=S); return I,Pn
if __name__=='__main__':
    Q=[]
    for i in range(1,7):
        I,Pn=afina(i); f=lambda z:np.asarray(Image.fromarray((np.clip(z.transpose(1,0,2),0,1)*255).astype(np.uint8)).resize((480,640),Image.LANCZOS)); Q.append(np.concatenate([f(I),f(Pn)],1))
    Image.fromarray(np.concatenate([np.concatenate(Q[:3],1),np.concatenate(Q[3:],1)],0)).save('calco3.png')
