import numpy as np,pickle,ctypes
from enlaza import L,S,ch
l=ctypes.CDLL('./vp.so'); V={}
for i in ch:
    R=[r[:4] for r in L[i] if r[4]==0]; a=np.array(R,np.int32).copy() if R else np.zeros((0,4),np.int32); o=np.zeros((175,240),np.float32); f=np.ascontiguousarray(S[i])
    l.vp(f.ctypes.data_as(ctypes.c_void_p),len(a),a.ctypes.data_as(ctypes.c_void_p),o.ctypes.data_as(ctypes.c_void_p))
    k=o.argmax(); y,x=divmod(k,240); V[i]=(x*2,y*2-40,float(o.max()),len(a))
pickle.dump(V,open('VP.pkl','wb'))
print(' '.join(f'{i}:{v[0]},{v[1]}({v[2]:.0f}/{v[3]})' for i,v in V.items()))
