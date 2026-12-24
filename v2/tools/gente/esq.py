# el esqueleto (28 huesos): el de MakeHuman para juegos con los dedos agrupados (pulgar, dedos, puntas), y el paso de las rotaciones SMPL de AIST++ a él
import numpy as np,json
from mh import R as RUTA,obj
_r=json.load(open(RUTA+'rigs/standard/rig.game_engine.json')); _r=_r.get('bones',_r); _w=json.load(open(RUTA+'rigs/standard/weights.game_engine.json'))['weights']; _vg=json.load(open(RUTA+'mesh_metadata/basemesh_vertex_groups.json'))
HB=['pelvis','spine_01','spine_02','spine_03','neck_01','head','clavicle_l','upperarm_l','lowerarm_l','hand_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r','pul_l','ded_l','pun_l','pul_r','ded_r','pun_r']
PA=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20,9,9,23,13,13,26]
SMPL=[0,3,6,9,12,15,13,16,18,20,14,17,19,21,1,4,7,10,2,5,8,11]   # articulación SMPL de cada hueso
def _cubo(V,n): i=[j for a,b in _vg[n] for j in range(a,b+1)]; return V[i].mean(0)
def _pt(V,b,e): d=_r[b][e]; return _cubo(V,d['cube_name'])
def cabezas(V):
    """dónde nace y dónde acaba cada hueso en el cuerpo V"""
    H=[];C=[]
    for b in HB[:22]: H.append(_pt(V,b,'head')); C.append(_pt(V,b,'tail'))
    for s in 'lr':
        H.append(_pt(V,'thumb_01_'+s,'head')); C.append(_pt(V,'thumb_03_'+s,'tail')); D=['index','middle','ring','pinky']
        H.append(np.mean([_pt(V,f'{d}_01_{s}','head') for d in D],0)); C.append(np.mean([_pt(V,f'{d}_02_{s}','head') for d in D],0)); H.append(C[-1]); C.append(np.mean([_pt(V,f'{d}_03_{s}','tail') for d in D],0))
    return np.array(H),np.array(C)
def pesos(n):
    W=np.zeros((n,30))
    def suma(b,k):
        for i,w in _w.get(b,[]): W[i,k]+=w
    for k,b in enumerate(HB[:22]): suma(b,k)
    suma('Root',0)
    for s,a in (('l',22),('r',25)):
        for q in '123': suma(f'thumb_0{q}_{s}',a)
        for d in ('index','middle','ring','pinky'): suma(f'{d}_01_{s}',a+1); suma(f'{d}_02_{s}',a+2); suma(f'{d}_03_{s}',a+2)
    return W
def rod(v):
    """vector de giro → matriz (…,3)→(…,3,3)"""
    t=np.linalg.norm(v,axis=-1,keepdims=True); k=v/np.maximum(t,1e-9); s=np.sin(t)[...,None]; c=np.cos(t)[...,None]; K=np.zeros(v.shape[:-1]+(3,3)); K[...,0,1]=-k[...,2]; K[...,0,2]=k[...,1]; K[...,1,0]=k[...,2]; K[...,1,2]=-k[...,0]; K[...,2,0]=-k[...,1]; K[...,2,1]=k[...,0]
    return np.eye(3)+s*K+(1-c)*(K@K)
def lleva(a,b):
    """giro mínimo que lleva la dirección a a la b"""
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); x=np.cross(a,b); s=np.linalg.norm(x); return rod(x/max(s,1e-9)*np.arctan2(s,a@b))
def marco(d,n): d=d/np.linalg.norm(d); n=n-d*(n@d); n/=np.linalg.norm(n); return np.stack([d,n,np.cross(d,n)],1)
# direcciones de los huesos en la postura de reposo de los datos: brazos en cruz y piernas casi rectas (medidas de un cuerpo medio)
REP={'clavicle':(.091,.030,-.009),'upperarm':(.260,-.013,-.028),'lowerarm':(.249,.009,-.001),'thigh':(.034,-.375,-.005),'calf':(-.014,-.398,-.044)}
def ajuste(H,C):
    """A[b]: del reposo de este cuerpo al reposo de los datos"""
    A=np.tile(np.eye(3),(28,1,1))
    for s,sg in (('l',1),('r',-1)):
        m=np.array([sg,1,1.]); q={k:np.array(v)*m for k,v in REP.items()}; ix=lambda n:HB.index(n+'_'+s)
        for n in ('upperarm','thigh','calf'): A[ix(n)]=lleva((C-H)[ix(n)],q[n])
        h=ix('hand'); f=ix('ded'); t=ix('pul'); d=H[f]-H[h]; ind=H[t]-H[h]; pal=np.cross(d,ind)*sg   # normal de la palma: apunta hacia abajo en cruz
        Mh=marco(d,pal); Md=marco(np.array([sg,-.03,0]),np.array([0,-1.,0]))
        if (np.linalg.det(Mh)*np.linalg.det(Md))<0: Mh[:,2]*=-1
        A[h]=Md@Mh.T; A[t]=A[f]=A[ix('pun')]=A[h]; e=ix('lowerarm'); L=lleva((C-H)[e],q['lowerarm']); T=A[h]@L.T   # el antebrazo se lleva la mitad del giro de la muñeca
        ax=q['lowerarm']/np.linalg.norm(q['lowerarm']); w=np.array([T[2,1]-T[1,2],T[0,2]-T[2,0],T[1,0]-T[0,1]]); a=2*np.arctan2(w@ax/2/np.sqrt(max(1e-9,(1+np.trace(T))/1))*1, np.sqrt(max(1e-9,1+np.trace(T)))/1) if 1+np.trace(T)>1e-6 else np.pi; A[e]=rod(ax*a*.5)@L
    return A
def global_(poses,A):
    """poses SMPL (n,24,3) → giros globales de nuestros huesos (n,28,3,3), listos para la piel (reposo = cuerpo sin mover)"""
    n=len(poses); L=rod(poses); P24=[-1,0,0,0,1,2,3,4,5,6,7,8,9,9,9,12,13,14,16,17,18,19,20,21]; G=np.zeros((n,24,3,3)); G[:,0]=L[:,0]
    for j in range(1,24): G[:,j]=G[:,P24[j]]@L[:,j]
    O=np.zeros((n,28,3,3)); O[:,:22]=G[:,SMPL]; O[:,22:25]=G[:,20:21]; O[:,25:28]=G[:,21:22]
    return O@A[None]
def fk(G,raiz,H):
    """posición de cada hueso. raiz: dónde está la pelvis"""
    P=np.zeros(G.shape[:2]+(3,)); P[:,0]=raiz
    for b in range(1,28): p=PA[b]; P[:,b]=P[:,p]+(G[:,p]@(H[b]-H[p])[None,:,None])[...,0]
    return P
def piel(V,W,H,G,P):
    """un fotograma: V piel en reposo → en la postura"""
    I=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,I,1); w=w/w.sum(1,keepdims=True); o=np.zeros_like(V)
    for k in range(4): b=I[:,k]; o+=w[:,k:k+1]*((G[b]@(V-H[b])[...,None])[...,0]+P[b])
    return o
