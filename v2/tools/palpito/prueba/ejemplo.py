# el vídeo de ejemplo (v2/palpito.mp4 y su profundidad, v2/palpito-hondo.bin): la escena inventada de escena/fiesta.c, en bucle, por el mismo motor que los vídeos del usuario. Aquí la profundidad es exacta y no hace falta mirar de cerca
import sys,glob,gzip,subprocess; sys.path.insert(0,'/tmp/us'); from nat3 import *
os.chdir('/tmp/fi'); fs=sorted(glob.glob('/tmp/fi/e/*.ppm')); n=len(fs); W,H,N=1280,720,216; F,_=rife_(fs+[fs[0]],512,320,'/tmp/fi/e/rife.npz'); fh,fw=F.shape[1:3]; D=np.stack([np.fromfile(f[:-3]+'f32',np.float32).reshape(H,W) for f in fs]); 
def peina(d,I): # el pelo de la escena son hebras sueltas; una red de profundidad lo ve como un volumen liso. Solo toca el pelo (oscuro y con textura): ni caras, ni ropa, ni manos
    lo,hi=d.min(),d.max(); d=(d-lo)/(hi-lo); e=lambda k:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k)); P=lambda a,b=32:cv2.copyMakeBorder(a,b,b,b,b,cv2.BORDER_REPLICATE)
    g=cv2.cvtColor(I,6).astype(np.float32); t=np.abs(g-cv2.GaussianBlur(g,(0,0),1.5))*(cv2.GaussianBlur(g,(0,0),3)<78+60*np.clip((cv2.GaussianBlur(d,(0,0),6)-.7)*8,0,1)); t=cv2.dilate(cv2.GaussianBlur(P(t),(0,0),5),e(17))[32:-32,32:-32]
    q=cv2.morphologyEx(P(d),cv2.MORPH_CLOSE,e(13)); u=cv2.medianBlur((q*255).astype(np.uint8),35)/np.float32(255); q=np.where(np.abs(u-q)>.045,u,q).astype(np.float32); r=q
    for _ in range(6): r=cv2.bilateralFilter(r,21,.05,8)
    r=r[32:-32,32:-32]; m=cv2.GaussianBlur(np.clip((t-3)/2.,0,1),(0,0),2)*np.clip((np.maximum(d,r)-.12)*8,0,1)
    return lo+(hi-lo)*(d+(r-d)*m)
D=np.stack([peina(d,cv2.imread(f)) for d,f in zip(D,fs)]); lo,hi=np.percentile(D[::6,::4,::4],[.5,99.6]); D=(D-lo)/(hi-lo)
h,_=np.histogram(np.clip(D[:,::4,::4],0,1),512,(0,1)); c=np.cumsum(np.minimum(h,h.sum()/512*3.)); x=np.linspace(0,1,513); y=.35*x+.65*np.r_[0,c]/c[-1]; k=np.exp(-.5*(np.arange(-30,31)/10)**2); y=np.convolve(np.pad(y,30,mode='reflect',reflect_type='odd'),k/k.sum(),'valid')
M=Nucleo(W,H,518,294,fw,fh,1920,1080); ve(SO.lacurva(),513,np.float32)[:]=y; I=[cv2.resize(cv2.imread(f),(fw,fh),interpolation=cv2.INTER_AREA) for f in fs]; SO.chico.restype=vp; hon=[]; a,b=(int(v) for v in sys.argv[1:3]) if len(sys.argv)>2 else (0,N); q=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-r','30','-i','-','-c:v','libx264','-preset','slow','-crf','20','-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-g','30','-movflags','+faststart','/tmp/fi/palpito.mp4'],stdin=subprocess.PIPE); tiene={}
for j in range(a,b):
    p=j*n*2/N; i0=int(np.ceil(p-5.5)); i1=int(np.floor(p+5.5)); M.tb[:]=-1
    for z,i in enumerate(range(i0,i1+1)):
        s=i%16
        if tiene.get(s)!=i: u=i%n; M.pon(FL,s,np.round(F[u]*64).astype(np.int16)); M.pon(IM,s,I[u]); M.pon(FU,s,cod(D[u])); M.pon(VA,s,np.full((fh,fw),255,np.uint8)); tiene[s]=i
        M.tb[[FL,IM,FU,VA],z]=s
    M.campo(p-i0,0,i1-i0); hon.append(ve(SO.chico(256,144),256*144,np.uint8).copy()); im=M.luz(2*j/N); q.stdin.write(im[...,::-1].tobytes())
    if j%36==0 or j==a: cv2.imwrite('/tmp/fi/ej%03d.jpg'%j,im)
q.stdin.close(); q.wait(); open('/tmp/fi/palpito-hondo.bin','wb').write(gzip.compress(np.stack(hon).tobytes(),9)); print(os.path.getsize('/tmp/fi/palpito.mp4'),os.path.getsize('/tmp/fi/palpito-hondo.bin'))
