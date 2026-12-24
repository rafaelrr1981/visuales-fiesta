import sys; sys.path.insert(0,'/tmp/aist/g'); from mh import *; from esq import *; import lee,re,json
V0,F,Gr,gn=obj(); V=forma(V0,.5,.5,.5,.5); H,C=cabezas(V); A=ajuste(H,C); R_=[]
def bpm(m): i=int(m[-1]); return (110+5*i) if m[1:3]=='HO' else 80+10*i
def suav(x,s):
    r=int(3*s+.5); k=np.exp(-.5*(np.arange(-r,r+1)/s)**2); k/=k.sum(); y=np.pad(x,((r,r),)+((0,0),)*(x.ndim-1),mode='edge'); return np.apply_along_axis(lambda a:np.convolve(a,k,'valid'),0,y)
for n in lee.N:
    d=lee.lee(n); m=re.match(r'motions/g(..)_s(..)_cAll_(d\d+)_(m..\d)_(ch\d+)',n).groups(); po=d['smpl_poses'].reshape(-1,24,3).astype(float); tr=d['smpl_trans']/d['smpl_scaling']*10; G=global_(po,A); P=fk(G,tr,H); f=len(po); b=bpm(m[3]); fb=3600/b
    Q=suav(P[:,[5,9,13,16,20,0,3]].reshape(f,-1),2).reshape(f,-1,3); v=np.linalg.norm(np.diff(Q,axis=0),axis=-1)*6; e=v.mean(); s=v.sum(1); s=s/ s.mean()
    ph=np.arange(len(s))/fb; z=np.array([(s*np.exp(-2j*np.pi*ph*h)).mean() for h in (.5,1,2)])
    lo=P[:,[16,17,20,21],1]; suelo=np.percentile(lo.min(1),20); caida=(P[:,0,1]-suelo).min()/(H[0,1]-H[17,1]); man=(np.maximum(P[:,9,1],P[:,13,1])>P[:,5,1]).mean(); viaje=np.ptp(P[:,0,0]),np.ptp(P[:,0,2])
    # ¿se cierra? diferencia entre el principio y el final (posturas relativas a la pelvis)
    D=lambda i,j:np.linalg.norm((P[i]-P[i,0])-(P[j]-P[j,0]),axis=-1).mean(); nb=round(f/fb); q=int(round(fb*8)); lz8=np.mean([D(i,i+q) for i in range(0,f-q-1,6)]) if f>q+7 else 9
    R_.append(dict(n=n[8:-4],gen=m[0],sit=m[1],d=m[2],ch=m[4],bpm=b,f=f,golpes=round(f/fb,2),ener=round(float(e),2),z=[[round(abs(x),3),round(float(np.angle(x)/2/np.pi),2)] for x in z],caida=round(float(caida),2),man=round(float(man),2),vx=round(float(viaje[0]),1),vz=round(float(viaje[1]),1),cierra=round(float(D(0,f-1)),2),rep8=round(float(lz8),2),frente=round(float(G[:,0,2,2].mean()),2)))
json.dump(R_,open('mide.json','w')); import collections
for g in ('BR','HO','JB','JS','KR','LH','LO','MH','PO','WA'):
    L=[r for r in R_ if r['gen']==g and r['sit']=='BM']; print(g,len(L),'golpes',collections.Counter(round(r['golpes']) for r in L).most_common(3),'fase1',[r['z'][1] for r in L[:3]],'fase2',[r['z'][2] for r in L[:3]],'ener',np.mean([r['ener'] for r in L]).round(1),'rep8',np.mean([r['rep8'] for r in L]).round(2),'cierra',np.mean([r['cierra'] for r in L]).round(2),'man',np.mean([r['man'] for r in L]).round(2))
a=np.array([r['z'][2][1] for r in R_ if r['z'][2][0]>.08]); print('fase 2/golpe',np.histogram(a,10,(-.5,.5))[0]); a=np.array([r['z'][1][1] for r in R_ if r['z'][1][0]>.08]); print('fase 1/golpe',np.histogram(a,10,(-.5,.5))[0])
