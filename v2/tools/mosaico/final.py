from comp2 import *
import json
R=pickle.load(open('R.pkl','rb'))
def rdp(f,v,tol):
    keep={0,len(f)-1}; st=[(0,len(f)-1)]
    while st:
        a,b=st.pop()
        if b-a<2: continue
        t=(np.array(f[a+1:b])-f[a])/(f[b]-f[a]); e=np.abs(v[a+1:b]-(v[a]*(1-t[:,None])+v[b]*t[:,None]))/tol; m=e.max(1); j=int(m.argmax())
        if m[j]>1: j+=a+1; keep.add(j); st+=[(a,j),(j,b)]
    return sorted(keep)
OUT=[]; PL={'U','W','Ub','X','g','N3','k','n','n8','n9'}
BAN={**{c:(0,107) for c in 'k n n8 n9 q b a g d c e f h j i m o'.split()}}
KK=[next(x for x in KK if x[0]=='k')]+[x for x in KK if x[0]!='k']
for n,t,k in KK:
    an,r=R[n]; man={kk for nn,_,_,m in CH if nn==n for kk in m}
    f=[];v=[]
    for i in ch:
        base=en(k,i)
        if n in ('n','n8','n9','N2','q') and base[4]<.03: q=base
        elif i in r and max(abs(a-b) for a,b in zip(r[i][:4],base[:4]))<=(6 if base[4]<.03 else 14) and (n not in PL or r[i][4]<.03) and r[i][5]>=(.55 if t[0] in (2,4,0) or r[i][4]>.05 else .72): q=r[i][:5]
        elif i in k or i-1 in man or i+1 in man: q=base
        else: continue
        q=list(q)
        if n in PL: q[4]=0
        if n=='e' and 84<i<104: q[4]=min(max(q[4],base[4]-.1),base[4]+.1)
        if n=='U': q=[*base[:4],0]; q[2]=479
        if n in BAN: q[3]=min(q[3],107); q[1]=max(q[1],0)
        if n in ('L','V') and i<=22: q[3]=207 if i<18 else 205
        if base[4]<.03 and q[4]>.12: q[4]=base[4]
        if n=='m' and 76<=i<=80: q[4]=.05
        f.append(i); v.append(q)
    v=np.array(v,float)
    # quita saltos de un solo fotograma
    for j in range(1,len(f)-1):
        if f[j+1]-f[j-1]>8: continue
        m=(v[j-1]+v[j+1])/2; bad=(np.abs(v[j]-m)>np.array([4,4,4,4,.12]))&(np.abs(v[j-1]-v[j+1])<np.array([6,6,6,6,.12])); v[j][bad]=m[bad]
    # cierra el bucle
    if vivo(n,0) and vivo(n,239) and f[0]<=3 and f[-1]>=236: f=f+[240]; v=np.vstack([v,v[0]])
    kp=rdp(f,v,np.array([1.1,1.1,1.1,1.1,.05])); OUT.append((n,t,[(f[j],*[int(round(x)) for x in v[j][:4]],round(float(v[j][4]),2)) for j in kp]))
json.dump(OUT,open('paneles.json','w')); print(sum(len(o[2]) for o in OUT),len(json.dumps(OUT)))
def est(ks,i):
    if i<=ks[0][0]: return ks[0][1:]
    if i>=ks[-1][0]: return ks[-1][1:]
    for a,b in zip(ks,ks[1:]):
        if a[0]<=i<=b[0]: u=(i-a[0])/(b[0]-a[0]); return [p*(1-u)+q*u for p,q in zip(a[1:],b[1:])]
def cuadro2(i):
    o=np.zeros((270,480),np.uint8); comp.IDX[0]=i; comp.AN[:]=[0,0]
    for n,t,ks in OUT:
        if vivo(n,i):
            *q,z=est(ks,i); r=[int(round(v)) for v in q]
            if r[1]>268 or r[0]>478 or r[2]-r[0]<3 or r[3]-r[1]<3: continue
            r[2]=min(r[2],479+200); r[3]=min(r[3],269); pinta(o,r,1/(1+z),t,VPX[i],VPY[i],z<.015)
    return o
if __name__=='__main__':
    for nom,fr in (('f1',(0,12,24,34,44,56)),('f2',(66,72,78,84,92,100)),('f3',(106,116,126,130,134,138)),('f4',(144,152,166,172,182,190)),('f5',(200,206,214,220,226,234))):
        fs=[]
        for a in range(0,6,2):
            fs.append(np.hstack([np.hstack([np.pad(x*255,((0,3),(0,3)),constant_values=110) for x in (S[i],cuadro2(i))]) for i in fr[a:a+2]]))
        Image.fromarray(np.vstack(fs).astype(np.uint8)).save(nom+'.png')
