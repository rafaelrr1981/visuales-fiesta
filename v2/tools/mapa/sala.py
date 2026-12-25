# sala simulada: proyector y cámara en sitios distintos, pared con relieve. Verdad exacta de qué ve cada uno
import numpy as np, cv2, json, sys, os
from pared import pared
W,H=1920,1080; CW,CH=1920,1080
K=lambda f,cx,cy: np.array([[f,0,cx],[0,f,cy],[0,0,1]],float)
Kp=K(1.5*W,W/2,H*.62)                      # proyector con tiro 1,5 y lente desplazada
def rot(rx,ry,rz):
    a=[cv2.Rodrigues(np.array(v,float))[0] for v in ([rx,0,0],[0,ry,0],[0,0,rz])]; return a[2]@a[1]@a[0]
CAMARAS={'cerca':((.22,-.12,.05),(-.03,.075,.012),2300),'lejos':((.95,-.35,-.25),(-.07,.29,-.03),2150),'amplia':((.22,-.12,.05),(.02,-.05,.012),1450)}
def escena(cam='cerca',proy=None):
    global Kp
    oPr=np.zeros(3); RP=np.eye(3)
    if proy: oPr=np.array(proy[0],float); RP=rot(*proy[1])
    Z=3.0; esc=2.0/1920   # la pared mide 2 m de ancho a 3 m
    I,P=pared(ladrillo=True); alb=(I.astype(np.float32)/255)**2.2
    # relieve en metros hacia el proyector, sobre la pared
    R=np.zeros((H,W),np.float32); alt={'ventana 1':-.10,'ventana 2':-.10,'puerta':-.06,'cuadro':.04,'estante':.18,'círculo':.08,'flecha':.02}
    for n,q in P: cv2.fillPoly(R,[np.round(q*16).astype(np.int32)],alt[n],cv2.LINE_8,4)
    # superficie: para cada punto del mapa de altura (X,Y) → Z-R. Se ve por trazado de rayos con marcha
    c,(rx,ry,rz),f=CAMARAS[cam]; c=np.array(c); Rm=rot(rx,ry,rz); Kc=K(f,CW/2,CH/2)
    def rayos(Km,Rw,o,w,h):
        x,y=np.meshgrid(np.arange(w)+.5,np.arange(h)+.5); d=np.stack([x,y,np.ones_like(x)],-1)@np.linalg.inv(Km).T@Rw   # Rw: mundo→cámara
        return o,d
    cy0=(H*.5-H*.62)*esc   # centro vertical de lo proyectado
    ax=lambda X: X/esc+W/2; ay=lambda Y: (Y-cy0)/esc+H/2
    def corta(o,d):
        # marcha entre z=Z-0.2 y Z+0.12 y afinado por bisección
        t0=(Z-.2-o[2])/d[...,2]; t1=(Z+.12-o[2])/d[...,2]; n=60; dentro=np.zeros(t0.shape,bool); ta=t0.copy(); tb=t1.copy()
        alto=lambda t: (o[2]+d[...,2]*t)-(Z-cv2.remap(R,ax(o[0]+d[...,0]*t).astype(np.float32)-.5,ay(o[1]+d[...,1]*t).astype(np.float32)-.5,cv2.INTER_NEAREST,borderValue=0))
        for i in range(1,n+1):
            t=t0+(t1-t0)*i/n; h=alto(t)>=0; nuevo=h&~dentro; tb=np.where(nuevo,t,tb); ta=np.where(nuevo,t0+(t1-t0)*(i-1)/n,ta); dentro|=h
        for _ in range(14): m=(ta+tb)/2; h=alto(m)>=0; tb=np.where(h,m,tb); ta=np.where(h,ta,m)
        return o+d*tb[...,None]
    oC,dC=rayos(Kc,Rm,c,CW,CH); Pc=corta(oC,dC); oP,dP=rayos(Kp,RP,oPr,W,H); Pp=corta(oP,dP)
    # cámara → proyector, y si le llega la luz
    q=(Pc-oPr)@RP.T@Kp.T; up=q[...,0]/q[...,2]; vp=q[...,1]/q[...,2]; zp=cv2.remap(np.linalg.norm(Pp-oPr,axis=-1).astype(np.float32),(up-.5).astype(np.float32),(vp-.5).astype(np.float32),cv2.INTER_NEAREST,borderValue=0); ve=(up>0)&(up<W)&(vp>0)&(vp<H)&(np.linalg.norm(Pc-oPr,axis=-1)<zp+.012)
    A=cv2.remap(alb,(ax(Pc[...,0])-.5).astype(np.float32),(ay(Pc[...,1])-.5).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    # proyector → cámara (verdad)
    r=(Pp-c)@Rm.T@Kc.T; uc=r[...,0]/r[...,2]; vc=r[...,1]/r[...,2]
    Q=[[n,np.stack([ (0*q[:,0]) ,q[:,1]],1)] for n,q in P]
    # contornos vistos desde el proyector: el borde de cada objeto a su altura
    V=[]
    for n,q in P:
        z=Z-max(0,alt[n]); X=(q[:,0]+.0-W/2)*esc; Y=(q[:,1]-H/2)*esc+cy0; w=(np.stack([X,Y,np.full_like(X,z)],1)-oPr)@RP.T@Kp.T; V.append([n,(w[:,:2]/w[:,2:]).tolist()])
    return dict(up=up.astype(np.float32),vp=vp.astype(np.float32),ve=ve,A=A,uc=uc.astype(np.float32),vc=vc.astype(np.float32),obj=V)
def ve(E,pat,r,luz=.9,amb=.03,desen=1.1,desen_cam=.9,ruido=2.2):
    p=cv2.GaussianBlur(pat.astype(np.float32),(0,0),desen) if desen else pat.astype(np.float32); L=cv2.remap(p,E['up']-.5,E['vp']-.5,cv2.INTER_LINEAR,borderValue=0)*E['ve']; I=E['A']*(L[...,None]*luz+amb+.004); I=cv2.GaussianBlur(I,(0,0),desen_cam); s=np.clip(I,0,1)**(1/2.2)*255; return np.clip(s+r.normal(0,ruido,s.shape),0,255).astype(np.uint8)
