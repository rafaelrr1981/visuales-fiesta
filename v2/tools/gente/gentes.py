# el reparto: doce personas
from ropa import *
def coleta(s,largo=2.6): c=s.H[5]; y=s.oj[1]; return [s.cabellera(.09,ent=0),s.bola(c+[0,y+.42,-.98],.13),s.tubo([c+[0,y+.42,-.92],c+[0,y+.50,-1.22],c+[0,y+.15,-1.45],c+[0,y-largo*.5,-1.42],c+[0,y-largo,-1.22]],lambda z:.10+.17*np.sin(np.clip(z*1.15+.05,0,1)*np.pi)**.8+.01)]
def moño(s): c=s.H[5]; y=s.oj[1]; return [s.cabellera(.09),s.bola(c+[0,y+.98,-.52],.34,ap=(1,.85,1),rizo=.05)]
def moñitos(s): c=s.H[5]; y=s.oj[1]; return [s.cabellera(.09),s.bola(c+[.52,y+.92,-.22],.27,rizo=.04),s.bola(c+[-.52,y+.92,-.22],.27,rizo=.04)]
def trenzas(s,n=2,largo=3.0):
    c=s.H[5]; y=s.oj[1]; o=[s.cabellera(.09)]
    for q in (-1,1): o.append(s.tubo([c+[q*.62,y-.10,-.35],c+[q*.80,y-.45,-.25],c+[q*.86,y-1.0,-.02],c+[q*.88,y-largo*.6,.22],c+[q*.86,y-largo,.30]],lambda z:(.115+.03*np.abs(np.sin(z*26)))*(1-.45*z**3),nv=40,nu=9))
    return o
def rastas(s,largo=1.7,sem=3):
    c=s.H[5]; y=s.oj[1]; o=[s.cabellera(.13,rizo=.03)]; r=np.random.RandomState(sem)
    for a in np.linspace(62,298,21)+r.uniform(-4,4,21):
        for e in (58,24):
            k=np.radians(a+(5 if e>40 else 0)); g=np.radians(e); d=np.array([np.sin(k)*np.cos(g),np.sin(g),np.cos(k)*np.cos(g)]); h=np.array([np.sin(k),0,np.cos(k)]); p=c+[0,y+.1,-.1]+d*.86; L=largo*r.uniform(.8,1.15)*(1 if e>40 else .72); o.append(s.tubo([p,p+d*.22+[0,-.02,0],p+h*.36+[0,-.36,0],p+h*.42+[0,-L*.6,0],p+h*.38+[0,-L,0]],lambda z:.062*(1-.35*z),nv=9,nu=5))
    return o
def corta_melena(s,largo=1.0): return [s.cabellera(.13),s.melena(largo,vol=.20,abre=.30,nv=22,nu=48)]
def afro(s): c=s.H[5]; y=s.oj[1]; return [s.cabellera(.30,rizo=.05),s.bola(c+[0,y+.40,-.28],1.10,ap=(1.10,1,.98),rizo=.075,n=34,m=22,fr=9)]
G_=[
 ('Lola', dict(gen=0,mus=.55,peso=.42,alto=.55,raza=(1,0,0)),   lambda s:[s.camiseta(largo=-1.3,manga=.95,hol=.28),s.pantalon(cam=.55,hol=.22),s.zapatillas()], lambda s:[s.cabellera(.14),s.melena(3.3)]),
 ('Marco',dict(gen=1,mus=.58,peso=.45,alto=.58,raza=(1,0,0)),   lambda s:[s.camiseta(largo=.35,manga=1.55,hol=.55),s.pantalon(cam=.45,hol=.38),s.zapatillas()], lambda s:[s.cabellera(.17,rizo=.03)]),
 ('Awa',  dict(gen=0,mus=.6,peso=.42,alto=.5,raza=(0,1,0)),     lambda s:[s.tirantes(largo=-1.0),s.pantalon(cam=.05,hol=.02,pl=.02,it=2),s.zapatillas(1.25)], lambda s:afro(s)),
 ('Kenji',dict(gen=1,mus=.52,peso=.38,alto=.45,raza=(0,0,1)),   lambda s:[s.camiseta(largo=.30,manga=3.95,hol=.45,cuello=.66),s.pantalon(cam=.28,hol=.25),s.zapatillas(1.2)], lambda s:[s.gorro()]),
 ('Nora', dict(gen=0,mus=.5,peso=.5,alto=.4,raza=(.7,0,.3)),    lambda s:[s.tirantes(largo=-.5,escote=.8),s.falda(alto=.85,largo=3.3,vuelo=.9),s.zapatillas()], lambda s:coleta(s)),
 ('Dani', dict(gen=1,mus=.72,peso=.55,alto=.5,raza=(.5,.5,0)),  lambda s:[s.tirantes(largo=.25,hol=.22,escote=.3),s.pantalon(bajo=3.4,cam=.32,hol=.3),s.zapatillas()], lambda s:s.gorra()),
 ('Mei',  dict(gen=0,mus=.48,peso=.35,alto=.42,raza=(0,0,1)),   lambda s:[s.camiseta(largo=.45,manga=1.7,hol=.6),s.pantalon(cam=.10,hol=.06,pl=.03,it=4),s.zapatillas(1.3)], lambda s:corta_melena(s)),
 ('Samu', dict(gen=1,mus=.62,peso=.5,alto=.65,raza=(0,1,0)),    lambda s:[s.camiseta(largo=.3,manga=1.3,hol=.4),s.pantalon(cam=.35,hol=.3),s.zapatillas()], lambda s:rastas(s)),
 ('Irene',dict(gen=0,mus=.52,peso=.55,alto=.52,raza=(1,0,0)),   lambda s:[s.tirantes(largo=-.45,escote=.5),s.falda(alto=.9,largo=6.2,vuelo=1.25,pl=.12),s.zapatillas()], lambda s:moño(s)),
 ('Teo',  dict(gen=1,mus=.5,peso=.62,alto=.52,raza=(.8,.2,0)),  lambda s:[s.camiseta(largo=.4,manga=1.6,hol=.6),s.pantalon(bajo=3.2,cam=.4,hol=.35),s.zapatillas()], lambda s:[s.cabellera(.42,rizo=.07)]),
 ('Zoe',  dict(gen=0,mus=.6,peso=.48,alto=.6,raza=(.4,.6,0)),   lambda s:[s.camiseta(largo=-1.5,manga=3.9,hol=.4),s.pantalon(cam=.62,hol=.35),s.zapatillas()], lambda s:trenzas(s)),
 ('Vega', dict(gen=0,mus=.56,peso=.4,alto=.58,raza=(.6,0,.4)),  lambda s:[s.tirantes(largo=-1.35),s.pantalon(bajo=5.9,cam=.18,hol=.16),s.zapatillas(1.35)], lambda s:moñitos(s)),
]
def persona(k):
    n,kw,ro,pe=G_[k]; s=Cuerpo(**kw); r=ro(s); c=s.cuerpo(); return s,c+r+pe(s)
