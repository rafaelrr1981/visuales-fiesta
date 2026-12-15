# canciones sintéticas con su estructura anotada + versión «micrófono del móvil en una fiesta»
import numpy as np, json
from scipy.signal import butter, sosfilt, fftconvolve
SR=44100; rng=np.random.default_rng(3)
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
t=lambda d:np.arange(int(d*SR))/SR
def kick(): x=t(.32); return np.sin(2*np.pi*(48*x+ (110/28)*(1-np.exp(-28*x))))*np.exp(-9*x)+.3*np.exp(-x*400)*rng.standard_normal(len(x))
def snare(): x=t(.2); return (.5*np.sin(2*np.pi*190*x)*np.exp(-25*x)+hp(rng.standard_normal(len(x)),1200)*.5*np.exp(-18*x))
def hat(o=False): x=t(.25 if o else .06); return hp(rng.standard_normal(len(x)),7000)*np.exp(-x*(12 if o else 60))*.5
def saw(f,d,det=.006): x=t(d); return sum(2*((x*f*(1+det*k))%1)-1 for k in (-1,0,1))/3
class Song:
    def __init__(s,bpm): s.b=60/bpm; s.bar=4*s.b; s.x=np.zeros(SR*600); s.p=0.; s.lab=[]
    def add(s,at,y,g=1.): i=int(at*SR); s.x[i:i+len(y)]+=y*g
    def sec(s,name,bars,**k):
        T0=s.p; D=bars*s.bar; s.lab.append([round(T0,3),name]); b=s.b; ch=[[220,261.6,329.6],[174.6,220,261.6],[261.6,329.6,392],[196,246.9,293.7]]
        g=k.get('g',1.)
        for q in range(int(bars*4)):
            at=T0+q*b
            if k.get('kick'): s.add(at,kick(),.9*g*k['kick'])
            if k.get('clap') and q%2: s.add(at,snare(),.55*g*k['clap'])
            if k.get('hat'): 
                for h in (.5,) if k['hat']<.6 else (0,.25,.5,.75): s.add(at+h*b,hat(h==.5),.35*g*k['hat'])
            if k.get('bass'):
                for h in (.25,.5,.75) if k.get('kick') else (0,.5): x=lp(saw(ch[(q//4)%4][0]/4,b*.24),400); s.add(at+h*b,x*np.hanning(len(x))**.3,.75*g*k['bass'])
            if k.get('lead'):
                for h in (0,.5,.75): x=saw(ch[(q//4)%4][(q+int(h*4))%3]*2,b*.22); s.add(at+h*b,lp(x,6000)*np.exp(-t(b*.22)*6)[:len(x)],.35*g*k['lead'])
        if k.get('dembow'):
            for q in range(int(bars*2)):   # patrón de 2 tiempos
                at=T0+q*2*b
                for h in (0,1): s.add(at+h*b,kick(),.9*g)
                for h in (.75,1.5): s.add(at+h*b,snare(),.6*g)
        if k.get('pad'):
            for r in range(int(bars)):
                y=sum(lp(saw(f,s.bar,.004),2200) for f in ch[r%4])/3; s.add(T0+r*s.bar,y*np.hanning(len(y))**.25,.3*g*k['pad'])
        if k.get('voz'):
            for q in range(int(bars*2)): d=b*1.4; x=t(d); f=ch[(q//2)%4][q%3]*1.5; y=sum(np.sin(2*np.pi*f*n*x+.3*np.sin(2*np.pi*5.5*x))/n for n in range(1,9)); s.add(T0+q*2*b+.1,bp(y,300,4000)*np.hanning(len(y))**.5,.3*g*k['voz'])
        if k.get('roll'):      # redoble que se acelera y ruido que sube
            n=0; 
            for r in range(int(bars)):
                div=[1,2,4,8][min(3,int(r/bars*4))]
                for q in range(4*div): s.add(T0+r*s.bar+q*b/div,snare(),(.25+.5*(r+q/(4*div))/bars)*g)
            z=t(D); u=z/D; no=rng.standard_normal(len(z)); y=np.zeros(len(z))
            for i in range(12): a,c=int(i/12*len(z)),int((i+1)/12*len(z)); y[a:c]=bp(no,300*2**(i/3.2),min(18000,900*2**(i/3)))[a:c]
            s.add(T0,y*u**1.5,.35*g); s.add(T0,np.sin(2*np.pi*np.cumsum(200*2**(u*3))/SR)*u*.12*g)
        s.p+=D
    def gap(s,beats): s.lab.append([round(s.p,3),'hueco']); s.p+=beats*s.b
    def out(s): x=s.x[:int((s.p+.5)*SR)]; return x/np.abs(x).max()*.9, s.lab+[[round(s.p,3),'fin']]
full=dict(kick=1,clap=1,hat=1,bass=1,lead=1,pad=.6)
def edm():
    s=Song(126); s.sec('pleno',8,kick=1,hat=.5,pad=.4,bass=.6); s.sec('pleno',16,kick=1,hat=1,clap=1,bass=1,pad=.5); s.sec('calma',16,pad=1,voz=1); s.sec('subida',8,pad=.8,roll=1); s.gap(1); s.sec('estallido',8,**full); s.sec('pleno',16,**full); s.sec('calma',8,pad=.8,voz=.6); s.sec('subida',4,pad=.6,roll=1); s.sec('estallido',8,**full); s.sec('pleno',8,**full); s.sec('calma',8,pad=.5); return s.out()
def techno():
    s=Song(132); s.sec('pleno',16,kick=1,hat=.5,bass=.8); s.sec('pleno',16,kick=1,hat=1,clap=.6,bass=.8); s.sec('calma',16,pad=.6,hat=.4); s.sec('estallido',8,kick=1,hat=1,clap=.8,bass=1,lead=.4); s.sec('pleno',24,kick=1,hat=1,clap=.8,bass=1,lead=.4); return s.out()
def regue():
    s=Song(94); s.sec('calma',4,pad=.8,voz=.5); s.sec('estallido',8,dembow=1,bass=1,voz=1); s.sec('pleno',8,dembow=1,bass=1,voz=1,lead=.6,pad=.4); s.sec('calma',8,pad=.7,voz=1); s.sec('estallido',8,dembow=1,bass=1,voz=1,lead=.8,hat=.6); s.sec('pleno',12,dembow=1,bass=1,voz=1,lead=.8,hat=.6); return s.out()
def pop():   # estrofa floja con batería, estribillo fuerte
    s=Song(118); v=dict(kick=.6,clap=.4,hat=.4,bass=.5,voz=.7,g=.55); c=dict(kick=1,clap=1,hat=1,bass=1,voz=1,lead=.8,pad=.8); s.sec('calma',4,pad=.4,g=.6); s.sec('estrofa',16,**v); s.sec('estribillo',12,**c); s.sec('estrofa',12,**v); s.sec('estribillo',12,**c); s.sec('calma',8,pad=.6,voz=.8,g=.6); s.sec('estribillo',16,**c); return s.out()
def baja():  # cambio a una canción 10 dB más floja
    a,la=techno(); b,lb=edm(); n=len(a); return np.r_[a,b*.32], la[:-1]+[[l[0]+n/SR,l[1]] for l in lb]
def movil(x,snr=12):
    n=len(x); ir=rng.standard_normal(int(.9*SR))*np.exp(-np.arange(int(.9*SR))/SR*7.5); ir[0]=14; y=fftconvolve(x,ir/np.sqrt((ir**2).sum()))[:n]; y=hp(y,85,2); y=np.tanh(y/np.abs(y).max()*2.6)/1.2
    no=bp(rng.standard_normal(n),250,3500); m=np.interp(np.arange(n)/SR,np.arange(0,n/SR+1,.35),np.abs(rng.standard_normal(len(np.arange(0,n/SR+1,.35))))**1.3); no*=m; no/=no.std(); 
    r=y.std(); y=y+no*r*10**(-snr/20)
    for _ in range(int(n/SR/14)): i=rng.integers(0,n-SR); y[i:i+SR//2]+=bp(rng.standard_normal(SR//2),600,3000)*np.hanning(SR//2)*r*3      # gritos
    return y/np.abs(y).max()*.6
J={}
for nm,f in dict(edm=edm,techno=techno,regue=regue,pop=pop,baja=baja).items():
    x,l=f(); x.astype(np.float32).tofile(nm+'.f32'); movil(x).astype(np.float32).tofile(nm+'_mov.f32'); J[nm]=l; J[nm+'_mov']=l; print(nm,round(len(x)/SR,1),'s',l)
json.dump(J,open('lab.json','w'))
