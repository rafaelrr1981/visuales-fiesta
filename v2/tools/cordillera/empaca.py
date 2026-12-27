# de curvas a olas: cada línea = altura media + inclinación + 48 olas (coseno). Con eso arranca el oleaje. Crea v2/cordillera.bin
import numpy as np, gzip, json, struct, sys
from scipy.fft import dct
M=48; H=1920; d=np.load('hornea.npz'); Y,S,B,A=d['Y'].astype(float),d['S'],d['B'],d['A']; P,NL,C=Y.shape; x=(np.arange(C)+.5)/C
me=Y.mean(2); t=((Y*(x-.5)).sum(2)/((x-.5)**2).sum()); r=Y-me[...,None]-t[...,None]*(x-.5); D=dct(r,axis=2,norm='ortho')*np.sqrt(2/C); a=D[:,:,1:M+1]
q=lambda v,e:np.round(v*e).clip(-32768,32767).astype(np.int32)
cab=np.stack([q(me,10),q(t,10)],-1); mo=q(a,40); 
def pl(z): # diferencias entre líneas vecinas, en dos planos de bytes
    z=np.diff(z,axis=1,prepend=0); z=((z<<1)^(z>>31)).astype(np.uint32).clip(0,65535).astype(np.uint16).transpose(0,2,1); return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
Sq=np.round(np.sqrt((S/3.6).clip(0,1))*255).astype(np.uint8); Bi=np.stack([B[...,0],B[...,1]*1000,B[...,2]*4,B[...,3]*4],-1).round().astype(np.uint16)
j=json.dumps(dict(n=NL,m=M,p=P,alto=H,ancho=1440,smax=3.6,lineas=A.sum(1).tolist())).encode(); j+=b' '*((4-len(j)%4)%4)
z=struct.pack('<I',len(j))+j+pl(cab)+pl(mo)+Sq.tobytes()+A.astype(np.uint8).tobytes()+Bi.tobytes(); g=gzip.compress(z,9); open(sys.argv[1],'wb').write(g); print('crudo',len(z)//1024,'KB; comprimido',len(g)//1024,'KB; líneas',A.sum(1))
