import cv2,numpy as np
cap=cv2.VideoCapture('/mnt/user-data/uploads/1000533782.mp4'); F=[]
xs=((np.arange(480)+.5)*1280/480); ys=((np.arange(270)+.5)*720/270)
mx,my=np.meshgrid((xs-.5).astype(np.float32),(ys-.5).astype(np.float32))
while True:
    ok,a=cap.read()
    if not ok: break
    g=a[...,1].astype(np.float32); s=cv2.remap(g,mx,my,cv2.INTER_LINEAR); F.append((s>128).astype(np.uint8))
F=np.array(F); np.save('bits.npy',F); print(F.shape)
d=[ (F[0]!=F[i]).mean() for i in range(len(F))]; print('iguales a 0:',[i for i,x in enumerate(d) if x<.004][:20])
c=[(F[i]!=F[i+1]).mean() for i in range(len(F)-1)]; print('cambio por fotograma',[round(x*100,1) for x in c[:260]])
