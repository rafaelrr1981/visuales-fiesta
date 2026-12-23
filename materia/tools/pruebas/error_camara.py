import numpy as np,sys
L=np.loadtxt(sys.argv[1]); G=np.loadtxt(sys.argv[2])
fr=L[:,1].astype(int); A=L[:,2:5]; B=G[fr,:3]
def sim(a,b):
    ma,mb=a.mean(0),b.mean(0); x,y=a-ma,b-mb; U,S,V=np.linalg.svd(y.T@x/len(a)); D=np.eye(3); D[2,2]=np.sign(np.linalg.det(U@V)); R=U@D@V; s=np.trace(np.diag(S)@D)/(x**2).sum()*len(a); return s,R,mb-s*R@ma
s,R,t=sim(A,B); e=np.linalg.norm((s*(R@A.T).T+t)-B,axis=1); lon=np.linalg.norm(np.diff(B,axis=0),axis=1).sum()
print(f'claves {len(L)}  error medio {e.mean():.4f}  máx {e.max():.4f}  recorrido {lon:.2f}  → {100*e.mean()/lon:.3f} %')
