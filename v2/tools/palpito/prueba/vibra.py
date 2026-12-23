# vibración del resultado siguiendo el movimiento: lo que cambia un punto de su propio cuerpo de un fotograma a otro sin contar la ola. Solo fotogramas del vídeo original (pares)
import cv2,numpy as np,glob,sys
def vib(car,a,b):
    F=np.load('/tmp/us/rife.npz'); E=[]; B=[]; yy,xx=np.mgrid[0:360,0:640].astype(np.float32)
    I={i:cv2.resize(cv2.imread(f'{car}/{2*i:04d}.jpg'),(640,360),interpolation=cv2.INTER_AREA).max(2).astype(np.float32) for i in range(a,b)}
    dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); G={i:cv2.resize(cv2.imread('/tmp/us/g/%03d.png'%(i+1),0),(640,360),interpolation=cv2.INTER_AREA) for i in range(a,b)}
    for i in range(a+1,b-1):
        w=[]
        for j in (i-1,i+1): f=dis.calc(G[i],G[j],None); w.append(cv2.remap(I[j],xx+f[...,0],yy+f[...,1],1,borderMode=2))
        s=np.abs(I[i]-(w[0]+w[1])/2); g=np.hypot(cv2.Sobel(I[i],5,1,0),cv2.Sobel(I[i],5,0,1))/8; e=g>14; E.append(np.sqrt((s[e]**2).mean())); B.append(np.sqrt((s[~e]**2).mean()))
    return 'en bordes %.1f  en cuerpos %.2f  (de 255)'%(np.mean(E),np.mean(B))
if __name__=='__main__': print(sys.argv[1],vib(sys.argv[1],int(sys.argv[2]),int(sys.argv[3])))
