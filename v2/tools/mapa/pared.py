# pared de mentira con la verdad exacta: ladrillo, ventanas, puerta, cuadros, estante, lámpara redonda, moldura y planta. Devuelve imagen y polígonos
import numpy as np, cv2
def tex(w,h,f='brick.png',col=(150,170,190),k=1.0):
    b=cv2.imread(f,0) if f else None; r=np.random.default_rng(3)
    if b is None: t=np.full((h,w),128,np.float32)
    else: b=cv2.resize(b,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); t=np.tile(b,(h//b.shape[0]+1,w//b.shape[1]+1))[:h,:w].astype(np.float32)
    t=t/t.mean(); return np.clip(t[...,None]*np.array(col,np.float32),0,255)
def pared(W=1920,H=1080,semilla=0,ladrillo=True):
    r=np.random.default_rng(semilla); I=tex(W,H,'brick.png' if ladrillo else None,(120,150,175) if ladrillo else (190,200,205),.8); P=[]
    def rell(p,col,ruido=6,n=None):
        m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.round(np.array(p)*16).astype(np.int32)],255,cv2.LINE_AA,4); a=(m/255.)[...,None]; c=np.array(col,np.float32)*(1+.12*np.linspace(-1,1,H)[:,None,None])*np.ones((H,W,1)); 
        I[:]=I*(1-a)+c*a
    def caja(x,y,w,h,marco,dentro,g=16,nom=''):
        q=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]; s=[[x+10,y+12],[x+w+12,y+12],[x+w+12,y+h+12],[x+10,y+h+12]]; m=np.zeros((H,W),np.uint8); cv2.fillPoly(m,[np.array(s,np.int32)],110); m=cv2.GaussianBlur(m,(31,31),0); I[:]=I*(1-(m/255.)[...,None]); rell(q,marco)
        if dentro is not None: rell([[x+g,y+g],[x+w-g,y+g],[x+w-g,y+h-g],[x+g,y+h-g]],dentro)
        P.append((nom,np.array(q,float)))
    caja(150,140,300,420,(235,235,235),(90,60,40),22,'ventana 1'); cv2.line(I,(300,162),(300,538),(235,235,235),12); cv2.line(I,(172,350),(428,350),(235,235,235),12)
    caja(560,140,300,420,(235,235,235),(95,62,42),22,'ventana 2'); cv2.line(I,(710,162),(710,538),(235,235,235),12); cv2.line(I,(582,350),(838,350),(235,235,235),12)
    caja(1000,330,330,700,(40,70,110),(55,90,140),30,'puerta'); cv2.circle(I,(1290,700),12,(60,200,230),-1,cv2.LINE_AA)
    caja(1450,200,260,190,(30,30,30),(200,120,60),14,'cuadro'); cv2.circle(I,(1580,300),50,(80,180,240),-1,cv2.LINE_AA)
    caja(180,760,620,50,(60,90,130),None,0,'estante')
    th=np.linspace(0,2*np.pi,73)[:-1]; c=np.stack([1590+110*np.cos(th),640+110*np.sin(th)],1); rell(c,(220,240,245)); P.append(('círculo',c))
    # flecha: forma con esquinas entrantes
    f=np.array([[1430,900],[1600,900],[1600,850],[1740,930],[1600,1010],[1600,960],[1430,960]],float); rell(f,(60,60,200)); P.append(('flecha',f))
    I=cv2.GaussianBlur(I,(0,0),.9)+r.normal(0,3,(H,W,3)); return np.clip(I,0,255).astype(np.uint8),P
if __name__=='__main__': 
    for k in (0,1): cv2.imwrite(f'pared{k}.png',pared(ladrillo=k==0)[0])
