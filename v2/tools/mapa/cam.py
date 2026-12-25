# lo que ve la cámara simulada, para la página: por cada píxel, qué punto de la salida lo ilumina y cuánto refleja
import sys; from sala import *
cam=sys.argv[1]; E=escena(cam); k=2; s=lambda a:a[k//2::k,k//2::k]; up=s(E['up']); vp=s(E['vp']); ve=s(E['ve']); A=s(E['A']); h,w=up.shape
up[~ve]=-1; np.concatenate([np.stack([up/W,vp/H],-1).reshape(-1,2),],1).astype(np.float32).tofile(f'/tmp/mapa/cam_{cam}_uv.f32'); (np.clip(A,0,1)*65535).astype(np.uint16).tofile(f'/tmp/mapa/cam_{cam}_a.u16'); print(w,h)
