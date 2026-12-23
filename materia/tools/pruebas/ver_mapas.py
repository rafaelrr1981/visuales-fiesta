import numpy as np,cv2,sys,glob,json,struct
p=sys.argv[1]; w,h=int(sys.argv[2]),int(sys.argv[3]); F=[]
for f in sorted(glob.glob(p+'_*.map'),key=lambda s:int(s.split('_')[-1][:-4])):
    a=np.fromfile(f,np.float32).reshape(h,w,4); z=a[...,2]; ok=a[...,3]>=2; q=1/np.maximum(z,1e-6); v=q[ok]; lo,hi=(np.percentile(v,[2,98]) if ok.sum()>10 else (0,1)); d=(np.clip((q-lo)/(hi-lo),0,1)*255).astype('u1'); D=cv2.applyColorMap(d,cv2.COLORMAP_TURBO); M=D.copy(); M[~ok]=0; n=np.dstack([-(-np.sqrt(np.maximum(.03,1-a[...,0]**2-a[...,1]**2))),-a[...,1],a[...,0]]); F.append(np.vstack([D,M,((n*.5+.5)*255).astype('u1')])); print(f,ok.mean().round(3))
cv2.imwrite('m.png',np.hstack(F))
