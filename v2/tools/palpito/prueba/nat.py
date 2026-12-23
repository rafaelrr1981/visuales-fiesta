# el motor en C sin navegador: rife + mapas + película
import ctypes,cv2,numpy as np,glob,sys,time,os,onnxruntime as ort
SO=ctypes.CDLL(os.environ.get('SO','/tmp/us/pal.so')); 
for n,t in (('foto',np.uint8),('hondo',np.float32),('flujo',np.float32)): getattr(SO,n).restype=ctypes.c_void_p
for n in ('lacurva','lalut','sald','sall','sala','da','db','la','lb','fc','mc','losmandos'): getattr(SO,n).restype=ctypes.c_void_p
SO.compone.argtypes=[ctypes.c_float,ctypes.c_float,ctypes.c_int]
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
class Motor:
    def __init__(s,W,H,D,F,M):
        s.W,s.H,s.D,s.F,s.M=W,H,D,F,M; s.dh,s.dw=D.shape[1:]; s.fh,s.fw=F.shape[1:3]; assert SO.abre(W,H,s.dw,s.dh,s.fw,s.fh); N=W*H; lo,hi=np.percentile(D,[.5,99.6]); s.dn=np.clip((D-lo)/(hi-lo),0,1.1).astype(np.float32); h,_=np.histogram(np.clip(s.dn,0,1),1024,(0,1)); c=np.cumsum(np.minimum(h,h.sum()/1024*3.2)); c=c/c[-1]; x=np.linspace(0,1,1025); ve(SO.lacurva(),1025,np.float32)[:]=.3*x+.7*np.r_[0,c]; ve(SO.lalut(),1025*4,np.float32)[:]=lut().ravel(); s.mandos()
    def mandos(s,**k):
        P=dict(onda=1.15,kr=.058,ks=.17,neon=1,rel=1.1,humo=1,halo=1,som=1,luz=1); P.update(k); ve(SO.losmandos(),9,np.float32)[:]=[P[q] for q in ('onda','kr','ks','neon','rel','humo','halo','som','luz')]
    def mapa(s,FR,i):
        n=len(FR); hay=0
        for k in range(5):
            j=i+k-2
            if 0<=j<n: ve(SO.foto(k),s.W*s.H*4,np.uint8)[:]=cv2.cvtColor(FR[j],cv2.COLOR_BGR2RGBA).ravel(); ve(SO.hondo(k),s.dw*s.dh,np.float32)[:]=s.dn[j].ravel(); hay|=1<<k
            if k<4 and 0<=j<n-1: ve(SO.flujo(k),s.fw*s.fh*4,np.float32)[:]=s.F[j].ravel()
        SO.mapa(hay); return ve(SO.sald(),s.W*s.H,np.uint16).copy(),ve(SO.sall(),s.W*s.H,np.int8).copy()
    def compone(s,A,B,i,u,T):
        N=s.W*s.H; ve(SO.da(),N,np.uint16)[:]=A[0]; ve(SO.la(),N,np.int8)[:]=A[1]
        if B is not None and u>0: ve(SO.db(),N,np.uint16)[:]=B[0]; ve(SO.lb(),N,np.int8)[:]=B[1]; ve(SO.fc(),s.fw*s.fh*4,np.float32)[:]=s.F[i].ravel(); ve(SO.mc(),s.fw*s.fh,np.float32)[:]=s.M[i].ravel()
        SO.compone(u,T,int(B is not None and u>0)); return cv2.cvtColor(ve(SO.sala(),N*4,np.uint8).reshape(s.H,s.W,4),cv2.COLOR_RGBA2BGR)
if __name__=='__main__':
    fs=sorted(glob.glob('/tmp/us/g/*.png')); F,M=rife_(fs,448,256,'/tmp/us/rife.npz'); D=np.load('/tmp/us/vdag.npy'); m=Motor(1280,720,D,F,M); a,b=int(sys.argv[1]),int(sys.argv[2]); FR={}
    fr=[cv2.imread(f) if a-3<=k<=b+3 else None for k,f in enumerate(fs)]; mp={}; t=time.time()
    for i in range(a,b+1): mp[i]=m.mapa(fr,i)
    print('mapa',round((time.time()-t)/(b-a+1)*1000),'ms'); 
    if sys.argv[3]=='foto':
        i=a; R=[m.compone(mp[i],None,i,0,T) for T in (0,.2,.4,.6,.8)]; cv2.imwrite('/tmp/us/nat.jpg',np.vstack([np.hstack([fr[i]]+R[:2]),np.hstack(R[2:])]))
    else:
        os.makedirs('/tmp/us/on',exist_ok=True); t=time.time(); n=0
        for k in range(a*2,b*2): i,u=k//2,(k%2)/2; cv2.imwrite('/tmp/us/on/%04d.jpg'%k,m.compone(mp[i],mp.get(i+1),i,u,k/30/3.6),[1,96]); n+=1
        print('compone',round((time.time()-t)/n*1000),'ms')
