import pickle,numpy as np,json,struct,ctypes
from scipy.spatial import cKDTree as KD
from scipy.ndimage import gaussian_filter1d as G1
fib,beads=pickle.load(open(__import__('sys').argv[1] if len(__import__('sys').argv)>1 else 'exp.pkl','rb')); St,A,gm,ga=pickle.load(open('st.pkl','rb'))
L=ctypes.CDLL('./st.so'); fp=np.ctypeslib.ndpointer(np.float32,flags='C'); L.splat.argtypes=[ctypes.c_int,fp,fp,fp]
o=np.zeros((1280,720,3),np.float32); L.splat(len(gm),gm,ga,o); import cv2
bg=cv2.resize(o,(40,72),interpolation=cv2.INTER_AREA)[...,::-1]   # RGB
hcs=np.array([f['hc'] if f['hc'] is not None else [np.nan]*3 for f in fib]); ok=np.isfinite(hcs).all(1); cen=np.array([f['P'].mean(0) for f in fib]); K=KD(cen[ok])
for i,f in enumerate(fib):
    if not ok[i]: f['hc']=np.median(hcs[ok][K.query(cen[i],k=5)[1]],0)
X=np.concatenate([f['P'] for f in fib]); lf=np.concatenate([np.log(f['f']) for f in fib]); KF=KD(X); TX=np.concatenate([np.gradient(f['P'],axis=0) for f in fib]); TX/=np.maximum(1e-6,np.hypot(*TX.T))[:,None]
g=np.mgrid[0:1281:40,0:721:40].reshape(2,-1).T[:,::-1].astype(float); gq=np.median(lf[KF.query(g,k=60)[1]],1).reshape(33,19); gq=cv2.GaussianBlur(gq.astype(np.float32),(0,0),1.2)
def Q(p):
    s=np.concatenate([cv2.remap(gq,(np.clip(k[:,0],0,720)/40).astype(np.float32)[None],(np.clip(k[:,1],0,1280)/40).astype(np.float32)[None],cv2.INTER_LINEAR)[0] for k in np.array_split(p,len(p)//20000+1)]); return np.clip(np.exp(s)/6.5,.2,3)**.75
def ext(P):   # prolongar lo que sale por la derecha o por abajo: en una pantalla de otra proporción la escena continúa
    k=min(len(P)-1,8); t=P[-1]-P[-1-k]; t=t/np.hypot(*t); r=P[-1,0]>706; b=P[-1,1]>1264
    if not(r or b) or (r and t[0]<.15) or (b and not r and t[1]<.15): return None
    d=np.cumsum(14*1.28**np.arange(15)); d=d[d<(2300 if r else 900)]; return P[-1]+t*d[:,None],d
fx=[];f8=[];fi=[0];fw=[];fc=[]
for f in fib:
    P,w,maj,mi,an=f['P'],f['w'],f['maj'],f['mi'],f['an']; e=ext(P); q=Q(P)
    if e: 
        E,d=e; sl=np.clip((f['f'][-1]-f['f'][max(0,len(P)-12)])/max(30,3*4*min(11,len(P)-1)),.002,.022); fe=np.minimum(f['f'][-1]+sl*d,f['f'][-1]*3.2); dd=np.diff(np.r_[0,d]); w=np.r_[w,w[-1]+np.cumsum(dd/fe)]; k=np.sqrt(fe/f['f'][-1]); P=np.r_[P,E]; maj=np.r_[maj,maj[-1]*k]; mi=np.r_[mi,mi[-1]*k]; an=np.r_[an,np.full(len(E),an[-1])]; q=np.r_[q,q[-1]*k]
    fx.append(P); fw.append(w); f8.append(np.c_[np.clip(maj*12,1,255),np.clip(mi*12,1,255),(an/np.pi%1)*255,np.clip(q*64,1,255)]); fi.append(fi[-1]+len(P)); fc.append(f['hc'][::-1]*255)
B=np.array(beads); BC=B[:,9:12][:,::-1]; BC=BC/BC.max(1,keepdims=True)
# el anillo alrededor del núcleo está algo lavado por la compresión del vídeo: se recupera la saturación
mn_=BC.min(1,keepdims=True); BC=np.clip((BC-mn_*.5)/(1-mn_*.5),0,1); print('color medio',BC.mean(0))
W0=np.array([f['w'][-1] for f in fib]); wf=W0[B[:,0].astype(int)]; a=np.clip(-B[:,1]/B[:,2],0,150); b=np.clip((wf-B[:,1])/B[:,2],0,150); life=np.clip((B[:,6]-B[:,5]+8)/np.maximum(8,b-a),0,1); keep=(np.arange(len(B))*.61803+.3)%1<life; print('fijas',keep.sum()); syn=B[:,6]>150.5; tt=np.c_[np.clip(B[:,5],0,150),np.clip(B[:,6],0,150),np.where(syn,2,keep*1)]
# trazos: menos puntos, misma energía (suma de gaussianas -> cinta)
sx=[];sc=[];si=[0];ss=[]
def simp(p,a,s):
    n=len(p); st=max(1,int(round(max(3.2,2.2*s)/max(.5,np.hypot(*np.diff(p,axis=0).T).mean())))); i=np.unique(np.r_[np.arange(0,n,st),n-1]); a=G1(a,st*.45,axis=0,mode='nearest') if n>4 else a; return p[i],a[i]
amax=0
for (p,s),a in zip(St,A):
    h=np.hypot(*np.diff(p,axis=0).T).mean(); a=a*(s*2.5066/h); 
    if a.max()<.006: continue
    p=p.astype(float)
    if (p[0,0]>706 or p[0,1]>1264) and not(p[-1,0]>706 or p[-1,1]>1264): p=p[::-1]; a=a[::-1]
    P,a2=simp(p,a,s); e=ext(P)
    if e and s<4:
        vv=P[-1]-P[max(0,len(P)-8)]; vv=vv/max(1e-6,np.hypot(*vv)); tf=TX[KF.query(P[-1],k=12)[1]]; e=e if (tf@vv).mean()>.985 else None
    if e and s<4 and len(p)*h>28: E,d=e; P=np.r_[P,E]; a2=np.r_[a2,np.repeat(a2[-4:].mean(0)[None],len(E),0)]
    if s>=4 and (P[-1,0]>700 or P[-1,1]>1258):
        tf=TX[KF.query(P[-1],k=12)[1]].mean(0); tf/=np.hypot(*tf); d=np.linspace(30,420,9); P=np.r_[P,P[-1]+tf*d[:,None]]; a2=np.r_[a2,a2[-1]*((1-d/430)**1.6)[:,None]]
    t0=P[0]-P[1]; t0=t0/max(1e-6,np.hypot(*t0)); t1=P[-1]-P[-2]; t1=t1/max(1e-6,np.hypot(*t1)); g=np.array([2.1,1.2,.5]); k0=np.array([.03,.22,.55])[:,None]*a2[0]; k1=(np.array([.03,.22,.55])[:,None]*a2[-1])[::-1]
    a2=np.r_[k0,a2,k1]; a2[3]*=.8; a2[-4]*=.8; P=np.r_[P[0]+t0*g[:,None]*s,P,P[-1]+t1*g[::-1][:,None]*s]
    sx.append(P); sc.append(a2[:,::-1]); si.append(si[-1]+len(P)); ss.append(s); amax=max(amax,a2.max())
AM=4.0; C=np.concatenate(sc); C8=np.round(np.sqrt(np.clip(C/AM,0,1))*255).astype(np.uint8); SX=np.concatenate(sx)
fa=np.array([np.percentile(f['maj'],80) for f in fib])[B[:,0].astype(int)]; fb=np.array([np.percentile(f['mi'],80) for f in fib])[B[:,0].astype(int)]
asp=fa*B[:,3]/(fb*B[:,7]); B[:,7]=np.minimum(B[:,7],6.5/fb); B[:,3]=np.where(asp<2.2,np.minimum(B[:,3],8/fa),B[:,3])
arr=[('bg',np.float32(bg)),('sx',np.round(SX*8).astype(np.int16)),('si',np.int32(si)),('fi',np.int32(fi)),('fw',np.float32(np.concatenate(fw))),('b',np.float32(np.c_[B[:,1],B[:,2]])),('ss',np.uint8(np.round(np.array(ss)*20))),('sc',C8),('sq',np.uint8(np.clip(Q(SX)*64,1,255))),('fx',np.round(np.concatenate(fx)*8).astype(np.int16)),('f8',np.round(np.concatenate(f8)).astype(np.uint8)),('fc',np.uint8(np.round(fc))),('bf',np.uint16(B[:,0])),('bs',np.uint8(np.clip(np.c_[B[:,3]*64,B[:,7]*64,B[:,8]/np.pi*255],1,255))),('ba',np.uint8(B[:,4])),('bt',np.uint8(tt)),('bc',np.uint8(np.round(BC*255))),('fl',np.float32(W0))]
hd={};blob=b''
for k,a in arr: 
    while len(blob)%4: blob+=b'\0'
    hd[k]=[a.dtype.name,len(blob),a.size]; blob+=a.tobytes()
hd['bgw']=40; hd['bgh']=72; hd['am']=AM; j=json.dumps(hd).encode(); j+=b' '*((-len(j)-4)%4); open('/home/claude/visuales-fiesta/v2/techotree.bin','wb').write(struct.pack('<I',len(j))+j+blob); print('trazos',len(ss),'puntos',len(SX),'fibras',len(fib),'cuentas',len(B),'amax',amax,'KB',(len(blob)+len(j))//1024)
