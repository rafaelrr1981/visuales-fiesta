# piezas.json -> plazas: cada pieza de una composición se empareja con la más parecida de las demás, para que al transformarse cada una sepa en cuál se convierte. Crea v2/recinto.bin
import json, numpy as np, gzip, struct, sys
from scipy.optimize import linear_sum_assignment as asig
T={int(k):v for k,v in json.load(open('piezas.json')).items()}; N=384; U=540.; SIM={1:4,2:4,3:2,4:2,5:4,6:4,7:3,8:4}   # 4 = dos espejos, 2 = media vuelta, 3 = espejo arriba-abajo
E=[]   # (composición, cuadrante) -> N×8: y0 y1 x0 x1 r g b z
for i in range(1,9):
    for q,L in enumerate(T[i]): a=np.array(L)[:N]; z=np.arange(len(a))/len(a); E.append((i,q,np.concatenate([a[:,:4]/U,np.sqrt(a[:,4:7].clip(0,255)/255),z[:,None]],1)))
def rasgo(a): cy=(a[:,0]+a[:,1])/2; cx=(a[:,2]+a[:,3])/2; h=a[:,1]-a[:,0]; w=a[:,3]-a[:,2]; return np.stack([cy*1.6,cx*1.6,np.log(h+.004)*.32,np.log(w+.004)*.32,a[:,4]*.9,a[:,5]*.9,a[:,6]*.9,a[:,7]*.8],1)
base=max(range(len(E)),key=lambda k:len(E[k][2])); ref=rasgo(E[base][2]); ref=np.concatenate([ref,ref[np.random.default_rng(1).integers(0,len(ref),N-len(ref))]]) if len(ref)<N else ref
out=np.zeros((10*0+len(E),N,8)); viva=np.zeros((len(E),N),bool); ac=ref.copy(); n=np.ones(N)
orden=[base]+[k for k in range(len(E)) if k!=base]
for k in orden:
    r=rasgo(E[k][2]); C=((r[:,None]-ac[None])**2).sum(2); f,c=asig(C); out[k,c]=E[k][2][f]; viva[k,c]=True; ac[c]=(ac[c]*n[c,None]+r[f])/(n[c,None]+1); n[c]+=1
    # las plazas vacías guardan el borde de la pieza más cercana: de ahí brotarán
    v=np.where(~viva[k])[0]
    if len(v):
        D=((ac[v][:,None,:2]-r[None,:,:2])**2).sum(2).argmin(1); p=E[k][2][D]; h=p[:,1]-p[:,0]; w=p[:,3]-p[:,2]; g=p.copy(); lar=w>h; g[lar,2]=g[lar,3]; g[~lar,0]=g[~lar,1]; out[k,v]=g
    # z: orden de pintado real dentro de la composición
Y=np.round(out[...,:4]*8000).clip(0,65535).astype('<u2'); K=np.round(out[...,4:7]*255).astype(np.uint8); Z=np.round(out[...,7]*255).astype(np.uint8)
cab=json.dumps(dict(n=N,esc=8000,comp=[dict(id=i,q=q,sim=SIM[i],piezas=int(viva[k].sum())) for k,(i,q,_) in enumerate(E)])).encode(); cab+=b' '*((4-len(cab)%4)%4)
g=gzip.compress(struct.pack('<I',len(cab))+cab+Y.tobytes()+K.tobytes()+Z.tobytes()+viva.astype(np.uint8).tobytes(),9); open(sys.argv[1],'wb').write(g); print(len(g)//1024,'KB',[int(v.sum()) for v in viva])
