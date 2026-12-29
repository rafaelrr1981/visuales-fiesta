# Pinta la malla que dejó prueba.mjs encima de su fotograma, en gris y con luz de lado, para mirar si encaja. python3 pinta.py <carpeta de vídeos> <salida de prueba.mjs> <imagen.jpg> [filtro]
import sys,os,re,gzip,struct,json,numpy as np,cv2
vid,sal,out=sys.argv[1:4]; fil=sys.argv[4] if len(sys.argv)>4 else ''
b=gzip.open(os.path.join(os.path.dirname(__file__),'../../lib/head/gnm.bin.gz')).read(); n=struct.unpack('<I',b[:4])[0]; S=json.loads(b[4:4+n])['S']; g=lambda k: np.frombuffer(b,S[k][1],S[k][2],4+n+S[k][0])
I=g('orig')[g('idx')].reshape(-1,3).astype(int); R={}
def cuadro(v,i):
    c=cv2.VideoCapture(os.path.join(vid,v+'.mp4')); c.set(cv2.CAP_PROP_POS_FRAMES,i); return c.read()[1]
for f in sorted(os.listdir(sal),key=lambda s:(s.split('-')[0],int(re.findall(r'-(\d+)\.bin',s)[0]) if s.endswith('.bin') else 0,s)):
    m=re.match(r'(.+)-(mp|glr)-(\d+)\.bin',f)
    if not m or fil not in f: continue
    v,t,i=m[1],m[2],int(m[3]); im=cuadro(v,i); a=np.fromfile(os.path.join(sal,f),np.float32); P=a[3:].reshape(-1,3); x=np.stack([a[0]*P[:,0]/-P[:,2]+a[1],a[2]-a[0]*P[:,1]/-P[:,2]],1)
    lo,hi=x.min(0),x.max(0); c=(lo+hi)/2; s=(hi-lo).max()*1.12; k=520/s; M=np.float32([[k,0,260-c[0]*k],[0,k,260-c[1]*k]]); im=cv2.warpAffine(im,M,(520,520),flags=cv2.INTER_CUBIC,borderValue=(40,40,40)); x=x*k+260-c*k
    A,B,C=P[I[:,0]],P[I[:,1]],P[I[:,2]]; N=np.cross(B-A,C-A); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12; z=(A+B+C)[:,2]/3; vis=(N*(-(A+B+C)/3)).sum(1)>0; o=np.argsort(z); L=np.array([-.6,.45,.65]); L/=np.linalg.norm(L); L2=np.array([.85,.2,.1]); L2/=np.linalg.norm(L2); capa=im.copy()
    for j in o:
        if not vis[j]: continue
        d=.12+.75*max(0,N[j]@L); e=.55*max(0,N[j]@L2); col=(255*(d*.92+e),255*(d*.95+e*.75),255*(d+e*.45)); cv2.fillConvexPoly(capa,np.round(x[I[j]]*16).astype(np.int32),tuple(float(min(255,q)) for q in col),cv2.LINE_AA,4)
    cv2.putText(capa,t,(10,28),0,.8,(80,255,255),2); R.setdefault((v,i),[im]).append(capa)
F=[np.hstack(r) for _,r in sorted(R.items())]; h=[np.hstack(F[i:i+2]) if i+1<len(F) else np.hstack([F[i],np.zeros_like(F[i])]) for i in range(0,len(F),2)]; cv2.imwrite(out,np.vstack(h),[1,88])
