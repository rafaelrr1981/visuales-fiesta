from cadenas import *
import comp,sys
from comp import pinta
from PIL import Image
KK=[(n,TX[t],claves(n,t,tr,m)) for n,t,tr,m in CH]
OFF={'n8':(135,150),'n':(139,0,'x'),'n9':None}
def vivo(n,i):
    if n=='n': return i<140 and i>8 or i<0
    if n=='n8': return 139<i<150
    if n=='n9': return i>=150 or i<=8
    if n=='N2': return i<66 or i>=146
    if n=='N3': return 66<=i<146
    return True
def cuadro(i):
    o=np.zeros((270,480),np.uint8); comp.IDX[0]=i
    for n,t,k in KK:
        if not vivo(n,i): continue
        *r,z=en(k,i); r=[int(round(v)) for v in r]; pinta(o,r,1/(1+z),t,VPX[i],VPY[i],z<.015)
    return o
if __name__=='__main__':
    ims=[]
    for i in map(int,sys.argv[2:]):
        o=cuadro(i); a=S[i]; im=np.zeros((270,480,3),np.uint8); im[...,1]=(a&o)*255; im[...,0]=(a&(1-o))*255; im[...,2]=((1-a)&o)*255; im[...,1]|=im[...,2]//3
        ims.append(np.pad(im.repeat(2,0).repeat(2,1),((0,4),(0,4),(0,0)),constant_values=90)); print(i,round(2*(a&o).sum()/(a.sum()+o.sum()),3))
    if len(ims)%2: ims.append(ims[-1]*0)
    Image.fromarray(np.vstack([np.hstack(ims[a:a+2]) for a in range(0,len(ims),2)])).save(sys.argv[1])
