import sys,os,glob; sys.path.insert(0,'/tmp/us'); import nat,cv2,numpy as np
from nat import *
fs=sorted(glob.glob('/tmp/fi/e/*.ppm')); n=len(fs); W,H=1280,720; F,M=rife_(fs+[fs[0]],512,320,'/tmp/fi/e/rife.npz'); D=np.stack([cv2.resize(np.fromfile(f[:-3]+'f32',np.float32).reshape(H,W),(518,294),interpolation=cv2.INTER_AREA) for f in fs]); print(D.min(),D.max())
# cíclico: tres fotogramas de más por cada lado
k=[(i-3)%n for i in range(n+6)]; m=Motor(W,H,D[k],F[k],M[k]); fr=[cv2.imread(fs[i]) for i in k]; mp=[m.mapa(fr,i+3) for i in range(n)]; N=216; os.makedirs('/tmp/fi/eo',exist_ok=True)
for j in range(N):
    p=j*n*2/N%n; i=int(p); u=p-i; cv2.imwrite('/tmp/fi/eo/%04d.png'%j,m.compone(mp[i],mp[(i+1)%n],i+3,u if u>.004 else 0,2*j/N))
