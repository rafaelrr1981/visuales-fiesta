# el cuerpo de MakeHuman (CC0): malla, formas y pesos
import numpy as np,json,gzip,os,ctypes,cv2
R='/tmp/anny/w/'
def obj():
    V=[];F=[];G=[];g=''; gn={}
    for l in open(R+'3dobjs/base.obj'):
        if l[:2]=='v ': V.append([float(x) for x in l.split()[1:4]])
        elif l[:2]=='g ': g=l.split()[1]
        elif l[:2]=='f ': F.append([int(x.split('/')[0])-1 for x in l.split()[1:]]); G.append(gn.setdefault(g,len(gn)))
    return np.array(V,np.float64),F,np.array(G),gn
def objetivo(n):
    f=R+'targets/macrodetails/'+n+'.target.gz'
    if not os.path.exists(f): f=R+'targets/'+n+'.target.gz'
    I=[];D=[]
    for l in gzip.open(f,'rt'):
        if l[0]=='#' or not l.strip(): continue
        a=l.split(); I.append(int(a[0])); D.append([float(x) for x in a[1:4]])
    return np.array(I,int),np.array(D,np.float64).reshape(-1,3)
_c={}
def ob(n):
    if n not in _c: _c[n]=objetivo(n)
    return _c[n]
def forma(V,gen=0.,mus=.5,peso=.5,alto=.5,prop=.7,raza=(1,0,0),edad=.5):
    """gen 0 mujer, 1 hombre. Mezcla las formas igual que MakeHuman"""
    V=V.copy()
    def pon(n,w):
        if w>1e-4:
            i,d=ob(n); V[i]+=d*w
    G=[('female',1-gen),('male',gen)]; M=[('minmuscle',max(0,1-2*mus)),('averagemuscle',1-abs(2*mus-1)),('maxmuscle',max(0,2*mus-1))]; P=[('minweight',max(0,1-2*peso)),('averageweight',1-abs(2*peso-1)),('maxweight',max(0,2*peso-1))]; E=[('young',1-max(0,2*edad-1)),('old',max(0,2*edad-1))]
    for g,a in G:
        for e,q in E:
            for r,b in zip(('caucasian','african','asian'),raza): pon(f'{r}-{g}-{e}',a*b*q)
            for m,b in M:
                for p,c in P:
                    pon(f'universal-{g}-{e}-{m}-{p}',a*b*c*q)
                    if e=='young':
                        h=abs(2*alto-1); pon(f'height/{g}-{e}-{m}-{p}-'+('maxheight' if alto>.5 else 'minheight'),a*b*c*h*q); h=abs(2*prop-1); pon(f'proportions/{g}-{e}-{m}-{p}-'+('idealproportions' if prop>.5 else 'uncommonproportions'),a*b*c*h*q)
    return V
def tri(F): return np.array([t for f in F for t in ([[f[0],f[1],f[2]],[f[0],f[2],f[3]]] if len(f)==4 else [f])],np.int32)
def normales(V,T):
    n=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); N=np.zeros_like(V)
    for k in range(3): np.add.at(N,T[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
SO=ctypes.CDLL('/tmp/gente/ras.so'); _p=lambda a:a.ctypes.data_as(ctypes.c_void_p)
def pinta(P,W=300,H=600,giro=0,esc=None,cen=None,fondo=.08):
    """P: lista de (V,T,color). Vista de frente girada"""
    z=np.full((H,W),-1e9,np.float32); I=np.full((H,W,3),fondo,np.float32); a=np.radians(giro); M=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]); A=np.vstack([p[0] for p in P]); 
    if cen is None: cen=(A.min(0)+A.max(0))/2
    if esc is None: esc=H*.94/(A[:,1].max()-A[:,1].min())
    for V,T,C in P:
        Q=(V-cen)@M.T; N=(normales(V,T)@M.T).astype(np.float32); S=np.stack([W/2+Q[:,0]*esc,H/2-Q[:,1]*esc,Q[:,2]],1).astype(np.float32); C=np.broadcast_to(np.asarray(C,np.float32),V.shape).astype(np.float32).copy(); T=np.ascontiguousarray(T,np.int32); SO.ras(W,H,_p(z),_p(I),len(T),_p(T),_p(S),_p(N),_p(C))
    return (np.clip(I[...,::-1],0,1)**(1/2.2)*255).astype(np.uint8)
