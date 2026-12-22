import json,gzip,numpy as np,cv2
m=json.load(open('/tmp/gnm/s/public/gnm_v4_meta.json')); b=gzip.open('/tmp/gnm/s/public/gnm_v4_openxr.bin.gz').read(); S=m['sections']
def sec(k,dt): s=S[k]; return np.frombuffer(b,dt,s['byteLength']//np.dtype(dt).itemsize,s['offset'])
V=sec('templateVertices','<f4').reshape(-1,3); nv=len(V); TS=sec('skinTriangles','<u2').reshape(-1,3); TI=sec('innerTriangles','<u2').reshape(-1,3); TC=sec('corneaTriangles','<u2').reshape(-1,3); part=sec('partIds','u1'); W=sec('skinningWeights','<f4').reshape(-1,4) if S['skinningWeights']['byteLength']==nv*16 else None; J=sec('templateJointPositions','<f4').reshape(4,3)
def sparse(p,n):
    sc=sec(p+'Scales','<f4'); ct=sec(p+'Counts','<u4'); ix=sec(p+'Indices','<u2'); d=sec(p+'Deltas','<i2').reshape(-1,3); o=0; R=[]
    for k in range(n): c=int(ct[k]); R.append((ix[o:o+c].copy(),d[o:o+c]*sc[k])); o+=c
    return R
ID=sparse('id',m['numIdentity']); EX=sparse('expr',m['numExpression']); LT=sec('lmkTemplate','<f4').reshape(68,3); LB=sec('lmkIdBasis','<f4').reshape(-1,68,3)
def malla(id={},ex={}):
    P=V.copy()
    for k,v in id.items(): i,d=ID[k]; np.add.at(P,i,d*v)
    for k,v in ex.items(): i,d=EX[m['expressionNames'].index(k) if isinstance(k,str) else k]; np.add.at(P,i,d*v)
    return P
def pinta(P,T,yaw=0,pitch=0,W_=420,H_=520,col=None,c=None,s=None):
    a,p=np.radians(yaw),np.radians(pitch); R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); R=np.array([[1,0,0],[0,np.cos(p),-np.sin(p)],[0,np.sin(p),np.cos(p)]])@R
    c=P.mean(0) if c is None else c; Q=(P-c)@R.T; s=s or H_*.9/np.ptp(P[:,1]); X=Q[:,0]*s+W_/2; Y=H_/2-Q[:,1]*s; tri=Q[T]; n=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12; vis=n[:,2]>0; z=tri[:,:,2].mean(1); L=np.array([-.4,.5,.75]); L/=np.linalg.norm(L); sh=np.clip(n@L,0,1)*.8+.15; im=np.zeros((H_,W_,3),'uint8'); o=np.argsort(z); o=o[vis[o]]; XY=np.stack([X,Y],1)
    base=np.array([200,205,215.]) if col is None else None
    for t in o: cc=(base if col is None else col[t])*sh[t]; cv2.fillConvexPoly(im,np.round(XY[T[t]]*16).astype('int32'),cc.tolist(),cv2.LINE_AA,4)
    return im
