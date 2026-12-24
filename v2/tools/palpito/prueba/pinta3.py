import glob,subprocess
from olas import *
LUT=lut()[:,:3]*1.; # RGB 0-1, 1025 = una vuelta
IN=np.vstack([[0]*3,np.cumsum((LUT[:-1]+LUT[1:])/2,0)])/1024; TOT=IN[-1]
PAR=dict(onda=1.1,vol=.09,rad=48,eps=.0022,tope=.26,piso=.004,salto=.045,hueco=.45,cara=9.,lado=.85,halo=.28,som=1.,filo=1.1,P=3.8,s=1.1)
def integral(f): # la luz acumulada hasta la fase f (en vueltas)
    n=np.floor(f); x=(f-n)*1024; i=np.minimum(x.astype(np.int32),1023); r=(x-i)[...,None]; return IN[i]+(IN[i+1]-IN[i])*r+n[...,None]*TOT
def fase(d,C,p): # solo profundidad: la escena repartida por la ola y, dentro de cada cuerpo, su volumen ampliado
    q=np.interp(np.clip(d,0,1.05),C[0],C[1]).astype(f32); c=np.clip((np.minimum(lejos(d,24),gs(d,1.)+.02)-.17)/.16,0,1); c=c*c*(3-2*c); V=0
    for r,k in ((p['rad'],1.),(p['rad']//3,.8)):
        g=guiado(guiado(d,r,p['eps']),max(2,r//2),p['eps']); v=gs(d-g,p['s']); m=np.minimum(np.abs(v),.03); e=np.sqrt(lejos(m*m,r*.9)+p['piso']**2); V=V+k*p['vol']*np.tanh(v/e/2.2)*2.2
        if k==1.: e1=e
    u=gs(d,1.5); g=np.hypot(cv2.Sobel(u,cv2.CV_32F,1,0,scale=.125),cv2.Sobel(u,cv2.CV_32F,0,1,scale=.125)); sal=np.clip((gs(cv2.dilate(g,np.ones((9,9))),4)-.007)/.008,0,1); q2=(p['cara']*np.minimum(g,.01)/e1)**2; pl=(1-1/np.sqrt(1+q2))*(1-sal)*c # cuánto se va de lado cada punto; en los saltos no cuenta
    t=p['tope']; return gs(q,p['s'])*p['onda']+t*np.tanh(V/t)*c,c,(V*c,gs(pl,1.))
def luz(fi,c,V,T,p,ruido=None,ancho=W):
    k=ancho/W; H1=round(H*k); 
    if ancho!=W: r=lambda a:cv2.resize(a.astype(f32),(ancho,H1),interpolation=cv2.INTER_CUBIC); fi,c,V=r(fi),r(c),(r(V[0]),r(V[1]))
    gx,gy=cv2.Sobel(fi,cv2.CV_32F,1,0,scale=.125),cv2.Sobel(fi,cv2.CV_32F,0,1,scale=.125); h=np.hypot(gx,gy)*p['filo']*.5*k**.4+.006; a=T/p['P']-fi+8; L=((integral(a+h)-integral(a-h))/(2*h[...,None])).astype(f32)
    f=(1-p['lado']*V[1])*(1+p['hueco']*np.clip(np.tanh(V[0]/.12),-1,.25)); f=np.clip(f,.12,1.15)[...,None]; L=L*np.power(f,np.array([1.25,1.,.72],f32)) # de frente brilla; lo que se va de lado cae hacia el violeta
    q=cv2.resize(L,(W//4,H//4),interpolation=cv2.INTER_AREA); b=.6*gs(q,5)+.4*gs(q,18); b=cv2.resize(b,(ancho,H1),interpolation=cv2.INTER_CUBIC); m=L.max(2,keepdims=True); s=(.5+.5*np.cos(2*np.pi*(a-.5)))[...,None]*np.array([.075,.018,.17],f32)*(.25+.75*c[...,None])*p['som']; o=L+p['halo']*b*(1-.6*m)+s*(1-m)**2; o=np.where(o>.8,.8+.2*np.tanh((o-.8)/.2),o)
    if ruido is not None: o=o+ruido
    return (np.clip(o,0,1)*255+.5).astype(np.uint8)
def curva(Xs):
    h,_=np.histogram(np.clip(np.stack([x[::4,::4] for x in Xs]),0,1),512,(0,1)); c=np.cumsum(np.minimum(h,h.sum()/512*3.)); x=np.linspace(0,1,513); y=.35*x+.65*np.r_[0,c]/c[-1]; k=np.exp(-.5*(np.arange(-30,31)/10)**2); y=np.convolve(np.pad(y,30,mode='reflect',reflect_type='odd'),k/k.sum(),'valid'); return x,y
class Perezoso(dict): # las claves se leen del disco según hacen falta
    def __init__(s,dir,ks): super().__init__({k:None for k in ks}); s.d=dir; s.u=[]
    def __getitem__(s,k):
        for i,(q,v) in enumerate(s.u):
            if q==k: return v
        v=np.load('%s/%03d.npy'%(s.d,k)).astype(f32); s.u=(s.u+[(k,v)])[-14:]; return v
def prepara():
    fs=sorted(glob.glob('g/*.png')); c=Cine(fs,'rife.npz','vdag.npy',('claves.npz','claves2.npz')); f='X%d'%len(c.K)
    if not os.path.exists(f):
        os.makedirs(f+'_/v'); 
        for k in c.K: x,v=c.funde(k); np.save(f+'_/%03d.npy'%k,x.astype(np.float16)); np.save(f+'_/v/%03d.npy'%k,v)
        os.rename(f+'_',f)
    G,VV=Perezoso(f,c.K),Perezoso(f+'/v',c.K); c.T=None; return c,G,VV
if __name__=='__main__':
    c,G,VV=prepara(); C=curva([G[k] for k in list(G)[::4]]); E,zm=camara(c,9,1.04); 
    if sys.argv[1]=='foto':
        t=float(sys.argv[2]); d=c.lleva(G,t,2.4,6.5,quieta(E,zm,t),VV); np.save('d.npy',d); fi,ce,V=fase(d,C,PAR); R=[luz(fi,ce,V,T*PAR['P'],PAR)[...,::-1] for T in (.0,.17,.33,.5,.67,.83)]; cv2.imwrite('p3.jpg',np.vstack([np.hstack(R[:2]),np.hstack(R[2:4]),np.hstack(R[4:])]))
    if sys.argv[1]=='campo': # cada instante, su fase y su volumen (lo caro); reparto i de n
        i0,n=int(sys.argv[2]),int(sys.argv[3]); os.makedirs('campo',exist_ok=True); t0=time.time(); ks=list(range(0,2*(c.n-1)+1))[i0::n]
        for k in ks:
            f='campo/%04d.npz'%k
            if os.path.exists(f): continue
            t=k/2; d=c.lleva(G,t,2.4,6.5,quieta(E,zm,t),VV); fi,ce,V=fase(d,C,PAR); np.savez(f,fi=fi.astype(f32),ce=ce[::4,::4].astype(np.float16),v=V[0].astype(np.float16),l=V[1].astype(np.float16))
        print(len(ks),round(time.time()-t0),'s')
