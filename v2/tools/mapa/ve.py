import sys,json,cv2,numpy as np
s=sys.argv[1]; d=json.load(open(s+'.json')); I=cv2.imread(d['f']); I=(I*.6).astype('uint8'); r=np.random.default_rng(1)
for z in d['Z']:
    c=tuple(int(v) for v in r.integers(80,255,3)); p=np.round(np.array(z)*16).astype(np.int32); cv2.polylines(I,[p],True,c,2,cv2.LINE_AA,4)
    for a in p: cv2.circle(I,(int(a[0]),int(a[1])),80,c,-1,cv2.LINE_AA,4)
k=1000/I.shape[1]; cv2.imwrite(s+'.png',cv2.resize(I,None,fx=k,fy=k,interpolation=cv2.INTER_AREA))
