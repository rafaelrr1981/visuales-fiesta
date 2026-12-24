# el motor en C sin navegador (clase Nucleo), los colores y RIFE
import ctypes,cv2,numpy as np,time,glob,sys,os,onnxruntime as ort
sys.path.insert(0,'/tmp/us'); os.chdir('/tmp/us')
SO=ctypes.CDLL('/tmp/us/pal3.so'); vp=ctypes.c_void_p
for n in ('hueco','tabla','quieto','miradas','lamiradas','lacurva','lalut','sald','salv','sala','elcampo','losmandos'): getattr(SO,n).restype=vp
SO.campo.argtypes=[ctypes.c_float,ctypes.c_int,ctypes.c_int]; SO.luz.argtypes=[ctypes.c_float]
def ve(p,n,t): return np.ctypeslib.as_array(ctypes.cast(p,ctypes.POINTER(np.ctypeslib.as_ctypes_type(t))),(n,))
MED='fa20e2f419cfe413b4ca1196a90f78850c5b640a4348083033062325051a1d04151904131804131804151904171b041a1d051f21062428072b3108343e093f4e0b4c630d5d7c0f709b1287b7139cd114b1e515c4f218d4f81de2fb22ebfb24ea'
def lut():
    t=np.array([[int(MED[i*6+j:i*6+j+2],16) for j in (0,2,4)] for i in range(32)],np.float64); o=np.zeros((1025,4),np.float32)
    for i in range(1025):
        x=i/32; j=int(np.floor(x)); f=x-j; p,q,r,s=[t[(j+k)%32] for k in (-1,0,1,2)]; o[i,:3]=np.maximum(0,q+.5*f*(r-p+f*(2*p-5*q+4*r-s+f*(3*(q-r)+s-p))))/255
    return o
def rife_(FR,rw,rh,sal):
    if os.path.exists(sal): z=np.load(sal); return z['f'],z['m']
    s=ort.InferenceSession('/home/claude/visuales-fiesta/video/lib/rife/rife425.onnx',providers=['CPUExecutionProvider']); fx=dict(t=np.array([[[[.5]]]],np.float32),gx=np.linspace(-1,1,rw,dtype=np.float32)[None,None,None],gy=np.linspace(-1,1,rh,dtype=np.float32)[None,None,:,None],d=np.array([[[[2/(rw-1)]],[[2/(rh-1)]]]],np.float32)); x=[cv2.resize(cv2.imread(f)[:,:,::-1],(rw,rh),interpolation=3).astype(np.float32).transpose(2,0,1)[None]/255 for f in FR]; F,M=[],[]
    for a,b in zip(x,x[1:]): f,m=s.run(None,dict(a=a,b=b,**fx)); F.append(f[0]); M.append(m[0,...,0])
    np.savez(sal,f=np.stack(F),m=np.stack(M)); return np.stack(F),np.stack(M)
FL,IM,BA,FU,VA=range(5); PAR=[1.1,.09,.26,.004,.45,9.,.85,.28,1.,1.1]
class Nucleo:
    def __init__(s,W,H,dw,dh,fw,fh,OW,OH):
        s.W,s.H,s.dw,s.dh,s.fw,s.fh,s.OW,s.OH=W,H,dw,dh,fw,fh,OW,OH; assert SO.abre(W,H,dw,dh,fw,fh,OW,OH); ve(SO.losmandos(),10,np.float32)[:]=PAR; s.tb=ve(SO.tabla(),160,np.int32).reshape(5,32); s.tb[:]=-1; s.q=ve(SO.quieto(),4,np.float32); s.q[:]=[0,0,1,0]
        ve(SO.lalut(),4100,np.float32)[:]=lut().ravel(); SO.listo(); s.tam=[(fw*fh*4,np.int16),(fw*fh*3,np.uint8),(dw*dh,np.uint16),(W*H,np.uint16),(fw*fh,np.uint8)]
    def pon(s,q,i,a): n,t=s.tam[q]; ve(SO.hueco(q,i),n,t)[:]=a.ravel()
    def funde(s,k,mir,va,vb):
        md=ve(SO.miradas(),128,np.int32).reshape(16,8); o=0
        for i,(nv,c,r) in enumerate(mir): md[i]=[nv,*c,r.shape[1],r.shape[0],o]; ve(SO.lamiradas(),17*518*294,np.float32)[o:o+r.size]=r.ravel(); o+=r.size
        SO.funde(k,len(mir),va,vb); return ve(SO.sald(),s.W*s.H,np.uint16).reshape(s.H,s.W).copy(),ve(SO.salv(),s.fw*s.fh,np.uint8).reshape(s.fh,s.fw).copy()
    def campo(s,t,va,vb): SO.campo(t,va,vb); return [ve(SO.elcampo(i),s.W*s.H,np.float32).reshape(s.H,s.W).copy() for i in range(5)]
    def luz(s,T): SO.luz(T); return ve(SO.sala(),s.OW*s.OH*4,np.uint8).reshape(s.OH,s.OW,4)[...,2::-1].copy()
cod=lambda d:np.clip((d+.1)*50000+.5,0,65535).astype(np.uint16)
