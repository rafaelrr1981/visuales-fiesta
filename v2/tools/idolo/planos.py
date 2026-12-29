# De las cámaras de COLMAP y la superficie a: figura.ply (de pie, alto 1, de frente a +z) y ../../idolo-datos.js (los planos, en claves).
# uso: planos.py cámaras.json superficie.ply profundidades/ fotogramas/ salida.ply [p4.json]   (cortes del vídeo de referencia en S)
import json,sys,numpy as np,trimesh,cv2,os
from scipy.ndimage import gaussian_filter1d
S=[0,322,443,603,916,1015,1119,1273,1380];FPS=30;H=1280
cam,ply,dep,fot,sal=sys.argv[1:6];d=json.load(open(cam));f=d['f'];V={v['i']:v for v in d['V']};FO={}
if len(sys.argv)>6: d4=json.load(open(sys.argv[6]));V.update({v['i']:v for v in d4['V']});FO={v['i']:d4['f'] for v in d4['V']}
R={i:np.array(v['R']).reshape(3,3) for i,v in V.items()};t={i:np.array(v['t']) for i,v in V.items()};O={i:-R[i].T@t[i] for i in V}
m=trimesh.load(ply,process=False);P=np.asarray(m.vertices);N=np.asarray(m.vertex_normals)
# hacia arriba: la dirección a la que son perpendiculares las caras del pedestal (mitad de abajo)
y=P[:,1];ped=(y>np.percentile(y,60))&(np.abs(N[:,1])<.45);u=np.linalg.eigh(N[ped].T@N[ped])[1][:,0];u=u if u[1]<0 else -u
# de frente: la normal de la cara del pedestal que mira a la cámara del fotograma 598
g=O[min(V,key=lambda i:abs(i-598))]-P.mean(0);g-=u*(g@u);g/=np.linalg.norm(g);h=N[ped]-(N[ped]@u)[:,None]*u;h/=np.linalg.norm(h,axis=1)[:,None]+1e-9
for _ in range(8): w=np.exp(-((1-h@g)/.02));g=(h*w[:,None]).sum(0);g/=np.linalg.norm(g)
z=g;x=np.cross(u,z);A=np.stack([x,u,z]);Q=P@A.T;lo=np.percentile(Q[:,1],.03);hi=Q[:,1].max();e=1/(hi-lo);b=Q[Q[:,1]<lo+(hi-lo)*.35]
c=np.array([(np.percentile(b[:,0],.5)+np.percentile(b[:,0],99.5))/2,lo,(np.percentile(b[:,2],.5)+np.percentile(b[:,2],99.5))/2]);q=(Q-c)*e;r=[float(np.abs(np.percentile(q[:,0],[.05,99.95])).max()),float(np.abs(np.percentile(q[:,2],[.05,99.95])).max())]
print('arriba',u.round(3),'frente',g.round(3),'medias anchuras',np.round(r,3),'escala',e)
import re
fin=(lambda b:b.index(b'end_header')+11)(open(ply,'rb').read(4000));nv=len(P);X=np.fromfile(ply,'<f4',nv*6,offset=fin).reshape(-1,6) if b'nx' in open(ply,'rb').read(600) else np.hstack([P,N]).astype('<f4');o3=np.hstack([q,X[:,3:]@A.T]).astype('<f4')
with open(sal,'wb') as o_:
    o_.write(f"ply\nformat binary_little_endian 1.0\nelement vertex {nv}\n".encode()+b''.join(f'property float {c_}\n'.encode() for c_ in ('x','y','z','nx','ny','nz'))+f"element face {len(m.faces)}\nproperty list uchar int vertex_indices\nend_header\n".encode());o3.tofile(o_);a_=np.zeros(len(m.faces),dtype=[('c','u1'),('v','<i4',3)]);a_['c']=3;a_['v']=m.faces;a_.tofile(o_)
np.savez(sal[:-4]+'.npz',A=A,c=c,e=e)
fig=lambda X:(X@A.T-c)*e
from scipy.spatial import cKDTree
pts=q[::7];PL=[]
EST=[[0,.05,.1,.14,.18,.22,.28,.35,.45],[.24,.27,.32,.42,.62,.86],[.92,.95,1],[1,1],[1,1],[1,1],[1,1],[.95,.62,.34,.18,.06,0,0]]
fov=2*np.arctan(H/2/f)
for a,b_ in zip(S,S[1:]):
    I=[i for i in sorted(V) if a<=i<b_]
    if not I: PL.append(None);continue
    T=[];Zc=[];Zf=[]
    for i in I:
        o=fig(O[i]);M=R[i]@A.T;fw,rt,up=M[2],M[0],-M[1];ff=FO.get(i,f);X=pts-o;z=X@fw;xx=X@rt/z*ff;yy=X@up/z*ff;ve=(z>.02)&(abs(xx)<360)&(abs(yy)<640)
        # lo que se ve de verdad: el punto más cercano de cada casilla de 24 píxeles
        kx=((xx[ve]+360)//24).astype(int);ky=((yy[ve]+640)//24).astype(int);zz=z[ve];k=ky*30+kx;mi=np.full(54*30,1e9);np.minimum.at(mi,k,zz);ce=mi.reshape(54,30)[10:44,5:25];ce=ce[ce<1e8];Zc.append(np.median(ce) if len(ce) else np.nan)
        # el foco: a qué distancia hay más detalle fino
        im=cv2.imread(os.path.join(fot,f'{i+1:04d}.jpg'),0).astype(np.float32);l=np.abs(im-cv2.GaussianBlur(im,(0,0),1.2));l=cv2.resize(l,(30,54),interpolation=cv2.INTER_AREA)[::-1].ravel();ok=mi<1e8;B=np.linspace(np.percentile(mi[ok],3),np.percentile(mi[ok],97),7);n=np.array([np.percentile(l[ok][(mi[ok]>=p0)&(mi[ok]<=p1)],80) if ((mi[ok]>=p0)&(mi[ok]<=p1)).sum()>12 else 0 for p0,p1 in zip(B,B[1:])]);Zf.append((((B[:-1]+B[1:])/2)*n**3).sum()/(n**3).sum())
        T.append((o,fw,up,H/ff))
    su=lambda v,s: gaussian_filter1d(np.asarray(v,float),s,axis=0,mode='nearest')
    Zc=su(np.interp(range(len(Zc)),np.flatnonzero(~np.isnan(Zc)),np.array(Zc)[~np.isnan(Zc)]),2.5);Zf=su(Zf,3);tt=np.array([(i-a)/(b_-a) for i in I]);F=[]
    for (o,fw,up,ta),zc,zf in zip(T,Zc,Zf):
        p=o+fw*zc;dd=-fw;az=np.degrees(np.arctan2(dd[0],dd[2]));el=np.degrees(np.arcsin(dd[1]));r0=np.cross([0,1,0],dd);r0/=np.linalg.norm(r0);u0=np.cross(dd,r0);gi=np.degrees(np.arctan2(-(up@r0),up@u0));F.append([p[0]/r[0],p[1],p[2]/r[1],az,el,zc*ta,gi,zf/zc])
    F=np.array(F);F[:,3]=np.degrees(np.unwrap(np.radians(F[:,3])));n=max(5,int(round((b_-a)/FPS*1.1))+1);K=[]
    for k in range(n):
        u_=k/(n-1);j=len(PL);w=np.exp(-((tt-u_)*(b_-a)/FPS/.22)**2);X=np.stack([np.ones(len(tt)),tt-u_],1);G=X.T*w;v=np.linalg.lstsq(G@X+np.eye(2)*1e-9,G@F,rcond=None)[0][0]
        es=np.interp(u_,np.linspace(0,1,len(EST[j])),EST[j]);K.append([*[round(float(q_),4) for q_ in v[:3]],round(float(v[3]),2),round(float(v[4]),2),round(float(v[5]),4),round(float(v[6]),2),round(float(1.0 if j==3 else v[7]),3),[.5,1.,.5,.8,1,1,1,.5][j],round(float(es),3)])
    PL.append(dict(s=round((b_-a)/FPS,3),k=K));print(len(PL),'rumbo',F[0,3].round(),F[-1,3].round(),'altura',F[0,4].round(),F[-1,4].round(),'encuadre',F[0,5].round(2),F[-1,5].round(2),'giro',F[:,6].min().round(1),F[:,6].max().round(1),'foco',F[0,7].round(2),F[-1,7].round(2),'claves',n)
if any(p is None for p in PL): print('faltan planos',[i+1 for i,p in enumerate(PL) if p is None]);PL=[p or PL[1] for p in PL]
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../idolo-datos.js'),'w').write('// Generado por tools/idolo/planos.py: no se edita a mano. Solo números: ninguna imagen ni forma del vídeo.\nexport const PLANOS_DATOS = '+json.dumps(dict(fov=round(float(np.degrees(fov)),3),r=[round(x,4) for x in r],planos=PL),separators=(',',':'))+';\n')
