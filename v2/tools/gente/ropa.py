# viste los cuerpos: ropa suelta a partir de la malla ajustada de MakeHuman, zapatillas y pelo. Todo son mallas nuestras sobre un cuerpo CC0
from mh import *; from esq import *; import scipy.sparse as sp
V0,F0,GR,GN=obj(); TM={k:tri([f for f,g in zip(F0,GR) if g==GN[k]]) for k in ('body','helper-tights','helper-skirt','helper-l-eye','helper-r-eye')}; W0=pesos(len(V0))
OREJA=np.zeros(len(V0))
for _q in 'lr':
    for _n in ('trans-up',):
        try: _i,_d=objetivo(f'ears/{_q}-ear-{_n}'); _l=np.linalg.norm(_d,axis=1); OREJA[_i[_l>.93*_l.max()]]=1
        except FileNotFoundError: pass
SUAVE=lambda x,a=0.,b=1.:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def ruido(p,s):
    """ruido suave 3D barato, −1..1"""
    r=np.random.RandomState(s); o=np.zeros(len(p))
    for k in range(5): f=r.normal(size=3)*(1+.5*k); o+=np.sin(p@f+r.rand()*6.28)*np.cos(p@(r.normal(size=3)*(1+.4*k))+r.rand()*6.28)/(1+.3*k)
    return o/2.6
class M_:
    """malla: V posición, W pesos, T triángulos, m materia, t tinte (0-1), s,f coordenadas propias (pelo)"""
    def __init__(s,V,W,T,mat=0): s.V=np.asarray(V,float); s.W=np.asarray(W,float); s.T=np.asarray(T,int); s.mat=mat; s.E={}
    def limpia(s):
        u,i=np.unique(s.T,return_inverse=True); s.V=s.V[u]; s.W=s.W[u]; s.T=i.reshape(-1,3); s.E={k:v[u] for k,v in s.E.items()}; return s
    def ady(s):
        n=len(s.V); e=np.vstack([s.T[:,[0,1]],s.T[:,[1,2]],s.T[:,[2,0]]]); e=np.vstack([e,e[:,::-1]]); A=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)).tocsr(); A.data[:]=1; d=np.asarray(A.sum(1)).ravel(); return sp.diags(1/np.maximum(d,1))@A
    def borde(s):
        e=np.sort(np.vstack([s.T[:,[0,1]],s.T[:,[1,2]],s.T[:,[2,0]]]),1); u,c=np.unique(e,axis=0,return_counts=True); b=np.zeros(len(s.V),bool); b[u[c==1].ravel()]=True; return b
    def divide(s):
        e=np.sort(np.vstack([s.T[:,[0,1]],s.T[:,[1,2]],s.T[:,[2,0]]]),1); u,i=np.unique(e,axis=0,return_inverse=True); i=i.ravel(); n=len(s.V); k=len(s.T); a,b,c=[n+i[j*k:(j+1)*k] for j in range(3)]; md=lambda X:np.concatenate([X,X[u].mean(1)]); V=md(s.V)
        A=s.ady(); bo=s.borde(); L=s.V+.35*(A@s.V-s.V); V[:n][~bo]=L[~bo]; T=s.T; s.T=np.vstack([np.stack([T[:,0],a,c],1),np.stack([a,T[:,1],b],1),np.stack([c,b,T[:,2]],1),np.stack([a,b,c],1)]); s.W=md(s.W); s.E={k:md(v) for k,v in s.E.items()}; s.V=V; return s
    def corta(s,f,sua=0):
        """se queda con f>0 y corta los triángulos justo por f=0. sua: vueltas de alisado, para que el borde salga limpio"""
        if sua: 
            A=s.ady(); f=np.clip(f,-.5,.5)
            for _ in range(sua): f=f+.6*(A@f-f)
        V=[s.V];W=[s.W];E={k:[v] for k,v in s.E.items()}; ya={}; n=[len(s.V)]; T=[]; P=f>0; d=P[s.T].sum(1); T+=s.T[d==3].tolist()
        def nuevo(a,b):
            k=(min(a,b),max(a,b))
            if k not in ya:
                t=f[a]/(f[a]-f[b]); V.append((s.V[a]+(s.V[b]-s.V[a])*t)[None]); W.append((s.W[a]+(s.W[b]-s.W[a])*t)[None]); [E[q].append(np.array([s.E[q][a]+(s.E[q][b]-s.E[q][a])*t])) for q in E]; ya[k]=n[0]; n[0]+=1
            return ya[k]
        for t in s.T[(d>0)&(d<3)]:
            for r in range(3):
                a,b,c=np.roll(t,-r)
                if P[a] and not P[b] and not P[c]: T.append([a,nuevo(a,b),nuevo(a,c)]); break
                if P[a] and P[b] and not P[c]: x,y=nuevo(b,c),nuevo(a,c); T+=[[a,b,x],[a,x,y]]; break
        s.V=np.vstack(V); s.W=np.vstack(W); s.E={k:np.concatenate(v) for k,v in E.items()}; s.T=np.array(T,int).reshape(-1,3); return s.limpia()
    def N(s): return normales(s.V,s.T)
    def afina(s,it,lam=.5,fijo=None):
        A=s.ady(); 
        for _ in range(it):
            D=A@s.V-s.V
            if fijo is not None: D=D*(1-fijo)[:,None]
            s.V=s.V+lam*D
        return s
def junta(L):
    o=0;V=[];W=[];T=[];m=[];K=('t','s','f'); E={k:[] for k in K}
    for x in L: V.append(x.V);W.append(x.W);T.append(x.T+o);o+=len(x.V);m.append(np.full(len(x.V),x.mat)); [E[k].append(x.E.get(k,np.zeros(len(x.V)))) for k in K]
    N=np.vstack([x.N() for x in L]); return dict(V=np.vstack(V),W=np.vstack(W),T=np.vstack(T),m=np.concatenate(m),N=N,**{k:np.concatenate(E[k]) for k in K})
class Cuerpo:
    def __init__(s,**k):
        s.V=forma(V0,**k); s.H,s.C=cabezas(s.V); s.A=ajuste(s.H,s.C); s.suelo=s.V[:13380,1].min(); s.ix=HB.index; s.kw=k
    def brazo(s,V,W):
        """distancia recorrida por el brazo desde el hombro (dm); negativa en el tronco"""
        o=np.full(len(V),-9.)
        for q in 'lr':
            a,b,c=[s.H[s.ix(n+q)] for n in ('upperarm_','lowerarm_','hand_')]; w=W[:,[s.ix(n+q) for n in ('upperarm_','lowerarm_','hand_')]].sum(1)+W[:,[22,23,24] if q=='l' else [25,26,27]].sum(1); l1=np.linalg.norm(b-a); u1=(b-a)/l1; l2=np.linalg.norm(c-b); u2=(c-b)/l2; t1=(V-a)@u1; t2=(V-b)@u2; lado=np.sign(V[:,0])==np.sign(a[0]); t=np.where(t2>0,l1+t2,np.minimum(t1,l1)); fuera=(V-a)@np.array([np.sign(a[0]),0,0]); t=np.where(fuera>-.2,t,-1+np.minimum(0,fuera)); o=np.where(lado,np.maximum(o,t),o)
        return np.where((W[:,[s.ix(n+q) for q in 'lr' for n in ('upperarm_','lowerarm_','hand_')]].sum(1)<.04)&(V[:,1]<s.H[s.ix('upperarm_l'),1]-getattr(s,'dy',.9)),-9.,o)
    def es_brazo(s,V,W): return W[:,[s.ix(n+q) for q in 'lr' for n in ('lowerarm_','hand_')]+[22,23,24,25,26,27]].sum(1)+W[:,[s.ix('upperarm_l'),s.ix('upperarm_r')]].sum(1)
    # ---- cortes: >0 dentro de la prenda ----
    def f_top(s,V,W,bajo,manga,cuello=.72,escote=0.):
        b=s.brazo(V,W); c=s.H[4]+np.array([0,.12,.12]); d=V-c; e=np.sqrt((d[:,0]/1.12)**2+(np.where(d[:,1]<0,d[:,1]/(1+escote*(d[:,2]>0)*SUAVE(d[:,2],0,.5)*2.2),d[:,1]))**2+(d[:,2]*.9)**2)-cuello; f=np.minimum(np.where(s.es_brazo(V,W)>.5,9,V[:,1]-bajo),e); f=np.where(V[:,1]>s.H[4,1]+.25,-1,f); return np.minimum(f,manga-b)
    def f_pan(s,V,W,alto,bajo): return np.where(s.es_brazo(V,W)>.35,-1,np.minimum(alto-V[:,1],V[:,1]-bajo))
    def malla(s,n,mat=0,div=0):
        x=M_(s.V,W0,TM[n],mat).limpia()
        for _ in range(div): x.divide()
        return x
    def suelta(s,x,ho,it,mn,sem=0,pl=0.,vert=None):
        """la despega del cuerpo ho(V) dm, la alisa como tela y añade pliegues"""
        B=x.V.copy(); N=x.N(); A=x.ady()
        for _ in range(6): N=A@N
        N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; h=ho(B); x.V=B+N*h[:,None]; bo=x.borde().astype(float)
        for _ in range(it): x.V=x.V+.5*(A@x.V-x.V)*(1-.6*bo)[:,None]; d=((x.V-B)*N).sum(1); x.V+=N*np.maximum(0,np.minimum(mn,h)-d)[:,None]
        for _ in range(3):   # el bajo sigue a la tela de al lado: sin labio
            d=((x.V-B)*N).sum(1); q=A@d; x.V+=N*((q-d)*np.minimum(1,bo+.5*(A@bo)))[:,None]
        if pl: 
            k=np.array([2.6,.9,2.6]); r=ruido(B*k,sem)+.6*ruido(B*k*1.9,sem+9); x.V+=N*(r*pl*np.clip(h/.35,0,1.4))[:,None]
        for _ in range(3): x.W=x.W+.6*(A@x.W-x.W)
        return x
    # ---- prendas ----
    def camiseta(s,largo=.3,manga=1.1,hol=.35,cuello=.72,escote=0.,mat=1,sem=1,pl=.07):
        x=s.malla('helper-tights',mat,1); bajo=s.H[0,1]-largo; x.corta(s.f_top(x.V,x.W,bajo,manga,cuello,escote),4); H=s.H[4,1]
        def ho(V): t=np.clip((H-.6-V[:,1])/(H-bajo),0,1); b=np.clip(s.brazo(V,x.W)/2.,0,1); return .10+hol*np.maximum(t**1.1,b*.9)
        s.cT=(lambda V,W:s.f_top(V,W,bajo+.5,manga-.45,cuello+.16,escote)); return s.suelta(x,ho,14,.07,sem,pl)
    def tirantes(s,largo=-.9,mat=1,hol=.06,escote=.6):
        x=s.malla('helper-tights',mat,1); bajo=s.H[0,1]-largo; f=np.minimum(s.f_top(x.V,x.W,bajo,-.52,.98,escote),9); x.corta(f,2); s.cT=(lambda V,W:np.minimum(s.f_top(V,W,bajo+.25,-1.25,1.35,escote),9)); return s.suelta(x,lambda V:np.full(len(V),.07)+hol*np.clip((3.5-V[:,1])/3,0,1),3,.05)
    def pantalon(s,alto=.75,bajo=.55,hol=.25,cam=.55,mat=2,sem=3,pl=.08,it=10):
        x=s.malla('helper-tights',mat,1); a=s.H[0,1]+alto; b=s.suelo+bajo; x.corta(s.f_pan(x.V,x.W,a,b),3); L=a-b
        def ho(V): t=np.clip((a-V[:,1])/L,0,1); return .07+hol*SUAVE(t,.02,.3)+cam*t**1.5
        s.cP=(lambda V,W:s.f_pan(V,W,a-.25,b+.7 if bajo>2 else b+.35)); return s.suelta(x,ho,it,.06,sem,pl)
    def falda(s,alto=.8,largo=3.6,vuelo=.6,mat=2,sem=5,pl=.10):
        x=s.malla('helper-skirt',mat,1); a=s.H[0,1]+alto; b=a-largo; x.corta(np.minimum(a-x.V[:,1],x.V[:,1]-b)); x.limpia(); c=np.array([0,0,.12]); t=np.clip((a-x.V[:,1])/largo,0,1); an=np.arctan2(x.V[:,0],x.V[:,2]-.12); r=1+vuelo*.28*t**1.2+pl*t*np.sin(an*9+ruido(x.V,sem)*1.2)*.9; x.V[:,0]*=r; x.V[:,2]=c[2]+(x.V[:,2]-c[2])*r; x.afina(3,.4,x.borde()*.8)
        i=[s.ix('thigh_l'),s.ix('thigh_r')]; w=np.zeros_like(x.W); l=SUAVE(x.V[:,0],-1.1,1.1); g=SUAVE(t,.06,.75)*.78; w[:,0]=1-g; w[:,i[0]]=g*l; w[:,i[1]]=g*(1-l); x.W=w; s.cP=(lambda V,W:np.minimum(s.f_pan(V,W,a-.25,b+1.),9)); return x
    def zapatillas(s,alto=.95,mat=3):
        x=s.malla('helper-tights',mat,1); x.corta(np.where(np.abs(x.V[:,1]-s.suelo)<3,s.suelo+alto-x.V[:,1],-1)); N=x.N(); y0=s.suelo; pun=[s.H[s.ix('ball_'+q)] for q in 'lr']; h=.13+.05*SUAVE(x.V[:,2],1.0,2.2); x.V+=N*h[:,None]; x.afina(5,.5,x.borde()*.9); y=x.V[:,1]-y0; sue=SUAVE(-y,-.42,-.16); N=x.N(); lat=N*np.array([1,0,1]); x.V+=lat*(sue*.10)[:,None]; x.V[:,1]=np.where(y<.12,y0-.16,x.V[:,1]); x.E['t']=(x.V[:,1]-y0<.13).astype(float); s.cZ=(lambda V,W:np.where(np.abs(V[:,1]-y0)<3,y0+alto-.25-V[:,1],-1))
        # la zapatilla es rígida: nada de deditos
        return x
    # ---- piel que se ve ----
    def cuerpo(s):
        x=s.malla('body',0); f=np.full(len(x.V),-9.)
        s.dy=2.1   # debajo de la axila la piel sigue: al levantar el brazo se ve
        for n in ('cT','cP','cZ'):
            if hasattr(s,n): f=np.maximum(f,getattr(s,n)(x.V,x.W))
        x.corta(-f); s.cara(x); o=[x]
        for n in ('helper-l-eye','helper-r-eye'):
            e=M_(s.V,W0,TM[n],5).limpia(); c=e.V.mean(0); d=e.V-c; r=np.linalg.norm(d[:,:2],axis=1); fr=d[:,2]>0; R_=np.linalg.norm(d,axis=1).max(); e.divide(); d=e.V-c; r=np.linalg.norm(d[:,:2],axis=1)/R_; e.E['t']=np.where(d[:,2]>0,1-SUAVE(r,.36,.46),0); e.W[:]=0; e.W[:,5]=1; o.append(e)
        return o
    def cara(s,x):
        """labios, cejas y colorete como tinte de cada punto: 1 = labio, 0,5 = ceja"""
        c=(s.H[5]+s.C[5])/2; p=x.V-s.H[5]; h=s.C[5][1]-s.H[5][1]; oj=s.V[[i for a,b in [(14598,14669)] for i in range(a,b+1)]].mean(0)-s.H[5]; t=np.zeros(len(x.V)); fr=p[:,2]>oj[2]-.05
        k=(np.abs(np.abs(p[:,0])-oj[0]*1.05)/(oj[0]*.72)); arco=oj[1]+.185-.05*np.clip(k,0,1.5)**2; t=np.where(fr&(k<1),.5*np.clip(1.6-np.abs(p[:,1]-arco)/.030,0,1)*np.clip(1.5-k*k*1.2,0,1),t); s.oj=oj; x.E['t']=t; x.E['s']=p[:,1]/h

    # ---- pelo ----
    def _rayo(s,o,D,x):
        """hasta dónde llega la cabeza en cada dirección D desde o"""
        T=x.V[x.T]; e1=T[:,1]-T[:,0]; e2=T[:,2]-T[:,0]; r=np.zeros(len(D))
        for i,d in enumerate(D):
            p=np.cross(d,e2); det=(e1*p).sum(1); ok=np.abs(det)>1e-9; iv=1/np.where(ok,det,1); tv=o-T[:,0]; u=(tv*p).sum(1)*iv; q=np.cross(tv,e1); v=(q@d)*iv; t=(e2*q).sum(1)*iv; g=ok&(u>=-1e-4)&(v>=-1e-4)&(u+v<=1.0002)&(t>0); r[i]=t[g].max() if g.any() else 0
        return r
    def pelada(s,ent=0.,pat=0.):
        """cuánto pelo hay en cada punto de la cabeza (0 cara, 1 cuero cabelludo). ent: entradas; pat: patilla y nuca más bajas"""
        def f(p):
            q=p-s.H[5]; oy,oz=s.oj[1],s.oj[2]; z=q[:,2]-.45; ax=np.abs(q[:,0]); fre=oy+.60-ent; ore=oy+.02
            # la línea: alta en la frente, baja por la sien, rodea la oreja y cae a la nuca
            l=np.where(z>.35,fre-.25*SUAVE(ax,.35,.72),np.where(z>-.05,ore+(fre-.25-ore)*SUAVE(z,-.05,.35),ore-(.62+pat)*SUAVE(-z,.05,.55))); return q[:,1]-l
        return f
    def cabellera(s,largo=.12,rizo=0.,ent=0.,pat=0.,mat=4,sem=7,copa=None,div=1):
        """casquete de pelo pegado al cráneo: corto, rapado, rizado o afro"""
        x=M_(s.V,W0,TM['body'],mat); x.E['o']=OREJA; x.limpia(); f=s.pelada(ent,pat); i=x.V[:,1]>s.H[4,1]+.2; x.corta(np.where(i&(x.E['o']<.5),np.maximum(f(x.V),-1),-1),2); 
        # fuera orejas y todo lo que no sea la superficie exterior
        c=s.H[5]+np.array([0,s.oj[1]+.1,.05]); 
        for _ in range(div): x.divide()
        B=x.V.copy(); x.afina(12,.5,x.borde()*1.); N=x.N(); A=x.ady()
        for _ in range(4): N=A@N
        N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; b=np.clip(f(x.V)/.32,0,1); h=largo*(copa(x.V-c) if copa else 1)*b**.55; x.V+=N*h[:,None]
        if rizo: r=ruido(B*5.5,sem)+.7*ruido(B*10,sem+3); x.V+=N*(r*rizo*b)[:,None]
        x.W[:]=0; x.W[:,5]=1; x.E['s']=b; x.E['f']=np.arctan2(x.V[:,0]-c[0],x.V[:,2]-c[2]); return x
    def melena(s,largo=3.2,vol=.16,raya=0.,flequillo=False,mat=4,abre=.35,nv=30,nu=56,sem=2):
        """pelo largo: sale de la raya, sigue el cráneo y cae. Se mueve con dos huesos de pelo (28 y 29)"""
        c=s.H[5]+np.array([0,s.oj[1]+.12,.02]); cab=s.malla('body',0); cab.corta(np.where(cab.V[:,1]>s.H[4,1]+.1,1.,-1)); g=1.95; U=np.linspace(-1,1,nu); an=np.sign(U)*np.abs(U)**.92*np.radians(180-62); an=an+np.pi   # azimut: el centro es la nuca, los extremos la sien
        S=np.linspace(0,1,nv); P=np.zeros((nu,nv,3)); f=np.zeros((nu,nv)); w=np.zeros((nu,nv,3))
        ys=np.array([1.0,.97,.9,.78,.6,.4,.2,0,-.15]); dirs=[]; 
        for a in an:
            for e in np.linspace(88,-8,14): r=np.radians(e); dirs.append([np.sin(a)*np.cos(r),np.sin(r),np.cos(a)*np.cos(r)])
        R_=s._rayo(c,np.array(dirs),cab).reshape(nu,14); D=np.array(dirs).reshape(nu,14,3); K=c+D*(R_+vol*np.r_[.55,np.ones(13)])[...,None]   # guía por el cráneo
        hom=s.H[8 if False else 7][1]+.25
        for u in range(nu):
            k=K[u].copy(); a=an[u]; fu=np.array([np.sin(a),0,np.cos(a)]); y=k[-1,1]; q=[k[-1]]; n=26; paso=largo/n; r0=np.linalg.norm((k[-1]-c)[[0,2]])
            for j in range(n): t=(j+1)/n; rr=r0+abre*SUAVE(t,0,.7)*(.35+.65*abs(np.sin(a)))-.12*np.exp(-((t-.12)/.1)**2)+.10*np.cos(a)*-1*SUAVE(t,.15,.6); q.append(np.array([c[0]+fu[0]*rr,y-paso*(j+1),c[2]+fu[2]*rr]))
            L=np.vstack([k,q[1:]]); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; lar=d[13]+largo*(1-.10*abs(U[u])**3+.04*np.sin(u*2.3)+.03*np.sin(u*5.1)); s_=S*lar; P[u]=np.stack([np.interp(s_,d,L[:,m]) for m in range(3)],1); ca=np.clip((s_-d[13])/largo,0,1); w[u,:,0]=1-SUAVE(ca,0,.35); w[u,:,2]=SUAVE(ca,.45,1.); w[u,:,1]=1-w[u,:,0]-w[u,:,2]; f[u]=u/nu*40
        P[...,0]+=.018*np.sin(f*3.1+3*np.sin(S*5)[None]); V=P.reshape(-1,3); i=np.arange(nu*nv).reshape(nu,nv); T=np.vstack([np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:]],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,3)])[:,::-1]
        W=np.zeros((len(V),30)); W[:,5]=w[...,0].ravel(); W[:,28]=w[...,1].ravel(); W[:,29]=w[...,2].ravel(); x=M_(V,W,T,mat); x.E['s']=np.tile(S,nu); x.E['f']=f.ravel(); 
        if (x.N()*(x.V-c)).sum()<0: x.T=x.T[:,::-1]
        return x
    def tubo(s,puntos,radio,mat=4,nu=12,nv=22,huesos=True,sem=4,rizo=0.):
        """coleta o trenza: un tubo por una curva"""
        L=np.array(puntos,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; S=np.linspace(0,1,nv); t=S*d[-1]; C_=np.stack([np.interp(t,d,L[:,k]) for k in range(3)],1)
        for _ in range(3): C_[1:-1]=(C_[:-2]+2*C_[1:-1]+C_[2:])/4
        tg=np.gradient(C_,axis=0); tg/=np.linalg.norm(tg,axis=1,keepdims=True); a=np.cross(tg,[1,0,0.]); a/=np.linalg.norm(a,axis=1,keepdims=True)+1e-9; b=np.cross(tg,a); an=np.arange(nu)/nu*2*np.pi; V=(C_[:,None]+(np.array([radio(z) for z in S])[:,None,None])*(np.cos(an)[None,:,None]*a[:,None]+np.sin(an)[None,:,None]*b[:,None])).reshape(-1,3); i=np.arange(nv*nu).reshape(nv,nu); j=np.roll(i,-1,1); T=np.vstack([np.stack([i[:-1],j[:-1],j[1:]],-1).reshape(-1,3),np.stack([i[:-1],j[1:],i[1:]],-1).reshape(-1,3)])
        W=np.zeros((len(V),30)); q=np.repeat(S,nu); W[:,5]=1-SUAVE(q,.05,.4) if huesos else 1; 
        if huesos: W[:,29]=SUAVE(q,.45,1); W[:,28]=1-W[:,5]-W[:,29]
        x=M_(V,W,T,mat); x.E['s']=q; x.E['f']=np.tile(an*3,nv); 
        if (x.N()*(x.V-np.repeat(C_,nu,0))).sum()<0: x.T=x.T[:,::-1]
        return x
    def bola(s,c,r,mat=4,ap=(1,1,1),sem=6,rizo=.03,n=18,m=11,fr=6):
        a=np.arange(n)/n*2*np.pi; b=np.linspace(0,np.pi,m); D=np.array([[np.sin(y)*np.sin(x),np.cos(y),np.sin(y)*np.cos(x)] for y in b for x in a]); V=np.array(c)+D*(r*np.array(ap))*(1+rizo/r*(ruido(D*fr,sem)+.6*ruido(D*fr*1.9,sem+1)))[:,None]; i=np.arange(n*m).reshape(m,n); j=np.roll(i,-1,1); T=np.vstack([np.stack([i[:-1],i[1:],j[1:]],-1).reshape(-1,3),np.stack([i[:-1],j[1:],j[:-1]],-1).reshape(-1,3)]); W=np.zeros((len(V),30)); W[:,5]=1; x=M_(V,W,T,mat); x.E['s']=np.repeat(np.linspace(0,1,m),n); x.E['f']=np.tile(a*4,m); 
        if (x.N()*D).sum()<0: x.T=x.T[:,::-1]
        return x
    def gorro(s,mat=6,doble=True):
        x=s.cabellera(.20,ent=.12,pat=-.35,mat=mat,div=1); b=x.E['s']; N=x.N(); x.V+=N*(.07*(1-SUAVE(b,.55,.75))*SUAVE(b,0,.2))[:,None]; x.V[:,1]+=.10*SUAVE(x.V[:,1]-s.H[5,1]-s.oj[1],.5,1.); x.E['t']=(b<.62)*.5; return x
    def gorra(s,mat=6):
        x=s.cabellera(.16,ent=.10,pat=-.45,mat=mat,div=1); c=s.H[5]+np.array([0,s.oj[1]+.42,s.oj[2]-.30]); n=15;m=6; V=[];
        for j in range(m):
            for i in range(n): a=np.radians(-72+144*i/(n-1)); r=.62+.62*(j/(m-1))*np.cos(a*.72)**.7; V.append(c+[np.sin(a)*(.70+.10*j/(m-1)),-.02-.11*(j/(m-1))-.16*np.sin(a)**2*(.4+.6*j/(m-1)),np.cos(a)*r-.05])
        i=np.arange(n*m).reshape(m,n); T=np.vstack([np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:]],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,3)]); W=np.zeros((n*m,30)); W[:,5]=1; y=M_(V,W,T,mat); y.E['t']=np.full(n*m,.5); return [x,y]
