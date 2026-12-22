import numpy as np
S=np.load('S1.npy'); T=np.load('TH.npy'); n=240
X=np.zeros((n,5),int)  # P[64,104) Q[80,94) R[108,134) S[134,156) U[192,216)
for i in range(n):
    X[i]=[T[0][i],T[1][i],-(T[4][i]+T[5][i]),-T[5][i],T[6][i]]
print([(i,*X[i]) for i in range(24,50,2)])
O=S.copy()
for i in range(n):
    p,q,r,s,u=X[i]
    for a,b,d in ((64,80,p),(80,94,p+q),(94,104,p),(108,134,r),(134,156,s),(192,216,u)): O[i,a:b]=np.roll(S[i,a:b],-d,1)
np.save('S2.npy',O); np.save('X.npy',X)
