import cv2,numpy as np,glob
def mide(I):
    dis=cv2.DISOpticalFlow_create(1); r=[]; f=[]
    for i in range(1,len(I)-1):
        a,b,c=I[i-1],I[i],I[i+1]; u=dis.calc(b,a,None); v=dis.calc(b,c,None); g=np.hypot(cv2.Sobel(b,5,1,0),cv2.Sobel(b,5,0,1))/8; e=g>12; s=np.hypot(*(u+v)[e].T)*2; r.append(np.percentile(np.minimum(s,20),[50,90])); f.append(np.abs(b.astype(np.float32)-(a.astype(np.float32)+c)/2)[~cv2.dilate(e.astype(np.uint8),np.ones((9,9))).astype(bool)].mean())
    return np.mean(r,0).round(2),round(float(np.mean(f)),2)
L=lambda fs:[cv2.resize(cv2.imread(f),(640,360),interpolation=3).max(2) for f in fs]
print('nueva',mide(L(['nf2/%04d.jpg'%(k+1) for k in range(72,112)])),'todo',mide(L(['nf2/%04d.jpg'%(k+1) for k in range(0,226)])))
I=L(['nf2/%04d.jpg'%(k+1) for k in range(452)]); s=np.array([np.abs(I[i].astype(np.float32)-(I[i-1].astype(np.float32)+I[(i+1)%452])/2).mean() for i in range(452)]); print('peores',np.argsort(s)[-6:]+1,np.sort(s)[-6:].round(1),'media',s.mean().round(2),'costura',s[[225,226,451,0]].round(2))
