# pista de cada corte horizontal: Viterbi sobre el tiempo (rayas verticales y perfil a los dos lados), como pistas.py
import numpy as np
F=np.load('S1.npy').astype(np.uint8); n=240; C=[64,80,94,104,134,156,192,216]; D=np.arange(-238,240,2)
def corr(l,r): return np.fft.irfft(np.conj(np.fft.rfft(l))*np.fft.rfft(r),480)
T={}
for y in C:
    S=np.zeros((n,len(D)))
    for i in range(n):
        f=F[i]; l=(f[y-1]&f[y-2]&f[y-3]).astype(float); r=(f[y]&f[y+1]&f[y+2]).astype(float)
        c=np.round(corr(l,r))/(max(1,l.sum())*max(1,r.sum()))**.25
        a=f[y-10:y].sum(0).astype(float); b=f[y:y+10].sum(0).astype(float); a-=a.mean(); b-=b.mean()
        e=corr(a,b)/(np.linalg.norm(a)*np.linalg.norm(b)+1e-6)
        S[i]=(c+1.2*e)[D%480]
    S=np.concatenate([S,S,S]); N=len(S); P=np.zeros((N,len(D)),int); A=S[0].copy()
    dif=np.abs(D[:,None]-D[None,:]); pen=np.where(dif==0,0,.55+.02*dif)
    for i in range(1,N):
        M=A[None,:]-pen; P[i]=M.argmax(1); A=M.max(1)+S[i]
    q=[A.argmax()]
    for i in range(N-1,0,-1): q.append(P[i][q[-1]])
    T[y]=D[np.array(q[::-1])][n:2*n]
np.save('TH.npy',np.array([T[y] for y in C]))
for y in C:
    t=T[y]; s=[]; a=0
    for i in range(1,n+1):
        if i==n or t[i]!=t[a]: s.append(f'{a}-{i-1}:{t[a]}'); a=i
    print(y,' '.join(s))
print('suma',[int(sum(T[y][i] for y in C)) for i in range(0,240,8)])
