# por fotograma: contornos cerrados (habitaciones) y paños planos de puntos
import numpy as np,cv2,pickle,sys
S=np.load('S2.npy').astype(np.uint8); n=240
def runs(v,L=6):
    d=np.diff(np.r_[0,v,0].astype(int)); a=np.where(d==1)[0]; b=np.where(d==-1)[0]-1
    return [(p,q) for p,q in zip(a,b) if q-p+1>=L]
def rooms(f):
    # exteriores: el borde de 1 px, con la esquina
    H=[(y,a,b) for y in range(270) for a,b in runs(f[y],10)]; R=set()
    cs=np.vstack([np.zeros((1,480),int),np.cumsum(f.astype(int),0)])
    up={}
    for y,a,b in H: up.setdefault((a,b),[]).append(y)
    for (a,b),ys in up.items():
        for i,y0 in enumerate(ys):
            for y1 in ys[i+1:]:
                h=y1-y0+1
                if h<8: continue
                if cs[y1+1,a]-cs[y0,a]>=.92*h and cs[y1+1,b]-cs[y0,b]>=.92*h: R.add((a,y0,b,y1)); break
    return sorted(R)
def flats(f):
    out=[]
    g=np.pad(f,8)
    for px in (2,4,6,8,12,16):
        for py in (2,4,6,8,12,16):
            best=[]
            for ox in range(0,px):
                for oy in range(0,py):
                    sub=f[oy::py,ox::px]
                    if sub.sum()<6: continue
                    # celda limpia: solo encendido ese punto en su celda px×py
                    hh,ww=(270-oy)//py,(480-ox)//px
                    c=f[oy:oy+hh*py,ox:ox+ww*px].reshape(hh,py,ww,px).sum((1,3)); m=((c==1)&(sub[:hh,:ww]==1)).astype(np.uint8)
                    k,lab,st,_=cv2.connectedComponentsWithStats(m,connectivity=4)
                    for j in range(1,k):
                        x,y,w,h,A=st[j]
                        if w>=3 and h>=3 and A>=.8*w*h and A>=12: out.append((ox+x*px,oy+y*py,ox+(x+w-1)*px,oy+(y+h-1)*py,px,py,int(A)))
    return out
if __name__=='__main__':
    D=[]
    for i in range(n): D.append((rooms(S[i]),flats(S[i])))
    pickle.dump(D,open('D.pkl','wb'))
    for i in map(int,sys.argv[1:]):
        print('==',i); print(' R',D[i][0]); print(' F',sorted(D[i][1],key=lambda r:(r[1]//40,r[0])))
