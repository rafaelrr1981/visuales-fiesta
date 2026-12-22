import numpy as np
F=np.load('bits.npy')[:240].astype(np.uint8); n=240
def pista(P):   # lista (desde, valor) → 240
    t=np.zeros(n,int)
    for (a,v),(b,_) in zip(P,P[1:]+[(n,0)]): t[a:b]=v
    return t
A=pista([(0,54),(46,52),(50,48),(52,44),(53,40),(55,26),(57,14),(59,8),(61,4),(62,2),(66,0),(160,2),(162,8),(163,18),(164,30),(165,38),(167,42),(169,44),(231,46),(234,48),(236,50),(237,52)]); Ar=np.where((np.arange(n)>=46)&(np.arange(n)<66),108,98)
B=pista([(0,60),(25,58),(29,54),(30,52),(32,44),(34,30),(36,16),(38,12),(39,6),(41,2),(46,0),(78,2),(80,6),(82,24),(84,52),(85,56),(87,60)])
Cc=pista([(0,46),(32,44),(34,42),(36,40),(38,38),(39,30),(41,16),(43,8),(45,6),(46,4),(48,2),(50,0),(211,2),(215,4),(217,8),(218,12),(219,16),(220,22),(222,34),(224,40),(225,42),(227,44),(231,46)])
Dd=pista([(0,22),(30,20),(34,18),(36,14),(38,10),(39,6),(41,2),(45,0),(144,4),(146,16),(147,18),(148,20),(149,22)])
E=pista([(0,34),(2,36),(52,12),(57,0),(100,-2),(101,-4),(103,-6),(224,-4),(227,-2),(228,0),(229,2),(231,10),(233,20),(234,26),(235,28),(236,30),(237,32),(238,34)]); El=np.where((np.arange(n)>=100)&(np.arange(n)<144),374,410)
def tiras(i): return [(88,Ar[i],A[i]),(98 if Ar[i]==98 else 108,170,B[i]),(276,322,Cc[i]),(352,410,Dd[i]),(El[i],436,E[i])]
if __name__=='__main__':
    S=F.copy()
    for i in range(n):
        for a,b,d in tiras(i): S[i][:,a:b]=np.roll(F[i][:,a:b],-d,0)
    np.save('S1.npy',S)
    # refina: para cada tira y fotograma, prueba valores vecinos y mide continuidad en sus dos bordes
    def bor(f,x): l=(f[:,x-1]&f[:,x-2]).astype(int); r=(f[:,x]&f[:,x+1]).astype(int); a=f[:,x-12:x].sum(1); b=f[:,x:x+12].sum(1); return 3*(l&r).sum()-(l^r).sum()-.15*np.abs(a.astype(int)-b).sum()
    for nom,j in (('A',0),('B',1),('C',2),('D',3),('E',4)):
        out=[]
        for i in range(n):
            a,b,d=tiras(i)[j]; best=None
            for e in range(-140,142,2):
                f=S[i].copy(); f[:,a:b]=np.roll(F[i][:,a:b],-e,0); s=bor(f,a)+bor(f,b)
                if best is None or s>best[0]+.01: best=(s,e)
                if e==d: s0=s
            if best[1]!=d and best[0]>s0+2: out.append(f'{i}:{d}->{best[1]}({best[0]-s0:.0f})')
        print(nom,' '.join(out))
