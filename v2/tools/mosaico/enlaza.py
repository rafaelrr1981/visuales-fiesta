import pickle,numpy as np
S=np.load('S2.npy').astype(np.uint8); D=pickle.load(open('D.pkl','rb')); n=240
from scipy.optimize import linear_sum_assignment as LSA
def limpia(i):
    f=S[i]; R=[tuple(int(v) for v in r) for r in D[i][0]]; o=[]
    for r in R:
        a,b,c,d=r
        if d-b<7 or c-a<9: continue
        g=f[b+1:d,a+1:c]
        if g.mean()>.8 : continue
        if f[max(b-1,0):b+2,a+2:c-1].mean()>.9 and b>0: continue     # dentro de un macizo
        if any(q!=r and q[0]==a and q[2]==c and q[3]==d and 0<q[1]-b<=3 for q in R): continue
        o.append((a,b,c,d,0,0))
    # quita dobles bordes finos y las paredes del fondo (rect dentro de otro compartiendo VP) : solo si está dentro y muy cerca de bordes
    o2=[r for r in o if not any(q!=r and q[0]<=r[0] and q[1]<=r[1] and q[2]>=r[2] and q[3]>=r[3] and (r[0]-q[0]+q[2]-r[2]+r[1]-q[1]+q[3]-r[3])<16 for q in o)]
    F=[tuple(int(v) for v in q[:6]) for q in D[i][1]]
    # paños dentro de una habitación: no son panel, son su fondo
    F2=[]
    for q in F:
        m=[r for r in o2 if r[0]<=q[0] and r[1]<=q[1] and r[2]>=q[2] and r[3]>=q[3]]
        if not m: F2.append((q[0]-1,q[1]-1,q[2]+1,q[3]+1,q[4],q[5]))
    return o2+F2
L=[limpia(i) for i in range(n)]
ch=[0]+[i for i in range(1,n) if (S[i]!=S[i-1]).mean()>.003]
print(len(ch))
T=[]; act=[]
for i in ch:
    d=L[i]; C=np.full((len(act),len(d)),1e3)
    for a,t in enumerate(act):
        fr=[k for k in t if k!='x']; k=max(fr); r=t[k]; gap=(i-k)
        for b,q in enumerate(d):
            e=[abs(r[j]-q[j]) for j in range(4)]; w=max(e)
            lim=10+2.5*gap
            tp=0 if r[4]==q[4] and r[5]==q[5] else (6 if 0 in (r[4],q[4]) else 60)
            if w<=max(lim,0)+0 and tp<60: C[a,b]=sum(e)+tp+gap*.3
    if len(act) and len(d):
        ii,jj=LSA(C); us=set()
        for a,b in zip(ii,jj):
            if C[a,b]<1e3: act[a][i]=d[b]; us.add(b)
    else: us=set()
    for b,q in enumerate(d):
        if b not in us: t={i:q}; T.append(t); act.append(t)
    act=[t for t in act if i-max(t)<14]
T=[t for t in T if len(t)>=4]
if __name__=='__main__': pickle.dump((ch,T),open('TR.pkl','wb'))
T=sorted(T,key=lambda t:(min(t),))
if __name__=='__main__':
  for k,t in enumerate(sorted(T,key=lambda t:(min(t),))):
      f=sorted(t); s=f[::max(1,len(f)//5)]
      print(k,f'{f[0]}-{f[-1]} n{len(f)}',' '.join(f'{i}:{t[i][0]},{t[i][1]},{t[i][2]},{t[i][3]}/{t[i][4]}.{t[i][5]}' for i in s+[f[-1]]))
