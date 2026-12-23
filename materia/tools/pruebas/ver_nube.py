# dibuja un .mat desde varios sitios de su recorrido
import numpy as np,cv2,sys,json,struct
b=open(sys.argv[1],'rb').read(); l=struct.unpack('<I',b[4:8])[0]; c=json.loads(b[8:8+l]); n=c['n']; o=8+l; P=np.frombuffer(b,'<u2',n*3,o).reshape(-1,3)/65535.*(np.array(c['hi'])-c['lo'])+c['lo']; C=np.frombuffer(b,'u1',n*3,o+n*6).reshape(-1,3)
S=[]; W,H=640,360; f=H/2/np.tan(np.radians(c['fov']/2)); print({k:c[k] for k in ('n','lo','hi','esc','fov','esp')})
def dib(oj,mi):
    z=np.array(mi)-oj; z/=np.linalg.norm(z); x=np.cross(z,[0,1,0]); x/=np.linalg.norm(x); y=np.cross(x,z); q=P-oj; X,Y,Z=q@x,q@y,q@z; k=Z>.02; u=(X[k]/Z[k]*f+W/2).astype(int); v=(-Y[k]/Z[k]*f+H/2).astype(int); g=(u>=0)&(v>=0)&(u<W-1)&(v<H-1); u,v,zz,cc=u[g],v[g],Z[k][g],C[k][g]; r=np.argsort(-zz); I=np.zeros((H,W,3),'u1'); I[:]=(30,24,20)
    for a in (0,1):
        for e in (0,1): pass
    for d in ((1,1),(1,0),(0,1),(0,0)): I[v[r]+d[0],u[r]+d[1]]=cc[r][:,::-1]
    return I
R=np.array(c['ruta'])
for t in (2,20,40,61): S.append(dib(R[t,:3],R[t,3:]))
m=R[32]; d=m[:3]-m[3:]; S.append(dib(m[3:]+d*1.7+np.array([0,.5,0])*np.linalg.norm(d),m[3:])); S.append(dib(m[3:]+np.array([0,1.8,.05])*np.linalg.norm(d),m[3:]))
cv2.imwrite(sys.argv[2],np.vstack([np.hstack(S[:3]),np.hstack(S[3:])]))
