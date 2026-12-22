# el bosque: grano más fino cuanto más cerca del camino que recorre la cámara (el tamaño de cada grano va en un byte más: 80 = normal)
exec(open('empaca.py').read().split('N=500000')[0]); N=500000
n,nom,f,esc,ojo,mira,fov=C[1]; M=carga(1); M=M[f(M)]; print(len(M))
z=np.clip(M[:,2],ojo[2]-7,ojo[2]+1.5); d=np.sqrt((M[:,0]-ojo[0])**2+(M[:,1]-ojo[1])**2+(M[:,2]-z)**2)
niv=np.round(np.log2(np.clip(d/9,.16,2.2))*3).astype(int); rel=2.**(niv/3)
def parte(b):
    S=[]
    for l in np.unique(niv): i=np.nonzero(niv==l)[0]; c=b*2.**(l/3); k=np.floor(M[i,:3]/c).astype(np.int64); h=(k[:,0]*73856093)^(k[:,1]*19349663)^(k[:,2]*83492791); _,u=np.unique(h,return_index=True); S.append(i[u])
    return np.concatenate(S)
M=M[(o:=rng.permutation(len(M)))]; niv=niv[o]; rel=rel[o]; a,b=.01,.3
for _ in range(9):
    c=(a*b)**.5; k=len(parte(c)); a,b=(c,b) if k>N else (a,c); print(round(c,4),k)
s=parte(b*.985); s=s[rng.permutation(len(s))[:N]]; esp=b; M=M[s]; rel=rel[s]; print(len(M),np.percentile(rel,[1,25,50,75,99]))
lo,hi=M[:,:3].min(0),M[:,:3].max(0); q=np.round((M[:,:3]-lo)/(hi-lo)*65535).astype('<u2'); col=np.round(np.clip(M[:,3:6],0,1)*255).astype('u1'); m=M[:,6:9]; m=m/np.abs(m).sum(1,keepdims=True); neg=m[:,2]<0; ox=np.where(neg,(1-np.abs(m[:,1]))*np.sign(m[:,0]+1e-9),m[:,0]); oy=np.where(neg,(1-np.abs(m[:,0]))*np.sign(m[:,1]+1e-9),m[:,1]); o=np.round(np.c_[ox,oy]*127).astype('i1'); t=np.clip(np.round(rel*80),1,255).astype('u1')
j=json.dumps(dict(n=len(M),nombre=nom,lo=lo.tolist(),hi=hi.tolist(),esc=esc,ojo=ojo,mira=mira,fov=fov,esp=round(float(esp),5),tam=1),ensure_ascii=False).encode(); j+=b' '*((-len(j)-8)%4)
open(O+n+'.mat','wb').write(b'LFM1'+struct.pack('<I',len(j))+j+q.tobytes()+col.tobytes()+o.tobytes()+t.tobytes())
